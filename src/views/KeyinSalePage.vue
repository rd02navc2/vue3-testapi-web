<template>
  <div class="keyin-page">
    <div class="keyin-container">
      <!-- 頁首與平台篩選 -->
      <header class="keyin-header">
        <div>
          <h1 class="keyin-title">營業額 Key-in 儀表板</h1>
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
            :class="['btn', useMock ? 'btn-mock-on' : 'btn-outline']"
            @click="useMock = !useMock; loadSaleData(1)"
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

      <!-- KPI 摘要卡片列 -->
      <section class="kpi-grid" aria-label="營業額指標摘要">
        <div class="kpi-card">
          <span class="kpi-label">本頁實際營收合計 (income)</span>
          <strong class="kpi-value">${{ formatNumber(totalIncome) }}</strong>
          <span class="kpi-sub">平台：{{ queryForm.platform }}（共 {{ rows.length }} 筆）</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">本頁預算數合計 (budget_number)</span>
          <strong class="kpi-value">${{ formatNumber(totalBudget) }}</strong>
          <span class="kpi-sub">預算達成率：{{ achievementRate }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">本頁總來客數 (cust_number)</span>
          <strong class="kpi-value">{{ formatNumber(totalCustomers) }} 人</strong>
          <span class="kpi-sub">日均來客 {{ avgDailyCustomers }} 人</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">平均客單價</span>
          <strong class="kpi-value">{{ avgTicketPrice }}</strong>
          <span class="kpi-sub">實際營收 ÷ 總來客數</span>
        </div>
      </section>

      <!-- 每日實際營收 vs. 預算數長條圖 -->
      <section class="card chart-card" aria-label="每日營收與預算對比圖">
        <div class="chart-head">
          <div>
            <h2 class="section-title">每日實際營收 vs. 預算數對比</h2>
            <p class="chart-hint">依營業日期由舊至新呈現（最多顯示最近 12 筆）</p>
          </div>
          <div class="chart-legend">
            <span class="legend-item"><i class="dot dot-income"></i>實際營收</span>
            <span class="legend-item"><i class="dot dot-budget"></i>預算數</span>
          </div>
        </div>

        <div v-if="chartSeries.length === 0" class="chart-empty">尚無圖表資料</div>
        <div v-else class="compare-bars">
          <div
            v-for="item in chartSeries"
            :key="item.sale_date"
            class="compare-col"
            :title="`${item.sale_date}（${item.week || '-'}）｜實際營收：$${formatNumber(item.income)}｜預算數：$${formatNumber(item.budget_number)}`"
          >
            <div class="pair-group">
              <div class="bar-slot">
                <div class="bar-fill income-fill" :style="{ height: `${item.incomeHeight}%` }"></div>
              </div>
              <div class="bar-slot">
                <div class="bar-fill budget-fill" :style="{ height: `${item.budgetHeight}%` }"></div>
              </div>
            </div>
            <span class="compare-val mono">{{ formatCompact(item.income) }}</span>
            <span class="compare-date mono">{{ item.shortDate }}</span>
          </div>
        </div>
      </section>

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
                  <th class="num-col">客單價</th>
                  <th>更新時間</th>
                  <th class="center-col">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="loading">
                  <td colspan="8" class="empty-cell">資料載入中...</td>
                </tr>
                <tr v-else-if="rows.length === 0">
                  <td colspan="8" class="empty-cell">查無營業額資料</td>
                </tr>
                <tr
                  v-else
                  v-for="(item, idx) in rows"
                  :key="`${item.sale_date}-${idx}`"
                  :class="['data-row', { 'active-row': saveForm.sale_date === item.sale_date && saveForm.platform === queryForm.platform }]"
                >
                  <td class="date-cell">{{ item.sale_date }}</td>
                  <td class="center-col week-cell">{{ item.week || '-' }}</td>
                  <td class="num-col num-val">{{ formatNumber(item.budget_number) }}</td>
                  <td class="num-col num-val income-val">{{ formatNumber(item.income) }}</td>
                  <td class="num-col num-val">{{ formatNumber(item.cust_number) }}</td>
                  <td class="num-col num-val">{{ rowTicketPrice(item) }}</td>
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
import { computed, onMounted, reactive, ref } from 'vue';
import { getTodayIsoDate, keyinSaleApi } from '@/api/keyinSaleApi';

const platforms = [
  { label: 'Yahoo', value: 'Yahoo' },
  { label: 'Rakuten', value: 'Rakuten' },
  { label: 'PChome', value: 'PChome' },
  { label: 'momo', value: 'momo' },
];

const loading = ref(false);
const saving = ref(false);
const useMock = ref(true); // 預設開啟 Mock 假資料方便測試，接通後端可改為 false 或點頁首按鈕切換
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

const totalIncome = computed(() =>
  rows.value.reduce((acc, r) => acc + (Number(r?.income) || 0), 0)
);

const totalBudget = computed(() =>
  rows.value.reduce((acc, r) => acc + (Number(r?.budget_number) || 0), 0)
);

const totalCustomers = computed(() =>
  rows.value.reduce((acc, r) => acc + (Number(r?.cust_number) || 0), 0)
);

const achievementRate = computed(() => {
  if (totalBudget.value <= 0) return '-';
  return `${((totalIncome.value / totalBudget.value) * 100).toFixed(1)}%`;
});

const avgDailyCustomers = computed(() => {
  if (rows.value.length === 0) return '0.0';
  return (totalCustomers.value / rows.value.length).toFixed(1);
});

const avgTicketPrice = computed(() => {
  if (totalCustomers.value <= 0) return '-';
  return `$${Math.round(totalIncome.value / totalCustomers.value).toLocaleString('zh-TW')}`;
});

const chartSeries = computed(() => {
  const chronological = [...rows.value]
    .sort((a, b) => String(a.sale_date).localeCompare(String(b.sale_date)))
    .slice(-12);

  const maxVal = Math.max(
    ...chronological.flatMap((r) => [Number(r.income) || 0, Number(r.budget_number) || 0]),
    1
  );

  return chronological.map((r) => {
    const inc = Number(r.income) || 0;
    const bud = Number(r.budget_number) || 0;
    return {
      ...r,
      shortDate: String(r.sale_date).slice(5),
      incomeHeight: inc <= 0 ? 0 : Math.max(Math.round((inc / maxVal) * 100), 6),
      budgetHeight: bud <= 0 ? 0 : Math.max(Math.round((bud / maxVal) * 100), 6),
    };
  });
});

function formatCompact(val) {
  const n = Number(val) || 0;
  if (Math.abs(n) >= 10000) return `${(n / 10000).toFixed(1)}萬`;
  return n.toLocaleString('zh-TW');
}

function rowTicketPrice(item) {
  const cust = Number(item?.cust_number) || 0;
  const inc = Number(item?.income) || 0;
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
  const headers = ['platform', 'sale_date', 'week', 'budget_number', 'income', 'cust_number', 'update_date'];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.value.map((r) =>
      headers
        .map((col) => escapeCsvCell(col === 'platform' ? r?.[col] || queryForm.platform : r?.[col]))
        .join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `keyin_sale_${queryForm.platform}_${getTodayIsoDate().replace(/-/g, '')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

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
      useMock: useMock.value,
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
      useMock: useMock.value,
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

/* KPI 摘要卡片 */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.kpi-card {
  background: #ffffff;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  border-left: 4px solid #2563eb;
  padding: 16px 18px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.kpi-card:nth-child(2) {
  border-left-color: #7c3aed;
}

.kpi-card:nth-child(3) {
  border-left-color: #0d9488;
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
  font-size: 21px;
  font-weight: 700;
  color: #111827;
  font-variant-numeric: tabular-nums;
}

.kpi-sub {
  font-size: 12px;
  color: #9ca3af;
}

/* 營收與預算對比圖 */
.chart-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.chart-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 10px;
}

.chart-hint {
  margin: 3px 0 0;
  font-size: 12px;
  color: #6b7280;
}

.chart-legend {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 12px;
  color: #374151;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  display: inline-block;
}

.dot-income {
  background: #2563eb;
}

.dot-budget {
  background: #94a3b8;
}

.chart-empty {
  padding: 28px 0;
  text-align: center;
  color: #9ca3af;
  font-size: 13px;
}

.compare-bars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(56px, 1fr));
  gap: 10px;
  align-items: end;
  height: 165px;
  padding-top: 8px;
  border-bottom: 1px solid #e5e7eb;
}

.compare-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  height: 100%;
  gap: 6px;
}

.pair-group {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 104px;
}

.bar-slot {
  width: 12px;
  height: 100%;
  background: #f1f5f9;
  border-radius: 4px 4px 0 0;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}

.bar-fill {
  width: 100%;
  border-radius: 4px 4px 0 0;
  transition: height 0.25s ease;
}

.income-fill {
  background: #2563eb;
}

.budget-fill {
  background: #94a3b8;
}

.compare-val {
  font-size: 11px;
  font-weight: 600;
  color: #374151;
}

.compare-date {
  font-size: 11px;
  color: #6b7280;
  padding-bottom: 4px;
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

.active-row {
  background: #eff6ff;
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
