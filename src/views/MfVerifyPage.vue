<template>
  <div class="mf-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>EC 載具與交易驗證回拋作業 (verifyLP)</h2>
          <p class="sub">送出 VerifyLPRequest 並連動台新回拋檢核（POST /Surrounding/rest/ec/MF/verifyLP）</p>
        </div>
        <button type="button" class="btn btn-outline" @click="clearAll">
          清除紀錄與結果
        </button>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <section class="card">
        <form class="form-grid" @submit.prevent="handleVerify">
          <div class="field">
            <label>特店代號 (sMid) *</label>
            <input
              v-model.trim="form.sMid"
              type="text"
              required
              placeholder="例如：822000123456"
            />
          </div>

          <div class="field">
            <label>訂單編號 (orderNo) *</label>
            <input
              v-model.trim="form.orderNo"
              type="text"
              required
              placeholder="例如：ORD202612080001"
            />
          </div>

          <div class="field">
            <label>交易類別 (txType)</label>
            <input
              v-model.trim="form.txType"
              type="text"
              placeholder="例如：SALE"
            />
          </div>

          <div class="field">
            <label>回應代碼 (retCode) *</label>
            <input
              v-model.trim="form.retCode"
              type="text"
              required
              placeholder="例如：00"
            />
          </div>

          <div class="field">
            <label>回應訊息 (retMsg)</label>
            <input
              v-model.trim="form.retMsg"
              type="text"
              placeholder="例如：SUCCESS"
            />
          </div>

          <div class="field">
            <label>授權碼 (authIdResp)</label>
            <input
              v-model.trim="form.authIdResp"
              type="text"
              placeholder="例如：123456"
            />
          </div>

          <div class="field wide-col">
            <label>載具編號 (carrierId2)</label>
            <input
              v-model.trim="form.carrierId2"
              type="text"
              placeholder="例如：/ABC1234 或載具條碼"
            />
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '驗證中...' : '送出 verifyLP 驗證' }}
            </button>
            <button type="button" class="btn btn-outline" @click="resetForm">
              重設表單
            </button>
          </div>
        </form>

        <div v-if="latestResult" class="result-banner mt-16 ok-box">
          <div class="result-top">
            <span class="status-badge">驗證與回拋成功</span>
            <span class="mono">Code: {{ latestResult.code ?? '-' }}</span>
          </div>
          <div class="result-main">
            <div><strong>訂單編號：</strong><span class="mono">{{ lastOrderNo || '-' }}</span></div>
            <div><strong>系統訊息：</strong>{{ latestResult.message || '-' }}</div>
          </div>
        </div>

        <div class="table-wrap mt-16">
          <h3 class="section-title mb-8">近期驗證執行紀錄</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>特店代號 (sMid)</th>
                <th>訂單編號 (orderNo)</th>
                <th>交易類別</th>
                <th>retCode</th>
                <th>授權碼</th>
                <th>載具 (carrierId2)</th>
                <th>狀態</th>
                <th>回覆訊息</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="logs.length === 0">
                <td colspan="9" class="empty-td">尚無驗證執行紀錄</td>
              </tr>
              <tr v-for="(item, idx) in logs" :key="idx">
                <td class="mono">{{ item.time }}</td>
                <td class="mono">{{ item.sMid }}</td>
                <td class="mono">{{ item.orderNo }}</td>
                <td class="mono">{{ item.txType || '-' }}</td>
                <td class="mono">{{ item.retCode }}</td>
                <td class="mono">{{ item.authIdResp || '-' }}</td>
                <td class="mono">{{ item.carrierId2 || '-' }}</td>
                <td>
                  <span :class="['pill', item.ok ? 'pill-ok' : 'pill-err']">
                    {{ item.ok ? '成功' : '失敗' }}
                  </span>
                </td>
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
import { ref, reactive } from 'vue';
import { mfVerifyApi } from '@/api/mfVerifyApi';

const form = reactive({
  sMid: '',
  retCode: '00',
  txType: '',
  orderNo: '',
  retMsg: 'SUCCESS',
  authIdResp: '',
  carrierId2: '',
});

const loading = ref(false);
const latestResult = ref(null);
const lastOrderNo = ref('');
const logs = ref([]);

const alert = reactive({
  isError: false,
  message: '',
});

function notify(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function resetForm() {
  form.orderNo = '';
  form.retCode = '00';
  form.retMsg = 'SUCCESS';
  form.authIdResp = '';
  form.carrierId2 = '';
  notify(false, '');
}

function clearAll() {
  latestResult.value = null;
  lastOrderNo.value = '';
  logs.value = [];
  notify(false, '');
}

async function handleVerify() {
  if (!form.sMid || !form.orderNo || !form.retCode) return;
  loading.value = true;
  notify(false, '');

  const snapshot = { ...form };
  const timeStr = new Date().toLocaleTimeString('zh-TW', { hour12: false });

  try {
    const res = await mfVerifyApi.verifyLP(snapshot);
    latestResult.value = res;
    lastOrderNo.value = snapshot.orderNo;
    notify(false, res?.message || `訂單 ${snapshot.orderNo} 驗證與台新回拋完成`);

    logs.value.unshift({
      time: timeStr,
      ...snapshot,
      ok: true,
      message: res?.message || '作業完成',
    });
  } catch (err) {
    latestResult.value = null;
    notify(true, `verifyLP 驗證失敗：${err?.message || err}`);

    logs.value.unshift({
      time: timeStr,
      ...snapshot,
      ok: false,
      message: err?.message || '驗證失敗',
    });
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.mf-page {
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
.alert-ok {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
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
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
}
.wide-col {
  grid-column: 1 / -1;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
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
.form-actions {
  grid-column: 1 / -1;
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