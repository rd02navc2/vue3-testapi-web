<template>
  <div class="itr-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>資訊需求單管理系統</h2>
          <p class="sub">需求單查詢、主管與 IT 簽核/退回、附件上傳、IT 維護備註與統計報表</p>
        </div>
      </header>

      <nav class="tabs">
        <button :class="['tab-btn', { active: activeTab === 'list' }]" @click="switchTab('list')">
          需求單查詢與簽核
        </button>
        <button :class="['tab-btn', { active: activeTab === 'create' }]" @click="switchTab('create')">
          新增 / 重送需求單
        </button>
        <button :class="['tab-btn', { active: activeTab === 'stats' }]" @click="switchTab('stats')">
          需求統計總覽
        </button>
        <button :class="['tab-btn', { active: activeTab === 'mail' }]" @click="switchTab('mail')">
          通知信箱設定
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 1. 需求單清單與簽核明細 -->
      <template v-if="activeTab === 'list'">
        <section class="card">
          <form class="filter-bar" @submit.prevent="fetchList(1)">
            <div class="field grow">
              <label>關鍵字搜尋 (sKey)</label>
              <input v-model.trim="listFilter.sKey" type="text" placeholder="單號、申請人、部門或需求簡述..." />
            </div>
            <div class="field">
              <label>單據狀態</label>
              <select v-model="listFilter.status">
                <option value="ALL">全部狀態 (ALL)</option>
                <option value="1">1 - 主管確認中</option>
                <option value="2">2 - 審核1</option>
                <option value="3">3 - 審核2</option>
                <option value="4">4 - 審核完成</option>
                <option value="5">5 - 執行中</option>
                <option value="6">6 - 已結案</option>
                <option value="7">7 - 主管退回</option>
                <option value="8">8 - IT退回</option>
                <option value="9">9 - IT退回</option>
                <option value="A">A - 維護備註</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary" :disabled="loadingList">
              {{ loadingList ? '查詢中...' : '查詢清單' }}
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
                  <th>部門</th>
                  <th>需求簡述</th>
                  <th>POS</th>
                  <th>附件</th>
                  <th>IT附件</th>
                  <th>完成日期</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="rows.length === 0">
                  <td colspan="10" class="empty-td">查無資訊需求單資料</td>
                </tr>
                <tr
                  v-for="item in rows"
                  :key="item.request_no"
                  :class="['clickable-row', { selected: selectedNo === item.request_no }]"
                  @click="loadDetail(item.request_no)"
                >
                  <td><strong>{{ item.request_no }}</strong></td>
                  <td><span class="badge">{{ item.status_name || item.status }}</span></td>
                  <td>{{ item.request_date || '-' }}</td>
                  <td>{{ item.apply_name || item.apply_id }}</td>
                  <td>{{ item.apply_dept || '-' }}</td>
                  <td class="brief-col" :title="item.request_brief">{{ item.request_brief || '-' }}</td>
                  <td>{{ item.is_pos || '-' }}</td>
                  <td>{{ item.is_attachment || 'N' }}</td>
                  <td>{{ item.it_attachment || 'N' }}</td>
                  <td>{{ item.complete_it_date || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="pager">
            <span>
              第 <strong>{{ paging.page }}</strong> / <strong>{{ Math.max(paging.total, 1) }}</strong> 頁，共 <strong>{{ paging.records }}</strong> 筆
            </span>
            <div class="pager-btns">
              <button class="btn btn-ghost btn-sm" :disabled="loadingList || paging.page <= 1" @click="fetchList(paging.page - 1)">
                上一頁
              </button>
              <button class="btn btn-ghost btn-sm" :disabled="loadingList || paging.page >= paging.total" @click="fetchList(paging.page + 1)">
                下一頁
              </button>
            </div>
          </div>
        </section>

        <!-- 選中單號明細與簽核/備註區 -->
        <section v-if="detail" class="card">
          <div class="detail-header">
            <div>
              <h3>需求單明細：{{ detail.request_no }}</h3>
              <p class="sub">
                目前狀態：<strong>{{ detail.status_name || detail.status }}</strong>
                <span class="sep">|</span>
                申請人：{{ detail.apply_name }} ({{ detail.apply_id }})
                <span class="sep">|</span>
                部門：{{ detail.apply_dept }}
              </p>
            </div>
            <button class="btn btn-ghost btn-sm" @click="detail = null">關閉明細</button>
          </div>

          <div class="kv-grid">
            <div class="kv"><span class="k">申請日期</span><span class="v">{{ detail.request_date || '-' }}</span></div>
            <div class="kv"><span class="k">期望完成日</span><span class="v">{{ detail.expect_date || '-' }}</span></div>
            <div class="kv"><span class="k">一階主管</span><span class="v">{{ detail.apply_dept_manager1 || '-' }}</span></div>
            <div class="kv"><span class="k">二階主管</span><span class="v">{{ detail.apply_dept_manager2 || '-' }}</span></div>
            <div class="kv"><span class="k">是否 POS</span><span class="v">{{ detail.is_pos || '-' }}</span></div>
            <div class="kv"><span class="k">專櫃資訊</span><span class="v">{{ detail.counter_no || '' }} {{ detail.counter_name || '-' }}</span></div>
            <div class="kv span-2"><span class="k">需求簡述</span><span class="v">{{ detail.request_brief || '-' }}</span></div>
            <div class="kv span-2"><span class="k">需求詳細說明</span><span class="v pre">{{ detail.request_detail || '-' }}</span></div>
            <div class="kv" v-if="detail.a00_file"><span class="k">申請附件 1</span><span class="v">{{ detail.a00_file }}</span></div>
            <div class="kv" v-if="detail.a01_file"><span class="k">申請附件 2</span><span class="v">{{ detail.a01_file }}</span></div>
            <div class="kv" v-if="detail.reject_dept_manager_reason">
              <span class="k">主管退回原因</span><span class="v err-txt">{{ detail.reject_dept_manager_reason }}</span>
            </div>
            <div class="kv" v-if="detail.reject_it_reason">
              <span class="k">IT 退回原因</span><span class="v err-txt">{{ detail.reject_it_reason }}</span>
            </div>
          </div>

          <!-- 簽核與退回區塊 -->
          <div class="action-box">
            <h4>簽核 / 退回作業</h4>
            <div class="action-row">
              <div class="field grow">
                <label>退回原因 (returnReason) / 簽核備註 (it_memo)</label>
                <input v-model.trim="actionNote" type="text" placeholder="退回時請填寫退回原因；簽核時可填寫備註..." />
              </div>
              <button class="btn btn-secondary" :disabled="acting" @click="handleApprove">
                核准 / 推進下一關
              </button>
              <button class="btn btn-danger" :disabled="acting" @click="handleReturn">
                退回需求單
              </button>
            </div>
          </div>

          <!-- IT 處理備註與附件區塊 -->
          <div class="action-box">
            <h4>IT 維護備註與附件更新 (saveITMemo)</h4>
            <div class="form-stack">
              <div class="field">
                <label>IT 處理備註 (it_memo)</label>
                <textarea v-model="itMemoForm.it_memo" rows="2" placeholder="輸入處理進度或說明..."></textarea>
              </div>
              <div class="row-2">
                <div class="field">
                  <label>IT 附件 1 (a02_file)</label>
                  <div class="file-line">
                    <input v-model.trim="itMemoForm.a02_file" type="text" placeholder="檔名或上傳產生" />
                    <input type="file" @change="(e) => onFileUpload(e, 'it', 'a02_file')" />
                  </div>
                </div>
                <div class="field">
                  <label>IT 附件 2 (a03_file)</label>
                  <div class="file-line">
                    <input v-model.trim="itMemoForm.a03_file" type="text" placeholder="檔名或上傳產生" />
                    <input type="file" @change="(e) => onFileUpload(e, 'it', 'a03_file')" />
                  </div>
                </div>
              </div>
              <div>
                <button class="btn btn-primary" :disabled="acting" @click="handleSaveItMemo">
                  儲存 IT 備註與附件
                </button>
              </div>
            </div>
          </div>
        </section>
      </template>

      <!-- 2. 新增 / 重送需求單 -->
      <section v-else-if="activeTab === 'create'" class="card">
        <h3>填寫資訊需求單</h3>
        <form class="form-stack" @submit.prevent="handleCreateRequest">
          <div class="row-3">
            <div class="field">
              <label>單據狀態模式 (status) *</label>
              <select v-model="createForm.status">
                <option value="1">1 - 新建需求單</option>
                <option value="7">7 - 主管退回後重送</option>
                <option value="8">8 - IT退回後重送</option>
              </select>
            </div>
            <div class="field">
              <label v-if="createForm.status !== '1'">原需求單號 (request_no) *</label>
              <input v-if="createForm.status !== '1'" v-model.trim="createForm.request_no" type="text" required placeholder="請輸入原單號" />
            </div>
            <div class="field">
              <label>期望完成日 (expect_date)</label>
              <input v-model="createForm.expect_date" type="date" />
            </div>
          </div>

          <div class="row-3">
            <div class="field">
              <label>申請人帳號 (apply_id) *</label>
              <input v-model.trim="createForm.apply_id" type="text" required />
            </div>
            <div class="field">
              <label>申請人姓名 (apply_name)</label>
              <input v-model.trim="createForm.apply_name" type="text" />
            </div>
            <div class="field">
              <label>所屬部門 (apply_dept)</label>
              <input v-model.trim="createForm.apply_dept" type="text" />
            </div>
          </div>

          <div class="row-2">
            <div class="field">
              <label>一階主管信箱 (apply_dept_manager1_email)</label>
              <input v-model.trim="createForm.apply_dept_manager1_email" type="email" />
            </div>
            <div class="field">
              <label>二階主管信箱 (apply_dept_manager2_email)</label>
              <input v-model.trim="createForm.apply_dept_manager2_email" type="email" />
            </div>
          </div>

          <div class="row-2">
            <div class="field">
              <label>是否涉及 POS (is_pos)</label>
              <select v-model="createForm.is_pos">
                <option value="N">否 (N)</option>
                <option value="Y">是 (Y)</option>
              </select>
            </div>
            <div class="field">
              <label>專櫃代號 / 名稱</label>
              <div class="row-2">
                <input v-model.trim="createForm.counter_no" type="text" placeholder="專櫃代號" />
                <input v-model.trim="createForm.counter_name" type="text" placeholder="專櫃名稱" />
              </div>
            </div>
          </div>

          <div class="field">
            <label>需求簡述 (request_brief) *</label>
            <input v-model.trim="createForm.request_brief" type="text" required placeholder="請簡述需求重點..." />
          </div>

          <div class="field">
            <label>需求詳細說明 (request_detail)</label>
            <textarea v-model="createForm.request_detail" rows="4" placeholder="請詳述需求背景、規格或期望結果..."></textarea>
          </div>

          <div class="row-2">
            <div class="field">
              <label>附件 1 (a00_file)</label>
              <div class="file-line">
                <input v-model.trim="createForm.a00_file" type="text" placeholder="上傳後自動填入檔名" />
                <input type="file" @change="(e) => onFileUpload(e, 'apply', 'a00_file')" />
              </div>
            </div>
            <div class="field">
              <label>附件 2 (a01_file)</label>
              <div class="file-line">
                <input v-model.trim="createForm.a01_file" type="text" placeholder="上傳後自動填入檔名" />
                <input type="file" @change="(e) => onFileUpload(e, 'apply', 'a01_file')" />
              </div>
            </div>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '送出中...' : '送出需求單' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 3. 需求統計總覽 -->
      <section v-else-if="activeTab === 'stats'" class="card">
        <form class="filter-bar" @submit.prevent="fetchStats">
          <div class="field">
            <label>起始年月 / 日期 (sale_s_date)</label>
            <input v-model.trim="statFilter.sale_s_date" type="text" placeholder="例如：2026-01" />
          </div>
          <div class="field">
            <label>結束年月 / 日期 (sale_e_date)</label>
            <input v-model.trim="statFilter.sale_e_date" type="text" placeholder="例如：2026-11" />
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loadingStats">
            {{ loadingStats ? '統計中...' : '查詢統計' }}
          </button>
        </form>

        <div v-if="statRow" class="stat-grid">
          <div class="stat-box total-box">
            <span class="s-label">需求總數 (iMtn_total)</span>
            <strong class="s-val">{{ statRow.iMtn_total ?? 0 }}</strong>
          </div>
          <div class="stat-box">
            <span class="s-label">其他/維護合計 (iMtn_o)</span>
            <strong class="s-val">{{ statRow.iMtn_o ?? 0 }}</strong>
          </div>
          <div class="stat-box">
            <span class="s-label">POS 相關 (iIs_pos)</span>
            <strong class="s-val">{{ statRow.iIs_pos ?? 0 }}</strong>
          </div>
          <div v-for="k in statDetailKeys" :key="k.key" class="stat-box">
            <span class="s-label">{{ k.label }}</span>
            <strong class="s-val">{{ statRow[k.key] ?? 0 }}</strong>
          </div>
        </div>
      </section>

      <!-- 4. 通知信箱設定 -->
      <section v-else class="card">
        <h3>IT 審核與收單通知信箱設定</h3>
        <p class="hint">每行輸入一組 Email（儲存時系統會自動以分號 ; 串接）</p>
        <form class="form-stack" @submit.prevent="handleSaveMail">
          <div class="field">
            <label>IT 一階確認信箱 (itconfirm1)</label>
            <textarea v-model="mailForm.itconfirm1" rows="3"></textarea>
          </div>
          <div class="field">
            <label>IT 二階確認信箱 (itconfirm2)</label>
            <textarea v-model="mailForm.itconfirm2" rows="3"></textarea>
          </div>
          <div class="field">
            <label>IT 收單通知信箱 (itreceive)</label>
            <textarea v-model="mailForm.itreceive" rows="3"></textarea>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '儲存中...' : '儲存信箱設定' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { itRequestApi } from '@/api/itRequestApi';

const activeTab = ref('list');
const loadingList = ref(false);
const loadingStats = ref(false);
const submitting = ref(false);
const acting = ref(false);

const feedback = reactive({ ok: true, msg: '' });

// 清單與分頁
const listFilter = reactive({ sKey: '', status: 'ALL', sSidx: 'request_no' });
const paging = reactive({ page: 1, rows: 20, total: 1, records: 0 });
const rows = ref([]);

// 明細與操作
const selectedNo = ref('');
const detail = ref(null);
const actionNote = ref('');
const itMemoForm = reactive({ it_memo: '', a02_file: '', a03_file: '' });

// 新增/重送表單
const createForm = reactive({
  status: '1',
  request_no: '',
  expect_date: '',
  apply_id: '',
  apply_name: '',
  apply_dept: '',
  apply_dept_manager1_email: '',
  apply_dept_manager2_email: '',
  is_pos: 'N',
  counter_no: '',
  counter_name: '',
  request_brief: '',
  request_detail: '',
  a00_file: '',
  a01_file: '',
});

// 統計
const statFilter = reactive({ sale_s_date: '', sale_e_date: '' });
const statRow = ref(null);
const statDetailKeys = [
  { key: 'iMtn_h_pos', label: '硬體 POS (iMtn_h_pos)' },
  { key: 'iMtn_h_receipt', label: '硬體發票/收據 (iMtn_h_receipt)' },
  { key: 'iMtn_h_creditcard', label: '硬體刷卡機 (iMtn_h_creditcard)' },
  { key: 'iMtn_s_3', label: '軟體三階 (iMtn_s_3)' },
  { key: 'iMtn_s_pos', label: '軟體 POS (iMtn_s_pos)' },
  { key: 'iMtn_s_receipt', label: '軟體發票/收據 (iMtn_s_receipt)' },
  { key: 'iMtn_s_windows', label: '軟體 Windows (iMtn_s_windows)' },
  { key: 'iMtn_o_artificial', label: '人工作業 (iMtn_o_artificial)' },
  { key: 'iMtn_o_network', label: '網路問題 (iMtn_o_network)' },
  { key: 'iMtn_o_power', label: '電源問題 (iMtn_o_power)' },
  { key: 'iMtn_o_pc', label: '個人電腦 (iMtn_o_pc)' },
  { key: 'iMtn_o_daily', label: '日常作業 (iMtn_o_daily)' },
];

// 信箱設定
const mailForm = reactive({ itconfirm1: '', itconfirm2: '', itreceive: '' });

onMounted(async () => {
  await Promise.all([fetchList(1), loadApplicantDefault()]);
});

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

async function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
  if (tab === 'stats' && !statRow.value) {
    await fetchStats();
  } else if (tab === 'mail') {
    await loadMailConfig();
  }
}

async function loadApplicantDefault() {
  try {
    const emp = await itRequestApi.getEmployeeByLoginID();
    createForm.apply_id = emp.apply_id || '';
    createForm.apply_name = emp.apply_name || '';
    createForm.apply_dept = emp.dept_name || '';
    createForm.apply_dept_manager1_email = emp.apply_dept_manager1_email || '';
    createForm.apply_dept_manager2_email = emp.apply_dept_manager2_email || '';
  } catch {
    // 忽略預設帶入失敗
  }
}

async function fetchList(targetPage = 1) {
  loadingList.value = true;
  try {
    const res = await itRequestApi.getITRequest(
      { ...listFilter },
      { page: targetPage, rows: paging.rows }
    );
    rows.value = res.rows || [];
    paging.page = res.page || targetPage;
    paging.total = res.total || 1;
    paging.records = res.records ?? rows.value.length;
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loadingList.value = false;
  }
}

async function loadDetail(requestNo) {
  if (!requestNo) return;
  selectedNo.value = requestNo;
  actionNote.value = '';
  try {
    const res = await itRequestApi.getITRequestByNo(requestNo);
    detail.value = res;
    itMemoForm.it_memo = res.it_memo || '';
    itMemoForm.a02_file = res.a02_file || '';
    itMemoForm.a03_file = res.a03_file || '';
  } catch (err) {
    setFeedback(false, err.message);
  }
}

async function handleApprove() {
  if (!detail.value) return;
  acting.value = true;
  setFeedback(true, '');
  try {
    await itRequestApi.doApprove({
      request_no: detail.value.request_no,
      status: detail.value.status,
      is_pos: detail.value.is_pos || 'N',
      request_brief: detail.value.request_brief || '',
      it_memo: actionNote.value,
      apply_id: detail.value.apply_id || '',
      apply_dept_manager1_id: detail.value.apply_dept_manager1_id || '',
      apply_dept_manager2_id: detail.value.apply_dept_manager2_id || '',
    });
    setFeedback(true, `需求單 [${detail.value.request_no}] 簽核完成`);
    await Promise.all([fetchList(paging.page), loadDetail(detail.value.request_no)]);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function handleReturn() {
  if (!detail.value) return;
  if (!actionNote.value) {
    setFeedback(false, '退回需求單前請先填寫退回原因');
    return;
  }
  acting.value = true;
  setFeedback(true, '');
  try {
    await itRequestApi.doReturn({
      request_no: detail.value.request_no,
      status: detail.value.status,
      returnReason: actionNote.value,
      apply_id: detail.value.apply_id || '',
      apply_dept_manager1_id: detail.value.apply_dept_manager1_id || '',
      apply_dept_manager2_id: detail.value.apply_dept_manager2_id || '',
    });
    setFeedback(true, `需求單 [${detail.value.request_no}] 已退回`);
    await Promise.all([fetchList(paging.page), loadDetail(detail.value.request_no)]);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function handleSaveItMemo() {
  if (!detail.value) return;
  acting.value = true;
  setFeedback(true, '');
  try {
    await itRequestApi.saveITMemo({
      request_no: detail.value.request_no,
      it_memo: itMemoForm.it_memo,
      a02_file: itMemoForm.a02_file,
      a03_file: itMemoForm.a03_file,
    });
    setFeedback(true, `已更新需求單 [${detail.value.request_no}] 的 IT 維護備註與附件`);
    await loadDetail(detail.value.request_no);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function handleCreateRequest() {
  submitting.value = true;
  setFeedback(true, '');
  try {
    const res = await itRequestApi.saveITRequest({ ...createForm });
    setFeedback(true, `需求單已送出（單號：${res.request_no || '已產生'}）`);
    createForm.request_no = '';
    createForm.request_brief = '';
    createForm.request_detail = '';
    createForm.a00_file = '';
    createForm.a01_file = '';
    await fetchList(1);
    activeTab.value = 'list';
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
  }
}

async function onFileUpload(event, role, targetField) {
  const file = event.target.files?.[0];
  if (!file) return;
  setFeedback(true, '');
  try {
    const endpoint = role === 'it' ? '/uploadImage1' : '/uploadImage';
    const res = await itRequestApi.uploadImage(file, endpoint);
    if (role === 'it') {
      itMemoForm[targetField] = res.FileName || file.name;
    } else {
      createForm[targetField] = res.FileName || file.name;
    }
    setFeedback(true, `附件 [${res.FileName || file.name}] 上傳成功`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    event.target.value = '';
  }
}

async function fetchStats() {
  loadingStats.value = true;
  try {
    const params = {};
    if (statFilter.sale_s_date) params.sale_s_date = statFilter.sale_s_date;
    if (statFilter.sale_e_date) params.sale_e_date = statFilter.sale_e_date;
    const res = await itRequestApi.getStatistic(params);
    statRow.value = res.rows?.[0] || null;
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loadingStats.value = false;
  }
}

async function loadMailConfig() {
  try {
    const res = await itRequestApi.getITMail();
    mailForm.itconfirm1 = res.itconfirm1 || '';
    mailForm.itconfirm2 = res.itconfirm2 || '';
    mailForm.itreceive = res.itreceive || '';
  } catch (err) {
    setFeedback(false, err.message);
  }
}

async function handleSaveMail() {
  submitting.value = true;
  setFeedback(true, '');
  try {
    await itRequestApi.saveITMail({ ...mailForm });
    setFeedback(true, 'IT 通知信箱設定已儲存');
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.itr-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1240px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.page-header {
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.page-header h2 { margin: 0; font-size: 20px; }
.sub { margin: 4px 0 0; font-size: 13px; color: #6b7280; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tab-btn {
  background: #fff; border: 1px solid #d1d5db; padding: 9px 16px;
  border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500; color: #374151;
}
.tab-btn.active { background: #2563eb; color: #fff; border-color: #2563eb; }
.alert { padding: 10px 14px; border-radius: 6px; font-size: 13px; }
.alert-ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.alert-err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.card {
  background: #fff; padding: 20px 22px; border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.card h3 { margin: 0 0 8px; font-size: 16px; }
.card h4 { margin: 0 0 10px; font-size: 14px; }
.hint { margin: 0 0 12px; font-size: 12px; color: #6b7280; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 14px; }
.form-stack { display: flex; flex-direction: column; gap: 12px; }
.row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.row-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.field { display: flex; flex-direction: column; gap: 4px; min-width: 150px; }
.field.grow { flex: 1; min-width: 220px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select, .field textarea {
  border: 1px solid #d1d5db; border-radius: 5px; padding: 7px 10px; font-size: 13px;
}
.file-line { display: flex; gap: 8px; align-items: center; }
.file-line input[type="text"] { flex: 1; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td {
  padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap;
}
.data-table th { background: #f9fafb; font-weight: 600; }
.clickable-row { cursor: pointer; }
.clickable-row:hover { background: #f8fafc; }
.clickable-row.selected { background: #eff6ff; }
.brief-col { max-width: 240px; overflow: hidden; text-overflow: ellipsis; }
.badge { background: #e0e7ff; color: #1e40af; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.pager { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; font-size: 13px; color: #4b5563; }
.pager-btns { display: flex; gap: 8px; }
.detail-header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 12px; border-bottom: 1px solid #e5e7eb; margin-bottom: 14px; }
.sep { margin: 0 8px; color: #d1d5db; }
.kv-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 18px; }
.kv { display: flex; flex-direction: column; gap: 2px; border-bottom: 1px solid #f3f4f6; padding-bottom: 6px; }
.kv.span-2 { grid-column: span 2; }
.kv .k { font-size: 12px; color: #6b7280; }
.kv .v { font-size: 13px; font-weight: 500; }
.kv .v.pre { white-space: pre-wrap; }
.err-txt { color: #dc2626; }
.action-box { margin-top: 16px; padding-top: 14px; border-top: 1px dashed #d1d5db; }
.action-row { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }
.stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 10px; }
.stat-box { border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px 14px; background: #fcfcfd; display: flex; flex-direction: column; gap: 4px; }
.stat-box.total-box { background: #eff6ff; border-color: #93c5fd; }
.s-label { font-size: 12px; color: #6b7280; }
.s-val { font-size: 20px; color: #111827; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 5px 11px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #059669; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }
.btn-ghost { background: #f3f4f6; color: #374151; }
</style>