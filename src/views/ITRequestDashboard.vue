<template>
  <div class="it-request-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>ITRequest 資訊需求單與統計 Dashboard</h1>
        <p class="dash-sub">完整串接全部 /ITRequest API、Mock 開關與本地假資料</p>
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
      <button type="button" class="banner-x" @click="banner.text = ''">✕</button>
    </div>

    <!-- 統計摘要區 (getStatistic & getStatistic0) -->
    <section class="panel">
      <div class="panel-head">
        <h2>統計資訊 (getStatistic / getStatistic0)</h2>
        <div class="inline-actions">
          <input type="month" v-model="statRange.sale_s_date" />
          <input type="month" v-model="statRange.sale_e_date" />
          <button type="button" class="btn btn-primary" :disabled="loading" @click="loadStatistics">
            查詢統計
          </button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">總需求數 (iMtn_total)</div>
          <div class="kpi-val">{{ statRow.iMtn_total ?? 0 }}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">POS 硬體 (iMtn_h_pos)</div>
          <div class="kpi-val">{{ statRow.iMtn_h_pos ?? 0 }}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">刷卡機 (iMtn_h_creditcard)</div>
          <div class="kpi-val">{{ statRow.iMtn_h_creditcard ?? 0 }}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">其他項目 (iMtn_o)</div>
          <div class="kpi-val">{{ statRow.iMtn_o ?? 0 }}</div>
        </div>
      </div>
    </section>

    <!-- 員工資訊與郵件設定 (getEmployeeByLoginID / getITMail / saveITMail) -->
    <section class="panel grid-2">
      <div>
        <div class="panel-head">
          <h2>登入員工資訊 (getEmployeeByLoginID)</h2>
          <button type="button" class="btn btn-secondary" :disabled="loading" @click="loadEmployee">
            重新載入
          </button>
        </div>
        <div class="info-list">
          <div><strong>帳號：</strong>{{ employee.apply_id || '-' }}</div>
          <div><strong>姓名：</strong>{{ employee.apply_name || '-' }} ({{ employee.code || '-' }})</div>
          <div><strong>部門：</strong>{{ employee.dept_name || '-' }} / {{ employee.title || '-' }}</div>
          <div><strong>IT 身分：</strong>{{ employee.isIT || '-' }}</div>
          <div><strong>一階主管：</strong>{{ employee.apply_dept_manager1 || '-' }}</div>
        </div>
      </div>

      <div>
        <div class="panel-head">
          <h2>資訊郵件設定 (getITMail / saveITMail)</h2>
          <button type="button" class="btn btn-success" :disabled="loading" @click="handleSaveMail">
            儲存郵件設定
          </button>
        </div>
        <div class="form-grid">
          <div class="field">
            <label>一階確認 (itconfirm1)</label>
            <textarea rows="2" v-model="mailForm.itconfirm1"></textarea>
          </div>
          <div class="field">
            <label>二階確認 (itconfirm2)</label>
            <textarea rows="2" v-model="mailForm.itconfirm2"></textarea>
          </div>
          <div class="field field-full">
            <label>收單人員 (itreceive)</label>
            <textarea rows="2" v-model="mailForm.itreceive"></textarea>
          </div>
        </div>
      </div>
    </section>

    <!-- 需求單清單 (getITRequest) -->
    <section class="panel">
      <div class="panel-head">
        <h2>資訊需求單清單 (getITRequest)</h2>
        <div class="inline-actions">
          <input type="text" v-model.trim="listFilter.sKey" placeholder="搜尋單號/簡述/人員" />
          <select v-model="listFilter.status">
            <option value="ALL">全部狀態</option>
            <option value="1">主管確認中</option>
            <option value="5">執行中</option>
            <option value="6">已結案</option>
            <option value="7">主管退回</option>
            <option value="8">IT退回</option>
          </select>
          <button type="button" class="btn btn-primary" :disabled="loading" @click="loadRequests">
            查詢清單
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>單號</th>
              <th>狀態</th>
              <th>申請人</th>
              <th>部門</th>
              <th>需求簡述</th>
              <th>POS</th>
              <th>申請時間</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="requestRows.length === 0">
              <td colspan="8" class="empty-td">無需求單資料</td>
            </tr>
            <tr v-for="row in requestRows" :key="row.request_no">
              <td><span class="mono">{{ row.request_no }}</span></td>
              <td>{{ row.status_name || row.status }}</td>
              <td>{{ row.apply_name || row.apply_id }}</td>
              <td>{{ row.apply_dept || '-' }}</td>
              <td>{{ row.request_brief }}</td>
              <td>{{ row.is_pos || 'N' }}</td>
              <td>{{ row.request_date || '-' }}</td>
              <td>
                <button
                  type="button"
                  class="btn btn-sm btn-secondary"
                  :disabled="loading"
                  @click="selectRequest(row.request_no)"
                >
                  載入明細
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 需求單建立/明細/簽核/備註/上傳 -->
    <section class="panel">
      <div class="panel-head">
        <h2>
          需求單明細與作業 (saveITRequest / getITRequestByNo / doApprove / doReturn / saveITMemo /
          uploadImage / uploadImage1)
        </h2>
        <span class="mono">{{ detailForm.request_no || '新單建立' }}</span>
      </div>

      <div class="form-grid">
        <div class="field">
          <label>單號 (request_no)</label>
          <input type="text" v-model.trim="detailForm.request_no" placeholder="留空則建立新單" />
        </div>
        <div class="field">
          <label>狀態 (status)</label>
          <input type="text" v-model.trim="detailForm.status" />
        </div>
        <div class="field">
          <label>是否 POS (is_pos)</label>
          <select v-model="detailForm.is_pos">
            <option value="N">N</option>
            <option value="Y">Y</option>
          </select>
        </div>
        <div class="field">
          <label>需求簡述 (request_brief)</label>
          <input type="text" v-model.trim="detailForm.request_brief" />
        </div>
        <div class="field field-full">
          <label>需求說明 (request_detail)</label>
          <textarea rows="2" v-model="detailForm.request_detail"></textarea>
        </div>
        <div class="field">
          <label>主檔附件 (a00_file)</label>
          <div class="inline-actions">
            <input type="file" @change="handleUploadMain($event)" />
            <span class="mono">{{ detailForm.a00_file || '無' }}</span>
          </div>
        </div>
        <div class="field">
          <label>副檔附件 (a01_file)</label>
          <div class="inline-actions">
            <input type="file" @change="handleUploadSub($event)" />
            <span class="mono">{{ detailForm.a01_file || '無' }}</span>
          </div>
        </div>
        <div class="field field-full">
          <label>資訊備註 (it_memo)</label>
          <textarea rows="2" v-model="detailForm.it_memo"></textarea>
        </div>
        <div class="field field-full">
          <label>退回原因 (returnReason)</label>
          <input type="text" v-model.trim="detailForm.returnReason" placeholder="駁回時填寫" />
        </div>

        <div class="btn-row">
          <button type="button" class="btn btn-primary" :disabled="loading" @click="handleSaveRequest">
            儲存需求單 (saveITRequest)
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="loading"
            @click="selectRequest(detailForm.request_no)"
          >
            查詢明細 (getITRequestByNo)
          </button>
          <button type="button" class="btn btn-success" :disabled="loading" @click="handleApprove">
            核准 (doApprove)
          </button>
          <button type="button" class="btn btn-danger" :disabled="loading" @click="handleReturn">
            駁回 (doReturn)
          </button>
          <button type="button" class="btn btn-info" :disabled="loading" @click="handleSaveMemo">
            儲存備註 (saveITMemo)
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getStatistic0,
  getStatistic,
  getEmployeeByLoginID,
  saveITRequest,
  getITRequest,
  getITRequestByNo,
  doReturn,
  doApprove,
  saveITMemo,
  getITMail,
  saveITMail,
  uploadImage,
  uploadImage1,
} from '../api/itRequestApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const statRange = reactive({
  sale_s_date: '2026-01',
  sale_e_date: '2026-12',
});
const statRow = ref({});
const employee = ref({});
const requestRows = ref([]);

const listFilter = reactive({
  sKey: '',
  status: 'ALL',
  sSidx: 'request_no',
});

const mailForm = reactive({
  itconfirm1: '',
  itconfirm2: '',
  itreceive: '',
});

const detailForm = reactive({
  request_no: '',
  status: '1',
  is_pos: 'N',
  request_brief: '',
  request_detail: '',
  it_memo: '',
  returnReason: '',
  a00_file: '',
  a01_file: '',
  a02_file: '',
  a03_file: '',
  apply_id: 'davidchung',
  apply_name: '鍾大衛',
  apply_dept: '數位研發部',
  apply_dept_manager1: '',
  apply_dept_manager1_id: '',
  apply_dept_manager1_email: '',
  apply_dept_manager2: '',
  apply_dept_manager2_id: '',
  apply_dept_manager2_email: '',
});

function showBanner(type, text) {
  banner.value = { type, text };
}

function requireRequestNo(actionLabel) {
  const reqNo = String(detailForm.request_no || '').trim();
  if (!reqNo) {
    showBanner('error', `請先輸入或從清單載入需求單號，再執行「${actionLabel}」`);
    return '';
  }
  return reqNo;
}

async function loadStatistics() {
  const [resMain, resPaged] = await Promise.all([
    getStatistic({ sale_s_date: statRange.sale_s_date, sale_e_date: statRange.sale_e_date }),
    getStatistic0(
      { sale_s_date: statRange.sale_s_date, sale_e_date: statRange.sale_e_date },
      { page: 1, rows: 10 }
    ),
  ]);

  if (resMain?.Success === 'N') {
    throw new Error(resMain.ErrorMessage || '取得統計資訊失敗');
  }
  if (resPaged?.Success === 'N') {
    throw new Error(resPaged.ErrorMessage || '取得分頁統計資訊失敗');
  }

  const rows = resMain?.rows?.length ? resMain.rows : resPaged?.rows || [];
  statRow.value = rows[0] || {};
}

async function loadEmployee() {
  const res = await getEmployeeByLoginID({});
  if (res?.Success === 'Y') {
    employee.value = res;
    if (!detailForm.request_no) {
      detailForm.apply_id = res.apply_id || detailForm.apply_id;
      detailForm.apply_name = res.apply_name || detailForm.apply_name;
      detailForm.apply_dept = res.dept_name || detailForm.apply_dept;
      detailForm.apply_dept_manager1 = res.apply_dept_manager1 || '';
      detailForm.apply_dept_manager1_email = res.apply_dept_manager1_email || '';
      detailForm.apply_dept_manager2 = res.apply_dept_manager2 || '';
      detailForm.apply_dept_manager2_email = res.apply_dept_manager2_email || '';
    }
  } else if (res?.Success === 'N') {
    throw new Error(res.ErrorMessage || '取得員工資訊失敗');
  }
}

async function loadMailConfig() {
  const res = await getITMail({});
  if (res?.Success === 'Y') {
    mailForm.itconfirm1 = res.itconfirm1 || '';
    mailForm.itconfirm2 = res.itconfirm2 || '';
    mailForm.itreceive = res.itreceive || '';
  } else if (res?.Success === 'N') {
    throw new Error(res.ErrorMessage || '取得資訊郵件設定失敗');
  }
}

async function loadRequests() {
  const res = await getITRequest(
    { sKey: listFilter.sKey, status: listFilter.status, sSidx: listFilter.sSidx },
    { page: 1, rows: 100 }
  );
  if (res?.Success === 'Y') {
    requestRows.value = Array.isArray(res.rows) ? res.rows : [];
  } else if (res?.Success === 'N') {
    throw new Error(res.ErrorMessage || '查詢需求單清單失敗');
  }
}

async function selectRequest(requestNo) {
  const targetNo = String(requestNo || '').trim();
  if (!targetNo) {
    showBanner('error', '請先輸入或選擇需求單號');
    return;
  }
  loading.value = true;
  try {
    const res = await getITRequestByNo({ request_no: targetNo });
    if (res?.Success === 'Y') {
      Object.assign(detailForm, {
        request_no: res.request_no || targetNo,
        status: res.status || '1',
        is_pos: res.is_pos || 'N',
        request_brief: res.request_brief || '',
        request_detail: res.request_detail || '',
        it_memo: res.it_memo || '',
        returnReason: res.reject_dept_manager_reason || res.reject_it_reason || '',
        a00_file: res.a00_file || '',
        a01_file: res.a01_file || '',
        a02_file: res.a02_file || '',
        a03_file: res.a03_file || '',
        apply_id: res.apply_id || employee.value.apply_id || 'davidchung',
        apply_name: res.apply_name || employee.value.apply_name || '',
        apply_dept: res.apply_dept || employee.value.dept_name || '',
        apply_dept_manager1: res.apply_dept_manager1 || '',
        apply_dept_manager1_id: res.apply_dept_manager1_id || '',
        apply_dept_manager1_email: res.apply_dept_manager1_email || '',
        apply_dept_manager2: res.apply_dept_manager2 || '',
        apply_dept_manager2_id: res.apply_dept_manager2_id || '',
        apply_dept_manager2_email: res.apply_dept_manager2_email || '',
      });
      showBanner('info', `已載入需求單 ${detailForm.request_no}`);
    } else {
      showBanner('error', res?.ErrorMessage || '載入明細失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '載入明細失敗');
  } finally {
    loading.value = false;
  }
}

async function handleSaveRequest() {
  loading.value = true;
  try {
    const payload = {
      ...detailForm,
      status: detailForm.status || '1',
    };
    const res = await saveITRequest(payload);
    if (res?.Success === 'Y') {
      detailForm.request_no = res.request_no || detailForm.request_no;
      await loadRequests();
      showBanner('success', `需求單已儲存（${detailForm.request_no}）`);
    } else {
      showBanner('error', res?.ErrorMessage || '儲存需求單失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '儲存需求單失敗');
  } finally {
    loading.value = false;
  }
}

async function handleApprove() {
  const reqNo = requireRequestNo('核准');
  if (!reqNo) return;
  loading.value = true;
  try {
    const res = await doApprove({ ...detailForm, request_no: reqNo });
    if (res?.Success === 'Y') {
      await loadRequests();
      await selectRequest(reqNo);
      showBanner('success', `需求單 ${reqNo} 已核准`);
    } else {
      showBanner('error', res?.ErrorMessage || '核准失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '核准失敗');
  } finally {
    loading.value = false;
  }
}

async function handleReturn() {
  const reqNo = requireRequestNo('駁回');
  if (!reqNo) return;
  loading.value = true;
  try {
    const res = await doReturn({ ...detailForm, request_no: reqNo });
    if (res?.Success === 'Y') {
      await loadRequests();
      await selectRequest(reqNo);
      showBanner('success', `需求單 ${reqNo} 已駁回`);
    } else {
      showBanner('error', res?.ErrorMessage || '駁回失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '駁回失敗');
  } finally {
    loading.value = false;
  }
}

async function handleSaveMemo() {
  const reqNo = requireRequestNo('儲存備註');
  if (!reqNo) return;
  loading.value = true;
  try {
    const res = await saveITMemo({
      request_no: reqNo,
      it_memo: detailForm.it_memo || '',
      a02_file: detailForm.a02_file || '',
      a03_file: detailForm.a03_file || '',
    });
    if (res?.Success === 'Y') {
      await loadRequests();
      showBanner('success', '資訊備註已儲存');
    } else {
      showBanner('error', res?.ErrorMessage || '儲存備註失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '儲存備註失敗');
  } finally {
    loading.value = false;
  }
}

async function handleSaveMail() {
  loading.value = true;
  try {
    const res = await saveITMail({ ...mailForm });
    if (res?.Success === 'Y') {
      showBanner('success', '資訊郵件設定已儲存');
    } else {
      showBanner('error', res?.ErrorMessage || '儲存郵件設定失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '儲存郵件設定失敗');
  } finally {
    loading.value = false;
  }
}

async function handleUploadMain(event) {
  const inputEl = event.target;
  const file = inputEl.files?.[0];
  if (!file) return;
  loading.value = true;
  try {
    const res = await uploadImage(file);
    if (res?.Success === 'Y') {
      detailForm.a00_file = res.FileName || '';
      showBanner('success', `主檔上傳成功：${detailForm.a00_file}`);
    } else {
      showBanner('error', res?.ErrorMessage || '主檔上傳失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '主檔上傳失敗');
  } finally {
    inputEl.value = '';
    loading.value = false;
  }
}

async function handleUploadSub(event) {
  const inputEl = event.target;
  const file = inputEl.files?.[0];
  if (!file) return;
  loading.value = true;
  try {
    const res = await uploadImage1(file);
    if (res?.Success === 'Y') {
      detailForm.a01_file = res.FileName || '';
      showBanner('success', `副檔上傳成功：${detailForm.a01_file}`);
    } else {
      showBanner('error', res?.ErrorMessage || '副檔上傳失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '副檔上傳失敗');
  } finally {
    inputEl.value = '';
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadAll();
}

async function loadAll() {
  loading.value = true;
  banner.value.text = '';
  try {
    await Promise.all([loadStatistics(), loadEmployee(), loadMailConfig(), loadRequests()]);
  } catch (err) {
    showBanner('error', err.message || '載入 ITRequest 資料失敗');
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadAll();
});
</script>

<style scoped>
.it-request-dashboard-view {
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

.dash-header h1 { margin: 0; font-size: 21px; font-weight: 700; }
.dash-sub { margin: 4px 0 0; font-size: 13px; color: #6b7280; }

.mock-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-tag { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
.mode-tag.is-mock { background: #fef3c7; color: #92400e; }
.mode-tag.is-live { background: #dcfce7; color: #166534; }

.switch-label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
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
.banner-x { background: none; border: none; cursor: pointer; color: inherit; }

.panel {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.panel-head h2 { margin: 0; font-size: 15px; font-weight: 700; }

.inline-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

.kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }
.kpi-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
.kpi-label { font-size: 12px; color: #64748b; }
.kpi-val { font-size: 24px; font-weight: 700; margin-top: 4px; }

.info-list { display: flex; flex-direction: column; gap: 6px; font-size: 13px; }

.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field-full { grid-column: 1 / -1; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input,
.field select,
.field textarea {
  padding: 8px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}
.field textarea { resize: vertical; }

.btn-row { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 8px; }
.btn { height: 34px; padding: 0 12px; border: none; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; }
.btn-sm { height: 28px; padding: 0 8px; font-size: 12px; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #4b5563; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }
.btn-info { background: #0284c7; color: #fff; }

.table-wrap { overflow-x: auto; }
.tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
.tbl th, .tbl td { padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: left; }
.tbl th { background: #f9fafb; font-weight: 600; color: #374151; white-space: nowrap; }

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}

.empty-td { text-align: center !important; padding: 20px !important; color: #6b7280; }
</style>