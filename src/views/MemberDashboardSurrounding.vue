<!-- src/views/MemberDashboard.vue -->
<template>
  <div class="member-dashboard">
    <header class="topbar">
      <div>
        <h1>會員與點數整合測試 Dashboard</h1>
        <p class="subtitle">
          App Member (15 支) + POS2 Member getMemberByCardID (1 支) 共 16 支 API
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

    <!-- Tab 1: 會員建檔與聯絡資料 -->
    <section v-if="activeTab === '會員建檔與聯絡'" class="panel">
      <h2>會員建檔與聯絡資料（isExistLPK / addTempMember / addRSTempMember / updMemberContact）</h2>
      <div class="form-grid">
        <label>館別 (sCenter)<input v-model.trim="form.center" type="text" /></label>
        <label>會員編號 (sMemberID)<input v-model.trim="form.memberId" type="text" /></label>
        <label>手機 (mobile)<input v-model.trim="form.mobile" type="text" /></label>
        <label>Email<input v-model.trim="form.email" type="text" /></label>
        <label>地址 (addr)<input v-model.trim="form.addr" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn" :disabled="busy" @click="runIsExistLPK">
          isExistLPK
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runAddTempMember">
          addTempMember
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runAddRSTempMember">
          addRSTempMember
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runUpdMemberContact">
          updMemberContact
        </button>
      </div>
    </section>

    <!-- Tab 2: 歸戶與轉正 -->
    <section v-if="activeTab === '歸戶與轉正'" class="panel">
      <h2>歸戶與轉正（doHouseHold / doFormal）</h2>
      <div class="form-grid">
        <label>臨時會員 (sTempMemberID)<input v-model.trim="form.tempMemberId" type="text" /></label>
        <label>身分證字號 (sID)<input v-model.trim="form.idNo" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runDoHouseHold">
          doHouseHold
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runDoFormal">
          doFormal
        </button>
      </div>
    </section>

    <!-- Tab 3: 卡號、點數與聯絡查詢 -->
    <section v-if="activeTab === '卡號與點數查詢'" class="panel">
      <h2>卡號、點數與聯絡資料查詢</h2>
      <div class="form-grid">
        <label>會員編號 (sMemberID)<input v-model.trim="form.memberId" type="text" /></label>
        <label>身分證字號 (sID)<input v-model.trim="form.idNo" type="text" /></label>
        <label>卡號 (sCardID / cardID)<input v-model.trim="form.cardId" type="text" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn" :disabled="busy" @click="runGetAllCardByMemberID">
          getAllCardByMemberID
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetAllCardByID">
          getAllCardByID
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetPointByMemberID">
          getPointByMemberID
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetPointByID">
          getPointByID
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetPointHistByMemberID">
          getPointHistByMemberID
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetMemberContact">
          getMemberContact
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetMemberContactByID">
          getMemberContactByID
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetMemberContactByCardID">
          getMemberContactByCardID
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetMainCard">
          getMainCard
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runPos2GetMemberByCardID">
          POS2 getMemberByCardID
        </button>
      </div>
    </section>

    <!-- Mock 會員狀態快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 會員狀態快照</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>會員編號</th>
              <th>身分證</th>
              <th>姓名</th>
              <th>狀態</th>
              <th>點數</th>
              <th>主卡號</th>
              <th>手機</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in memberSnapshot" :key="m.memberId">
              <td>{{ m.memberId }}</td>
              <td>{{ m.idNo }}</td>
              <td>{{ m.name }}</td>
              <td>{{ m.accountStatus }}</td>
              <td>{{ m.points }}</td>
              <td class="mono">{{ m.mainCardId }}</td>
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
  addRSTempMember,
  addTempMember,
  doFormal,
  doHouseHold,
  getAllCardByID,
  getAllCardByMemberID,
  getMainCard,
  getMemberContact,
  getMemberContactByCardID,
  getMemberContactByID,
  getMockMemberSnapshot,
  getPointByID,
  getPointByMemberID,
  getPointHistByMemberID,
  getUseMock,
  isExistLPK,
  pos2GetMemberByCardID,
  setUseMock,
  updMemberContact
} from '../api/memberApiSurrounding.js';

const tabs = ['會員建檔與聯絡', '歸戶與轉正', '卡號與點數查詢'];
const activeTab = ref('會員建檔與聯絡');
const useMock = ref(getUseMock());
const busy = ref(false);
const memberSnapshot = ref([]);
const logs = ref([]);

const form = reactive({
  center: 'BY001',
  memberId: 'M001',
  tempMemberId: 'TEMP_001',
  idNo: 'A123456789',
  cardId: '770800000001',
  mobile: '0912345678',
  email: 'ming@example.com',
  addr: '新北市永和區中正路 100 號'
});

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  memberSnapshot.value = getMockMemberSnapshot();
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

const runIsExistLPK = () => execApi('isExistLPK', () => isExistLPK(form.memberId));
const runAddTempMember = () =>
  execApi('addTempMember', () => addTempMember(form.center, form.memberId));
const runAddRSTempMember = () =>
  execApi('addRSTempMember', () => addRSTempMember(form.center, form.memberId));
const runUpdMemberContact = () =>
  execApi('updMemberContact', () =>
    updMemberContact(form.memberId, {
      mobile: form.mobile,
      email: form.email,
      addr: form.addr
    })
  );
const runDoHouseHold = () =>
  execApi('doHouseHold', () => doHouseHold(form.tempMemberId, form.idNo));
const runDoFormal = () => execApi('doFormal', () => doFormal(form.tempMemberId));
const runGetAllCardByMemberID = () =>
  execApi('getAllCardByMemberID', () => getAllCardByMemberID(form.memberId));
const runGetAllCardByID = () => execApi('getAllCardByID', () => getAllCardByID(form.idNo));
const runGetPointByMemberID = () =>
  execApi('getPointByMemberID', () => getPointByMemberID(form.memberId));
const runGetPointByID = () => execApi('getPointByID', () => getPointByID(form.idNo));
const runGetPointHistByMemberID = () =>
  execApi('getPointHistByMemberID', () => getPointHistByMemberID(form.memberId));
const runGetMemberContact = () =>
  execApi('getMemberContact', () => getMemberContact(form.memberId));
const runGetMemberContactByID = () =>
  execApi('getMemberContactByID', () => getMemberContactByID(form.idNo));
const runGetMemberContactByCardID = () =>
  execApi('getMemberContactByCardID', () => getMemberContactByCardID(form.cardId));
const runGetMainCard = () => execApi('getMainCard', () => getMainCard(form.cardId));
const runPos2GetMemberByCardID = () =>
  execApi('POS2/getMemberByCardID', () => pos2GetMemberByCardID(form.cardId));

onMounted(() => {
  useMock.value = getUseMock();
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.member-dashboard {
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