<template>
  <div class="mkt-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>行銷需求申請與簽核管理 (MKTRequest)</h2>
          <p class="sub">建立行銷需求單、查詢與執行多關卡簽核/退回，並維護各階段通知信箱</p>
        </div>
        <div v-if="empInfo.apply_name" class="emp-badge">
          申請人：<strong>{{ empInfo.apply_name }}</strong>（{{ empInfo.dept_name || '-' }}）
        </div>
      </header>

      <nav class="tabs">
        <button :class="['tab-btn', { active: activeTab === 'list' }]" @click="switchTab('list')">
          需求單列表與簽核
        </button>
        <button :class="['tab-btn', { active: activeTab === 'create' }]" @click="switchTab('create')">
          新增行銷需求單
        </button>
        <button :class="['tab-btn', { active: activeTab === 'mail' }]" @click="switchTab('mail')">
          簽核信箱設定
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 1. 需求單列表與簽核 -->
      <template v-if="activeTab === 'list'">
        <section class="card">
          <form class="filter-bar" @submit.prevent="fetchList(1)">
            <div class="field">
              <label>狀態篩選 (status)</label>
              <select v-model="listFilter.status">
                <option value="">全部狀態</option>
                <option value="1">進行中 (1~5)</option>
                <option value="2">簽核已完成 (6)</option>
                <option value="3">已退回 (7,8,9,A,B)</option>
                <option value="4">待主管簽核 (1)</option>
                <option value="5">待企劃/設計確認 (2)</option>
                <option value="6">待行銷主管簽核 (4)</option>
                <option value="7">待副總經理簽核 (5)</option>
              </select>
            </div>
            <div class="field grow">
              <label>關鍵字搜尋 (單號 / 宣傳活動 / 文案)</label>
              <input v-model.trim="listFilter.sKey" type="text" placeholder="輸入需求單號、活動名稱或文案關鍵字..." />
            </div>
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '查詢中...' : '查詢需求單' }}
            </button>
          </form>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>需求單號</th>
                  <th>狀態</th>
                  <th>申請日期</th>
                  <th>申請人</th>
                  <th>申請部門</th>
                  <th>宣傳活動</th>
                  <th>需設計</th>
                  <th>附件</th>
                  <th>副總核准日</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="listRows.length === 0">
                  <td colspan="10" class="empty-td">查無行銷需求單資料</td>
                </tr>
                <tr v-for="item in listRows" :key="item.request_no" :class="{ selected: detail?.request_no === item.request_no }">
                  <td><strong>{{ item.request_no }}</strong></td>
                  <td><span class="status-tag">{{ item.status_name || item.status }}</span></td>
                  <td>{{ item.request_date || '-' }}</td>
                  <td>{{ item.apply_name || item.apply_id }}</td>
                  <td>{{ item.apply_dept || '-' }}</td>
                  <td class="wrap-col">{{ item.promote_activity || '-' }}</td>
                  <td>{{ item.is_design || 'N' }}</td>
                  <td>{{ item.is_attachment || 'N' }}</td>
                  <td>{{ item.approve_vp_manager_date || '-' }}</td>
                  <td>
                    <button class="btn btn-ghost btn-xs" :disabled="loadingDetail" @click="openDetail(item.request_no)">
                      檢視 / 簽核
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="pager">
            <span>
              第 <strong>{{ paging.page }}</strong> / <strong>{{ Math.max(paging.total, 1) }}</strong> 頁，共 <strong>{{ paging.records }}</strong> 筆
            </span>
            <div class="pager-btns">
              <button class="btn btn-ghost btn-sm" :disabled="loading || paging.page <= 1" @click="fetchList(paging.page - 1)">
                上一頁
              </button>
              <button class="btn btn-ghost btn-sm" :disabled="loading || paging.page >= paging.total" @click="fetchList(paging.page + 1)">
                下一頁
              </button>
            </div>
          </div>
        </section>

        <!-- 單筆明細與簽核操作面板 -->
        <section v-if="detail" class="card detail-card">
          <div class="section-top">
            <div>
              <h3>需求單明細：{{ detail.request_no }} <span class="status-tag">{{ detail.status_name }}</span></h3>
              <p class="sub">申請項目：{{ detail.select_item }}｜申請人：{{ detail.apply_name }}（{{ detail.apply_dept }}）｜預計宣傳：{{ detail.expect_promote_date || '-' }} {{ detail.expect_promote_date_hour ?? '' }}時</p>
            </div>
            <button class="btn btn-ghost btn-sm" @click="detail = null">關閉明細</button>
          </div>

          <div class="kv-grid">
            <div class="kv"><span class="k">宣傳活動</span><span class="v">{{ detail.promote_activity || '-' }}</span></div>
            <div class="kv"><span class="k">專櫃名稱</span><span class="v">{{ detail.counter_name || '-' }}</span></div>
            <div class="kv"><span class="k">部門主管一 / 二</span><span class="v">{{ detail.apply_dept_manager1 || '-' }} / {{ detail.apply_dept_manager2 || '-' }}</span></div>
            <div class="kv"><span class="k">附件檔名 (a00 / a01)</span><span class="v">{{ detail.a00_file || '無' }} / {{ detail.a01_file || '無' }}</span></div>
            <div class="kv" v-if="detail.reject_reason"><span class="k">退回原因</span><span class="v err-text">{{ detail.reject_reason }}（{{ detail.reject_id }} / {{ detail.reject_date }}）</span></div>
          </div>

          <div class="form-stack top-gap">
            <div class="row-2">
              <div class="field">
                <label>文案內容 (copywriting)</label>
                <textarea v-model="approveForm.copywriting" rows="3"></textarea>
              </div>
              <div class="field">
                <label>目前關卡簽核意見</label>
                <textarea v-model="approveForm.stageDesc" rows="3" placeholder="輸入主管 / 企劃 / 設計 / 行銷主管 / 副總簽核意見..."></textarea>
              </div>
            </div>

            <div class="row-2" v-if="detail.status === '2'">
              <div class="field">
                <label>實際宣傳日期 (real_promote_date)</label>
                <input v-model="approveForm.real_promote_date" type="date" />
              </div>
              <div class="field">
                <label>實際宣傳時段 (real_promote_date_hour)</label>
                <input v-model.number="approveForm.real_promote_date_hour" type="number" min="0" max="23" />
              </div>
            </div>

            <div class="field">
              <label>退回原因 (returnReason，退回時必填)</label>
              <input v-model.trim="returnReason" type="text" placeholder="若執行退回，請填寫退回原因..." />
            </div>

            <div class="action-bar">
              <button
                v-if="canApprove(detail.status)"
                type="button"
                class="btn btn-primary"
                :disabled="acting"
                @click="handleApprove"
              >
                {{ acting ? '處理中...' : '簽核通過 (doApprove)' }}
              </button>
              <button
                v-if="canApprove(detail.status)"
                type="button"
                class="btn btn-danger"
                :disabled="acting"
                @click="handleReturn"
              >
                {{ acting ? '處理中...' : '退回單據 (doReturn)' }}
              </button>
            </div>
          </div>
        </section>
      </template>

      <!-- 2. 新增行銷需求單 -->
      <section v-else-if="activeTab === 'create'" class="card">
        <h3>填寫行銷需求申請單 (saveMKTRequest)</h3>
        <form class="form-stack" @submit.prevent="handleCreateRequest">
          <div class="row-4">
            <div class="field">
              <label>申請項目 (select_item) *</label>
              <select v-model="createForm.select_item" required>
                <option value="A">A 方案 (MKT_PlanA)</option>
                <option value="B">B 方案 (MKT_PlanB)</option>
                <option value="C">C 方案 (MKT_PlanC)</option>
              </select>
            </div>
            <div class="field">
              <label>是否需設計 (is_design)</label>
              <select v-model="createForm.is_design">
                <option value="N">否 (N)</option>
                <option value="Y">是 (Y)</option>
              </select>
            </div>
            <div class="field">
              <label>預計宣傳日期 (expect_promote_date)</label>
              <input v-model="createForm.expect_promote_date" type="date" />
            </div>
            <div class="field">
              <label>預計宣傳時段 (0~23)</label>
              <input v-model.number="createForm.expect_promote_date_hour" type="number" min="0" max="23" />
            </div>
          </div>

          <div class="row-3">
            <div class="field">
              <label>申請人帳號 (apply_id) *</label>
              <input v-model.trim="createForm.apply_id" type="text" required />
            </div>
            <div class="field">
              <label>申請人姓名 (apply_name) *</label>
              <input v-model.trim="createForm.apply_name" type="text" required />
            </div>
            <div class="field">
              <label>申請部門 (apply_dept)</label>
              <input v-model.trim="createForm.apply_dept" type="text" />
            </div>
          </div>

          <div class="row-3">
            <div class="field">
              <label>分機 (apply_ext)</label>
              <input v-model.trim="createForm.apply_ext" type="text" />
            </div>
            <div class="field">
              <label>部門主管一 (apply_dept_manager1)</label>
              <input v-model.trim="createForm.apply_dept_manager1" type="text" />
            </div>
            <div class="field">
              <label>部門主管一 Email *</label>
              <input v-model.trim="createForm.apply_dept_manager1_email" type="email" required placeholder="manager@beyondplaza.com.tw" />
            </div>
          </div>

          <div class="row-2">
            <div class="field">
              <label>宣傳活動名稱 (promote_activity) *</label>
              <input v-model.trim="createForm.promote_activity" type="text" required placeholder="請輸入宣傳活動名稱" />
            </div>
            <div class="field">
              <label>專櫃名稱 (counter_name)</label>
              <input v-model.trim="createForm.counter_name" type="text" placeholder="請輸入專櫃名稱" />
            </div>
          </div>

          <div class="field">
            <label>文案內容 (copywriting)</label>
            <textarea v-model="createForm.copywriting" rows="3" placeholder="請輸入行銷文案內容"></textarea>
          </div>

          <!-- 付費與免費管道勾選 -->
          <div class="sub-box">
            <h4>付費與免費行銷管道</h4>
            <div class="checks-row">
              <label><input v-model="createForm.fee_mail" type="checkbox" true-value="Y" false-value="N" /> 電子郵件 (fee_mail)</label>
              <label><input v-model="createForm.fee_sms" type="checkbox" true-value="Y" false-value="N" /> 簡訊 (fee_sms)</label>
              <label><input v-model="createForm.fee_mms" type="checkbox" true-value="Y" false-value="N" /> 多媒體簡訊 (fee_mms)</label>
              <label><input v-model="createForm.fee_line" type="checkbox" true-value="Y" false-value="N" /> LINE 推播 (fee_line)</label>
              <label><input v-model="createForm.free_official" type="checkbox" true-value="Y" false-value="N" /> 官方網站 (free_official)</label>
              <label><input v-model="createForm.free_app_push" type="checkbox" true-value="Y" false-value="N" /> APP 推播 (free_app_push)</label>
              <label><input v-model="createForm.free_fb_post" type="checkbox" true-value="Y" false-value="N" /> FB 貼文 (free_fb_post)</label>
              <label><input v-model="createForm.free_ig_post" type="checkbox" true-value="Y" false-value="N" /> IG 貼文 (free_ig_post)</label>
            </div>
          </div>

          <!-- 附件上傳 (a00_file / a01_file) -->
          <div class="row-2">
            <div class="field">
              <label>附件一 (a00_file) — {{ createForm.a00_file || '尚未上傳' }}</label>
              <input type="file" :disabled="uploading" @change="(e) => handleFileUpload(e, 'a00_file')" />
            </div>
            <div class="field">
              <label>附件二 (a01_file) — {{ createForm.a01_file || '尚未上傳' }}</label>
              <input type="file" :disabled="uploading" @change="(e) => handleFileUpload(e, 'a01_file')" />
            </div>
          </div>

          <div>
            <button type="submit" class="btn btn-primary" :disabled="acting || uploading">
              {{ acting ? '送出中...' : '送出行銷需求單' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 3. 簽核信箱設定 -->
      <section v-else class="card">
        <h3>簽核階段通知信箱設定 (getMKTMail / saveMKTMail)</h3>
        <p class="sub bottom-gap">每行填入一組 Email，儲存時系統會自動以分號（;）串接寫入後端</p>
        <form class="form-stack" @submit.prevent="handleSaveMail">
          <div class="row-3">
            <div class="field">
              <label>企劃 A 方案 (mkt_plan_a_email)</label>
              <textarea v-model="mailForm.mkt_plan_a_email" rows="4"></textarea>
            </div>
            <div class="field">
              <label>企劃 B 方案 (mkt_plan_b_email)</label>
              <textarea v-model="mailForm.mkt_plan_b_email" rows="4"></textarea>
            </div>
            <div class="field">
              <label>企劃 C 方案 (mkt_plan_c_email)</label>
              <textarea v-model="mailForm.mkt_plan_c_email" rows="4"></textarea>
            </div>
          </div>
          <div class="row-3">
            <div class="field">
              <label>設計單位 (mkt_design_email)</label>
              <textarea v-model="mailForm.mkt_design_email" rows="4"></textarea>
            </div>
            <div class="field">
              <label>行銷主管 (mkt_manager_email)</label>
              <textarea v-model="mailForm.mkt_manager_email" rows="4"></textarea>
            </div>
            <div class="field">
              <label>副總經理 (vp_email)</label>
              <textarea v-model="mailForm.vp_email" rows="4"></textarea>
            </div>
          </div>
          <div>
            <button type="submit" class="btn btn-primary" :disabled="acting">
              {{ acting ? '儲存中...' : '儲存信箱設定' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { mktRequestApi } from '@/api/mktRequestApi';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('list');
const loading = ref(false);
const loadingDetail = ref(false);
const acting = ref(false);
const uploading = ref(false);
const feedback = reactive({ ok: true, msg: '' });

const empInfo = reactive({
  apply_id: '',
  apply_name: '',
  dept_name: '',
  title: '',
  email: '',
  apply_dept_manager1: '',
  apply_dept_manager1_email: '',
  apply_dept_manager2: '',
  apply_dept_manager2_email: '',
});

// 列表與分頁
const listFilter = reactive({ sKey: '', status: '' });
const paging = reactive({ page: 1, rows: 15, total: 1, records: 0 });
const listRows = ref([]);

// 單筆明細與簽核
const detail = ref(null);
const returnReason = ref('');
const approveForm = reactive({
  copywriting: '',
  stageDesc: '',
  real_promote_date: todayStr,
  real_promote_date_hour: 9,
});

// 新增表單
const createForm = reactive({
  status: '1',
  select_item: 'A',
  is_design: 'N',
  expect_promote_date: todayStr,
  expect_promote_date_hour: 9,
  apply_id: '',
  apply_name: '',
  apply_dept: '',
  apply_ext: '',
  apply_dept_manager1: '',
  apply_dept_manager1_email: '',
  apply_dept_manager2: '',
  apply_dept_manager2_email: '',
  promote_activity: '',
  counter_name: '',
  copywriting: '',
  fee_mail: 'N',
  fee_sms: 'N',
  fee_mms: 'N',
  fee_line: 'N',
  free_official: 'N',
  free_app_push: 'N',
  free_fb_post: 'N',
  free_ig_post: 'N',
  a00_file: '',
  a01_file: '',
});

// 信箱設定
const mailForm = reactive({
  mkt_plan_a_email: '',
  mkt_plan_b_email: '',
  mkt_plan_c_email: '',
  mkt_design_email: '',
  mkt_manager_email: '',
  vp_email: '',
});

onMounted(async () => {
  await loadEmployeeInfo();
  await fetchList(1);
});

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

async function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
  if (tab === 'list') {
    await fetchList(paging.page);
  } else if (tab === 'create') {
    await loadEmployeeInfo();
  } else if (tab === 'mail') {
    await fetchMailConfig();
  }
}

async function loadEmployeeInfo() {
  try {
    const res = await mktRequestApi.getEmployeeByLoginID({});
    Object.assign(empInfo, {
      apply_id: res.apply_id || '',
      apply_name: res.apply_name || '',
      dept_name: res.dept_name || '',
      title: res.title || '',
      email: res.email || '',
      apply_dept_manager1: res.apply_dept_manager1 || '',
      apply_dept_manager1_email: res.apply_dept_manager1_email || '',
      apply_dept_manager2: res.apply_dept_manager2 || '',
      apply_dept_manager2_email: res.apply_dept_manager2_email || '',
    });
    if (!createForm.apply_id) createForm.apply_id = empInfo.apply_id;
    if (!createForm.apply_name) createForm.apply_name = empInfo.apply_name;
    if (!createForm.apply_dept) createForm.apply_dept = empInfo.dept_name;
    if (!createForm.apply_dept_manager1) createForm.apply_dept_manager1 = empInfo.apply_dept_manager1;
    if (!createForm.apply_dept_manager1_email) createForm.apply_dept_manager1_email = empInfo.apply_dept_manager1_email;
    if (!createForm.apply_dept_manager2) createForm.apply_dept_manager2 = empInfo.apply_dept_manager2;
    if (!createForm.apply_dept_manager2_email) createForm.apply_dept_manager2_email = empInfo.apply_dept_manager2_email;
  } catch (err) {
    // 員工資訊載入失敗不阻斷主畫面，仍可手動輸入
  }
}

async function fetchList(targetPage = 1) {
  loading.value = true;
  try {
    const res = await mktRequestApi.getMKTRequest(
      { sKey: listFilter.sKey, status: listFilter.status },
      { page: targetPage, rows: paging.rows, sidx: '', sord: 'desc' }
    );
    listRows.value = res.rows || [];
    paging.page = res.page || targetPage;
    paging.total = res.total || 1;
    paging.records = res.records ?? listRows.value.length;
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

function canApprove(status) {
  return ['1', '2', '4', '5'].includes(String(status || ''));
}

async function openDetail(requestNo) {
  loadingDetail.value = true;
  setFeedback(true, '');
  returnReason.value = '';
  try {
    const res = await mktRequestApi.getMKTRequestByNo(requestNo);
    detail.value = res;
    approveForm.copywriting = res.copywriting || '';
    approveForm.real_promote_date = res.real_promote_date || res.expect_promote_date || todayStr;
    approveForm.real_promote_date_hour = res.real_promote_date_hour ?? res.expect_promote_date_hour ?? 9;
    approveForm.stageDesc =
      res.status === '1'
        ? res.dept_manager_desc || ''
        : res.status === '2'
        ? res.mkt_plan_desc || res.mkt_design_desc || ''
        : res.status === '4'
        ? res.mkt_manager_desc || ''
        : res.vp_desc || '';
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loadingDetail.value = false;
  }
}

async function handleApprove() {
  if (!detail.value) return;
  acting.value = true;
  setFeedback(true, '');
  try {
    const st = String(detail.value.status);
    const payload = {
      ...detail.value,
      copywriting: approveForm.copywriting,
      real_promote_date: approveForm.real_promote_date,
      real_promote_date_hour: approveForm.real_promote_date_hour,
      dept_manager_desc: st === '1' ? approveForm.stageDesc : detail.value.dept_manager_desc || '',
      mkt_plan_desc: st === '2' ? approveForm.stageDesc : detail.value.mkt_plan_desc || '',
      mkt_design_desc: st === '2' ? approveForm.stageDesc : detail.value.mkt_design_desc || '',
      mkt_manager_desc: st === '4' ? approveForm.stageDesc : detail.value.mkt_manager_desc || '',
      vp_desc: st === '5' ? approveForm.stageDesc : detail.value.vp_desc || '',
    };
    await mktRequestApi.doApprove(payload);
    setFeedback(true, `需求單 [${detail.value.request_no}] 簽核完成`);
    await openDetail(detail.value.request_no);
    await fetchList(paging.page);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function handleReturn() {
  if (!detail.value) return;
  if (!returnReason.value.trim()) {
    setFeedback(false, '請先填寫退回原因 (returnReason)');
    return;
  }
  acting.value = true;
  setFeedback(true, '');
  try {
    await mktRequestApi.doReturn({
      ...detail.value,
      returnReason: returnReason.value.trim(),
    });
    setFeedback(true, `需求單 [${detail.value.request_no}] 已退回`);
    await openDetail(detail.value.request_no);
    await fetchList(paging.page);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function handleFileUpload(event, targetField) {
  const file = event.target.files?.[0];
  if (!file) return;
  uploading.value = true;
  setFeedback(true, '');
  try {
    const res = await mktRequestApi.uploadImage(file, 'file', '/uploadImage');
    createForm[targetField] = res.FileName || file.name;
    setFeedback(true, `附件已上傳：${createForm[targetField]}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    uploading.value = false;
    event.target.value = '';
  }
}

async function handleCreateRequest() {
  acting.value = true;
  setFeedback(true, '');
  try {
    const res = await mktRequestApi.saveMKTRequest({ ...createForm, status: '1' });
    setFeedback(true, `行銷需求單建立成功，單號：${res.request_no || ''}`);
    createForm.promote_activity = '';
    createForm.copywriting = '';
    createForm.a00_file = '';
    createForm.a01_file = '';
    activeTab.value = 'list';
    await fetchList(1);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function fetchMailConfig() {
  loading.value = true;
  try {
    const res = await mktRequestApi.getMKTMail({});
    Object.assign(mailForm, {
      mkt_plan_a_email: res.mkt_plan_a_email || '',
      mkt_plan_b_email: res.mkt_plan_b_email || '',
      mkt_plan_c_email: res.mkt_plan_c_email || '',
      mkt_design_email: res.mkt_design_email || '',
      mkt_manager_email: res.mkt_manager_email || '',
      vp_email: res.vp_email || '',
    });
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleSaveMail() {
  acting.value = true;
  setFeedback(true, '');
  try {
    await mktRequestApi.saveMKTMail({ ...mailForm });
    setFeedback(true, '簽核通知信箱設定已儲存');
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}
</script>

<style scoped>
.mkt-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container { max-width: 1280px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
.page-header { background: #fff; padding: 16px 22px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.page-header h2 { margin: 0; font-size: 20px; }
.sub { margin: 4px 0 0; font-size: 13px; color: #6b7280; }
.bottom-gap { margin-bottom: 14px; }
.top-gap { margin-top: 14px; }
.emp-badge { background: #eff6ff; color: #1d4ed8; padding: 6px 12px; border-radius: 6px; font-size: 13px; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tab-btn { background: #fff; border: 1px solid #d1d5db; padding: 9px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500; color: #374151; }
.tab-btn.active { background: #2563eb; color: #fff; border-color: #2563eb; }
.alert { padding: 10px 14px; border-radius: 6px; font-size: 13px; }
.alert-ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.alert-err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.card { background: #fff; padding: 20px 22px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.card h3 { margin: 0 0 12px; font-size: 16px; }
.sub-box { border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px 14px; background: #f9fafb; }
.sub-box h4 { margin: 0 0 8px; font-size: 13px; color: #374151; }
.section-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.section-top h3 { margin: 0; display: flex; align-items: center; gap: 8px; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 14px; }
.form-stack { display: flex; flex-direction: column; gap: 12px; }
.row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.row-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.row-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.checks-row { display: flex; flex-wrap: wrap; gap: 16px; font-size: 13px; }
.checks-row label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
.field { display: flex; flex-direction: column; gap: 4px; min-width: 150px; }
.field.grow { flex: 1; min-width: 220px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select, .field textarea { border: 1px solid #d1d5db; border-radius: 5px; padding: 7px 10px; font-size: 13px; }
.kv-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 18px; margin-top: 12px; }
.kv { display: flex; flex-direction: column; gap: 2px; border-bottom: 1px solid #f3f4f6; padding-bottom: 6px; }
.kv .k { font-size: 12px; color: #6b7280; }
.kv .v { font-size: 13px; font-weight: 500; }
.err-text { color: #dc2626; font-weight: 600; }
.status-tag { background: #e0e7ff; color: #1e40af; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap; }
.data-table td.wrap-col { white-space: normal; max-width: 220px; }
.data-table th { background: #f9fafb; font-weight: 600; }
.data-table tr.selected { background: #eff6ff; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.pager { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; font-size: 13px; color: #4b5563; }
.pager-btns { display: flex; gap: 8px; }
.action-bar { display: flex; gap: 10px; }
.btn { border: none; border-radius: 5px; padding: 8px 16px; cursor: pointer; font-size: 13px; font-weight: 500; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 5px 11px; font-size: 12px; }
.btn-xs { padding: 4px 9px; font-size: 11px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }
.btn-ghost { background: #f3f4f6; color: #374151; }
</style>