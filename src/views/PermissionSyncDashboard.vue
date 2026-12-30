<!-- src/views/PermissionSyncDashboard.vue -->
<template>
  <div class="sync-dashboard">
    <header class="topbar">
      <div>
        <h1>會員 / SBD / 點數同步控制台 (Permission)</h1>
        <p class="subtitle">
          SyncAppCounter / SyncFtpTSMember / SyncMember / SyncSBDFund / SyncSBDSale / SyncTSPoint 共 6 支 API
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

    <!-- Tab 1: 會員與聯名卡同步 -->
    <section v-if="activeTab === '會員與聯名卡'" class="panel">
      <h2>會員資料與統計同步</h2>
      <div class="cards">
        <article class="card">
          <h3>SyncAppCounter</h3>
          <p class="mono">GET /Permission/rest/syncAppCounter/syncAppCounter</p>
          <p class="desc">同步 TOPPROD.APP_COUNTER 與 TOPPROD.TS_COUNTER</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runAppCounter">
            執行會員註冊統計同步
          </button>
        </article>

        <article class="card">
          <h3>SyncFtpTSMember</h3>
          <p class="mono">GET /Permission/rest/syncFtpTSMember/syncFtpTSMember</p>
          <p class="desc">讀取本地 TS_*.txt 或 FTP 檔案同步 LPK_FILE / LPJ_FILE</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runFtpTSMember">
            執行台新聯名卡會員同步
          </button>
        </article>

        <article class="card">
          <h3>SyncMember</h3>
          <p class="mono">GET /Permission/rest/syncMember/syncMember</p>
          <p class="desc">從 o1JdbcTemplate 同步 TOPPROD.LPK_FILE 與 LPJ_FILE</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runMember">
            執行會員資料同步
          </button>
        </article>
      </div>
    </section>

    <!-- Tab 2: SBD 基礎與銷售同步 -->
    <section v-if="activeTab === 'SBD 同步'" class="panel">
      <h2>SBD 基礎資料同步（SyncSBDFundController）</h2>
      <p class="desc">同步 IMA_FILE、IMK_FILE（上月）、IMZ_FILE、OBA_FILE</p>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runSBDFund">
          GET /syncSBDFund（SBD 基礎資料同步）
        </button>
      </div>

      <hr class="divider" />

      <h2>SBD 銷售資料同步（SyncSBDSaleController）</h2>
      <div class="form-grid">
        <label>
          開始日期 (sStartDate, 選填)
          <input v-model.trim="saleStart" type="text" placeholder="2026-12-30" />
        </label>
        <label>
          結束日期 (sEndDate, 選填)
          <input v-model.trim="saleEnd" type="text" placeholder="2026-12-30" />
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runSBDSale">
          GET /syncSBDSale（SBD 銷售資料同步）
        </button>
      </div>
    </section>

    <!-- Tab 3: TS 點數補點 -->
    <section v-if="activeTab === 'TS 點數補點'" class="panel">
      <h2>TS 點數補點作業（SyncTSPointController）</h2>
      <div class="form-grid">
        <label>
          開始日期 (sStartDate, 選填)
          <input v-model.trim="pointStart" type="text" placeholder="2026-12-23" />
        </label>
        <label>
          結束日期 (sEndDate, 選填)
          <input v-model.trim="pointEnd" type="text" placeholder="2026-12-30" />
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runTSPoint">
          GET /syncTSPoint（TS 點數補點作業）
        </button>
      </div>
    </section>

    <!-- Mock 狀態快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 同步狀態快照</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Controller</th>
              <th>端點</th>
              <th>日期/來源</th>
              <th>影響資料表</th>
              <th>狀態</th>
              <th>說明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in snapshot" :key="item.id">
              <td>{{ item.group }}</td>
              <td class="mono">{{ item.endpoint }}</td>
              <td>{{ item.dateRange }}</td>
              <td class="mono">{{ item.targetTables }}</td>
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
  getMockPermissionSyncSnapshot,
  getUseMock,
  setUseMock,
  syncAppCounter,
  syncFtpTSMember,
  syncMember,
  syncSBDFund,
  syncSBDSale,
  syncTSPoint
} from '../api/permissionSyncApi.js';

const tabs = ['會員與聯名卡', 'SBD 同步', 'TS 點數補點'];
const activeTab = ref('會員與聯名卡');
const useMock = ref(getUseMock());
const busy = ref(false);
const logs = ref([]);
const snapshot = ref([]);

const saleStart = ref('2026-12-30');
const saleEnd = ref('2026-12-30');
const pointStart = ref('2026-12-23');
const pointEnd = ref('2026-12-30');

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  snapshot.value = getMockPermissionSyncSnapshot();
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

async function execSync(apiName, fn) {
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
    if (useMock.value) refreshSnapshot();
  } catch (err) {
    showBanner('error', `${apiName} 例外：${err.message}`);
  } finally {
    busy.value = false;
  }
}

const runAppCounter = () => execSync('syncAppCounter/syncAppCounter', () => syncAppCounter());
const runFtpTSMember = () => execSync('syncFtpTSMember/syncFtpTSMember', () => syncFtpTSMember());
const runMember = () => execSync('syncMember/syncMember', () => syncMember());
const runSBDFund = () => execSync('syncSBDFund/syncSBDFund', () => syncSBDFund());
const runSBDSale = () =>
  execSync('syncSBDSale/syncSBDSale', () => syncSBDSale(saleStart.value, saleEnd.value));
const runTSPoint = () =>
  execSync('syncTSPoint/syncTSPoint', () => syncTSPoint(pointStart.value, pointEnd.value));

onMounted(() => {
  useMock.value = getUseMock();
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.sync-dashboard {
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
  margin: 0 0 10px;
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
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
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
  margin: 0 0 10px;
  font-size: 13px;
  color: #4b5563;
}

.divider {
  border: 0;
  border-top: 1px solid #e5e7eb;
  margin: 18px 0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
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
  background: #ffffff;
}

.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 12px;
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