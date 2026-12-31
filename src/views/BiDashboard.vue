<template>
  <div class="bi-dashboard">
    <!-- 頂部工具列 -->
    <header class="bi-header">
      <div>
        <h1 class="bi-title">BI 營收分析 Dashboard</h1>
        <p class="bi-subtitle">
          端點：getUserFunction / getSaleAnalysis / getSaleRecordAnalysis / getGrossProfit / getSaleCounterAnalysis / getAnnual
        </p>
      </div>

      <div class="bi-toolbar">
        <label class="bi-mock-toggle">
          <input
            type="checkbox"
            :checked="mockEnabled"
            @change="onToggleMock($event.target.checked)"
          />
          <span>
            Mock 模式：{{ mockEnabled ? 'ON (外部未壓縮)' : 'OFF (真實 API)' }}
          </span>
        </label>

        <button
          type="button"
          class="bi-btn-primary"
          :disabled="loading"
          @click="loadAllApis"
        >
          {{ loading ? '載入中...' : '全部重新查詢' }}
        </button>
      </div>
    </header>

    <!-- 查詢條件列 -->
    <section class="bi-filters">
      <div class="bi-field">
        <label for="sale_s_date">查詢日期 (sale_s_date)</label>
        <input id="sale_s_date" v-model="filters.sale_s_date" type="date" />
      </div>

      <div class="bi-field">
        <label for="sale_e_date">迄日 (sale_e_date)</label>
        <input id="sale_e_date" v-model="filters.sale_e_date" type="date" />
      </div>

      <div class="bi-field">
        <label for="search_floor">樓層 (search_floor)</label>
        <select id="search_floor" v-model="filters.search_floor">
          <option value="All">All</option>
          <option value="B1">B1</option>
          <option value="1F">1F</option>
          <option value="2F">2F</option>
          <option value="3F">3F</option>
          <option value="4F">4F</option>
          <option value="5F">5F</option>
        </select>
      </div>

      <div class="bi-field">
        <label for="YearMonth">年度/月份 (YearMonth)</label>
        <select id="YearMonth" v-model="filters.YearMonth">
          <option value="1">月 (1)</option>
          <option value="0">年 (0)</option>
        </select>
      </div>

      <div class="bi-field">
        <label for="isContrast">同期比對 (isContrast)</label>
        <select id="isContrast" v-model="filters.isContrast">
          <option value="false">false</option>
          <option value="true">true</option>
        </select>
      </div>

      <div class="bi-meta">
        <span>管理權限：<strong>{{ counterData.IsAdmin || '-' }}</strong></span>
        <span>同期：<strong>{{ counterData.cont_date || '-' }}</strong></span>
      </div>
    </section>

    <!-- 錯誤提示 -->
    <div v-if="errorMsg" class="bi-alert-error" role="alert">
      {{ errorMsg }}
    </div>

    <!-- KPI 摘要 -->
    <section class="bi-kpi-grid">
      <div class="bi-kpi-card">
        <div class="bi-kpi-label">本月累計業績 (千元)</div>
        <div class="bi-kpi-value">{{ formatNum(saleData.Tot_MonthAccu) }}</div>
        <div class="bi-kpi-sub is-success">達成率 {{ saleData.Tot_MonthReach ?? 0 }}%</div>
      </div>

      <div class="bi-kpi-card">
        <div class="bi-kpi-label">本月累計客數 / 客單</div>
        <div class="bi-kpi-value">{{ formatNum(recordData.Tot_CountMonthAccu) }}</div>
        <div class="bi-kpi-sub">客單 {{ formatNum(recordData.Tot_CustMonthAccu) }}</div>
      </div>

      <div class="bi-kpi-card">
        <div class="bi-kpi-label">本月毛利 / 毛利率</div>
        <div class="bi-kpi-value">{{ formatNum(grossProfitData.Tot_GrossProfitMonthAccu) }}</div>
        <div class="bi-kpi-sub is-accent">毛利率 {{ grossProfitData.Tot_GrossProfitRatioMonthAccu ?? 0 }}%</div>
      </div>

      <div class="bi-kpi-card">
        <div class="bi-kpi-label">專櫃區間業績</div>
        <div class="bi-kpi-value">{{ formatNum(counterData.Tot_period_tc_psa09a) }}</div>
        <div class="bi-kpi-sub">年增 {{ counterData.Tot_ly_cont_tc_psa09a_r ?? 0 }}%</div>
      </div>
    </section>

    <!-- 分頁籤 -->
    <nav class="bi-tabs" aria-label="BI 分析分頁">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        :class="['bi-tab-btn', { 'is-active': activeTab === tab.key }]"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </nav>

    <!-- 1. getSaleAnalysis -->
    <section v-if="activeTab === 'sale'" class="bi-section">
      <h2 class="bi-section-title">業績分析 (getSaleAnalysis)</h2>
      <table class="bi-table">
        <thead>
          <tr>
            <th>樓層</th>
            <th>部門</th>
            <th>名稱</th>
            <th class="text-right">月預算</th>
            <th class="text-right">月累計(千)</th>
            <th class="text-right">達成%</th>
            <th class="text-right">年累計(千)</th>
            <th class="text-right">年成長%</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in saleData.rows || []" :key="idx">
            <td>{{ row.lnt09 }}</td>
            <td>{{ row.lnt33 }}</td>
            <td>{{ row.oba02 }}</td>
            <td class="text-right">{{ formatNum(row.month_budget) }}</td>
            <td class="text-right">{{ formatNum(row.tc_psa09a_month_accu) }}</td>
            <td class="text-right">{{ row.month_reach }}%</td>
            <td class="text-right">{{ formatNum(row.tc_psa09a_year_accu) }}</td>
            <td class="text-right">{{ row.year_growth }}%</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- 2. getSaleRecordAnalysis -->
    <section v-if="activeTab === 'record'" class="bi-section">
      <h2 class="bi-section-title">客數/交易筆數分析 (getSaleRecordAnalysis)</h2>
      <table class="bi-table">
        <thead>
          <tr>
            <th>樓層</th>
            <th>部門</th>
            <th>名稱</th>
            <th class="text-right">月業績</th>
            <th class="text-right">月筆數</th>
            <th class="text-right">月客單</th>
            <th class="text-right">年業績</th>
            <th class="text-right">年客單</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in recordData.rows || []" :key="idx">
            <td>{{ row.lnt09 }}</td>
            <td>{{ row.lnt33 }}</td>
            <td>{{ row.oba02 }}</td>
            <td class="text-right">{{ formatNum(row.tc_psa09a_month_accu) }}</td>
            <td class="text-right">{{ formatNum(row.tc_psa07_month_accu) }}</td>
            <td class="text-right">{{ formatNum(row.cust_month_accu) }}</td>
            <td class="text-right">{{ formatNum(row.tc_psa09a_year_accu) }}</td>
            <td class="text-right">{{ formatNum(row.cust_year_accu) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- 3. getGrossProfit -->
    <section v-if="activeTab === 'profit'" class="bi-section">
      <h2 class="bi-section-title">毛利分析 (getGrossProfit)</h2>
      <table class="bi-table">
        <thead>
          <tr>
            <th>樓層</th>
            <th>部門</th>
            <th>名稱</th>
            <th class="text-right">月業績</th>
            <th class="text-right">月毛利</th>
            <th class="text-right">月毛利率%</th>
            <th class="text-right">年毛利</th>
            <th class="text-right">年毛利率%</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in grossProfitData.rows || []" :key="idx">
            <td>{{ row.lnt09 }}</td>
            <td>{{ row.lnt33 }}</td>
            <td>{{ row.oba02 }}</td>
            <td class="text-right">{{ formatNum(row.tc_psa09a_month_accu) }}</td>
            <td class="text-right">{{ formatNum(row.month_accu_gross_profit) }}</td>
            <td class="text-right">{{ row.month_accu_gross_profit_r }}%</td>
            <td class="text-right">{{ formatNum(row.year_accu_gross_profit) }}</td>
            <td class="text-right">{{ row.year_accu_gross_profit_r }}%</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- 4. getSaleCounterAnalysis -->
    <section v-if="activeTab === 'counter'" class="bi-section">
      <h2 class="bi-section-title">專櫃業績分析 (getSaleCounterAnalysis)</h2>
      <table class="bi-table">
        <thead>
          <tr>
            <th>樓層</th>
            <th>櫃號</th>
            <th>櫃名</th>
            <th class="text-right">當期預算</th>
            <th class="text-right">當期業績</th>
            <th class="text-right">達成%</th>
            <th class="text-right">當期毛利</th>
            <th class="text-right">毛利率%</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, idx) in counterData.rows || []"
            :key="idx"
            :class="{ 'bi-row-subtotal': isSubtotalRow(row) }"
          >
            <td>{{ row.lnt09 }}</td>
            <td>{{ row.lnt06 }}</td>
            <td>{{ row.tqa02 || row.oba02 }}</td>
            <td class="text-right">{{ formatNum(row.period_budget) }}</td>
            <td class="text-right">{{ formatNum(row.period_tc_psa09a) }}</td>
            <td class="text-right">{{ row.period_reach }}%</td>
            <td class="text-right">{{ formatNum(row.period_gross_profit) }}</td>
            <td class="text-right">{{ row.period_gross_profit_r }}%</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- 5. getAnnual -->
    <section v-if="activeTab === 'annual'" class="bi-section">
      <h2 class="bi-section-title">年度/同期趨勢分析 (getAnnual)</h2>
      <p class="bi-series-meta">
        序列筆數：list1={{ annualData.list1?.length || 0 }}、list2={{ annualData.list2?.length || 0 }}、list6={{ annualData.list6?.length || 0 }}
      </p>
      <table class="bi-table">
        <thead>
          <tr>
            <th>期間</th>
            <th class="text-right">營收(千)</th>
            <th class="text-right">毛利(千)</th>
            <th class="text-right">毛利率%</th>
            <th class="text-right">去年營收(千)</th>
            <th class="text-right">差異營收(千)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in annualData.rows || []" :key="idx">
            <td>{{ row.annual }}</td>
            <td class="text-right">{{ formatNum(row.revenue) }}</td>
            <td class="text-right">{{ formatNum(row.grossfit) }}</td>
            <td class="text-right">{{ row.grossfit_rate }}%</td>
            <td class="text-right">{{ formatNum(row.ly_revenue) }}</td>
            <td class="text-right">{{ formatNum(row.diff_revenue) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- 6. getUserFunction -->
    <section v-if="activeTab === 'func'" class="bi-section">
      <h2 class="bi-section-title">使用者功能權限樹 (getUserFunction)</h2>
      <pre class="bi-json-box">{{ JSON.stringify(userFunctionData.UserFunction || [], null, 2) }}</pre>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import {
  biApi,
  getAnnual,
  getGrossProfit,
  getSaleAnalysis,
  getSaleCounterAnalysis,
  getSaleRecordAnalysis,
  getUserFunction
} from "../api/biApi";

const mockEnabled = ref(biApi.isMockEnabled());
const loading = ref(false);
const errorMsg = ref("");
const activeTab = ref("sale");

const tabs = [
  { key: "sale", label: "業績分析" },
  { key: "record", label: "客數/筆數" },
  { key: "profit", label: "毛利分析" },
  { key: "counter", label: "專櫃分析" },
  { key: "annual", label: "年度趨勢" },
  { key: "func", label: "功能權限" }
];

const filters = reactive({
  sale_s_date: "2026-12-30",
  sale_e_date: "2026-12-30",
  search_floor: "All",
  YearMonth: "1",
  isContrast: "false"
});

const userFunctionData = ref({});
const saleData = ref({});
const recordData = ref({});
const grossProfitData = ref({});
const counterData = ref({});
const annualData = ref({});

function formatNum(val) {
  if (val === undefined || val === null || Number.isNaN(Number(val))) return "-";
  return Number(val).toLocaleString("zh-TW");
}

function isSubtotalRow(row) {
  return row?.oba02 === "小計" || row?.tqa02 === "小計";
}

async function onToggleMock(checked) {
  biApi.setMockEnabled(checked);
  mockEnabled.value = checked;
  await loadAllApis();
}

async function loadAllApis() {
  loading.value = true;
  errorMsg.value = "";
  const queryParams = { ...filters };

  try {
    const [funcRes, saleRes, recordRes, profitRes, counterRes, annualRes] = await Promise.all([
      getUserFunction(),
      getSaleAnalysis(queryParams),
      getSaleRecordAnalysis(queryParams),
      getGrossProfit(queryParams),
      getSaleCounterAnalysis(queryParams),
      getAnnual(queryParams)
    ]);

    userFunctionData.value = funcRes || {};
    saleData.value = saleRes || {};
    recordData.value = recordRes || {};
    grossProfitData.value = profitRes || {};
    counterData.value = counterRes || {};
    annualData.value = annualRes || {};
  } catch (err) {
    errorMsg.value = err?.message || "查詢 BI 資料時發生錯誤";
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadAllApis();
});
</script>

<style scoped>
.bi-dashboard {
  padding: 16px;
  background-color: #f8fafc;
  min-height: 100vh;
  color: #1e293b;
  font-family: "Noto Sans TC", "Microsoft JhengHei", system-ui, -apple-system, sans-serif;
}

.bi-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background-color: #ffffff;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.bi-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
}

.bi-subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: #64748b;
}

.bi-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.bi-mock-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background-color: #f8fafc;
  font-size: 14px;
  font-weight: 500;
}

.bi-mock-toggle input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: #4f46e5;
}

.bi-btn-primary {
  padding: 7px 16px;
  border-radius: 8px;
  border: none;
  background-color: #4f46e5;
  color: #ffffff;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.bi-btn-primary:hover:not(:disabled) {
  background-color: #4338ca;
}

.bi-btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.bi-filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
  margin-top: 16px;
  background-color: #ffffff;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

.bi-field label {
  display: block;
  font-size: 12px;
  color: #64748b;
  margin-bottom: 4px;
}

.bi-field input,
.bi-field select {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 14px;
  background-color: #ffffff;
  box-sizing: border-box;
}

.bi-meta {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 2px;
  font-size: 12px;
  color: #64748b;
}

.bi-alert-error {
  margin-top: 12px;
  padding: 12px;
  border-radius: 8px;
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  font-size: 14px;
}

.bi-kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.bi-kpi-card {
  background-color: #ffffff;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

.bi-kpi-label {
  font-size: 12px;
  color: #64748b;
}

.bi-kpi-value {
  font-size: 24px;
  font-weight: 700;
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}

.bi-kpi-sub {
  font-size: 12px;
  color: #475569;
  margin-top: 4px;
}

.bi-kpi-sub.is-success {
  color: #059669;
}

.bi-kpi-sub.is-accent {
  color: #4f46e5;
}

.bi-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.bi-tab-btn {
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  border: 1px solid #e2e8f0;
  background-color: #ffffff;
  color: #334155;
  cursor: pointer;
}

.bi-tab-btn:hover {
  background-color: #f1f5f9;
}

.bi-tab-btn.is-active {
  background-color: #0f172a;
  color: #ffffff;
  border-color: #0f172a;
}

.bi-section {
  margin-top: 12px;
  background-color: #ffffff;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  overflow-x: auto;
}

.bi-section-title {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 600;
}

.bi-series-meta {
  margin: 0 0 12px;
  font-size: 12px;
  color: #64748b;
}

.bi-table {
  width: 100%;
  font-size: 14px;
  text-align: left;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
}

.bi-table thead tr {
  border-bottom: 1px solid #cbd5e1;
  background-color: #f8fafc;
}

.bi-table th,
.bi-table td {
  padding: 8px;
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
}

.bi-table tbody tr:hover {
  background-color: #f8fafc;
}

.bi-table .text-right {
  text-align: right;
}

.bi-row-subtotal {
  background-color: #fffbeb;
  font-weight: 600;
}

.bi-json-box {
  margin: 0;
  font-size: 12px;
  background-color: #0f172a;
  color: #f1f5f9;
  padding: 12px;
  border-radius: 8px;
  overflow-x: auto;
}
</style>