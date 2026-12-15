<template>
  <div class="chicken-page">
    <div class="chicken-container">
      <header class="chicken-header">
        <div>
          <h2>銷售與來客數儀表板 (CHICKEN_UPLOAD Dashboard)</h2>
          <p class="chicken-sub">
            端點：/Yahoo/rest/Chicken — 查詢每日銷售紀錄（getSaleData）與新增／更新來客數及餐飲收入（saveSaleData）
          </p>
        </div>
        <div class="header-actions">
          <span class="badge">總紀錄數：<strong>{{ records }}</strong></span>
          <button
            type="button"
            :class="['btn', useMock ? 'btn-mock-on' : 'btn-outline']"
            @click="useMock = !useMock; fetchSaleData(1)"
          >
            Mock 假資料：{{ useMock ? '開啟中' : '已關閉' }}
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="loading || rows.length === 0"
            @click="exportCsv"
          >
            匯出 CSV
          </button>
          <button type="button" class="btn btn-outline" :disabled="loading" @click="fetchSaleData(pager.page)">
            重新整理
          </button>
        </div>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <!-- KPI 摘要卡片列 -->
      <section class="kpi-grid" aria-label="銷售指標摘要">
        <div class="kpi-card">
          <span class="kpi-label">本批次餐飲總收入 (fmb_income)</span>
          <strong class="kpi-value">${{ totalIncome.toLocaleString('zh-TW') }}</strong>
          <span class="kpi-sub">共 {{ rows.length }} 筆日結資料</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">本批次總來客數 (cust_number)</span>
          <strong class="kpi-value">{{ totalCustomers.toLocaleString('zh-TW') }} 人</strong>
          <span class="kpi-sub">日均來客 {{ avgDailyCustomers }} 人</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">平均客單價</span>
          <strong class="kpi-value">{{ avgTicketPrice }}</strong>
          <span class="kpi-sub">總收入 ÷ 總來客數</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">最高單日餐飲收入</span>
          <strong class="kpi-value">${{ maxDailyIncome.toLocaleString('zh-TW') }}</strong>
          <span class="kpi-sub">最高日期：{{ bestIncomeDate || '-' }}</span>
        </div>
      </section>

      <!-- Dashboard 圖表列 -->
      <section class="charts-grid" aria-label="每日銷售圖表">
        <div class="card chart-card">
          <div class="chart-head">
            <div>
              <h3 class="section-title">每日餐飲收入趨勢 (fmb_income)</h3>
              <p class="chart-hint">依銷售日期由舊至新呈現（最多顯示最近 12 筆）</p>
            </div>
          </div>
          <div v-if="chartSeries.length === 0" class="chart-empty">尚無圖表資料</div>
          <div v-else class="trend-bars">
            <div
              v-for="item in chartSeries"
              :key="`inc-${item.sale_date}`"
              class="trend-col"
              :title="`${item.sale_date}（${item.week || '-'}）：$${item.fmb_income.toLocaleString('zh-TW')}`"
            >
              <span class="trend-count mono">{{ formatCompactMoney(item.fmb_income) }}</span>
              <div class="trend-bar-bg">
                <div
                  class="trend-bar-fill income-bar"
                  :style="{ height: `${item.incomeHeight}%` }"
                ></div>
              </div>
              <span class="trend-date mono">{{ item.shortDate }}</span>
            </div>
          </div>
        </div>

        <div class="card chart-card">
          <div class="chart-head">
            <div>
              <h3 class="section-title">每日來客數趨勢 (cust_number)</h3>
              <p class="chart-hint">依銷售日期由舊至新呈現（最多顯示最近 12 筆）</p>
            </div>
          </div>
          <div v-if="chartSeries.length === 0" class="chart-empty">尚無圖表資料</div>
          <div v-else class="trend-bars">
            <div
              v-for="item in chartSeries"
              :key="`cust-${item.sale_date}`"
              class="trend-col"
              :title="`${item.sale_date}（${item.week || '-'}）：${item.cust_number} 人`"
            >
              <span class="trend-count mono">{{ item.cust_number }}</span>
              <div class="trend-bar-bg">
                <div
                  class="trend-bar-fill cust-bar"
                  :style="{ height: `${item.custHeight}%` }"
                ></div>
              </div>
              <span class="trend-date mono">{{ item.shortDate }}</span>
            </div>
          </div>
        </div>
      </section>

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
                <th class="num-col">客單價</th>
                <th>建立時間 (create_date)</th>
                <th>更新時間 (update_date)</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="9" class="empty-cell">資料載入中，請稍候...</td>
              </tr>
              <tr v-else-if="rows.length === 0">
                <td colspan="9" class="empty-cell">尚無銷售資料紀錄</td>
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
                <td class="mono num-col">{{ rowTicketPrice(row) }}</td>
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
const useMock = ref(true); // 預設開啟 Mock 假資料方便測試，接通後端可改為 false 或點頁首按鈕切換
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

const totalIncome = computed(() =>
  rows.value.reduce((acc, r) => acc + (Number(r?.fmb_income) || 0), 0)
);

const totalCustomers = computed(() =>
  rows.value.reduce((acc, r) => acc + (Number(r?.cust_number) || 0), 0)
);

const avgDailyCustomers = computed(() => {
  if (rows.value.length === 0) return '0.0';
  return (totalCustomers.value / rows.value.length).toFixed(1);
});

const avgTicketPrice = computed(() => {
  if (totalCustomers.value <= 0) return '-';
  return `$${Math.round(totalIncome.value / totalCustomers.value).toLocaleString('zh-TW')}`;
});

const bestIncomeRow = computed(() => {
  if (rows.value.length === 0) return null;
  return rows.value.reduce((best, cur) =>
    (Number(cur?.fmb_income) || 0) > (Number(best?.fmb_income) || 0) ? cur : best
  );
});

const maxDailyIncome = computed(() => Number(bestIncomeRow.value?.fmb_income) || 0);
const bestIncomeDate = computed(() => bestIncomeRow.value?.sale_date || '');

const chartSeries = computed(() => {
  const chronological = [...rows.value]
    .sort((a, b) => String(a.sale_date).localeCompare(String(b.sale_date)))
    .slice(-12);

  const maxInc = Math.max(...chronological.map((r) => Number(r.fmb_income) || 0), 1);
  const maxCust = Math.max(...chronological.map((r) => Number(r.cust_number) || 0), 1);

  return chronological.map((r) => {
    const inc = Number(r.fmb_income) || 0;
    const cust = Number(r.cust_number) || 0;
    return {
      ...r,
      shortDate: String(r.sale_date).slice(5),
      incomeHeight: inc === 0 ? 0 : Math.max(Math.round((inc / maxInc) * 100), 8),
      custHeight: cust === 0 ? 0 : Math.max(Math.round((cust / maxCust) * 100), 8),
    };
  });
});

function formatCompactMoney(val) {
  const n = Number(val) || 0;
  if (n >= 10000) return `${(n / 10000).toFixed(1)}萬`;
  return n.toLocaleString('zh-TW');
}

function rowTicketPrice(row) {
  const cust = Number(row?.cust_number) || 0;
  const inc = Number(row?.fmb_income) || 0;
  if (cust <= 0) return '-';
  return `$${Math.round(inc / cust).toLocaleString('zh-TW')}`;
}

function escapeCsvCell(val) {
  const text = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportCsv() {
  if (rows.value.length === 0) return;
  const headers = ['sale_date', 'week', 'cust_number', 'fmb_income', 'create_date', 'update_date'];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.value.map((r) => headers.map((col) => escapeCsvCell(r?.[col])).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `chicken_sale_${todayIso().replace(/-/g, '')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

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
    const res = await chickenApi.getSaleData(
      {
        page: pager.page,
        rows: pager.rows,
        sidx: pager.sidx,
        sord: pager.sord,
      },
      { useMock: useMock.value }
    );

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
    const res = await chickenApi.saveSaleData(
      {
        sale_date: form.sale_date,
        cust_number: form.cust_number,
        fmb_income: form.fmb_income,
      },
      { useMock: useMock.value }
    );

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

/* KPI 摘要卡片 */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}
.kpi-card {
  background: #fff;
  border-radius: 8px;
  padding: 16px 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  border-left: 4px solid #2563eb;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.kpi-card:nth-child(2) {
  border-left-color: #0d9488;
}
.kpi-card:nth-child(3) {
  border-left-color: #7c3aed;
}
.kpi-card:nth-child(4) {
  border-left-color: #d97706;
}
.kpi-label {
  font-size: 12px;
  font-weight: 600;
  color: #6b7280;
}
.kpi-value {
  font-size: 22px;
  font-weight: 700;
  color: #111827;
  font-variant-numeric: tabular-nums;
}
.kpi-sub {
  font-size: 12px;
  color: #9ca3af;
}

/* 圖表區 */
.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.chart-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.chart-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.chart-hint {
  margin: 3px 0 0;
  font-size: 12px;
  color: #6b7280;
}
.chart-empty {
  padding: 28px 0;
  text-align: center;
  color: #9ca3af;
  font-size: 13px;
}
.trend-bars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(46px, 1fr));
  gap: 8px;
  align-items: end;
  height: 160px;
  padding-top: 10px;
  border-bottom: 1px solid #e5e7eb;
}
.trend-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  height: 100%;
  gap: 6px;
}
.trend-count {
  font-size: 11px;
  font-weight: 600;
  color: #374151;
}
.trend-bar-bg {
  width: 100%;
  max-width: 28px;
  height: 100px;
  background: #f1f5f9;
  border-radius: 5px 5px 0 0;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}
.trend-bar-fill {
  width: 100%;
  border-radius: 5px 5px 0 0;
  transition: height 0.25s ease;
}
.income-bar {
  background: linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%);
}
.cust-bar {
  background: linear-gradient(180deg, #14b8a6 0%, #0f766e 100%);
}
.trend-date {
  font-size: 11px;
  color: #6b7280;
  padding-bottom: 4px;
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
.btn-secondary {
  background: #4b5563;
  color: #fff;
}
.btn-mock-on {
  background: #ede9fe;
  color: #5b21b6;
  border: 1px solid #c4b5fd;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}

@media (max-width: 900px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}
</style>
