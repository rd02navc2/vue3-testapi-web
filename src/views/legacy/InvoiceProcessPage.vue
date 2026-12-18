<template>
  <div class="inv-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>發票與點數補登作業中心</h2>
          <p class="sub">整合一般點數補登、補登退回沖正、停車折抵、App 收據抽獎與影城發票補登</p>
        </div>
        <button v-if="historyLogs.length" class="btn btn-ghost" @click="historyLogs = []">
          清空本次紀錄 ({{ historyLogs.length }})
        </button>
      </header>

      <!-- 作業模式分頁 -->
      <nav class="tabs">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          :class="['tab-btn', { active: activeTab === tab.key }]"
          @click="switchTab(tab.key)"
        >
          {{ tab.label }}
        </button>
      </nav>

      <!-- 訊息回饋橫幅 -->
      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <div class="work-grid">
        <!-- 左側：表單輸入卡片 -->
        <section class="card form-card">
          <h3>{{ currentTabMeta.label }}</h3>
          <p class="hint">{{ currentTabMeta.desc }}</p>

          <!-- 1. 一般發票點數補登 -->
          <form v-if="activeTab === 'appendInvoice'" class="form-stack" @submit.prevent="submitNormalAppend">
            <div class="field">
              <label>會員卡號 (card_id) *</label>
              <input v-model.trim="forms.normal.card_id" type="text" required placeholder="請刷卡或輸入會員卡號" />
            </div>
            <div class="field">
              <label>發票號碼 (invoice_no) *</label>
              <input
                v-model.trim="forms.normal.invoice_no"
                type="text"
                maxlength="10"
                required
                placeholder="例如：AB12345678"
              />
            </div>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '補登處理中...' : '執行發票點數補登' }}
            </button>
          </form>

          <!-- 2. 發票補登退回 / 沖正 -->
          <form v-else-if="activeTab === 'appendReturn'" class="form-stack" @submit.prevent="submitReturn">
            <div class="field">
              <label>會員卡號 (card_id) *</label>
              <input v-model.trim="forms.ret.card_id" type="text" required placeholder="請輸入會員卡號" />
            </div>
            <div class="field">
              <label>發票號碼 (invoice_no) *</label>
              <input
                v-model.trim="forms.ret.invoice_no"
                type="text"
                maxlength="10"
                required
                placeholder="例如：AB12345678"
              />
            </div>
            <div class="row-2">
              <div class="field">
                <label>發票金額 (total_price) *</label>
                <input v-model.trim="forms.ret.total_price" type="number" min="0" step="1" required placeholder="例如：1500" />
              </div>
              <div class="field">
                <label>發票日期 (invoice_date) *</label>
                <input v-model="forms.ret.invoice_date" type="date" required />
              </div>
            </div>
            <button type="submit" class="btn btn-danger" :disabled="submitting">
              {{ submitting ? '退回處理中...' : '執行補登退回 / 沖正' }}
            </button>
          </form>

          <!-- 3. 停車折抵發票補登 -->
          <form v-else-if="activeTab === 'parking'" class="form-stack" @submit.prevent="submitParking">
            <div class="field">
              <label>通路來源 (sChannel) *</label>
              <select v-model="forms.parking.sChannel" required>
                <option value="POS">POS（櫃台人工補登）</option>
                <option value="KIOSK">KIOSK（自助繳費機）</option>
                <option value="APP">APP（行動端）</option>
              </select>
            </div>
            <div class="field">
              <label>發票號碼 (invoice_no) *</label>
              <input
                v-model.trim="forms.parking.invoice_no"
                type="text"
                maxlength="10"
                required
                placeholder="自動轉大寫，例如：AB12345678"
              />
            </div>
            <div class="field">
              <label>車牌號碼 (car_no) *</label>
              <input
                v-model.trim="forms.parking.car_no"
                type="text"
                required
                placeholder="自動轉大寫，例如：ABC-1234"
              />
            </div>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '折抵處理中...' : '送出停車折抵補登' }}
            </button>
          </form>

          <!-- 4. 發票抽獎 / App 收據登錄 -->
          <form v-else-if="activeTab === 'prize'" class="form-stack" @submit.prevent="submitPrize">
            <div class="field">
              <label>會員卡號 (card_id) *</label>
              <input v-model.trim="forms.prize.card_id" type="text" required placeholder="請輸入會員卡號" />
            </div>
            <div class="field">
              <label>發票號碼 (invoice_no) *</label>
              <input
                v-model.trim="forms.prize.invoice_no"
                type="text"
                maxlength="10"
                required
                placeholder="例如：AB12345678"
              />
            </div>
            <button type="submit" class="btn btn-secondary" :disabled="submitting">
              {{ submitting ? '登錄處理中...' : '送出抽獎 / App 收據補登' }}
            </button>
          </form>

          <!-- 5. 影城發票補登 -->
          <form v-else-if="activeTab === 'theater'" class="form-stack" @submit.prevent="submitTheater">
            <div class="field">
              <label>會員卡號 (card_id) *</label>
              <input v-model.trim="forms.theater.card_id" type="text" required placeholder="請輸入會員卡號" />
            </div>
            <div class="row-2">
              <div class="field">
                <label>發票號碼 (10 碼) *</label>
                <input
                  v-model.trim="forms.theater.invoice_no"
                  type="text"
                  maxlength="10"
                  required
                  placeholder="須滿 10 碼，例如：CD12345678"
                />
              </div>
              <div class="field">
                <label>點數類型 (point_type) *</label>
                <select v-model="forms.theater.point_type" required>
                  <option value="1">一般消費點數 (1)</option>
                  <option value="2">影城活動點數 (2)</option>
                </select>
              </div>
            </div>
            <div class="row-2">
              <div class="field">
                <label>發票金額 (total_price) *</label>
                <input v-model.trim="forms.theater.total_price" type="number" min="0" step="1" required placeholder="例如：680" />
              </div>
              <div class="field">
                <label>發票日期 (限 7 日內) *</label>
                <input v-model="forms.theater.invoice_date" type="date" required />
              </div>
            </div>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '補登處理中...' : '執行影城發票補登' }}
            </button>
          </form>
        </section>

        <!-- 右側：最新交易回執明細 -->
        <section class="card receipt-card">
          <h3>交易回執明細</h3>

          <div v-if="!latestResult" class="empty-box">
            尚未執行補登作業，送出表單後將於此顯示回傳明細
          </div>

          <div v-else class="receipt-body">
            <div class="receipt-badge">
              <span>作業類型：<strong>{{ latestResult.actionLabel }}</strong></span>
              <span class="code-tag">狀態碼：{{ latestResult.code || '0000' }}</span>
            </div>

            <div class="kv-grid">
              <div class="kv" v-if="latestResult.name">
                <span class="k">會員姓名</span>
                <span class="v">{{ latestResult.name }}</span>
              </div>
              <div class="kv" v-if="latestResult.counter_id || latestResult.counter_name">
                <span class="k">專櫃資訊</span>
                <span class="v">{{ latestResult.counter_id }} {{ latestResult.counter_name }}</span>
              </div>
              <div class="kv" v-if="latestResult.invoice_date">
                <span class="k">發票日期時間</span>
                <span class="v">{{ latestResult.invoice_date }}</span>
              </div>
              <div class="kv" v-if="latestResult.amt !== undefined">
                <span class="k">消費金額</span>
                <span class="v">${{ Number(latestResult.amt).toLocaleString() }}</span>
              </div>
              <div class="kv" v-if="latestResult.point_base !== undefined">
                <span class="k">點數基準</span>
                <span class="v">{{ latestResult.point_base }}</span>
              </div>
              <div class="kv" v-if="latestResult.point !== undefined">
                <span class="k">本次異動點數</span>
                <span class="v highlight">{{ latestResult.point }} 點</span>
              </div>
              <div class="kv" v-if="latestResult.pre_point !== undefined">
                <span class="k">異動前點數 (pre_point)</span>
                <span class="v">{{ latestResult.pre_point }}</span>
              </div>
              <div class="kv" v-if="latestResult.last_point !== undefined">
                <span class="k">當期累計 (last_point)</span>
                <span class="v">{{ latestResult.last_point }}</span>
              </div>
              <div class="kv" v-if="latestResult.total_point !== undefined">
                <span class="k">目前總點數 (total_point)</span>
                <span class="v highlight">{{ latestResult.total_point }}</span>
              </div>
              <div class="kv" v-if="latestResult.return_message || latestResult.ResponseMessage">
                <span class="k">系統訊息</span>
                <span class="v">{{ latestResult.return_message || latestResult.ResponseMessage }}</span>
              </div>
              <div class="kv">
                <span class="k">操作人員</span>
                <span class="v">{{ latestResult.operator || '-' }}</span>
              </div>
              <div class="kv">
                <span class="k">作業時間</span>
                <span class="v">{{ latestResult.op_time || '-' }}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- 底部：本次操作歷史紀錄 -->
      <section v-if="historyLogs.length" class="card">
        <h3>本次工作階段操作紀錄</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>作業時間</th>
                <th>作業類型</th>
                <th>輸入識別 (卡號 / 車牌)</th>
                <th>發票號碼</th>
                <th>金額 / 點數</th>
                <th>操作人員</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(log, idx) in historyLogs" :key="idx">
                <td>{{ log.op_time }}</td>
                <td>{{ log.actionLabel }}</td>
                <td>{{ log.targetId }}</td>
                <td><strong>{{ log.invoiceNo }}</strong></td>
                <td>
                  <span v-if="log.amt !== undefined">${{ log.amt }}</span>
                  <span v-if="log.point !== undefined"> / {{ log.point }} 點</span>
                  <span v-if="log.amt === undefined && log.point === undefined">-</span>
                </td>
                <td>{{ log.operator || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { invoiceProcessApi } from '@/api/invoiceProcessApi';

const tabs = [
  {
    key: 'appendInvoice',
    label: '一般發票補登',
    desc: '輸入會員卡號與發票號碼，向 SRD 服務補登消費點數並寫入補登紀錄。',
  },
  {
    key: 'appendReturn',
    label: '補登退回 / 沖正',
    desc: '針對已補登之發票辦理退貨沖正，扣回對應點數並刪除補登紀錄。',
  },
  {
    key: 'parking',
    label: '停車折抵補登',
    desc: '依通路來源、發票號碼與車牌號碼補登停車折抵時數/金額。',
  },
  {
    key: 'prize',
    label: '發票抽獎 / App 收據',
    desc: '查詢專櫃發票明細並寫入會員 App 收據以參與抽獎活動。',
  },
  {
    key: 'theater',
    label: '影城發票補登',
    desc: '限開立 7 日內且為 10 碼之影城發票補登點數。',
  },
];

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('appendInvoice');
const submitting = ref(false);
const latestResult = ref(null);
const historyLogs = ref([]);

const feedback = reactive({
  ok: true,
  msg: '',
});

const forms = reactive({
  normal: { card_id: '', invoice_no: '' },
  ret: { card_id: '', invoice_no: '', total_price: '', invoice_date: todayStr },
  parking: { sChannel: 'POS', invoice_no: '', car_no: '' },
  prize: { card_id: '', invoice_no: '' },
  theater: { card_id: '', invoice_no: '', total_price: '', invoice_date: todayStr, point_type: '1' },
});

const currentTabMeta = computed(() => tabs.find((t) => t.key === activeTab.value) || tabs[0]);

function switchTab(key) {
  activeTab.value = key;
  feedback.msg = '';
}

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function recordSuccess(actionLabel, targetId, invoiceNo, res, defaultMsg) {
  const enriched = { actionLabel, ...res };
  latestResult.value = enriched;
  historyLogs.value.unshift({
    op_time: res.op_time || new Date().toLocaleString(),
    actionLabel,
    targetId,
    invoiceNo: invoiceNo.toUpperCase(),
    amt: res.amt,
    point: res.point,
    operator: res.operator,
  });
  setFeedback(true, res.ErrorMessage || res.return_message || res.ResponseMessage || defaultMsg);
}

async function submitNormalAppend() {
  submitting.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      card_id: forms.normal.card_id,
      invoice_no: forms.normal.invoice_no.toUpperCase(),
    };
    const res = await invoiceProcessApi.appendInvoice(payload);
    recordSuccess('一般發票補登', payload.card_id, payload.invoice_no, res, '發票點數補登完成');
    forms.normal.invoice_no = '';
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
  }
}

async function submitReturn() {
  if (!confirm(`確定要對發票 [${forms.ret.invoice_no.toUpperCase()}] 執行補登退回沖正嗎？`)) return;
  submitting.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      card_id: forms.ret.card_id,
      invoice_no: forms.ret.invoice_no.toUpperCase(),
      total_price: String(forms.ret.total_price),
      invoice_date: forms.ret.invoice_date,
    };
    const res = await invoiceProcessApi.appendReturn(payload);
    recordSuccess('補登退回/沖正', payload.card_id, payload.invoice_no, res, '發票補登退回完成');
    forms.ret.invoice_no = '';
    forms.ret.total_price = '';
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
  }
}

async function submitParking() {
  submitting.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      sChannel: forms.parking.sChannel,
      invoice_no: forms.parking.invoice_no.toUpperCase(),
      car_no: forms.parking.car_no.toUpperCase(),
    };
    const res = await invoiceProcessApi.appendInvoice4Parking(payload);
    recordSuccess('停車折抵補登', payload.car_no, payload.invoice_no, res, '停車折抵發票補登完成');
    forms.parking.invoice_no = '';
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
  }
}

async function submitPrize() {
  submitting.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      card_id: forms.prize.card_id,
      invoice_no: forms.prize.invoice_no.toUpperCase(),
    };
    const res = await invoiceProcessApi.appendInvoicePrize(payload);
    recordSuccess('發票抽獎/App收據', payload.card_id, payload.invoice_no, res, 'App 收據登錄完成');
    forms.prize.invoice_no = '';
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
  }
}

async function submitTheater() {
  if (forms.theater.invoice_no.trim().length !== 10) {
    setFeedback(false, '影城發票號碼必須為 10 碼');
    return;
  }
  submitting.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      card_id: forms.theater.card_id,
      invoice_no: forms.theater.invoice_no.toUpperCase(),
      total_price: String(forms.theater.total_price),
      invoice_date: forms.theater.invoice_date,
      point_type: forms.theater.point_type,
    };
    const res = await invoiceProcessApi.theaterAppend(payload);
    recordSuccess('影城發票補登', payload.card_id, payload.invoice_no, res, '影城發票補登完成');
    forms.theater.invoice_no = '';
    forms.theater.total_price = '';
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.inv-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1180px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.page-header h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tab-btn {
  background: #fff;
  border: 1px solid #d1d5db;
  padding: 9px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: #374151;
}
.tab-btn.active {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 13px;
}
.alert-ok {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}
.alert-err {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.work-grid {
  display: grid;
  grid-template-columns: 440px 1fr;
  gap: 16px;
}
.card {
  background: #fff;
  padding: 20px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.card h3 {
  margin: 0 0 6px;
  font-size: 16px;
}
.hint {
  margin: 0 0 16px;
  font-size: 12px;
  color: #6b7280;
}
.form-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input,
.field select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 8px 10px;
  font-size: 13px;
}
.empty-box {
  text-align: center;
  padding: 70px 16px;
  color: #9ca3af;
  font-size: 13px;
  border: 1px dashed #e5e7eb;
  border-radius: 6px;
  margin-top: 10px;
}
.receipt-body {
  margin-top: 12px;
}
.receipt-badge {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  padding: 8px 12px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 13px;
}
.code-tag {
  background: #dcfce7;
  color: #166534;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
}
.kv-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px 16px;
}
.kv {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f3f4f6;
}
.kv .k {
  font-size: 12px;
  color: #6b7280;
}
.kv .v {
  font-size: 14px;
  font-weight: 500;
}
.kv .v.highlight {
  color: #2563eb;
  font-weight: 700;
}
.table-wrap {
  overflow-x: auto;
  margin-top: 10px;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th,
.data-table td {
  padding: 9px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 9px 16px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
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
  background: #059669;
  color: #fff;
}
.btn-danger {
  background: #dc2626;
  color: #fff;
}
.btn-ghost {
  background: #f3f4f6;
  color: #374151;
}
</style>