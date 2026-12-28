<!-- src/views/Pos2PaymentDashboard.vue -->
<template>
  <div class="pos2-pay-dashboard">
    <header class="topbar">
      <div>
        <h1>POS2 行動支付 &amp; 交易上傳整合測試 Dashboard</h1>
        <p class="subtitle">
          LinePay (2) / PXPay (2) / PacePay (3) / TaiwanPay (3) / OnePay (3) / POS2 Tx (2) / SPOS Tx (1) 共 16 支 API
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

    <!-- LinePay -->
    <section v-if="activeTab === 'LinePay'" class="panel">
      <h2>LinePay（purchase / refund）</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="lp.center" type="text" /></label>
        <label>專櫃 (counterID)<input v-model.trim="lp.counterID" type="text" /></label>
        <label>商品名稱 (productName)<input v-model.trim="lp.productName" type="text" /></label>
        <label>金額 (amt)<input v-model.number="lp.amt" type="number" /></label>
        <label>付款碼 (oneTimeKey)<input v-model.trim="lp.oneTimeKey" type="text" /></label>
        <label>訂單編號 (orderID)<input v-model.trim="lp.orderID" type="text" /></label>
        <label>發票號碼 (invoiceNO)<input v-model.trim="lp.invoiceNO" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runLinePayPurchase">
          購買 (purchase)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runLinePayRefund">
          退款 (refund)
        </button>
      </div>
    </section>

    <!-- PXPay -->
    <section v-if="activeTab === 'PXPay'" class="panel">
      <h2>PXPay（purchase / refund）</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="px.center" type="text" /></label>
        <label>專櫃 (counterID)<input v-model.trim="px.counterID" type="text" /></label>
        <label>機台 (posID)<input v-model.trim="px.posID" type="text" /></label>
        <label>時間 (posDateTime)<input v-model.trim="px.posDateTime" type="text" /></label>
        <label>商品名稱 (productName)<input v-model.trim="px.productName" type="text" /></label>
        <label>金額 (amt)<input v-model.number="px.amt" type="number" /></label>
        <label>Hex oneTimeKey<input v-model.trim="px.oneTimeKey" type="text" /></label>
        <label>原訂單 (orderID)<input v-model.trim="px.orderID" type="text" /></label>
        <label>退貨單號 (newOrderId)<input v-model.trim="px.newOrderId" type="text" /></label>
        <label>發票號碼 (invoiceNo)<input v-model.trim="px.invoiceNo" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runPxPayPurchase">
          購買 (purchase)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runPxPayRefund">
          退款 (refund)
        </button>
      </div>
    </section>

    <!-- PacePay -->
    <section v-if="activeTab === 'PacePay'" class="panel">
      <h2>PacePay（purchase / query / refund）</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="pp.center" type="text" /></label>
        <label>專櫃 (counterId)<input v-model.trim="pp.counterId" type="text" /></label>
        <label>機台 (posId)<input v-model.trim="pp.posId" type="text" /></label>
        <label>時間 (posDateTimeStr)<input v-model.trim="pp.posDateTimeStr" type="text" /></label>
        <label>商品名稱 (productName)<input v-model.trim="pp.productName" type="text" /></label>
        <label>金額 (amount)<input v-model.number="pp.amount" type="number" /></label>
        <label>Hex oneTimeKey<input v-model.trim="pp.oneTimeKey" type="text" /></label>
        <label>訂單編號 (orderId)<input v-model.trim="pp.orderId" type="text" /></label>
        <label>發票號碼 (invoiceNo)<input v-model.trim="pp.invoiceNo" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runPacePayPurchase">
          購買 (purchase)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPacePayQuery">
          查詢 (query)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runPacePayRefund">
          退款 (refund)
        </button>
      </div>
    </section>

    <!-- TaiwanPay -->
    <section v-if="activeTab === 'TaiwanPay'" class="panel">
      <h2>TaiwanPay（purchase / refund / query）</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="tw.center" type="text" /></label>
        <label>專櫃 (counterID)<input v-model.trim="tw.counterID" type="text" /></label>
        <label>機台 (posID)<input v-model.trim="tw.posID" type="text" /></label>
        <label>時間 (posDateTime)<input v-model.trim="tw.posDateTime" type="text" /></label>
        <label>商品名稱 (productName)<input v-model.trim="tw.productName" type="text" /></label>
        <label>金額 (amt)<input v-model.number="tw.amt" type="number" /></label>
        <label>Hex oneTimeKey<input v-model.trim="tw.oneTimeKey" type="text" /></label>
        <label>訂單編號 (orderID)<input v-model.trim="tw.orderID" type="text" /></label>
        <label>發票號碼 (invoiceNO)<input v-model.trim="tw.invoiceNO" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runTaiwanPayPurchase">
          購買 (purchase)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runTaiwanPayQuery">
          查詢 (query)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runTaiwanPayRefund">
          退款 (refund)
        </button>
      </div>
    </section>

    <!-- OnePay -->
    <section v-if="activeTab === 'OnePay'" class="panel">
      <h2>OnePay（purchase / refund / query）</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="op.center" type="text" /></label>
        <label>專櫃 (counterId)<input v-model.trim="op.counterId" type="text" /></label>
        <label>機台 (posId)<input v-model.trim="op.posId" type="text" /></label>
        <label>時間 (posDateTime)<input v-model.trim="op.posDateTime" type="text" /></label>
        <label>商品名稱 (productName)<input v-model.trim="op.productName" type="text" /></label>
        <label>金額 (amount)<input v-model.number="op.amount" type="number" /></label>
        <label>oneTimeKey<input v-model.trim="op.oneTimeKey" type="text" /></label>
        <label>原訂單 (orderId)<input v-model.trim="op.orderId" type="text" /></label>
        <label>退貨單號 (newOrderId)<input v-model.trim="op.newOrderId" type="text" /></label>
        <label>發票號碼 (invoiceNo)<input v-model.trim="op.invoiceNo" type="text" /></label>
        <label>錢包類型 (moPayType)<input v-model.trim="op.moPayType" type="text" /></label>
        <label>交易類型 (tradeType)<input v-model.trim="op.tradeType" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runOnePayPurchase">
          購買 (purchase)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runOnePayQuery">
          查詢 (query)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runOnePayRefund">
          退款 (refund)
        </button>
      </div>
    </section>

    <!-- 交易上傳 (POS2 + SPOS) -->
    <section v-if="activeTab === '交易上傳'" class="panel">
      <h2>POS2 Transaction（validate / upload）</h2>
      <div class="form-grid">
        <label>發票號碼 (invoiceNo)<input v-model.trim="pos2Tx.invoiceNo" type="text" /></label>
        <label>隨機碼 (randomNo)<input v-model.trim="pos2Tx.randomNo" type="text" /></label>
        <label>
          Authorization Header
          <input v-model.trim="pos2Tx.authorization" type="text" placeholder="Bearer ..." />
        </label>
      </div>
      <label class="json-field">
        POS2 交易上傳 JSON 陣列 (List&lt;POS2Bean&gt;)
        <textarea v-model="pos2Tx.payloadJson" rows="7"></textarea>
      </label>
      <div class="actions">
        <button type="button" class="btn" :disabled="busy" @click="runPos2Validate">
          發票驗證 (validate)
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runPos2Upload">
          交易上傳 ERP (upload)
        </button>
      </div>

      <hr class="divider" />

      <h2>SPOS Transaction（upload）</h2>
      <div class="form-grid">
        <label>
          authorization Header (Bearer)
          <input v-model.trim="sposTx.authorization" type="text" placeholder="Bearer ..." />
        </label>
      </div>
      <label class="json-field">
        SPOS 交易上傳 JSON 陣列 (List&lt;SPOSBean&gt;)
        <textarea v-model="sposTx.payloadJson" rows="6"></textarea>
      </label>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runSposUpload">
          特殊 POS 交易上傳 (upload)
        </button>
      </div>
    </section>

    <!-- Mock 訂單狀態快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 訂單狀態快照</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>通路</th>
              <th>訂單號</th>
              <th>金額</th>
              <th>狀態</th>
              <th>交易序號</th>
              <th>發票</th>
              <th>時間</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in orderSnapshot" :key="o.orderId">
              <td>{{ o.channel }}</td>
              <td>{{ o.orderId }}</td>
              <td>{{ o.amount }}</td>
              <td>{{ o.status }}</td>
              <td class="mono">{{ o.transactionId }}</td>
              <td>{{ o.invoiceNo || '-' }}</td>
              <td>{{ o.transTime || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Mock 上傳批次快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 已上傳批次快照</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>通道</th>
              <th>筆數</th>
              <th>驗證標頭</th>
              <th>首筆摘要</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="uploadRows.length === 0">
              <td colspan="4" class="empty">尚無上傳批次</td>
            </tr>
            <tr v-for="(row, idx) in uploadRows" :key="idx">
              <td>{{ row.channel }}</td>
              <td>{{ row.count }}</td>
              <td class="mono">{{ row.authMasked }}</td>
              <td class="mono">{{ row.preview }}</td>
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
import { computed, onMounted, reactive, ref } from 'vue';
import {
  getDefaultPos2UploadJson,
  getDefaultSposUploadJson,
  getMockPaymentSnapshot,
  getMockUploadSnapshot,
  getUseMock,
  linePayPurchase,
  linePayRefund,
  onePayPurchase,
  onePayQuery,
  onePayRefund,
  pacePayPurchase,
  pacePayQuery,
  pacePayRefund,
  pos2TransactionUpload,
  pos2TransactionValidate,
  pxPayPurchase,
  pxPayRefund,
  setUseMock,
  sposTransactionUpload,
  taiwanPayPurchase,
  taiwanPayQuery,
  taiwanPayRefund
} from '../api/pos2PaymentApi.js';

const tabs = ['LinePay', 'PXPay', 'PacePay', 'TaiwanPay', 'OnePay', '交易上傳'];
const activeTab = ref('LinePay');
const useMock = ref(getUseMock());
const busy = ref(false);
const orderSnapshot = ref([]);
const uploadSnapshot = ref({ pos2Batches: [], sposBatches: [] });
const logs = ref([]);

const lp = reactive({
  center: 'BY001',
  counterID: 'C001',
  productName: '比漾商品',
  amt: 1280,
  oneTimeKey: '2800123456789012',
  orderID: 'ORD_LP_001',
  invoiceNO: 'AB12345678'
});

const px = reactive({
  center: 'BY001',
  counterID: 'C001',
  posID: 'POS01',
  posDateTime: '20261228160500',
  productName: '比漾商品',
  amt: 990,
  oneTimeKey: '31323334',
  orderID: 'ORD_PX_001',
  newOrderId: 'R_ORD_PX_001',
  invoiceNo: 'AB12345678'
});

const pp = reactive({
  center: 'BY001',
  counterId: 'C001',
  posId: 'POS01',
  posDateTimeStr: '20261228161000',
  productName: '比漾商品',
  amount: 650,
  oneTimeKey: '31323334',
  orderId: 'ORD_PP_001',
  invoiceNo: 'AB12345678'
});

const tw = reactive({
  center: 'BY001',
  counterID: 'C001',
  posID: 'POS01',
  posDateTime: '20261228161500',
  productName: '比漾商品',
  amt: 500,
  oneTimeKey: '31323334',
  orderID: 'ORD_TW_001',
  invoiceNO: 'AB12345678'
});

const op = reactive({
  center: 'BY001',
  counterId: 'C001',
  posId: 'POS01',
  posDateTime: '20261228162000',
  productName: '比漾商品',
  amount: 880,
  oneTimeKey: '31323334',
  orderId: 'ORD_OP_001',
  newOrderId: 'R_ORD_OP_001',
  invoiceNo: 'AB12345678',
  moPayType: 'OnePay',
  tradeType: 'PAYMENT'
});

const pos2Tx = reactive({
  invoiceNo: 'AB12345678',
  randomNo: '8888',
  authorization: 'Bearer 7372ea89fbaf48ea6937a5b4b08b7066',
  payloadJson: getDefaultPos2UploadJson()
});

const sposTx = reactive({
  authorization: 'Bearer 7372ea89fbaf48ea6937a5b4b08b7066',
  payloadJson: getDefaultSposUploadJson()
});

const banner = reactive({ type: 'info', message: '' });

const uploadRows = computed(() => {
  const all = [...uploadSnapshot.value.pos2Batches, ...uploadSnapshot.value.sposBatches];
  return all.map((b) => ({
    channel: b.channel,
    count: b.count,
    authMasked: b.authMasked,
    preview: JSON.stringify(b.records?.[0] || {})
  }));
});

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshots() {
  orderSnapshot.value = getMockPaymentSnapshot();
  uploadSnapshot.value = getMockUploadSnapshot();
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  if (useMock.value) refreshSnapshots();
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
    if (useMock.value) refreshSnapshots();
  } catch (err) {
    showBanner('error', `${apiName} 例外：${err.message}`);
  } finally {
    busy.value = false;
  }
}

// LinePay
const runLinePayPurchase = () => execApi('LinePay/purchase', () => linePayPurchase(lp));
const runLinePayRefund = () =>
  execApi('LinePay/refund', () => linePayRefund(lp.center, lp.invoiceNO, lp.orderID));

// PXPay
const runPxPayPurchase = () => execApi('PXPay/purchase', () => pxPayPurchase(px));
const runPxPayRefund = () => execApi('PXPay/refund', () => pxPayRefund(px));

// PacePay
const runPacePayPurchase = () => execApi('PacePay/purchase', () => pacePayPurchase(pp));
const runPacePayQuery = () => execApi('PacePay/query', () => pacePayQuery(pp.center, pp.orderId));
const runPacePayRefund = () =>
  execApi('PacePay/refund', () =>
    pacePayRefund({
      center: pp.center,
      invoiceNo: pp.invoiceNo,
      orderId: pp.orderId,
      posId: pp.posId,
      posDateTime: pp.posDateTimeStr
    })
  );

// TaiwanPay
const runTaiwanPayPurchase = () => execApi('TaiwanPay/purchase', () => taiwanPayPurchase(tw));
const runTaiwanPayQuery = () =>
  execApi('TaiwanPay/query', () => taiwanPayQuery(tw.orderID, tw.posID));
const runTaiwanPayRefund = () => execApi('TaiwanPay/refund', () => taiwanPayRefund(tw));

// OnePay
const runOnePayPurchase = () => execApi('OnePay/purchase', () => onePayPurchase(op));
const runOnePayQuery = () =>
  execApi('OnePay/query', () =>
    onePayQuery({
      center: op.center,
      posID: op.posId,
      posDateTime: op.posDateTime,
      oneTimeKey: op.oneTimeKey,
      orderID: op.orderId,
      tradeType: op.tradeType
    })
  );
const runOnePayRefund = () => execApi('OnePay/refund', () => onePayRefund(op));

// 交易上傳
const runPos2Validate = () =>
  execApi('POS2/Transaction/validate', () =>
    pos2TransactionValidate(pos2Tx.invoiceNo, pos2Tx.randomNo)
  );

const runPos2Upload = () =>
  execApi('POS2/Transaction/upload', () => {
    const parsed = JSON.parse(pos2Tx.payloadJson);
    if (!Array.isArray(parsed)) throw new Error('POS2 上傳內容必須為 JSON 陣列');
    return pos2TransactionUpload(parsed, pos2Tx.authorization);
  });

const runSposUpload = () =>
  execApi('SPOS/Transaction/upload', () => {
    const parsed = JSON.parse(sposTx.payloadJson);
    if (!Array.isArray(parsed)) throw new Error('SPOS 上傳內容必須為 JSON 陣列');
    return sposTransactionUpload(parsed, sposTx.authorization);
  });

onMounted(() => {
  useMock.value = getUseMock();
  if (useMock.value) refreshSnapshots();
});
</script>

<style scoped>
.pos2-pay-dashboard {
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

.divider {
  border: 0;
  border-top: 1px solid #e5e7eb;
  margin: 20px 0;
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

input,
textarea {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
}

.json-field {
  margin-top: 12px;
}

textarea {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  resize: vertical;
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