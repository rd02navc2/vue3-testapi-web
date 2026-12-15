<template>
  <div class="namebase-page">
    <div class="namebase-container">
      <!-- 頁首 -->
      <header class="page-header">
        <div>
          <h1 class="page-title">會員名單查詢儀表板</h1>
          <p class="page-sub">
            依掃描日期區間、會員編號與地址條件查詢會員明細（/Yahoo/rest/NameBase/getBossMember）
          </p>
        </div>
        <div class="header-actions">
          <button
            type="button"
            :class="['btn', useMock ? 'btn-mock-on' : 'btn-outline']"
            @click="useMock = !useMock; loadBossMember(1)"
          >
            Mock 假資料：{{ useMock ? '開啟中' : '已關閉' }}
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="loading || sortedRows.length === 0"
            @click="exportCsv"
          >
            匯出 CSV
          </button>
          <button
            type="button"
            @click="resetDefaultRange"
            :disabled="loading"
            class="btn btn-outline"
          >
            重設今年區間
          </button>
          <button
            type="button"
            @click="loadBossMember(1)"
            :disabled="loading"
            class="btn btn-dark"
          >
            {{ loading ? '查詢中...' : '重新查詢' }}
          </button>
        </div>
      </header>

      <!-- 訊息提示列 -->
      <div
        v-if="alert.message"
        :class="['alert', alert.type === 'success' ? 'alert-ok' : 'alert-err']"
        role="alert"
      >
        <span>{{ alert.message }}</span>
        <button type="button" @click="alert.message = ''" class="alert-close">
          關閉
        </button>
      </div>

      <!-- 查詢條件卡片 -->
      <section class="card filter-card">
        <form @submit.prevent="loadBossMember(1)" class="filter-grid">
          <div class="field">
            <label for="from-date">起始日期 (from_date)</label>
            <input
              id="from-date"
              v-model="queryForm.from_date"
              type="date"
              class="input-control"
            />
          </div>

          <div class="field">
            <label for="end-date">結束日期 (end_date)</label>
            <input
              id="end-date"
              v-model="queryForm.end_date"
              type="date"
              class="input-control"
            />
          </div>

          <div class="field">
            <label for="search-user-id">會員編號 (search_user_id)</label>
            <input
              id="search-user-id"
              v-model.trim="queryForm.search_user_id"
              type="text"
              placeholder="輸入會員編號關鍵字"
              class="input-control"
            />
          </div>

          <div class="field">
            <label for="search-address">地址關鍵字 (search_address)</label>
            <input
              id="search-address"
              v-model.trim="queryForm.search_address"
              type="text"
              placeholder="例如：萬華區、永和"
              class="input-control"
            />
          </div>

          <div class="filter-actions">
            <button
              type="submit"
              :disabled="loading"
              class="btn btn-primary"
            >
              {{ loading ? '查詢中...' : '查詢名單' }}
            </button>
            <button
              type="button"
              @click="clearFilters"
              :disabled="loading"
              class="btn btn-outline"
            >
              清空條件
            </button>
          </div>
        </form>
      </section>

      <!-- 摘要統計列 -->
      <section class="summary-grid" aria-label="查詢摘要">
        <div class="summary-card">
          <span class="summary-label">本頁／查詢筆數</span>
          <strong class="summary-val">{{ rows.length }} / {{ pagination.records }}</strong>
          <span class="summary-sub">第 {{ pagination.page }} 頁（每頁 {{ pagination.rows }} 筆）</span>
        </div>
        <div class="summary-card">
          <span class="summary-label">平均年齡</span>
          <strong class="summary-val">{{ averageAgeText }}</strong>
          <span class="summary-sub">依本頁有效年齡計算</span>
        </div>
        <div class="summary-card">
          <span class="summary-label">性別分布（男 / 女）</span>
          <strong class="summary-val">{{ maleCount }} / {{ femaleCount }}</strong>
          <div class="gender-bar" aria-hidden="true">
            <div class="gender-male" :style="{ width: `${maleRatio}%` }"></div>
            <div class="gender-female" :style="{ width: `${femaleRatio}%` }"></div>
          </div>
        </div>
      </section>

      <!-- 會員明細列表 -->
      <section class="card list-card">
        <div class="section-top">
          <div class="title-group">
            <h2 class="section-title">會員明細清單</h2>
            <span class="record-count">共 {{ pagination.records }} 筆</span>
          </div>

          <div class="page-size-box">
            <label for="page-size">每頁筆數：</label>
            <select
              id="page-size"
              v-model.number="pagination.rows"
              @change="loadBossMember(1)"
              class="select-control select-sm"
            >
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
              <option :value="100">100</option>
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="idx-col">#</th>
                <th>
                  <button type="button" @click="toggleSort('scan_date')" class="sort-btn">
                    <span>掃描日期</span>
                    <span class="sort-icon">{{ sortIndicator('scan_date') }}</span>
                  </button>
                </th>
                <th>
                  <button type="button" @click="toggleSort('lpk01')" class="sort-btn">
                    <span>會員編號 (lpk01)</span>
                    <span class="sort-icon">{{ sortIndicator('lpk01') }}</span>
                  </button>
                </th>
                <th>姓名 (lpk04)</th>
                <th class="center-col">性別</th>
                <th class="num-col">
                  <button type="button" @click="toggleSort('age')" class="sort-btn sort-btn-right">
                    <span>年齡</span>
                    <span class="sort-icon">{{ sortIndicator('age') }}</span>
                  </button>
                </th>
                <th>地址 (lpk15)</th>
                <th>備註／資訊 (lpk18)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="8" class="empty-cell">會員資料載入中...</td>
              </tr>
              <tr v-else-if="sortedRows.length === 0">
                <td colspan="8" class="empty-cell">查無符合條件的會員資料</td>
              </tr>
              <tr
                v-else
                v-for="(item, idx) in sortedRows"
                :key="item.id || `${item.lpk01}-${idx}`"
                class="data-row"
              >
                <td class="idx-col text-muted">
                  {{ (pagination.page - 1) * pagination.rows + idx + 1 }}
                </td>
                <td class="mono date-cell">{{ item.scan_date || '-' }}</td>
                <td class="mono code-cell">{{ item.lpk01 || '-' }}</td>
                <td class="name-cell">{{ item.lpk04 || '-' }}</td>
                <td class="center-col">
                  <span :class="['sex-badge', item.sex === '男' ? 'sex-m' : item.sex === '女' ? 'sex-f' : '']">
                    {{ item.sex || '-' }}
                  </span>
                </td>
                <td class="num-col num-val">
                  {{ item.age !== null && item.age !== undefined ? item.age : '-' }}
                </td>
                <td class="addr-cell">{{ item.lpk15 || '-' }}</td>
                <td class="note-cell">{{ item.lpk18 || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 分頁列 -->
        <div class="pagination-bar">
          <div class="page-meta">
            第 <strong>{{ pagination.page }}</strong> /
            <strong>{{ Math.max(pagination.total, 1) }}</strong> 頁
          </div>
          <div class="pagination-actions">
            <button
              type="button"
              @click="loadBossMember(pagination.page - 1)"
              :disabled="loading || pagination.page <= 1"
              class="btn btn-outline btn-sm"
            >
              上一頁
            </button>
            <button
              type="button"
              @click="loadBossMember(pagination.page + 1)"
              :disabled="loading || pagination.page >= pagination.total"
              class="btn btn-outline btn-sm"
            >
              下一頁
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import {
  getTodayIsoDate,
  getYearStartIsoDate,
  nameBaseApi,
} from '@/api/nameBaseApi';

const loading = ref(false);
const useMock = ref(true); // 預設開啟 Mock 假資料方便測試，接通後端可改為 false 或點頁首按鈕切換
const rows = ref([]);

const alert = reactive({
  type: 'success',
  message: '',
});

const queryForm = reactive({
  from_date: getYearStartIsoDate(),
  end_date: getTodayIsoDate(),
  search_user_id: '',
  search_address: '',
  sidx: 'scan_date',
  sord: 'desc',
});

const pagination = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});

const maleCount = computed(
  () => rows.value.filter((item) => item.sex === '男').length
);

const femaleCount = computed(
  () => rows.value.filter((item) => item.sex === '女').length
);

const maleRatio = computed(() => {
  const total = maleCount.value + femaleCount.value;
  if (total <= 0) return 0;
  return Math.round((maleCount.value / total) * 100);
});

const femaleRatio = computed(() => {
  const total = maleCount.value + femaleCount.value;
  if (total <= 0) return 0;
  return 100 - maleRatio.value;
});

const averageAgeText = computed(() => {
  const validAges = rows.value
    .map((item) => Number(item.age))
    .filter((age) => !Number.isNaN(age) && age > 0);
  if (validAges.length === 0) return '-';
  const avg = validAges.reduce((sum, age) => sum + age, 0) / validAges.length;
  return `${avg.toFixed(1)} 歲`;
});

const sortedRows = computed(() => {
  const list = [...rows.value];
  const field = queryForm.sidx;
  const dir = queryForm.sord.toLowerCase() === 'asc' ? 1 : -1;

  if (!field) return list;

  return list.sort((a, b) => {
    const valA = a?.[field];
    const valB = b?.[field];

    if (field === 'age') {
      const numA = valA === null || valA === undefined || valA === '' ? -Infinity : Number(valA);
      const numB = valB === null || valB === undefined || valB === '' ? -Infinity : Number(valB);
      return (numA - numB) * dir;
    }

    return String(valA ?? '').localeCompare(String(valB ?? ''), 'zh-Hant') * dir;
  });
});

function escapeCsvCell(val) {
  const text = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportCsv() {
  if (sortedRows.value.length === 0) return;
  const headers = ['scan_date', 'lpk01', 'lpk04', 'sex', 'age', 'lpk15', 'lpk18'];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...sortedRows.value.map((r) =>
      headers.map((col) => escapeCsvCell(r?.[col])).join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `boss_member_${getTodayIsoDate().replace(/-/g, '')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function showAlert(type, message) {
  alert.type = type;
  alert.message = message;
}

function sortIndicator(field) {
  if (queryForm.sidx !== field) return '↕';
  return queryForm.sord.toLowerCase() === 'asc' ? '↑' : '↓';
}

function toggleSort(field) {
  if (queryForm.sidx === field) {
    queryForm.sord = queryForm.sord.toLowerCase() === 'asc' ? 'desc' : 'asc';
  } else {
    queryForm.sidx = field;
    queryForm.sord = field === 'scan_date' ? 'desc' : 'asc';
  }
  loadBossMember(1);
}

function resetDefaultRange() {
  queryForm.from_date = getYearStartIsoDate();
  queryForm.end_date = getTodayIsoDate();
  loadBossMember(1);
}

function clearFilters() {
  queryForm.from_date = getYearStartIsoDate();
  queryForm.end_date = getTodayIsoDate();
  queryForm.search_user_id = '';
  queryForm.search_address = '';
  loadBossMember(1);
}

async function loadBossMember(targetPage = 1) {
  if (targetPage < 1) return;

  if (
    queryForm.from_date &&
    queryForm.end_date &&
    queryForm.from_date > queryForm.end_date
  ) {
    showAlert('error', '起始日期不可晚於結束日期');
    return;
  }

  loading.value = true;
  alert.message = '';
  try {
    const res = await nameBaseApi.getBossMember({
      page: targetPage,
      rows: pagination.rows,
      sidx: queryForm.sidx,
      sord: queryForm.sord,
      from_date: queryForm.from_date,
      end_date: queryForm.end_date,
      search_user_id: queryForm.search_user_id,
      search_address: queryForm.search_address,
      useMock: useMock.value,
    });

    rows.value = Array.isArray(res?.rows) ? res.rows : [];
    pagination.page = Number(res?.page ?? targetPage);
    pagination.total = Math.max(Number(res?.total ?? 1), 1);
    pagination.records = Number(res?.records ?? rows.value.length);
  } catch (err) {
    rows.value = [];
    pagination.records = 0;
    showAlert('error', err?.message || '查詢會員名單發生例外');
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadBossMember(1);
});
</script>

<style scoped>
.namebase-page {
  min-height: 100vh;
  padding: 20px;
  background: #f4f6f9;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  box-sizing: border-box;
}

.namebase-page *,
.namebase-page *::before,
.namebase-page *::after {
  box-sizing: border-box;
}

.namebase-container {
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  background: #ffffff;
  padding: 18px 22px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.page-sub {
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

.card {
  background: #ffffff;
  padding: 18px 20px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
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

.alert-close {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 12px;
  text-decoration: underline;
  cursor: pointer;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  align-items: end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.input-control,
.select-control {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  padding: 8px 11px;
  font-size: 14px;
  color: #111827;
  background: #ffffff;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.select-sm {
  width: auto;
  min-width: 78px;
  padding: 6px 10px;
  font-size: 13px;
}

.input-control:focus,
.select-control:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.summary-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-left: 4px solid #2563eb;
  border-radius: 10px;
  padding: 15px 18px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.summary-card:nth-child(2) {
  border-left-color: #0d9488;
}

.summary-card:nth-child(3) {
  border-left-color: #7c3aed;
}

.summary-label {
  font-size: 12px;
  color: #6b7280;
  font-weight: 600;
}

.summary-val {
  font-size: 19px;
  color: #111827;
  font-variant-numeric: tabular-nums;
}

.summary-sub {
  font-size: 12px;
  color: #9ca3af;
}

.gender-bar {
  margin-top: 6px;
  height: 7px;
  border-radius: 999px;
  background: #f1f5f9;
  overflow: hidden;
  display: flex;
}

.gender-male {
  background: #2563eb;
  height: 100%;
}

.gender-female {
  background: #ec4899;
  height: 100%;
}

.sex-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: #f1f5f9;
  color: #475569;
}

.sex-m {
  background: #eff6ff;
  color: #1d4ed8;
}

.sex-f {
  background: #fdf2f8;
  color: #be185d;
}

.list-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.title-group {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.section-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #111827;
}

.record-count {
  font-size: 13px;
  color: #6b7280;
}

.page-size-box {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #4b5563;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.data-table th,
.data-table td {
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  vertical-align: middle;
}

.data-table thead th {
  background: #f8fafc;
  color: #334155;
  font-weight: 600;
  text-align: left;
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

.data-row:hover {
  background: #f8fafc;
}

.idx-col {
  width: 56px;
  text-align: center !important;
}

.text-muted {
  color: #6b7280;
}

.center-col {
  text-align: center !important;
}

.num-col {
  text-align: right !important;
}

.num-val {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: #111827;
}

.date-cell,
.code-cell {
  font-weight: 600;
  color: #0f172a;
}

.name-cell {
  font-weight: 500;
  color: #1f2937;
}

.addr-cell,
.note-cell {
  color: #374151;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.empty-cell {
  text-align: center !important;
  padding: 32px 16px !important;
  color: #9ca3af;
}

.sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: transparent;
  padding: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
}

.sort-btn-right {
  justify-content: flex-end;
  width: 100%;
}

.sort-btn:hover {
  color: #2563eb;
}

.sort-icon {
  font-size: 12px;
  color: #64748b;
}

.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 2px;
}

.page-meta {
  font-size: 13px;
  color: #4b5563;
}

.pagination-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 7px;
  padding: 8px 15px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
  white-space: nowrap;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.btn-primary {
  background: #2563eb;
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: #1d4ed8;
}

.btn-secondary {
  background: #4b5563;
  color: #ffffff;
}

.btn-secondary:hover:not(:disabled) {
  background: #374151;
}

.btn-mock-on {
  background: #ede9fe;
  color: #5b21b6;
  border: 1px solid #c4b5fd;
}

.btn-dark {
  background: #1e293b;
  color: #ffffff;
}

.btn-dark:hover:not(:disabled) {
  background: #0f172a;
}

.btn-outline {
  background: #ffffff;
  color: #374151;
  border: 1px solid #cbd5e1;
}

.btn-outline:hover:not(:disabled) {
  background: #f8fafc;
}

@media (max-width: 640px) {
  .namebase-page {
    padding: 12px;
  }

  .page-header,
  .card {
    padding: 15px;
  }
}
</style>