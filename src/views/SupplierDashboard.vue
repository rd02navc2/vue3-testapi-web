<template>
  <div class="supplier-dashboard">
    <!-- 標題與 Mock 開關 -->
    <header class="dashboard-header">
      <div>
        <h1>供應商管理 Dashboard</h1>
        <p class="subtitle">查詢、新增、修改與刪除供應商主檔（Supplier Master Console）</p>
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
          <label for="searchIdInput">供應商代號或名稱 (SearchID)</label>
          <input
            id="searchIdInput"
            type="text"
            v-model.trim="query.SearchID"
            placeholder="輸入 c_no 或 c_name"
            @keyup.enter="loadSuppliers"
          />
        </div>

        <div class="form-group">
          <label for="sidxSelect">排序欄位 (sidx)</label>
          <select id="sidxSelect" v-model="query.sidx" @change="loadSuppliers">
            <option value="c_no">c_no（供應商代號）</option>
            <option value="c_name">c_name（供應商名稱）</option>
          </select>
        </div>

        <div class="form-group">
          <label for="sordSelect">排序方向 (sord)</label>
          <select id="sordSelect" v-model="query.sord" @change="loadSuppliers">
            <option value="ASC">升冪 (ASC)</option>
            <option value="DESC">降冪 (DESC)</option>
          </select>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" :disabled="loading" @click="loadSuppliers">
            {{ loading ? '查詢中...' : '查詢' }}
          </button>
          <button class="btn btn-secondary" :disabled="loading" @click="resetSearch">
            重設
          </button>
          <button class="btn btn-success" @click="openCreateModal">
            + 新增供應商
          </button>
        </div>
      </div>
    </section>

    <!-- 訊息提示 -->
    <div v-if="alertMsg.text" :class="['alert-banner', `is-${alertMsg.type}`]">
      <span>{{ alertMsg.text }}</span>
      <button class="alert-close" @click="alertMsg.text = ''">✕</button>
    </div>

    <!-- 摘要指標 -->
    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">查詢供應商筆數</div>
        <div class="kpi-value">{{ suppliers.length }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">已填寫 Email 數</div>
        <div class="kpi-value">{{ emailCount }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">已填寫聯絡電話數</div>
        <div class="kpi-value">{{ telCount }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">資料來源模式</div>
        <div class="kpi-value">{{ useMock ? 'MOCK' : 'LIVE' }}</div>
      </div>
    </section>

    <!-- 供應商列表 -->
    <section class="content-card">
      <div class="table-header">
        <h2>供應商清單</h2>
        <span class="total-badge">共 {{ suppliers.length }} 筆</span>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>供應商代號 (c_no)</th>
              <th>供應商名稱 (c_name)</th>
              <th>電話 1 / 電話 2</th>
              <th>地址 (c_address)</th>
              <th>Email (c_email)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="suppliers.length === 0">
              <td colspan="6" class="empty-cell">查無符合條件的供應商資料</td>
            </tr>
            <tr v-for="row in suppliers" :key="row.c_no">
              <td><span class="code-pill">{{ row.c_no }}</span></td>
              <td class="name-text">{{ row.c_name || '-' }}</td>
              <td>
                <div>{{ row.c_tel1 || '-' }}</div>
                <div v-if="row.c_tel2" class="sub-text">{{ row.c_tel2 }}</div>
              </td>
              <td>{{ row.c_address || '-' }}</td>
              <td>{{ row.c_email || '-' }}</td>
              <td class="action-cell">
                <button class="btn btn-sm btn-secondary" @click="handleViewDetail(row.c_no)">
                  明細
                </button>
                <button class="btn btn-sm btn-primary" @click="openEditModal(row)">
                  編輯
                </button>
                <button
                  class="btn btn-sm btn-danger"
                  :disabled="submitting"
                  @click="handleDelete(row)"
                >
                  刪除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 新增 / 編輯 Modal -->
    <div v-if="formModal.visible" class="modal-backdrop" @click.self="closeFormModal">
      <div class="modal-card">
        <div class="modal-header">
          <h3>{{ formModal.mode === 'I' ? '新增供應商' : `編輯供應商（${formModal.data.c_no}）` }}</h3>
          <button class="alert-close" @click="closeFormModal">✕</button>
        </div>

        <form class="modal-body" @submit.prevent="handleSaveForm">
          <div class="form-row">
            <label for="cNoInput">供應商代號 (c_no) *</label>
            <input
              id="cNoInput"
              type="text"
              v-model.trim="formModal.data.c_no"
              :disabled="formModal.mode === 'U'"
              required
              placeholder="例如：SUP005"
            />
          </div>

          <div class="form-row">
            <label for="cNameInput">供應商名稱 (c_name) *</label>
            <input
              id="cNameInput"
              type="text"
              v-model.trim="formModal.data.c_name"
              required
              placeholder="請輸入供應商名稱"
            />
          </div>

          <div class="form-row-2col">
            <div class="form-row">
              <label for="cTel1Input">聯絡電話 1 (c_tel1)</label>
              <input id="cTel1Input" type="text" v-model.trim="formModal.data.c_tel1" />
            </div>
            <div class="form-row">
              <label for="cTel2Input">聯絡電話 2 (c_tel2)</label>
              <input id="cTel2Input" type="text" v-model.trim="formModal.data.c_tel2" />
            </div>
          </div>

          <div class="form-row">
            <label for="cEmailInput">電子郵件 (c_email)</label>
            <input id="cEmailInput" type="email" v-model.trim="formModal.data.c_email" />
          </div>

          <div class="form-row">
            <label for="cAddressInput">公司地址 (c_address)</label>
            <input id="cAddressInput" type="text" v-model.trim="formModal.data.c_address" />
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeFormModal">
              取消
            </button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '儲存中...' : '儲存' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 明細檢視 Modal -->
    <div v-if="detailModal.visible" class="modal-backdrop" @click.self="detailModal.visible = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3>供應商明細（{{ detailModal.data.c_no }}）</h3>
          <button class="alert-close" @click="detailModal.visible = false">✕</button>
        </div>
        <div class="modal-body detail-list">
          <div><strong>供應商代號：</strong>{{ detailModal.data.c_no }}</div>
          <div><strong>供應商名稱：</strong>{{ detailModal.data.c_name || '-' }}</div>
          <div><strong>聯絡電話 1：</strong>{{ detailModal.data.c_tel1 || '-' }}</div>
          <div><strong>聯絡電話 2：</strong>{{ detailModal.data.c_tel2 || '-' }}</div>
          <div><strong>Email：</strong>{{ detailModal.data.c_email || '-' }}</div>
          <div><strong>地址：</strong>{{ detailModal.data.c_address || '-' }}</div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="detailModal.visible = false">關閉</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  fetchSuppliers,
  fetchSupplierById,
  saveSupplier,
  deleteSupplier,
} from '../api/supplierApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const submitting = ref(false);
const suppliers = ref([]);

const query = ref({
  SearchID: '',
  sidx: 'c_no',
  sord: 'ASC',
});

const alertMsg = ref({
  type: 'info',
  text: '',
});

const formModal = ref({
  visible: false,
  mode: 'I',
  data: {
    c_no: '',
    c_name: '',
    c_tel1: '',
    c_tel2: '',
    c_address: '',
    c_email: '',
  },
});

const detailModal = ref({
  visible: false,
  data: {},
});

function showAlert(type, text) {
  alertMsg.value = { type, text };
}

const emailCount = computed(() =>
  suppliers.value.filter((s) => Boolean(s.c_email && String(s.c_email).trim())).length
);

const telCount = computed(() =>
  suppliers.value.filter((s) => Boolean((s.c_tel1 && String(s.c_tel1).trim()) || (s.c_tel2 && String(s.c_tel2).trim()))).length
);

async function loadSuppliers() {
  loading.value = true;
  alertMsg.value.text = '';
  try {
    const res = await fetchSuppliers({
      SearchID: query.value.SearchID,
      sidx: query.value.sidx,
      sord: query.value.sord,
    });
    if (res.Success === 'Y') {
      suppliers.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showAlert('error', res.ErrorMessage || '查詢供應商列表失敗');
    }
  } catch (err) {
    showAlert('error', `查詢供應商列表發生錯誤：${err.message}`);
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
      : '已切換為 LIVE 模式（將呼叫 /Yahoo/rest/Supplier 後端 API）'
  );
  await loadSuppliers();
}

function resetSearch() {
  query.value.SearchID = '';
  query.value.sidx = 'c_no';
  query.value.sord = 'ASC';
  loadSuppliers();
}

function openCreateModal() {
  formModal.value = {
    visible: true,
    mode: 'I',
    data: {
      c_no: '',
      c_name: '',
      c_tel1: '',
      c_tel2: '',
      c_address: '',
      c_email: '',
    },
  };
}

function openEditModal(row) {
  formModal.value = {
    visible: true,
    mode: 'U',
    data: {
      c_no: row.c_no || '',
      c_name: row.c_name || '',
      c_tel1: row.c_tel1 || '',
      c_tel2: row.c_tel2 || '',
      c_address: row.c_address || '',
      c_email: row.c_email || '',
    },
  };
}

function closeFormModal() {
  formModal.value.visible = false;
}

async function handleSaveForm() {
  if (!formModal.value.data.c_no || !formModal.value.data.c_name) {
    showAlert('error', '請填寫供應商代號與供應商名稱');
    return;
  }

  submitting.value = true;
  try {
    const payload = {
      ...formModal.value.data,
      status: formModal.value.mode,
    };
    const res = await saveSupplier(payload);
    if (res.Success === 'Y') {
      showAlert(
        'success',
        formModal.value.mode === 'I'
          ? `已新增供應商 ${payload.c_no}`
          : `已更新供應商 ${payload.c_no}`
      );
      closeFormModal();
      await loadSuppliers();
    } else {
      showAlert('error', res.ErrorMessage || '儲存供應商失敗');
    }
  } catch (err) {
    showAlert('error', `儲存供應商發生錯誤：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

async function handleViewDetail(cNo) {
  try {
    const res = await fetchSupplierById(cNo);
    if (res.Success === 'Y') {
      detailModal.value = {
        visible: true,
        data: res,
      };
    } else {
      showAlert('error', res.ErrorMessage || `查無供應商 ${cNo} 明細`);
    }
  } catch (err) {
    showAlert('error', `查詢明細發生錯誤：${err.message}`);
  }
}

async function handleDelete(row) {
  if (!window.confirm(`確定要刪除供應商「${row.c_no} - ${row.c_name}」嗎？`)) {
    return;
  }

  submitting.value = true;
  try {
    const res = await deleteSupplier(row.c_no);
    if (res.Success === 'Y') {
      showAlert('success', `已刪除供應商 ${row.c_no}`);
      await loadSuppliers();
    } else {
      showAlert('error', res.ErrorMessage || '刪除供應商失敗');
    }
  } catch (err) {
    showAlert('error', `刪除供應商發生錯誤：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

onMounted(() => {
  loadSuppliers();
});
</script>

<style scoped>
.supplier-dashboard {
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

.btn-danger {
  background: #dc2626;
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
  margin-top: 2px;
}

.action-cell {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.empty-cell {
  text-align: center !important;
  padding: 28px !important;
  color: #6b7280;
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
  max-width: 520px;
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

.form-row-2col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.detail-list > div {
  font-size: 13px;
  line-height: 1.6;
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