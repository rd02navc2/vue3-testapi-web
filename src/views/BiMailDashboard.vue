<template>
  <div class="bimail-dashboard">
    <header class="topbar">
      <div>
        <h1>BI Mail 郵件 Dashboard</h1>
        <p class="subtitle">完整串接 4 支分析 API 與 4 支 Excel 產出 API</p>
      </div>
      <label class="mock-switch">
        <input
          type="checkbox"
          :checked="useMock"
          @change="handleToggleMock($event.target.checked)"
        />
        <span>{{ useMock ? 'Mock 模式（已啟用）' : 'LIVE 模式（打後端）' }}</span>
      </label>
    </header>

    <section class="filter-panel">
      <div class="field">
        <label>分析日期 (sale_s_date)</label>
        <input v-model="filters.sale_s_date" type="date" />
      </div>
      <div class="field">
        <label>對比日期 (cont_sale_s_date)</label>
        <input v-model="filters.cont_sale_s_date" type="date" />
      </div>
      <div class="field">
        <label>樓層 (search_floor)</label>
        <select v-model="filters.search_floor">
          <option value="All">All</option>
          <option value="1F">1F</option>
          <option value="2F">2F</option>
          <option value="3F">3F</option>
          <option value="4F">4F</option>
          <option value="5F">5F</option>
          <option value="B1">B1</option>
          <option value="B2">B2</option>
        </select>
      </div>
      <div class="field checkbox-field">
        <label>
          <input v-model="filters.isContrast" type="checkbox" />
          指定對比日 (isContrast)
        </label>
      </div>
      <div class="actions">
        <button :disabled="loading" @click="loadAllAnalyses">
          {{ loading ? '載入中...' : '查詢全部分析' }}
        </button>
      </div>
    </section>

    <section class="export-bar">
      <button :disabled="loading" @click="handleExport('floor')">匯出樓層 Excel</button>
      <button :disabled="loading" @click="handleExport('sales')">匯出營業部門 Excel</button>
      <button :disabled="loading" @click="handleExport('dept')">匯出部類 Excel</button>
      <button :disabled="loading" @click="handleExport('centry')">匯出影城 Excel</button>
      <span v-if="lastReportUrl" class="report-link">最新報表：{{ lastReportUrl }}</span>
    </section>

    <p v-if="errorMsg" class="error-banner">{{ errorMsg }}</p>

    <section class="kpi-grid">
      <div class="kpi-card">
        <span>全館日業績 (千元)</span>
        <strong>{{ fmt(floorSummary.Tot_day_tc_psa09a) }}</strong>
      </div>
      <div class="kpi-card">
        <span>全館日預算達成率</span>
        <strong>{{ fmt(floorSummary.Tot_day_reach) }}%</strong>
      </div>
      <div class="kpi-card">
        <span>全館月累計 (千元)</span>
        <strong>{{ fmt(floorSummary.Tot_tc_psa09a_month_accu) }}</strong>
      </div>
      <div class="kpi-card">
        <span>全館年累計 (千元)</span>
        <strong>{{ fmt(floorSummary.Tot_tc_psa09a_year_accu) }}</strong>
      </div>
    </section>

    <nav class="tabs">
      <button :class="{ active: activeTab === 'floor' }" @click="activeTab = 'floor'">
        樓層分析 ({{ floorRows.length }})
      </button>
      <button :class="{ active: activeTab === 'sales' }" @click="activeTab = 'sales'">
        業務分析 ({{ salesRows.length }})
      </button>
      <button :class="{ active: activeTab === 'dept' }" @click="activeTab = 'dept'">
        部門分析 ({{ deptRows.length }})
      </button>
      <button :class="{ active: activeTab === 'centry' }" @click="activeTab = 'centry'">
        世紀奧櫃分析 ({{ centryRows.length }})
      </button>
    </nav>

    <section v-if="activeTab === 'floor'" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>樓層</th>
            <th class="num">日業績</th>
            <th class="num">日預算</th>
            <th class="num">達成率%</th>
            <th class="num">去年同期</th>
            <th class="num">成長率%</th>
            <th class="num">月累計</th>
            <th class="num">年累計</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in floorRows" :key="`f-${i}`">
            <td>{{ r.lnt09 }}</td>
            <td class="num">{{ fmt(r.day_tc_psa09a) }}</td>
            <td class="num">{{ fmt(r.day_budget) }}</td>
            <td class="num">{{ fmt(r.day_reach) }}</td>
            <td class="num">{{ fmt(r.day_ly_tc_psa09a) }}</td>
            <td class="num">{{ fmt(r.day_ly_growth) }}</td>
            <td class="num">{{ fmt(r.tc_psa09a_month_accu) }}</td>
            <td class="num">{{ fmt(r.tc_psa09a_year_accu) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-else-if="activeTab === 'sales'" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>營業部門</th>
            <th class="num">日業績</th>
            <th class="num">日預算</th>
            <th class="num">達成率%</th>
            <th class="num">去年同期</th>
            <th class="num">成長率%</th>
            <th class="num">月累計</th>
            <th class="num">年累計</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in salesRows" :key="`s-${i}`">
            <td>{{ r.org_name }}</td>
            <td class="num">{{ fmt(r.day_tc_psa09a) }}</td>
            <td class="num">{{ fmt(r.day_budget) }}</td>
            <td class="num">{{ fmt(r.day_reach) }}</td>
            <td class="num">{{ fmt(r.day_ly_tc_psa09a) }}</td>
            <td class="num">{{ fmt(r.day_ly_growth) }}</td>
            <td class="num">{{ fmt(r.tc_psa09a_month_accu) }}</td>
            <td class="num">{{ fmt(r.tc_psa09a_year_accu) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-else-if="activeTab === 'dept'" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>樓層</th>
            <th>部類代號</th>
            <th>部類名稱</th>
            <th class="num">日業績</th>
            <th class="num">日預算</th>
            <th class="num">達成率%</th>
            <th class="num">月累計</th>
            <th class="num">年累計</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in deptRows" :key="`d-${i}`">
            <td>{{ r.lnt09 }}</td>
            <td>{{ r.dept_no }}</td>
            <td>{{ r.dept_name }}</td>
            <td class="num">{{ fmt(r.day_tc_psa09a) }}</td>
            <td class="num">{{ fmt(r.day_budget) }}</td>
            <td class="num">{{ fmt(r.day_reach) }}</td>
            <td class="num">{{ fmt(r.tc_psa09a_month_accu) }}</td>
            <td class="num">{{ fmt(r.tc_psa09a_year_accu) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-else class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>影城類別</th>
            <th>日期</th>
            <th class="num">來客數</th>
            <th class="num">去年來客</th>
            <th class="num">當日營收</th>
            <th class="num">去年營收</th>
            <th class="num">餐飲營收</th>
            <th class="num">月營收</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in centryRows" :key="`c-${i}`">
            <td>{{ r.CinemaClass }}</td>
            <td>{{ r.NOW_DATE }}</td>
            <td class="num">{{ fmt(r.Cust) }}</td>
            <td class="num">{{ fmt(r.Cust_Ly) }}</td>
            <td class="num">{{ fmt(r.EDay) }}</td>
            <td class="num">{{ fmt(r.EDay_Ly) }}</td>
            <td class="num">{{ fmt(r.Food) }}</td>
            <td class="num">{{ fmt(r.MonthEDay) }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import {
  genBIMailReportCentry,
  genMailDeptAnalysisExcel,
  genMailFloorAnalysisExcel,
  genMailSalesAnalysisExcel,
  getBiMailUseMock,
  getMailCentryAnalysis,
  getMailDeptAnalysis,
  getMailFloorAnalysis,
  getMailSalesAnalysis,
  setBiMailUseMock,
} from '../api/biMailApi.js';

const today = new Date().toISOString().slice(0, 10);

const useMock = ref(getBiMailUseMock());
const activeTab = ref('floor');
const loading = ref(false);
const errorMsg = ref('');
const lastReportUrl = ref('');

const filters = reactive({
  sale_s_date: today,
  cont_sale_s_date: today,
  search_floor: 'All',
  isContrast: false,
});

const floorSummary = ref({});
const floorRows = ref([]);
const salesRows = ref([]);
const deptRows = ref([]);
const centryRows = ref([]);

function fmt(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '-';
  return Number(val).toLocaleString('zh-TW');
}

function handleToggleMock(enabled) {
  useMock.value = enabled;
  setBiMailUseMock(enabled);
  loadAllAnalyses();
}

async function loadAllAnalyses() {
  loading.value = true;
  errorMsg.value = '';
  const query = { ...filters };

  const [floorRes, salesRes, deptRes, centryRes] = await Promise.allSettled([
    getMailFloorAnalysis(query),
    getMailSalesAnalysis(query),
    getMailDeptAnalysis(query),
    getMailCentryAnalysis(query),
  ]);

  const errors = [];

  if (floorRes.status === 'fulfilled' && floorRes.value?.Success === 'Y') {
    floorSummary.value = floorRes.value;
    floorRows.value = floorRes.value.rows || [];
  } else {
    errors.push(`getMailFloorAnalysis: ${floorRes.reason?.message || floorRes.value?.message || '失敗'}`);
  }

  if (salesRes.status === 'fulfilled' && salesRes.value?.Success === 'Y') {
    salesRows.value = salesRes.value.rows || [];
  } else {
    errors.push(`getMailSalesAnalysis: ${salesRes.reason?.message || salesRes.value?.message || '失敗'}`);
  }

  if (deptRes.status === 'fulfilled' && deptRes.value?.Success === 'Y') {
    deptRows.value = deptRes.value.rows || [];
  } else {
    errors.push(`getMailDeptAnalysis: ${deptRes.reason?.message || deptRes.value?.message || '失敗'}`);
  }

  if (centryRes.status === 'fulfilled' && centryRes.value?.Success === 'Y') {
    centryRows.value = centryRes.value.rows || [];
  } else {
    errors.push(`getMailCentryAnalysis: ${centryRes.reason?.message || centryRes.value?.message || '失敗'}`);
  }

  if (errors.length > 0) {
    errorMsg.value = errors.join(' | ');
  }
  loading.value = false;
}

async function handleExport(type) {
  loading.value = true;
  errorMsg.value = '';
  const query = { ...filters };

  try {
    let res;
    if (type === 'floor') res = await genMailFloorAnalysisExcel(query);
    else if (type === 'sales') res = await genMailSalesAnalysisExcel(query);
    else if (type === 'dept') res = await genMailDeptAnalysisExcel(query);
    else res = await genBIMailReportCentry(query);

    if (res?.Success !== 'Y') {
      throw new Error(res?.ErrorMessage || 'Excel 產生失敗');
    }
    lastReportUrl.value = res.Url || '';
  } catch (err) {
    errorMsg.value = `匯出失敗：${err.message}`;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadAllAnalyses();
});
</script>

<style scoped>
.bimail-dashboard {
  padding: 20px;
  font-family: system-ui, -apple-system, sans-serif;
}
.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}
.subtitle {
  color: #64748b;
  margin: 4px 0 0;
  font-size: 13px;
}
.mock-switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  cursor: pointer;
}
.filter-panel,
.export-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-end;
  padding: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  margin-bottom: 12px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
}
.checkbox-field {
  justify-content: center;
  padding-bottom: 6px;
}
.actions {
  margin-left: auto;
}
.report-link {
  font-size: 12px;
  color: #0f766e;
  align-self: center;
}
.error-banner {
  color: #991b1b;
  background: #fef2f2;
  border: 1px solid #fecaca;
  padding: 10px 12px;
  border-radius: 6px;
  margin-bottom: 12px;
}
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}
.kpi-card {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}
.tabs button.active {
  font-weight: 600;
  border-bottom: 2px solid #2563eb;
}
.table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
th, td {
  padding: 8px 10px;
  border-bottom: 1px solid #f1f5f9;
  text-align: left;
}
th.num, td.num {
  text-align: right;
}
</style>