<template>
  <div class="theater-dashboard">
    <!-- 頂部標題與 Mock 開關 -->
    <header class="dashboard-header">
      <div>
        <h1>影城銷售資料 Dashboard</h1>
        <p class="subtitle">查詢觀影人次、票房、餐飲與總營收，並支援日結新增/更新（Theater Sale Console）</p>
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

    <!-- 查詢與操作列 -->
    <section class="filter-card">
      <div class="filter-grid">
        <div class="form-group">
          <label for="sidxSelect">排序欄位 (sidx)</label>
          <select id="sidxSelect" v-model="query.sidx" @change="loadSaleData(1)">
            <option value="sale_date">sale_date（銷售日期）</option>
            <option value="cust_number">cust_number（觀影人次）</option>
            <option value="ticket_income">ticket_income（票房收入）</option>
            <option value="fmb_income">fmb_income（餐飲收入）</option>
            <option value="total_income">total_income（總收入）</option>
          </select>
        </div>

        <div class="form-group">
          <label for="sordSelect">排序方向 (sord)</label>
          <select id="sordSelect" v-model="query.sord" @change="loadSaleData(1)">
            <option value="asc">升冪 (asc)</option>
            <option value="desc">降冪 (desc)</option>
          </select>
        </div>

        <div class="form-group">
          <label for="rowsSelect">每頁筆數 (rows)</label>
          <select id="rowsSelect" v-model.number="query.rows" @change="loadSaleData(1)">
            <option :value="5">5</option>
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" :disabled="loading" @click="loadSaleData(query.page)">
            {{ loading ? '查詢中...' : '重新查詢' }}
          </button>
          <button class="btn btn-success" @click="openFormModal()">
            + 新增 / 更新銷售資料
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
        <div class="kpi-label">本頁觀影人次總計</div>
        <div class="kpi-value">{{ formatNumber(pageCustTotal) }} 人</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本頁票房收入 (ticket_income)</div>
        <div class="kpi-value">NT$ {{ formatNumber(pageTicketTotal) }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本頁餐飲收入 (fmb_income)</div>
        <div class="kpi-value">NT$ {{ formatNumber(pageFoodTotal) }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本頁總收入 (total_income)</div>
        <div class="kpi-value highlight-kpi">NT$ {{ formatNumber(pageTotalIncome) }}</div>
      </div>
    </section>

    <!-- 影城銷售資料表格 -->
    <section class="content-card">
      <div class="table-header">
        <h2>影城銷售明細列表</h2>
        <span class="total-badge">
          第 {{ pagination.page }} / {{ Math.max(1, pagination.total) }} 頁（共 {{ pagination.records }} 筆）
        </span>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>銷售日期 (sale_date)</th>
              <th>星期 (week)</th>
              <th class="col-num">觀影人次 (cust_number)</th>
              <th class="col-num">票房收入 (ticket_income)</th>
              <th class="col-num">餐飲收入 (fmb_income)</th>
              <th class="col-num">總收入 (total_income)</th>
              <th>建立時間 (create_date)</th>
              <th>更新時間 (update_date)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="saleRows.length === 0">
              <td colspan="9" class="empty-cell">查無影城銷售資料</td>
            </tr>
            <tr v-for="(row, idx) in saleRows" :key="`${row.sale_date}-${idx}`">
              <td><span class="date-pill">{{ row.sale_date }}</span></td>
              <td>{{ row.week || '-' }}</td>
              <td class="col-num">{{ formatNumber(row.cust_number) }}</td>
              <td class="col-num">NT$ {{ formatNumber(row.ticket_income) }}</td>
              <td class="col-num">NT$ {{ formatNumber(row.fmb_income) }}</td>
              <td class="col-num amount-text">NT$ {{ formatNumber(row.total_income) }}</td>
              <td class="time-text">{{ row.create_date || '-' }}</td>
              <td class="time-text">{{ row.update_date || '-' }}</td>
              <td>
                <button class="btn btn-sm btn-secondary" @click="openFormModal(row)">
                  編輯 / 更新
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分頁控制列 -->
      <div class="pagination-bar">
        <button
          class="btn btn-sm btn-secondary"
          :disabled="loading || pagination.page <= 1"
          @click="loadSaleData(pagination.page - 1)"
        >
          上一頁
        </button>
        <span class="page-info">
          頁次 {{ pagination.page }} / {{ Math.max(1, pagination.total) }}
        </span>
        <button
          class="btn btn-sm btn-secondary"
          :disabled="loading || pagination.page >= Math.max(1, pagination.total)"
          @click="loadSaleData(pagination.page + 1)"
        >
          下一頁
        </button>
      </div>
    </section>

    <!-- 新增 / 更新影城銷售資料 Modal -->
    <div v-if="formModal.visible" class="modal-backdrop" @click.self="closeFormModal">
      <div class="modal-card">
        <div class="modal-header">
          <h3>{{ formModal.isEdit ? `更新影城業績（${formModal.data.sale_date}）` : '新增 / 更新影城業績' }}</h3>
          <button class="alert-close" @click="closeFormModal">✕</button>
        </div>

        <form class="modal-body" @submit.prevent="handleSave">
          <div class="form-row">
            <label for="saleDateInput">銷售日期 (sale_date, yyyy-MM-dd) *</label>
            <input
              id="saleDateInput"
              type="date"
              v-model="formModal.data.sale_date"
              required
            />
          </div>

          <div class="form-row">
            <label for="custNumberInput">觀影人次 (cust_number) *</label>
            <input
              id="custNumberInput"
              type="number"
              min="0"
              step="1"
              v-model.number="formModal.data.cust_number"
              required
            />
          </div>

          <div class="form-row">
            <label for="ticketIncomeInput">票房收入 (ticket_income) *</label>
            <input
              id="ticketIncomeInput"
              type="number"
              min="0"
              step="1"
              v-model.number="formModal.data.ticket_income"
              required
            />
          </div>

          <div class="form-row">
            <label for="fmbIncomeInput">餐飲收入 (fmb_income) *</label>
            <input
              id="fmbIncomeInput"
              type="number"
              min="0"
              step="1"
              v-model.number="formModal.data.fmb_income"
              required
            />
          </div>

          <div class="preview-box">
            預估總收入 (ticket_income + fmb_income)：
            <strong>NT$ {{ formatNumber(previewTotalIncome) }}</strong>
          </div>

          <p class="form-hint">
            若該日期資料已存在，儲存時將執行更新（後端於 LIVE 模式下會發送業績修改 LINE 通知）。
          </p>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeFormModal">
              取消
            </button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '儲存中...' : '儲存資料' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  fetchTheaterSaleData,
  saveTheaterSaleData,
} from '../api/theaterSaleApi.js';

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const useMock = ref(getUseMock());
const loading = ref(false);
const submitting = ref(false);
const saleRows = ref([]);

const query = ref({
  page: 1,
  rows: 10,
  sidx: 'sale_date',
  sord: 'asc',
});

const pagination = ref({
  page: 1,
  total: 1,
  records: 0,
});

const alertMsg = ref({
  type: 'info',
  text: '',
});

const formModal = ref({
  visible: false,
  isEdit: false,
  data: {
    sale_date: getTodayStr(),
    cust_number: 0,
    ticket_income: 0,
    fmb_income: 0,
  },
});

function showAlert(type, text) {
  alertMsg.value = { type, text };
}

function formatNumber(val) {
  return Number(val || 0).toLocaleString('zh-TW');
}

const pageCustTotal = computed(() =>
  saleRows.value.reduce((sum, r) => sum + Number(r.cust_number || 0), 0)
);

const pageTicketTotal = computed(() =>
  saleRows.value.reduce((sum, r) => sum + Number(r.ticket_income || 0), 0)
);

const pageFoodTotal = computed(() =>
  saleRows.value.reduce((sum, r) => sum + Number(r.fmb_income || 0), 0)
);

const pageTotalIncome = computed(() =>
  saleRows.value.reduce((sum, r) => sum + Number(r.total_income ?? (Number(r.ticket_income || 0) + Number(r.fmb_income || 0))), 0)
);

const previewTotalIncome = computed(
  () => Number(formModal.value.data.ticket_income || 0) + Number(formModal.value.data.fmb_income || 0)
);

async function loadSaleData(targetPage = 1) {
  loading.value = true;
  alertMsg.value.text = '';
  query.value.page = targetPage;

  try {
    const res = await fetchTheaterSaleData({
      page: query.value.page,
      rows: query.value.rows,
      sidx: query.value.sidx,
      sord: query.value.sord,
      body: {},
    });

    if (res.Success === 'Y') {
      saleRows.value = Array.isArray(res.rows) ? res.rows : [];
      pagination.value = {
        page: Number(res.page || query.value.page),
        total: Number(res.total || 1),
        records: Number(res.records || saleRows.value.length),
      };
    } else {
      showAlert('error', res.ErrorMessage || '查詢影城銷售資料失敗');
    }
  } catch (err) {
    showAlert('error', `查詢影城銷售資料發生錯誤：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showAlert(
    'info',
    checked
      ? '已切換為 MOCK 模式（使用本地假資料）'
      : '已切換為 LIVE 模式（將呼叫 /Yahoo/rest/Theater 後端 API）'
  );
  await loadSaleData(1);
}

function openFormModal(row = null) {
  if (row) {
    formModal.value = {
      visible: true,
      isEdit: true,
      data: {
        sale_date: row.sale_date || getTodayStr(),
        cust_number: Number(row.cust_number || 0),
        ticket_income: Number(row.ticket_income || 0),
        fmb_income: Number(row.fmb_income || 0),
      },
    };
  } else {
    formModal.value = {
      visible: true,
      isEdit: false,
      data: {
        sale_date: getTodayStr(),
        cust_number: 0,
        ticket_income: 0,
        fmb_income: 0,
      },
    };
  }
}

function closeFormModal() {
  formModal.value.visible = false;
}

async function handleSave() {
  if (!formModal.value.data.sale_date) {
    showAlert('error', '請選擇銷售日期');
    return;
  }

  submitting.value = true;
  try {
    const payload = {
      sale_date: formModal.value.data.sale_date,
      cust_number: Number(formModal.value.data.cust_number ?? 0),
      ticket_income: Number(formModal.value.data.ticket_income ?? 0),
      fmb_income: Number(formModal.value.data.fmb_income ?? 0),
    };
    const res = await saveTheaterSaleData(payload);
    if (res.Success === 'Y') {
      showAlert('success', `已儲存 ${payload.sale_date} 的影城銷售資料`);
      closeFormModal();
      await loadSaleData(query.value.page);
    } else {
      showAlert('error', res.ErrorMessage || '儲存影城銷售資料失敗');
    }
  } catch (err) {
    showAlert('error', `儲存影城銷售資料發生錯誤：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

onMounted(() => {
  loadSaleData(1);
});
</script>

<style scoped>
.theater-dashboard {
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

.filter-card,
.content-card {
  background: #ffffff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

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

.form-group input,
.form-group select {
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

.btn-sm {
  height: 28px;
  padding: 0 10px;
  font-size: 12px;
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

.highlight-kpi {
  color: #2563eb;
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

.col-num {
  text-align: right !important;
  white-space: nowrap;
}

.date-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
}

.amount-text {
  font-weight: 600;
  color: #111827;
}

.time-text {
  font-size: 12px;
  color: #6b7280;
}

.empty-cell {
  text-align: center !important;
  padding: 28px !important;
  color: #6b7280;
}

.pagination-bar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
}

.page-info {
  font-size: 13px;
  color: #374151;
  font-weight: 500;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 50;
}

.modal-card {
  width: 100%;
  max-width: 460px;
  background: #ffffff;
  border-radius: 10px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.18);
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 18px;
  border-bottom: 1px solid #e5e7eb;
}

.modal-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.modal-body {
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.form-row label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.form-row input {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
}

.preview-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 10px 12px;
  font-size: 13px;
  color: #1e293b;
}

.form-hint {
  margin: 0;
  font-size: 12px;
  color: #6b7280;
  line-height: 1.5;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 18px;
  border-top: 1px solid #e5e7eb;
  background: #f9fafb;
}
</style>