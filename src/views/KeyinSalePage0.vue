<template>
  <div class="keyin-page">
    <div class="keyin-container">
      <!-- 頁首與平台篩選 -->
      <header class="keyin-header">
        <div>
          <h1 class="keyin-title">營業額 Key-in 管理</h1>
          <p class="keyin-sub">查詢各平台營業額、預算數、來客數並支援同日覆寫儲存</p>
        </div>
        <div class="header-actions">
          <label class="filter-label" for="filter-platform">平台：</label>
          <select
            id="filter-platform"
            v-model="queryForm.platform"
            @change="handlePlatformChange"
            class="select-control"
          >
            <option v-for="p in platforms" :key="p.value" :value="p.value">
              {{ p.label }}
            </option>
          </select>
          <button
            type="button"
            @click="loadSaleData(1)"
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

      <!-- 主內容：左側 Key-in 表單 / 右側 營業額列表 -->
      <div class="main-layout">
        <!-- 新增 / 覆寫表單 -->
        <section class="card form-panel">
          <div class="panel-head">
            <h2 class="section-title">新增／覆寫營業額</h2>
            <span class="badge-info">同日同平台自動覆寫</span>
          </div>

          <form @submit.prevent="handleSave" class="form-stack">
            <div class="field">
              <label for="form-platform">
                平台別 <span class="req">*</span>
              </label>
              <select
                id="form-platform"
                v-model="saveForm.platform"
                required
                class="input-control"
              >
                <option v-for="p in platforms" :key="p.value" :value="p.value">
                  {{ p.label }}
                </option>
              </select>
            </div>

            <div class="field">
              <label for="form-sale-date">
                營業日期 <span class="req">*</span>
              </label>
              <input
                id="form-sale-date"
                v-model="saveForm.sale_date"
                type="date"
                required
                class="input-control"
              />
            </div>

            <div class="field">
              <label for="form-budget">預算數 (budget_number)</label>
              <input
                id="form-budget"
                v-model.number="saveForm.budget_number"
                type="number"
                step="1"
                class="input-control num-input"
              />
            </div>

            <div class="field">
              <label for="form-income">實際營收 (income)</label>
              <input
                id="form-income"
                v-model.number="saveForm.income"
                type="number"
                step="1"
                class="input-control num-input"
              />
            </div>

            <div class="field">
              <label for="form-cust">來客數 (cust_number)</label>
              <input
                id="form-cust"
                v-model.number="saveForm.cust_number"
                type="number"
                step="1"
                class="input-control num-input"
              />
            </div>

            <div class="form-actions">
              <button
                type="submit"
                :disabled="saving"
                class="btn btn-primary btn-grow"
              >
                {{ saving ? '儲存中...' : '儲存營業額' }}
              </button>
              <button
                type="button"
                @click="resetSaveForm"
                class="btn btn-outline"
              >
                清除
              </button>
            </div>
          </form>
        </section>

        <!-- 營業額列表 -->
        <section class="card list-panel">
          <div class="section-top">
            <div class="title-group">
              <h2 class="section-title">營業額明細</h2>
              <span class="record-count">共 {{ pagination.records }} 筆</span>
            </div>

            <div class="page-size-box">
              <label for="page-size">每頁筆數：</label>
              <select
                id="page-size"
                v-model.number="pagination.rows"
                @change="loadSaleData(1)"
                class="select-control select-sm"
              >
                <option :value="10">10</option>
                <option :value="20">20</option>
                <option :value="50">50</option>
              </select>
            </div>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>
                    <button type="button" @click="toggleSort('now_date')" class="sort-btn">
                      <span>營業日期</span>
                      <span class="sort-icon">{{ sortIndicator('now_date') }}</span>
                    </button>
                  </th>
                  <th class="center-col">星期</th>
                  <th class="num-col">
                    <button type="button" @click="toggleSort('budget_number')" class="sort-btn sort-btn-right">
                      <span>預算數</span>
                      <span class="sort-icon">{{ sortIndicator('budget_number') }}</span>
                    </button>
                  </th>
                  <th class="num-col">
                    <button type="button" @click="toggleSort('income')" class="sort-btn sort-btn-right">
                      <span>實際營收</span>
                      <span class="sort-icon">{{ sortIndicator('income') }}</span>
                    </button>
                  </th>
                  <th class="num-col">
                    <button type="button" @click="toggleSort('cust_number')" class="sort-btn sort-btn-right">
                      <span>來客數</span>
                      <span class="sort-icon">{{ sortIndicator('cust_number') }}</span>
                    </button>
                  </th>
                  <th>更新時間</th>
                  <th class="center-col">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="loading">
                  <td colspan="7" class="empty-cell">資料載入中...</td>
                </tr>
                <tr v-else-if="rows.length === 0">
                  <td colspan="7" class="empty-cell">查無營業額資料</td>
                </tr>
                <tr
                  v-else
                  v-for="(item, idx) in rows"
                  :key="`${item.sale_date}-${idx}`"
                  class="data-row"
                >
                  <td class="date-cell">{{ item.sale_date }}</td>
                  <td class="center-col week-cell">{{ item.week || '-' }}</td>
                  <td class="num-col num-val">{{ formatNumber(item.budget_number) }}</td>
                  <td class="num-col num-val income-val">{{ formatNumber(item.income) }}</td>
                  <td class="num-col num-val">{{ formatNumber(item.cust_number) }}</td>
                  <td class="time-cell mono">{{ item.update_date || item.create_date || '-' }}</td>
                  <td class="center-col">
                    <button
                      type="button"
                      @click="fillFormFromRow(item)"
                      class="btn-edit"
                    >
                      帶入修改
                    </button>
                  </td>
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
                @click="loadSaleData(pagination.page - 1)"
                :disabled="loading || pagination.page <= 1"
                class="btn btn-outline btn-sm"
              >
                上一頁
              </button>
              <button
                type="button"
                @click="loadSaleData(pagination.page + 1)"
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
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { getTodayIsoDate, keyinSaleApi } from '@/api/keyinSaleApi';

const platforms = [
  { label: 'Yahoo', value: 'Yahoo' },
  { label: 'Rakuten', value: 'Rakuten' },
  { label: 'PChome', value: 'PChome' },
  { label: 'momo', value: 'momo' },
];

const loading = ref(false);
const saving = ref(false);
const rows = ref([]);

const alert = reactive({
  type: 'success',
  message: '',
});

const queryForm = reactive({
  platform: 'Yahoo',
  sidx: 'now_date',
  sord: 'desc',
});

const pagination = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});

const saveForm = reactive({
  platform: 'Yahoo',
  sale_date: getTodayIsoDate(),
  budget_number: 0,
  income: 0,
  cust_number: 0,
});

function showAlert(type, message) {
  alert.type = type;
  alert.message = message;
}

function formatNumber(val) {
  if (val === null || val === undefined || val === '') return '0';
  const num = Number(val);
  return Number.isNaN(num) ? String(val) : num.toLocaleString('zh-TW');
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
    queryForm.sord = 'asc';
  }
  loadSaleData(1);
}

function handlePlatformChange() {
  saveForm.platform = queryForm.platform;
  loadSaleData(1);
}

function fillFormFromRow(item) {
  saveForm.platform = queryForm.platform;
  saveForm.sale_date = item.sale_date || getTodayIsoDate();
  saveForm.budget_number = Number(item.budget_number ?? 0);
  saveForm.income = Number(item.income ?? 0);
  saveForm.cust_number = Number(item.cust_number ?? 0);
  showAlert('success', `已帶入 ${item.sale_date}（${queryForm.platform}）資料，修改後送出即可覆寫。`);
}

function resetSaveForm() {
  saveForm.platform = queryForm.platform;
  saveForm.sale_date = getTodayIsoDate();
  saveForm.budget_number = 0;
  saveForm.income = 0;
  saveForm.cust_number = 0;
}

async function loadSaleData(targetPage = 1) {
  if (targetPage < 1) return;
  loading.value = true;
  try {
    const data = await keyinSaleApi.getSaleData({
      platform: queryForm.platform,
      page: targetPage,
      rows: pagination.rows,
      sidx: queryForm.sidx,
      sord: queryForm.sord,
    });

    if (data && data.Success && data.Success !== 'Y') {
      throw new Error(data.ErrorMessage || '查詢營業額失敗');
    }

    rows.value = Array.isArray(data?.rows) ? data.rows : [];
    pagination.page = Number(data?.page ?? targetPage);
    pagination.total = Math.max(Number(data?.total ?? 1), 1);
    pagination.records = Number(data?.records ?? rows.value.length);
  } catch (err) {
    rows.value = [];
    showAlert('error', err?.message || '查詢營業額發生例外');
  } finally {
    loading.value = false;
  }
}

async function handleSave() {
  if (!saveForm.sale_date) {
    showAlert('error', '請選擇營業日期');
    return;
  }
  saving.value = true;
  try {
    const data = await keyinSaleApi.saveSaleData({
      platform: saveForm.platform,
      sale_date: saveForm.sale_date,
      budget_number: saveForm.budget_number,
      income: saveForm.income,
      cust_number: saveForm.cust_number,
    });

    if (data && data.Success && data.Success !== 'Y') {
      throw new Error(data.ErrorMessage || '儲存營業額失敗');
    }

    showAlert('success', `已儲存 ${saveForm.platform} 於 ${saveForm.sale_date} 的營業額資料。`);
    if (queryForm.platform !== saveForm.platform) {
      queryForm.platform = saveForm.platform;
    }
    await loadSaleData(pagination.page);
  } catch (err) {
    showAlert('error', err?.message || '儲存營業額發生例外');
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  loadSaleData(1);
});
</script>

<style scoped>
.keyin-page {
  min-height: 100vh;
  padding: 20px;
  background: #f4f6f9;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  box-sizing: border-box;
}

.keyin-page *,
.keyin-page *::before,
.keyin-page *::after {
  box-sizing: border-box;
}

.keyin-container {
  max-width: 1360px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.keyin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: #ffffff;
  padding: 18px 22px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.keyin-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.keyin-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.header-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.filter-label {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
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
  padding: 2px 4px;
}

.main-layout {
  display: grid;
  grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.card {
  background: #ffffff;
  padding: 20px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 16px;
}

.section-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #111827;
}

.badge-info {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.form-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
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

.req {
  color: #dc2626;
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

.header-actions .select-control,
.page-size-box .select-control {
  width: auto;
  min-width: 110px;
}

.select-sm {
  min-width: 76px !important;
  padding: 6px 10px;
  font-size: 13px;
}

.input-control:focus,
.select-control:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.num-input {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.form-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 4px;
}

.list-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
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

.center-col {
  text-align: center !important;
}

.num-col {
  text-align: right !important;
}

.num-val {
  font-variant-numeric: tabular-nums;
  color: #1f2937;
}

.income-val {
  font-weight: 600;
  color: #111827;
}

.date-cell {
  font-weight: 600;
  color: #111827;
}

.week-cell {
  color: #4b5563;
}

.time-cell {
  color: #6b7280;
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

.btn-grow {
  flex: 1;
  padding: 10px 16px;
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

.btn-edit {
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1d4ed8;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.btn-edit:hover {
  background: #dbeafe;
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

@media (max-width: 960px) {
  .main-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .keyin-page {
    padding: 12px;
  }

  .keyin-header,
  .card {
    padding: 15px;
  }
}
</style>
