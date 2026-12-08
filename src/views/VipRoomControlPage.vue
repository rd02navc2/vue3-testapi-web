<template>
  <div class="vip-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>VIP 室權限購買、進出與退費管理</h2>
          <p class="sub">整合 VIP 室扣點購買、刷卡進出與退費作業（/Surrounding/rest/dc/VipRoomControl）</p>
        </div>
        <button type="button" class="btn btn-outline" @click="clearLogs">
          清除作業紀錄
        </button>
      </header>

      <div v-if="errorMsg" class="alert alert-err">
        {{ errorMsg }}
      </div>

      <section class="card">
        <div class="tab-bar">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            :class="['tab-btn', { active: activeTab === tab.key }]"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Tab 1: VIP 室進出刷卡 (enter / exit) -->
        <template v-if="activeTab === 'access'">
          <form class="toolbar" @submit.prevent="handleAccess('enter')">
            <div class="field">
              <label>據點代號 (center) *</label>
              <input
                v-model.trim="accessForm.center"
                type="text"
                required
                placeholder="例如：BY001"
              />
            </div>

            <div class="field wide-field">
              <label>會員／員工卡號 (cardId) *</label>
              <input
                ref="accessCardInputRef"
                v-model.trim="accessForm.cardId"
                type="text"
                required
                placeholder="輸入卡號後按 Enter 刷卡進場，或點選離場"
              />
            </div>

            <div class="actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '處理中...' : '刷卡進場 (enter)' }}
              </button>
              <button
                type="button"
                class="btn btn-secondary"
                :disabled="loading || !accessForm.cardId"
                @click="handleAccess('exit')"
              >
                刷卡離場 (exit)
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 2: VIP 室扣點購買 (purchase) -->
        <template v-else-if="activeTab === 'purchase'">
          <form class="form-grid" @submit.prevent="handlePurchase">
            <div class="field">
              <label>據點代號 (center) *</label>
              <input
                v-model.trim="purchaseForm.center"
                type="text"
                required
                placeholder="例如：BY001"
              />
            </div>

            <div class="field">
              <label>操作人員帳號 (loginId) *</label>
              <input
                v-model.trim="purchaseForm.loginId"
                type="text"
                required
                placeholder="例如：admin"
              />
            </div>

            <div class="field">
              <label>會員卡號 (cardId) *</label>
              <input
                v-model.trim="purchaseForm.cardId"
                type="text"
                required
                placeholder="輸入會員卡號"
              />
            </div>

            <div class="field">
              <label>購買數量／點數 (totalQty) *</label>
              <input
                v-model.number="purchaseForm.totalQty"
                type="number"
                min="1"
                step="1"
                required
              />
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '送出中...' : '確認購買 VIP 室權限' }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 3: VIP 室退費作業 (refund) -->
        <template v-else>
          <form class="form-grid" @submit.prevent="handleRefund">
            <div class="field">
              <label>據點代號 (center) *</label>
              <input
                v-model.trim="refundForm.center"
                type="text"
                required
                placeholder="例如：BY001"
              />
            </div>

            <div class="field">
              <label>操作人員帳號 (loginId) *</label>
              <input
                v-model.trim="refundForm.loginId"
                type="text"
                required
                placeholder="例如：admin"
              />
            </div>

            <div class="field">
              <label>會員卡號 (cardId) *</label>
              <input
                v-model.trim="refundForm.cardId"
                type="text"
                required
                placeholder="輸入欲退費之會員卡號"
              />
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-danger" :disabled="loading">
                {{ loading ? '處理中...' : '執行 VIP 室退費' }}
              </button>
            </div>
          </form>
        </template>

        <!-- 最新回應卡片 -->
        <div
          v-if="latestResult"
          class="result-banner mt-16"
          :class="isSuccess(latestResult) ? 'ok-box' : 'deny-box'"
        >
          <div class="result-top">
            <span class="status-badge">
              {{ latestActionLabel }} — {{ isSuccess(latestResult) ? '成功' : '未完成／攔截' }}
            </span>
            <span class="mono">Code: {{ latestResult.code ?? '-' }}</span>
          </div>
          <div class="result-main">
            <div v-if="latestResult.user_name">
              <strong>姓名：</strong>{{ latestResult.user_name }}
            </div>
            <div><strong>訊息：</strong>{{ latestResult.message || '-' }}</div>
          </div>
        </div>

        <!-- 作業紀錄明細 -->
        <div class="table-wrap mt-16">
          <h3 class="section-title mb-8">近期 VIP 室作業紀錄</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>作業</th>
                <th>據點</th>
                <th>卡號</th>
                <th>人員</th>
                <th>結果</th>
                <th>姓名</th>
                <th>代碼</th>
                <th>訊息</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="logs.length === 0">
                <td colspan="9" class="empty-td">尚無 VIP 室作業紀錄</td>
              </tr>
              <tr v-for="(item, idx) in logs" :key="idx">
                <td class="mono">{{ item.time }}</td>
                <td>{{ item.action }}</td>
                <td class="mono">{{ item.center }}</td>
                <td class="mono">{{ item.cardId }}</td>
                <td>{{ item.loginId || '-' }}</td>
                <td>
                  <span :class="['pill', item.ok ? 'pill-ok' : 'pill-err']">
                    {{ item.ok ? '成功' : '失敗／提示' }}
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
import { vipRoomControlApi } from '@/api/vipRoomControlApi';

const tabs = [
  { key: 'access', label: '進出刷卡 (enter / exit)' },
  { key: 'purchase', label: '扣點購買 (purchase)' },
  { key: 'refund', label: '退費作業 (refund)' },
];

const activeTab = ref('access');
const loading = ref(false);
const errorMsg = ref('');
const latestResult = ref(null);
const latestActionLabel = ref('');
const logs = ref([]);
const accessCardInputRef = ref(null);

const accessForm = reactive({
  center: 'BY001',
  cardId: '',
});

const purchaseForm = reactive({
  center: 'BY001',
  loginId: 'admin',
  cardId: '',
  totalQty: 1,
});

const refundForm = reactive({
  center: 'BY001',
  loginId: 'admin',
  cardId: '',
});

function isSuccess(res) {
  if (!res || typeof res !== 'object') return false;
  const codeStr = String(res.code ?? '');
  return codeStr === '0' || codeStr === '0000' || codeStr === '200';
}

function nowTimeStr() {
  return new Date().toLocaleTimeString('zh-TW', { hour12: false });
}

function appendLog(entry) {
  logs.value.unshift({
    time: nowTimeStr(),
    ...entry,
  });
}

function clearLogs() {
  logs.value = [];
  latestResult.value = null;
  latestActionLabel.value = '';
  errorMsg.value = '';
}

function switchTab(key) {
  activeTab.value = key;
  errorMsg.value = '';
  if (key === 'access') {
    setTimeout(() => accessCardInputRef.value?.focus(), 0);
  }
}

async function handleAccess(mode) {
  if (!accessForm.center || !accessForm.cardId) return;
  loading.value = true;
  errorMsg.value = '';
  const center = accessForm.center;
  const cardId = accessForm.cardId;
  const actionText = mode === 'enter' ? '刷卡進場 (enter)' : '刷卡離場 (exit)';

  try {
    const res =
      mode === 'enter'
        ? await vipRoomControlApi.enter(center, cardId)
        : await vipRoomControlApi.exit(center, cardId);
    latestResult.value = res;
    latestActionLabel.value = actionText;
    appendLog({
      action: actionText,
      center,
      cardId,
      loginId: '',
      ok: isSuccess(res),
      userName: res?.user_name || '',
      code: res?.code ?? '-',
      message: res?.message || '',
    });
    accessForm.cardId = '';
    accessCardInputRef.value?.focus();
  } catch (err) {
    errorMsg.value = `${actionText}失敗：${err?.message || err}`;
    appendLog({
      action: actionText,
      center,
      cardId,
      loginId: '',
      ok: false,
      userName: '',
      code: 'ERR',
      message: err?.message || '請求失敗',
    });
  } finally {
    loading.value = false;
  }
}

async function handlePurchase() {
  if (!purchaseForm.center || !purchaseForm.loginId || !purchaseForm.cardId) return;
  if (!purchaseForm.totalQty || purchaseForm.totalQty < 1) {
    errorMsg.value = '購買數量 (totalQty) 需大於 0';
    return;
  }
  loading.value = true;
  errorMsg.value = '';
  const payload = { ...purchaseForm };
  const actionText = '扣點購買 (purchase)';

  try {
    const res = await vipRoomControlApi.purchase(payload);
    latestResult.value = res;
    latestActionLabel.value = actionText;
    appendLog({
      action: actionText,
      center: payload.center,
      cardId: payload.cardId,
      loginId: payload.loginId,
      ok: isSuccess(res),
      userName: res?.user_name || '',
      code: res?.code ?? '-',
      message: res?.message || '',
    });
    if (isSuccess(res)) {
      purchaseForm.cardId = '';
    }
  } catch (err) {
    errorMsg.value = `${actionText}失敗：${err?.message || err}`;
    appendLog({
      action: actionText,
      center: payload.center,
      cardId: payload.cardId,
      loginId: payload.loginId,
      ok: false,
      userName: '',
      code: 'ERR',
      message: err?.message || '請求失敗',
    });
  } finally {
    loading.value = false;
  }
}

async function handleRefund() {
  if (!refundForm.center || !refundForm.loginId || !refundForm.cardId) return;
  if (!window.confirm(`確定執行會員卡號「${refundForm.cardId}」的 VIP 室退費？`)) {
    return;
  }
  loading.value = true;
  errorMsg.value = '';
  const payload = { ...refundForm };
  const actionText = '退費作業 (refund)';

  try {
    const res = await vipRoomControlApi.refund(payload);
    latestResult.value = res;
    latestActionLabel.value = actionText;
    appendLog({
      action: actionText,
      center: payload.center,
      cardId: payload.cardId,
      loginId: payload.loginId,
      ok: isSuccess(res),
      userName: res?.user_name || '',
      code: res?.code ?? '-',
      message: res?.message || '',
    });
    if (isSuccess(res)) {
      refundForm.cardId = '';
    }
  } catch (err) {
    errorMsg.value = `${actionText}失敗：${err?.message || err}`;
    appendLog({
      action: actionText,
      center: payload.center,
      cardId: payload.cardId,
      loginId: payload.loginId,
      ok: false,
      userName: '',
      code: 'ERR',
      message: err?.message || '請求失敗',
    });
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  accessCardInputRef.value?.focus();
});
</script>

<style scoped>
.vip-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1240px;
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
.tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
}
.tab-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  color: #374151;
  border-radius: 6px;
  padding: 7px 14px;
  font-size: 13px;
  cursor: pointer;
}
.tab-btn.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 14px;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 14px;
}
.form-actions {
  grid-column: 1 / -1;
  display: flex;
  gap: 10px;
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
  flex-wrap: wrap;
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
.btn-secondary {
  background: #4b5563;
  color: #fff;
}
.btn-danger {
  background: #dc2626;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>
```[cite: 20, 21]