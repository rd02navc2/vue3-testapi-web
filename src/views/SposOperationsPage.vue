<template>
  <div class="spos-page">
    <div class="spos-container">
      <header class="spos-header">
        <div>
          <h2>SPOS 會員、付款方式、商品查詢與交易批次上傳作業</h2>
          <p class="spos-sub">
            整合 MemberController、PaymentController、ProductController 與 TransactionController（/Surrounding/rest/spos）
          </p>
        </div>
        <div class="header-right">
          <button type="button" class="btn btn-outline" :disabled="loading" @click="handleGetPaymentType">
            載入付款方式 (getPaymentType)
          </button>
          <button type="button" class="btn btn-outline" @click="clearAll">
            清除結果與紀錄
          </button>
        </div>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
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

        <!-- Tab 1: 會員查詢 -->
        <template v-if="activeTab === 'member'">
          <form class="form-grid" @submit.prevent="handleGetMember">
            <div class="field">
              <label>會員卡號或手機號碼 (cardID) *</label>
              <input
                v-model.trim="memberForm.cardID"
                type="text"
                required
                placeholder="輸入卡號或手機號碼"
              />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                查詢會員資料 (getMemberByCardID)
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 2: 商品查詢 -->
        <template v-else-if="activeTab === 'product'">
          <form class="form-grid" @submit.prevent="handleGetProduct">
            <div class="field">
              <label>商品條碼 / 編號 (pNO) *</label>
              <input
                v-model.trim="productForm.pNO"
                type="text"
                required
                placeholder="輸入商品條碼或編號"
              />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                查詢商品資訊 (getProductByPNO)
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 3: 付款方式列表 -->
        <template v-else-if="activeTab === 'payment'">
          <div class="form-grid">
            <div class="form-actions">
              <button type="button" class="btn btn-primary" :disabled="loading" @click="handleGetPaymentType">
                重新查詢付款方式 (getPaymentType)
              </button>
            </div>
          </div>
          <div class="table-wrap mt-16">
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th v-for="col in paymentColumns" :key="col">{{ col }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="paymentList.length === 0">
                  <td :colspan="paymentColumns.length + 1" class="empty-td">
                    尚無付款方式資料，請點擊上方按鈕查詢
                  </td>
                </tr>
                <tr v-for="(row, idx) in paymentList" :key="idx">
                  <td class="mono">{{ idx + 1 }}</td>
                  <td v-for="col in paymentColumns" :key="col">{{ formatCell(row[col]) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 4: SPOS 交易批次上傳 -->
        <template v-else>
          <div class="form-grid">
            <div class="field wide-col">
              <label>Authorization Bearer Token（預設對應 regalscan:abcd@1234 MD5）</label>
              <div class="token-row">
                <input
                  v-model.trim="uploadAuth"
                  type="text"
                  placeholder="Bearer <md5-token>"
                />
                <button type="button" class="btn btn-outline btn-sm" @click="resetDefaultAuth">
                  重設預設 Token
                </button>
              </div>
            </div>
          </div>

          <div class="section-header mt-16 mb-8">
            <h3 class="section-title">交易單據清單 (List&lt;SPOSBean&gt;)</h3>
            <div class="header-right">
              <button type="button" class="btn btn-outline btn-sm" @click="addTransactionBean">
                + 新增一筆 SPOSBean
              </button>
              <button type="button" class="btn btn-outline btn-sm" @click="toggleRawJsonMode">
                {{ rawJsonMode ? '切換表單模式' : '切換原始 JSON 模式' }}
              </button>
            </div>
          </div>

          <template v-if="!rawJsonMode">
            <div
              v-for="(tx, tIdx) in transactions"
              :key="tIdx"
              class="tx-box"
            >
              <div class="section-header mb-8">
                <strong>第 {{ tIdx + 1 }} 筆交易 (SPOSBean)</strong>
                <button
                  v-if="transactions.length > 1"
                  type="button"
                  class="btn btn-danger btn-sm"
                  @click="removeTransactionBean(tIdx)"
                >
                  移除此筆
                </button>
              </div>

              <div class="form-grid">
                <div class="field">
                  <label>TC_PSA_FILE (單頭欄位 JSON / 鍵值)</label>
                  <input
                    v-model="tx.psaRaw"
                    type="text"
                    placeholder='例如 {"tcPsa01":"C001","tcPsa06":"01"}'
                  />
                </div>
                <div class="field">
                  <label>TC_PSB_FILE (商品明細陣列 JSON)</label>
                  <input
                    v-model="tx.psbRaw"
                    type="text"
                    placeholder='例如 [{"pNo":"P001","qty":1}]'
                  />
                </div>
                <div class="field">
                  <label>TC_PSC_FILE (付款/促銷明細陣列 JSON)</label>
                  <input
                    v-model="tx.pscRaw"
                    type="text"
                    placeholder='例如 [{"payType":"CASH","amt":100}]'
                  />
                </div>
              </div>
            </div>
          </template>

          <template v-else>
            <div class="field mt-8">
              <label>SPOSBean 陣列 JSON</label>
              <textarea
                v-model="rawJsonText"
                rows="10"
                class="json-textarea mono"
              />
            </div>
          </template>

          <div class="form-actions mt-16">
            <button type="button" class="btn btn-primary" :disabled="loading" @click="handleUploadTransactions">
              批次上傳交易明細 (Transaction/upload)
            </button>
          </div>
        </template>

        <!-- 單筆物件回應明細 -->
        <div v-if="objectEntries.length > 0" class="result-panel mt-16">
          <h3 class="section-title mb-8">最新回應內容</h3>
          <dl class="kv-grid">
            <div v-for="[k, v] in objectEntries" :key="k">
              <dt>{{ k }}</dt>
              <dd class="mono">{{ formatCell(v) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 近期操作紀錄 -->
        <div class="table-wrap mt-16">
          <h3 class="section-title mb-8">近期操作紀錄</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>端點</th>
                <th>狀態</th>
                <th>訊息</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="logs.length === 0">
                <td colspan="4" class="empty-td">尚無操作紀錄</td>
              </tr>
              <tr v-for="(item, idx) in logs" :key="idx">
                <td class="mono">{{ item.time }}</td>
                <td class="mono">{{ item.endpoint }}</td>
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
import { ref, reactive, computed } from 'vue';
import { sposApi } from '@/api/sposApi';

const DEFAULT_BEARER = 'Bearer 7372ea89fbaf48ea6937a5b4b08b7066';

const tabs = [
  { key: 'member', label: '會員查詢 (Member)' },
  { key: 'product', label: '商品查詢 (Product)' },
  { key: 'payment', label: '付款方式 (Payment)' },
  { key: 'transaction', label: '交易批次上傳 (Transaction)' },
];

const activeTab = ref('member');
const loading = ref(false);
const latestResult = ref(null);
const paymentList = ref([]);
const logs = ref([]);
const rawJsonMode = ref(false);
const uploadAuth = ref(DEFAULT_BEARER);

const alert = reactive({
  isError: false,
  message: '',
});

const memberForm = reactive({
  cardID: '',
});

const productForm = reactive({
  pNO: '',
});

function createEmptyTx() {
  return {
    psaRaw: '{}',
    psbRaw: '[]',
    pscRaw: '[]',
  };
}

const transactions = ref([createEmptyTx()]);
const rawJsonText = ref(
  JSON.stringify(
    [
      {
        TC_PSA_FILE: {},
        TC_PSB_FILE: [],
        TC_PSC_FILE: [],
      },
    ],
    null,
    2
  )
);

function notify(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function switchTab(key) {
  activeTab.value = key;
  notify(false, '');
}

function clearAll() {
  latestResult.value = null;
  paymentList.value = [];
  logs.value = [];
  notify(false, '');
}

function resetDefaultAuth() {
  uploadAuth.value = DEFAULT_BEARER;
}

function addTransactionBean() {
  transactions.value.push(createEmptyTx());
}

function removeTransactionBean(idx) {
  transactions.value.splice(idx, 1);
}

function parseJsonSafe(str, fallback, label) {
  const trimmed = (str || '').trim();
  if (!trimmed) return fallback;
  try {
    return JSON.parse(trimmed);
  } catch {
    throw new Error(`${label} JSON 格式不正確`);
  }
}

function buildPayloadFromForms() {
  return transactions.value.map((item, index) => ({
    TC_PSA_FILE: parseJsonSafe(item.psaRaw, {}, `第 ${index + 1} 筆 TC_PSA_FILE`),
    TC_PSB_FILE: parseJsonSafe(item.psbRaw, [], `第 ${index + 1} 筆 TC_PSB_FILE`),
    TC_PSC_FILE: parseJsonSafe(item.pscRaw, [], `第 ${index + 1} 筆 TC_PSC_FILE`),
  }));
}

function toggleRawJsonMode() {
  if (!rawJsonMode.value) {
    try {
      rawJsonText.value = JSON.stringify(buildPayloadFromForms(), null, 2);
      rawJsonMode.value = true;
      notify(false, '');
    } catch (err) {
      notify(true, err.message);
    }
  } else {
    try {
      const parsed = JSON.parse(rawJsonText.value);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('原始 JSON 必須為非空陣列');
      }
      transactions.value = parsed.map((bean) => ({
        psaRaw: JSON.stringify(bean?.TC_PSA_FILE ?? {}),
        psbRaw: JSON.stringify(bean?.TC_PSB_FILE ?? []),
        pscRaw: JSON.stringify(bean?.TC_PSC_FILE ?? []),
      }));
      rawJsonMode.value = false;
      notify(false, '');
    } catch (err) {
      notify(true, `無法切回表單模式：${err.message}`);
    }
  }
}

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

const paymentColumns = computed(() => {
  const set = new Set();
  for (const row of paymentList.value) {
    if (row && typeof row === 'object') {
      Object.keys(row).forEach((k) => {
        if (row[k] !== null && row[k] !== undefined) set.add(k);
      });
    }
  }
  return Array.from(set);
});

const objectEntries = computed(() => {
  const data = latestResult.value;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  return Object.entries(data).filter(([, v]) => v !== null && v !== undefined && v !== '');
});

function recordLog(endpoint, ok, message) {
  logs.value.unshift({
    time: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
    endpoint,
    ok,
    message,
  });
}

async function runAction(endpoint, fn, successText) {
  loading.value = true;
  notify(false, '');
  try {
    const res = await fn();
    latestResult.value = res;
    const msg =
      typeof successText === 'function' ? successText(res) : res?.message || successText || '執行完成';
    const isLogicalFail =
      res &&
      typeof res === 'object' &&
      (res.code === '400' || res.code === '401' || res.code === 'not_found');
    notify(Boolean(isLogicalFail), msg);
    recordLog(endpoint, !isLogicalFail, msg);
    return res;
  } catch (err) {
    latestResult.value = null;
    const msg = `作業失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
    return null;
  } finally {
    loading.value = false;
  }
}

function handleGetMember() {
  runAction(
    '/Member/getMemberByCardID',
    () => sposApi.getMemberByCardID(memberForm.cardID),
    (res) => `${res?.code || ''} ${res?.lpj03 || res?.message || '會員查詢完成'}`.trim()
  );
}

function handleGetProduct() {
  runAction(
    `/Product/getProductByPNO/${productForm.pNO}`,
    () => sposApi.getProductByPNO(productForm.pNO),
    (res) =>
      `${res?.code || ''} ${res?.p_name || res?.message || '商品查詢完成'}${
        res?.price !== undefined ? `（價格：${res.price}）` : ''
      }`.trim()
  );
}

async function handleGetPaymentType() {
  const res = await runAction(
    '/Payment/getPaymentType',
    () => sposApi.getPaymentType(),
    (data) => `取得 ${Array.isArray(data) ? data.length : 0} 筆付款方式`
  );
  if (Array.isArray(res)) {
    paymentList.value = res;
  }
}

function handleUploadTransactions() {
  let payload;
  try {
    payload = rawJsonMode.value ? JSON.parse(rawJsonText.value) : buildPayloadFromForms();
    if (!Array.isArray(payload)) {
      throw new Error('上傳內容必須為 SPOSBean 陣列');
    }
  } catch (err) {
    const msg = `參數驗證失敗：${err.message}`;
    notify(true, msg);
    recordLog('/Transaction/upload', false, msg);
    return;
  }

  runAction(
    '/Transaction/upload',
    () => sposApi.uploadTransactions(payload, uploadAuth.value),
    (res) => `${res?.code || ''} ${res?.message || '交易批次上傳完成'}`.trim()
  );
}
</script>

<style scoped>
.spos-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.spos-container {
  max-width: 1320px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.spos-header {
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
.spos-header h2 {
  margin: 0;
  font-size: 20px;
}
.spos-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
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
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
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
.field input,
.field select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.token-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.token-row input {
  flex: 1;
}
.tx-box {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 14px;
  margin-bottom: 12px;
  background: #fcfcfd;
}
.json-textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 10px;
  font-size: 12px;
  background: #fff;
}
.form-actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.result-panel {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 14px 16px;
  background: #fcfcfd;
}
.kv-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 10px;
}
.kv-grid dt {
  font-size: 11px;
  color: #6b7280;
  margin-bottom: 2px;
}
.kv-grid dd {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  word-break: break-all;
}
.mb-8 {
  margin-bottom: 8px;
}
.mt-8 {
  margin-top: 8px;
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
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-primary {
  background: #2563eb;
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
