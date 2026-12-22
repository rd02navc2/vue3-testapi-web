<template>
  <div class="mkt-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>MKTRequest 行銷需求單 Dashboard</h1>
        <p class="dash-sub">完整串接全部 10 支 /MKTRequest API、Mock 開關與本地假資料</p>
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

    <!-- 1. 登入員工資訊 -->
    <section class="panel">
      <div class="panel-head">
        <h2>申請人與簽核主管 (getEmployeeByLoginID)</h2>
        <button type="button" class="btn btn-secondary btn-sm" :disabled="loading" @click="loadEmployee">
          重新載入員工資料
        </button>
      </div>
      <div class="grid-4">
        <div class="kv"><strong>申請人：</strong>{{ employee.apply_name || '-' }} ({{ employee.apply_id || '-' }})</div>
        <div class="kv"><strong>部門/職稱：</strong>{{ employee.dept_name || '-' }} / {{ employee.title || '-' }}</div>
        <div class="kv"><strong>主管 1：</strong>{{ employee.apply_dept_manager1 || '-' }}</div>
        <div class="kv"><strong>主管 2：</strong>{{ employee.apply_dept_manager2 || '-' }}</div>
      </div>
    </section>

    <!-- 2, 9, 10. 新增需求單 + 主/副圖上傳 -->
    <section class="panel">
      <div class="panel-head">
        <h2>新增行銷需求單與附件上傳 (saveMKTRequest / uploadImage / uploadImage1)</h2>
        <button type="button" class="btn btn-primary" :disabled="loading" @click="handleSaveRequest">
          送出需求單
        </button>
      </div>
      <div class="grid-3">
        <label class="field">
          <span>申請項目 (select_item)</span>
          <select v-model="createForm.select_item">
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
          </select>
        </label>
        <label class="field">
          <span>是否需設計 (is_design)</span>
          <select v-model="createForm.is_design">
            <option value="Y">Y</option>
            <option value="N">N</option>
          </select>
        </label>
        <label class="field">
          <span>預計宣傳日</span>
          <input type="date" v-model="createForm.expect_promote_date" />
        </label>
        <label class="field">
          <span>宣傳活動名稱</span>
          <input type="text" v-model.trim="createForm.promote_activity" placeholder="請輸入活動名稱" />
        </label>
        <label class="field">
          <span>文案內容</span>
          <input type="text" v-model.trim="createForm.copywriting" placeholder="請輸入文案" />
        </label>
        <label class="field">
          <span>專櫃名稱</span>
          <input type="text" v-model.trim="createForm.counter_name" placeholder="請輸入專櫃" />
        </label>
      </div>

      <div class="inline-actions mt-12">
        <label class="file-btn">
          主圖上傳 (uploadImage)
          <input type="file" @change="handleUploadMain" />
        </label>
        <span class="mono">{{ createForm.a00_file || '尚未上傳主圖' }}</span>

        <label class="file-btn">
          副圖/附件上傳 (uploadImage1)
          <input type="file" @change="handleUploadSub" />
        </label>
        <span class="mono">{{ createForm.a01_file || '尚未上傳副圖' }}</span>
      </div>
    </section>

    <!-- 3, 4, 5, 6. 清單查詢、明細、簽核與退回 -->
    <section class="panel">
      <div class="panel-head">
        <h2>行銷需求單清單 (getMKTRequest)</h2>
        <div class="inline-actions">
          <input type="text" v-model.trim="listFilter.sKey" placeholder="搜尋單號/活動" />
          <select v-model="listFilter.status">
            <option value="">全部狀態</option>
            <option value="1">1 - 主管簽核中</option>
            <option value="2">2 - 企劃/設計確認中</option>
            <option value="6">6 - 簽核已完成</option>
            <option value="7">7 - 主管退回</option>
          </select>
          <button type="button" class="btn btn-primary btn-sm" :disabled="loading" @click="loadRequests">
            查詢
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
              <th>宣傳活動</th>
              <th>附件</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="requestRows.length === 0">
              <td colspan="7" class="empty-td">無需求單資料</td>
            </tr>
            <tr v-for="row in requestRows" :key="row.request_no">
              <td><span class="mono">{{ row.request_no }}</span></td>
              <td>{{ row.status_name }} ({{ row.status }})</td>
              <td>{{ row.apply_name }}</td>
              <td>{{ row.apply_dept }}</td>
              <td>{{ row.promote_activity }}</td>
              <td>{{ row.is_attachment }}</td>
              <td>
                <button type="button" class="btn btn-secondary btn-sm" @click="handleSelectDetail(row.request_no)">
                  查看/簽核
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="selectedDetail.request_no" class="detail-box mt-12">
        <div class="panel-head">
          <h3>單號明細：{{ selectedDetail.request_no }} (getMKTRequestByNo)</h3>
          <div class="inline-actions">
            <input type="text" v-model.trim="approveDesc" placeholder="簽核備註" />
            <button type="button" class="btn btn-success btn-sm" @click="handleApprove">
              審核通過 (doApprove)
            </button>
            <input type="text" v-model.trim="returnReason" placeholder="退回原因" />
            <button type="button" class="btn btn-danger btn-sm" @click="handleReturn">
              退回 (doReturn)
            </button>
          </div>
        </div>
        <div class="grid-3">
          <div class="kv"><strong>活動：</strong>{{ selectedDetail.promote_activity || '-' }}</div>
          <div class="kv"><strong>項目：</strong>{{ selectedDetail.select_item || '-' }}</div>
          <div class="kv"><strong>文案：</strong>{{ selectedDetail.copywriting || '-' }}</div>
        </div>
      </div>
    </section>

    <!-- 7, 8. 行銷審核信箱設定 -->
    <section class="panel">
      <div class="panel-head">
        <h2>行銷審核信箱設定 (getMKTMail / saveMKTMail)</h2>
        <div class="inline-actions">
          <button type="button" class="btn btn-secondary btn-sm" @click="loadMailConfig">重新載入</button>
          <button type="button" class="btn btn-primary btn-sm" @click="handleSaveMailConfig">儲存信箱</button>
        </div>
      </div>
      <div class="grid-3">
        <label class="field">
          <span>MKT_PlanA</span>
          <textarea rows="2" v-model="mailForm.mkt_plan_a_email"></textarea>
        </label>
        <label class="field">
          <span>MKT_PlanB</span>
          <textarea rows="2" v-model="mailForm.mkt_plan_b_email"></textarea>
        </label>
        <label class="field">
          <span>MKT_PlanC</span>
          <textarea rows="2" v-model="mailForm.mkt_plan_c_email"></textarea>
        </label>
        <label class="field">
          <span>MKT_Design</span>
          <textarea rows="2" v-model="mailForm.mkt_design_email"></textarea>
        </label>
        <label class="field">
          <span>MKT_Manager</span>
          <textarea rows="2" v-model="mailForm.mkt_manager_email"></textarea>
        </label>
        <label class="field">
          <span>VicePresident</span>
          <textarea rows="2" v-model="mailForm.vp_email"></textarea>
        </label>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getEmployeeByLoginID,
  saveMKTRequest,
  getMKTRequest,
  getMKTRequestByNo,
  doApprove,
  doReturn,
  getMKTMail,
  saveMKTMail,
  uploadImage,
  uploadImage1,
} from '../api/mktRequestApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const employee = ref({});
const requestRows = ref([]);
const selectedDetail = ref({});
const approveDesc = ref('同意放行');
const returnReason = ref('');

const listFilter = reactive({
  sKey: '',
  status: '',
});

const createForm = reactive({
  select_item: 'A',
  is_design: 'Y',
  status: '1',
  expect_promote_date: '2026-12-28',
  promote_activity: '',
  copywriting: '',
  counter_name: '',
  a00_file: '',
  a01_file: '',
});

const mailForm = reactive({
  mkt_plan_a_email: '',
  mkt_plan_b_email: '',
  mkt_plan_c_email: '',
  mkt_design_email: '',
  mkt_manager_email: '',
  vp_email: '',
});

function showBanner(type, text) {
  banner.value = { type, text };
}

async function loadEmployee() {
  const res = await getEmployeeByLoginID({});
  if (res?.Success === 'Y') {
    employee.value = res;
  }
}

async function loadRequests() {
  const res = await getMKTRequest({ ...listFilter }, { page: 1, rows: 20 });
  if (res?.Success === 'Y') {
    requestRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function handleSelectDetail(requestNo) {
  const res = await getMKTRequestByNo({ request_no: requestNo });
  if (res?.Success === 'Y') {
    selectedDetail.value = res;
  } else {
    showBanner('error', res?.Message || '查詢明細失敗');
  }
}

async function handleUploadMain(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const res = await uploadImage(file);
  if (res?.Success === 'Y') {
    createForm.a00_file = res.FileName || file.name;
    showBanner('success', `主圖已上傳：${createForm.a00_file}`);
  }
}

async function handleUploadSub(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const res = await uploadImage1(file);
  if (res?.Success === 'Y') {
    createForm.a01_file = res.FileName || file.name;
    showBanner('success', `副圖/附件已上傳：${createForm.a01_file}`);
  }
}

async function handleSaveRequest() {
  loading.value = true;
  try {
    const payload = {
      ...createForm,
      apply_id: employee.value.apply_id || 'davidchung',
      apply_name: employee.value.apply_name || 'David Chung',
      apply_dept: employee.value.dept_name || '數位研發部',
      apply_dept_manager1: employee.value.apply_dept_manager1 || '',
      apply_dept_manager1_email: employee.value.apply_dept_manager1_email || '',
      apply_dept_manager2: employee.value.apply_dept_manager2 || '',
      apply_dept_manager2_email: employee.value.apply_dept_manager2_email || '',
    };
    const res = await saveMKTRequest(payload);
    if (res?.Success === 'Y') {
      await loadRequests();
      showBanner('success', `已建立需求單：${res.request_no}`);
    } else {
      showBanner('error', res?.ErrorMessage || '建立需求單失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function handleApprove() {
  if (!selectedDetail.value.request_no) return;
  const res = await doApprove({
    request_no: selectedDetail.value.request_no,
    status: selectedDetail.value.status || '1',
    select_item: selectedDetail.value.select_item || 'A',
    is_design: selectedDetail.value.is_design || 'N',
    promote_activity: selectedDetail.value.promote_activity || '',
    apply_id: selectedDetail.value.apply_id || '',
    apply_dept_manager1_id: selectedDetail.value.apply_dept_manager1_id || '',
    dept_manager_desc: approveDesc.value,
  });
  if (res?.Success === 'Y') {
    await loadRequests();
    await handleSelectDetail(selectedDetail.value.request_no);
    showBanner('success', `需求單 ${selectedDetail.value.request_no} 審核通過`);
  }
}

async function handleReturn() {
  if (!selectedDetail.value.request_no) return;
  const res = await doReturn({
    request_no: selectedDetail.value.request_no,
    status: selectedDetail.value.status || '1',
    select_item: selectedDetail.value.select_item || 'A',
    is_design: selectedDetail.value.is_design || 'N',
    apply_id: selectedDetail.value.apply_id || '',
    apply_dept_manager1_id: selectedDetail.value.apply_dept_manager1_id || '',
    returnReason: returnReason.value || '請補充說明',
  });
  if (res?.Success === 'Y') {
    await loadRequests();
    await handleSelectDetail(selectedDetail.value.request_no);
    showBanner('info', `需求單 ${selectedDetail.value.request_no} 已退回`);
  }
}

async function loadMailConfig() {
  const res = await getMKTMail({});
  if (res?.Success === 'Y') {
    mailForm.mkt_plan_a_email = res.mkt_plan_a_email || '';
    mailForm.mkt_plan_b_email = res.mkt_plan_b_email || '';
    mailForm.mkt_plan_c_email = res.mkt_plan_c_email || '';
    mailForm.mkt_design_email = res.mkt_design_email || '';
    mailForm.mkt_manager_email = res.mkt_manager_email || '';
    mailForm.vp_email = res.vp_email || '';
  }
}

async function handleSaveMailConfig() {
  const res = await saveMKTMail({ ...mailForm });
  if (res?.Success === 'Y') {
    showBanner('success', '行銷審核信箱已儲存');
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
  try {
    await Promise.all([loadEmployee(), loadRequests(), loadMailConfig()]);
    if (requestRows.value[0]?.request_no) {
      await handleSelectDetail(requestRows.value[0].request_no);
    }
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadAll();
});
</script>

<style scoped>
.mkt-dashboard-view {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dash-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
.dash-header h1 { margin: 0; font-size: 21px; font-weight: 700; }
.dash-sub { margin: 4px 0 0; font-size: 13px; color: #6b7280; }

.mock-box { display: flex; align-items: center; gap: 12px; background: #fff; padding: 8px 14px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.mode-tag { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
.mode-tag.is-mock { background: #fef3c7; color: #92400e; }
.mode-tag.is-live { background: #dcfce7; color: #166534; }

.switch-label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
.switch-label input { display: none; }
.switch-track { position: relative; width: 38px; height: 20px; background: #cbd5e1; border-radius: 999px; transition: 0.2s; }
.switch-track::after { content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; background: #fff; border-radius: 50%; transition: 0.2s; }
.switch-label input:checked + .switch-track { background: #2563eb; }
.switch-label input:checked + .switch-track::after { transform: translateX(18px); }
.switch-text { font-size: 13px; font-weight: 600; }

.banner { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 13px; font-weight: 600; }
.banner.is-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
.banner.is-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.banner.is-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.banner-x { background: none; border: none; cursor: pointer; color: inherit; }

.panel { background: #fff; border-radius: 10px; padding: 16px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06); margin-bottom: 16px; }
.panel-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.panel-head h2, .panel-head h3 { margin: 0; font-size: 15px; font-weight: 700; }

.grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
.grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
.inline-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.mt-12 { margin-top: 12px; }
.kv { font-size: 13px; background: #f8fafc; padding: 8px 10px; border-radius: 6px; border: 1px solid #e2e8f0; }

.field { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: #374151; }
.field input, .field select, .field textarea { padding: 6px 8px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 13px; background: #fff; }
.file-btn { display: inline-flex; align-items: center; height: 32px; padding: 0 10px; border-radius: 6px; background: #e2e8f0; font-size: 12px; font-weight: 600; cursor: pointer; }
.file-btn input { display: none; }

.detail-box { border-top: 1px dashed #cbd5e1; padding-top: 12px; }

.btn { height: 34px; padding: 0 12px; border: none; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; }
.btn-sm { height: 28px; padding: 0 8px; font-size: 12px; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #4b5563; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }

.table-wrap { overflow-x: auto; }
.tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
.tbl th, .tbl td { padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: left; }
.tbl th { background: #f9fafb; font-weight: 600; color: #374151; white-space: nowrap; }

.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12px; font-weight: 600; background: #eef2ff; color: #3730a3; padding: 2px 6px; border-radius: 4px; }
.empty-td { text-align: center !important; padding: 18px !important; color: #6b7280; }
</style>