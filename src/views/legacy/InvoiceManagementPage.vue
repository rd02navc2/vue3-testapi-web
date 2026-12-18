<template>
  <div class="invoice-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>發票查詢、驗證、補登與退貨扣點作業</h2>
          <p class="sub">整合 /Surrounding/rest/app/Invoice 會員發票、驗證、補登、影城補登與退貨扣點端點</p>
        </div>
        <button type="button" class="btn btn-outline" @click="clearAll">
          清除結果與紀錄
        </button>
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

        <!-- Tab 1: 會員發票查詢 -->
        <template v-if="activeTab === 'userInvoice'">
          <form class="form-grid" @submit.prevent="handleGetUserInvoice">
            <div class="field">
              <label>會員編號 (memberID) *</label>
              <input v-model.trim="userInvoiceForm.memberID" type="text" required placeholder="例如：M0001" />
            </div>
            <div class="field">
              <label>發票日期 (date) *</label>
              <input v-model.trim="userInvoiceForm.date" type="date" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '查詢中...' : '查詢會員發票' }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 2: 發票真偽與隨機碼／金額驗證 -->
        <template v-else-if="activeTab === 'validate'">
          <form class="form-grid" @submit.prevent="handleValidate">
            <div class="field">
              <label>發票號碼 (invoiceNo) *</label>
              <input v-model.trim="validateForm.invoiceNo" type="text" required placeholder="例如：AB12345678" />
            </div>
            <div class="field">
              <label>隨機碼／比對值 (randomNo) *</label>
              <input v-model.trim="validateForm.randomNo" type="text" required placeholder="例如：1234 或 uncheck" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '驗證中...' : '驗證發票' }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 3: 一般發票點數補登 -->
        <template v-else-if="activeTab === 'append'">
          <form class="form-grid" @submit.prevent="handleAppendInvoice">
            <div class="field">
              <label>會員編號 (memberID) *</label>
              <input v-model.trim="appendForm.memberID" type="text" required placeholder="例如：M0001" />
            </div>
            <div class="field">
              <label>卡號 (cardID) *</label>
              <input v-model.trim="appendForm.cardID" type="text" required placeholder="請輸入卡號" />
            </div>
            <div class="field">
              <label>發票號碼 (invoiceNo) *</label>
              <input v-model.trim="appendForm.invoiceNo" type="text" required placeholder="例如：AB12345678" />
            </div>
            <div class="field">
              <label>隨機碼 (randomNo) *</label>
              <input v-model.trim="appendForm.randomNo" type="text" required placeholder="例如：1234 或 uncheck" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '補登中...' : '執行發票補登' }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 4: 已核銷發票明細查詢 -->
        <template v-else-if="activeTab === 'used'">
          <form class="form-grid" @submit.prevent="handleGetInvoiceUsed">
            <div class="field wide-col">
              <label>發票號碼 (invoiceNo，支援逗號分隔多筆) *</label>
              <input v-model.trim="usedForm.invoiceNo" type="text" required placeholder="例如：AB12345678,CD87654321" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '查詢中...' : '查詢已核銷明細' }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 5: 影城／特定場域發票補登 -->
        <template v-else-if="activeTab === 'theater'">
          <form class="form-grid" @submit.prevent="handleTheaterAppend">
            <div class="field">
              <label>會員編號 (memberID) *</label>
              <input v-model.trim="theaterForm.memberID" type="text" required />
            </div>
            <div class="field">
              <label>卡號 (cardID) *</label>
              <input v-model.trim="theaterForm.cardID" type="text" required />
            </div>
            <div class="field">
              <label>發票號碼 (invoiceNo) *</label>
              <input v-model.trim="theaterForm.invoiceNo" type="text" required />
            </div>
            <div class="field">
              <label>發票總金額 (totalPrice) *</label>
              <input v-model.trim="theaterForm.totalPrice" type="text" required placeholder="例如：500" />
            </div>
            <div class="field">
              <label>發票日期 (invoiceDate) *</label>
              <input v-model.trim="theaterForm.invoiceDate" type="text" required placeholder="例如：2026-12-08 或 20261208" />
            </div>
            <div class="field">
              <label>點數類別 (pointType) *</label>
              <input v-model.trim="theaterForm.pointType" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '補登中...' : '執行影城發票補登' }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 6: 退貨補登（扣回點數） -->
        <template v-else>
          <form class="form-grid" @submit.prevent="handleAppendReturn">
            <div class="field">
              <label>會員編號 (memberId) *</label>
              <input v-model.trim="returnForm.memberId" type="text" required />
            </div>
            <div class="field">
              <label>發票號碼 (invoiceNo) *</label>
              <input v-model.trim="returnForm.invoiceNo" type="text" required />
            </div>
            <div class="field">
              <label>發票金額 (totalPrice) *</label>
              <input v-model.trim="returnForm.totalPrice" type="text" required />
            </div>
            <div class="field">
              <label>發票日期 (invoiceDate) *</label>
              <input v-model.trim="returnForm.invoiceDate" type="text" required placeholder="yyyy-MM-dd" />
            </div>
            <div class="field">
              <label>扣回點數 (point) *</label>
              <input v-model.number="returnForm.point" type="number" step="any" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '處理中...' : '執行退貨扣點' }}
              </button>
            </div>
          </form>
        </template>

        <!-- 列表型回應表格（getUserInvoice / getInvoiceUsed） -->
        <div v-if="listRows.length > 0" class="table-wrap mt-16">
          <div class="section-header mb-8">
            <h3 class="section-title">查詢結果清單</h3>
            <span class="stat-pill">共 <strong>{{ listRows.length }}</strong> 筆</span>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th v-for="col in listColumns" :key="col">{{ col }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, idx) in listRows" :key="idx">
                <td class="mono">{{ idx + 1 }}</td>
                <td v-for="col in listColumns" :key="col">{{ formatCell(row[col]) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 單筆物件回應明細 -->
        <div v-if="objectEntries.length > 0" class="result-panel mt-16">
          <h3 class="section-title mb-8">單筆作業回應內容</h3>
          <dl class="kv-grid">
            <div v-for="[k, v] in objectEntries" :key="k">
              <dt>{{ k }}</dt>
              <dd class="mono">{{ formatCell(v) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 操作紀錄 -->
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
import { invoiceApi } from '@/api/invoiceApi';

const tabs = [
  { key: 'userInvoice', label: '會員發票查詢' },
  { key: 'validate', label: '發票驗證' },
  { key: 'append', label: '發票點數補登' },
  { key: 'used', label: '已核銷明細' },
  { key: 'theater', label: '影城發票補登' },
  { key: 'return', label: '退貨扣點' },
];

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const activeTab = ref('userInvoice');
const loading = ref(false);
const latestResult = ref(null);
const logs = ref([]);

const alert = reactive({
  isError: false,
  message: '',
});

const userInvoiceForm = reactive({
  memberID: '',
  date: todayIso(),
});

const validateForm = reactive({
  invoiceNo: '',
  randomNo: 'uncheck',
});

const appendForm = reactive({
  memberID: '',
  cardID: '',
  invoiceNo: '',
  randomNo: 'uncheck',
});

const usedForm = reactive({
  invoiceNo: '',
});

const theaterForm = reactive({
  memberID: '',
  cardID: '',
  invoiceNo: '',
  totalPrice: '',
  invoiceDate: todayIso(),
  pointType: '',
});

const returnForm = reactive({
  memberId: '',
  invoiceNo: '',
  totalPrice: '',
  invoiceDate: todayIso(),
  point: 0,
});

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
  logs.value = [];
  notify(false, '');
}

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

const listRows = computed(() => {
  return Array.isArray(latestResult.value) ? latestResult.value : [];
});

const listColumns = computed(() => {
  const set = new Set();
  for (const row of listRows.value) {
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
  return Object.entries(data).filter(
    ([, v]) => v !== null && v !== undefined && v !== ''
  );
});

function recordLog(endpoint, ok, message) {
  logs.value.unshift({
    time: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
    endpoint,
    ok,
    message,
  });
}

async function handleGetUserInvoice() {
  loading.value = true;
  notify(false, '');
  const endpoint = `/getUserInvoice/${userInvoiceForm.memberID}/${userInvoiceForm.date}`;
  try {
    const res = await invoiceApi.getUserInvoice(userInvoiceForm.memberID, userInvoiceForm.date);
    latestResult.value = res;
    const count = Array.isArray(res) ? res.length : 0;
    const msg = `查詢完成，共 ${count} 筆發票紀錄`;
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `查詢失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleValidate() {
  loading.value = true;
  notify(false, '');
  const endpoint = `/validate/${validateForm.invoiceNo}/${validateForm.randomNo}`;
  try {
    const res = await invoiceApi.validate(validateForm.invoiceNo, validateForm.randomNo);
    latestResult.value = res;
    const msg = res?.message || '發票驗證完成';
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `發票驗證失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleAppendInvoice() {
  loading.value = true;
  notify(false, '');
  const endpoint = `/appendInvoice/${appendForm.memberID}`;
  try {
    const res = await invoiceApi.appendInvoice(appendForm.memberID, appendForm);
    latestResult.value = res;
    const msg = res?.message || `發票 ${appendForm.invoiceNo} 補登完成`;
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `發票補登失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleGetInvoiceUsed() {
  loading.value = true;
  notify(false, '');
  const endpoint = '/getInvoiceUsed';
  try {
    const res = await invoiceApi.getInvoiceUsed(usedForm.invoiceNo);
    latestResult.value = res;
    const count = Array.isArray(res) ? res.length : 0;
    const msg = `查詢已核銷明細完成，共 ${count} 筆`;
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `查詢已核銷明細失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleTheaterAppend() {
  loading.value = true;
  notify(false, '');
  const endpoint = `/TheaterAppend/${theaterForm.memberID}`;
  try {
    const res = await invoiceApi.theaterAppend(theaterForm.memberID, theaterForm);
    latestResult.value = res;
    const msg = res?.message || `影城發票 ${theaterForm.invoiceNo} 補登完成`;
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `影城發票補登失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleAppendReturn() {
  loading.value = true;
  notify(false, '');
  const endpoint = `/AppendReturn/${returnForm.memberId}`;
  try {
    const res = await invoiceApi.appendReturn(returnForm.memberId, returnForm);
    latestResult.value = res;
    const msg = res?.message || `發票 ${returnForm.invoiceNo} 退貨扣點完成`;
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `退貨扣點失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.invoice-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1280px;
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
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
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
  gap: 10px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.stat-pill {
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 12px;
  color: #374151;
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
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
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
