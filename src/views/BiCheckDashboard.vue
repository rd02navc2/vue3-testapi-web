<template>
  <div class="bicheck-dashboard">
    <header class="topbar">
      <div>
        <h1>BI 資料檢核 Dashboard</h1>
        <p class="subtitle">對應端點：POST /checkSales、POST /checkCounter</p>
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
        <label>銷售起始日 (sale_s_date)</label>
        <input v-model="filters.sale_s_date" type="date" />
      </div>
      <div class="field">
        <label>銷售結束日 (sale_e_date)</label>
        <input v-model="filters.sale_e_date" type="date" />
      </div>
      <div class="field">
        <label>樓層 (search_floor)</label>
        <select v-model="filters.search_floor">
          <option value="All">All</option>
          <option value="B2">B2</option>
          <option value="B1">B1</option>
          <option value="1F">1F</option>
          <option value="2F">2F</option>
          <option value="3F">3F</option>
          <option value="4F">4F</option>
          <option value="5F">5F</option>
        </select>
      </div>
      <div class="field checkbox-field">
        <label>
          <input v-model="filters.isContrast" type="checkbox" />
          同期比對 (isContrast)
        </label>
      </div>

      <div class="actions">
        <button :disabled="loading" @click="runAllChecks">
          {{ loading ? '檢核中...' : '全部檢核' }}
        </button>
        <button :disabled="loading" @click="runCheckSales">檢核銷售 (checkSales)</button>
        <button :disabled="loading" @click="runCheckCounter">檢核櫃位 (checkCounter)</button>
      </div>
    </section>

    <p v-if="errorMsg" class="error-banner">{{ errorMsg }}</p>

    <section class="kpi-grid">
      <div class="kpi-card">
        <span>銷售檢核筆數</span>
        <strong>{{ salesRows.length }}</strong>
      </div>
      <div class="kpi-card">
        <span>銷售金額合計</span>
        <strong>{{ formatNumber(salesTotalAmount) }}</strong>
      </div>
      <div class="kpi-card">
        <span>櫃位比對異常／差異筆數</span>
        <strong>{{ counterRows.length }}</strong>
      </div>
      <div class="kpi-card">
        <span>櫃位差異金額合計</span>
        <strong>{{ formatNumber(counterTotalAmount) }}</strong>
      </div>
    </section>

    <nav class="tabs">
      <button :class="{ active: activeTab === 'sales' }" @click="activeTab = 'sales'">
        銷售資料檢核 ({{ salesRows.length }})
      </button>
      <button :class="{ active: activeTab === 'counter' }" @click="activeTab = 'counter'">
        櫃位預算比對檢核 ({{ counterRows.length }})
      </button>
    </nav>

    <section v-if="activeTab === 'sales'" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>銷售日</th>
            <th>機台/單號</th>
            <th>樓層</th>
            <th>部門</th>
            <th>部門名稱</th>
            <th>櫃號</th>
            <th>櫃名</th>
            <th>發票號碼</th>
            <th class="num">銷售金額</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in salesRows" :key="`s-${idx}`">
            <td>{{ row.tc_psa04 }}</td>
            <td>{{ row.tc_psa05 }}</td>
            <td>{{ row.lnt09 }}</td>
            <td>{{ row.lnt33 }}</td>
            <td>{{ row.oba02 }}</td>
            <td>{{ row.tc_psa01 }}</td>
            <td>{{ row.tqa02 }}</td>
            <td>{{ row.invoice_no || '-' }}</td>
            <td class="num">{{ formatNumber(row.tc_psa09a) }}</td>
          </tr>
          <tr v-if="salesRows.length === 0">
            <td colspan="9" class="empty">查無銷售檢核資料</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-else class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>檢核狀態</th>
            <th>銷售日</th>
            <th>樓層</th>
            <th>部門</th>
            <th>部門名稱</th>
            <th>櫃號</th>
            <th>櫃名</th>
            <th>發票號碼</th>
            <th class="num">金額／預算(*1000)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in counterRows" :key="`c-${idx}`">
            <td>
              {{
                row.check_type === 'HAS_BUDGET_NO_SALES'
                  ? '有預算無銷售'
                  : row.check_type === 'NO_BUDGET_HAS_SALES'
                    ? '無預算有銷售'
                    : row.tc_psa04
                      ? '銷售端差異'
                      : '預算端差異'
              }}
            </td>
            <td>{{ row.tc_psa04 || '-' }}</td>
            <td>{{ row.lnt09 }}</td>
            <td>{{ row.lnt33 }}</td>
            <td>{{ row.oba02 }}</td>
            <td>{{ row.tc_psa01 }}</td>
            <td>{{ row.tqa02 }}</td>
            <td>{{ row.invoice_no || '-' }}</td>
            <td class="num">{{ formatNumber(row.tc_psa09a) }}</td>
          </tr>
          <tr v-if="counterRows.length === 0">
            <td colspan="9" class="empty">查無櫃位比對差異資料</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import {
  checkCounter,
  checkSales,
  getBiCheckUseMock,
  setBiCheckUseMock,
} from '../api/biCheckApi.js';

const today = new Date().toISOString().slice(0, 10);

const useMock = ref(getBiCheckUseMock());
const activeTab = ref('sales');
const loading = ref(false);
const errorMsg = ref('');

const filters = reactive({
  sale_s_date: today,
  sale_e_date: today,
  search_floor: 'All',
  isContrast: false,
});

const salesRows = ref([]);
const counterRows = ref([]);

const salesTotalAmount = computed(() =>
  salesRows.value.reduce((sum, r) => sum + Number(r.tc_psa09a || 0), 0)
);

const counterTotalAmount = computed(() =>
  counterRows.value.reduce((sum, r) => sum + Number(r.tc_psa09a || 0), 0)
);

function formatNumber(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '-';
  return Number(val).toLocaleString('zh-TW');
}

function handleToggleMock(enabled) {
  useMock.value = enabled;
  setBiCheckUseMock(enabled);
  runAllChecks();
}

async function runCheckSales() {
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await checkSales({
      sale_s_date: filters.sale_s_date,
      search_floor: filters.search_floor,
      isContrast: filters.isContrast,
    });
    if (res.Success !== 'Y') {
      throw new Error(res.message || 'checkSales 回傳失敗');
    }
    salesRows.value = Array.isArray(res.rows) ? res.rows : [];
    activeTab.value = 'sales';
  } catch (err) {
    errorMsg.value = `checkSales 失敗：${err.message}`;
  } finally {
    loading.value = false;
  }
}

async function runCheckCounter() {
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await checkCounter({
      sale_s_date: filters.sale_s_date,
      sale_e_date: filters.sale_e_date,
      search_floor: filters.search_floor === 'All' ? '4F' : filters.search_floor,
      isContrast: filters.isContrast,
    });
    if (res.Success !== 'Y') {
      throw new Error(res.message || 'checkCounter 回傳失敗');
    }
    counterRows.value = Array.isArray(res.rows) ? res.rows : [];
    activeTab.value = 'counter';
  } catch (err) {
    errorMsg.value = `checkCounter 失敗：${err.message}`;
  } finally {
    loading.value = false;
  }
}

async function runAllChecks() {
  loading.value = true;
  errorMsg.value = '';

  const [salesRes, counterRes] = await Promise.allSettled([
    checkSales({
      sale_s_date: filters.sale_s_date,
      search_floor: filters.search_floor,
      isContrast: filters.isContrast,
    }),
    checkCounter({
      sale_s_date: filters.sale_s_date,
      sale_e_date: filters.sale_e_date,
      search_floor: filters.search_floor === 'All' ? '4F' : filters.search_floor,
      isContrast: filters.isContrast,
    }),
  ]);

  const errors = [];

  if (salesRes.status === 'fulfilled' && salesRes.value?.Success === 'Y') {
    salesRows.value = Array.isArray(salesRes.value.rows) ? salesRes.value.rows : [];
  } else {
    errors.push(`checkSales: ${salesRes.reason?.message || salesRes.value?.message || '失敗'}`);
  }

  if (counterRes.status === 'fulfilled' && counterRes.value?.Success === 'Y') {
    counterRows.value = Array.isArray(counterRes.value.rows) ? counterRes.value.rows : [];
  } else {
    errors.push(`checkCounter: ${counterRes.reason?.message || counterRes.value?.message || '失敗'}`);
  }

  if (errors.length > 0) {
    errorMsg.value = `部分檢核失敗：${errors.join(' | ')}`;
  }

  loading.value = false;
}

onMounted(() => {
  runAllChecks();
});
</script>

<style scoped>
.bicheck-dashboard {
  padding: 20px;
  font-family: system-ui, -apple-system, sans-serif;
}
.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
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
.filter-panel {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
  padding: 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  margin-bottom: 16px;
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
  display: flex;
  gap: 8px;
  margin-left: auto;
}
.error-banner {
  color: #991b1b;
  background: #fef2f2;
  border: 1px solid #fecaca;
  padding: 10px 12px;
  border-radius: 6px;
  margin-bottom: 14px;
}
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.kpi-card {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 14px;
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
.empty {
  text-align: center;
  color: #64748b;
  padding: 20px;
}
</style>