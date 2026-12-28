<!-- src/views/AppMasterDashboard.vue -->
<template>
  <div class="app-master-dashboard">
    <header class="topbar">
      <div>
        <h1>Surrounding APP 整合測試 Dashboard</h1>
        <p class="subtitle">
          完整覆蓋 Card (1) / Counter (8) / Coupon (4) / Exchange (1) / Invoice (6) 共 20 支 API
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

    <!-- Card -->
    <section v-if="activeTab === 'Card'" class="panel">
      <h2>Card（getCardType）</h2>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetCardType">
          卡片類型查詢 (getCardType)
        </button>
      </div>
    </section>

    <!-- Counter -->
    <section v-if="activeTab === 'Counter'" class="panel">
      <h2>Counter（查詢與排除專櫃管理）</h2>
      <div class="form-grid">
        <label>專櫃 ID (逗號分隔)<input v-model.trim="counter.counterId" type="text" /></label>
        <label>排除專櫃名稱<input v-model.trim="counter.counterName" type="text" /></label>
        <label>建立人員 (createUserId)<input v-model.trim="counter.createUserId" type="text" /></label>
        <label>發票號碼 (invoiceNo)<input v-model.trim="counter.invoiceNo" type="text" /></label>
        <label>隨機碼 (randomNo)<input v-model.trim="counter.randomNo" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetAllCounter">
          門市列表 (getAllCounter)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetDeptList">
          部門列表 (getDeptList)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetCounterList">
          櫃位列表 (getCounterList)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetCounterByInvoice">
          發票查櫃位 (getCounterByInvoice)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetCounterByID">
          櫃位ID查詢 (getCounterByID)
        </button>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetExcludeList">
          排除清單 (excludeCounter/list)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runAddExclude">
          新增排除 (excludeCounter/add)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runRemoveExclude">
          移除排除 (excludeCounter/remove)
        </button>
      </div>
    </section>

    <!-- Coupon -->
    <section v-if="activeTab === 'Coupon'" class="panel">
      <h2>Coupon（getCouponStatus / getCouponStatus2 / getCouponHistByMemberID / getCouponType）</h2>
      <div class="form-grid">
        <label>券號 (couponID，逗號分隔)<input v-model.trim="coupon.couponID" type="text" /></label>
        <label>會員ID (memberID)<input v-model.trim="coupon.memberID" type="text" /></label>
        <label>起日 (startDate)<input v-model.trim="coupon.startDate" type="text" /></label>
        <label>迄日 (endDate)<input v-model.trim="coupon.endDate" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetCouponStatus">
          贈品券狀態 GET (getCouponStatus)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetCouponStatus2">
          贈品券狀態 POST (getCouponStatus2)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetCouponHist">
          會員贈品券歷史 (getCouponHistByMemberID)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetCouponType">
          贈品券類型 (getCouponType)
        </button>
      </div>
    </section>

    <!-- Exchange -->
    <section v-if="activeTab === 'Exchange'" class="panel">
      <h2>Exchange（getExchangeSetting）</h2>
      <div class="form-grid">
        <label>卡別 (cardType)<input v-model.trim="exchange.cardType" type="text" /></label>
        <label>館別 (plant)<input v-model.trim="exchange.plant" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetExchangeSetting">
          兌換設定查詢 (getExchangeSetting)
        </button>
      </div>
    </section>

    <!-- Invoice -->
    <section v-if="activeTab === 'Invoice'" class="panel">
      <h2>Invoice（查詢 / 驗證 / 補登 / 影城補登 / 已核銷 / 退貨扣點）</h2>
      <div class="form-grid">
        <label>會員ID (memberID)<input v-model.trim="inv.memberID" type="text" /></label>
        <label>會員卡號 (cardID)<input v-model.trim="inv.cardID" type="text" /></label>
        <label>日期 (date / invoiceDate)<input v-model.trim="inv.date" type="text" /></label>
        <label>發票號碼 (invoiceNo)<input v-model.trim="inv.invoiceNo" type="text" /></label>
        <label>隨機碼 (randomNo)<input v-model.trim="inv.randomNo" type="text" /></label>
        <label>金額 (totalPrice)<input v-model.trim="inv.totalPrice" type="text" /></label>
        <label>點數類型 (pointType)<input v-model.trim="inv.pointType" type="text" /></label>
        <label>扣回點數 (point)<input v-model.number="inv.point" type="number" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetUserInvoice">
          會員發票紀錄 (getUserInvoice)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runValidateInvoice">
          驗證發票 (validate)
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runAppendInvoice">
          補登發票 (appendInvoice)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runTheaterAppend">
          影城補登 (TheaterAppend)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetInvoiceUsed">
          已核銷明細 (getInvoiceUsed)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runAppendReturn">
          退貨扣點 (AppendReturn)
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
  appAddExcludeCounter,
  appAppendInvoice,
  appAppendReturn,
  appGetAllCounter,
  appGetCardType,
  appGetCounterByID,
  appGetCounterByInvoice,
  appGetCounterList,
  appGetCouponHistByMemberID,
  appGetCouponStatus,
  appGetCouponStatus2,
  appGetCouponType,
  appGetDeptList,
  appGetExchangeSetting,
  appGetExcludeCounterList,
  appGetInvoiceUsed,
  appGetUserInvoice,
  appRemoveExcludeCounter,
  appTheaterAppend,
  appValidateInvoice,
  getUseMock,
  setUseMock
} from '../api/appMasterApi.js';

const tabs = ['Card', 'Counter', 'Coupon', 'Exchange', 'Invoice'];
const activeTab = ref('Card');
const useMock = ref(getUseMock());
const busy = ref(false);
const logs = ref([]);

const counter = reactive({
  counterId: 'C001',
  counterName: '排除測試專櫃',
  createUserId: 'davidchung',
  invoiceNo: 'AB12345678',
  randomNo: '8888'
});

const coupon = reactive({
  couponID: 'CPN2026001',
  memberID: 'M001',
  startDate: '20261201',
  endDate: '20261231'
});

const exchange = reactive({
  cardType: 'A001',
  plant: 'BY001'
});

const inv = reactive({
  memberID: 'M001',
  cardID: '77081234561',
  date: '2026-12-25',
  invoiceNo: 'AB12345678',
  randomNo: '8888',
  totalPrice: '1280',
  pointType: '1',
  point: 12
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

// Card
const runGetCardType = () => execApi('Card/getCardType', () => appGetCardType());

// Counter
const runGetAllCounter = () => execApi('Counter/getAllCounter', () => appGetAllCounter());
const runGetDeptList = () => execApi('Counter/getDeptList', () => appGetDeptList());
const runGetCounterList = () => execApi('Counter/getCounterList', () => appGetCounterList());
const runGetCounterByInvoice = () =>
  execApi('Counter/getCounterByInvoice', () =>
    appGetCounterByInvoice(counter.invoiceNo, counter.randomNo)
  );
const runGetCounterByID = () =>
  execApi('Counter/getCounterByID', () => appGetCounterByID(counter.counterId));
const runGetExcludeList = () =>
  execApi('Counter/excludeCounter/list', () => appGetExcludeCounterList());
const runAddExclude = () =>
  execApi('Counter/excludeCounter/add', () => appAddExcludeCounter(counter));
const runRemoveExclude = () =>
  execApi('Counter/excludeCounter/remove', () => appRemoveExcludeCounter(counter.counterId));

// Coupon
const runGetCouponStatus = () =>
  execApi('Coupon/getCouponStatus', () => appGetCouponStatus(coupon.couponID));
const runGetCouponStatus2 = () =>
  execApi('Coupon/getCouponStatus2', () => appGetCouponStatus2(coupon.couponID));
const runGetCouponHist = () =>
  execApi('Coupon/getCouponHistByMemberID', () =>
    appGetCouponHistByMemberID(coupon.memberID, coupon.startDate, coupon.endDate)
  );
const runGetCouponType = () => execApi('Coupon/getCouponType', () => appGetCouponType());

// Exchange
const runGetExchangeSetting = () =>
  execApi('Exchange/getExchangeSetting', () =>
    appGetExchangeSetting(exchange.cardType, exchange.plant)
  );

// Invoice
const runGetUserInvoice = () =>
  execApi('Invoice/getUserInvoice', () => appGetUserInvoice(inv.memberID, inv.date));
const runValidateInvoice = () =>
  execApi('Invoice/validate', () => appValidateInvoice(inv.invoiceNo, inv.randomNo));
const runAppendInvoice = () =>
  execApi('Invoice/appendInvoice', () => appAppendInvoice(inv.memberID, inv));
const runTheaterAppend = () =>
  execApi('Invoice/TheaterAppend', () =>
    appTheaterAppend(inv.memberID, {
      cardID: inv.cardID,
      invoiceNo: inv.invoiceNo,
      totalPrice: inv.totalPrice,
      invoiceDate: inv.date,
      pointType: inv.pointType
    })
  );
const runGetInvoiceUsed = () =>
  execApi('Invoice/getInvoiceUsed', () => appGetInvoiceUsed(inv.invoiceNo));
const runAppendReturn = () =>
  execApi('Invoice/AppendReturn', () =>
    appAppendReturn(inv.memberID, {
      invoiceNo: inv.invoiceNo,
      totalPrice: inv.totalPrice,
      invoiceDate: inv.date,
      point: inv.point
    })
  );

onMounted(() => {
  useMock.value = getUseMock();
});
</script>

<style scoped>
.app-master-dashboard {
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