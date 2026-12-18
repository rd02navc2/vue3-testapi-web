<template>
  <div class="lr-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>交易筆數與客單價報表 (LineReport)</h2>
          <p class="sub">依日期區間查詢交易筆數 (counter)、POS 金額 (pos_amount) 與客單價 (cust_price)</p>
        </div>
      </header>

      <div v-if="errorMsg" class="err-banner">{{ errorMsg }}</div>

      <section class="card">
        <form class="filter-bar" @submit.prevent="fetchReport(1)">
          <div class="field">
            <label>起始日期 (sFromDate)</label>
            <input v-model="filterForm.sFromDate" type="date" />
          </div>
          <div class="field">
            <label>結束日期 (sEndDate)</label>
            <input v-model="filterForm.sEndDate" type="date" />
          </div>
          <div class="field">
            <label>排序欄位 (sidx)</label>
            <select v-model="paging.sidx">
              <option value="access_date">日期 (access_date)</option>
              <option value="counter">交易筆數 (counter)</option>
              <option value="pos_amount">POS 金額 (pos_amount)</option>
              <option value="cust_price">客單價 (cust_price)</option>
            </select>
          </div>
          <div class="field">
            <label>排序方向 (sord)</label>
            <select v-model="paging.sord">
              <option value="desc">降冪 (desc)</option>
              <option value="asc">升冪 (asc)</option>
            </select>
          </div>
          <div class="field">
            <label>每頁筆數 (rows)</label>
            <select v-model.number="paging.rows">
              <option :value="10">10 筆</option>
              <option :value="20">20 筆</option>
              <option :value="50">50 筆</option>
              <option :value="100">100 筆</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢報表' }}
          </button>
        </form>

        <!-- 本頁摘要卡片 -->
        <div class="summary-grid">
          <div class="sum-box">
            <span class="s-label">本頁合計交易筆數</span>
            <strong class="s-val">{{ formatNumber(summary.totalCounter) }}</strong>
          </div>
          <div class="sum-box">
            <span class="s-label">本頁合計 POS 金額</span>
            <strong class="s-val">{{ formatCurrency(summary.totalPosAmount) }}</strong>
          </div>
          <div class="sum-box accent">
            <span class="s-label">本頁加權平均客單價</span>
            <strong class="s-val">{{ formatCurrency(summary.avgCustPrice) }}</strong>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>日期 (access_date)</th>
                <th class="num">交易筆數 (counter)</th>
                <th class="num">POS 金額 (pos_amount)</th>
                <th class="num">客單價 (cust_price)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="rows.length === 0">
                <td colspan="4" class="empty-td">查無交易統計紀錄</td>
              </tr>
              <tr v-for="(row, idx) in rows" :key="`${row.access_date}-${idx}`">
                <td><strong>{{ row.access_date || '-' }}</strong></td>
                <td class="num">{{ formatNumber(row.counter) }}</td>
                <td class="num">{{ formatCurrency(row.pos_amount) }}</td>
                <td class="num highlight">{{ formatCurrency(resolveCustPrice(row)) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pager">
          <span>
            第 <strong>{{ paging.page }}</strong> / <strong>{{ Math.max(paging.total, 1) }}</strong> 頁，共 <strong>{{ paging.records }}</strong> 筆
          </span>
          <div class="pager-btns">
            <button
              class="btn btn-ghost btn-sm"
              :disabled="loading || paging.page <= 1"
              @click="fetchReport(paging.page - 1)"
            >
              上一頁
            </button>
            <button
              class="btn btn-ghost btn-sm"
              :disabled="loading || paging.page >= paging.total"
              @click="fetchReport(paging.page + 1)"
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
import { ref, reactive, computed, onMounted } from 'vue';
import { lineReportApi } from '@/api/lineReportApi';

const todayStr = new Date().toISOString().slice(0, 10);

const loading = ref(false);
const errorMsg = ref('');

const filterForm = reactive({
  sFromDate: todayStr,
  sEndDate: todayStr,
});

const paging = reactive({
  page: 1,
  rows: 20,
  sidx: 'access_date',
  sord: 'desc',
  total: 1,
  records: 0,
});

const rows = ref([]);

const summary = computed(() => {
  let totalCounter = 0;
  let totalPosAmount = 0;
  for (const r of rows.value) {
    totalCounter += Number(r.counter) || 0;
    totalPosAmount += Number(r.pos_amount) || 0;
  }
  const avgCustPrice = totalCounter > 0 ? totalPosAmount / totalCounter : 0;
  return { totalCounter, totalPosAmount, avgCustPrice };
});

onMounted(() => {
  fetchReport(1);
});

function resolveCustPrice(row) {
  if (row.cust_price !== undefined && row.cust_price !== null && !Number.isNaN(Number(row.cust_price))) {
    return Number(row.cust_price);
  }
  const cnt = Number(row.counter) || 0;
  const amt = Number(row.pos_amount) || 0;
  return cnt > 0 ? amt / cnt : 0;
}

function formatNumber(val) {
  const num = Number(val);
  return Number.isNaN(num) ? '-' : num.toLocaleString();
}

function formatCurrency(val) {
  const num = Number(val);
  if (Number.isNaN(num)) return '-';
  return num.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

async function fetchReport(targetPage = 1) {
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await lineReportApi.getLineCounter(
      {
        sFromDate: filterForm.sFromDate,
        sEndDate: filterForm.sEndDate,
      },
      {
        page: targetPage,
        rows: paging.rows,
        sidx: paging.sidx,
        sord: paging.sord,
      }
    );
    rows.value = res.rows || [];
    paging.page = res.page || targetPage;
    paging.total = res.total || 1;
    paging.records = res.records ?? rows.value.length;
  } catch (err) {
    errorMsg.value = err.message;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.lr-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.page-header {
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.page-header h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.err-banner {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 13px;
}
.card {
  background: #fff;
  padding: 20px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
  margin-bottom: 16px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 140px;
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
}
.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}
.sum-box {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 12px 16px;
  background: #f9fafb;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sum-box.accent {
  background: #eff6ff;
  border-color: #93c5fd;
}
.s-label {
  font-size: 12px;
  color: #6b7280;
}
.s-val {
  font-size: 20px;
  color: #111827;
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
.data-table th.num,
.data-table td.num {
  text-align: right;
}
.data-table td.highlight {
  color: #2563eb;
  font-weight: 600;
}
.empty-td {
  text-align: center !important;
  padding: 28px !important;
  color: #9ca3af;
}
.pager {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 14px;
  font-size: 13px;
  color: #4b5563;
}
.pager-btns {
  display: flex;
  gap: 8px;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 16px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-sm {
  padding: 5px 12px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-ghost {
  background: #f3f4f6;
  color: #374151;
}
</style>