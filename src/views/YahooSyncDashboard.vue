<!-- src/views/YahooSyncDashboard.vue -->
<template>
  <div class="yahoo-dashboard">
    <header class="topbar">
      <div>
        <h1>Yahoo 電商同步與比對控制台</h1>
        <p class="subtitle">
          syncMain2Yahoo / compYahooProduct / syncYahooBasic / syncYahooNonPayment / syncYahooOrder / syncYahooProduct / syncYahooReturn / syncYahooReturnAb 共 8 支 API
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

    <!-- 商品與基本資料 -->
    <section v-if="activeTab === '商品與基本資料'" class="panel">
      <h2>商品推送、比對、拉取與基本資料（4 支 API）</h2>
      <div class="cards">
        <article class="card">
          <h3>syncMain2Yahoo</h3>
          <p class="mono">GET /Permission/rest/syncMain2Yahoo/syncMain2Yahoo</p>
          <p class="desc">讀取產品主檔資料，透過 RESTful API 與 HmacSHA1 簽章同步更新至 Yahoo。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runSyncMain2Yahoo">
            同步商品至 Yahoo
          </button>
        </article>

        <article class="card">
          <h3>compYahooProduct</h3>
          <p class="mono">GET /Permission/rest/compYahooProduct/compYahooProduct</p>
          <p class="desc">取得 Yahoo 商店分類與商品列表，與本地資料比對並儲存。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runCompYahooProduct">
            執行商品主檔比對
          </button>
        </article>

        <article class="card">
          <h3>syncYahooProduct</h3>
          <p class="mono">GET /Permission/rest/syncYahooProduct/syncYahooProduct</p>
          <p class="desc">查詢商品主檔、分類與規格資料，並寫入或更新至本地資料庫。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runSyncYahooProduct">
            同步 Yahoo 商品主檔
          </button>
        </article>

        <article class="card">
          <h3>syncYahooBasic</h3>
          <p class="mono">GET /Permission/rest/syncYahooBasic/syncYahooBasic</p>
          <p class="desc">同步退貨原因列表（ReturnReasonList）與商品異常原因列表。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runSyncYahooBasic">
            同步 Yahoo 基本資料
          </button>
        </article>
      </div>
    </section>

    <!-- 訂單與未付款 -->
    <section v-if="activeTab === '訂單與未付款'" class="panel">
      <h2>訂單與未付款交易同步（2 支 API）</h2>
      <div class="cards">
        <article class="card">
          <h3>syncYahooOrder</h3>
          <p class="mono">GET /Permission/rest/syncYahooOrder/syncYahooOrder</p>
          <p class="desc">查詢訂單與交易資料，寫入訂單主檔、收件人、日期狀態、產品明細與庫存。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runSyncYahooOrder">
            同步 Yahoo 訂單資料
          </button>
        </article>

        <article class="card">
          <h3>syncYahooNonPayment</h3>
          <p class="mono">GET /Permission/rest/syncYahooNonPayment/syncYahooNonPayment</p>
          <p class="desc">查詢未付款交易清單（QueryNonPayment），並寫入或更新資料庫。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runSyncYahooNonPayment">
            同步未付款資料
          </button>
        </article>
      </div>
    </section>

    <!-- 退貨與退貨異常 -->
    <section v-if="activeTab === '退貨與異常'" class="panel">
      <h2>退貨與退貨異常同步（2 支 API）</h2>
      <div class="cards">
        <article class="card">
          <h3>syncYahooReturn</h3>
          <p class="mono">GET /Permission/rest/syncYahooReturn/syncYahooReturn</p>
          <p class="desc">查詢指定區間退貨與退貨異常清單及詳細資料，寫入退貨主檔與狀態。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runSyncYahooReturn">
            同步退貨資料
          </button>
        </article>

        <article class="card">
          <h3>syncYahooReturnAb</h3>
          <p class="mono">GET /Permission/rest/syncYahooReturnAb/syncYahooReturnAb</p>
          <p class="desc">查詢指定區間退貨異常清單與詳細資訊，寫入退貨主檔、異常明細與狀態。</p>
          <button type="button" class="btn btn--primary" :disabled="busy" @click="runSyncYahooReturnAb">
            同步退貨異常資料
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
              <th>說明</th>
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
              <td>{{ item.summary }}</td>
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
  compYahooProduct,
  getUseMock,
  getYahooSyncSnapshot,
  setUseMock,
  syncMain2Yahoo,
  syncYahooBasic,
  syncYahooNonPayment,
  syncYahooOrder,
  syncYahooProduct,
  syncYahooReturn,
  syncYahooReturnAb
} from '../api/yahooSyncApi.js';

const tabs = ['商品與基本資料', '訂單與未付款', '退貨與異常'];
const activeTab = ref('商品與基本資料');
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
  snapshot.value = getYahooSyncSnapshot();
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

const runSyncMain2Yahoo = () => execApi('GET /syncMain2Yahoo/syncMain2Yahoo', () => syncMain2Yahoo());
const runCompYahooProduct = () => execApi('GET /compYahooProduct/compYahooProduct', () => compYahooProduct());
const runSyncYahooBasic = () => execApi('GET /syncYahooBasic/syncYahooBasic', () => syncYahooBasic());
const runSyncYahooNonPayment = () => execApi('GET /syncYahooNonPayment/syncYahooNonPayment', () => syncYahooNonPayment());
const runSyncYahooOrder = () => execApi('GET /syncYahooOrder/syncYahooOrder', () => syncYahooOrder());
const runSyncYahooProduct = () => execApi('GET /syncYahooProduct/syncYahooProduct', () => syncYahooProduct());
const runSyncYahooReturn = () => execApi('GET /syncYahooReturn/syncYahooReturn', () => syncYahooReturn());
const runSyncYahooReturnAb = () => execApi('GET /syncYahooReturnAb/syncYahooReturnAb', () => syncYahooReturnAb());

onMounted(() => {
  useMock.value = getUseMock();
  refreshSnapshot();
});
</script>

<style scoped>
.yahoo-dashboard {
  max-width: 1280px;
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
  background: #6d28d9;
  border-color: #6d28d9;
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
  background: #f5f3ff;
  border: 1px solid #ddd6fe;
  color: #5b21b6;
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
  background: #7c3aed;
  border-color: #7c3aed;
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