<!-- src/views/PermissionBiSyncDashboard.vue -->
<template>
  <div class="bi-dashboard">
    <header class="topbar">
      <div>
        <h1>BI 日業績分析同步控制台 (Permission)</h1>
        <p class="subtitle">
          SyncBICounter / SyncBIDept / SyncBIFloor / SyncBISales 共 8 支同步 API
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

    <!-- Tab 1: SyncBICounter -->
    <section v-if="activeTab === '櫃位業績 (Counter)'" class="panel">
      <h2>BI 日櫃位業績分析同步（SyncBICounterController）</h2>
      <div class="form-grid">
        <label>
          起始日期 (sFromDate, 選填)
          <input v-model.trim="counterFrom" type="text" placeholder="2026-12-15" />
        </label>
        <label>
          結束日期 (sEndDate, 選填)
          <input v-model.trim="counterTo" type="text" placeholder="2026-12-30" />
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runCounterSync">
          GET /syncBICounter（日櫃位業績分析）
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runCounterBackup">
          GET /syncBICounterBackup（備份日櫃位業績分析）
        </button>
      </div>
    </section>

    <!-- Tab 2: SyncBIDept -->
    <section v-if="activeTab === '部類業績 (Dept)'" class="panel">
      <h2>BI 日部類業績分析同步（SyncBIDeptController）</h2>
      <div class="form-grid">
        <label>
          起始日期 (sFromDate, 選填)
          <input v-model.trim="deptFrom" type="text" placeholder="2026-12-15" />
        </label>
        <label>
          結束日期 (sEndDate, 選填)
          <input v-model.trim="deptTo" type="text" placeholder="2026-12-30" />
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runDeptSync">
          GET /syncBIDept（日部類業績分析）
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runDeptBackup">
          GET /syncBIDeptBackup（備份日部類業績分析）
        </button>
      </div>
    </section>

    <!-- Tab 3: SyncBIFloor -->
    <section v-if="activeTab === '樓層業績 (Floor)'" class="panel">
      <h2>BI 日樓層業績分析同步（SyncBIFloorController）</h2>
      <div class="form-grid">
        <label>
          起始日期 (sFromDate, 選填)
          <input v-model.trim="floorFrom" type="text" placeholder="2026-12-15" />
        </label>
        <label>
          結束日期 (sEndDate, 選填)
          <input v-model.trim="floorTo" type="text" placeholder="2026-12-30" />
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runFloorSync">
          GET /syncBIFloor（日樓層業績分析）
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runFloorBackup">
          GET /syncBIFloorBackup（備份日樓層業績分析）
        </button>
      </div>
    </section>

    <!-- Tab 4: SyncBISales -->
    <section v-if="activeTab === '營業部門業績 (Sales)'" class="panel">
      <h2>BI 日營業部門業績分析同步（SyncBISalesController）</h2>
      <div class="form-grid">
        <label>
          起始日期 (sFromDate, 選填)
          <input v-model.trim="salesFrom" type="text" placeholder="2026-12-15" />
        </label>
        <label>
          結束日期 (sEndDate, 選填)
          <input v-model.trim="salesTo" type="text" placeholder="2026-12-30" />
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runSalesSync">
          GET /syncBISales（日營業部門業績分析）
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runSalesBackup">
          GET /syncBISalesBackup（備份日營業部門業績分析）
        </button>
      </div>
    </section>

    <!-- Mock 同步狀態快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 同步狀態快照</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>群組</th>
              <th>端點</th>
              <th>日期區間</th>
              <th>目標資料表</th>
              <th>狀態</th>
              <th>說明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in snapshot" :key="item.id">
              <td>{{ item.group }}</td>
              <td class="mono">{{ item.endpoint }}</td>
              <td>{{ item.dateRange }}</td>
              <td class="mono">{{ item.targetTable }}</td>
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
  getMockPermissionBiSyncSnapshot,
  getUseMock,
  setUseMock,
  syncBICounter,
  syncBICounterBackup,
  syncBIDept,
  syncBIDeptBackup,
  syncBIFloor,
  syncBIFloorBackup,
  syncBISales,
  syncBISalesBackup
} from '../api/permissionBiSyncApi.js';

const tabs = [
  '櫃位業績 (Counter)',
  '部類業績 (Dept)',
  '樓層業績 (Floor)',
  '營業部門業績 (Sales)'
];

const activeTab = ref('櫃位業績 (Counter)');
const useMock = ref(getUseMock());
const busy = ref(false);
const logs = ref([]);
const snapshot = ref([]);

const counterFrom = ref('2026-12-15');
const counterTo = ref('2026-12-30');
const deptFrom = ref('2026-12-15');
const deptTo = ref('2026-12-30');
const floorFrom = ref('2026-12-15');
const floorTo = ref('2026-12-30');
const salesFrom = ref('2026-12-15');
const salesTo = ref('2026-12-30');

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  snapshot.value = getMockPermissionBiSyncSnapshot();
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
    if (res.ok) {
      showBanner('success', `${apiName}：${res.message}`);
    } else {
      showBanner('error', `${apiName}：${res.message}`);
    }
    if (useMock.value) refreshSnapshot();
  } catch (err) {
    showBanner('error', `${apiName} 例外：${err.message}`);
  } finally {
    busy.value = false;
  }
}

const runCounterSync = () =>
  execSync('syncBICounter/syncBICounter', () => syncBICounter(counterFrom.value, counterTo.value));
const runCounterBackup = () =>
  execSync('syncBICounter/syncBICounterBackup', () => syncBICounterBackup(counterFrom.value, counterTo.value));
const runDeptSync = () =>
  execSync('syncBIDept/syncBIDept', () => syncBIDept(deptFrom.value, deptTo.value));
const runDeptBackup = () =>
  execSync('syncBIDept/syncBIDeptBackup', () => syncBIDeptBackup(deptFrom.value, deptTo.value));
const runFloorSync = () =>
  execSync('syncBIFloor/syncBIFloor', () => syncBIFloor(floorFrom.value, floorTo.value));
const runFloorBackup = () =>
  execSync('syncBIFloor/syncBIFloorBackup', () => syncBIFloorBackup(floorFrom.value, floorTo.value));
const runSalesSync = () =>
  execSync('syncBISales/syncBISales', () => syncBISales(salesFrom.value, salesTo.value));
const runSalesBackup = () =>
  execSync('syncBISales/syncBISalesBackup', () => syncBISalesBackup(salesFrom.value, salesTo.value));

onMounted(() => {
  useMock.value = getUseMock();
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.bi-dashboard {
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
}

.empty {
  text-align: center;
  color: #6b7280;
  padding: 20px;
}
</style>