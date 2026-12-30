<!-- src/views/PermissionOpsDashboard.vue -->
<template>
  <div class="ops-dashboard">
    <header class="topbar">
      <div>
        <h1>權限與排程維運控制台</h1>
        <p class="subtitle">
          CheckBudgetDone / InformAsset / MailTask / SyncAD / BroadcastOff 共 6 支 API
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

    <!-- 預算檢核 -->
    <section v-if="activeTab === '預算檢核'" class="panel">
      <h2>CheckBudgetDoneController（2 支 API）</h2>
      <div class="cards">
        <article class="card">
          <h3>checkBudgetDone</h3>
          <p class="mono">GET /Permission/rest/checkBudgetDone/checkBudgetDone</p>
          <p class="desc">執行月底預算匯入櫃位檢核與通知寫入（CheckBudgetDoneEntry）。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runCheckBudgetDone">
            執行預算櫃位檢查
          </button>
        </article>

        <article class="card">
          <h3>sync</h3>
          <p class="mono">POST /Permission/rest/checkBudgetDone/sync</p>
          <p class="desc">檢查 Schedule 排程狀態與月底區間後觸發預算同步。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runSyncBudgetSchedule">
            執行預算排程同步
          </button>
        </article>
      </div>
    </section>

    <!-- 資產與郵件 -->
    <section v-if="activeTab === '資產與郵件'" class="panel">
      <h2>InformAssetController &amp; MailTaskController（2 支 API）</h2>
      <div class="cards">
        <article class="card">
          <h3>informAsset</h3>
          <p class="mono">GET /Permission/rest/informAsset/informAsset</p>
          <p class="desc">檢查尚未進行盤點確認人員並抓取主管信箱，發送提醒通知。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runInformAsset">
            執行資產盤點提醒
          </button>
        </article>

        <article class="card">
          <h3>checkMail</h3>
          <p class="mono">GET /Permission/rest/mailTask/checkMail</p>
          <p class="desc">查詢 schedule_email 中狀態為 0 的待發送郵件，以 HTML 格式寄送並更新狀態。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runCheckMail">
            執行郵件排程發送
          </button>
        </article>
      </div>
    </section>

    <!-- AD 與廣播 -->
    <section v-if="activeTab === 'AD與廣播'" class="panel">
      <h2>SyncADController &amp; BroadcastOffController（2 支 API）</h2>
      <div class="cards">
        <article class="card">
          <h3>syncAD</h3>
          <p class="mono">GET /Permission/rest/syncAD/syncAD</p>
          <p class="desc">取得網域 Active Directory 使用者清單，更新至暫存與正式資料表。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runSyncAD">
            執行 AD 資料同步
          </button>
        </article>

        <article class="card">
          <h3>broadcastOff</h3>
          <p class="mono">POST /Permission/rest/broadcastOff/broadcastOff</p>
          <p class="desc">館內廣播（BroadcastOff）作業 API（BroadcastOffEntry）。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runBroadcastOff">
            執行館內廣播作業
          </button>
        </article>
      </div>
    </section>

    <!-- 端點狀態快照 -->
    <section class="panel">
      <h2>API 狀態快照</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>模組</th>
              <th>Controller</th>
              <th>Method</th>
              <th>端點</th>
              <th>規則 / 說明</th>
              <th>狀態</th>
              <th>最近結果</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in snapshot" :key="item.id">
              <td>{{ item.module }}</td>
              <td>{{ item.controller }}</td>
              <td>{{ item.method }}</td>
              <td class="mono">{{ item.endpoint }}</td>
              <td>{{ item.scheduleOrRule }}</td>
              <td>{{ item.status }}</td>
              <td>{{ item.detail }}</td>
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
              <th>HTTP</th>
              <th>訊息</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="logs.length === 0">
              <td colspan="4" class="empty">尚無執行紀錄</td>
            </tr>
            <tr v-for="(r, idx) in logs" :key="idx">
              <td>{{ r.time }}</td>
              <td class="mono">{{ r.api }}</td>
              <td>{{ r.status }}</td>
              <td>{{ r.message }}</td>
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
  broadcastOff,
  checkBudgetDone,
  checkMail,
  getPermissionOpsSnapshot,
  getUseMock,
  informAsset,
  setUseMock,
  syncAD,
  syncBudgetSchedule
} from '../api/permissionOpsApi.js';

const tabs = ['預算檢核', '資產與郵件', 'AD與廣播'];
const activeTab = ref('預算檢核');
const useMock = ref(getUseMock());
const busy = ref(false);
const logs = ref([]);
const snapshot = ref([]);

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  snapshot.value = getPermissionOpsSnapshot();
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  refreshSnapshot();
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
    logs.value.unshift({
      time: nowTime(),
      api: apiName,
      status: res.status ?? '-',
      message: res.message || '完成'
    });
    showBanner(res.ok ? 'success' : 'error', `${apiName}：${res.message}`);
    refreshSnapshot();
  } catch (err) {
    showBanner('error', `${apiName} 例外：${err.message}`);
  } finally {
    busy.value = false;
  }
}

const runCheckBudgetDone = () => execApi('GET /checkBudgetDone/checkBudgetDone', () => checkBudgetDone());
const runSyncBudgetSchedule = () => execApi('POST /checkBudgetDone/sync', () => syncBudgetSchedule());
const runInformAsset = () => execApi('GET /informAsset/informAsset', () => informAsset());
const runCheckMail = () => execApi('GET /mailTask/checkMail', () => checkMail());
const runSyncAD = () => execApi('GET /syncAD/syncAD', () => syncAD());
const runBroadcastOff = () => execApi('POST /broadcastOff/broadcastOff', () => broadcastOff());

onMounted(() => {
  useMock.value = getUseMock();
  refreshSnapshot();
});
</script>

<style scoped>
.ops-dashboard {
  max-width: 1240px;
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

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  gap: 14px;
}

.card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 14px;
  background: #f9fafb;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card h3 {
  margin: 0;
  font-size: 15px;
}

.desc {
  margin: 0 0 6px;
  font-size: 13px;
  color: #4b5563;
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
}

.empty {
  text-align: center;
  color: #6b7280;
  padding: 20px;
}
</style>