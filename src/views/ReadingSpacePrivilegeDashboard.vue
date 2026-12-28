<!-- src/views/ReadingSpacePrivilegeDashboard.vue -->
<template>
  <div class="rs-priv-dashboard">
    <header class="topbar">
      <div>
        <h1>ReadingSpace（POS / POS2）與 Privilege 整合測試 Dashboard</h1>
        <p class="subtitle">
          對應 ReadingSpace（5 支）、ReadingSpace POS2（5 支）與 Privilege（4 支）共 14 支 API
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

    <!-- ReadingSpace (POS) -->
    <section v-if="activeTab === 'ReadingSpace'" class="panel">
      <h2>ReadingSpace POS（/rest/pos/ReadingSpace）</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="rs.center" type="text" /></label>
        <label>專櫃 (counterID)<input v-model.trim="rs.counterID" type="text" /></label>
        <label>機台 (posID)<input v-model.trim="rs.posID" type="text" /></label>
        <label>會員卡號 (cardNO)<input v-model.trim="rs.cardNO" type="text" /></label>
        <label>金額 (price)<input v-model.number="rs.price" type="number" /></label>
        <label>發票號碼 (invoiceNO)<input v-model.trim="rs.invoiceNO" type="text" /></label>
        <label>原交易日期 (refundDate)<input v-model.trim="rs.refundDate" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runRsPurchase">
          購買 (purchase)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runRsEnter">
          進場 (enter)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runRsExit">
          離場 (exit)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runRsRefund">
          退費 (refund)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runRsConnectTest">
          連線測試 (connectTest)
        </button>
      </div>

      <div class="table-wrap mt-16" v-if="useMock">
        <table>
          <thead>
            <tr>
              <th>館別</th>
              <th>卡號</th>
              <th>姓名</th>
              <th>金額</th>
              <th>在室</th>
              <th>狀態</th>
              <th>發票</th>
              <th>退費時間</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rsSnapshot" :key="r.cardNO">
              <td>{{ r.center }}</td>
              <td>{{ r.cardNO }}</td>
              <td>{{ r.userName }}</td>
              <td>{{ r.price }}</td>
              <td>{{ r.inRoom || '-' }}</td>
              <td>{{ r.status }}</td>
              <td>{{ r.invoiceNO || '-' }}</td>
              <td>{{ r.refundDate || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- ReadingSpace (POS2) -->
    <section v-if="activeTab === 'ReadingSpace POS2'" class="panel">
      <h2>ReadingSpace POS2（/rest/pos2/ReadingSpace）</h2>
      <div class="form-grid">
        <label>館別 (center，refund 會過濾英文字)<input v-model.trim="rs2.center" type="text" /></label>
        <label>專櫃 (counterID)<input v-model.trim="rs2.counterID" type="text" /></label>
        <label>機台 (posID)<input v-model.trim="rs2.posID" type="text" /></label>
        <label>會員卡號 (cardNO)<input v-model.trim="rs2.cardNO" type="text" /></label>
        <label>金額 (price)<input v-model.number="rs2.price" type="number" /></label>
        <label>發票號碼 (invoiceNO)<input v-model.trim="rs2.invoiceNO" type="text" /></label>
        <label>原交易日期 (refundDate)<input v-model.trim="rs2.refundDate" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runRs2Purchase">
          購買 (purchase)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runRs2Enter">
          進場 (enter)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runRs2Exit">
          離場 (exit)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runRs2Refund">
          退費 (refund)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runRs2ConnectTest">
          連線測試 (connectTest)
        </button>
      </div>

      <div class="table-wrap mt-16" v-if="useMock">
        <table>
          <thead>
            <tr>
              <th>館別</th>
              <th>卡號</th>
              <th>姓名</th>
              <th>金額</th>
              <th>在室</th>
              <th>狀態</th>
              <th>發票</th>
              <th>退費時間</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rs2Snapshot" :key="r.cardNO">
              <td>{{ r.center }}</td>
              <td>{{ r.cardNO }}</td>
              <td>{{ r.userName }}</td>
              <td>{{ r.price }}</td>
              <td>{{ r.inRoom || '-' }}</td>
              <td>{{ r.status }}</td>
              <td>{{ r.invoiceNO || '-' }}</td>
              <td>{{ r.refundDate || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Privilege -->
    <section v-if="activeTab === 'Privilege'" class="panel">
      <h2>Privilege（/rest/pos/Privilege）</h2>
      <div class="form-grid">
        <label>品牌代碼 (brandCode)<input v-model.trim="priv.brandCode" type="text" /></label>
        <label>門市代碼 (storeCode)<input v-model.trim="priv.storeCode" type="text" /></label>
        <label>來源 UUID (sourceUuid)<input v-model.trim="priv.sourceUuid" type="text" /></label>
        <label>識別類型 (type)<input v-model.trim="priv.type" type="text" /></label>
        <label>會員識別碼 (identity)<input v-model.trim="priv.identity" type="text" /></label>
        <label>特權代碼 (privilegeCode)<input v-model.trim="priv.privilegeCode" type="text" /></label>
        <label>交易序號 (transactionId)<input v-model.trim="priv.transactionId" type="text" /></label>
        <label>交易類型 (transactionType)<input v-model.trim="priv.transactionType" type="text" /></label>
        <label>數量 (quantity)<input v-model.number="priv.quantity" type="number" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runPrivSearch">
          特權查詢 (search)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runPrivRedeem">
          特權扣除/取消 (redeem)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPrivTxCheck">
          交易狀態檢查 (transaction_check)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runPrivAvailableList">
          可用特權清單 (available_list)
        </button>
      </div>
    </section>

    <!-- Subscript (POS2) -->
    <section v-if="activeTab === 'Subscript'" class="panel">
      <h2>POS2 Subscript（search）</h2>
      <div class="form-grid">
        <label>專櫃代碼 (counterNo)<input v-model.trim="subscript.counterNo" type="text" /></label>
        <label>館別 (center)<input v-model.trim="subscript.center" type="text" /></label>
        <label>機台 (posId)<input v-model.trim="subscript.posId" type="text" /></label>
        <label>數量 (quantity)<input v-model.number="subscript.quantity" type="number" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runSubscriptSearch">
          庫存訂閱查詢 (search)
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
  getMockReadingSpacePos2Snapshot,
  getMockReadingSpaceSnapshot,
  getUseMock,
  privilegeAvailableList,
  privilegeRedeem,
  privilegeSearch,
  privilegeTransactionCheck,
  readingSpaceConnectTest,
  readingSpaceEnter,
  readingSpaceExit,
  readingSpacePos2ConnectTest,
  readingSpacePos2Enter,
  readingSpacePos2Exit,
  readingSpacePos2Purchase,
  readingSpacePos2Refund,
  readingSpacePurchase,
  readingSpaceRefund,
  setUseMock,
  pos2SubscriptSearch
} from '../api/readingSpacePrivilegeApi.js';

const tabs = ['ReadingSpace', 'ReadingSpace POS2', 'Privilege', 'Subscript'];
const activeTab = ref('ReadingSpace');
const useMock = ref(getUseMock());
const busy = ref(false);
const rsSnapshot = ref([]);
const rs2Snapshot = ref([]);
const logs = ref([]);

const rs = reactive({
  center: 'BY001',
  counterID: '70050',
  posID: 'POS01',
  cardNO: '77081234561',
  price: 150,
  invoiceNO: 'AB12345678',
  refundDate: '20261225'
});

const rs2 = reactive({
  center: 'C001',
  counterID: '70050',
  posID: 'POS01',
  cardNO: '77081234561',
  price: 150,
  invoiceNO: 'AB12345678',
  refundDate: '20261225'
});

const priv = reactive({
  brandCode: 'BY',
  storeCode: 'BY001',
  sourceUuid: 'POS_RS_01',
  type: 'cardno',
  identity: '77081234561',
  privilegeCode: 'PRIV_001',
  transactionId: 'TX_MOCK_001',
  transactionType: 'normal',
  quantity: 1
});

const subscript = reactive({
  counterNo: 'C001',
  center: 'BY001',
  posId: 'POS01',
  quantity: 2
})

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  rsSnapshot.value = getMockReadingSpaceSnapshot();
  rs2Snapshot.value = getMockReadingSpacePos2Snapshot();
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
      code: payload.code ?? payload.rcrm?.RC ?? res.code ?? '-',
      message:
        payload.car ||
        payload.upload_message ||
        payload.message ||
        payload.rcrm?.RM ||
        res.message ||
        '-',
      raw: JSON.stringify(payload)
    });
    if (res.ok) {
      showBanner('success', `${apiName}：${payload.message || payload.rcrm?.RM || '完成'}`);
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

// POS ReadingSpace
const runRsPurchase = () => execApi('ReadingSpace/purchase', () => readingSpacePurchase(rs));
const runRsEnter = () =>
  execApi('ReadingSpace/enter', () => readingSpaceEnter(rs.center, rs.cardNO));
const runRsExit = () =>
  execApi('ReadingSpace/exit', () => readingSpaceExit(rs.center, rs.cardNO));
const runRsRefund = () =>
  execApi('ReadingSpace/refund', () =>
    readingSpaceRefund(rs.center, rs.invoiceNO, rs.cardNO, rs.refundDate)
  );
const runRsConnectTest = () =>
  execApi('ReadingSpace/connectTest', () => readingSpaceConnectTest());

// POS2 ReadingSpace
const runRs2Purchase = () =>
  execApi('POS2/ReadingSpace/purchase', () => readingSpacePos2Purchase(rs2));
const runRs2Enter = () =>
  execApi('POS2/ReadingSpace/enter', () => readingSpacePos2Enter(rs2.center, rs2.cardNO));
const runRs2Exit = () =>
  execApi('POS2/ReadingSpace/exit', () => readingSpacePos2Exit(rs2.center, rs2.cardNO));
const runRs2Refund = () =>
  execApi('POS2/ReadingSpace/refund', () =>
    readingSpacePos2Refund(rs2.center, rs2.invoiceNO, rs2.cardNO, rs2.refundDate)
  );
const runRs2ConnectTest = () =>
  execApi('POS2/ReadingSpace/connectTest', () => readingSpacePos2ConnectTest());

// POS Privilege
const runPrivSearch = () => execApi('Privilege/search', () => privilegeSearch(priv));
const runPrivRedeem = () => execApi('Privilege/redeem', () => privilegeRedeem(priv));
const runPrivTxCheck = () =>
  execApi('Privilege/transaction_check', () => privilegeTransactionCheck(priv));
const runPrivAvailableList = () =>
  execApi('Privilege/available_list', () => privilegeAvailableList(priv));

const runSubscriptSearch = () =>
  execApi('Subscript/search', () => pos2SubscriptSearch(subscript));

onMounted(() => {
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.rs-priv-dashboard {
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

.mt-16 {
  margin-top: 16px;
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