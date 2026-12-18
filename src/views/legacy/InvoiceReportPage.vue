<template>
  <div class="rep-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>發票補登與停車紀錄報表</h2>
          <p class="sub">查詢發票補登明細、依會員/使用者編號追蹤補登紀錄，以及當日車號停車發票明細</p>
        </div>
      </header>

      <!-- 報表分頁切換 -->
      <nav class="tabs">
        <button
          :class="['tab-btn', { active: activeTab === 'appendQry' }]"
          @click="switchTab('appendQry')"
        >
          發票補登明細查詢
        </button>
        <button
          :class="['tab-btn', { active: activeTab === 'byUid' }]"
          @click="switchTab('byUid')"
        >
          依會員/編號查補登 (UID)
        </button>
        <button
          :class="['tab-btn', { active: activeTab === 'parkingLog' }]"
          @click="switchTab('parkingLog')"
        >
          當日車號停車紀錄
        </button>
      </nav>

      <div v-if="errorMsg" class="err-banner">{{ errorMsg }}</div>

      <!-- 1. 發票補登明細查詢 -->
      <section v-if="activeTab === 'appendQry'" class="card">
        <form class="filter-bar" @submit.prevent="searchAppendQry(1)">
          <div class="field">
            <label>起始日期 (from_date)</label>
            <input v-model="appendForm.from_date" type="date" />
          </div>
          <div class="field">
            <label>結束日期 (end_date)</label>
            <input v-model="appendForm.end_date" type="date" />
          </div>
          <div class="field">
            <label>點數類型 (point_type)</label>
            <select v-model="appendForm.point_type">
              <option value="">全部類型</option>
              <option value="1">一般點數 (1)</option>
              <option value="2">影城/活動點數 (2)</option>
            </select>
          </div>
          <div class="field">
            <label>排序欄位</label>
            <select v-model="appendForm.sidx">
              <option value="access_date">作業時間 (access_date)</option>
              <option value="invoice_date">發票日期 (invoice_date)</option>
              <option value="invoice_no">發票號碼 (invoice_no)</option>
              <option value="card_no">卡號 (card_no)</option>
              <option value="access_id">經辦人員 (access_id)</option>
            </select>
          </div>
          <div class="field">
            <label>排序方向</label>
            <select v-model="appendForm.sord">
              <option value="desc">降冪 (DESC)</option>
              <option value="asc">升冪 (ASC)</option>
            </select>
          </div>
          <div class="field">
            <label>每頁筆數</label>
            <select v-model.number="appendPaging.rows">
              <option :value="10">10 筆</option>
              <option :value="20">20 筆</option>
              <option :value="50">50 筆</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢報表' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>發票日期</th>
                <th>發票號碼</th>
                <th>專櫃名稱</th>
                <th class="num">促銷金額</th>
                <th>卡號</th>
                <th>會員姓名</th>
                <th class="num">點數基準</th>
                <th class="num">補登點數</th>
                <th>經辦人員</th>
                <th>作業時間</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="appendRows.length === 0">
                <td colspan="10" class="empty-td">查無發票補登紀錄</td>
              </tr>
              <tr v-for="(row, idx) in appendRows" :key="`${row.invoice_no}-${idx}`">
                <td>{{ row.invoice_date || '-' }}</td>
                <td><strong>{{ row.invoice_no }}</strong></td>
                <td>{{ row.counter_name || '-' }}</td>
                <td class="num">{{ formatNumber(row.promote_amt) }}</td>
                <td>{{ row.card_no || '-' }}</td>
                <td>{{ row.user_name || '-' }}</td>
                <td class="num">{{ formatNumber(row.point_base) }}</td>
                <td class="num highlight">{{ formatNumber(row.point) }}</td>
                <td>{{ row.access_id || '-' }}</td>
                <td>{{ row.access_date || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pager">
          <span>
            第 <strong>{{ appendPaging.page }}</strong> / <strong>{{ Math.max(appendPaging.total, 1) }}</strong> 頁，共 <strong>{{ appendPaging.records }}</strong> 筆
          </span>
          <div class="pager-btns">
            <button
              class="btn btn-ghost btn-sm"
              :disabled="loading || appendPaging.page <= 1"
              @click="searchAppendQry(appendPaging.page - 1)"
            >
              上一頁
            </button>
            <button
              class="btn btn-ghost btn-sm"
              :disabled="loading || appendPaging.page >= appendPaging.total"
              @click="searchAppendQry(appendPaging.page + 1)"
            >
              下一頁
            </button>
          </div>
        </div>
      </section>

      <!-- 2. 依會員/使用者編號 (user_id) 查詢發票補登 -->
      <section v-else-if="activeTab === 'byUid'" class="card">
        <form class="filter-bar" @submit.prevent="searchByUid(1)">
          <div class="field grow">
            <label>會員/使用者編號 (user_id) *</label>
            <input
              v-model.trim="uidForm.user_id"
              type="text"
              required
              placeholder="請輸入 user_id（例如 LPJ01 識別碼）"
            />
          </div>
          <div class="field">
            <label>每頁筆數</label>
            <select v-model.number="uidPaging.rows">
              <option :value="10">10 筆</option>
              <option :value="20">20 筆</option>
              <option :value="50">50 筆</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '依編號查詢' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>發票日期</th>
                <th>發票號碼</th>
                <th>專櫃名稱</th>
                <th class="num">促銷金額</th>
                <th class="num">點數基準</th>
                <th class="num">補登點數</th>
                <th>經辦人員</th>
                <th>作業時間</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="uidRows.length === 0">
                <td colspan="8" class="empty-td">尚無查詢結果或查無補登紀錄</td>
              </tr>
              <tr v-for="(row, idx) in uidRows" :key="`${row.invoice_no}-${idx}`">
                <td>{{ row.invoice_date || '-' }}</td>
                <td><strong>{{ row.invoice_no }}</strong></td>
                <td>{{ row.counter_name || '-' }}</td>
                <td class="num">{{ formatNumber(row.promote_amt) }}</td>
                <td class="num">{{ formatNumber(row.point_base) }}</td>
                <td class="num highlight">{{ formatNumber(row.point) }}</td>
                <td>{{ row.access_id || '-' }}</td>
                <td>{{ row.access_date || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pager">
          <span>
            第 <strong>{{ uidPaging.page }}</strong> / <strong>{{ Math.max(uidPaging.total, 1) }}</strong> 頁，共 <strong>{{ uidPaging.records }}</strong> 筆
          </span>
          <div class="pager-btns">
            <button
              class="btn btn-ghost btn-sm"
              :disabled="loading || uidPaging.page <= 1"
              @click="searchByUid(uidPaging.page - 1)"
            >
              上一頁
            </button>
            <button
              class="btn btn-ghost btn-sm"
              :disabled="loading || uidPaging.page >= uidPaging.total"
              @click="searchByUid(uidPaging.page + 1)"
            >
              下一頁
            </button>
          </div>
        </div>
      </section>

      <!-- 3. 當日車號停車發票紀錄 -->
      <section v-else class="card">
        <form class="filter-bar" @submit.prevent="searchParkingLog">
          <div class="field grow">
            <label>車牌號碼 (car_no) *</label>
            <input
              v-model.trim="parkingForm.car_no"
              type="text"
              required
              placeholder="請輸入車牌號碼，例如：ABC-1234"
            />
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢今日停車紀錄' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>停車單號 (p_no)</th>
                <th>發票號碼 (invoice_no)</th>
                <th>發票時間 (invoice_time)</th>
                <th>專櫃代號 (counter_id)</th>
                <th class="num">促銷金額 (promote_amt)</th>
                <th>紀錄時間 (access_date)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="parkingRows.length === 0">
                <td colspan="6" class="empty-td">查無今日停車發票紀錄</td>
              </tr>
              <tr v-for="(row, idx) in parkingRows" :key="row.p_no || idx">
                <td><strong>{{ row.p_no || '-' }}</strong></td>
                <td>{{ row.invoice_no || '-' }}</td>
                <td>{{ row.invoice_time || '-' }}</td>
                <td>{{ row.counter_id || '-' }}</td>
                <td class="num">{{ formatNumber(row.promote_amt) }}</td>
                <td>{{ row.access_date || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { invoiceReportApi } from '@/api/invoiceReportApi';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('appendQry');
const loading = ref(false);
const errorMsg = ref('');

// 1. 發票補登明細查詢狀態
const appendForm = reactive({
  from_date: todayStr,
  end_date: todayStr,
  point_type: '',
  sidx: 'access_date',
  sord: 'desc',
});
const appendPaging = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});
const appendRows = ref([]);

// 2. 依 UID 查詢狀態
const uidForm = reactive({
  user_id: '',
});
const uidPaging = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});
const uidRows = ref([]);

// 3. 當日停車紀錄狀態
const parkingForm = reactive({
  car_no: '',
});
const parkingRows = ref([]);

onMounted(() => {
  searchAppendQry(1);
});

function switchTab(tab) {
  activeTab.value = tab;
  errorMsg.value = '';
}

function formatNumber(val) {
  if (val === undefined || val === null || val === '') return '-';
  const num = Number(val);
  return Number.isNaN(num) ? String(val) : num.toLocaleString();
}

async function searchAppendQry(targetPage = 1) {
  loading.value = true;
  errorMsg.value = '';
  try {
    const pagingParams = {
      page: targetPage,
      rows: appendPaging.rows,
      sidx: appendForm.sidx,
      sord: appendForm.sord,
    };
    const res = await invoiceReportApi.getInvoiceAppendQry({ ...appendForm }, pagingParams);
    appendRows.value = res.rows || [];
    appendPaging.page = res.page || targetPage;
    appendPaging.total = res.total || 1;
    appendPaging.records = res.records ?? appendRows.value.length;
  } catch (err) {
    errorMsg.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function searchByUid(targetPage = 1) {
  if (!uidForm.user_id) return;
  loading.value = true;
  errorMsg.value = '';
  try {
    const pagingParams = {
      page: targetPage,
      rows: uidPaging.rows,
      sidx: 'access_date',
      sord: 'desc',
    };
    const res = await invoiceReportApi.getInvAppQryByUID({ user_id: uidForm.user_id }, pagingParams);
    uidRows.value = res.rows || [];
    uidPaging.page = res.page || targetPage;
    uidPaging.total = res.total || 1;
    uidPaging.records = res.records ?? uidRows.value.length;
  } catch (err) {
    errorMsg.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function searchParkingLog() {
  if (!parkingForm.car_no) return;
  loading.value = true;
  errorMsg.value = '';
  try {
    const body = { car_no: parkingForm.car_no.toUpperCase() };
    const pagingParams = {
      page: 1,
      rows: 50,
      sidx: 'access_date',
      sord: 'desc',
    };
    const res = await invoiceReportApi.getParkingLog(body, pagingParams);
    parkingRows.value = res.rows || [];
  } catch (err) {
    errorMsg.value = err.message;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.rep-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1240px;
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
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tab-btn {
  background: #fff;
  border: 1px solid #d1d5db;
  padding: 9px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: #374151;
}
.tab-btn.active {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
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
.field.grow {
  flex: 1;
  min-width: 240px;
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
  padding: 9px 11px;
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