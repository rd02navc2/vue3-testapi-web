<!-- src/views/MobilePayDashboard.vue -->
<template>
  <div class="pay-dashboard">
    <header class="topbar">
      <div>
        <h1>行動支付整合測試 Dashboard</h1>
        <p class="subtitle">對應 LinePay / OnePay / PacePay / PXPay 共 10 支 API</p>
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
        <label>館別<input v-model.trim="lp.center" type="text" /></label>
        <label>專櫃<input v-model.trim="lp.counterID" type="text" /></label>
        <label>商品名稱<input v-model.trim="lp.productName" type="text" /></label>
        <label>金額<input v-model.number="lp.amt" type="number" /></label>
        <label>一次性付款碼<input v-model.trim="lp.oneTimeKey" type="text" /></label>
        <label>訂單編號<input v-model.trim="lp.orderID" type="text" /></label>
        <label>發票號碼（退款用）<input v-model.trim="lp.invoiceNO" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runLpPurchase">
          LinePay 購買
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runLpRefund">
          LinePay 退款
        </button>
      </div>
    </section>

    <!-- OnePay -->
    <section v-if="activeTab === 'OnePay'" class="panel">
      <h2>OnePay（purchase / refund / query）</h2>
      <div class="form-grid">
        <label>館別<input v-model.trim="op.center" type="text" /></label>
        <label>專櫃<input v-model.trim="op.counterID" type="text" /></label>
        <label>機台<input v-model.trim="op.posID" type="text" /></label>
        <label>交易時間 (yyyyMMddHHmmss)<input v-model.trim="op.posDateTime" type="text" /></label>
        <label>商品名稱<input v-model.trim="op.productName" type="text" /></label>
        <label>金額<input v-model.number="op.amt" type="number" /></label>
        <label>付款碼<input v-model.trim="op.oneTimeKey" type="text" /></label>
        <label>訂單編號<input v-model.trim="op.orderID" type="text" /></label>
        <label>新訂單編號（退款用）<input v-model.trim="op.newOrderId" type="text" /></label>
        <label>發票號碼（退款用）<input v-model.trim="op.invoiceNo" type="text" /></label>
        <label>支付別<input v-model.trim="op.moPayType" type="text" /></label>
        <label>查詢類型<input v-model.trim="op.tradeType" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runOpPurchase">
          OnePay 購買
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runOpQuery">
          OnePay 查詢
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runOpRefund">
          OnePay 退款
        </button>
      </div>
    </section>

    <!-- PacePay -->
    <section v-if="activeTab === 'PacePay'" class="panel">
      <h2>PacePay（purchase / query / refund）</h2>
      <div class="form-grid">
        <label>館別<input v-model.trim="pp.center" type="text" /></label>
        <label>專櫃<input v-model.trim="pp.counterId" type="text" /></label>
        <label>機台<input v-model.trim="pp.posId" type="text" /></label>
        <label>交易時間 (yyyyMMddHHmmss)<input v-model.trim="pp.posDateTimeStr" type="text" /></label>
        <label>商品名稱<input v-model.trim="pp.productName" type="text" /></label>
        <label>金額<input v-model.number="pp.amount" type="number" /></label>
        <label>Hex 付款碼<input v-model.trim="pp.oneTimeKey" type="text" /></label>
        <label>訂單編號<input v-model.trim="pp.orderId" type="text" /></label>
        <label>發票號碼（退款用）<input v-model.trim="pp.invoiceNo" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runPpPurchase">
          PacePay 購買
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPpQuery">
          PacePay 查詢
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runPpRefund">
          PacePay 退款
        </button>
      </div>
    </section>

    <!-- PXPay -->
    <section v-if="activeTab === 'PXPay'" class="panel">
      <h2>PXPay（purchase / refund）</h2>
      <div class="form-grid">
        <label>館別<input v-model.trim="px.center" type="text" /></label>
        <label>專櫃<input v-model.trim="px.counterID" type="text" /></label>
        <label>機台<input v-model.trim="px.posID" type="text" /></label>
        <label>交易時間 (yyyyMMddHHmmss)<input v-model.trim="px.posDateTime" type="text" /></label>
        <label>商品名稱<input v-model.trim="px.productName" type="text" /></label>
        <label>金額<input v-model.number="px.amt" type="number" /></label>
        <label>Hex 付款碼<input v-model.trim="px.oneTimeKey" type="text" /></label>
        <label>訂單編號<input v-model.trim="px.orderID" type="text" /></label>
        <label>新訂單編號（退款用）<input v-model.trim="px.newOrderId" type="text" /></label>
        <label>發票號碼（退款用）<input v-model.trim="px.invoiceNo" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runPxPurchase">
          PXPay 購買
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runPxRefund">
          PXPay 退款
        </button>
      </div>
    </section>

    <!-- TaiwanPay -->
    <section v-if="activeTab === 'TaiwanPay'" class="panel">
      <h2>TaiwanPay（purchase / query / refund）</h2>
      <div class="form-grid">
        <label>館別<input v-model.trim="tw.center" type="text" /></label>
        <label>專櫃<input v-model.trim="tw.counterID" type="text" /></label>
        <label>機台<input v-model.trim="tw.posID" type="text" /></label>
        <label>交易時間 (yyyyMMddHHmmss)<input v-model.trim="tw.posDateTime" type="text" /></label>
        <label>商品名稱<input v-model.trim="tw.productName" type="text" /></label>
        <label>金額<input v-model.number="tw.amt" type="number" /></label>
        <label>Hex 付款碼<input v-model.trim="tw.oneTimeKey" type="text" /></label>
        <label>訂單編號<input v-model.trim="tw.orderID" type="text" /></label>
        <label>發票號碼（退款用）<input v-model.trim="tw.invoiceNO" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runTwPurchase">
          TaiwanPay 購買
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runTwQuery">
          TaiwanPay 查詢
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runTwRefund">
          TaiwanPay 退款
        </button>
      </div>
    </section>

    <!-- Mock 快照 -->
    <section class="panel" v-if="useMock">
      <div class="panel-header">
        <h2>Mock 訂單狀態快照</h2>
        <button type="button" class="btn" @click="refreshSnapshot">重新整理</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>通道</th>
              <th>訂單編號</th>
              <th>館別</th>
              <th>金額</th>
              <th>狀態</th>
              <th>退款單號</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in mockOrders" :key="o.orderId">
              <td>{{ o.channel }}</td>
              <td>{{ o.orderId }}</td>
              <td>{{ o.center }}</td>
              <td>{{ o.amount }}</td>
              <td>{{ o.status }}</td>
              <td>{{ o.refundId || '-' }}</td>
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
  getMockOrderSnapshot,
  getUseMock,
  linePayPurchase,
  linePayRefund,
  onePayPurchase,
  onePayQuery,
  onePayRefund,
  pacePayPurchase,
  pacePayQuery,
  pacePayRefund,
  pxPayPurchase,
  pxPayRefund,
  setUseMock,
  taiwanPayPurchase,
  taiwanPayQuery,
  taiwanPayRefund
} from '../api/mobilePayApi.js';

const tabs = ['LinePay', 'OnePay', 'PacePay', 'PXPay', 'TaiwanPay'];
const activeTab = ref('LinePay');
const useMock = ref(getUseMock());
const busy = ref(false);
const mockOrders = ref([]);
const logs = ref([]);

const lp = reactive({
  center: 'BY001',
  counterID: 'C001',
  productName: '比漾商品',
  amt: 580,
  oneTimeKey: '28100000123456',
  orderID: 'LP20261225001',
  invoiceNO: 'AB12345678'
});

const op = reactive({
  center: 'BY001',
  counterID: 'C002',
  posID: 'POS02',
  posDateTime: '20261225140000',
  productName: '比漾商品',
  amt: 920,
  oneTimeKey: 'OPKEY001',
  orderID: 'OP20261225001',
  newOrderId: 'OP_RF_001',
  invoiceNo: 'AB12345679',
  moPayType: 'LinePay',
  tradeType: 'SALE'
});

const pp = reactive({
  center: 'BY001',
  counterId: 'C003',
  posId: 'POS03',
  posDateTimeStr: '20261225140000',
  productName: '比漾商品',
  amount: 1250,
  oneTimeKey: '313233343536',
  orderId: 'PP20261225001',
  invoiceNo: 'AB12345680'
});

const px = reactive({
  center: 'BY001',
  counterID: 'C004',
  posID: 'POS04',
  posDateTime: '20261225140000',
  productName: '比漾商品',
  amt: 460,
  oneTimeKey: '313233343536',
  orderID: 'PX20261225001',
  newOrderId: 'PX_RF_001',
  invoiceNo: 'AB12345681'
});

const tw = reactive({
  center: 'BY001',
  counterID: 'C005',
  posID: 'POS05',
  posDateTime: '20261225140000',
  productName: '比漾商品',
  amt: 780,
  oneTimeKey: '313233343536',
  orderID: 'TW20261225001',
  invoiceNO: 'AB12345682'
});

const runTwPurchase = () => execApi('TaiwanPay/purchase', () => taiwanPayPurchase(tw));
const runTwQuery = () => execApi('TaiwanPay/query', () => taiwanPayQuery(tw.orderID, tw.posID));
const runTwRefund = () =>
  execApi('TaiwanPay/refund', () =>
    taiwanPayRefund(tw.center, tw.invoiceNO, tw.orderID, tw.posID, tw.posDateTime)
  );

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  mockOrders.value = getMockOrderSnapshot();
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
    logs.value.unshift({
      time: nowTime(),
      api: apiName,
      code: payload.code ?? res.code ?? '-',
      message: payload.message ?? res.message ?? '-',
      raw: JSON.stringify(payload)
    });
    if (res.ok) {
      showBanner('success', `${apiName}：${payload.message || '完成'}`);
    } else {
      showBanner('error', `${apiName}：${res.message || '失敗'}`);
    }
    if (useMock.value) refreshSnapshot();
  } catch (err) {
    showBanner('error', `${apiName} 例外：${err.message}`);
  } finally {
    busy.value = false;
  }
}

const runLpPurchase = () => execApi('LinePay/purchase', () => linePayPurchase(lp));
const runLpRefund = () =>
  execApi('LinePay/refund', () => linePayRefund(lp.center, lp.invoiceNO, lp.orderID));

const runOpPurchase = () => execApi('OnePay/purchase', () => onePayPurchase(op));
const runOpQuery = () => execApi('OnePay/query', () => onePayQuery(op));
const runOpRefund = () =>
  execApi('OnePay/refund', () =>
    onePayRefund(op.center, op.invoiceNo, op.orderID, op.newOrderId, op.posID, op.posDateTime)
  );

const runPpPurchase = () => execApi('PacePay/purchase', () => pacePayPurchase(pp));
const runPpQuery = () => execApi('PacePay/query', () => pacePayQuery(pp.center, pp.orderId));
const runPpRefund = () =>
  execApi('PacePay/refund', () =>
    pacePayRefund(pp.center, pp.invoiceNo, pp.orderId, pp.posId, pp.posDateTimeStr)
  );

const runPxPurchase = () => execApi('PXPay/purchase', () => pxPayPurchase(px));
const runPxRefund = () =>
  execApi('PXPay/refund', () =>
    pxPayRefund(px.center, px.invoiceNo, px.orderID, px.newOrderId, px.posDateTime)
  );

onMounted(() => {
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.pay-dashboard {
  max-width: 1200px;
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
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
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