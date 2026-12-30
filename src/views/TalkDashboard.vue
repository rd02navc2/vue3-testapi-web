<!-- src/views/TalkDashboard.vue -->
<template>
  <div class="talk-dashboard">
    <header class="topbar">
      <div>
        <h1>對話系統整合測試 Dashboard (Talk)</h1>
        <p class="subtitle">
          sendAIMessage / sendLineMessage / sendRevenueImage 共 3 支 API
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

    <!-- Authorization 設定列 -->
    <section class="panel auth-bar">
      <div class="auth-grid">
        <label>
          Authorization Token / MD5
          <input
            v-model.trim="authToken"
            type="text"
            placeholder="Bearer <md5> 或直接輸入 32 位 MD5"
            @change="onSaveAuth"
          />
        </label>
        <div class="auth-actions">
          <button type="button" class="btn" @click="fillDefaultMd5">
            填入預設 MD5 (regalscan:abcd@1234)
          </button>
          <button type="button" class="btn" @click="onSaveAuth">儲存 Token</button>
        </div>
      </div>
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

    <!-- Tab 1: sendAIMessage -->
    <section v-if="activeTab === 'AI 對話訊息'" class="panel">
      <h2>AI 對話訊息（sendAIMessage）</h2>
      <div class="form-grid">
        <label class="full">
          訊息內容 (message)
          <textarea v-model="ai.message" rows="3" placeholder="輸入要傳送給 AI 的問題"></textarea>
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runSendAIMessage">
          sendAIMessage
        </button>
      </div>
    </section>

    <!-- Tab 2: sendLineMessage -->
    <section v-if="activeTab === 'LINE 訊息推播'" class="panel">
      <h2>LINE 訊息推播（sendLineMessage）</h2>
      <div class="form-grid">
        <label>
          Access Token / 參數 (accessToken)
          <input v-model.trim="line.accessToken" type="text" />
        </label>
        <label class="full">
          訊息內容 (message)
          <textarea v-model="line.message" rows="3" placeholder="輸入推播文字"></textarea>
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runSendLineMessage">
          sendLineMessage
        </button>
      </div>
    </section>

    <!-- Tab 3: sendRevenueImage -->
    <section v-if="activeTab === '營收圖檔推播'" class="panel">
      <h2>營收圖檔推播（sendRevenueImage）</h2>
      <div class="form-grid">
        <label>
          營業日期 (fromDate)
          <input v-model.trim="revenue.fromDate" type="text" placeholder="2026-12-30" />
        </label>
        <label>
          檔案名稱 (fileName)
          <input v-model.trim="revenue.fileName" type="text" placeholder="revenue_20261230.png" />
        </label>
        <label>
          報表類型 (reportType)
          <select v-model="revenue.reportType">
            <option value="A">A - 永和營業報表預派</option>
            <option value="B">B - 永和營業報表</option>
            <option value="C">C - 影城營業報表</option>
            <option value="D">D - 每日打烊業績快報</option>
          </select>
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runSendRevenueImage">
          sendRevenueImage
        </button>
      </div>
    </section>

    <!-- Mock 推播紀錄快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 推播與對話紀錄快照</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>時間</th>
              <th>類型</th>
              <th>摘要</th>
              <th>狀態</th>
              <th>內容</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in snapshot" :key="item.id">
              <td>{{ item.time }}</td>
              <td>{{ item.type }}</td>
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
  computeMd5,
  getMockTalkSnapshot,
  getSavedAuth,
  getUseMock,
  setSavedAuth,
  setUseMock,
  talkSendAIMessage,
  talkSendLineMessage,
  talkSendRevenueImage
} from '../api/talkApi.js';

const tabs = ['AI 對話訊息', 'LINE 訊息推播', '營收圖檔推播'];
const activeTab = ref('AI 對話訊息');
const useMock = ref(getUseMock());
const authToken = ref(getSavedAuth() || computeMd5('regalscan:abcd@1234'));
const busy = ref(false);
const logs = ref([]);
const snapshot = ref([]);

const ai = reactive({
  message: '請彙整今日各館營收重點'
});

const line = reactive({
  accessToken: 'TEST_TOKEN',
  message: '測試 LINE 訊息推播'
});

const revenue = reactive({
  fromDate: '2026-12-30',
  fileName: 'revenue_20261230.png',
  reportType: 'B'
});

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  snapshot.value = getMockTalkSnapshot();
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  if (useMock.value) refreshSnapshot();
}

function fillDefaultMd5() {
  authToken.value = computeMd5('regalscan:abcd@1234');
  setSavedAuth(authToken.value);
  showBanner('info', '已填入預設 MD5 驗證字串');
}

function onSaveAuth() {
  setSavedAuth(authToken.value);
  showBanner('info', '已更新 Authorization Token');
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

const runSendAIMessage = () =>
  execApi('talk/sendAIMessage', () =>
    talkSendAIMessage({ message: ai.message }, authToken.value)
  );

const runSendLineMessage = () =>
  execApi('talk/sendLineMessage', () =>
    talkSendLineMessage(
      { accessToken: line.accessToken, message: line.message },
      authToken.value
    )
  );

const runSendRevenueImage = () =>
  execApi('talk/sendRevenueImage', () =>
    talkSendRevenueImage(
      {
        fromDate: revenue.fromDate,
        fileName: revenue.fileName,
        reportType: revenue.reportType
      },
      authToken.value
    )
  );

onMounted(() => {
  useMock.value = getUseMock();
  if (!getSavedAuth()) {
    setSavedAuth(authToken.value);
  }
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.talk-dashboard {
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

.auth-grid {
  display: flex;
  gap: 12px;
  align-items: flex-end;
  flex-wrap: wrap;
}

.auth-grid label {
  flex: 1 1 320px;
}

.auth-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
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

.form-grid .full {
  grid-column: 1 / -1;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #374151;
}

input,
textarea,
select {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
  font-family: inherit;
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