<template>
  <div class="employee-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>Employee 員工名冊與明細查詢 Dashboard</h1>
        <p class="dash-sub">完整串接 2 支 /Employee API、Mock 開關與本地假資料</p>
      </div>

      <div class="mock-box">
        <span :class="['mode-tag', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式（本地假資料）' : 'LIVE 模式（後端 API）' }}
        </span>
        <label class="switch-label">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleToggleMock($event.target.checked)"
          />
          <span class="switch-track"></span>
          <span class="switch-text">Mock 開關</span>
        </label>
      </div>
    </header>

    <div v-if="banner.text" :class="['banner', `is-${banner.type}`]">
      <span>{{ banner.text }}</span>
      <button class="banner-x" @click="banner.text = ''">✕</button>
    </div>

    <!-- 1. 員工清單查詢 (POST /Employee/getEmployee) -->
    <section class="panel">
      <div class="panel-head">
        <h2>員工清單查詢 (POST /Employee/getEmployee)</h2>
        <span class="badge">共 {{ employeeRows.length }} 筆</span>
      </div>

      <div class="filter-bar">
        <div class="field">
          <label for="searchIdInput">搜尋編號 / 姓名 / 部門 (SearchID)</label>
          <input
            id="searchIdInput"
            type="text"
            v-model.trim="filter.SearchID"
            placeholder="輸入員工編號或姓名"
            @keyup.enter="loadEmployees"
          />
        </div>
        <button class="btn btn-primary" :disabled="loading" @click="loadEmployees">
          {{ loading ? '查詢中...' : '查詢員工清單 (getEmployee)' }}
        </button>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>員工代號 (employee_id)</th>
              <th>員工編號 (code)</th>
              <th>姓名 (employee_name)</th>
              <th>部門 (dept_name)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="employeeRows.length === 0">
              <td colspan="5" class="empty-td">無員工清單資料</td>
            </tr>
            <tr
              v-for="(emp, idx) in employeeRows"
              :key="`emp-${emp.employee_id}-${idx}`"
              :class="{ 'is-active': selectedEmpId === emp.employee_id }"
            >
              <td><span class="mono">{{ emp.employee_id }}</span></td>
              <td>{{ emp.code || '-' }}</td>
              <td>{{ emp.employee_name || '-' }}</td>
              <td>{{ emp.dept_name || '-' }}</td>
              <td>
                <button
                  class="btn-xs btn-pri"
                  :disabled="loading"
                  @click="onSelectEmployee(emp.employee_id)"
                >
                  查看明細 (getEmployeeByID)
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 2. 員工詳細資料 (POST /Employee/getEmployeeByID) -->
    <section class="panel">
      <div class="panel-head">
        <h2>員工詳細資料 (POST /Employee/getEmployeeByID)</h2>
        <span v-if="selectedEmpId" class="mono">{{ selectedEmpId }}</span>
      </div>

      <div v-if="!employeeDetail" class="empty-box">
        請從上方清單選擇一位員工以查看詳細資料
      </div>

      <div v-else class="detail-grid">
        <div class="kv"><span>員工編號 (code)</span><strong>{{ employeeDetail.code || '-' }}</strong></div>
        <div class="kv"><span>姓名 (employee_name)</span><strong>{{ employeeDetail.employee_name || '-' }}</strong></div>
        <div class="kv"><span>職稱 (title)</span><strong>{{ employeeDetail.title || '-' }}</strong></div>
        <div class="kv"><span>部門 (dept_name)</span><strong>{{ employeeDetail.dept_name || '-' }}</strong></div>
        <div class="kv"><span>到職日 (job_date)</span><strong>{{ employeeDetail.job_date || '-' }}</strong></div>
        <div class="kv"><span>生日 (birthday)</span><strong>{{ employeeDetail.birthday || '-' }}</strong></div>
        <div class="kv"><span>手機 (mobile)</span><strong>{{ employeeDetail.mobile || '-' }}</strong></div>
        <div class="kv"><span>Email (email)</span><strong>{{ employeeDetail.email || '-' }}</strong></div>
        <div class="kv"><span>最高學歷 (degree)</span><strong>{{ employeeDetail.degree || '-' }}</strong></div>
        <div class="kv"><span>學校 (school)</span><strong>{{ employeeDetail.school || '-' }}</strong></div>
        <div class="kv"><span>科系 (major)</span><strong>{{ employeeDetail.major || '-' }}</strong></div>
        <div class="kv full-span"><span>地址 (address)</span><strong>{{ employeeDetail.address || '-' }}</strong></div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getEmployee,
  getEmployeeByID,
} from '../api/employeeApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const filter = reactive({
  SearchID: '',
  sidx: '',
  sord: 'ASC',
});

const employeeRows = ref([]);
const selectedEmpId = ref('');
const employeeDetail = ref(null);

function showBanner(type, text) {
  banner.value = { type, text };
}

async function onSelectEmployee(empId, silent = false) {
  if (!empId) return;
  selectedEmpId.value = empId;
  loading.value = true;
  try {
    const res = await getEmployeeByID({ employee_id: empId });
    if (res?.Success === 'Y') {
      employeeDetail.value = res;
      if (!silent) {
        showBanner('info', `已載入員工明細：${res.employee_name || empId}`);
      }
    } else {
      showBanner('error', res?.ErrorMessage || '查詢員工明細失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '查詢員工明細發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function loadEmployees() {
  loading.value = true;
  banner.value.text = '';
  try {
    const res = await getEmployee({
      SearchID: filter.SearchID,
      sidx: filter.sidx,
      sord: filter.sord,
    });
    if (res?.Success === 'Y') {
      employeeRows.value = Array.isArray(res.rows) ? res.rows : [];
      const firstId = employeeRows.value[0]?.employee_id || '';
      if (firstId) {
        await onSelectEmployee(firstId, true);
      } else {
        selectedEmpId.value = '';
        employeeDetail.value = null;
      }
    } else {
      showBanner('error', res?.ErrorMessage || '查詢員工清單失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '查詢員工清單發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadEmployees();
}

onMounted(() => {
  loadEmployees();
});
</script>

<style scoped>
.employee-dashboard-view {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dash-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.dash-header h1 {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
}

.dash-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-tag {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}

.mode-tag.is-mock { background: #fef3c7; color: #92400e; }
.mode-tag.is-live { background: #dcfce7; color: #166534; }

.switch-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.switch-label input { display: none; }

.switch-track {
  position: relative;
  width: 38px;
  height: 20px;
  background: #cbd5e1;
  border-radius: 999px;
  transition: 0.2s;
}

.switch-track::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  transition: 0.2s;
}

.switch-label input:checked + .switch-track { background: #2563eb; }
.switch-label input:checked + .switch-track::after { transform: translateX(18px); }
.switch-text { font-size: 13px; font-weight: 600; }

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 600;
}

.banner.is-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
.banner.is-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.banner.is-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

.banner-x {
  background: none;
  border: none;
  cursor: pointer;
  color: inherit;
}

.panel {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.badge {
  font-size: 12px;
  font-weight: 600;
  background: #f3f4f6;
  color: #374151;
  padding: 4px 10px;
  border-radius: 999px;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 240px;
}

.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.field input {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.mt-12 { margin-top: 12px; }

.btn {
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }

.btn-xs {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-pri { background: #2563eb; color: #fff; }

.table-wrap { overflow-x: auto; }

.tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.tbl th,
.tbl td {
  padding: 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  vertical-align: middle;
}

.tbl th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.tbl tr.is-active { background: #eff6ff; }

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}

.empty-td,
.empty-box {
  text-align: center;
  padding: 20px;
  color: #6b7280;
  font-size: 13px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
}

.kv {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
}

.kv span {
  font-size: 12px;
  color: #6b7280;
}

.kv.full-span {
  grid-column: 1 / -1;
}
</style>