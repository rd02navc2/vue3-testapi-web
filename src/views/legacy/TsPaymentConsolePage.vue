<template>
  <div class="ts-page">
    <div class="ts-container">
      <header class="ts-header">
        <div>
          <h2>台新金流與 OneOnAir 整合操作控制台</h2>
          <p class="ts-sub">
            涵蓋 PayPlus（/PP）、TSPG &amp; NCCC（/PG）與 OneOnAir（/OOA）交易、查詢、退款、媒體檔與機器人測試
          </p>
        </div>
        <div class="header-right">
          <button type="button" class="btn btn-outline" :disabled="loading" @click="handlePgConnectTest">
            PG 連線測試
          </button>
          <button type="button" class="btn btn-outline" :disabled="loading" @click="handlePpConnectTest">
            PP 連線測試
          </button>
          <button type="button" class="btn btn-outline" @click="clearAll">
            清除結果與紀錄
          </button>
        </div>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <section class="card">
        <div class="tab-bar">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            :class="['tab-btn', { active: activeTab === tab.key }]"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Tab 1: PayPlus (/PP) -->
        <template v-if="activeTab === 'payplus'">
          <div class="sub-action-bar mb-16">
            <button
              v-for="act in ppActions"
              :key="act.key"
              type="button"
              :class="['chip-btn', { active: ppAction === act.key }]"
              @click="ppAction = act.key"
            >
              {{ act.label }}
            </button>
          </div>

          <form class="form-grid" @submit.prevent="submitPayPlusAction">
            <template v-if="ppAction === 'barcode' || ppAction === 'deleteAuth'">
              <div class="field">
                <label>MemberId (member_id) *</label>
                <input v-model.trim="ppForm.member_id" type="text" required />
              </div>
              <div class="field">
                <label>CardToken (card_token) *</label>
                <input v-model.trim="ppForm.card_token" type="text" required />
              </div>
              <div class="field">
                <label>TransNo (trans_no)</label>
                <input v-model.trim="ppForm.trans_no" type="text" />
              </div>
              <div v-if="ppAction === 'deleteAuth'" class="field">
                <label>OrderNo (order_no)（資料庫刪除註記用）</label>
                <input v-model.trim="ppForm.order_no" type="text" />
              </div>
            </template>

            <template v-else-if="ppAction === 'cardStatus'">
              <div class="field">
                <label>OrderNo (order_no) *</label>
                <input v-model.trim="ppForm.order_no" type="text" required />
              </div>
              <div class="field">
                <label>MemberId (member_id) *</label>
                <input v-model.trim="ppForm.member_id" type="text" required />
              </div>
              <div class="field">
                <label>TransNo (trans_no)</label>
                <input v-model.trim="ppForm.trans_no" type="text" />
              </div>
            </template>

            <template v-else-if="ppAction === 'cardList'">
              <div class="field">
                <label>MemberId (member_id) *</label>
                <input v-model.trim="ppForm.member_id" type="text" required />
              </div>
              <div class="field">
                <label>TransNo (trans_no)</label>
                <input v-model.trim="ppForm.trans_no" type="text" />
              </div>
            </template>

            <template v-else-if="ppAction === 'cardPage'">
              <div class="field">
                <label>OrderNo (order_no) *</label>
                <input v-model.trim="ppForm.order_no" type="text" required />
              </div>
              <div class="field">
                <label>MemberId (member_id) *</label>
                <input v-model.trim="ppForm.member_id" type="text" required />
              </div>
              <div class="field">
                <label>PaymentType (payment_type)</label>
                <input v-model.trim="ppForm.payment_type" type="text" placeholder="預設 04" />
              </div>
            </template>

            <template v-else-if="ppAction === 'page3d'">
              <div class="field">
                <label>memberId *</label>
                <input v-model.trim="ppForm.memberId" type="text" required />
              </div>
              <div class="field">
                <label>barcode *</label>
                <input v-model.trim="ppForm.barcode" type="text" required />
              </div>
            </template>

            <template v-else>
              <div class="field wide-col">
                <label>get3DResult 原始 JSON 請求內容 *</label>
                <textarea
                  v-model="ppForm.raw3DResultJson"
                  rows="7"
                  required
                  class="json-textarea mono"
                />
              </div>
            </template>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                執行 PayPlus 作業
              </button>
            </div>
          </form>

          <div v-if="cardListRows.length > 0" class="table-wrap mt-16">
            <h3 class="section-title mb-8">綁定卡片清單 (lResultData)</h3>
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th v-for="col in cardListColumns" :key="col">{{ col }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in cardListRows" :key="idx">
                  <td class="mono">{{ idx + 1 }}</td>
                  <td v-for="col in cardListColumns" :key="col">{{ formatCell(row[col]) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 2: TSPG & NCCC (/PG) -->
        <template v-else-if="activeTab === 'pg'">
          <div class="sub-action-bar mb-16">
            <button
              v-for="act in pgActions"
              :key="act.key"
              type="button"
              :class="['chip-btn', { active: pgAction === act.key }]"
              @click="pgAction = act.key"
            >
              {{ act.label }}
            </button>
          </div>

          <form class="form-grid" @submit.prevent="submitPgAction">
            <template v-if="pgAction === 'tsAuth' || pgAction === 'ncccAuth'">
              <div class="field">
                <label>訂單編號 (order_no) *</label>
                <input v-model.trim="pgForm.order_no" type="text" required />
              </div>
              <div class="field">
                <label>電商訂單號 (ec_order_no)</label>
                <input v-model.trim="pgForm.ec_order_no" type="text" />
              </div>
              <div class="field">
                <label>金額 (amt) *</label>
                <input v-model.number="pgForm.amt" type="number" min="1" required />
              </div>
              <div class="field">
                <label>交易描述 (order_desc)</label>
                <input v-model.trim="pgForm.order_desc" type="text" />
              </div>
              <div class="field">
                <label>卡號 (card_no)</label>
                <input v-model.trim="pgForm.card_no" type="text" />
              </div>
              <div class="field">
                <label>分期期數 (install_period)</label>
                <input v-model.number="pgForm.install_period" type="number" min="0" />
              </div>
              <div class="field">
                <label>紅利折抵 (use_redeem)</label>
                <select v-model="pgForm.use_redeem">
                  <option value="0">0 - 否</option>
                  <option value="1">1 - 是</option>
                </select>
              </div>
              <div v-if="pgAction === 'tsAuth'" class="field">
                <label>支付別 (pay_type)</label>
                <input v-model.trim="pgForm.pay_type" type="text" />
              </div>
            </template>

            <template v-else-if="['tsAuthCancel', 'tsRefund', 'tsRefundCancel', 'ncccAuthCancel'].includes(pgAction)">
              <div class="field">
                <label>訂單編號 (order_no) *</label>
                <input v-model.trim="pgForm.order_no" type="text" required />
              </div>
              <div class="field">
                <label>金額 (amt) *</label>
                <input v-model.number="pgForm.amt" type="number" min="1" required />
              </div>
              <div class="field">
                <label>支付別 (pay_type)</label>
                <input v-model.trim="pgForm.pay_type" type="text" />
              </div>
            </template>

            <template v-else-if="pgAction === 'tsQuery'">
              <div class="field">
                <label>訂單編號 (order_no) *</label>
                <input v-model.trim="pgForm.order_no" type="text" required />
              </div>
              <div class="field">
                <label>支付別 (pay_type)</label>
                <input v-model.trim="pgForm.pay_type" type="text" />
              </div>
            </template>

            <template v-else-if="pgAction === 'getStatus'">
              <div class="field">
                <label>訂單編號 (order_no) *</label>
                <input v-model.trim="pgForm.order_no" type="text" required />
              </div>
              <div class="field">
                <label>卡別路由 (card_type)（1=NCCC，其餘=TS）</label>
                <input v-model.trim="pgForm.card_type" type="text" placeholder="例如 1" />
              </div>
            </template>

            <template v-else-if="pgAction === 'ncccUpload'">
              <div class="field">
                <label>特店代號 (mid) *</label>
                <input v-model.trim="ncccUploadForm.mid" type="text" required />
              </div>
              <div class="field">
                <label>傳送日期 (send_date) *</label>
                <input v-model.trim="ncccUploadForm.send_date" type="text" required placeholder="YYYYMMDD" />
              </div>
              <div class="field">
                <label>批號 (serial_no) *</label>
                <input v-model.trim="ncccUploadForm.serial_no" type="text" required />
              </div>
              <div class="field">
                <label>總筆數 (total_cnt) *</label>
                <input v-model.number="ncccUploadForm.total_cnt" type="number" min="0" required />
              </div>
              <div class="field">
                <label>金額正負號 (amt_sign)</label>
                <input v-model.trim="ncccUploadForm.amt_sign" type="text" placeholder="+ 或空" />
              </div>
              <div class="field">
                <label>總金額 (amt) *</label>
                <input v-model.number="ncccUploadForm.amt" type="number" min="0" required />
              </div>

              <div class="field wide-col">
                <div class="section-header mb-8">
                  <label>媒體檔明細 (detail)</label>
                  <button type="button" class="btn btn-outline btn-sm" @click="addNcccDetail">
                    + 新增明細列
                  </button>
                </div>
                <div
                  v-for="(det, dIdx) in ncccUploadForm.detail"
                  :key="dIdx"
                  class="detail-row"
                >
                  <input v-model.trim="det.mid" type="text" placeholder="mid" />
                  <input v-model.trim="det.tid" type="text" placeholder="tid" />
                  <input v-model.trim="det.order_no" type="text" placeholder="order_no" />
                  <input v-model.number="det.price" type="number" placeholder="price" />
                  <input v-model.trim="det.approve_code" type="text" placeholder="approve_code" />
                  <select v-model="det.order_type">
                    <option value="02">02 - 請款</option>
                    <option value="01">01 - 退貨</option>
                  </select>
                  <input v-model.trim="det.order_date" type="text" placeholder="order_date (YYYYMMDD)" />
                  <button
                    v-if="ncccUploadForm.detail.length > 1"
                    type="button"
                    class="btn btn-danger btn-sm"
                    @click="removeNcccDetail(dIdx)"
                  >
                    移除
                  </button>
                </div>
              </div>
            </template>

            <template v-else-if="pgAction === 'ncccDownload'">
              <div class="field wide-col">
                <p class="hint-text">
                  將呼叫 <code>POST /Surrounding/rest/ts/PG/ncccdownload</code> 下載並解析 NCCC 回應媒體檔。
                </p>
              </div>
            </template>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                執行 PG 作業
              </button>
            </div>
          </form>

          <div v-if="ncccDetailRows.length > 0" class="table-wrap mt-16">
            <h3 class="section-title mb-8">NCCC 回應檔解析明細 (detail)</h3>
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th v-for="col in ncccDetailColumns" :key="col">{{ col }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in ncccDetailRows" :key="idx">
                  <td class="mono">{{ idx + 1 }}</td>
                  <td v-for="col in ncccDetailColumns" :key="col">{{ formatCell(row[col]) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 3: OneOnAir (/OOA) -->
        <template v-else>
          <div class="sub-action-bar mb-16">
            <button
              v-for="act in ooaActions"
              :key="act.key"
              type="button"
              :class="['chip-btn', { active: ooaAction === act.key }]"
              @click="ooaAction = act.key"
            >
              {{ act.label }}
            </button>
          </div>

          <form class="form-grid" @submit.prevent="submitOoaAction">
            <template v-if="ooaAction === 'paymentUrl'">
              <div class="field">
                <label>訂單編號 (order_no) *</label>
                <input v-model.trim="ooaForm.order_no" type="text" required />
              </div>
              <div class="field">
                <label>付款方式 (payment_type) *</label>
                <input v-model.trim="ooaForm.payment_type" type="text" required placeholder="例如 LINEPAY / JKO" />
              </div>
              <div class="field">
                <label>金額 (amt) *</label>
                <input v-model.number="ooaForm.amt" type="number" min="1" required />
              </div>
              <div class="field">
                <label>卡號 (card_no)</label>
                <input v-model.trim="ooaForm.card_no" type="text" />
              </div>
            </template>

            <template v-else-if="ooaAction === 'refund'">
              <div class="field">
                <label>原訂單編號 (order_no) *</label>
                <input v-model.trim="ooaForm.order_no" type="text" required />
              </div>
              <div class="field">
                <label>新退款單號 (new_order_no) *</label>
                <input v-model.trim="ooaForm.new_order_no" type="text" required />
              </div>
              <div class="field">
                <label>退款金額 (refund_amt) *</label>
                <input v-model.number="ooaForm.refund_amt" type="number" min="1" required />
              </div>
            </template>

            <template v-else-if="ooaAction === 'query'">
              <div class="field">
                <label>訂單編號 (order_no) *</label>
                <input v-model.trim="ooaForm.order_no" type="text" required />
              </div>
            </template>

            <template v-else-if="ooaAction === 'status'">
              <div class="field">
                <label>訂單編號 (order_no) *</label>
                <input v-model.trim="ooaForm.order_no" type="text" required />
              </div>
              <div class="field">
                <label>付款方式 (payment_type) *</label>
                <input v-model.trim="ooaForm.payment_type" type="text" required />
              </div>
            </template>

            <template v-else>
              <div class="field">
                <label>機器人端點 *</label>
                <select v-model="ooaForm.robotMode">
                  <option value="echo">echo（回聲測試）</option>
                  <option value="ITRobot">ITRobot（客服罐頭訊息）</option>
                  <option value="AIRobot">AIRobot（OpenAI 回覆）</option>
                </select>
              </div>
              <div class="field wide-col">
                <label>LINE Webhook JSON Payload *</label>
                <textarea
                  v-model="ooaForm.robotJson"
                  rows="7"
                  required
                  class="json-textarea mono"
                />
              </div>
            </template>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                執行 OneOnAir 作業
              </button>
            </div>
          </form>
        </template>

        <!-- 回應內容 -->
        <div v-if="objectEntries.length > 0" class="result-panel mt-16">
          <h3 class="section-title mb-8">最新回應內容</h3>
          <dl class="kv-grid">
            <div v-for="[k, v] in objectEntries" :key="k">
              <dt>{{ k }}</dt>
              <dd class="mono">{{ formatCell(v) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 近期操作紀錄 -->
        <div class="table-wrap mt-16">
          <h3 class="section-title mb-8">近期操作紀錄</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>端點</th>
                <th>狀態</th>
                <th>訊息</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="logs.length === 0">
                <td colspan="4" class="empty-td">尚無操作紀錄</td>
              </tr>
              <tr v-for="(item, idx) in logs" :key="idx">
                <td class="mono">{{ item.time }}</td>
                <td class="mono">{{ item.endpoint }}</td>
                <td>
                  <span :class="['pill', item.ok ? 'pill-ok' : 'pill-err']">
                    {{ item.ok ? '成功' : '失敗' }}
                  </span>
                </td>
                <td>{{ item.message }}</td>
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
import { tsPaymentApi } from '@/api/tsPaymentApi';

const tabs = [
  { key: 'payplus', label: 'PayPlus 綁卡與條碼 (/PP)' },
  { key: 'pg', label: 'TSPG & NCCC 交易/媒體檔 (/PG)' },
  { key: 'ooa', label: 'OneOnAir QR 與機器人 (/OOA)' },
];

const ppActions = [
  { key: 'barcode', label: '取得付款條碼 (getPaymentBarcode)' },
  { key: 'cardStatus', label: '查詢信用卡狀態 (getCreditCardStatus)' },
  { key: 'deleteAuth', label: '取消信用卡授權 (deleteCreditCardAuth)' },
  { key: 'cardList', label: '綁定卡片清單 (getCreditCardList)' },
  { key: 'cardPage', label: '取得綁卡頁 (getCardPage)' },
  { key: 'page3d', label: '查詢 3D 頁 (get3DPage)' },
  { key: 'result3d', label: '回報 3D 結果 (get3DResult)' },
];

const pgActions = [
  { key: 'tsAuth', label: '台新授權 (auth)' },
  { key: 'tsAuthCancel', label: '台新取消授權 (authCancel)' },
  { key: 'tsRefund', label: '台新退款 (refund)' },
  { key: 'tsRefundCancel', label: '台新取消退款 (refundCancel)' },
  { key: 'tsQuery', label: '台新交易查詢 (query)' },
  { key: 'getStatus', label: '內部訂單狀態 (getStatus)' },
  { key: 'ncccAuth', label: 'NCCC 授權 (ncccauth)' },
  { key: 'ncccAuthCancel', label: 'NCCC 取消授權 (ncccauthCancel)' },
  { key: 'ncccUpload', label: 'NCCC 媒體檔上傳 (ncccupload)' },
  { key: 'ncccDownload', label: 'NCCC 媒體檔下載 (ncccdownload)' },
];

const ooaActions = [
  { key: 'paymentUrl', label: '取得付款網址 (getPaymentUrl)' },
  { key: 'refund', label: 'QR 退款 (refund)' },
  { key: 'query', label: 'QR 交易查詢 (query)' },
  { key: 'status', label: '內部狀態查詢 (getStatus)' },
  { key: 'robot', label: 'LINE 機器人測試 (AIRobot/ITRobot/echo)' },
];

const activeTab = ref('payplus');
const ppAction = ref('barcode');
const pgAction = ref('tsAuth');
const ooaAction = ref('paymentUrl');
const loading = ref(false);
const latestResult = ref(null);
const logs = ref([]);

const alert = reactive({
  isError: false,
  message: '',
});

const ppForm = reactive({
  member_id: '',
  card_token: '',
  trans_no: '',
  order_no: '',
  payment_type: '04',
  memberId: '',
  barcode: '',
  raw3DResultJson: JSON.stringify(
    {
      RequestParams: {
        MerchantTradeNo: '',
        Status: 'SUCCESS',
        CardToken: '',
      },
    },
    null,
    2
  ),
});

const pgForm = reactive({
  order_no: '',
  ec_order_no: '',
  amt: 100,
  order_desc: '',
  card_no: '',
  install_period: 0,
  use_redeem: '0',
  pay_type: '',
  card_type: '',
});

function createNcccDetail() {
  return {
    mid: '',
    tid: '',
    order_no: '',
    price: 0,
    approve_code: '',
    order_type: '02',
    order_date: '',
  };
}

const ncccUploadForm = reactive({
  mid: '',
  send_date: '',
  serial_no: '',
  total_cnt: 1,
  amt_sign: '+',
  amt: 0,
  detail: [createNcccDetail()],
});

const ooaForm = reactive({
  order_no: '',
  payment_type: '',
  amt: 100,
  card_no: '',
  new_order_no: '',
  refund_amt: 100,
  robotMode: 'echo',
  robotJson: JSON.stringify(
    {
      events: [
        {
          type: 'message',
          replyToken: 'dummy-reply-token',
          message: {
            type: 'text',
            text: '測試訊息',
          },
        },
      ],
    },
    null,
    2
  ),
});

function notify(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function switchTab(key) {
  activeTab.value = key;
  notify(false, '');
}

function clearAll() {
  latestResult.value = null;
  logs.value = [];
  notify(false, '');
}

function addNcccDetail() {
  ncccUploadForm.detail.push(createNcccDetail());
}

function removeNcccDetail(idx) {
  ncccUploadForm.detail.splice(idx, 1);
}

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

const objectEntries = computed(() => {
  const data = latestResult.value;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  return Object.entries(data).filter(([, v]) => v !== null && v !== undefined && v !== '');
});

const cardListRows = computed(() => {
  const list = latestResult.value?.lResultData;
  return Array.isArray(list) ? list : [];
});

const cardListColumns = computed(() => {
  const set = new Set();
  for (const row of cardListRows.value) {
    if (row && typeof row === 'object') {
      Object.keys(row).forEach((k) => {
        if (row[k] !== null && row[k] !== undefined) set.add(k);
      });
    }
  }
  return Array.from(set);
});

const ncccDetailRows = computed(() => {
  const list = latestResult.value?.detail;
  return Array.isArray(list) ? list : [];
});

const ncccDetailColumns = computed(() => {
  const set = new Set();
  for (const row of ncccDetailRows.value) {
    if (row && typeof row === 'object') {
      Object.keys(row).forEach((k) => {
        if (row[k] !== null && row[k] !== undefined) set.add(k);
      });
    }
  }
  return Array.from(set);
});

function recordLog(endpoint, ok, message) {
  logs.value.unshift({
    time: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
    endpoint,
    ok,
    message,
  });
}

async function runAction(endpoint, fn, successText) {
  loading.value = true;
  notify(false, '');
  try {
    const res = await fn();
    const normalized = typeof res === 'string' ? { rawResponse: res } : res;
    latestResult.value = normalized;
    const msg =
      typeof successText === 'function'
        ? successText(normalized)
        : normalized?.message || successText || '執行完成';
    const failedCode =
      normalized &&
      typeof normalized === 'object' &&
      ['9999', '2001', 'not_found'].includes(String(normalized.code || ''));
    notify(Boolean(failedCode), msg);
    recordLog(endpoint, !failedCode, msg);
    return normalized;
  } catch (err) {
    latestResult.value = null;
    const msg = `作業失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
    return null;
  } finally {
    loading.value = false;
  }
}

function handlePpConnectTest() {
  runAction('/PP/connectTest', () => tsPaymentApi.ppConnectTest(), (r) => r?.message || 'PP 連線正常');
}

function handlePgConnectTest() {
  runAction('/PG/connectTest', () => tsPaymentApi.pgConnectTest(), (r) => r?.message || 'PG 連線正常');
}

function submitPayPlusAction() {
  switch (ppAction.value) {
    case 'barcode':
      runAction(
        '/PP/getPaymentBarcode',
        () =>
          tsPaymentApi.getPaymentBarcode({
            member_id: ppForm.member_id,
            card_token: ppForm.card_token,
            trans_no: ppForm.trans_no,
          }),
        (r) => `條碼：${r?.barcode || r?.message || '完成'}`
      );
      break;
    case 'cardStatus':
      runAction(
        '/PP/getCreditCardStatus',
        () =>
          tsPaymentApi.getCreditCardStatus({
            order_no: ppForm.order_no,
            member_id: ppForm.member_id,
            trans_no: ppForm.trans_no,
          }),
        (r) => `卡狀態：${r?.cardStatus || r?.message || '完成'}`
      );
      break;
    case 'deleteAuth':
      runAction(
        '/PP/deleteCreditCardAuth',
        () =>
          tsPaymentApi.deleteCreditCardAuth({
            member_id: ppForm.member_id,
            card_token: ppForm.card_token,
            trans_no: ppForm.trans_no,
            order_no: ppForm.order_no,
          }),
        (r) => r?.message || '取消授權完成'
      );
      break;
    case 'cardList':
      runAction(
        '/PP/getCreditCardList',
        () =>
          tsPaymentApi.getCreditCardList({
            member_id: ppForm.member_id,
            trans_no: ppForm.trans_no,
          }),
        (r) => `取得 ${Array.isArray(r?.lResultData) ? r.lResultData.length : 0} 張卡片`
      );
      break;
    case 'cardPage':
      runAction(
        '/PP/getCardPage',
        () =>
          tsPaymentApi.getCardPage({
            order_no: ppForm.order_no,
            member_id: ppForm.member_id,
            payment_type: ppForm.payment_type || '04',
          }),
        (r) => r?.sCardAuthUrl || r?.message || '取得綁卡頁完成'
      );
      break;
    case 'page3d':
      runAction(
        '/PP/get3DPage',
        () =>
          tsPaymentApi.get3DPage({
            memberId: ppForm.memberId,
            barcode: ppForm.barcode,
          }),
        (r) => r?.hpp_url || r?.message || '查詢 3D 頁完成'
      );
      break;
    case 'result3d':
      runAction(
        '/PP/get3DResult',
        () => tsPaymentApi.get3DResult(ppForm.raw3DResultJson),
        () => '3D 驗證結果回報完成'
      );
      break;
  }
}

function submitPgAction() {
  const basePayload = {
    order_no: pgForm.order_no,
    ec_order_no: pgForm.ec_order_no,
    amt: pgForm.amt,
    order_desc: pgForm.order_desc,
    card_no: pgForm.card_no,
    install_period: pgForm.install_period,
    use_redeem: pgForm.use_redeem,
    pay_type: pgForm.pay_type,
    card_type: pgForm.card_type,
  };

  switch (pgAction.value) {
    case 'tsAuth':
      runAction('/PG/auth', () => tsPaymentApi.tsAuth(basePayload), (r) => r?.sHppUrl || r?.message || '授權完成');
      break;
    case 'tsAuthCancel':
      runAction('/PG/authCancel', () => tsPaymentApi.tsAuthCancel(basePayload), (r) => r?.message || '取消授權完成');
      break;
    case 'tsRefund':
      runAction('/PG/refund', () => tsPaymentApi.tsRefund(basePayload), (r) => r?.message || '退款完成');
      break;
    case 'tsRefundCancel':
      runAction('/PG/refundCancel', () => tsPaymentApi.tsRefundCancel(basePayload), (r) => r?.message || '取消退款完成');
      break;
    case 'tsQuery':
      runAction(
        '/PG/query',
        () => tsPaymentApi.tsQuery({ order_no: pgForm.order_no, pay_type: pgForm.pay_type }),
        (r) => `${r?.sOrderStatus || ''} ${r?.sOrderStatusDesc || r?.message || '查詢完成'}`.trim()
      );
      break;
    case 'getStatus':
      runAction(
        '/PG/getStatus',
        () => tsPaymentApi.pgGetStatus({ order_no: pgForm.order_no, card_type: pgForm.card_type }),
        (r) => `${r?.code || ''} ${r?.message || '狀態查詢完成'}`.trim()
      );
      break;
    case 'ncccAuth':
      runAction('/PG/ncccauth', () => tsPaymentApi.ncccAuth(basePayload), (r) => r?.sHppUrl || r?.message || 'NCCC 授權完成');
      break;
    case 'ncccAuthCancel':
      runAction('/PG/ncccauthCancel', () => tsPaymentApi.ncccAuthCancel(basePayload), (r) => r?.message || 'NCCC 取消授權完成');
      break;
    case 'ncccUpload':
      runAction(
        '/PG/ncccupload',
        () =>
          tsPaymentApi.ncccUpload({
            ...ncccUploadForm,
            detail: ncccUploadForm.detail.map((d) => ({ ...d })),
          }),
        (r) => r?.upload_message || r?.message || 'NCCC 媒體檔上傳完成'
      );
      break;
    case 'ncccDownload':
      runAction(
        '/PG/ncccdownload',
        () => tsPaymentApi.ncccDownload(),
        (r) => r?.download_message || r?.message || 'NCCC 媒體檔下載完成'
      );
      break;
  }
}

function submitOoaAction() {
  switch (ooaAction.value) {
    case 'paymentUrl':
      runAction(
        '/OOA/getPaymentUrl',
        () =>
          tsPaymentApi.ooaGetPaymentUrl({
            order_no: ooaForm.order_no,
            payment_type: ooaForm.payment_type,
            amt: ooaForm.amt,
            card_no: ooaForm.card_no,
          }),
        (r) => r?.sWebUrl || r?.message || '取得付款網址完成'
      );
      break;
    case 'refund':
      runAction(
        '/OOA/refund',
        () =>
          tsPaymentApi.ooaRefund({
            order_no: ooaForm.order_no,
            new_order_no: ooaForm.new_order_no,
            refund_amt: ooaForm.refund_amt,
          }),
        (r) => r?.message || 'QR 退款完成'
      );
      break;
    case 'query':
      runAction(
        '/OOA/query',
        () => tsPaymentApi.ooaQuery({ order_no: ooaForm.order_no }),
        (r) => `${r?.sPaymentStatus || ''} ${r?.message || '查詢完成'}`.trim()
      );
      break;
    case 'status':
      runAction(
        '/OOA/getStatus',
        () =>
          tsPaymentApi.ooaGetStatus({
            order_no: ooaForm.order_no,
            payment_type: ooaForm.payment_type,
          }),
        (r) => `${r?.code || ''} ${r?.message || '狀態查詢完成'}`.trim()
      );
      break;
    case 'robot':
      runAction(
        `/OOA/${ooaForm.robotMode}`,
        () => tsPaymentApi.ooaRobot(ooaForm.robotMode, ooaForm.robotJson),
        () => `${ooaForm.robotMode} 請求已送出`
      );
      break;
  }
}
</script>

<style scoped>
.ts-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.ts-container {
  max-width: 1380px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.ts-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.ts-header h2 {
  margin: 0;
  font-size: 20px;
}
.ts-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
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
.card {
  background: #fff;
  padding: 20px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
}
.tab-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  color: #374151;
  border-radius: 6px;
  padding: 7px 14px;
  font-size: 13px;
  cursor: pointer;
}
.tab-btn.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.sub-action-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chip-btn {
  border: 1px solid #d1d5db;
  background: #fff;
  color: #374151;
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12px;
  cursor: pointer;
}
.chip-btn.active {
  background: #eff6ff;
  border-color: #2563eb;
  color: #1d4ed8;
  font-weight: 600;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
}
.wide-col {
  grid-column: 1 / -1;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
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
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.detail-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)) auto;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}
.detail-row input,
.detail-row select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 6px 8px;
  font-size: 12px;
  background: #fff;
}
.json-textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 10px;
  font-size: 12px;
  background: #fff;
}
.hint-text {
  margin: 0;
  font-size: 13px;
  color: #4b5563;
}
.form-actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.result-panel {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 14px 16px;
  background: #fcfcfd;
}
.kv-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 10px;
}
.kv-grid dt {
  font-size: 11px;
  color: #6b7280;
  margin-bottom: 2px;
}
.kv-grid dd {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  word-break: break-all;
}
.mb-8 {
  margin-bottom: 8px;
}
.mb-16 {
  margin-bottom: 16px;
}
.mt-16 {
  margin-top: 16px;
}
.table-wrap {
  overflow-x: auto;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th,
.data-table td {
  padding: 9px 10px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  white-space: nowrap;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.empty-td {
  text-align: center !important;
  padding: 24px !important;
  color: #9ca3af;
}
.pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}
.pill-ok {
  background: #d1fae5;
  color: #065f46;
}
.pill-err {
  background: #fee2e2;
  color: #991b1b;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 15px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-danger {
  background: #dc2626;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>
