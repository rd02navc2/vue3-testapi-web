<!-- src/views/EcDashboard.vue -->
<template>
  <div class="ec-dashboard">
    <header class="topbar">
      <div>
        <h1>電商會員、發票、兌換與財政部驗證 Dashboard</h1>
        <p class="subtitle">
          Invoice (1) + Member (8) + Redeem (1) + MF (1) 共 11 支 API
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

    <!-- Tab 1: 會員與點數 -->
    <section v-if="activeTab === '會員與點數'" class="panel">
      <h2>電商會員與點數（8 支 API）</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="memberForm.center" type="text" /></label>
        <label>會員/身分證 (sID)<input v-model.trim="memberForm.id" type="text" /></label>
        <label>臨時卡號 (cardNo)<input v-model.trim="memberForm.cardNo" type="text" /></label>
        <label>姓名 (userName)<input v-model.trim="memberForm.userName" type="text" /></label>
        <label>手機 (mobile)<input v-model.trim="memberForm.mobile" type="text" /></label>
        <label>Email<input v-model.trim="memberForm.email" type="text" /></label>
        <label>地址 (addr)<input v-model.trim="memberForm.addr" type="text" /></label>
        <label>起日 (startDate)<input v-model.trim="memberForm.startDate" type="text" /></label>
        <label>迄日 (endDate)<input v-model.trim="memberForm.endDate" type="text" /></label>
        <label>異動點數 (points)<input v-model.number="memberForm.points" type="number" /></label>
        <label>點數備註 (remark)<input v-model.trim="memberForm.remark" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn" :disabled="busy" @click="runGetMemberByID">
          getMemberByID
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runAddTempMember">
          addTempMember
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runUpdMemberByID">
          updMemberByID
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetPointByID">
          getPointByID
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetPointHistByID">
          getPointHistByID
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runProcessPoint">
          processPoint
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runDoHouseHold">
          doHouseHold
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runDoFormal">
          doFormal
        </button>
      </div>
    </section>

    <!-- Tab 2: 發票與兌換 -->
    <section v-if="activeTab === '發票與兌換'" class="panel">
      <h2>發票號碼查詢 (getInvoiceNO)</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="invForm.center" type="text" /></label>
        <label>機台 (posId)<input v-model.trim="invForm.posId" type="text" /></label>
        <label>期別 (month)<input v-model.trim="invForm.month" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetInvoiceNO">
          發票號碼查詢
        </button>
      </div>

      <hr class="divider" />

      <h2>兌換規則查詢 (Redeem/getRule)</h2>
      <div class="actions">
        <button type="button" class="btn" :disabled="busy" @click="runGetRedeemRule">
          查詢兌換規則
        </button>
      </div>
    </section>

    <!-- Tab 3: 財政部驗證 -->
    <section v-if="activeTab === '財政部驗證'" class="panel">
      <h2>財政部發票驗證 (MF/verifyLP)</h2>
      <div class="form-grid">
        <label>特店代號 (sMid)<input v-model.trim="mfForm.sMid" type="text" /></label>
        <label>回覆碼 (retCode)<input v-model.trim="mfForm.retCode" type="text" /></label>
        <label>交易類別 (txType)<input v-model.trim="mfForm.txType" type="text" /></label>
        <label>訂單編號 (orderNo)<input v-model.trim="mfForm.orderNo" type="text" /></label>
        <label>回覆訊息 (retMsg)<input v-model.trim="mfForm.retMsg" type="text" /></label>
        <label>授權碼 (authIdResp)<input v-model.trim="mfForm.authIdResp" type="text" /></label>
        <label>載具二 (carrierId2)<input v-model.trim="mfForm.carrierId2" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runVerifyLP">
          驗證發票 (verifyLP)
        </button>
      </div>
    </section>

    <!-- Mock 會員狀態快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 電商會員快照（兌換規則：{{ snapshot.redeemRule.ruleId }}）</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>姓名</th>
              <th>狀態</th>
              <th>點數</th>
              <th>手機</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in snapshot.members" :key="m.id">
              <td>{{ m.id }}</td>
              <td>{{ m.name }}</td>
              <td>{{ m.status }}</td>
              <td>{{ m.points }}</td>
              <td>{{ m.mobile }}</td>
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
  addTempMember,
  doFormal,
  doHouseHold,
  getInvoiceNO,
  getMemberByID,
  getMockEcSnapshot,
  getPointByID,
  getPointHistByID,
  getRedeemRule,
  getUseMock,
  processPoint,
  setUseMock,
  updMemberByID,
  verifyLP
} from '../api/ecApi.js';

const tabs = ['會員與點數', '發票與兌換', '財政部驗證'];
const activeTab = ref('會員與點數');
const useMock = ref(getUseMock());
const busy = ref(false);
const logs = ref([]);
const snapshot = ref({
  members: [],
  redeemRule: { ruleId: '-' },
  verifyLpHistory: []
});

const memberForm = reactive({
  center: 'BY001',
  id: 'A123456789',
  cardNo: 'TEMP_EC_01',
  userName: '王小明',
  mobile: '0912345678',
  email: 'ming@example.com',
  addr: '新北市永和區中正路 100 號',
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  points: -100,
  remark: '電商折抵'
});

const invForm = reactive({
  center: 'BY001',
  posId: 'EC01',
  month: '202612'
});

const mfForm = reactive({
  sMid: 'MID001',
  retCode: '00',
  txType: 'PAYMENT',
  orderNo: 'EC20261229002',
  retMsg: 'Success',
  authIdResp: 'AUTH123',
  carrierId2: '/ABC1234'
});

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  snapshot.value = getMockEcSnapshot();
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

const runGetMemberByID = () =>
  execApi('Member/getMemberByID', () => getMemberByID(memberForm.id));
const runAddTempMember = () =>
  execApi('Member/addTempMember', () =>
    addTempMember({
      center: memberForm.center,
      cardNo: memberForm.cardNo,
      userName: memberForm.userName
    })
  );
const runUpdMemberByID = () =>
  execApi('Member/updMemberByID', () =>
    updMemberByID({
      id: memberForm.id,
      userName: memberForm.userName,
      mobile: memberForm.mobile,
      email: memberForm.email,
      addr: memberForm.addr
    })
  );
const runGetPointByID = () =>
  execApi('Member/getPointByID', () => getPointByID(memberForm.id));
const runGetPointHistByID = () =>
  execApi('Member/getPointHistByID', () =>
    getPointHistByID(memberForm.id, memberForm.startDate, memberForm.endDate)
  );
const runProcessPoint = () =>
  execApi('Member/processPoint', () =>
    processPoint({
      id: memberForm.id,
      points: memberForm.points,
      action: memberForm.points >= 0 ? 'EARN' : 'REDEEM',
      remark: memberForm.remark
    })
  );
const runDoHouseHold = () =>
  execApi('Member/doHouseHold', () =>
    doHouseHold({ cardNo: memberForm.cardNo, id: memberForm.id })
  );
const runDoFormal = () =>
  execApi('Member/doFormal', () =>
    doFormal({
      cardNo: memberForm.cardNo,
      userName: memberForm.userName,
      id: memberForm.id
    })
  );
const runGetInvoiceNO = () =>
  execApi('Invoice/getInvoiceNO', () => getInvoiceNO(invForm));
const runGetRedeemRule = () => execApi('Redeem/getRule', () => getRedeemRule());
const runVerifyLP = () => execApi('MF/verifyLP', () => verifyLP(mfForm));

onMounted(() => {
  useMock.value = getUseMock();
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.ec-dashboard {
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