<template>
  <div class="budget-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>Budget 預算管理 Dashboard</h1>
        <p class="dash-sub">完整實作 15 支 /Budget API、Mock 開關與本地假資料</p>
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

    <!-- 預算月份與審核/重算/清理操作 -->
    <section class="panel">
      <div class="controls-grid">
        <div class="field">
          <label for="bMonthSelect">預算月份 (b_month)</label>
          <select id="bMonthSelect" v-model="selectedMonth" @change="loadDetails">
            <option value="">全部月份</option>
            <option
              v-for="h in headerRows"
              :key="h.b_month"
              :value="h.b_month"
            >
              {{ h.b_month }}（{{ h.status }}）
            </option>
          </select>
        </div>

        <div class="field">
          <label for="reviewAction">審核動作 (submit)</label>
          <select id="reviewAction" v-model="reviewAction">
            <option value="Yes">核准 (Yes)</option>
            <option value="No">退回 (No)</option>
          </select>
        </div>

        <div class="field">
          <label for="returnReasonInput">退回原因 (returnReason)</label>
          <input
            id="returnReasonInput"
            type="text"
            v-model.trim="returnReason"
            placeholder="退回時填寫原因"
          />
        </div>

        <div class="btn-group">
          <button class="btn btn-primary" :disabled="loading" @click="loadAll">
            {{ loading ? '處理中...' : '重新載入' }}
          </button>
          <button class="btn btn-info" :disabled="loading" @click="onUpdateFloor">
            更新樓層 (updateFloor)
          </button>
          <button class="btn btn-warning" :disabled="loading" @click="onIsCompletion">
            檢查完成 (isCompletion)
          </button>
          <button class="btn btn-success" :disabled="loading" @click="onSubmitBudget">
            提交審核 (submit)
          </button>
          <button class="btn btn-primary" :disabled="loading" @click="onReCalc">
            重新計算 (reCalc)
          </button>
          <button class="btn btn-danger-outline" :disabled="loading" @click="onDeleteZero">
            清除零預算 (delete0)
          </button>
        </div>
      </div>
    </section>

    <!-- 預算參數設定 (getBGParam / saveBGParam) -->
    <section class="panel">
      <div class="panel-head">
        <h2>預算通知參數設定 (GET /Budget/getBGParam & POST /Budget/saveBGParam)</h2>
        <button class="btn btn-primary" :disabled="loading" @click="onSaveBGParam">
          儲存參數 (saveBGParam)
        </button>
      </div>
      <div class="param-grid">
        <div class="field">
          <label for="bgApply">申請通知收件人 (BudgetApply / budget_apply)</label>
          <textarea id="bgApply" v-model="budgetApply" rows="2"></textarea>
        </div>
        <div class="field">
          <label for="bgApprove">核准副本收件人 (BudgetApprove / budget_approve_cc)</label>
          <textarea id="bgApprove" v-model="budgetApproveCc" rows="2"></textarea>
        </div>
      </div>
    </section>

    <!-- 預算表頭清單 (getBudgetHeader) -->
    <section class="panel">
      <div class="panel-head">
        <h2>預算表頭清單 (GET /Budget/getBudgetHeader)</h2>
        <span class="badge">共 {{ headerRows.length }} 筆</span>
      </div>
      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>預算月份</th>
              <th>狀態</th>
              <th>申請人員</th>
              <th>申請時間</th>
              <th>核准人員</th>
              <th>核准時間</th>
              <th>退回人員</th>
              <th>退回時間</th>
              <th>退回原因</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="headerRows.length === 0">
              <td colspan="9" class="empty-td">無預算表頭資料</td>
            </tr>
            <tr v-for="h in headerRows" :key="h.b_month">
              <td><span class="mono">{{ h.b_month }}</span></td>
              <td>{{ h.status || '-' }}</td>
              <td>{{ h.access_id || '-' }}</td>
              <td>{{ h.access_date || '-' }}</td>
              <td>{{ h.approve_id || '-' }}</td>
              <td>{{ h.approve_date || '-' }}</td>
              <td>{{ h.reject_id || '-' }}</td>
              <td>{{ h.reject_date || '-' }}</td>
              <td>{{ h.reason || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Excel 上傳與預覽 (uploadExcel) -->
    <section class="panel">
      <div class="panel-head">
        <h2>預算 Excel 上傳 (POST /Budget/uploadExcel)</h2>
        <span class="badge">預覽 {{ uploadRows.length }} 筆</span>
      </div>
      <div class="excel-bar">
        <input
          ref="fileInputRef"
          type="file"
          accept=".xlsx,.xls,.csv"
          @change="onFileChange"
        />
        <span class="file-txt">{{ pickedFile ? pickedFile.name : '尚未選擇檔案' }}</span>
        <button class="btn btn-primary" :disabled="loading || !pickedFile" @click="onUploadExcel">
          上傳解析 (uploadExcel)
        </button>
        <button
          v-if="uploadRows.length > 0"
          class="btn btn-success"
          :disabled="loading"
          @click="appendUploadedToDetails"
        >
          帶入明細列表
        </button>
        <button
          v-if="pickedFile || uploadRows.length > 0"
          class="btn btn-secondary"
          @click="clearUpload"
        >
          清除
        </button>
      </div>
    </section>

    <!-- 預算明細資料 (getBudgetDetail / save / delete) -->
    <section class="panel">
      <div class="panel-head">
        <h2>預算明細資料 (POST /Budget/getBudgetDetail / save / delete)</h2>
        <div class="head-btns">
          <span class="badge">共 {{ detailRows.length }} 筆</span>
          <button
            class="btn btn-success"
            :disabled="loading || detailRows.length === 0"
            @click="onSaveBudgetData"
          >
            儲存預算資料 (save)
          </button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>月份</th>
              <th>樓層</th>
              <th>部門代號</th>
              <th>部門名稱</th>
              <th>櫃位代號</th>
              <th>櫃位名稱</th>
              <th>機構</th>
              <th>b_01</th>
              <th>b_15</th>
              <th>b_31</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="detailRows.length === 0">
              <td colspan="11" class="empty-td">無預算明細資料</td>
            </tr>
            <tr
              v-for="(row, idx) in detailRows"
              :key="`${row.b_month}-${row.dept_id}-${row.counter_id}-${idx}`"
            >
              <td><span class="mono">{{ row.b_month }}</span></td>
              <td><input class="cell-in sm" type="text" v-model="row.floor" /></td>
              <td>{{ row.dept_id }}</td>
              <td>{{ row.dept_name }}</td>
              <td>{{ row.counter_id }}</td>
              <td>{{ row.counter_name }}</td>
              <td>{{ row.org_name || '-' }}</td>
              <td><input class="cell-in num" type="number" v-model.number="row.b_01" /></td>
              <td><input class="cell-in num" type="number" v-model.number="row.b_15" /></td>
              <td><input class="cell-in num" type="number" v-model.number="row.b_31" /></td>
              <td>
                <button class="btn-xs btn-del" :disabled="loading" @click="onDeleteDetail(row)">
                  刪除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 例外專櫃管理 (getExceptCounter / addExceptCounter / delExceptCounter) -->
    <section class="panel">
      <div class="panel-head">
        <h2>例外專櫃管理 (getExceptCounter / addExceptCounter / delExceptCounter)</h2>
        <span class="badge">共 {{ exceptCounterRows.length }} 筆</span>
      </div>
      <div class="except-bar">
        <input
          type="text"
          class="txt-in"
          v-model.trim="newCounterId"
          placeholder="輸入櫃位編號（例如 C903）"
        />
        <button class="btn btn-primary" :disabled="loading" @click="onAddExceptCounter">
          新增例外專櫃 (addExceptCounter)
        </button>
        <button class="btn btn-secondary" :disabled="loading" @click="loadExceptCounters">
          重新查詢 (getExceptCounter)
        </button>
      </div>
      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>櫃位編號</th>
              <th>櫃位名稱</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="exceptCounterRows.length === 0">
              <td colspan="3" class="empty-td">無例外專櫃資料</td>
            </tr>
            <tr v-for="item in exceptCounterRows" :key="item.counter_id">
              <td><span class="mono">{{ item.counter_id }}</span></td>
              <td>{{ item.counter_name }}</td>
              <td>
                <button
                  class="btn-xs btn-del"
                  :disabled="loading"
                  @click="onDelExceptCounter(item.counter_id)"
                >
                  刪除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getBGParam,
  saveBGParam,
  getBudgetHeader,
  getBudgetDetail,
  uploadExcel,
  saveBudgetData,
  updateFloor,
  submitBudget,
  deleteBudgetDetail,
  deleteZeroBudget,
  getExceptCounter,
  addExceptCounter,
  delExceptCounter,
  isCompletion,
  reCalc,
} from '../api/budgetApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const headerRows = ref([]);
const selectedMonth = ref('');
const detailRows = ref([]);
const exceptCounterRows = ref([]);

const budgetApply = ref('');
const budgetApproveCc = ref('');

const reviewAction = ref('Yes');
const returnReason = ref('');
const newCounterId = ref('');

const fileInputRef = ref(null);
const pickedFile = ref(null);
const uploadRows = ref([]);

function showBanner(type, text) {
  banner.value = { type, text };
}

async function loadParams() {
  const res = await getBGParam();
  if (res?.Success === 'Y') {
    budgetApply.value = res.BudgetApply || '';
    budgetApproveCc.value = res.BudgetApprove || '';
  }
}

async function loadHeaders() {
  const res = await getBudgetHeader();
  if (res?.Success === 'Y' && Array.isArray(res.rows)) {
    headerRows.value = res.rows;
    if (!selectedMonth.value && res.rows.length > 0) {
      selectedMonth.value = res.rows[0].b_month || '';
    }
  }
}

async function loadDetails() {
  const res = await getBudgetDetail({
    b_month: selectedMonth.value,
    sidx: 'counter_id',
    sord: 'ASC',
  });
  if (res?.Success === 'Y') {
    detailRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadExceptCounters() {
  const res = await getExceptCounter({ counter_id: '' });
  if (res?.Success === 'Y') {
    exceptCounterRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadAll() {
  loading.value = true;
  banner.value.text = '';
  try {
    await Promise.all([loadParams(), loadHeaders(), loadExceptCounters()]);
    await loadDetails();
  } catch (err) {
    showBanner('error', err.message || '載入預算資料失敗');
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadAll();
}

async function onSaveBGParam() {
  loading.value = true;
  try {
    const res = await saveBGParam({
      budget_apply: budgetApply.value,
      budget_approve_cc: budgetApproveCc.value,
    });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '預算參數已儲存');
    } else {
      showBanner('error', res?.ErrorMessage || '儲存預算參數失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

function onFileChange(e) {
  pickedFile.value = e?.target?.files?.[0] || null;
  uploadRows.value = [];
}

function clearUpload() {
  pickedFile.value = null;
  uploadRows.value = [];
  if (fileInputRef.value) fileInputRef.value.value = '';
}

async function onUploadExcel() {
  if (!pickedFile.value) return;
  loading.value = true;
  try {
    const res = await uploadExcel(pickedFile.value, selectedMonth.value || '202612');
    if (res?.Success === 'Y') {
      uploadRows.value = Array.isArray(res.rows) ? res.rows : [];
      showBanner('success', `已解析 ${res.FileName || pickedFile.value.name}（${uploadRows.value.length} 筆）`);
    } else {
      showBanner('error', res?.ErrorMessage || 'Excel 上傳失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

function appendUploadedToDetails() {
  if (!uploadRows.value.length) return;
  detailRows.value = [...uploadRows.value, ...detailRows.value];
  showBanner('info', `已將 ${uploadRows.value.length} 筆匯入資料帶入明細列表`);
}

async function onSaveBudgetData() {
  loading.value = true;
  try {
    const targetMonth = selectedMonth.value || detailRows.value[0]?.b_month || '202612';
    const res = await saveBudgetData({
      b_month: targetMonth,
      budget_data: detailRows.value,
    });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '預算資料儲存成功');
      await loadHeaders();
    } else {
      showBanner('error', res?.ErrorMessage || '儲存預算資料失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onUpdateFloor() {
  loading.value = true;
  try {
    const res = await updateFloor({ b_month: selectedMonth.value || '202612' });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '樓層更新成功');
      await loadDetails();
    } else {
      showBanner('error', res?.ErrorMessage || '樓層更新失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onIsCompletion() {
  loading.value = true;
  try {
    const res = await isCompletion({ b_month: selectedMonth.value || '202612' });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '預算完成狀態檢查通過');
      await loadHeaders();
    } else {
      showBanner('error', res?.ErrorMessage || '預算尚未完成');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onSubmitBudget() {
  loading.value = true;
  try {
    const res = await submitBudget({
      b_month: selectedMonth.value || '202612',
      action: reviewAction.value,
      returnReason: returnReason.value,
    });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '預算審核處理完成');
      await loadHeaders();
    } else {
      showBanner('error', res?.ErrorMessage || '預算審核失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onReCalc() {
  loading.value = true;
  try {
    const res = await reCalc({ b_month: selectedMonth.value || '202612' });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '重新計算預算完成');
      await Promise.all([loadHeaders(), loadDetails()]);
    } else {
      showBanner('error', res?.ErrorMessage || '重新計算失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onDeleteZero() {
  loading.value = true;
  try {
    const res = await deleteZeroBudget({ b_month: selectedMonth.value || '202612' });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '已清除預算為 0 的資料');
      await loadDetails();
    } else {
      showBanner('error', res?.ErrorMessage || '清除零預算失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onDeleteDetail(row) {
  loading.value = true;
  try {
    const res = await deleteBudgetDetail({
      b_month: row.b_month || selectedMonth.value,
      dept_id: row.dept_id,
      counter_id: row.counter_id,
    });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '單筆預算已刪除');
      await loadDetails();
    } else {
      showBanner('error', res?.ErrorMessage || '刪除單筆預算失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onAddExceptCounter() {
  if (!newCounterId.value) return;
  loading.value = true;
  try {
    const res = await addExceptCounter({ counter_id: newCounterId.value });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || `已新增例外專櫃 ${newCounterId.value}`);
      newCounterId.value = '';
      await loadExceptCounters();
    } else {
      showBanner('error', res?.ErrorMessage || '新增例外專櫃失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onDelExceptCounter(counterId) {
  loading.value = true;
  try {
    const res = await delExceptCounter({ counter_id: counterId });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || `已刪除例外專櫃 ${counterId}`);
      await loadExceptCounters();
    } else {
      showBanner('error', res?.ErrorMessage || '刪除例外專櫃失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadAll();
});
</script>

<style scoped>
.budget-dashboard-view {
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

.head-btns {
  display: flex;
  align-items: center;
  gap: 8px;
}

.badge {
  font-size: 12px;
  font-weight: 600;
  background: #f3f4f6;
  color: #374151;
  padding: 4px 10px;
  border-radius: 999px;
}

.controls-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  align-items: end;
}

.param-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.field select,
.field input,
.field textarea {
  padding: 8px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.field select,
.field input {
  height: 36px;
  padding: 0 10px;
}

.btn-group {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.excel-bar,
.except-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.file-txt {
  font-size: 12px;
  color: #4b5563;
}

.txt-in {
  height: 34px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
}

.mt-12 { margin-top: 12px; }

.btn {
  height: 34px;
  padding: 0 12px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-warning { background: #d97706; color: #fff; }
.btn-info { background: #0284c7; color: #fff; }
.btn-secondary { background: #e5e7eb; color: #374151; }
.btn-danger-outline {
  background: #fff;
  color: #dc2626;
  border: 1px solid #fca5a5;
}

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

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}

.cell-in {
  height: 30px;
  padding: 0 6px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
}

.cell-in.sm { width: 64px; }
.cell-in.num { width: 92px; }

.btn-xs {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-del { background: #fee2e2; color: #991b1b; }

.empty-td {
  text-align: center !important;
  padding: 20px !important;
  color: #6b7280;
}
</style>