<template>
  <div class="budget-page">
    <!-- 頂部列 -->
    <header class="top-bar">
      <div>
        <h2>日預算編製與審核管理</h2>
        <span class="sub">管理月份預算主檔、1~31 日櫃位明細、Excel 匯入與審核流程</span>
      </div>
      <div class="month-adder">
        <input
          v-model.trim="newMonthInput"
          type="month"
          class="input-ctrl"
          title="選擇或輸入預算月份"
        />
        <button class="btn btn-primary" @click="selectOrCreateMonth">
          切換 / 建立月份
        </button>
      </div>
    </header>

    <!-- Excel 匯入預覽橫幅 -->
    <section v-if="importPreviewRows.length > 0" class="card import-banner">
      <div class="banner-top">
        <div>
          <strong>Excel 匯入預覽：</strong>「{{ importFileName }}」（月份：{{ activeMonth }}，共
          <span class="accent">{{ importPreviewRows.length }}</span> 筆）
        </div>
        <div class="btn-group">
          <button class="btn btn-success btn-sm" :disabled="loading" @click="applyImportedRows">
            套用至編輯明細
          </button>
          <button class="btn btn-ghost btn-sm" @click="importPreviewRows = []">放棄</button>
        </div>
      </div>
      <div class="table-scroll">
        <table class="grid-table compact">
          <thead>
            <tr>
              <th>樓層</th>
              <th>部門代號</th>
              <th>部門名稱</th>
              <th>櫃位代號</th>
              <th>櫃位名稱</th>
              <th>b_01</th>
              <th>b_02</th>
              <th>b_03</th>
              <th>...</th>
              <th>b_31</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, idx) in importPreviewRows" :key="idx">
              <td>{{ r.floor }}</td>
              <td>{{ r.dept_id }}</td>
              <td>{{ r.dept_name }}</td>
              <td>{{ r.counter_id }}</td>
              <td>{{ r.counter_name }}</td>
              <td>{{ r.b_01 }}</td>
              <td>{{ r.b_02 }}</td>
              <td>{{ r.b_03 }}</td>
              <td>...</td>
              <td>{{ r.b_31 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="split-layout">
      <!-- 左側：預算月份主檔清單 -->
      <aside class="card side-panel">
        <div class="panel-head">
          <span>預算月份清單</span>
          <button class="btn-icon" @click="loadHeaders">↻</button>
        </div>

        <ul class="month-list">
          <li
            v-for="h in headers"
            :key="h.b_month"
            :class="['month-item', { active: activeMonth === h.b_month }]"
            @click="chooseMonth(h.b_month)"
          >
            <div class="month-row">
              <strong class="month-title">{{ h.b_month }}</strong>
              <span class="status-badge">{{ h.status }}</span>
            </div>
            <div class="meta-line">申請人：{{ h.access_id || '-' }} {{ h.access_date || '' }}</div>
            <div v-if="h.approve_id" class="meta-line ok">
              核准：{{ h.approve_id }} ({{ h.approve_date }})
            </div>
            <div v-if="h.reject_id" class="meta-line warn">
              退回：{{ h.reject_id }} ({{ h.reject_date }})
            </div>
            <div v-if="h.reason" class="reason-box">原因：{{ h.reason }}</div>
          </li>
        </ul>
      </aside>

      <!-- 右側：1~31 日預算明細與操作列 -->
      <main class="card main-panel">
        <div class="action-toolbar">
          <div class="left-tools">
            <h3>月份：{{ activeMonth || '未選擇' }}</h3>
            <input
              v-model.trim="keyword"
              type="text"
              class="input-ctrl"
              placeholder="搜尋櫃位 / 部門 / 樓層..."
            />
            <button class="btn btn-outline btn-sm" :disabled="!activeMonth" @click="triggerUpload">
              上傳 Excel
            </button>
            <input
              ref="fileInput"
              type="file"
              accept=".xlsx,.xls"
              style="display: none"
              @change="onFileSelected"
            />
            <button class="btn btn-outline btn-sm" :disabled="!activeMonth || loading" @click="handleUpdateFloor">
              更新樓層
            </button>
          </div>

          <div class="right-tools" v-if="activeMonth">
            <button class="btn btn-secondary btn-sm" :disabled="loading" @click="addDetailRow">
              + 新增櫃位列
            </button>
            <button class="btn btn-primary btn-sm" :disabled="loading" @click="handleSave">
              儲存預算
            </button>
            <button class="btn btn-info btn-sm" :disabled="loading" @click="handleCheckCompletion">
              完整性檢查 / 送審
            </button>
            <button class="btn btn-warning btn-sm" :disabled="loading" @click="handleReCalc">
              重算 / 核准
            </button>
            <button class="btn btn-success btn-sm" :disabled="loading" @click="openReviewModal('Yes')">
              核准通過
            </button>
            <button class="btn btn-danger btn-sm" :disabled="loading" @click="openReviewModal('No')">
              退回
            </button>
            <button class="btn btn-ghost btn-sm" :disabled="loading" @click="handleDeleteZero">
              清除全0明細
            </button>
          </div>
        </div>

        <!-- 異常或未完成櫃位提示區 -->
        <div v-if="alertMessage" class="alert-box" :class="alertType">
          <div>{{ alertMessage }}</div>
          <ul v-if="alertRows.length > 0" class="alert-rows">
            <li v-for="(item, idx) in alertRows" :key="idx">
              {{ item.counter_id }} - {{ item.counter_name || item.dept_name || '' }}
            </li>
          </ul>
        </div>

        <!-- 1~31 日明細表格 -->
        <div class="table-scroll">
          <table class="grid-table">
            <thead>
              <tr>
                <th class="sticky-col">樓層</th>
                <th class="sticky-col">部門</th>
                <th class="sticky-col">櫃位</th>
                <th>組織/備註</th>
                <th>月合計</th>
                <th v-for="d in 31" :key="d" class="day-col">
                  {{ String(d).padStart(2, '0') }}日
                </th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredRows.length === 0">
                <td colspan="37" class="empty-td">尚無預算明細資料</td>
              </tr>
              <tr v-for="(row, rIdx) in filteredRows" :key="row._key || `${row.dept_id}-${row.counter_id}-${rIdx}`">
                <td class="sticky-col">
                  <input v-model.trim="row.floor" class="mini-input w-floor" />
                </td>
                <td class="sticky-col">
                  <input v-model.trim="row.dept_id" class="mini-input w-code" placeholder="代號" />
                  <input v-model="row.dept_name" class="mini-input w-name" placeholder="名稱" />
                </td>
                <td class="sticky-col">
                  <input v-model.trim="row.counter_id" class="mini-input w-code" placeholder="代號" />
                  <input v-model="row.counter_name" class="mini-input w-name" placeholder="名稱" />
                </td>
                <td>
                  <input v-model="row.org_name" class="mini-input w-name" />
                </td>
                <td class="sum-cell">{{ calcRowSum(row).toLocaleString() }}</td>
                <td v-for="d in 31" :key="d" class="day-col">
                  <input
                    v-model="row[dayKey(d)]"
                    type="number"
                    class="mini-input w-num"
                  />
                </td>
                <td>
                  <button class="link-danger" @click="handleDeleteRow(row, rIdx)">刪除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </main>
    </div>

    <!-- 審核/退回 Modal -->
    <div v-if="reviewModal.open" class="modal-backdrop">
      <div class="modal-card">
        <h3>{{ reviewModal.action === 'Yes' ? '確認核准日預算' : '退回日預算' }}</h3>
        <p>預算月份：<strong>{{ activeMonth }}</strong></p>
        <div v-if="reviewModal.action === 'No'" class="field-group">
          <label>退回原因（必填）</label>
          <textarea
            v-model="reviewModal.returnReason"
            rows="3"
            class="textarea-ctrl"
            placeholder="請輸入退回原因..."
          />
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="reviewModal.open = false">取消</button>
          <button
            class="btn"
            :class="reviewModal.action === 'Yes' ? 'btn-success' : 'btn-danger'"
            :disabled="loading"
            @click="confirmReview"
          >
            確認送出
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { budgetApi } from '@/api/budgetApi';

const loading = ref(false);
const headers = ref([]);
const activeMonth = ref('');
const newMonthInput = ref('');
const detailRows = ref([]);
const keyword = ref('');

const alertMessage = ref('');
const alertType = ref('error');
const alertRows = ref([]);

const fileInput = ref(null);
const importFileName = ref('');
const importPreviewRows = ref([]);

const reviewModal = reactive({
  open: false,
  action: 'Yes',
  returnReason: '',
});

const dayKey = (d) => `b_${String(d).padStart(2, '0')}`;

const filteredRows = computed(() => {
  if (!keyword.value) return detailRows.value;
  const kw = keyword.value.toLowerCase();
  return detailRows.value.filter(
    (r) =>
      (r.floor && r.floor.toLowerCase().includes(kw)) ||
      (r.dept_id && r.dept_id.toLowerCase().includes(kw)) ||
      (r.dept_name && r.dept_name.toLowerCase().includes(kw)) ||
      (r.counter_id && r.counter_id.toLowerCase().includes(kw)) ||
      (r.counter_name && r.counter_name.toLowerCase().includes(kw))
  );
});

onMounted(async () => {
  await loadHeaders();
});

function clearAlert() {
  alertMessage.value = '';
  alertRows.value = [];
}

function showError(err) {
  alertType.value = 'error';
  alertMessage.value = err.message || '發生未知錯誤';
  alertRows.value = err.rows || [];
}

function showSuccess(msg) {
  alertType.value = 'success';
  alertMessage.value = msg;
  alertRows.value = [];
}

async function loadHeaders() {
  loading.value = true;
  try {
    const res = await budgetApi.getBudgetHeader();
    headers.value = res.rows || [];
    if (!activeMonth.value && headers.value.length > 0) {
      await chooseMonth(headers.value[0].b_month);
    }
  } catch (err) {
    showError(err);
  } finally {
    loading.value = false;
  }
}

async function chooseMonth(month) {
  activeMonth.value = month;
  newMonthInput.value = month;
  clearAlert();
  await loadDetails(month);
}

async function selectOrCreateMonth() {
  if (!newMonthInput.value) return;
  activeMonth.value = newMonthInput.value;
  clearAlert();
  await loadDetails(activeMonth.value);
}

async function loadDetails(month) {
  loading.value = true;
  try {
    const res = await budgetApi.getBudgetDetail({
      b_month: month,
      sidx: '',
      sord: '',
    });
    detailRows.value = (res.rows || []).map((item, i) => ({
      ...item,
      _key: `${month}-${item.dept_id}-${item.counter_id}-${i}`,
    }));
  } catch (err) {
    showError(err);
  } finally {
    loading.value = false;
  }
}

function calcRowSum(row) {
  let sum = 0;
  for (let d = 1; d <= 31; d++) {
    const val = Number(row[dayKey(d)]);
    if (!Number.isNaN(val)) sum += val;
  }
  return sum;
}

function addDetailRow() {
  const emptyRow = {
    _key: `new-${Date.now()}-${Math.random()}`,
    b_month: activeMonth.value,
    floor: '',
    dept_id: '',
    dept_name: '',
    counter_id: '',
    counter_name: '',
    org_name: '',
  };
  for (let d = 1; d <= 31; d++) {
    emptyRow[dayKey(d)] = 0;
  }
  detailRows.value.unshift(emptyRow);
}

function triggerUpload() {
  fileInput.value?.click();
}

async function onFileSelected(e) {
  const file = e.target.files?.[0];
  if (!file || !activeMonth.value) return;
  loading.value = true;
  clearAlert();
  try {
    const res = await budgetApi.uploadExcel(file, activeMonth.value);
    importFileName.value = res.FileName || file.name;
    importPreviewRows.value = res.rows || [];
    showSuccess(`已解析 ${file.name}（共 ${res.total ?? importPreviewRows.value.length} 筆），請確認後套用。`);
  } catch (err) {
    showError(err);
  } finally {
    loading.value = false;
    e.target.value = '';
  }
}

function applyImportedRows() {
  detailRows.value = importPreviewRows.value.map((r, idx) => ({
    ...r,
    b_month: activeMonth.value,
    _key: `imp-${Date.now()}-${idx}`,
  }));
  importPreviewRows.value = [];
  showSuccess('已將 Excel 資料套用至目前明細，請點擊「儲存預算」寫入系統。');
}

async function handleSave() {
  if (!activeMonth.value) return;
  loading.value = true;
  clearAlert();
  try {
    await budgetApi.saveBudget(activeMonth.value, detailRows.value);
    showSuccess(`${activeMonth.value} 預算儲存成功`);
    await loadHeaders();
    await loadDetails(activeMonth.value);
  } catch (err) {
    showError(err);
  } finally {
    loading.value = false;
  }
}

async function handleUpdateFloor() {
  if (!activeMonth.value) return;
  loading.value = true;
  clearAlert();
  try {
    await budgetApi.updateFloor(activeMonth.value);
    showSuccess(`${activeMonth.value} 樓層更新完成`);
    await loadDetails(activeMonth.value);
  } catch (err) {
    showError(err);
  } finally {
    loading.value = false;
  }
}

async function handleCheckCompletion() {
  if (!activeMonth.value) return;
  loading.value = true;
  clearAlert();
  try {
    await budgetApi.checkCompletion(activeMonth.value);
    showSuccess(`${activeMonth.value} 預算完整性檢查通過，已轉為「審核中」並發送通知。`);
    await loadHeaders();
  } catch (err) {
    showError(err);
  } finally {
    loading.value = false;
  }
}

async function handleReCalc() {
  if (!activeMonth.value) return;
  if (!confirm(`確定要對 ${activeMonth.value} 執行重算與核准嗎？`)) return;
  loading.value = true;
  clearAlert();
  try {
    await budgetApi.reCalc(activeMonth.value);
    showSuccess(`${activeMonth.value} 重算與核准完成`);
    await loadHeaders();
  } catch (err) {
    showError(err);
  } finally {
    loading.value = false;
  }
}

function openReviewModal(action) {
  reviewModal.action = action;
  reviewModal.returnReason = '';
  reviewModal.open = true;
}

async function confirmReview() {
  if (reviewModal.action === 'No' && !reviewModal.returnReason.trim()) {
    alert('退回時請務必填寫退回原因');
    return;
  }
  loading.value = true;
  clearAlert();
  try {
    await budgetApi.submitReview({
      b_month: activeMonth.value,
      action: reviewModal.action,
      returnReason: reviewModal.returnReason,
    });
    reviewModal.open = false;
    showSuccess(reviewModal.action === 'Yes' ? `${activeMonth.value} 預算已核准` : `${activeMonth.value} 預算已退回`);
    await loadHeaders();
  } catch (err) {
    showError(err);
  } finally {
    loading.value = false;
  }
}

async function handleDeleteRow(row, idx) {
  if (!row.dept_id || !row.counter_id) {
    detailRows.value.splice(idx, 1);
    return;
  }
  if (!confirm(`確定要刪除部門【${row.dept_id}】櫃位【${row.counter_id}】的預算明細嗎？`)) return;
  loading.value = true;
  clearAlert();
  try {
    await budgetApi.deleteDetail(activeMonth.value, row.dept_id, row.counter_id);
    showSuccess('單筆預算明細已刪除');
    await loadDetails(activeMonth.value);
  } catch (err) {
    showError(err);
  } finally {
    loading.value = false;
  }
}

async function handleDeleteZero() {
  if (!confirm(`確定要刪除 ${activeMonth.value} 所有預算皆為 0 的明細嗎？`)) return;
  loading.value = true;
  clearAlert();
  try {
    await budgetApi.deleteZeroDetails(activeMonth.value);
    showSuccess(`已清除 ${activeMonth.value} 全為 0 的明細`);
    await loadDetails(activeMonth.value);
  } catch (err) {
    showError(err);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.budget-page {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 16px 20px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  margin-bottom: 16px;
}
.top-bar h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  font-size: 12px;
  color: #6b7280;
}
.month-adder {
  display: flex;
  gap: 8px;
}
.split-layout {
  display: grid;
  grid-template-columns: 260px 1fr;
  gap: 16px;
}
.card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  padding-bottom: 10px;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 10px;
}
.month-list {
  list-style: none;
  padding: 0;
  margin: 0;
  max-height: 75vh;
  overflow-y: auto;
}
.month-item {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 10px;
  margin-bottom: 8px;
  cursor: pointer;
}
.month-item.active {
  border-color: #2563eb;
  background: #eff6ff;
}
.month-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}
.status-badge {
  font-size: 11px;
  background: #e0e7ff;
  color: #3730a3;
  padding: 2px 7px;
  border-radius: 10px;
}
.meta-line {
  font-size: 11px;
  color: #4b5563;
  margin-top: 2px;
}
.meta-line.ok {
  color: #059669;
}
.meta-line.warn {
  color: #dc2626;
}
.reason-box {
  margin-top: 4px;
  font-size: 11px;
  background: #fef2f2;
  color: #991b1b;
  padding: 4px 6px;
  border-radius: 4px;
}
.action-toolbar {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}
.left-tools,
.right-tools,
.btn-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.action-toolbar h3 {
  margin: 0 6px 0 0;
  font-size: 16px;
}
.alert-box {
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 12px;
  font-size: 13px;
}
.alert-box.error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}
.alert-box.success {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
}
.alert-rows {
  margin: 6px 0 0 18px;
  padding: 0;
}
.table-scroll {
  overflow-x: auto;
  max-height: 68vh;
}
.grid-table {
  border-collapse: collapse;
  font-size: 12px;
  min-width: 100%;
}
.grid-table th,
.grid-table td {
  border: 1px solid #e5e7eb;
  padding: 6px;
  white-space: nowrap;
}
.grid-table th {
  background: #f9fafb;
  position: sticky;
  top: 0;
  z-index: 2;
}
.sum-cell {
  font-weight: 700;
  text-align: right;
  background: #f8fafc;
}
.empty-td {
  text-align: center;
  color: #9ca3af;
  padding: 24px;
}
.mini-input {
  border: 1px solid #d1d5db;
  border-radius: 4px;
  padding: 3px 5px;
  font-size: 12px;
}
.w-floor {
  width: 55px;
}
.w-code {
  width: 72px;
  margin-right: 4px;
}
.w-name {
  width: 95px;
}
.w-num {
  width: 74px;
  text-align: right;
}
.input-ctrl,
.textarea-ctrl {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 6px 10px;
  font-size: 13px;
}
.textarea-ctrl {
  width: 100%;
  box-sizing: border-box;
}
.import-banner {
  margin-bottom: 16px;
  border: 1px solid #93c5fd;
  background: #f8fbff;
}
.banner-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.accent {
  color: #2563eb;
  font-weight: 700;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 6px 12px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-sm {
  padding: 4px 9px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-secondary {
  background: #4f46e5;
  color: #fff;
}
.btn-info {
  background: #0284c7;
  color: #fff;
}
.btn-warning {
  background: #d97706;
  color: #fff;
}
.btn-success {
  background: #059669;
  color: #fff;
}
.btn-danger {
  background: #dc2626;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #2563eb;
  border: 1px solid #2563eb;
}
.btn-ghost {
  background: #f3f4f6;
  color: #374151;
}
.btn-icon {
  background: none;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  cursor: pointer;
}
.link-danger {
  background: none;
  border: none;
  color: #dc2626;
  cursor: pointer;
  text-decoration: underline;
}
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}
.modal-card {
  background: #fff;
  padding: 20px;
  border-radius: 8px;
  width: 420px;
  max-width: 92vw;
}
.field-group {
  margin: 12px 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
}
</style>