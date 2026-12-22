<template>
  <div class="ts-dashboard">
    <header class="header">
      <div>
        <h2>台新電商處理與補點報表 Dashboard</h2>
        <p class="subtitle">對應 TSProcess (3 支) 與 TSReport (4 支) 全 7 支 API</p>
      </div>
      <label class="mock-toggle">
        <input type="checkbox" :checked="useMock" @change="handleToggleMock" />
        <span>{{ useMock ? 'Mock 模式：開啟' : 'Mock 模式：關閉 (真實 API)' }}</span>
      </label>
    </header>

    <div v-if="notice.message" :class="['notice', `notice-${notice.type}`]">
      <span>{{ notice.message }}</span>
      <button type="button" @click="notice.message = ''">×</button>
    </div>

    <!-- 1. 補點處理 (appendPoint) & 電商退款處理 (refundEC) -->
    <div class="grid-2">
      <section class="card">
        <h3>補點處理 (appendPoint)</h3>
        <div class="form-row">
          <label>
            發票號碼 (invoice_no)
            <input v-model.trim="appendForm.invoice_no" type="text" placeholder="如 AB12345678" />
          </label>
          <label>
            信用卡後四碼 (credit_card_no)
            <input v-model.trim="appendForm.credit_card_no" type="text" maxlength="4" placeholder="1234" />
          </label>
          <label>
            金額 (amt)
            <input v-model.number="appendForm.amt" type="number" min="0" />
          </label>
          <button class="btn btn-primary" @click="handleAppendPoint">執行補點</button>
        </div>
        <div v-if="appendResult" class="result-box">
          會員：<strong>{{ appendResult.name }}</strong>｜櫃位：{{ appendResult.counter_name }}｜本次點數：<strong>{{ appendResult.point }}</strong>｜總點數：{{ appendResult.total_point }}
        </div>
      </section>

      <section class="card">
        <h3>電商退款處理 (refundEC)</h3>
        <div class="form-row">
          <label>
            訂單號碼 (order_no)
            <input v-model.trim="refundForm.order_no" type="text" placeholder="ORD20261222001" />
          </label>
          <label>
            退款金額 (amt)
            <input v-model.number="refundForm.amt" type="number" min="1" />
          </label>
          <button class="btn btn-danger" @click="handleRefundEC">執行退款</button>
        </div>
      </section>
    </div>

    <!-- 2. 依訂單號碼查詢電商紀錄 (getECLogByOrderNO) & 匯出 Excel (genTSECLogExcel) -->
    <section class="card">
      <div class="card-header">
        <h3>電商紀錄查詢與匯出 (getECLogByOrderNO / genTSECLogExcel)</h3>
        <div class="actions">
          <input v-model="ecFilter.sFromDate" type="date" />
          <input v-model="ecFilter.sEndDate" type="date" />
          <input v-model.trim="ecFilter.sOrderNO" type="text" placeholder="訂單號碼 (sOrderNO)" />
          <button class="btn btn-primary" @click="fetchEcLogs">查詢電商紀錄</button>
          <button class="btn btn-secondary" @click="handleGenTSECLogExcel">產生台新電商 Excel</button>
        </div>
      </div>
      <div v-if="ecExcelUrl" class="meta">
        最新產出檔案：<span class="mono">{{ ecExcelUrl }}</span>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>訂單號碼</th>
              <th>電商單號</th>
              <th>交易類型</th>
              <th>卡號</th>
              <th class="num">金額</th>
              <th class="num">退款金額</th>
              <th>授權時間</th>
              <th>退款時間</th>
              <th>回傳訊息</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="ecRows.length === 0">
              <td colspan="9" class="empty">查無電商紀錄</td>
            </tr>
            <tr v-for="row in ecRows" :key="row.order_no">
              <td class="mono">{{ row.order_no }}</td>
              <td class="mono">{{ row.ec_order_no }}</td>
              <td>{{ row.type_desc }}</td>
              <td>{{ row.card_no }}</td>
              <td class="num">{{ row.amt }}</td>
              <td class="num">{{ row.amt_refund || '-' }}</td>
              <td>{{ row.auth_date || '-' }}</td>
              <td>{{ row.refund_date || '-' }}</td>
              <td>{{ row.ret_msg || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 3. 台新櫃位統計 (getTSCounter) & 台新補點紀錄 (getTSAppend) -->
    <div class="grid-2">
      <section class="card">
        <div class="card-header">
          <h3>台新櫃位統計 (getTSCounter)</h3>
          <button class="btn btn-sm btn-primary" @click="fetchTsCounter">重新查詢</button>
        </div>
        <div class="table-wrap">
          <table class="report-table">
            <thead>
              <tr>
                <th>櫃號</th>
                <th>櫃位名稱</th>
                <th class="num">銷售金額</th>
                <th class="num">筆數</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in tsCounterRows" :key="row.counter_id">
                <td class="mono">{{ row.counter_id }}</td>
                <td>{{ row.counter_name }}</td>
                <td class="num">{{ row.sale_amt }}</td>
                <td class="num">{{ row.tx_count }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h3>台新補點紀錄 (getTSAppend)</h3>
          <button class="btn btn-sm btn-secondary" @click="fetchTsAppend">重新查詢</button>
        </div>
        <div class="table-wrap">
          <table class="report-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>櫃號</th>
                <th>櫃位名稱</th>
                <th class="num">補點筆數</th>
                <th class="num">補點點數</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, idx) in tsAppendRows" :key="`${row.access_date}-${row.counter_id}-${idx}`">
                <td>{{ row.access_date }}</td>
                <td class="mono">{{ row.counter_id }}</td>
                <td>{{ row.counter_name }}</td>
                <td class="num">{{ row.append_count }}</td>
                <td class="num">{{ row.append_point }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <!-- 4. 台新補點明細查詢 (getTSAppendQry) -->
    <section class="card">
      <div class="card-header">
        <h3>台新補點明細查詢 (getTSAppendQry)</h3>
        <div class="actions">
          <input v-model="appendQryFilter.fromDate" type="date" />
          <input v-model="appendQryFilter.endDate" type="date" />
          <input v-model.trim="appendQryFilter.card_id" type="text" placeholder="卡號 / 會員編號" />
          <button class="btn btn-primary" @click="fetchTsAppendQry">查詢明細</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>發票號碼</th>
              <th>會員編號</th>
              <th>姓名</th>
              <th>交易日期</th>
              <th class="num">點數</th>
              <th>處理時間</th>
              <th>處理人員</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="tsAppendQryRows.length === 0">
              <td colspan="7" class="empty">查無補點明細</td>
            </tr>
            <tr v-for="(row, idx) in tsAppendQryRows" :key="`${row.invoice_no}-${idx}`">
              <td class="mono">{{ row.invoice_no }}</td>
              <td class="mono">{{ row.user_id }}</td>
              <td>{{ row.user_name }}</td>
              <td>{{ row.tc_psa04 }}</td>
              <td class="num strong">{{ row.point }}</td>
              <td>{{ row.access_date }}</td>
              <td>{{ row.access_id }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  appendPoint,
  getECLogByOrderNO,
  refundEC,
  genTSECLogExcel,
  getTSCounter,
  getTSAppend,
  getTSAppendQry
} from '../api/tsProcessReportApi.js';

const useMock = ref(getUseMock());
const notice = reactive({ type: 'info', message: '' });

const appendForm = reactive({
  invoice_no: 'AB12345678',
  credit_card_no: '1234',
  amt: 2800
});
const appendResult = ref(null);

const refundForm = reactive({
  order_no: 'ORD20261222001',
  amt: 2800
});

const ecFilter = reactive({
  sFromDate: '2026-12-01',
  sEndDate: '2026-12-22',
  sOrderNO: ''
});
const ecRows = ref([]);
const ecExcelUrl = ref('');

const reportFilter = reactive({
  sale_s_date: '2026-12-01',
  sale_e_date: '2026-12-22'
});
const tsCounterRows = ref([]);
const tsAppendRows = ref([]);

const appendQryFilter = reactive({
  fromDate: '2026-12-01',
  endDate: '2026-12-22',
  card_id: ''
});
const tsAppendQryRows = ref([]);

function showNotice(message, type = 'info') {
  notice.message = message;
  notice.type = type;
}

function handleToggleMock(e) {
  useMock.value = e.target.checked;
  setUseMock(useMock.value);
  showNotice(
    useMock.value ? '已切換為 Mock 模式' : '已切換為真實後端 API 模式',
    'info'
  );
  fetchAll();
}

async function handleAppendPoint() {
  const res = await appendPoint({
    ...appendForm,
    sale_s_date: reportFilter.sale_s_date
  });
  if (res?.Success === 'Y') {
    appendResult.value = res;
    showNotice(res.ResponseMessage || '補點處理成功', 'info');
  } else {
    showNotice(res?.ResponseMessage || res?.ErrorMessage || '補點處理失敗', 'error');
  }
}

async function handleRefundEC() {
  const res = await refundEC({ ...refundForm });
  if (res?.Success === 'Y') {
    showNotice(`電商退款成功 (code: ${res.code || '0000'})`, 'info');
    await fetchEcLogs();
  } else {
    showNotice(res?.ErrorMessage || '電商退款失敗', 'error');
  }
}

async function fetchEcLogs() {
  const res = await getECLogByOrderNO(
    { ...ecFilter },
    { page: 1, rows: 10, sidx: 'auth_date', sord: 'DESC' }
  );
  if (res?.Success === 'Y') {
    ecRows.value = Array.isArray(res.rows) ? res.rows : [];
  } else {
    showNotice(res?.ErrorMessage || '查詢電商紀錄失敗', 'error');
  }
}

async function handleGenTSECLogExcel() {
  const res = await genTSECLogExcel({
    sale_s_date: ecFilter.sFromDate,
    sale_e_date: ecFilter.sEndDate
  });
  if (res?.Success === 'Y') {
    ecExcelUrl.value = res.Url || res.relativePath || '';
    showNotice('已產生台新電商記錄 Excel 報表', 'info');
  } else {
    showNotice(res?.ErrorMessage || '產生 Excel 失敗', 'error');
  }
}

async function fetchTsCounter() {
  const res = await getTSCounter({ ...reportFilter });
  if (res?.Success === 'Y') {
    tsCounterRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function fetchTsAppend() {
  const res = await getTSAppend({ ...reportFilter });
  if (res?.Success === 'Y') {
    tsAppendRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function fetchTsAppendQry() {
  const res = await getTSAppendQry({ ...appendQryFilter });
  if (res?.Success === 'Y') {
    tsAppendQryRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function fetchAll() {
  await Promise.all([
    fetchEcLogs(),
    fetchTsCounter(),
    fetchTsAppend(),
    fetchTsAppendQry()
  ]);
}

onMounted(() => {
  fetchAll();
});
</script>

<style scoped>
.ts-dashboard {
  padding: 20px;
  background: #f8fafc;
  color: #1f2937;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.header h2 { margin: 0; font-size: 22px; }
.subtitle { margin: 4px 0 0; font-size: 13px; color: #6b7280; }

.mock-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  border: 1px solid #cbd5e1;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}

.notice {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 14px;
}

.notice-info { background: #e0f2fe; color: #075985; }
.notice-error { background: #fee2e2; color: #991b1b; }
.notice button { border: none; background: transparent; font-size: 18px; cursor: pointer; }

.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 16px;
}

.card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.card h3 { margin: 0 0 10px; font-size: 16px; }
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.actions, .form-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; }
.meta { font-size: 13px; color: #334155; margin-bottom: 10px; }
.result-box {
  margin-top: 10px;
  padding: 8px 12px;
  background: #f1f5f9;
  border-radius: 6px;
  font-size: 13px;
}

label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; }
input {
  padding: 6px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  font-size: 13px;
  background: #fff;
}

.btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.btn-sm { padding: 4px 8px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #0f766e; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }

.table-wrap { overflow-x: auto; }
.report-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.report-table th, .report-table td {
  padding: 8px 10px;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  text-align: left;
}
.report-table th { background: #f1f5f9; font-weight: 600; }
.report-table .num { text-align: right; }
.strong { font-weight: 600; }
.empty { text-align: center !important; color: #6b7280; padding: 18px !important; }

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}
</style>