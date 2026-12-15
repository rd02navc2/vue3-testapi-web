<template>
  <div class="report-page">
    <div class="report-container">
      <header class="report-header">
        <div>
          <h2>高階會員紀錄查詢 (BOSS_MEMBER_LOG)</h2>
          <p class="report-sub">
            端點：/Yahoo/rest/BossReport/getBossMember — 查詢掃描日期、會員編號 (lpk01)、姓名 (lpk04)、地址 (lpk15)、lpk18、性別與年齡
          </p>
        </div>
        <div class="header-actions">
          <span class="badge">查詢筆數：<strong>{{ allRows.length }}</strong></span>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="loading || sortedRows.length === 0"
            @click="exportCsv"
          >
            匯出 CSV
          </button>
          <button type="button" class="btn btn-outline" @click="resetQuery">重設查詢</button>
        </div>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <!-- 查詢條件表單 -->
      <section class="card">
        <form class="form-grid" @submit.prevent="handleSearch(1)">
          <div class="field">
            <label>起始日期 (from_date)</label>
            <input v-model.trim="query.from_date" type="date" />
          </div>
          <div class="field">
            <label>結束日期 (end_date)</label>
            <input v-model.trim="query.end_date" type="date" />
          </div>
          <div class="field">
            <label>會員編號 (search_user_id)</label>
            <input
              v-model.trim="query.search_user_id"
              type="text"
              placeholder="輸入 user_id / lpk01"
            />
          </div>
          <div class="field">
            <label>地址關鍵字 (search_address)</label>
            <input
              v-model.trim="query.search_address"
              type="text"
              placeholder="輸入 lpk15 關鍵字"
            />
          </div>
          <div class="field">
            <label>每頁筆數 (rows)</label>
            <select v-model.number="pager.rows" @change="handleSearch(1)">
              <option :value="10">10 筆</option>
              <option :value="20">20 筆</option>
              <option :value="50">50 筆</option>
              <option :value="100">100 筆</option>
            </select>
          </div>
          <div class="field">
            <label>排序欄位 (sidx)</label>
            <select v-model="pager.sidx" @change="handleSearch(1)">
              <option value="scan_date">掃描日期 (scan_date)</option>
              <option value="lpk01">會員編號 (lpk01)</option>
              <option value="lpk04">姓名 (lpk04)</option>
              <option value="lpk15">地址 (lpk15)</option>
              <option value="lpk18">lpk18</option>
              <option value="sex">性別 (sex)</option>
              <option value="age">年齡 (age)</option>
            </select>
          </div>
          <div class="field">
            <label>排序方向 (sord)</label>
            <select v-model="pager.sord" @change="handleSearch(1)">
              <option value="desc">降冪 (desc)</option>
              <option value="asc">升冪 (asc)</option>
            </select>
          </div>
          <div class="field">
            <label>HTTP 請求方式</label>
            <select v-model="httpMethod">
              <option value="POST">POST（建議，Body JSON 穩定）</option>
              <option value="GET">GET（依規格傳送 Body JSON）</option>
            </select>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '查詢中...' : '查詢紀錄' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 查詢結果表格 -->
      <section class="card">
        <div class="section-top mb-12">
          <h3 class="section-title">查詢結果清單 (rows)</h3>
          <span class="mono page-meta">
            第 <strong>{{ pager.page }}</strong> / <strong>{{ totalPages }}</strong> 頁
          </span>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th class="sortable" @click="sortBy('scan_date')">
                  掃描日期 (scan_date) {{ arrow('scan_date') }}
                </th>
                <th class="sortable" @click="sortBy('lpk01')">
                  會員編號 (lpk01) {{ arrow('lpk01') }}
                </th>
                <th class="sortable" @click="sortBy('lpk04')">
                  姓名 (lpk04) {{ arrow('lpk04') }}
                </th>
                <th class="sortable" @click="sortBy('lpk15')">
                  地址 (lpk15) {{ arrow('lpk15') }}
                </th>
                <th class="sortable" @click="sortBy('lpk18')">
                  lpk18 {{ arrow('lpk18') }}
                </th>
                <th class="sortable" @click="sortBy('sex')">
                  性別 (sex) {{ arrow('sex') }}
                </th>
                <th class="sortable" @click="sortBy('age')">
                  年齡 (age) {{ arrow('age') }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="8" class="empty-cell">資料查詢中，請稍候...</td>
              </tr>
              <tr v-else-if="pagedRows.length === 0">
                <td colspan="8" class="empty-cell">查無高階會員紀錄</td>
              </tr>
              <tr
                v-for="(row, idx) in pagedRows"
                :key="`${row.lpk01 || 'item'}-${row.scan_date || idx}-${idx}`"
              >
                <td class="mono">{{ (pager.page - 1) * pager.rows + idx + 1 }}</td>
                <td class="mono">{{ display(row.scan_date) }}</td>
                <td class="mono">{{ display(row.lpk01) }}</td>
                <td>{{ display(row.lpk04) }}</td>
                <td>{{ display(row.lpk15) }}</td>
                <td>{{ display(row.lpk18) }}</td>
                <td>{{ display(row.sex) }}</td>
                <td class="mono">{{ display(row.age) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 分頁列 -->
        <div class="pager-footer mt-16">
          <div class="mono pager-range">
            顯示 {{ rangeStart }} - {{ rangeEnd }} 筆（共 {{ effectiveTotal }} 筆）
          </div>
          <div class="pager-buttons">
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page <= 1"
              @click="goPage(1)"
            >
              首頁
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page <= 1"
              @click="goPage(pager.page - 1)"
            >
              上一頁
            </button>
            <span class="mono pager-now">第 {{ pager.page }} 頁</span>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page >= totalPages"
              @click="goPage(pager.page + 1)"
            >
              下一頁
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page >= totalPages"
              @click="goPage(totalPages)"
            >
              末頁
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { bossReportApi } from '@/api/bossReportApi';

const loading = ref(false);
const httpMethod = ref('POST');
const allRows = ref([]);
const serverTotal = ref(null);

const alert = reactive({
  isError: false,
  message: '',
});

const query = reactive({
  from_date: '2026-01-01',
  end_date: '2026-12-31',
  search_user_id: '',
  search_address: '',
});

const pager = reactive({
  page: 1,
  rows: 10,
  sidx: 'scan_date',
  sord: 'desc',
});

function setAlert(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function display(val) {
  if (val === null || val === undefined || val === '') return '-';
  return String(val);
}

function escapeCsvCell(val) {
  const text = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportCsv() {
  if (sortedRows.value.length === 0) return;

  const headers = ['scan_date', 'lpk01', 'lpk04', 'lpk15', 'lpk18', 'sex', 'age'];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...sortedRows.value.map((row) => headers.map((col) => escapeCsvCell(row?.[col])).join(',')),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  link.href = url;
  link.download = `boss_member_${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function compareValues(a, b, field, order) {
  const va = a?.[field] ?? '';
  const vb = b?.[field] ?? '';

  if (field === 'age') {
    const na = Number(va);
    const nb = Number(vb);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) {
      return order === 'asc' ? na - nb : nb - na;
    }
  }

  const cmp = String(va).localeCompare(String(vb), 'zh-Hant', { numeric: true });
  return order === 'asc' ? cmp : -cmp;
}

const sortedRows = computed(() => {
  const list = [...allRows.value];
  if (!pager.sidx) return list;
  return list.sort((a, b) => compareValues(a, b, pager.sidx, pager.sord));
});

const effectiveTotal = computed(() => {
  if (typeof serverTotal.value === 'number' && serverTotal.value >= 0) {
    return serverTotal.value;
  }
  return sortedRows.value.length;
});

const totalPages = computed(() => {
  return Math.max(1, Math.ceil(effectiveTotal.value / (pager.rows || 10)));
});

const pagedRows = computed(() => {
  if (typeof serverTotal.value === 'number' && sortedRows.value.length <= pager.rows) {
    return sortedRows.value;
  }
  const start = (pager.page - 1) * pager.rows;
  return sortedRows.value.slice(start, start + pager.rows);
});

const rangeStart = computed(() => {
  if (effectiveTotal.value === 0 || pagedRows.value.length === 0) return 0;
  return (pager.page - 1) * pager.rows + 1;
});

const rangeEnd = computed(() => {
  if (effectiveTotal.value === 0 || pagedRows.value.length === 0) return 0;
  return Math.min(effectiveTotal.value, rangeStart.value + pagedRows.value.length - 1);
});

function arrow(col) {
  if (pager.sidx !== col) return '';
  return pager.sord === 'asc' ? '▲' : '▼';
}

function sortBy(col) {
  if (pager.sidx === col) {
    pager.sord = pager.sord === 'asc' ? 'desc' : 'asc';
  } else {
    pager.sidx = col;
    pager.sord = 'desc';
  }
  pager.page = 1;
}

function goPage(targetPage) {
  pager.page = Math.min(Math.max(1, targetPage), totalPages.value);
  if (typeof serverTotal.value === 'number') {
    handleSearch(pager.page);
  }
}

function resetQuery() {
  query.from_date = '2026-01-01';
  query.end_date = '2026-12-31';
  query.search_user_id = '';
  query.search_address = '';
  pager.page = 1;
  pager.rows = 10;
  pager.sidx = 'scan_date';
  pager.sord = 'desc';
  serverTotal.value = null;
  setAlert(false, '');
  handleSearch(1);
}

async function handleSearch(targetPage = 1) {
  pager.page = Math.max(1, Number(targetPage) || 1);
  loading.value = true;
  setAlert(false, '');

  try {
    const res = await bossReportApi.getBossMember({
      page: pager.page,
      rows: pager.rows,
      sidx: pager.sidx,
      sord: pager.sord,
      from_date: query.from_date,
      end_date: query.end_date,
      search_user_id: query.search_user_id,
      search_address: query.search_address,
      method: httpMethod.value,
    });

    if (res?.Success !== 'Y') {
      allRows.value = [];
      serverTotal.value = null;
      setAlert(true, res?.ErrorMessage || res?.errorMessage || '查詢失敗');
      return;
    }

    const list = Array.isArray(res?.rows) ? res.rows : [];
    allRows.value = list;

    const totalCandidate = res?.records ?? res?.totalRecords ?? res?.total ?? null;
    serverTotal.value = totalCandidate !== null ? Number(totalCandidate) : null;

    setAlert(false, `查詢成功，取得 ${list.length} 筆資料`);
  } catch (err) {
    allRows.value = [];
    serverTotal.value = null;
    setAlert(true, `查詢發生錯誤：${err?.message || err}`);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  handleSearch(1);
});
</script>

<style scoped>
.report-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.report-container {
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.report-header {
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
.report-header h2 {
  margin: 0;
  font-size: 20px;
}
.report-sub {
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
.form-actions {
  grid-column: 1 / -1;
  display: flex;
  gap: 10px;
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
  font-size: 13px;
  color: #4b5563;
}
.mb-12 {
  margin-bottom: 12px;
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
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  white-space: nowrap;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.data-table th.sortable {
  cursor: pointer;
  user-select: none;
}
.data-table th.sortable:hover {
  background: #f3f4f6;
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
.pager-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.pager-range {
  font-size: 12px;
  color: #4b5563;
}
.pager-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pager-now {
  font-size: 12px;
  padding: 0 4px;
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