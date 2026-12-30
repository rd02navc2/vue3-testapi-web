<!-- src/views/ErpDashboard.vue -->
<template>
  <div class="erp-dashboard">
    <header class="topbar">
      <div>
        <h1>ERP 整合測試 Dashboard (Invoice / Coupon / Bonus)</h1>
        <p class="subtitle">
          Invoice (1) + Coupon (5) + Bonus (3) 共 9 支 API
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

    <!-- Tab 1: Invoice (1 支) -->
    <section v-if="activeTab === '發票管理'" class="panel">
      <h2>發票管理（1 支 API）</h2>
      <div class="form-grid">
        <label>商場代碼 (sCenter)<input v-model.trim="invoice.sCenter" type="text" /></label>
        <label>POS 代號 (sPOSID)<input v-model.trim="invoice.sPOSID" type="text" /></label>
        <label>期別月份 (sMonth)<input v-model.trim="invoice.sMonth" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetInvoiceNO">
          getInvoiceNO
        </button>
      </div>
    </section>

    <!-- Tab 2: Coupon (5 支) -->
    <section v-if="activeTab === '贈品券管理'" class="panel">
      <h2>贈品券核銷、使用、變更、發行與連線測試（5 支 API）</h2>
      <div class="form-grid">
        <label>連線測試券號 (couponNO)<input v-model.trim="coupon.connectCouponNO" type="text" /></label>
        <label>日期 (sDate)<input v-model.trim="coupon.sDate" type="text" /></label>
        <label>商場代碼 (sCenter)<input v-model.trim="coupon.sCenter" type="text" /></label>
        <label>券號 (lCouponNO)<input v-model.trim="coupon.lCouponNO" type="text" /></label>
        <label>變更原券號 (sCouponNO)<input v-model.trim="coupon.sCouponNO" type="text" /></label>
        <label>變更類型 (sType)<input v-model.trim="coupon.sType" type="text" /></label>
        <label>銷售單號 (sSaleNO)<input v-model.trim="coupon.sSaleNO" type="text" /></label>
        <label>POS 代號 (sPOSID)<input v-model.trim="coupon.sPOSID" type="text" /></label>
        <label>櫃位代號 (sCounterID)<input v-model.trim="coupon.sCounterID" type="text" /></label>
        <label>金額 (iAmt)<input v-model.number="coupon.iAmt" type="number" /></label>
        <label>交易類別 (sTradeType)<input v-model.trim="coupon.sTradeType" type="text" /></label>
        <label>前置系統 (sClientSystem)<input v-model.trim="coupon.sClientSystem" type="text" /></label>
        <label>會員卡號 (sCardNO)<input v-model.trim="coupon.sCardNO" type="text" /></label>
        <label>券頭碼 (sHeadCode)<input v-model.trim="coupon.sHeadCode" type="text" /></label>
        <label>張數 (iPieces)<input v-model.number="coupon.iPieces" type="number" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn" :disabled="busy" @click="runConnectTest">connectTest</button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runCheckCoupon">
          checkCoupon
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runUseCoupon">
          useCoupon
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetChangeCoupon">
          getChangeCoupon
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetSaleCoupon">
          getSaleCoupon
        </button>
      </div>
    </section>

    <!-- Tab 3: Bonus (3 支) -->
    <section v-if="activeTab === '紅利點數'" class="panel">
      <h2>紅利點數扣抵、結帳與兌換贈品（3 支 API）</h2>
      <div class="form-grid">
        <label>日期 (sDate)<input v-model.trim="bonus.sDate" type="text" /></label>
        <label>商場代碼 (sCenter)<input v-model.trim="bonus.sCenter" type="text" /></label>
        <label>櫃位代號 (sCounterID)<input v-model.trim="bonus.sCounterID" type="text" /></label>
        <label>會員卡號 (sCardNO)<input v-model.trim="bonus.sCardNO" type="text" /></label>
        <label>卡別 (sCardType)<input v-model.trim="bonus.sCardType" type="text" /></label>
        <label>金額 (iAmt)<input v-model.number="bonus.iAmt" type="number" /></label>
        <label>點數 (iPoint)<input v-model.number="bonus.iPoint" type="number" /></label>
        <label>發票起號 (sInvoiceB)<input v-model.trim="bonus.sInvoiceB" type="text" /></label>
        <label>發票迄號 (sInvoiceE)<input v-model.trim="bonus.sInvoiceE" type="text" /></label>
        <label>POS 代號 (sPosID)<input v-model.trim="bonus.sPosID" type="text" /></label>
        <label>序號 (sSerialNO)<input v-model.trim="bonus.sSerialNO" type="text" /></label>
        <label>員編 (sUserID)<input v-model.trim="bonus.sUserID" type="text" /></label>
        <label>員名 (sUserName)<input v-model.trim="bonus.sUserName" type="text" /></label>
        <label>登入帳號 (sLoginID)<input v-model.trim="bonus.sLoginID" type="text" /></label>
        <label>活動單號 (sCaseNO)<input v-model.trim="bonus.sCaseNO" type="text" /></label>
        <label>兌換券號 (sCouponNO)<input v-model.trim="bonus.sCouponNO" type="text" /></label>
        <label>兌換品項 (sCaseItem)<input v-model.trim="bonus.sCaseItem" type="text" /></label>
        <label>數量 (iQty)<input v-model.number="bonus.iQty" type="number" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runUsePoint">
          usePoint
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runProcessPoint">
          processPoint
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runExchangeCoupon">
          exchangeCoupon
        </button>
      </div>
    </section>

    <!-- Mock 狀態快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 發票、贈品券與紅利快照</h2>
      <p class="mono">
        發票期別：{{ snapshot.invoice.oom02 }} ｜ {{ snapshot.invoice.oom07a }}-{{
          snapshot.invoice.oom071a
        }}~{{ snapshot.invoice.oom081a }}
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>類別</th>
              <th>編號 / 卡號</th>
              <th>狀態 / 名稱</th>
              <th>餘額 / 範圍</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in snapshot.coupons" :key="`cpn-${c.couponNO}`">
              <td>Coupon</td>
              <td>{{ c.couponNO }}</td>
              <td>{{ c.used ? 'USED' : c.status }} / {{ c.coupon }}</td>
              <td>{{ c.lqe01_b }} ~ {{ c.lqe01_e }}</td>
            </tr>
            <tr v-for="b in snapshot.bonusAccounts" :key="`bon-${b.cardNO}`">
              <td>Bonus</td>
              <td>{{ b.cardNO }} ({{ b.center }})</td>
              <td>LPJ03: {{ b.lpj03 }}</td>
              <td>{{ b.points }} 點</td>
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
  erpCheckCoupon,
  erpConnectTest,
  erpExchangeCoupon,
  erpGetChangeCoupon,
  erpGetInvoiceNO,
  erpGetSaleCoupon,
  erpProcessPoint,
  erpUseCoupon,
  erpUsePoint,
  getMockErpSnapshot,
  getUseMock,
  setUseMock
} from '../api/erpApi.js';

const tabs = ['發票管理', '贈品券管理', '紅利點數'];
const activeTab = ref('發票管理');
const useMock = ref(getUseMock());
const busy = ref(false);
const logs = ref([]);
const snapshot = ref({
  invoice: {},
  coupons: [],
  bonusAccounts: [],
  couponLogs: []
});

const invoice = reactive({
  sCenter: 'BY001',
  sPOSID: 'POS01',
  sMonth: '202612'
});

const coupon = reactive({
  connectCouponNO: 'CPN20261229001',
  sDate: '2026/12/29',
  sCenter: 'BY001',
  lCouponNO: 'CPN20261229001',
  sCouponNO: 'CPN20261229001',
  sType: '1',
  sSaleNO: 'SALE20261229001',
  sPOSID: 'POS01',
  sCounterID: 'C001',
  iAmt: 1000,
  sTradeType: 'SALE',
  sClientSystem: 'POS',
  sCardNO: 'CARD20261229001',
  sHeadCode: 'CPN',
  iPieces: 5
});

const bonus = reactive({
  sDate: '2026/12/29',
  sCenter: 'BY001',
  sCounterID: 'GIFTCENTER',
  sCardNO: 'CARD20261229001',
  sCardType: 'VIP',
  iAmt: 1500,
  iPoint: 100,
  sInvoiceB: 'AB10000001',
  sInvoiceE: 'AB10000005',
  sPosID: 'POS01',
  sSerialNO: 'SN001',
  sUserID: 'davidchung',
  sUserName: 'David Chung',
  sLoginID: 'davidchung',
  sCaseNO: 'CASE20261229',
  sCouponNO: 'EXG20261229001',
  sCaseItem: 'ITEM01',
  iQty: 1
});

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  snapshot.value = getMockErpSnapshot();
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

// Invoice (1)
const runGetInvoiceNO = () =>
  execApi('Invoice/getInvoiceNO', () =>
    erpGetInvoiceNO({
      sCenter: invoice.sCenter,
      sPOSID: invoice.sPOSID,
      sMonth: invoice.sMonth
    })
  );

// Coupon (5)
const runConnectTest = () =>
  execApi('Coupon/connectTest', () => erpConnectTest(coupon.connectCouponNO));

const runCheckCoupon = () =>
  execApi('Coupon/checkCoupon', () =>
    erpCheckCoupon({
      sDate: coupon.sDate,
      sCenter: coupon.sCenter,
      lCouponNO: coupon.lCouponNO
    })
  );

const runUseCoupon = () =>
  execApi('Coupon/useCoupon', () =>
    erpUseCoupon({
      sDate: coupon.sDate,
      sCenter: coupon.sCenter,
      sSaleNO: coupon.sSaleNO,
      sCounterID: coupon.sCounterID,
      sPOSID: coupon.sPOSID,
      lCouponNO: coupon.lCouponNO
    })
  );

const runGetChangeCoupon = () =>
  execApi('Coupon/getChangeCoupon', () =>
    erpGetChangeCoupon({
      sDate: coupon.sDate,
      sCenter: coupon.sCenter,
      sType: coupon.sType,
      sSaleNO: coupon.sSaleNO,
      sCouponNO: coupon.sCouponNO,
      sCounterID: coupon.sCounterID,
      sPOSID: coupon.sPOSID,
      iAmt: coupon.iAmt
    })
  );

const runGetSaleCoupon = () =>
  execApi('Coupon/getSaleCoupon', () =>
    erpGetSaleCoupon({
      sDate: coupon.sDate,
      sCenter: coupon.sCenter,
      sTradeType: coupon.sTradeType,
      sClientSystem: coupon.sClientSystem,
      sCardNO: coupon.sCardNO,
      sSaleNO: coupon.sSaleNO,
      sHeadCode: coupon.sHeadCode,
      iPieces: coupon.iPieces
    })
  );

// Bonus (3)
const runUsePoint = () =>
  execApi('Bonus/usePoint', () =>
    erpUsePoint({
      sCenter: bonus.sCenter,
      sCounterID: bonus.sCounterID,
      sUserID: bonus.sUserID,
      sUserName: bonus.sUserName,
      sCardNO: bonus.sCardNO,
      iPoint: bonus.iPoint,
      sLoginID: bonus.sLoginID,
      sInvoiceB: bonus.sInvoiceB,
      sInvoiceE: bonus.sInvoiceE,
      sPosID: bonus.sPosID,
      sSerialNO: bonus.sSerialNO
    })
  );

const runProcessPoint = () =>
  execApi('Bonus/processPoint', () =>
    erpProcessPoint({
      sCenter: bonus.sCenter,
      sCounterID: bonus.sCounterID,
      sUserID: bonus.sUserID,
      sUserName: bonus.sUserName,
      sCardNO: bonus.sCardNO,
      sCardType: bonus.sCardType,
      iAmt: bonus.iAmt,
      iPoint: bonus.iPoint,
      sLoginID: bonus.sLoginID,
      sInvoiceB: bonus.sInvoiceB,
      sInvoiceE: bonus.sInvoiceE,
      sPosID: bonus.sPosID,
      sSerialNO: bonus.sSerialNO
    })
  );

const runExchangeCoupon = () =>
  execApi('Bonus/exchangeCoupon', () =>
    erpExchangeCoupon({
      sDate: bonus.sDate,
      sCenter: bonus.sCenter,
      sUserID: bonus.sUserID,
      sCaseNO: bonus.sCaseNO,
      sCouponNO: bonus.sCouponNO,
      sCaseItem: bonus.sCaseItem,
      iQty: bonus.iQty,
      iPoint: bonus.iPoint,
      sCardNO: bonus.sCardNO,
      sLoginID: bonus.sLoginID
    })
  );

onMounted(() => {
  useMock.value = getUseMock();
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.erp-dashboard {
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