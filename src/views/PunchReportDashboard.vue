<template>
  <div class="punch-dashboard">
    <header class="header">
      <div>
        <h2>打卡異常與加班報表 Dashboard</h2>
        <p class="subtitle">對應 PunchReportController (/Report/rest/PunchReport) 全 3 支 API</p>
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

    <!-- 共用查詢條件列 -->
    <section class="filter-panel">
      <div class="filter-grid">
        <label>
          起始日期 (sale_s_date)
          <input v-model="filters.sale_s_date" type="date" />
        </label>
        <label>
          結束日期 (sale_e_date)
          <input v-model="filters.sale_e_date" type="date" />
        </label>
        <label>
          排序欄位 (sidx)
          <select v-model="filters.sidx">
            <option value="date">日期 (date)</option>
            <option value="code">員工編號 (code)</option>
          </select>
        </label>
        <label>
          排序方向 (sord)
          <select v-model="filters.sord">
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
        </label>
      </div>
      <div class="filter-actions">
        <button class="btn btn-primary" :disabled="loading.off" @click="fetchOffPunch">
          {{ loading.off ? '查詢中...' : '查詢下班打卡異常 (getOffPunch)' }}
        </button>
        <button class="btn btn-warning" :disabled="loading.unpair" @click="fetchUnpairPunch">
          {{ loading.unpair ? '查詢中...' : '查詢未配對打卡 (getUnpairPunch)' }}
        </button>
        <button class="btn btn-secondary" :disabled="loading.overtime" @click="fetchOvertime">
          {{ loading.overtime ? '查詢中...' : '查詢加班紀錄 (getOvertime)' }}
        </button>
        <button class="btn" @click="fetchAll">全部重新查詢</button>
      </div>
    </section>

    <!-- 1. getOffPunch -->
    <section class="card">
      <div class="card-header">
        <h3>下班打卡異常 / 排班比對 (getOffPunch)</h3>
        <span class="badge">{{ offRows.length }} 筆</span>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>日期</th>
              <th>員工編號</th>
              <th>姓名</th>
              <th>上班時間</th>
              <th>下班時間</th>
              <th>說明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="offRows.length === 0">
              <td colspan="6" class="empty">查無資料</td>
            </tr>
            <tr v-for="(row, idx) in offRows" :key="`off-${row.date}-${row.code}-${idx}`">
              <td>{{ row.date }}</td>
              <td class="mono">{{ row.code }}</td>
              <td>{{ row.cnname }}</td>
              <td>{{ row.begin_time || '-' }}</td>
              <td>{{ row.end_time || '-' }}</td>
              <td>{{ row.desc || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 2. getUnpairPunch -->
    <section class="card">
      <div class="card-header">
        <h3>未配對打卡 (getUnpairPunch)</h3>
        <span class="badge">{{ unpairRows.length }} 筆</span>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>日期</th>
              <th>員工編號</th>
              <th>姓名</th>
              <th>說明</th>
              <th>備註</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="unpairRows.length === 0">
              <td colspan="5" class="empty">查無未配對打卡資料</td>
            </tr>
            <tr v-for="(row, idx) in unpairRows" :key="`unpair-${row.date}-${row.code}-${idx}`">
              <td>{{ row.date }}</td>
              <td class="mono">{{ row.code }}</td>
              <td>{{ row.cnname }}</td>
              <td>{{ row.desc || '-' }}</td>
              <td>{{ row.memo || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 3. getOvertime -->
    <section class="card">
      <div class="card-header">
        <h3>加班紀錄 (getOvertime)</h3>
        <span class="badge">{{ overtimeRows.length }} 筆</span>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>日期</th>
              <th>員工編號</th>
              <th>姓名</th>
              <th>上班時間</th>
              <th>下班時間</th>
              <th class="num">總時數 (over_hour)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="overtimeRows.length === 0">
              <td colspan="6" class="empty">查無加班紀錄</td>
            </tr>
            <tr v-for="(row, idx) in overtimeRows" :key="`ot-${row.date}-${row.code}-${idx}`">
              <td>{{ row.date }}</td>
              <td class="mono">{{ row.code }}</td>
              <td>{{ row.cnname }}</td>
              <td>{{ row.begin_time || '-' }}</td>
              <td>{{ row.end_time || '-' }}</td>
              <td class="num strong">{{ row.over_hour }}</td>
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
  getOffPunch,
  getUnpairPunch,
  getOvertime
} from '../api/punchReportApi.js';

const useMock = ref(getUseMock());
const offRows = ref([]);
const unpairRows = ref([]);
const overtimeRows = ref([]);

const loading = reactive({
  off: false,
  unpair: false,
  overtime: false
});

const notice = reactive({
  type: 'info',
  message: ''
});

const filters = reactive({
  sale_s_date: '2026-12-19',
  sale_e_date: '2026-12-22',
  sidx: 'date',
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

async function fetchOffPunch() {
  loading.off = true;
  try {
    const res = await getOffPunch({ ...filters });
    if (res?.Success === 'Y') {
      offRows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showNotice(res?.ErrorMessage || '查詢下班打卡異常失敗', 'error');
    }
  } catch (err) {
    showNotice(`getOffPunch 錯誤: ${err.message}`, 'error');
  } finally {
    loading.off = false;
  }
}

async function fetchUnpairPunch() {
  loading.unpair = true;
  try {
    const res = await getUnpairPunch({ ...filters });
    if (res?.Success === 'Y') {
      unpairRows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showNotice(res?.ErrorMessage || '查詢未配對打卡失敗', 'error');
    }
  } catch (err) {
    showNotice(`getUnpairPunch 錯誤: ${err.message}`, 'error');
  } finally {
    loading.unpair = false;
  }
}

async function fetchOvertime() {
  loading.overtime = true;
  try {
    const res = await getOvertime({ ...filters });
    if (res?.Success === 'Y') {
      overtimeRows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showNotice(res?.ErrorMessage || '查詢加班紀錄失敗', 'error');
    }
  } catch (err) {
    showNotice(`getOvertime 錯誤: ${err.message}`, 'error');
  } finally {
    loading.overtime = false;
  }
}

async function fetchAll() {
  await Promise.all([
    fetchOffPunch(),
    fetchUnpairPunch(),
    fetchOvertime()
  ]);
}

onMounted(() => {
  fetchAll();
});
</script>

<style scoped>
.punch-dashboard {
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

.filter-panel,
.card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}

.filter-grid label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
}

.filter-grid input,
.filter-grid select {
  padding: 6px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  font-size: 13px;
  background: #fff;
}

.filter-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.card-header h3 { margin: 0; font-size: 16px; }
.badge {
  background: #e2e8f0;
  color: #334155;
  font-size: 12px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
}

.btn {
  padding: 6px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; border-color: #2563eb; color: #fff; }
.btn-warning { background: #d97706; border-color: #d97706; color: #fff; }
.btn-secondary { background: #0f766e; border-color: #0f766e; color: #fff; }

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
</style>