<template>
  <div class="dc-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>門禁刷卡進場檢核 (DoorControl)</h2>
          <p class="sub">模擬員工與會員卡刷卡進場檢核（GET /Surrounding/rest/dc/DoorControl/enter/{center}/{cardNO}）</p>
        </div>
        <button type="button" class="btn btn-outline" @click="clearLogs">
          清除刷卡紀錄
        </button>
      </header>

      <div v-if="errorMsg" class="alert alert-err">
        {{ errorMsg }}
      </div>

      <section class="card">
        <form class="toolbar" @submit.prevent="handleEnter">
          <div class="field">
            <label>據點代號 (center) *</label>
            <input
              v-model.trim="form.center"
              type="text"
              required
              placeholder="例如：BY001"
            />
          </div>

          <div class="field wide-field">
            <label>刷卡卡號 (cardNO) *</label>
            <input
              ref="cardInputRef"
              v-model.trim="form.cardNO"
              type="text"
              required
              placeholder="輸入 4 碼員編卡號或會員卡號（例如 5291、1106 走一般/會員通道）"
            />
          </div>

          <div class="actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '檢核中...' : '送出刷卡檢核' }}
            </button>
            <button type="button" class="btn btn-outline" @click="resetForm">
              重設
            </button>
          </div>
        </form>

        <div v-if="latestResult" class="result-banner mt-16" :class="isAllowed(latestResult) ? 'ok-box' : 'deny-box'">
          <div class="result-top">
            <span class="status-badge">
              {{ isAllowed(latestResult) ? '允許通行 (ALLOWED)' : '拒絕通行 (DENIED)' }}
            </span>
            <span class="mono">Code: {{ latestResult.code ?? '-' }}</span>
          </div>
          <div class="result-main">
            <div><strong>通行人員 / 姓名：</strong>{{ latestResult.user_name || '-' }}</div>
            <div><strong>系統訊息：</strong>{{ latestResult.message || '-' }}</div>
          </div>
        </div>

        <div class="table-wrap mt-16">
          <h3 class="section-title mb-8">近期刷卡檢核紀錄</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>據點</th>
                <th>卡號</th>
                <th>通道判定</th>
                <th>通行結果</th>
                <th>姓名</th>
                <th>代碼</th>
                <th>訊息</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="logs.length === 0">
                <td colspan="8" class="empty-td">尚無刷卡檢核紀錄</td>
              </tr>
              <tr v-for="(item, idx) in logs" :key="idx">
                <td class="mono">{{ item.time }}</td>
                <td class="mono">{{ item.center }}</td>
                <td class="mono">{{ item.cardNO }}</td>
                <td>{{ item.channel }}</td>
                <td>
                  <span :class="['pill', item.allowed ? 'pill-ok' : 'pill-err']">
                    {{ item.allowed ? '放行' : '攔截' }}
                  </span>
                </td>
                <td>{{ item.userName || '-' }}</td>
                <td class="mono">{{ item.code }}</td>
                <td>{{ item.message }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { doorControlApi } from '@/api/doorControlApi';

const cardInputRef = ref(null);
const loading = ref(false);
const errorMsg = ref('');
const latestResult = ref(null);
const logs = ref([]);

const form = reactive({
  center: 'BY001',
  cardNO: '',
});

function detectChannel(cardNo) {
  const len = String(cardNo || '').trim().length;
  if (len === 4 && cardNo !== '5291' && cardNo !== '1106') {
    return '員工通道 (4碼)';
  }
  return '會員／特權卡通道';
}

function isAllowed(res) {
  if (!res || typeof res !== 'object') return false;
  const codeStr = String(res.code ?? '');
  return codeStr === '0' || codeStr === '0000' || codeStr === '200';
}

function nowTimeStr() {
  return new Date().toLocaleTimeString('zh-TW', { hour12: false });
}

function resetForm() {
  form.cardNO = '';
  errorMsg.value = '';
  latestResult.value = null;
  cardInputRef.value?.focus();
}

function clearLogs() {
  logs.value = [];
  latestResult.value = null;
  errorMsg.value = '';
}

async function handleEnter() {
  if (!form.center || !form.cardNO) return;
  loading.value = true;
  errorMsg.value = '';

  const currentCenter = form.center;
  const currentCardNo = form.cardNO;
  const channel = detectChannel(currentCardNo);

  try {
    const res = await doorControlApi.enter(currentCenter, currentCardNo);
    latestResult.value = res;
    const allowed = isAllowed(res);

    logs.value.unshift({
      time: nowTimeStr(),
      center: currentCenter,
      cardNO: currentCardNo,
      channel,
      allowed,
      userName: res?.user_name || '',
      code: res?.code ?? '-',
      message: res?.message || (allowed ? '完成' : '未通過'),
    });

    form.cardNO = '';
    cardInputRef.value?.focus();
  } catch (err) {
    errorMsg.value = `門禁檢核失敗：${err?.message || err}`;
    logs.value.unshift({
      time: nowTimeStr(),
      center: currentCenter,
      cardNO: currentCardNo,
      channel,
      allowed: false,
      userName: '',
      code: 'ERR',
      message: err?.message || '請求失敗',
    });
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  cardInputRef.value?.focus();
});
</script>

<style scoped>
.dc-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.page-header h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 13px;
}
.alert-err {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.card {
  background: #fff;
  padding: 20px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 180px;
}
.wide-field {
  flex: 1;
  min-width: 280px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.actions {
  display: flex;
  gap: 10px;
}
.result-banner {
  border-radius: 8px;
  padding: 14px 16px;
  border: 1px solid transparent;
}
.ok-box {
  background: #ecfdf5;
  border-color: #a7f3d0;
  color: #065f46;
}
.deny-box {
  background: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}
.result-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.status-badge {
  font-weight: 700;
  font-size: 14px;
}
.result-main {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  font-size: 13px;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.mb-8 {
  margin-bottom: 8px;
}
.mt-16 {
  margin-top: 16px;
}
.table-wrap {
  overflow-x: auto;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th,
.data-table td {
  padding: 9px 10px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  white-space: nowrap;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.empty-td {
  text-align: center !important;
  padding: 24px !important;
  color: #9ca3af;
}
.pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}
.pill-ok {
  background: #d1fae5;
  color: #065f46;
}
.pill-err {
  background: #fee2e2;
  color: #991b1b;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 15px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>