<template>
  <div class="app-counter-dashboard">
    <!-- 頂部標題與 Mock 開關 -->
    <header class="dashboard-header">
      <div>
        <h1>APP 櫃位統計 Dashboard</h1>
        <p class="subtitle">查詢各日期區間櫃位分佈、APP 櫃位與 Beyond / 非 Beyond 統計（AppReport Console）</p>
      </div>

      <div class="mock-switch-box">
        <span :class="['mode-badge', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式（本地假資料）' : 'LIVE 模式（後端 API）' }}
        </span>
        <label class="toggle-switch">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleToggleMock($event.target.checked)"
          />
          <span class="toggle-slider"></span>
          <span class="toggle-label">Mock 開關</span>
        </label>
      </div>
    </header>

    <!-- 查詢與篩選列 -->
    <section class="filter-card">
      <div class="filter-grid">
        <div class="form-group">
          <label for="startDateInput">起始日期 (sale_s_date)</label>
          <input
            id="startDateInput"
            type="date"
            v-model="query.sale_s_date"
          />
        </div>

        <div class="form-group">
          <label for="endDateInput">結束日期 (sale_e_date)</label>
          <input
            id="endDateInput"
            type="date"
            v-model="query.sale_e_date"
          />
        </div>

        <div class="form-group">
          <label for="sidxSelect">排序欄位 (sidx)</label>
          <select id="sidxSelect" v-model="query.sidx" @change="loadData(1)">
            <option value="lpj04">lpj04（日期）</option>
            <option value="counter_all">counter_all（全部櫃位）</option>
            <option value="counter_app">counter_app（APP 櫃位）</option>
            <option value="counter_beyond">counter_beyond（Beyond 櫃位）</option>
            <option value="counter_non_beyond">counter_non_beyond（非 Beyond 櫃位）</option>
            <option value="counter_000">counter_000（000 櫃位）</option>
          </select>
        </div>

        <div class="form-group">
          <label for="sordSelect">排序方向 (sord)</label>
          <select id="sordSelect" v-model="query.sord" @change="loadData(1)">
            <option value="asc">升冪 (asc)</option>
            <option value="desc">降冪 (desc)</option>
          </select>
        </div>

        <div class="form-group">
          <label for="rowsSelect">每頁筆數 (rows)</label>
          <select id="rowsSelect" v-model.number="query.rows" @change="loadData(1)">
            <option :value="5">5</option>
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" :disabled="loading" @click="loadData(1)">
            {{ loading ? '查詢中...' : '查詢' }}
          </button>
          <button class="btn btn-secondary" :disabled="loading" @click="resetFilters">
            重設
          </button>
        </div>
      </div>
    </section>

    <!-- 訊息提示 -->
    <div v-if="alertMsg.text" :class="['alert-banner', `is-${alertMsg.type}`]">
      <span>{{ alertMsg.text }}</span>
      <button class="alert-close" @click="alertMsg.text = ''">✕</button>
    </div>

    <!-- KPI 摘要 -->
    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">本頁全部櫃位總計 (counter_all)</div>
        <div class="kpi-value">{{ formatNumber(totals.all) }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本頁 APP 櫃位總計 (counter_app)</div>
        <div class="kpi-value highlight-kpi">{{ formatNumber(totals.app) }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本頁 Beyond 櫃位總計</div>
        <div class="kpi-value">{{ formatNumber(totals.beyond) }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本頁非 Beyond 櫃位總計</div>
        <div class="kpi-value">{{ formatNumber(totals.nonBeyond) }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本頁 000 櫃位總計 (counter_000)</div>
        <div class="kpi-value">{{ formatNumber(totals.zero) }}</div>
      </div>
    </section>

    <!-- 明細列表表格 -->
    <section class="content-card">
      <div class="table-header">
        <h2>APP 櫃位統計明細</h2>
        <span class="total-badge">
          第 {{ pagination.page }} / {{ Math.max(1, pagination.total) }} 頁（共 {{ pagination.records }} 筆）
        </span>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>日期 (lpj04)</th>
              <th class="col-num">全部櫃位 (counter_all)</th>
              <th class="col-num">APP 櫃位 (counter_app)</th>
              <th class="col-num">Beyond 櫃位 (counter_beyond)</th>
              <th class="col-num">非 Beyond 櫃位 (counter_non_beyond)</th>
              <th class="col-num">000 櫃位 (counter_000)</th>
              <th class="col-num">APP 佔比</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="counterRows.length === 0">
              <td colspan="7" class="empty-cell">查無 APP 櫃位統計資料</td>
            </tr>
            <tr v-for="(row, idx) in counterRows" :key="`${row.lpj04}-${idx}`">
              <td><span class="date-pill">{{ row.lpj04 || '-' }}</span></td>
              <td class="col-num amount-text">{{ formatNumber(row.counter_all) }}</td>
              <td class="col-num highlight-text">{{ formatNumber(row.counter_app) }}</td>
              <td class="col-num">{{ formatNumber(row.counter_beyond) }}</td>
              <td class="col-num">{{ formatNumber(row.counter_non_beyond) }}</td>
              <td class="col-num">{{ formatNumber(row.counter_000) }}</td>
              <td class="col-num">{{ calcAppRatio(row) }}%</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分頁控制列 -->
      <div class="pagination-bar">
        <button
          class="btn btn-sm btn-secondary"
          :disabled="loading || pagination.page <= 1"
          @click="loadData(pagination.page - 1)"
        >
          上一頁
        </button>
        <span class="page-info">
          頁次 {{ pagination.page }} / {{ Math.max(1, pagination.total) }}
        </span>
        <button
          class="btn btn-sm btn-secondary"
          :disabled="loading || pagination.page >= Math.max(1, pagination.total)"
          @click="loadData(pagination.page + 1)"
        >
          下一頁
        </button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  fetchAppCounter,
} from '../api/appCounterApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const counterRows = ref([]);

const query = ref({
  page: 1,
  rows: 10,
  sidx: 'lpj04',
  sord: 'asc',
  sale_s_date: '',
  sale_e_date: '',
});

const pagination = ref({
  page: 1,
  total: 1,
  records: 0,
});

const alertMsg = ref({
  type: 'info',
  text: '',
});

function showAlert(type, text) {
  alertMsg.value = { type, text };
}

function formatNumber(val) {
  return Number(val || 0).toLocaleString('zh-TW');
}

function calcAppRatio(row) {
  const all = Number(row.counter_all || 0);
  const app = Number(row.counter_app || 0);
  if (all <= 0) return '0.0';
  return ((app / all) * 100).toFixed(1);
}

const totals = computed(() => {
  return counterRows.value.reduce(
    (acc, r) => {
      acc.all += Number(r.counter_all || 0);
      acc.app += Number(r.counter_app || 0);
      acc.beyond += Number(r.counter_beyond || 0);
      acc.nonBeyond += Number(r.counter_non_beyond || 0);
      acc.zero += Number(r.counter_000 || 0);
      return acc;
    },
    { all: 0, app: 0, beyond: 0, nonBeyond: 0, zero: 0 }
  );
});

async function loadData(targetPage = 1) {
  loading.value = true;
  alertMsg.value.text = '';
  query.value.page = targetPage;

  try {
    const res = await fetchAppCounter({
      page: query.value.page,
      rows: query.value.rows,
      sidx: query.value.sidx,
      sord: query.value.sord,
      sale_s_date: query.value.sale_s_date,
      sale_e_date: query.value.sale_e_date,
    });

    if (res.Success === 'Y') {
      counterRows.value = Array.isArray(res.rows) ? res.rows : [];
      pagination.value = {
        page: Number(res.page || query.value.page),
        total: Number(res.total || 1),
        records: Number(res.records || counterRows.value.length),
      };
    } else {
      showAlert('error', res.message || res.ErrorMessage || '查詢 APP 櫃位統計失敗');
    }
  } catch (err) {
    showAlert('error', `查詢 APP 櫃位統計發生錯誤：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showAlert(
    'info',
    checked
      ? '已切換為 MOCK 模式（使用本地假資料）'
      : '已切換為 LIVE 模式（將呼叫 /Report/rest/AppReport/getAppCounter）'
  );
  await loadData(1);
}

function resetFilters() {
  query.value.sale_s_date = '';
  query.value.sale_e_date = '';
  query.value.sidx = 'lpj04';
  query.value.sord = 'asc';
  loadData(1);
}

onMounted(() => {
  loadData(1);
});
</script>

<style scoped>
.app-counter-dashboard {
  padding: 20px;
  background-color: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.dashboard-header h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-switch-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-badge {
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
}

.mode-badge.is-mock {
  background: #fef3c7;
  color: #92400e;
}

.mode-badge.is-live {
  background: #dcfce7;
  color: #166534;
}

.toggle-switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}

.toggle-switch input {
  display: none;
}

.toggle-slider {
  position: relative;
  width: 40px;
  height: 22px;
  background-color: #cbd5e1;
  border-radius: 999px;
  transition: background-color 0.2s;
}

.toggle-slider::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  background-color: #fff;
  border-radius: 50%;
  transition: transform 0.2s;
}

.toggle-switch input:checked + .toggle-slider {
  background-color: #2563eb;
}

.toggle-switch input:checked + .toggle-slider::after {
  transform: translateX(18px);
}

.toggle-label {
  font-size: 13px;
  font-weight: 600;
}

.filter-card,
.content-card {
  background: #ffffff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
  align-items: end;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.form-group input,
.form-group select {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.btn {
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn-sm {
  height: 28px;
  padding: 0 10px;
  font-size: 12px;
}

.btn-primary {
  background: #2563eb;
  color: #fff;
}

.btn-secondary {
  background: #e5e7eb;
  color: #374151;
}

.alert-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 500;
}

.alert-banner.is-info {
  background: #eff6ff;
  color: #1e40af;
  border: 1px solid #bfdbfe;
}

.alert-banner.is-success {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}

.alert-banner.is-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.alert-close {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: inherit;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.kpi-card {
  background: #ffffff;
  border-radius: 10px;
  padding: 14px 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.kpi-label {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 6px;
}

.kpi-value {
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.highlight-kpi,
.highlight-text {
  color: #2563eb;
  font-weight: 600;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.table-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.total-badge {
  font-size: 12px;
  font-weight: 600;
  color: #4b5563;
  background: #f3f4f6;
  padding: 4px 10px;
  border-radius: 999px;
}

.table-wrapper {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.data-table th,
.data-table td {
  padding: 10px 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  vertical-align: middle;
}

.data-table th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.col-num {
  text-align: right !important;
  white-space: nowrap;
}

.date-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
}

.amount-text {
  font-weight: 600;
  color: #111827;
}

.empty-cell {
  text-align: center !important;
  padding: 28px !important;
  color: #6b7280;
}

.pagination-bar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
}

.page-info {
  font-size: 13px;
  color: #374151;
  font-weight: 500;
}
</style>