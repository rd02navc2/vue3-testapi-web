<template>
  <div class="finance-page">
    <div class="finance-container">
      <header class="finance-header">
        <div>
          <h2>電商財務對帳查詢 (/Yahoo/rest/Finance)</h2>
          <p class="finance-sub">
            查詢各平台訂單（getOrder）、運費（getShippingFee）、退貨（getReturn）與退貨手續費（getReturnFee）
          </p>
        </div>
        <div class="header-actions">
          <span class="badge">查詢筆數：<strong>{{ rows.length }}</strong></span>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="loading || rows.length === 0"
            @click="exportCsv"
          >
            匯出 CSV
          </button>
          <button type="button" class="btn btn-outline" @click="resetQuery">重設條件</button>
        </div>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <!-- 模式分頁與查詢條件 -->
      <section class="card">
        <div class="tab-bar mb-16">
          <button
            v-for="tab in modeTabs"
            :key="tab.key"
            type="button"
            :class="['tab-btn', { active: activeMode === tab.key }]"
            @click="switchMode(tab.key)"
          >
            {{ tab.label }}
          </button>
        </div>

        <form class="form-grid" @submit.prevent="fetchReport">
          <div class="field">
            <label>電商平台 (platform) *</label>
            <select v-model="filters.platform" required>
              <option v-for="p in availablePlatforms" :key="p.value" :value="p.value">
                {{ p.label }}
              </option>
            </select>
          </div>

          <div class="field">
            <label>帳期月份 (sale_s_date) *</label>
            <input v-model="filters.sale_s_date" type="month" required />
          </div>

          <div class="field">
            <label>廠商／公司編號 (search_cno)</label>
            <input
              v-model.trim="filters.search_cno"
              type="text"
              placeholder="選填，輸入 c_no 篩選"
            />
          </div>

          <div class="field">
            <label>預估帳期區間</label>
            <input :value="periodRangeText" type="text" readonly class="readonly-input mono" />
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '查詢中...' : '查詢對帳資料' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 統計摘要 -->
      <section v-if="rows.length > 0" class="summary-grid">
        <div class="summary-card">
          <span class="summary-label">總筆數</span>
          <strong class="summary-val mono">{{ rows.length.toLocaleString('zh-TW') }}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">數量合計 (Amount)</span>
          <strong class="summary-val mono">{{ totalAmount.toLocaleString('zh-TW') }}</strong>
        </div>
        <div v-if="activeMode !== 'returnFee'" class="summary-card">
          <span class="summary-label">成本／金額合計 (CostPrice)</span>
          <strong class="summary-val mono">{{ totalCostPrice.toLocaleString('zh-TW') }}</strong>
        </div>
        <div v-if="activeMode === 'returnFee'" class="summary-card">
          <span class="summary-label">退貨手續費合計 (ShippingFee)</span>
          <strong class="summary-val mono">{{ totalShippingFee.toLocaleString('zh-TW') }}</strong>
        </div>
      </section>

      <!-- 明細表格 -->
      <section class="card">
        <div class="section-top mb-12">
          <h3 class="section-title">{{ currentTabLabel }} 明細 (rows)</h3>
          <span class="mono page-meta">平台：{{ filters.platform }}｜帳期：{{ filters.sale_s_date || '-' }}</span>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th v-for="col in currentColumns" :key="col.key" :class="{ 'num-col': col.isNum }">
                  {{ col.label }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td :colspan="currentColumns.length + 1" class="empty-cell">資料查詢中，請稍候...</td>
              </tr>
              <tr v-else-if="rows.length === 0">
                <td :colspan="currentColumns.length + 1" class="empty-cell">查無符合條件的對帳資料</td>
              </tr>
              <tr
                v-for="(row, idx) in rows"
                :key="`${row.transaction_id || ''}-${row.order_id || ''}-${row.return_id || idx}-${idx}`"
              >
                <td class="mono">{{ idx + 1 }}</td>
                <td
                  v-for="col in currentColumns"
                  :key="col.key"
                  :class="['mono', { 'num-col': col.isNum }]"
                >
                  {{ col.isNum ? formatNumber(row[col.key]) : formatText(row[col.key]) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue';
import { financeApi } from '@/api/financeApi';

const modeTabs = [
  { key: 'order', label: '訂單資料 (getOrder)' },
  { key: 'shippingFee', label: '運費資料 (getShippingFee)' },
  { key: 'return', label: '退貨資料 (getReturn)' },
  { key: 'returnFee', label: '退貨手續費 (getReturnFee)' },
];

const allPlatforms = [
  { value: 'Yahoo', label: 'Yahoo' },
  { value: 'Rakuten', label: 'Rakuten' },
  { value: 'PChome', label: 'PChome' },
  { value: 'momo', label: 'momo' },
];

const columnsByMode = {
  order: [
    { key: 'transaction_id', label: '交易編號 (transaction_id)' },
    { key: 'order_id', label: '訂單編號 (order_id)' },
    { key: 'TransferDate', label: '撥款/轉帳日 (TransferDate)' },
    { key: 'ProductId', label: '商品編號 (ProductId)' },
    { key: 'CustomizedProductId', label: '客製商品編號 (CustomizedProductId)' },
    { key: 'ProductName', label: '商品名稱 (ProductName)' },
    { key: 'Spec', label: '規格 (Spec)' },
    { key: 'Amount', label: '數量 (Amount)', isNum: true },
    { key: 'OrderShippingDate', label: '出貨日 (OrderShippingDate)' },
    { key: 'BuyerConfirmDate', label: '買家確認日 (BuyerConfirmDate)' },
    { key: 'EntryAccountDate', label: '入帳日 (EntryAccountDate)' },
    { key: 'order_status', label: '訂單狀態 (order_status)' },
    { key: 'CostPrice', label: '成本金額 (CostPrice)', isNum: true },
  ],
  shippingFee: [
    { key: 'transaction_id', label: '交易編號 (transaction_id)' },
    { key: 'order_id', label: '訂單編號 (order_id)' },
    { key: 'TransferDate', label: '撥款/轉帳日 (TransferDate)' },
    { key: 'ProductId', label: '商品編號 (ProductId)' },
    { key: 'CustomizedProductId', label: '客製商品編號 (CustomizedProductId)' },
    { key: 'ProductName', label: '商品名稱 (ProductName)' },
    { key: 'Spec', label: '規格 (Spec)' },
    { key: 'Amount', label: '數量 (Amount)', isNum: true },
    { key: 'OrderShippingDate', label: '出貨日 (OrderShippingDate)' },
    { key: 'BuyerConfirmDate', label: '買家確認日 (BuyerConfirmDate)' },
    { key: 'EntryAccountDate', label: '入帳日 (EntryAccountDate)' },
    { key: 'order_status', label: '訂單狀態 (order_status)' },
    { key: 'CostPrice', label: '運費成本 (CostPrice)', isNum: true },
  ],
  return: [
    { key: 'transaction_id', label: '交易編號 (transaction_id)' },
    { key: 'order_id', label: '訂單編號 (order_id)' },
    { key: 'ReturnCreateDate', label: '退貨建立日 (ReturnCreateDate)' },
    { key: 'ProductId', label: '商品編號 (ProductId)' },
    { key: 'CustomizedProductId', label: '客製商品編號 (CustomizedProductId)' },
    { key: 'ProductName', label: '商品名稱 (ProductName)' },
    { key: 'Spec', label: '規格 (Spec)' },
    { key: 'Amount', label: '數量 (Amount)', isNum: true },
    { key: 'return_id', label: '退貨單號 (return_id)' },
    { key: 'ReturnDebitDate', label: '退貨扣款日 (ReturnDebitDate)' },
    { key: 'order_status', label: '訂單狀態 (order_status)' },
    { key: 'CostPrice', label: '退貨成本 (CostPrice)', isNum: true },
  ],
  returnFee: [
    { key: 'transaction_id', label: '交易編號 (transaction_id)' },
    { key: 'order_id', label: '訂單編號 (order_id)' },
    { key: 'ReturnCreateDate', label: '退貨建立日 (ReturnCreateDate)' },
    { key: 'ProductId', label: '商品編號 (ProductId)' },
    { key: 'CustomizedProductId', label: '客製商品編號 (CustomizedProductId)' },
    { key: 'ProductName', label: '商品名稱 (ProductName)' },
    { key: 'Spec', label: '規格 (Spec)' },
    { key: 'Amount', label: '數量 (Amount)', isNum: true },
    { key: 'return_id', label: '退貨單號 (return_id)' },
    { key: 'ShippingFee', label: '退貨手續費 (ShippingFee)', isNum: true },
  ],
};

function currentYearMonth() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

const activeMode = ref('order');
const loading = ref(false);
const rows = ref([]);

const alert = reactive({
  isError: false,
  message: '',
});

const filters = reactive({
  platform: 'Yahoo',
  sale_s_date: currentYearMonth(),
  search_cno: '',
});

const availablePlatforms = computed(() => {
  if (activeMode.value === 'shippingFee') {
    return allPlatforms.filter((p) => ['Yahoo', 'Rakuten', 'PChome'].includes(p.value));
  }
  if (activeMode.value === 'returnFee') {
    return allPlatforms.filter((p) => ['Yahoo', 'PChome'].includes(p.value));
  }
  return allPlatforms;
});

watch(availablePlatforms, (list) => {
  if (!list.some((item) => item.value === filters.platform)) {
    filters.platform = list[0]?.value || 'Yahoo';
  }
});

const currentTabLabel = computed(() => {
  return modeTabs.find((t) => t.key === activeMode.value)?.label || '';
});

const currentColumns = computed(() => {
  return columnsByMode[activeMode.value] || columnsByMode.order;
});

const periodRangeText = computed(() => {
  const ym = filters.sale_s_date;
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return '請選擇帳期月份';

  const [yStr, mStr] = ym.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const base = new Date(year, monthIndex, 1);

  const fmt = (dt) => {
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  };

  if (filters.platform === 'Yahoo') {
    const start = new Date(year, monthIndex - 1, 26);
    const end = new Date(base.getFullYear(), base.getMonth(), 25);
    return `${fmt(start)} ~ ${fmt(end)}`;
  }

  if (filters.platform === 'Rakuten' || filters.platform === 'PChome') {
    const start = new Date(year, monthIndex - 1, 21);
    const end = new Date(base.getFullYear(), base.getMonth(), 20);
    return `${fmt(start)} ~ ${fmt(end)}`;
  }

  return '依平台設定';
});

const totalAmount = computed(() => {
  return rows.value.reduce((sum, r) => sum + (Number(r?.Amount) || 0), 0);
});

const totalCostPrice = computed(() => {
  return rows.value.reduce((sum, r) => sum + (Number(r?.CostPrice) || 0), 0);
});

const totalShippingFee = computed(() => {
  return rows.value.reduce((sum, r) => sum + (Number(r?.ShippingFee) || 0), 0);
});

function setAlert(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function switchMode(mode) {
  activeMode.value = mode;
  rows.value = [];
  setAlert(false, '');
}

function resetQuery() {
  filters.platform = availablePlatforms.value[0]?.value || 'Yahoo';
  filters.sale_s_date = currentYearMonth();
  filters.search_cno = '';
  rows.value = [];
  setAlert(false, '');
}

function formatText(val) {
  if (val === null || val === undefined || val === '') return '-';
  return String(val);
}

function formatNumber(val) {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  return Number.isNaN(num) ? String(val) : num.toLocaleString('zh-TW');
}

function escapeCsvCell(val) {
  const text = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportCsv() {
  if (rows.value.length === 0) return;

  const cols = currentColumns.value;
  const lines = [
    cols.map((c) => escapeCsvCell(c.key)).join(','),
    ...rows.value.map((r) => cols.map((c) => escapeCsvCell(r?.[c.key])).join(',')),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `finance_${activeMode.value}_${filters.platform}_${filters.sale_s_date || 'all'}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function fetchReport() {
  if (!filters.sale_s_date) {
    setAlert(true, '請選擇帳期月份 (sale_s_date)');
    return;
  }

  loading.value = true;
  setAlert(false, '');

  try {
    const payload = {
      platform: filters.platform,
      sale_s_date: filters.sale_s_date,
      search_cno: filters.search_cno,
    };

    let res;
    if (activeMode.value === 'order') {
      res = await financeApi.getOrder(payload);
    } else if (activeMode.value === 'shippingFee') {
      res = await financeApi.getShippingFee(payload);
    } else if (activeMode.value === 'return') {
      res = await financeApi.getReturn(payload);
    } else {
      res = await financeApi.getReturnFee(payload);
    }

    if (res?.Success !== 'Y') {
      rows.value = [];
      setAlert(true, res?.ErrorMessage || '查詢對帳資料失敗');
      return;
    }

    const list = Array.isArray(res?.rows) ? res.rows : [];
    rows.value = list;
    setAlert(false, `查詢成功，共 ${list.length} 筆資料`);
  } catch (err) {
    rows.value = [];
    setAlert(true, `查詢發生錯誤：${err?.message || err}`);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.finance-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.finance-container {
  max-width: 1440px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.finance-header {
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
.finance-header h2 {
  margin: 0;
  font-size: 20px;
}
.finance-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.badge {
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 5px 13px;
  font-size: 12px;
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
  align-items: end;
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
.readonly-input {
  background: #f9fafb !important;
  color: #4b5563;
}
.form-actions {
  grid-column: 1 / -1;
  display: flex;
  gap: 10px;
}
.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.summary-card {
  background: #fff;
  border-radius: 8px;
  padding: 14px 18px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.summary-label {
  font-size: 12px;
  color: #6b7280;
}
.summary-val {
  font-size: 18px;
  color: #111827;
}
.section-top {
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
.page-meta {
  font-size: 12px;
  color: #4b5563;
}
.mb-12 {
  margin-bottom: 12px;
}
.mb-16 {
  margin-bottom: 16px;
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
  padding: 9px 11px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  white-space: nowrap;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.num-col {
  text-align: right !important;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.empty-cell {
  text-align: center !important;
  padding: 28px !important;
  color: #9ca3af;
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
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>