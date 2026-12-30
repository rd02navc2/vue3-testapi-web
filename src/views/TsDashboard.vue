<!-- src/views/TsDashboard.vue -->
<template>
  <div class="ts-dashboard">
    <header class="topbar">
      <div>
        <h1>訂位金流整合測試 Dashboard (OOA / PP / PG)</h1>
        <p class="subtitle">
          OOA (9) + PP (8) + PG (12) 共 29 支 API
        </p>
      </div>
      <label class="mock-toggle">
        <input type="checkbox" v-model="useMock" @change="onToggleMock" />
        <span>Mock 模式（{{ useMock ? '開啟' : '關閉' }}）</span>
      </label>
    </header>

    <section v-if="banner.message" :class="['banner', `banner--${banner.type}`]">
      <span>{{ banner.message }}</span>
      <button type="button" @click="banner.message = ''">關閉</button>
    </section>

    <nav class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab"
        type="button"
        :class="['tab', { 'tab--active': activeTab === tab }]"
        @click="activeTab = tab"
      >
        {{ tab }}
      </button>
    </nav>

    <!-- Tab 1: OOA (9 支) -->
    <section v-if="activeTab === 'OOA 支付與機器人'" class="panel">
      <h2>OOA 機器人、支付與回調（9 支 API）</h2>
      <div class="form-grid">
        <label>訂單編號 (order_no)<input v-model.trim="ooa.order_no" type="text" /></label>
        <label>退款單號 (new_order_no)<input v-model.trim="ooa.new_order_no" type="text" /></label>
        <label>支付方式 (payment_type)<input v-model.trim="ooa.payment_type" type="text" /></label>
        <label>金額 (amt)<input v-model.number="ooa.amt" type="number" /></label>
        <label>退款金額 (refund_amt)<input v-model.number="ooa.refund_amt" type="number" /></label>
        <label>回調代碼 (rtncode)<input v-model.trim="ooa.rtncode" type="text" /></label>
        <label>回調訊息 (rtnmsg)<input v-model.trim="ooa.rtnmsg" type="text" /></label>
        <label>機器人訊息<input v-model.trim="ooa.robotText" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn" :disabled="busy" @click="runOoaAIRobot">AIRobot</button>
        <button type="button" class="btn" :disabled="busy" @click="runOoaITRobot">ITRobot</button>
        <button type="button" class="btn" :disabled="busy" @click="runOoaEcho">echo</button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runOoaGetPaymentUrl">
          getPaymentUrl
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runOoaRefund">
          refund
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runOoaQuery">query</button>
        <button type="button" class="btn" :disabled="busy" @click="runOoaGetConfirm">getConfirm</button>
        <button type="button" class="btn" :disabled="busy" @click="runOoaGetNotify">getNotify</button>
        <button type="button" class="btn" :disabled="busy" @click="runOoaGetStatus">getStatus</button>
      </div>
    </section>

    <!-- Tab 2: PayPlus (8 支) -->
    <section v-if="activeTab === 'PayPlus 綁卡'" class="panel">
      <h2>PayPlus 條碼、綁卡與 3D 驗證（8 支 API）</h2>
      <div class="form-grid">
        <label>會員編號 (member_id)<input v-model.trim="pp.member_id" type="text" /></label>
        <label>交易編號 (trans_no)<input v-model.trim="pp.trans_no" type="text" /></label>
        <label>卡片 Token (card_token)<input v-model.trim="pp.card_token" type="text" /></label>
        <label>訂單編號 (order_no)<input v-model.trim="pp.order_no" type="text" /></label>
        <label>支付類型 (payment_type)<input v-model.trim="pp.payment_type" type="text" /></label>
        <label>條碼 (barcode)<input v-model.trim="pp.barcode" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn" :disabled="busy" @click="runPpBarcode">
          getPaymentBarcode
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPpCardStatus">
          getCreditCardStatus
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runPpDeleteAuth">
          deleteCreditCardAuth
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPpCardList">
          getCreditCardList
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runPpCardPage">
          getCardPage
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPpResult">getResult</button>
        <button type="button" class="btn" :disabled="busy" @click="runPp3DResult">get3DResult</button>
        <button type="button" class="btn" :disabled="busy" @click="runPp3DPage">get3DPage</button>
      </div>
    </section>

    <!-- Tab 3: TSPG & NCCC (12 支) -->
    <section v-if="activeTab === 'PG 與 NCCC'" class="panel">
      <h2>TSPG 授權／退款與 NCCC 批次（12 支 API）</h2>
      <div class="form-grid">
        <label>訂單編號 (order_no)<input v-model.trim="pg.order_no" type="text" /></label>
        <label>電商單號 (ec_order_no)<input v-model.trim="pg.ec_order_no" type="text" /></label>
        <label>支付別 (pay_type)<input v-model.trim="pg.pay_type" type="text" /></label>
        <label>卡別 (card_type)<input v-model.trim="pg.card_type" type="text" /></label>
        <label>金額 (amt)<input v-model.number="pg.amt" type="number" /></label>
        <label>期數 (install_period)<input v-model.number="pg.install_period" type="number" /></label>
        <label>特店代號 (s_mid)<input v-model.trim="pg.s_mid" type="text" /></label>
        <label>回傳碼 (ret_code)<input v-model.trim="pg.ret_code" type="text" /></label>
        <label>回傳訊息 (ret_msg)<input v-model.trim="pg.ret_msg" type="text" /></label>
        <label>NCCC KEY<input v-model.trim="pg.ncccKey" type="text" /></label>
        <label>批次 MID<input v-model.trim="pg.mid" type="text" /></label>
        <label>批次筆數 (total_cnt)<input v-model.number="pg.total_cnt" type="number" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runPgAuth">auth</button>
        <button type="button" class="btn" :disabled="busy" @click="runPgAuthCancel">authCancel</button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runPgRefund">refund</button>
        <button type="button" class="btn" :disabled="busy" @click="runPgRefundCancel">
          refundCancel
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPgQuery">query</button>
        <button type="button" class="btn" :disabled="busy" @click="runPgPostBack">getPostBack</button>
        <button type="button" class="btn" :disabled="busy" @click="runPgStatus">getStatus</button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runPgNcccAuth">
          ncccauth
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPgNcccAuthCancel">
          ncccauthCancel
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPgNcccPostBack">
          getNCCCPostBack
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPgNcccUpload">ncccupload</button>
        <button type="button" class="btn" :disabled="busy" @click="runPgNcccDownload">
          ncccdownload
        </button>
      </div>
    </section>

    <!-- Mock 狀態快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 訂單與綁卡快照</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>類別</th>
              <th>單號 / ID</th>
              <th>狀態</th>
              <th>金額 / 備註</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in snapshot.ooaOrders" :key="`ooa-${o.order_no}`">
              <td>OOA</td>
              <td>{{ o.order_no }}</td>
              <td>{{ o.paymentStatus }} ({{ o.statusCode }})</td>
              <td>{{ o.amt }}</td>
            </tr>
            <tr v-for="c in snapshot.ppCards" :key="`pp-${c.orderNo}`">
              <td>PP</td>
              <td>{{ c.orderNo }} / {{ c.memberId }}</td>
              <td>{{ c.cardStatus }}</td>
              <td>{{ c.cardNumber }}</td>
            </tr>
            <tr v-for="p in snapshot.pgOrders" :key="`pg-${p.order_no}`">
              <td>PG</td>
              <td>{{ p.order_no }}</td>
              <td>{{ p.orderStatusDesc }} ({{ p.statusCode }})</td>
              <td>{{ p.amt }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 執行紀錄 -->
    <section class="panel">
      <div class="panel-header">
        <h2>執行紀錄 ({{ logs.length }})</h2>
        <button type="button" class="btn" :disabled="logs.length === 0" @click="logs = []">
          清空
        </button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>時間</th>
              <th>API</th>
              <th>代碼</th>
              <th>訊息</th>
              <th>原始回應</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="logs.length === 0">
              <td colspan="5" class="empty">尚無執行紀錄</td>
            </tr>
            <tr v-for="(r, idx) in logs" :key="idx">
              <td>{{ r.time }}</td>
              <td>{{ r.api }}</td>
              <td>{{ r.code }}</td>
              <td>{{ r.message }}</td>
              <td class="mono">{{ r.raw }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import {
  getMockTsSnapshot,
  getUseMock,
  ooaAIRobot,
  ooaEcho,
  ooaGetConfirm,
  ooaGetNotify,
  ooaGetPaymentUrl,
  ooaGetStatus,
  ooaITRobot,
  ooaQuery,
  ooaRefund,
  pgAuth,
  pgAuthCancel,
  pgGetNCCCPostBack,
  pgGetPostBack,
  pgGetStatus,
  pgNcccAuth,
  pgNcccAuthCancel,
  pgNcccDownload,
  pgNcccUpload,
  pgQuery,
  pgRefund,
  pgRefundCancel,
  ppDeleteCreditCardAuth,
  ppGet3DPage,
  ppGet3DResult,
  ppGetCardPage,
  ppGetCreditCardList,
  ppGetCreditCardStatus,
  ppGetPaymentBarcode,
  ppGetResult,
  setUseMock
} from '../api/tsApi.js';

const tabs = ['OOA 支付與機器人', 'PayPlus 綁卡', 'PG 與 NCCC'];
const activeTab = ref('OOA 支付與機器人');
const useMock = ref(getUseMock());
const busy = ref(false);
const logs = ref([]);
const snapshot = ref({ ooaOrders: [], ppCards: [], pgOrders: [] });

const ooa = reactive({
  order_no: 'OOA20261229001',
  new_order_no: 'OOA20261229001R1',
  payment_type: 'LINEPAY',
  amt: 1200,
  refund_amt: 1200,
  rtncode: '000',
  rtnmsg: 'Success',
  robotText: '測試訂位問題'
});

const pp = reactive({
  member_id: 'M001',
  trans_no: 'TRN20261229001',
  card_token: 'TOK_PP_001',
  order_no: 'PP20261229001',
  payment_type: '04',
  barcode: '988012290001'
});

const pg = reactive({
  order_no: 'PG20261229001',
  ec_order_no: 'EC20261229001',
  pay_type: '1',
  card_type: '0',
  amt: 2500,
  install_period: 0,
  s_mid: 'MID001',
  ret_code: '00',
  ret_msg: 'Success',
  ncccKey: 'KEY_MOCK_001',
  mid: 'MID_NCCC_001',
  total_cnt: 2
});

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  snapshot.value = getMockTsSnapshot();
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  if (useMock.value) refreshSnapshot();
}

function nowTime() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function execApi(apiName, fn) {
  busy.value = true;
  try {
    const res = await fn();
    const payload = res.data || {};
    const msg = payload.message || res.message || '完成';
    logs.value.unshift({
      time: nowTime(),
      api: apiName,
      code: payload.code ?? res.code ?? '-',
      message: msg,
      raw: JSON.stringify(payload)
    });
    if (res.ok) {
      showBanner('success', `${apiName}：${msg}`);
    } else {
      showBanner('error', `${apiName}：${msg}`);
    }
    if (useMock.value) refreshSnapshot();
  } catch (err) {
    showBanner('error', `${apiName} 例外：${err.message}`);
  } finally {
    busy.value = false;
  }
}

// OOA (9)
const runOoaAIRobot = () =>
  execApi('OOA/AIRobot', () =>
    ooaAIRobot({ events: [{ type: 'message', replyToken: 't1', message: { type: 'text', text: ooa.robotText } }] })
  );
const runOoaITRobot = () =>
  execApi('OOA/ITRobot', () =>
    ooaITRobot({ events: [{ type: 'message', replyToken: 't2', message: { type: 'text', text: ooa.robotText } }] })
  );
const runOoaEcho = () =>
  execApi('OOA/echo', () =>
    ooaEcho({ events: [{ type: 'message', replyToken: 't3', message: { type: 'text', text: ooa.robotText } }] })
  );
const runOoaGetPaymentUrl = () =>
  execApi('OOA/getPaymentUrl', () =>
    ooaGetPaymentUrl({ order_no: ooa.order_no, payment_type: ooa.payment_type, amt: ooa.amt })
  );
const runOoaRefund = () =>
  execApi('OOA/refund', () =>
    ooaRefund({ order_no: ooa.order_no, new_order_no: ooa.new_order_no, refund_amt: ooa.refund_amt })
  );
const runOoaQuery = () => execApi('OOA/query', () => ooaQuery({ order_no: ooa.order_no }));
const runOoaGetConfirm = () => execApi('OOA/getConfirm', () => ooaGetConfirm(ooa.order_no));
const runOoaGetNotify = () =>
  execApi('OOA/getNotify', () =>
    ooaGetNotify({ merchanttradeno: ooa.order_no, rtncode: ooa.rtncode, rtnmsg: ooa.rtnmsg })
  );
const runOoaGetStatus = () =>
  execApi('OOA/getStatus', () =>
    ooaGetStatus({ order_no: ooa.order_no, payment_type: ooa.payment_type })
  );

// PP (8)
const runPpBarcode = () =>
  execApi('PP/getPaymentBarcode', () =>
    ppGetPaymentBarcode({ member_id: pp.member_id, card_token: pp.card_token, trans_no: pp.trans_no })
  );
const runPpCardStatus = () =>
  execApi('PP/getCreditCardStatus', () =>
    ppGetCreditCardStatus({ order_no: pp.order_no, member_id: pp.member_id, trans_no: pp.trans_no })
  );
const runPpDeleteAuth = () =>
  execApi('PP/deleteCreditCardAuth', () =>
    ppDeleteCreditCardAuth({ order_no: pp.order_no, member_id: pp.member_id, card_token: pp.card_token, trans_no: pp.trans_no })
  );
const runPpCardList = () =>
  execApi('PP/getCreditCardList', () =>
    ppGetCreditCardList({ member_id: pp.member_id, trans_no: pp.trans_no })
  );
const runPpCardPage = () =>
  execApi('PP/getCardPage', () =>
    ppGetCardPage({ order_no: pp.order_no, member_id: pp.member_id, payment_type: pp.payment_type })
  );
const runPpResult = () =>
  execApi('PP/getResult', () => ppGetResult({ OrderNo: pp.order_no, MemberId: pp.member_id }));
const runPp3DResult = () =>
  execApi('PP/get3DResult', () =>
    ppGet3DResult({ RequestParams: { MerchantTradeNo: pp.order_no, Status: 'SUCCESS' } })
  );
const runPp3DPage = () =>
  execApi('PP/get3DPage', () => ppGet3DPage({ memberId: pp.member_id, barcode: pp.barcode }));

// PG (12)
const runPgAuth = () =>
  execApi('PG/auth', () =>
    pgAuth({
      order_no: pg.order_no,
      ec_order_no: pg.ec_order_no,
      pay_type: pg.pay_type,
      amt: pg.amt,
      install_period: pg.install_period
    })
  );
const runPgAuthCancel = () =>
  execApi('PG/authCancel', () =>
    pgAuthCancel({ order_no: pg.order_no, pay_type: pg.pay_type, amt: pg.amt })
  );
const runPgRefund = () =>
  execApi('PG/refund', () =>
    pgRefund({ order_no: pg.order_no, pay_type: pg.pay_type, amt: pg.amt })
  );
const runPgRefundCancel = () =>
  execApi('PG/refundCancel', () =>
    pgRefundCancel({ order_no: pg.order_no, pay_type: pg.pay_type, amt: pg.amt })
  );
const runPgQuery = () =>
  execApi('PG/query', () => pgQuery({ order_no: pg.order_no, pay_type: pg.pay_type }));
const runPgPostBack = () =>
  execApi('PG/getPostBack', () =>
    pgGetPostBack({
      s_mid: pg.s_mid,
      ret_code: pg.ret_code,
      tx_type: '1',
      order_no: pg.order_no,
      ret_msg: pg.ret_msg
    })
  );
const runPgStatus = () =>
  execApi('PG/getStatus', () =>
    pgGetStatus({ order_no: pg.order_no, card_type: pg.card_type })
  );
const runPgNcccAuth = () =>
  execApi('PG/ncccauth', () =>
    pgNcccAuth({
      order_no: pg.order_no,
      ec_order_no: pg.ec_order_no,
      amt: pg.amt,
      install_period: pg.install_period
    })
  );
const runPgNcccAuthCancel = () =>
  execApi('PG/ncccauthCancel', () =>
    pgNcccAuthCancel({ order_no: pg.order_no, pay_type: pg.pay_type, amt: pg.amt })
  );
const runPgNcccPostBack = () =>
  execApi('PG/getNCCCPostBack', () => pgGetNCCCPostBack(pg.ncccKey));
const runPgNcccUpload = () =>
  execApi('PG/ncccupload', () =>
    pgNcccUpload({
      mid: pg.mid,
      send_date: '20261229',
      serial_no: '000001',
      total_cnt: pg.total_cnt,
      amt: pg.amt
    })
  );
const runPgNcccDownload = () => execApi('PG/ncccdownload', () => pgNcccDownload({}));

onMounted(() => {
  useMock.value = getUseMock();
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.ts-dashboard {
  max-width: 1220px;
  margin: 0 auto;
  padding: 24px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1f2937;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
}

.topbar h1 {
  margin: 0;
  font-size: 22px;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #f9fafb;
  font-size: 14px;
  cursor: pointer;
}

.tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.tab {
  padding: 8px 16px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #ffffff;
  cursor: pointer;
  font-size: 14px;
}

.tab--active {
  background: #1d4ed8;
  border-color: #1d4ed8;
  color: #ffffff;
}

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 14px;
  font-size: 14px;
}

.banner--info {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e40af;
}

.banner--success {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
}

.banner--error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 18px;
  margin-bottom: 18px;
}

.panel h2 {
  margin: 0 0 12px;
  font-size: 16px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.panel-header h2 {
  margin: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
  gap: 10px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #374151;
}

input {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
}

.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 14px;
}

.btn {
  padding: 8px 14px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 13px;
  background: #ffffff;
  cursor: pointer;
}

.btn--primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
}

.btn--danger {
  background: #dc2626;
  border-color: #dc2626;
  color: #ffffff;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

th,
td {
  padding: 9px 10px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}

th {
  background: #f9fafb;
  font-weight: 600;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  word-break: break-all;
}

.empty {
  text-align: center;
  color: #6b7280;
  padding: 20px;
}
</style>