<template>
  <div class="chicken-page">
    <div class="chicken-container">
      <header class="chicken-header">
        <div>
          <h2>銷售與來客數維護 (CHICKEN_UPLOAD)</h2>
          <p class="chicken-sub">
            端點：/Yahoo/rest/Chicken — 查詢每日銷售紀錄（getSaleData）與新增／更新來客數及餐飲收入（saveSaleData）
          </p>
        </div>
        <div class="header-actions">
          <span class="badge">總紀錄數：<strong>{{ records }}</strong></span>
          <button type="button" class="btn btn-outline" :disabled="loading" @click="fetchSaleData(pager.page)">
            重新整理
          </button>
        </div>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <!-- 新增 / 編輯表單 -->
      <section class="card">
        <div class="section-top mb-12">
          <h3 class="section-title">
            {{ isEditing ? `編輯銷售資料（${form.sale_date}）` : '新增／更新每日銷售資料' }}
          </h3>
          <span class="hint-text">若該日期已存在紀錄，儲存時後端會自動更新來客數與收入</span>
        </div>

        <form class="form-grid" @submit.prevent="handleSave">
          <div class="field">
            <label>銷售日期 (sale_date) *</label>
            <input v-model="form.sale_date" type="date" required />
          </div>
          <div class="field">
            <label>來客數 (cust_number) *</label>
            <input
              v-model.number="form.cust_number"
              type="number"
              step="1"
              min="0"
              required
              placeholder="請輸入整數來客數"
            />
          </div>
          <div class="field">
            <label>餐飲收入 (fmb_income) *</label>
            <input
              v-model.number="form.fmb_income"
              type="number"
              step="1"
              min="0"
              required
              placeholder="請輸入整數收入金額"
            />
          </div>
          <div class="field">
            <label>每頁顯示筆數 (rows)</label>
            <select v-model.number="pager.rows" @change="fetchSaleData(1)">
              <option :value="10">10 筆</option>
              <option :value="20">20 筆</option>
              <option :value="50">50 筆</option>
              <option :value="100">100 筆</option>
            </select>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="saving || loading">
              {{ saving ? '儲存中...' : isEditing ? '更新此筆資料' : '儲存資料' }}
            </button>
            <button type="button" class="btn btn-outline" :disabled="saving" @click="resetForm">
              清空表單
            </button>
          </div>
        </form>
      </section>

      <!-- 銷售紀錄清單 -->
      <section class="card">
        <div class="section-top mb-12">
          <h3 class="section-title">銷售資料清單 (rows)</h3>
          <span class="mono page-meta">
            第 <strong>{{ pager.page }}</strong> / <strong>{{ totalPages }}</strong> 頁（共 {{ records }} 筆）
          </span>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>銷售日期 (sale_date)</th>
                <th>星期 (week)</th>
                <th class="num-col">來客數 (cust_number)</th>
                <th class="num-col">餐飲收入 (fmb_income)</th>
                <th>建立時間 (create_date)</th>
                <th>更新時間 (update_date)</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="8" class="empty-cell">資料載入中，請稍候...</td>
              </tr>
              <tr v-else-if="rows.length === 0">
                <td colspan="8" class="empty-cell">尚無銷售資料紀錄</td>
              </tr>
              <tr
                v-for="(row, idx) in rows"
                :key="`${row.sale_date || 'row'}-${idx}`"
                :class="{ 'active-row': form.sale_date === row.sale_date }"
              >
                <td class="mono">{{ (pager.page - 1) * pager.rows + idx + 1 }}</td>
                <td class="mono">{{ formatText(row.sale_date) }}</td>
                <td>{{ formatText(row.week) }}</td>
                <td class="mono num-col">{{ formatNumber(row.cust_number) }}</td>
                <td class="mono num-col">{{ formatNumber(row.fmb_income) }}</td>
                <td class="mono">{{ formatText(row.create_date) }}</td>
                <td class="mono">{{ formatText(row.update_date) }}</td>
                <td>
                  <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    @click="fillFormForEdit(row)"
                  >
                    帶入編輯
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 分頁控制列 -->
        <div class="pager-footer mt-16">
          <div class="mono pager-range">
            顯示第 {{ rangeStart }} - {{ rangeEnd }} 筆（共 {{ records }} 筆）
          </div>
          <div class="pager-buttons">
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page <= 1"
              @click="fetchSaleData(1)"
            >
              首頁
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page <= 1"
              @click="fetchSaleData(pager.page - 1)"
            >
              上一頁
            </button>
            <span class="mono pager-now">第 {{ pager.page }} / {{ totalPages }} 頁</span>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page >= totalPages"
              @click="fetchSaleData(pager.page + 1)"
            >
              下一頁
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page >= totalPages"
              @click="fetchSaleData(totalPages)"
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
import { chickenApi } from '@/api/chickenApi';

const loading = ref(false);
const saving = ref(false);
const isEditing = ref(false);
const rows = ref([]);
const records = ref(0);
const serverTotalPages = ref(1);

const alert = reactive({
  isError: false,
  message: '',
});

const pager = reactive({
  page: 1,
  rows: 10,
  sidx: 'now_date',
  sord: 'desc',
});

function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const form = reactive({
  sale_date: todayIso(),
  cust_number: 0,
  fmb_income: 0,
});

const totalPages = computed(() => {
  if (typeof serverTotalPages.value === 'number' && serverTotalPages.value > 0) {
    return serverTotalPages.value;
  }
  return Math.max(1, Math.ceil((records.value || 0) / (pager.rows || 10)));
});

const rangeStart = computed(() => {
  if (records.value === 0 || rows.value.length === 0) return 0;
  return (pager.page - 1) * pager.rows + 1;
});

const rangeEnd = computed(() => {
  if (records.value === 0 || rows.value.length === 0) return 0;
  return Math.min(records.value, rangeStart.value + rows.value.length - 1);
});

function setAlert(isError, message) {
  alert.isError = isError;
  alert.message = message;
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

function fillFormForEdit(row) {
  form.sale_date = row.sale_date || todayIso();
  form.cust_number = Math.trunc(Number(row.cust_number) || 0);
  form.fmb_income = Math.trunc(Number(row.fmb_income) || 0);
  isEditing.value = true;
  setAlert(false, `已帶入 ${form.sale_date} 的銷售資料，修改後請點選「更新此筆資料」`);
}

function resetForm() {
  form.sale_date = todayIso();
  form.cust_number = 0;
  form.fmb_income = 0;
  isEditing.value = false;
  setAlert(false, '');
}

async function fetchSaleData(targetPage = pager.page) {
  pager.page = Math.max(1, Number(targetPage) || 1);
  loading.value = true;

  try {
    const res = await chickenApi.getSaleData({
      page: pager.page,
      rows: pager.rows,
      sidx: pager.sidx,
      sord: pager.sord,
    });

    if (res?.Success !== 'Y') {
      rows.value = [];
      records.value = 0;
      serverTotalPages.value = 1;
      setAlert(true, res?.ErrorMessage || '取得銷售資料失敗');
      return;
    }

    rows.value = Array.isArray(res?.rows) ? res.rows : [];
    records.value = Number(res?.records ?? rows.value.length) || 0;
    serverTotalPages.value = Math.max(1, Number(res?.total) || 1);
    if (typeof res?.page === 'number' && res.page > 0) {
      pager.page = res.page;
    }
  } catch (err) {
    rows.value = [];
    records.value = 0;
    serverTotalPages.value = 1;
    setAlert(true, `查詢失敗：${err?.message || err}`);
  } finally {
    loading.value = false;
  }
}

async function handleSave() {
  if (!form.sale_date) {
    setAlert(true, '請選擇銷售日期 (sale_date)');
    return;
  }

  saving.value = true;
  setAlert(false, '');

  try {
    const res = await chickenApi.saveSaleData({
      sale_date: form.sale_date,
      cust_number: form.cust_number,
      fmb_income: form.fmb_income,
    });

    if (res?.Success !== 'Y') {
      setAlert(true, res?.ErrorMessage || '儲存銷售資料失敗');
      return;
    }

    const savedDate = form.sale_date;
    isEditing.value = false;
    await fetchSaleData(pager.page);
    setAlert(false, `銷售資料儲存成功（日期：${savedDate}）`);
  } catch (err) {
    setAlert(true, `儲存失敗：${err?.message || err}`);
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  fetchSaleData(1);
});
</script>

<style scoped>
.chicken-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.chicken-container {
  max-width: 1360px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.chicken-header {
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
.chicken-header h2 {
  margin: 0;
  font-size: 20px;
}
.chicken-sub {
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
.hint-text {
  font-size: 12px;
  color: #6b7280;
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
.num-col {
  text-align: right !important;
}
.active-row {
  background: #eff6ff;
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
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>