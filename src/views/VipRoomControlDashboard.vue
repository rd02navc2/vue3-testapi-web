<!-- src/views/VipRoomControlDashboard.vue -->
<template>
  <div class="vip-dashboard">
    <header class="topbar">
      <div>
        <h1>VIP Room 門禁與購退 Dashboard</h1>
        <p class="subtitle">對應 /Surrounding/rest/dc/VipRoomControl 全 4 支 API</p>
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
      <h2>操作參數</h2>
      <div class="form-grid">
        <label>
          館別 (center)
          <input v-model.trim="form.center" type="text" placeholder="BY001" />
        </label>
        <label>
          操作帳號 (loginId)
          <input v-model.trim="form.loginId" type="text" placeholder="davidchung" />
        </label>
        <label>
          卡號 (cardId)
          <input v-model.trim="form.cardId" type="text" placeholder="7708123456" />
        </label>
        <label>
          購買數量 (totalQty)
          <input v-model.number="form.totalQty" type="number" min="1" />
        </label>
      </div>

      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="loading.purchase" @click="handlePurchase">
          {{ loading.purchase ? '購買中...' : 'VIP室購買 (purchase)' }}
        </button>
        <button type="button" class="btn btn--success" :disabled="loading.enter" @click="handleEnter">
          {{ loading.enter ? '進場中...' : 'VIP室進場 (enter)' }}
        </button>
        <button type="button" class="btn" :disabled="loading.exit" @click="handleExit">
          {{ loading.exit ? '離場中...' : 'VIP室離場 (exit)' }}
        </button>
        <button type="button" class="btn btn--danger" :disabled="loading.refund" @click="handleRefund">
          {{ loading.refund ? '退費中...' : 'VIP室退費 (refund)' }}
        </button>
      </div>

      <div class="quick-chips">
        <span class="quick-label">快速套用測試卡號：</span>
        <button type="button" class="chip" @click="form.cardId = '7708123456'">7708123456 (已購未進)</button>
        <button type="button" class="chip" @click="form.cardId = '7708999999'">7708999999 (已進場)</button>
      </div>
    </section>

    <section class="panel" v-if="useMock">
      <div class="panel-header">
        <h2>Mock 狀態快照</h2>
        <button type="button" class="btn" @click="syncMockSnapshot">重新整理快照</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>卡號</th>
              <th>館別</th>
              <th>姓名</th>
              <th>數量</th>
              <th>狀態</th>
              <th>進場時間</th>
              <th>離場時間</th>
              <th>退費時間</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in mockSessions" :key="s.cardId">
              <td>{{ s.cardId }}</td>
              <td>{{ s.center }}</td>
              <td>{{ s.userName }}</td>
              <td>{{ s.totalQty }}</td>
              <td>{{ s.status }}</td>
              <td>{{ s.enterDate || '-' }}</td>
              <td>{{ s.exitDate || '-' }}</td>
              <td>{{ s.refundDate || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <h2>操作紀錄 ({{ logs.length }})</h2>
        <button type="button" class="btn" :disabled="logs.length === 0" @click="logs = []">
          清空紀錄
        </button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>時間</th>
              <th>動作</th>
              <th>館別</th>
              <th>卡號</th>
              <th>代碼</th>
              <th>訊息</th>
              <th>人員</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="logs.length === 0">
              <td colspan="7" class="empty">尚無操作紀錄</td>
            </tr>
            <tr v-for="(row, idx) in logs" :key="`${row.time}-${row.action}-${idx}`">
              <td>{{ row.time }}</td>
              <td>{{ row.action }}</td>
              <td>{{ row.center }}</td>
              <td>{{ row.cardId }}</td>
              <td>{{ row.code }}</td>
              <td>{{ row.message }}</td>
              <td>{{ row.userName || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import {
  enter,
  exit,
  getMockSessionSnapshot,
  getUseMock,
  purchase,
  refund,
  setUseMock
} from '../api/vipRoomControlApi.js';

const useMock = ref(getUseMock());
const mockSessions = ref([]);
const logs = ref([]);

const loading = reactive({
  purchase: false,
  enter: false,
  exit: false,
  refund: false
});

const form = reactive({
  center: 'BY001',
  loginId: 'davidchung',
  cardId: '7708123456',
  totalQty: 1
});

const banner = reactive({
  type: 'info',
  message: ''
});

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function syncMockSnapshot() {
  mockSessions.value = getMockSessionSnapshot();
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  if (useMock.value) syncMockSnapshot();
}

function nowTime() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function appendLog(action, data) {
  logs.value.unshift({
    time: nowTime(),
    action,
    center: form.center,
    cardId: form.cardId,
    code: data?.code ?? '-',
    message: data?.message ?? '-',
    userName: data?.user_name || ''
  });
}

async function runAction(key, actionLabel, fn) {
  loading[key] = true;
  try {
    const res = await fn();
    if (!res.ok) {
      showBanner('error', res.message || `${actionLabel}失敗`);
      return;
    }
    const data = res.data || {};
    appendLog(actionLabel, data);
    const ok = String(data.code) === '0' || String(data.message) === 'finished';
    showBanner(
      ok ? 'success' : 'error',
      `${actionLabel}：${data.message || '完成'}${data.user_name ? ` (${data.user_name})` : ''}`
    );
    if (useMock.value) syncMockSnapshot();
  } catch (err) {
    showBanner('error', err.message || `${actionLabel}發生例外`);
  } finally {
    loading[key] = false;
  }
}

function handlePurchase() {
  runAction('purchase', 'VIP室購買', () => purchase({ ...form }));
}

function handleEnter() {
  runAction('enter', 'VIP室進場', () => enter(form.center, form.cardId));
}

function handleExit() {
  runAction('exit', 'VIP室離場', () => exit(form.center, form.cardId));
}

function handleRefund() {
  runAction('refund', 'VIP室退費', () =>
    refund({
      center: form.center,
      loginId: form.loginId,
      cardId: form.cardId
    })
  );
}

onMounted(() => {
  if (useMock.value) syncMockSnapshot();
});
</script>

<style scoped>
.vip-dashboard {
  max-width: 1120px;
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

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
  color: #374151;
}

input {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
}

.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 14px;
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

.btn--success {
  background: #0f766e;
  border-color: #0f766e;
  color: #ffffff;
}

.btn--danger {
  background: #dc2626;
  border-color: #dc2626;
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