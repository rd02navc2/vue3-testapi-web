<!-- src/views/MarketplaceSyncDashboard.vue -->
<template>
  <div class="mkt-dashboard">
    <header class="topbar">
      <div>
        <h1>電商平台同步控制台 (momo / PChome / Rakuten)</h1>
        <p class="subtitle">
          SyncMomoOrder / SyncMomoReturn / SyncPChomeOrder / SyncPChomeReturn / SyncRakutenInv / SyncRakutenOrder / SyncRakutenReturn 共 7 支 API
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

    <!-- Tab 1: momo -->
    <section v-if="activeTab === 'momo'" class="panel">
      <h2>momo 同步作業（2 支 API）</h2>
      <div class="cards">
        <article class="card">
          <h3>SyncMomoOrder</h3>
          <p class="mono">GET /Permission/rest/syncMomoOrder/syncMomoOrder</p>
          <p class="desc">同步未結案訂單與近 2 天訂單、配送資訊至 momo_Order_*</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runMomoOrder">
            執行 Momo 訂單資料同步
          </button>
        </article>

        <article class="card">
          <h3>SyncMomoReturn</h3>
          <p class="mono">GET /Permission/rest/syncMomoReturn/syncMomoReturn</p>
          <p class="desc">同步近 2 天退貨資料至 momo_Return_Detail</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runMomoReturn">
            執行 Momo 退貨資料同步
          </button>
        </article>
      </div>
    </section>

    <!-- Tab 2: PChome -->
    <section v-if="activeTab === 'PChome'" class="panel">
      <h2>PChome 同步作業（2 支 API）</h2>
      <div class="cards">
        <article class="card">
          <h3>SyncPChomeOrder</h3>
          <p class="mono">GET /Permission/rest/syncPChomeOrder/syncPChomeOrder</p>
          <p class="desc">回補未結案訂單並分頁同步 PChome_Order_*</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runPChomeOrder">
            執行 PChome 訂單資料同步
          </button>
        </article>

        <article class="card">
          <h3>SyncPChomeReturn</h3>
          <p class="mono">GET /Permission/rest/syncPChomeReturn/syncPChomeReturn</p>
          <p class="desc">回補未結案退貨並分頁同步 PChome_Return_Detail</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runPChomeReturn">
            執行 PChome 退貨資料同步
          </button>
        </article>
      </div>
    </section>

    <!-- Tab 3: Rakuten -->
    <section v-if="activeTab === 'Rakuten'" class="panel">
      <h2>Rakuten 樂天市場同步作業（3 支 API）</h2>
      <div class="cards">
        <article class="card">
          <h3>SyncRakutenInv</h3>
          <p class="mono">GET /Permission/rest/syncRakutenInv/syncRakutenInv</p>
          <p class="desc">同步樂天庫存資料至 Rakuten_Product_Main / Spec_Dimension_All</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runRakutenInv">
            執行樂天庫存資料同步
          </button>
        </article>

        <article class="card">
          <h3>SyncRakutenOrder</h3>
          <p class="mono">GET /Permission/rest/syncRakutenOrder/syncRakutenOrder</p>
          <p class="desc">回補未結案訂單並同步近 2 天樂天市場訂單</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runRakutenOrder">
            執行樂天市場訂單同步
          </button>
        </article>

        <article class="card">
          <h3>SyncRakutenReturn</h3>
          <p class="mono">GET /Permission/rest/syncRakutenReturn/syncRakutenReturn</p>
          <p class="desc">依 5 種狀態列舉與未結案清單同步樂天市場退貨</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runRakutenReturn">
            執行樂天市場退貨同步
          </button>
        </article>
      </div>
    </section>

    <!-- Mock 狀態快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 同步狀態快照</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>平台</th>
              <th>Controller</th>
              <th>端點</th>
              <th>同步區間/策略</th>
              <th>影響資料表</th>
              <th>狀態</th>
              <th>說明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in snapshot" :key="item.id">
              <td>{{ item.platform }}</td>
              <td>{{ item.group }}</td>
              <td class="mono">{{ item.endpoint }}</td>
              <td>{{ item.window }}</td>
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
  getMockMarketplaceSyncSnapshot,
  getUseMock,
  setUseMock,
  syncMomoOrder,
  syncMomoReturn,
  syncPChomeOrder,
  syncPChomeReturn,
  syncRakutenInv,
  syncRakutenOrder,
  syncRakutenReturn
} from '../api/marketplaceSyncApi.js';

const tabs = ['momo', 'PChome', 'Rakuten'];
const activeTab = ref('momo');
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
  snapshot.value = getMockMarketplaceSyncSnapshot();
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

const runMomoOrder = () => execSync('syncMomoOrder/syncMomoOrder', () => syncMomoOrder());
const runMomoReturn = () => execSync('syncMomoReturn/syncMomoReturn', () => syncMomoReturn());
const runPChomeOrder = () => execSync('syncPChomeOrder/syncPChomeOrder', () => syncPChomeOrder());
const runPChomeReturn = () => execSync('syncPChomeReturn/syncPChomeReturn', () => syncPChomeReturn());
const runRakutenInv = () => execSync('syncRakutenInv/syncRakutenInv', () => syncRakutenInv());
const runRakutenOrder = () => execSync('syncRakutenOrder/syncRakutenOrder', () => syncRakutenOrder());
const runRakutenReturn = () => execSync('syncRakutenReturn/syncRakutenReturn', () => syncRakutenReturn());

onMounted(() => {
  useMock.value = getUseMock();
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.mkt-dashboard {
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