<template>
  <div class="line-report-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>LineReport 交易統計 Dashboard</h1>
        <p class="dash-sub">完整串接 /LineReport/getLineCounter API、Mock 開關與本地假資料</p>
      </div>

      <div class="mock-box">
        <span :class="['mode-tag', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式（本地假資料）' : 'LIVE 模式（後端 API）' }}
        </span>
        <label class="switch-label">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleToggleMock($event.target.checked)"
          />
          <span class="switch-track"></span>
          <span class="switch-text">Mock 開關</span>
        </label>
      </div>
    </header>

    <div v-if="banner.text" :class="['banner', `is-${banner.type}`]">
      <span>{{ banner.text }}</span>
      <button type="button" class="banner-x" @click="banner.text = ''">✕</button>
    </div>

    <!-- 查詢條件 -->
    <section class="panel">
      <div class="panel-head">
        <h2>查詢條件 (getLineCounter)</h2>
        <div class="inline-actions">
          <label class="field-inline">
            <span>起日</span>
            <input type="date" v-model="queryForm.sFromDate" />
          </label>
          <label class="field-inline">
            <span>迄日</span>
            <input type="date" v-model="queryForm.sEndDate" />
          </label>
          <label class="field-inline">
            <span>排序欄位</span>
            <select v-model="paging.sidx">
              <option value="access_date">日期 (access_date)</option>
              <option value="counter">筆數 (counter)</option>
              <option value="pos_amount">金額 (pos_amount)</option>
              <option value="cust_price">客單價 (cust_price)</option>
            </select>
          </label>
          <label class="field-inline">
            <span>排序方式</span>
            <select v-model="paging.sord">
              <option value="desc">降冪 (desc)</option>
              <option value="asc">升冪 (asc)</option>
            </select>
          </label>
          <label class="field-inline">
            <span>每頁筆數</span>
            <select v-model.number="paging.rows" @change="handleSearch">
              <option :value="5">5</option>
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
            </select>
          </label>
          <button type="button" class="btn btn-primary" :disabled="loading" @click="handleSearch">
            查詢 (getLineCounter)
          </button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">本頁總交易筆數 (counter)</div>
          <div class="kpi-val">{{ formatNumber(summary.totalCounter) }}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">本頁總金額 (pos_amount)</div>
          <div class="kpi-val">{{ formatCurrency(summary.totalAmount) }}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">本頁平均客單價 (cust_price)</div>
          <div class="kpi-val">{{ formatCurrency(summary.avgCustPrice) }}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">查詢總筆數 (records)</div>
          <div class="kpi-val">{{ formatNumber(pageInfo.records) }}</div>
        </div>
      </div>
    </section>

    <!-- 明細表格 -->
    <section class="panel">
      <div class="panel-head">
        <h2>LINE 交易統計明細</h2>
        <span class="mono">
          第 {{ pageInfo.page }} / {{ pageInfo.total }} 頁（共 {{ pageInfo.records }} 筆）
        </span>
      </div>

      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>日期 (access_date)</th>
              <th class="num-col">交易筆數 (counter)</th>
              <th class="num-col">POS 金額 (pos_amount)</th>
              <th class="num-col">客單價 (cust_price)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="4" class="empty-td">資料載入中...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="4" class="empty-td">查無 LINE 交易統計資料</td>
            </tr>
            <tr v-else v-for="row in rows" :key="row.access_date">
              <td><span class="mono">{{ row.access_date }}</span></td>
              <td class="num-col">{{ formatNumber(row.counter) }}</td>
              <td class="num-col">{{ formatCurrency(row.pos_amount) }}</td>
              <td class="num-col">{{ formatCurrency(row.cust_price) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <button
          type="button"
          class="btn btn-secondary btn-sm"
          :disabled="loading || pageInfo.page <= 1"
          @click="goToPage(pageInfo.page - 1)"
        >
          上一頁
        </button>
        <span class="pager-text">第 {{ pageInfo.page }} / {{ pageInfo.total }} 頁</span>
        <button
          type="button"
          class="btn btn-secondary btn-sm"
          :disabled="loading || pageInfo.page >= pageInfo.total"
          @click="goToPage(pageInfo.page + 1)"
        >
          下一頁
        </button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { getUseMock, setUseMock, getLineCounter } from '../api/lineReportApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });
const rows = ref([]);

const queryForm = reactive({
  sFromDate: '2026-12-01',
  sEndDate: '2026-12-21',
});

const paging = reactive({
  page: 1,
  rows: 10,
  sidx: 'access_date',
  sord: 'desc',
});

const pageInfo = reactive({
  page: 1,
  total: 1,
  records: 0,
});

const summary = computed(() => {
  const totalCounter = rows.value.reduce((acc, item) => acc + Number(item.counter || 0), 0);
  const totalAmount = rows.value.reduce((acc, item) => acc + Number(item.pos_amount || 0), 0);
  const avgCustPrice = totalCounter > 0 ? totalAmount / totalCounter : 0;
  return {
    totalCounter,
    totalAmount,
    avgCustPrice: Number(avgCustPrice.toFixed(2)),
  };
});

function showBanner(type, text) {
  banner.value = { type, text };
}

function formatNumber(val) {
  return Number(val || 0).toLocaleString('zh-TW');
}

function formatCurrency(val) {
  return Number(val || 0).toLocaleString('zh-TW', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

async function loadLineReport() {
  loading.value = true;
  try {
    const res = await getLineCounter(
      {
        sFromDate: queryForm.sFromDate,
        sEndDate: queryForm.sEndDate,
      },
      {
        page: paging.page,
        rows: paging.rows,
        sidx: paging.sidx,
        sord: paging.sord,
      }
    );

    if (res?.Success === 'Y') {
      rows.value = Array.isArray(res.rows) ? res.rows : [];
      pageInfo.page = Number(res.page || paging.page);
      pageInfo.total = Math.max(1, Number(res.total || 1));
      pageInfo.records = Number(res.records ?? rows.value.length);
    } else {
      rows.value = [];
      showBanner('error', res?.ErrorMessage || '查詢 LINE 報表失敗');
    }
  } catch (err) {
    rows.value = [];
    showBanner('error', err.message || '載入 LINE 報表發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function handleSearch() {
  paging.page = 1;
  await loadLineReport();
}

async function goToPage(targetPage) {
  if (targetPage < 1 || targetPage > pageInfo.total) return;
  paging.page = targetPage;
  await loadLineReport();
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  paging.page = 1;
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadLineReport();
}

onMounted(() => {
  loadLineReport();
});
</script>

<style scoped>
.line-report-dashboard-view {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dash-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.dash-header h1 {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
}

.dash-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-tag {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}

.mode-tag.is-mock {
  background: #fef3c7;
  color: #92400e;
}

.mode-tag.is-live {
  background: #dcfce7;
  color: #166534;
}

.switch-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.switch-label input {
  display: none;
}

.switch-track {
  position: relative;
  width: 38px;
  height: 20px;
  background: #cbd5e1;
  border-radius: 999px;
  transition: 0.2s;
}

.switch-track::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  transition: 0.2s;
}

.switch-label input:checked + .switch-track {
  background: #2563eb;
}

.switch-label input:checked + .switch-track::after {
  transform: translateX(18px);
}

.switch-text {
  font-size: 13px;
  font-weight: 600;
}

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 600;
}

.banner.is-info {
  background: #eff6ff;
  color: #1e40af;
  border: 1px solid #bfdbfe;
}

.banner.is-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.banner-x {
  background: none;
  border: none;
  cursor: pointer;
  color: inherit;
}

.panel {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.inline-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.field-inline {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #374151;
}

.field-inline input,
.field-inline select {
  padding: 6px 8px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}

.kpi-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
}

.kpi-label {
  font-size: 12px;
  color: #64748b;
}

.kpi-val {
  font-size: 24px;
  font-weight: 700;
  margin-top: 4px;
}

.table-wrap {
  overflow-x: auto;
}

.tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.tbl th,
.tbl td {
  padding: 10px 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}

.tbl th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.num-col {
  text-align: right !important;
  font-variant-numeric: tabular-nums;
}

.pager {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
}

.pager-text {
  font-size: 13px;
  color: #4b5563;
}

.btn {
  height: 34px;
  padding: 0 12px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn-sm {
  height: 28px;
  padding: 0 10px;
  font-size: 12px;
}

.btn:disabled {
  opacity: 0.5;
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

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}

.empty-td {
  text-align: center !important;
  padding: 20px !important;
  color: #6b7280;
}
</style>