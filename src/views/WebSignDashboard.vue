<template>
  <div class="websign-dashboard">
    <!-- 頂部標題與 Mock 開關 -->
    <header class="dashboard-header">
      <div>
        <h1>簽到 / 簽退 Dashboard</h1>
        <p class="subtitle">執行每日簽到與簽退、檢視服務時數與查詢公司簽到紀錄（WebSign Console）</p>
      </div>

      <div class="mock-switch-box">
        <span :class="['mode-badge', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式（本地假資料）' : 'LIVE 模式（後端 API）' }}
        </span>
        <label class="toggle-switch">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleToggleMock($event.target.checked)"
          />
          <span class="toggle-slider"></span>
          <span class="toggle-label">Mock 開關</span>
        </label>
      </div>
    </header>

    <!-- 簽到 / 簽退操作列 -->
    <section class="action-card">
      <div class="action-title-row">
        <h2>今日簽到 / 簽退作業</h2>
        <span class="hint-text">search_duty：2 = 簽到、3 = 簽退</span>
      </div>

      <div class="action-grid">
        <div class="form-group">
          <label for="serviceEndTimeInput">服務結束時間 (ServiceEndTime)</label>
          <input
            id="serviceEndTimeInput"
            type="text"
            v-model.trim="signForm.ServiceEndTime"
            placeholder="例如：18:00"
          />
        </div>

        <div class="form-group">
          <label for="mockUserIdInput">人員代號 (Mock 測試用)</label>
          <input
            id="mockUserIdInput"
            type="text"
            v-model.trim="signForm.access_id"
            placeholder="例如：IT001"
          />
        </div>

        <div class="form-group">
          <label for="mockUserNameInput">人員姓名 (Mock 測試用)</label>
          <input
            id="mockUserNameInput"
            type="text"
            v-model.trim="signForm.access_name"
            placeholder="例如：David Chung"
          />
        </div>

        <div class="form-actions">
          <button
            class="btn btn-success"
            :disabled="signing"
            @click="handleSign('2')"
          >
            {{ signing ? '處理中...' : '執行簽到 (2)' }}
          </button>
          <button
            class="btn btn-warning"
            :disabled="signing"
            @click="handleSign('3')"
          >
            {{ signing ? '處理中...' : '執行簽退 (3)' }}
          </button>
        </div>
      </div>
    </section>

    <!-- 查詢條件列 -->
    <section class="filter-card">
      <div class="filter-grid">
        <div class="form-group">
          <label for="searchCnoInput">公司代號 (search_cno)</label>
          <input
            id="searchCnoInput"
            type="text"
            v-model.trim="filters.search_cno"
            placeholder="留空查全部（beyondplaza 可查指定公司）"
            @keyup.enter="loadSignData"
          />
        </div>

        <div class="form-group">
          <label for="saleSDateInput">月份/期間 (sale_s_date)</label>
          <input
            id="saleSDateInput"
            type="text"
            v-model.trim="filters.sale_s_date"
            placeholder="例如：2026-12"
            @keyup.enter="loadSignData"
          />
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" :disabled="loading" @click="loadSignData">
            {{ loading ? '查詢中...' : '查詢紀錄' }}
          </button>
          <button class="btn btn-secondary" :disabled="loading" @click="resetFilters">
            重設條件
          </button>
        </div>
      </div>
    </section>

    <!-- 訊息提示 -->
    <div v-if="alertMsg.text" :class="['alert-banner', `is-${alertMsg.type}`]">
      <span>{{ alertMsg.text }}</span>
      <button class="alert-close" @click="alertMsg.text = ''">✕</button>
    </div>

    <!-- KPI 摘要 -->
    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">查詢紀錄筆數</div>
        <div class="kpi-value">{{ signRows.length }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">已完成簽退筆數</div>
        <div class="kpi-value">{{ signedOutCount }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">尚未簽退筆數</div>
        <div class="kpi-value">{{ pendingSignOutCount }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">累計服務時數</div>
        <div class="kpi-value">{{ formattedTotalDuration }}</div>
      </div>
    </section>

    <!-- 簽到/簽退紀錄列表 -->
    <section class="content-card">
      <div class="table-header">
        <h2>簽到 / 簽退明細列表</h2>
        <span class="total-badge">共 {{ signRows.length }} 筆</span>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>公司代號 (Company)</th>
              <th>公司名稱 (CompanyName)</th>
              <th>人員代號 / 姓名</th>
              <th>簽到時間 (SignInTime)</th>
              <th>簽退時間 (SignOutTime)</th>
              <th>服務時數</th>
              <th>服務結束時間</th>
              <th>狀態</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="signRows.length === 0">
              <td colspan="8" class="empty-cell">查無簽到/簽退紀錄</td>
            </tr>
            <tr v-for="(row, idx) in signRows" :key="`${row.access_id}-${row.SignInTime}-${idx}`">
              <td><span class="code-pill">{{ row.Company || '-' }}</span></td>
              <td>{{ row.CompanyName || '-' }}</td>
              <td>
                <div class="name-text">{{ row.access_name || '-' }}</div>
                <div class="sub-text">{{ row.access_id || '-' }}</div>
              </td>
              <td class="time-text">{{ row.SignInTime || '-' }}</td>
              <td class="time-text">{{ row.SignOutTime || '-' }}</td>
              <td class="duration-text">
                {{ formatDuration(row.TotHours, row.TotMinutes) }}
              </td>
              <td>{{ row.ServiceEndTime || '-' }}</td>
              <td>
                <span
                  :class="[
                    'status-pill',
                    row.SignOutTime ? 'is-done' : 'is-active',
                  ]"
                >
                  {{ row.SignOutTime ? '已簽退' : '已簽到（未簽退）' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  fetchSignData,
  executeSignAction,
} from '../api/webSignApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const signing = ref(false);
const signRows = ref([]);

const signForm = ref({
  ServiceEndTime: '18:00',
  access_id: 'IT001',
  access_name: 'David Chung',
});

const filters = ref({
  search_cno: '',
  sale_s_date: '',
});

const alertMsg = ref({
  type: 'info',
  text: '',
});

function showAlert(type, text) {
  alertMsg.value = { type, text };
}

function formatDuration(hours, minutes) {
  const h = Number(hours || 0);
  const m = Number(minutes || 0);
  return `${h} 小時 ${m} 分`;
}

const signedOutCount = computed(() =>
  signRows.value.filter((r) => Boolean(r.SignOutTime && String(r.SignOutTime).trim())).length
);

const pendingSignOutCount = computed(() =>
  signRows.value.filter((r) => !r.SignOutTime || !String(r.SignOutTime).trim()).length
);

const formattedTotalDuration = computed(() => {
  const totalMins = signRows.value.reduce(
    (sum, r) => sum + Number(r.TotHours || 0) * 60 + Number(r.TotMinutes || 0),
    0
  );
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h} 小時 ${m} 分`;
});

async function loadSignData() {
  loading.value = true;
  alertMsg.value.text = '';
  try {
    const res = await fetchSignData({
      search_cno: filters.value.search_cno,
      sale_s_date: filters.value.sale_s_date,
    });
    if (res.Success === 'Y') {
      signRows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showAlert('error', res.ErrorMessage || '查詢簽到/簽退資料失敗');
    }
  } catch (err) {
    showAlert('error', `查詢簽到/簽退資料發生錯誤：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function handleSign(duty) {
  signing.value = true;
  try {
    const res = await executeSignAction({
      search_duty: duty,
      ServiceEndTime: signForm.value.ServiceEndTime,
      access_id: signForm.value.access_id,
      access_name: signForm.value.access_name,
    });
    if (res.Success === 'Y') {
      const actionLabel = duty === '2' ? '簽到' : '簽退';
      showAlert('success', `已完成${actionLabel}作業`);
      await loadSignData();
    } else {
      showAlert('error', res.ErrorMessage || '執行簽到/簽退失敗');
    }
  } catch (err) {
    showAlert('error', `執行簽到/簽退發生錯誤：${err.message}`);
  } finally {
    signing.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showAlert(
    'info',
    checked
      ? '已切換為 MOCK 模式（使用本地假資料）'
      : '已切換為 LIVE 模式（將呼叫 /Yahoo/rest/WebSign 後端 API）'
  );
  await loadSignData();
}

function resetFilters() {
  filters.value.search_cno = '';
  filters.value.sale_s_date = '';
  loadSignData();
}

onMounted(() => {
  loadSignData();
});
</script>

<style scoped>
.websign-dashboard {
  padding: 20px;
  background-color: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.dashboard-header h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-switch-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-badge {
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
}

.mode-badge.is-mock {
  background: #fef3c7;
  color: #92400e;
}

.mode-badge.is-live {
  background: #dcfce7;
  color: #166534;
}

.toggle-switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}

.toggle-switch input {
  display: none;
}

.toggle-slider {
  position: relative;
  width: 40px;
  height: 22px;
  background-color: #cbd5e1;
  border-radius: 999px;
  transition: background-color 0.2s;
}

.toggle-slider::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  background-color: #fff;
  border-radius: 50%;
  transition: transform 0.2s;
}

.toggle-switch input:checked + .toggle-slider {
  background-color: #2563eb;
}

.toggle-switch input:checked + .toggle-slider::after {
  transform: translateX(18px);
}

.toggle-label {
  font-size: 13px;
  font-weight: 600;
}

.action-card,
.filter-card,
.content-card {
  background: #ffffff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.action-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.action-title-row h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.hint-text {
  font-size: 12px;
  color: #6b7280;
}

.action-grid,
.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  align-items: end;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.form-group input {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.btn {
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn-primary {
  background: #2563eb;
  color: #fff;
}

.btn-secondary {
  background: #e5e7eb;
  color: #374151;
}

.btn-success {
  background: #059669;
  color: #fff;
}

.btn-warning {
  background: #d97706;
  color: #fff;
}

.alert-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 500;
}

.alert-banner.is-info {
  background: #eff6ff;
  color: #1e40af;
  border: 1px solid #bfdbfe;
}

.alert-banner.is-success {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}

.alert-banner.is-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.alert-close {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: inherit;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.kpi-card {
  background: #ffffff;
  border-radius: 10px;
  padding: 14px 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.kpi-label {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 6px;
}

.kpi-value {
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.table-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.total-badge {
  font-size: 12px;
  font-weight: 600;
  color: #4b5563;
  background: #f3f4f6;
  padding: 4px 10px;
  border-radius: 999px;
}

.table-wrapper {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.data-table th,
.data-table td {
  padding: 10px 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  vertical-align: middle;
}

.data-table th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.code-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
}

.name-text {
  font-weight: 600;
  color: #111827;
}

.sub-text {
  font-size: 12px;
  color: #6b7280;
}

.time-text {
  font-size: 12px;
  color: #374151;
  white-space: nowrap;
}

.duration-text {
  font-weight: 600;
  color: #111827;
  white-space: nowrap;
}

.status-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.status-pill.is-done {
  background: #dcfce7;
  color: #166534;
}

.status-pill.is-active {
  background: #fef3c7;
  color: #92400e;
}

.empty-cell {
  text-align: center !important;
  padding: 28px !important;
  color: #6b7280;
}
</style>