<template>
  <div class="emp-page">
    <header class="page-header">
      <div>
        <h2>員工資料查詢</h2>
        <p class="sub">搜尋員工編號或姓名，並檢視基本人事、聯絡方式與學歷明細</p>
      </div>
      <button class="btn btn-ghost" :disabled="loadingList" @click="fetchEmployees">
        重新整理
      </button>
    </header>

    <div v-if="errorMsg" class="err-banner">{{ errorMsg }}</div>

    <div class="layout-grid">
      <!-- 左側：員工搜尋與列表 -->
      <aside class="panel list-panel">
        <form class="search-box" @submit.prevent="fetchEmployees">
          <input
            v-model.trim="query.SearchID"
            type="text"
            placeholder="輸入員工編號、姓名或部門..."
          />
          <button type="submit" class="btn btn-primary" :disabled="loadingList">
            {{ loadingList ? '搜尋中' : '搜尋' }}
          </button>
        </form>

        <div class="sort-bar">
          <span class="count-label">共 {{ rows.length }} 筆</span>
          <div class="sort-ctrls">
            <select v-model="query.sidx" @change="fetchEmployees">
              <option value="code">員工編號 (code)</option>
              <option value="cnname">姓名 (cnname)</option>
              <option value="deptName">部門 (deptName)</option>
            </select>
            <button type="button" class="sort-btn" @click="toggleSort">
              {{ query.sord === 'ASC' ? '↑ 升冪' : '↓ 降冪' }}
            </button>
          </div>
        </div>

        <ul class="emp-list">
          <li v-if="rows.length === 0" class="empty-item">
            查無符合條件的員工資料
          </li>
          <li
            v-for="emp in rows"
            :key="emp.employee_id || emp.code"
            :class="['emp-item', { active: selectedId === emp.employee_id }]"
            @click="selectEmployee(emp)"
          >
            <div class="emp-row-top">
              <strong>{{ emp.employee_name || '未命名' }}</strong>
              <span class="code-badge">{{ emp.code }}</span>
            </div>
            <div class="emp-dept">{{ emp.dept_name || '未分配部門' }}</div>
          </li>
        </ul>
      </aside>

      <!-- 右側：員工完整人事明細 -->
      <main class="panel detail-panel">
        <div v-if="loadingDetail" class="placeholder">正在載入員工詳細資料...</div>

        <div v-else-if="!detail" class="placeholder">
          請從左側列表點選一位員工檢視詳細人事資料
        </div>

        <template v-else>
          <div class="detail-head">
            <div>
              <h3>
                {{ detail.employee_name || '-' }}
                <span class="title-chip" v-if="detail.title">{{ detail.title }}</span>
              </h3>
              <p class="sub-meta">
                員工編號：<strong>{{ detail.code || '-' }}</strong>
                <span class="sep">|</span>
                所屬部門：<strong>{{ detail.dept_name || '-' }}</strong>
              </p>
            </div>
          </div>

          <!-- 任職與基本資訊 -->
          <section class="info-section">
            <h4>任職與基本資料</h4>
            <div class="kv-grid">
              <div class="kv-item">
                <span class="k">員工編號 (code)</span>
                <span class="v">{{ detail.code || '-' }}</span>
              </div>
              <div class="kv-item">
                <span class="k">中文姓名 (employee_name)</span>
                <span class="v">{{ detail.employee_name || '-' }}</span>
              </div>
              <div class="kv-item">
                <span class="k">所屬部門 (dept_name)</span>
                <span class="v">{{ detail.dept_name || '-' }}</span>
              </div>
              <div class="kv-item">
                <span class="k">職稱 (title)</span>
                <span class="v">{{ detail.title || '-' }}</span>
              </div>
              <div class="kv-item">
                <span class="k">到職日期 (job_date)</span>
                <span class="v">{{ formatDate(detail.job_date) }}</span>
              </div>
              <div class="kv-item">
                <span class="k">出生日期 (birthday)</span>
                <span class="v">{{ formatDate(detail.birthday) }}</span>
              </div>
            </div>
          </section>

          <!-- 聯絡資訊 -->
          <section class="info-section">
            <h4>聯絡方式</h4>
            <div class="kv-grid">
              <div class="kv-item">
                <span class="k">行動電話 (mobile)</span>
                <span class="v">{{ detail.mobile || '-' }}</span>
              </div>
              <div class="kv-item">
                <span class="k">電子信箱 (email)</span>
                <span class="v">{{ detail.email || '-' }}</span>
              </div>
              <div class="kv-item span-2">
                <span class="k">通訊地址 (address)</span>
                <span class="v">{{ detail.address || '-' }}</span>
              </div>
            </div>
          </section>

          <!-- 學歷背景 -->
          <section class="info-section">
            <h4>學歷背景</h4>
            <div class="kv-grid">
              <div class="kv-item">
                <span class="k">最高學歷 (degree)</span>
                <span class="v">{{ detail.degree || '-' }}</span>
              </div>
              <div class="kv-item">
                <span class="k">畢業學校 (school)</span>
                <span class="v">{{ detail.school || '-' }}</span>
              </div>
              <div class="kv-item span-2">
                <span class="k">主修科系 (major)</span>
                <span class="v">{{ detail.major || '-' }}</span>
              </div>
            </div>
          </section>
        </template>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { employeeApi } from '@/api/employeeApi';

const loadingList = ref(false);
const loadingDetail = ref(false);
const errorMsg = ref('');

const query = reactive({
  SearchID: '',
  sidx: 'code',
  sord: 'ASC',
});

const rows = ref([]);
const selectedId = ref(null);
const detail = ref(null);

onMounted(async () => {
  await fetchEmployees();
  if (rows.value.length > 0) {
    await selectEmployee(rows.value[0]);
  }
});

async function fetchEmployees() {
  loadingList.value = true;
  errorMsg.value = '';
  try {
    const res = await employeeApi.getEmployee({ ...query });
    rows.value = res.rows || [];
  } catch (err) {
    errorMsg.value = err.message;
  } finally {
    loadingList.value = false;
  }
}

function toggleSort() {
  query.sord = query.sord === 'ASC' ? 'DESC' : 'ASC';
  fetchEmployees();
}

async function selectEmployee(emp) {
  if (!emp || emp.employee_id === undefined || emp.employee_id === null) return;
  selectedId.value = emp.employee_id;
  loadingDetail.value = true;
  errorMsg.value = '';
  try {
    const res = await employeeApi.getEmployeeByID(emp.employee_id);
    detail.value = res;
  } catch (err) {
    errorMsg.value = err.message;
  } finally {
    loadingDetail.value = false;
  }
}

function formatDate(val) {
  if (!val) return '-';
  if (typeof val === 'string') {
    return val.length >= 10 ? val.slice(0, 10) : val;
  }
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? String(val) : d.toISOString().slice(0, 10);
}
</script>

<style scoped>
.emp-page {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  margin-bottom: 14px;
}
.page-header h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: #6b7280;
}
.err-banner {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 13px;
}
.layout-grid {
  display: grid;
  grid-template-columns: 330px 1fr;
  gap: 16px;
}
.panel {
  background: #fff;
  border-radius: 8px;
  padding: 18px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.search-box {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}
.search-box input {
  flex: 1;
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
}
.sort-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 10px;
  font-size: 12px;
  color: #6b7280;
}
.sort-ctrls {
  display: flex;
  gap: 6px;
}
.sort-ctrls select,
.sort-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  border-radius: 4px;
  padding: 3px 7px;
  font-size: 12px;
  cursor: pointer;
}
.emp-list {
  list-style: none;
  padding: 0;
  margin: 0;
  max-height: 70vh;
  overflow-y: auto;
}
.emp-item {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 10px 12px;
  margin-bottom: 8px;
  cursor: pointer;
}
.emp-item:hover {
  border-color: #60a5fa;
}
.emp-item.active {
  background: #eff6ff;
  border-color: #2563eb;
}
.emp-row-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
  font-size: 14px;
}
.code-badge {
  background: #e5e7eb;
  color: #374151;
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 10px;
}
.emp-dept {
  font-size: 12px;
  color: #6b7280;
}
.empty-item {
  text-align: center;
  color: #9ca3af;
  padding: 28px 0;
  font-size: 13px;
}
.placeholder {
  text-align: center;
  color: #9ca3af;
  padding: 80px 0;
  font-size: 14px;
}
.detail-head {
  padding-bottom: 14px;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 16px;
}
.detail-head h3 {
  margin: 0 0 6px;
  font-size: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.title-chip {
  font-size: 12px;
  font-weight: 500;
  background: #dbeafe;
  color: #1d4ed8;
  padding: 2px 10px;
  border-radius: 12px;
}
.sub-meta {
  margin: 0;
  font-size: 13px;
  color: #4b5563;
}
.sep {
  margin: 0 8px;
  color: #d1d5db;
}
.info-section {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 14px 16px;
  margin-bottom: 14px;
  background: #fcfcfd;
}
.info-section h4 {
  margin: 0 0 12px;
  font-size: 14px;
  color: #111827;
}
.kv-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px 18px;
}
.kv-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.kv-item.span-2 {
  grid-column: span 2;
}
.kv-item .k {
  font-size: 12px;
  color: #6b7280;
}
.kv-item .v {
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 7px 14px;
  cursor: pointer;
  font-size: 13px;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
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