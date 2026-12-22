<template>
  <div class="pos-dashboard">
    <header class="header">
      <div>
        <h2>POS 報表與員工查詢 Dashboard</h2>
        <p class="subtitle">對應 PosReportController (/Report/rest/PosReport) 全 2 支 API</p>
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

    <!-- 1. getPosData -->
    <section class="card">
      <div class="card-header">
        <h3>POS 交易資料查詢 (getPosData)</h3>
        <div class="actions">
          <input v-model="posFilters.fromDate" type="date" />
          <input v-model.trim="posFilters.counter_id" type="text" placeholder="櫃位關鍵字" />
          <input v-model.number="posFilters.amt" type="number" min="0" placeholder="最低金額" />
          <select v-model="posQuery.sidx" @change="fetchPosData">
            <option value="trade_time">交易時間</option>
            <option value="invoice_no">發票號碼</option>
            <option value="amt">金額</option>
            <option value="card_no">卡號</option>
          </select>
          <select v-model="posQuery.sord" @change="fetchPosData">
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
          <button class="btn btn-primary" :disabled="loadingPos" @click="fetchPosData">
            {{ loadingPos ? '查詢中...' : '查詢 POS 資料' }}
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>交易日期</th>
              <th>交易時間</th>
              <th>卡號</th>
              <th>會員姓名</th>
              <th>櫃位名稱</th>
              <th>發票號碼</th>
              <th class="num">金額</th>
              <th>補登人員</th>
              <th>補登時間</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="posRows.length === 0">
              <td colspan="9" class="empty">查無 POS 資料</td>
            </tr>
            <tr v-for="(row, idx) in posRows" :key="`${row.invoice_no}-${idx}`">
              <td>{{ row.trade_date || '-' }}</td>
              <td>{{ row.trade_time || '-' }}</td>
              <td class="mono">{{ row.card_no || '-' }}</td>
              <td>{{ row.user_name || '-' }}</td>
              <td>{{ row.counter_name || '-' }}</td>
              <td class="mono">{{ row.invoice_no || '-' }}</td>
              <td class="num strong">{{ row.amt ?? 0 }}</td>
              <td>{{ row.access_id || '-' }}</td>
              <td>{{ row.access_date || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 2. getEmployeeByID -->
    <section class="card">
      <div class="card-header">
        <h3>員工資料查詢 (getEmployeeByID)</h3>
        <div class="actions">
          <input v-model.trim="employeeId" type="text" placeholder="輸入員工編號 (如 E001)" />
          <button class="btn btn-secondary" :disabled="loadingEmp" @click="fetchEmployee">
            {{ loadingEmp ? '查詢中...' : '查詢員工' }}
          </button>
        </div>
      </div>

      <div class="emp-grid">
        <div class="kv"><strong>員工編號：</strong>{{ employee.code || '-' }}</div>
        <div class="kv"><strong>姓名：</strong>{{ employee.employee_name || '-' }}</div>
        <div class="kv"><strong>職稱：</strong>{{ employee.title || '-' }}</div>
        <div class="kv"><strong>部門：</strong>{{ employee.dept_name || '-' }}</div>
        <div class="kv"><strong>到職日：</strong>{{ employee.job_date || '-' }}</div>
        <div class="kv"><strong>生日：</strong>{{ employee.birthday || '-' }}</div>
        <div class="kv"><strong>手機：</strong>{{ employee.mobile || '-' }}</div>
        <div class="kv"><strong>Email：</strong>{{ employee.email || '-' }}</div>
        <div class="kv"><strong>學歷：</strong>{{ employee.degree || '-' }}</div>
        <div class="kv"><strong>學校：</strong>{{ employee.school || '-' }}</div>
        <div class="kv"><strong>科系：</strong>{{ employee.major || '-' }}</div>
        <div class="kv"><strong>地址：</strong>{{ employee.address || '-' }}</div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getPosData,
  getEmployeeByID
} from '../api/posReportApi.js';

const useMock = ref(getUseMock());
const loadingPos = ref(false);
const loadingEmp = ref(false);
const posRows = ref([]);
const employeeId = ref('E001');
const employee = ref({});

const notice = reactive({
  type: 'info',
  message: ''
});

const posFilters = reactive({
  fromDate: '2026-12-22',
  counter_id: '',
  amt: 0
});

const posQuery = reactive({
  page: 1,
  rows: 10,
  sidx: 'trade_time',
  sord: 'ASC'
});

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

async function fetchPosData() {
  loadingPos.value = true;
  try {
    const res = await getPosData(
      {
        fromDate: posFilters.fromDate,
        counter_id: posFilters.counter_id,
        amt: posFilters.amt
      },
      {
        page: posQuery.page,
        rows: posQuery.rows,
        sidx: posQuery.sidx,
        sord: posQuery.sord
      }
    );
    if (res?.Success === 'Y') {
      posRows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showNotice(res?.ErrorMessage || '查詢 POS 資料失敗', 'error');
    }
  } catch (err) {
    showNotice(`POS 查詢錯誤: ${err.message}`, 'error');
  } finally {
    loadingPos.value = false;
  }
}

async function fetchEmployee() {
  loadingEmp.value = true;
  try {
    const res = await getEmployeeByID({ employee_id: employeeId.value });
    if (res?.Success === 'Y') {
      employee.value = res;
    } else {
      showNotice(res?.ErrorMessage || '查詢員工資料失敗', 'error');
    }
  } catch (err) {
    showNotice(`員工查詢錯誤: ${err.message}`, 'error');
  } finally {
    loadingEmp.value = false;
  }
}

async function fetchAll() {
  await Promise.all([fetchPosData(), fetchEmployee()]);
}

onMounted(() => {
  fetchAll();
});
</script>

<style scoped>
.pos-dashboard {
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

.card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.card-header h3 { margin: 0; font-size: 16px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

input, select {
  padding: 6px 8px;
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

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #0f766e; color: #fff; }

.table-wrap { overflow-x: auto; }
.report-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.report-table th, .report-table td {
  padding: 9px 10px;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  text-align: left;
}
.report-table th { background: #f1f5f9; font-weight: 600; }
.report-table .num { text-align: right; }
.strong { font-weight: 600; }
.empty { text-align: center !important; color: #6b7280; padding: 20px !important; }

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}

.emp-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
}

.kv {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 8px 10px;
  font-size: 13px;
}
</style>