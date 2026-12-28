<!-- src/views/Pos2MasterDashboard.vue -->
<template>
  <div class="pos2-master-dashboard">
    <header class="topbar">
      <div>
        <h1>POS2 &amp; SPOS 整合測試 Dashboard</h1>
        <p class="subtitle">
          POS2 (13 支，含 Redeem/getRule) + SPOS (4 支) 共 17 支 API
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

    <!-- Product (POS2) -->
    <section v-if="activeTab === 'Product'" class="panel">
      <h2>POS2 Product（getProductByPNO / getProductByDate）</h2>
      <div class="form-grid">
        <label>商品代碼 (pNO)<input v-model.trim="prod.pNO" type="text" /></label>
        <label>起始日期 (fromDate)<input v-model.trim="prod.fromDate" type="text" /></label>
        <label>結束日期 (toDate)<input v-model.trim="prod.toDate" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetProductByPNO">
          商品查詢
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetProductByDate">
          商品異動查詢
        </button>
      </div>
    </section>

    <!-- Action (POS2) -->
    <section v-if="activeTab === 'Action'" class="panel">
      <h2>POS2 Action（checkBarcode / loginAD）</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="act.center" type="text" /></label>
        <label>專櫃 (counterId)<input v-model.trim="act.counterId" type="text" /></label>
        <label>機台 (posId)<input v-model.trim="act.posId" type="text" /></label>
        <label>Hex 條碼 (barcode)<input v-model.trim="act.barcode" type="text" /></label>
        <label>帳號 (userId)<input v-model.trim="act.userId" type="text" /></label>
        <label>Hex 密碼 (password)<input v-model.trim="act.password" type="password" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runCheckBarcode">
          條碼檢測
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runLoginAD">
          AD 登入驗證
        </button>
      </div>
    </section>

    <!-- Counter (POS2) -->
    <section v-if="activeTab === 'Counter'" class="panel">
      <h2>POS2 Counter（getAllCounter / getPOSData）</h2>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetAllCounter">
          櫃檯列表查詢
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetPOSData">
          POS 機資料查詢
        </button>
      </div>
    </section>

    <!-- Coupon (POS2) -->
    <section v-if="activeTab === 'Coupon'" class="panel">
      <h2>POS2 Coupon（getCouponStatus2 / doCouponInvalid2 / getCouponByInvoiceNO / getCouponType）</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="cpn.center" type="text" /></label>
        <label>券號 (couponId)<input v-model.trim="cpn.couponId" type="text" /></label>
        <label>發票號碼 (invoiceNo)<input v-model.trim="cpn.invoiceNo" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runCouponStatus2">
          優惠券狀態查詢
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runCouponInvalid2">
          贈品券失效作業
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runCouponByInvoice">
          依發票查券
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runCouponType">
          贈品券類型查詢
        </button>
      </div>
    </section>

    <!-- Invoice (POS2) -->
    <section v-if="activeTab === 'Invoice'" class="panel">
      <h2>POS2 Invoice（doRecoveryInvoice）</h2>
      <div class="form-grid">
        <label>發票號碼 (invoiceNO)<input v-model.trim="inv.invoiceNO" type="text" /></label>
        <label>收銀員 (cashierID)<input v-model.trim="inv.cashierID" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runRecoveryInvoice">
          發票復原作業
        </button>
      </div>
    </section>

    <!-- Member (POS2) -->
    <section v-if="activeTab === 'Member'" class="panel">
      <h2>POS2 Member（getMemberByCardID）</h2>
      <div class="form-grid">
        <label>會員卡號 (cardID)<input v-model.trim="mem.cardID" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetMember">
          會員卡查詢
        </button>
      </div>
    </section>

    <!-- Redeem (POS2) -->
    <section v-if="activeTab === 'Redeem'" class="panel">
      <h2>POS2 Redeem（getRule）</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="redeem.center" type="text" /></label>
        <label>卡別 (cardType)<input v-model.trim="redeem.cardType" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetRedeemRule">
          兌換規則查詢 (getRule)
        </button>
      </div>
    </section>

    <!-- SPOS -->
    <section v-if="activeTab === 'SPOS'" class="panel">
      <h2>
        特殊 POS（Member/getMemberByCardID / Transaction/upload / Payment/getPaymentType /
        Product/getProductByPNO）
      </h2>
      <div class="form-grid">
        <label>會員卡號/手機 (sCardID)<input v-model.trim="spos.sCardID" type="text" /></label>
        <label>Authorization Header
          <input v-model.trim="spos.authorization" type="text" placeholder="Bearer ..." />
        </label>
        <label>商品代碼 (pNO)<input v-model.trim="spos.pNO" type="text" /></label>
      </div>
      <label class="json-field">
        交易明細 JSON 陣列 (List&lt;SPOSBean&gt;)
        <textarea v-model="spos.payloadJson" rows="5"></textarea>
      </label>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runSposGetMember">
          會員卡查詢 (getMemberByCardID)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runSposUpload">
          交易上傳 (upload)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runSposPaymentType">
          支付方式查詢 (getPaymentType)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runSposProductByPNO">
          商品查詢 (getProductByPNO)
        </button>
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
  getUseMock,
  pos2CheckBarcode,
  pos2DoCouponInvalid2,
  pos2DoRecoveryInvoice,
  pos2GetAllCounter,
  pos2GetCouponByInvoiceNO,
  pos2GetCouponStatus2,
  pos2GetCouponType,
  pos2GetMemberByCardID,
  pos2GetPOSData,
  pos2GetProductByDate,
  pos2GetProductByPNO,
  pos2GetRedeemRule,
  pos2LoginAD,
  setUseMock,
  sposGetMemberByCardID,
  sposGetPaymentType,
  sposGetProductByPNO,
  sposUploadTransaction
} from '../api/pos2MasterApi.js';

const tabs = ['Product', 'Action', 'Counter', 'Coupon', 'Invoice', 'Member', 'Redeem', 'SPOS'];
const activeTab = ref('Product');
const useMock = ref(getUseMock());
const busy = ref(false);
const logs = ref([]);

const prod = reactive({
  pNO: 'P001',
  fromDate: '20261201',
  toDate: '20261225'
});

const act = reactive({
  center: 'BY001',
  counterId: 'C001',
  posId: 'POS01',
  barcode: '313233343536',
  userId: 'davidchung',
  password: '616263'
});

const cpn = reactive({
  center: 'BY001',
  couponId: 'CPN2026001',
  invoiceNo: 'AB12345678'
});

const inv = reactive({
  invoiceNO: 'AB12345678',
  cashierID: 'CASH01'
});

const mem = reactive({
  cardID: '77081234561'
});

const redeem = reactive({
  center: 'BY001',
  cardType: 'A001'
});

const spos = reactive({
  sCardID: '77081234561',
  authorization: 'Bearer 7372ea89fbaf48ea6937a5b4b08b7066',
  pNO: 'SP001',
  payloadJson: JSON.stringify(
    [
      {
        orderId: 'SPOS_20261225001',
        center: 'BY001',
        counterId: 'C001',
        posId: 'POS01',
        productNo: 'SP001',
        amount: 1200
      }
    ],
    null,
    2
  )
});

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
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
    const payload = res.data;
    const summary = Array.isArray(payload)
      ? `筆數: ${payload.length}`
      : payload?.message || res.message || '完成';
    logs.value.unshift({
      time: nowTime(),
      api: apiName,
      code: Array.isArray(payload) ? '200' : (payload?.code ?? res.code ?? '-'),
      message: summary,
      raw: JSON.stringify(payload)
    });
    if (res.ok) {
      showBanner('success', `${apiName}：${summary}`);
    } else {
      showBanner('error', `${apiName}：${res.message || '失敗'}`);
    }
  } catch (err) {
    showBanner('error', `${apiName} 例外：${err.message}`);
  } finally {
    busy.value = false;
  }
}

const runGetProductByPNO = () =>
  execApi('Product/getProductByPNO', () => pos2GetProductByPNO(prod.pNO));
const runGetProductByDate = () =>
  execApi('Product/getProductByDate', () => pos2GetProductByDate(prod.fromDate, prod.toDate));

const runCheckBarcode = () =>
  execApi('Action/checkBarcode', () => pos2CheckBarcode(act));
const runLoginAD = () =>
  execApi('Action/loginAD', () => pos2LoginAD(act));

const runGetAllCounter = () =>
  execApi('Counter/getAllCounter', () => pos2GetAllCounter());
const runGetPOSData = () =>
  execApi('Counter/getPOSData', () => pos2GetPOSData());

const runCouponStatus2 = () =>
  execApi('Coupon/getCouponStatus2', () => pos2GetCouponStatus2(cpn.couponId));
const runCouponInvalid2 = () =>
  execApi('Coupon/doCouponInvalid2', () => pos2DoCouponInvalid2(cpn));
const runCouponByInvoice = () =>
  execApi('Coupon/getCouponByInvoiceNO', () =>
    pos2GetCouponByInvoiceNO(cpn.center, cpn.invoiceNo)
  );
const runCouponType = () =>
  execApi('Coupon/getCouponType', () => pos2GetCouponType());

const runRecoveryInvoice = () =>
  execApi('Invoice/doRecoveryInvoice', () =>
    pos2DoRecoveryInvoice(inv.invoiceNO, inv.cashierID)
  );

const runGetMember = () =>
  execApi('Member/getMemberByCardID', () => pos2GetMemberByCardID(mem.cardID));

const runGetRedeemRule = () =>
  execApi('Redeem/getRule', () => pos2GetRedeemRule(redeem));

const runSposGetMember = () =>
  execApi('SPOS/Member/getMemberByCardID', () => sposGetMemberByCardID(spos.sCardID));
const runSposUpload = () =>
  execApi('SPOS/Transaction/upload', () => {
    const parsed = JSON.parse(spos.payloadJson);
    if (!Array.isArray(parsed)) {
      throw new Error('交易明細必須為 JSON 陣列');
    }
    return sposUploadTransaction(parsed, spos.authorization);
  });
const runSposPaymentType = () =>
  execApi('SPOS/Payment/getPaymentType', () => sposGetPaymentType());
const runSposProductByPNO = () =>
  execApi('SPOS/Product/getProductByPNO', () => sposGetProductByPNO(spos.pNO));

onMounted(() => {
  useMock.value = getUseMock();
});
</script>

<style scoped>
.pos2-master-dashboard {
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