<!-- src/views/DoorControlDashboard.vue -->
<template>
  <div class="door-dashboard">
    <header class="topbar">
      <div>
        <h1>DoorControl 門禁刷卡 Dashboard</h1>
        <p class="subtitle">對應 /Surrounding/rest/dc/DoorControl/enter/{center}/{cardNO}</p>
      </div>
      <label class="mock-toggle">
        <input type="checkbox" v-model="useMock" @change="onToggleMock" />
        <span>Mock 模式（{{ useMock ? '開啟' : '關閉' }}）</span>
      </label>
    </header>

    <section v-if="banner.message" :class="['banner', `banner--${banner.type}`]">
      <span>{{ banner.message }}</span>
      <button type="button" @click="banner.message = ''">關閉</button>
    </section>

    <section class="panel">
      <h2>刷卡驗證 (enter)</h2>
      <div class="form-row">
        <label>
          館別 (center)
          <input v-model.trim="form.center" type="text" placeholder="如 BY001" />
        </label>
        <label>
          卡號 (cardNO)
          <input
            v-model.trim="form.cardNO"
            type="text"
            placeholder="4碼員工卡或會員卡號"
            @keyup.enter="handleEnter"
          />
        </label>
        <button type="button" class="btn btn--primary" :disabled="loading" @click="handleEnter">
          {{ loading ? '驗證中...' : '執行刷卡驗證' }}
        </button>
      </div>

      <div class="quick-chips">
        <span class="quick-label">快速測試卡號：</span>
        <button type="button" class="chip" @click="applyPreset('8801')">8801 (員工)</button>
        <button type="button" class="chip" @click="applyPreset('7708123456')">7708123456 (會員)</button>
        <button type="button" class="chip" @click="applyPreset('5291')">5291 (例外4碼)</button>
        <button type="button" class="chip" @click="applyPreset('9999')">9999 (查無人事)</button>
        <button type="button" class="chip" @click="applyPreset('00000000')">00000000 (查無卡片)</button>
      </div>
    </section>

    <section class="panel" v-if="lastResult">
      <h2>最新驗證結果</h2>
      <div class="result-grid">
        <div><strong>代碼 (code)：</strong>{{ lastResult.code ?? '-' }}</div>
        <div><strong>訊息 (message)：</strong>{{ lastResult.message ?? '-' }}</div>
        <div><strong>人員姓名 (user_name)：</strong>{{ lastResult.user_name || '-' }}</div>
        <div><strong>通道判斷：</strong>{{ predictedChannel }}</div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <h2>刷卡紀錄 ({{ logs.length }})</h2>
        <button type="button" class="btn" :disabled="logs.length === 0" @click="logs = []">
          清空紀錄
        </button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>時間</th>
              <th>館別</th>
              <th>卡號</th>
              <th>通道</th>
              <th>代碼</th>
              <th>訊息</th>
              <th>人員姓名</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="logs.length === 0">
              <td colspan="7" class="empty">尚無刷卡紀錄</td>
            </tr>
            <tr v-for="(row, idx) in logs" :key="`${row.time}-${row.cardNO}-${idx}`">
              <td>{{ row.time }}</td>
              <td>{{ row.center }}</td>
              <td>{{ row.cardNO }}</td>
              <td>{{ row.channel }}</td>
              <td>{{ row.code }}</td>
              <td>{{ row.message }}</td>
              <td>{{ row.user_name || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { enter, getUseMock, setUseMock } from '../api/doorControlApiSurrounding.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const lastResult = ref(null);
const logs = ref([]);

const form = reactive({
  center: 'BY001',
  cardNO: '8801'
});

const banner = reactive({
  type: 'info',
  message: ''
});

const predictedChannel = computed(() => {
  const c = form.cardNO;
  if (c.length === 4 && c !== '5291' && c !== '1106') {
    return '員工通道 (EMPLOYEE)';
  }
  return '會員/一般卡通道 (MEMBER)';
});

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
}

function applyPreset(card) {
  form.cardNO = card;
  handleEnter();
}

function nowText() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function handleEnter() {
  loading.value = true;
  try {
    const res = await enter(form.center, form.cardNO);
    if (!res.ok) {
      showBanner('error', res.message || '門禁驗證失敗');
      return;
    }

    const data = res.data || {};
    lastResult.value = data;

    const isSuccess = String(data.code) === '0' || String(data.message) === 'finished';
    showBanner(
      isSuccess ? 'success' : 'error',
      `${data.message || '完成'}${data.user_name ? ` — ${data.user_name}` : ''}`
    );

    logs.value.unshift({
      time: nowText(),
      center: form.center,
      cardNO: form.cardNO,
      channel: data.channel || predictedChannel.value,
      code: data.code ?? '-',
      message: data.message ?? '-',
      user_name: data.user_name || ''
    });
  } catch (err) {
    showBanner('error', err.message || '門禁驗證發生例外');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.door-dashboard {
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1f2937;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 20px;
}

.topbar h1 {
  margin: 0;
  font-size: 22px;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #f9fafb;
  font-size: 14px;
  cursor: pointer;
}

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 14px;
}

.banner--info {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e40af;
}

.banner--success {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
}

.banner--error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 18px;
  margin-bottom: 18px;
}

.panel h2 {
  margin: 0 0 12px;
  font-size: 16px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.panel-header h2 {
  margin: 0;
}

.form-row {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
  color: #374151;
  flex: 1 1 200px;
}

input {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
}

.quick-chips {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.quick-label {
  font-size: 13px;
  color: #6b7280;
}

.chip {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid #d1d5db;
  background: #f9fafb;
  font-size: 12px;
  cursor: pointer;
}

.result-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
  font-size: 14px;
}

.btn {
  padding: 8px 14px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
  background: #ffffff;
  cursor: pointer;
}

.btn--primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

th,
td {
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}

th {
  background: #f9fafb;
  font-weight: 600;
}

.empty {
  text-align: center;
  color: #6b7280;
  padding: 20px;
}
</style>