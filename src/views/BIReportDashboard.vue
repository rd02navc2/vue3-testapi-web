<template>
  <div class="bi-report-dashboard">
    <header class="topbar">
      <div>
        <h1>BI 報表匯出與下載 Dashboard</h1>
        <p class="sub">對應 BIReportController：4 支 Excel 產生 + 1 支檔案下載</p>
      </div>
      <label class="mock-toggle">
        <input
          type="checkbox"
          :checked="useMock"
          @change="handleMockToggle($event.target.checked)"
        />
        <span>Mock 模式：<strong>{{ useMock ? 'ON' : 'OFF' }}</strong></span>
      </label>
    </header>

    <section class="filters">
      <label>
        <span>起始日期 (sale_s_date)</span>
        <input v-model="form.sale_s_date" type="date" />
      </label>
      <label>
        <span>結束日期 (sale_e_date)</span>
        <input v-model="form.sale_e_date" type="date" />
      </label>
      <label>
        <span>樓層 (search_floor)</span>
        <select v-model="form.search_floor">
          <option value="All">All</option>
          <option value="B2">B2</option>
          <option value="B1">B1</option>
          <option value="1F">1F</option>
          <option value="2F">2F</option>
          <option value="3F">3F</option>
          <option value="4F">4F</option>
          <option value="5F">5F</option>
        </select>
      </label>
      <label>
        <span>同期比對 (isContrast)</span>
        <select v-model="form.isContrast">
          <option value="false">false</option>
          <option value="true">true</option>
        </select>
      </label>
      <label>
        <span>同期起日 (cont_sale_s_date)</span>
        <input
          v-model="form.cont_sale_s_date"
          type="date"
          :disabled="form.isContrast !== 'true'"
        />
      </label>
      <div class="btn-group">
        <button class="btn primary" :disabled="batchRunning" @click="runAllReports">
          {{ batchRunning ? '批次產生中...' : '一鍵產生全部 4 份' }}
        </button>
      </div>
    </section>

    <section class="api-grid">
      <article v-for="item in apiCards" :key="item.key" class="api-card">
        <div class="card-head">
          <h3>{{ item.title }}</h3>
          <code>{{ item.path }}</code>
        </div>
        <div class="card-actions">
          <button
            class="btn"
            :disabled="loading[item.key]"
            @click="runSingleReport(item.key)"
          >
            {{ loading[item.key] ? '產生中...' : '產生 Excel' }}
          </button>
          <button
            class="btn success"
            :disabled="!results[item.key]?.Url || loading.download"
            @click="runDownload(results[item.key]?.Url, item.key)"
          >
            下載
          </button>
        </div>
        <div v-if="results[item.key]" class="card-meta">
          <div>Success: <strong>{{ results[item.key].Success }}</strong></div>
          <div class="mono">Url: {{ results[item.key].Url || '-' }}</div>
          <div v-if="results[item.key].ErrorMessage" class="err">
            {{ results[item.key].ErrorMessage }}
          </div>
        </div>
      </article>
    </section>

    <section class="panel">
      <h2>手動下載測試（GET /BIReport/download）</h2>
      <div class="download-bar">
        <input
          v-model="downloadPath"
          type="text"
          placeholder="貼上後端回傳的 Url 路徑"
        />
        <button
          class="btn success"
          :disabled="loading.download"
          @click="runDownload(downloadPath, 'manual')"
        >
          {{ loading.download ? '下載中...' : '執行下載' }}
        </button>
      </div>
    </section>

    <section class="panel">
      <h2>執行紀錄</h2>
      <table v-if="logs.length" class="log-table">
        <thead>
          <tr>
            <th>時間</th>
            <th>API</th>
            <th>模式</th>
            <th>狀態</th>
            <th>Url</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in logs" :key="idx">
            <td>{{ row.time }}</td>
            <td>{{ row.api }}</td>
            <td>{{ row.mock ? 'Mock' : 'API' }}</td>
            <td>{{ row.success }}</td>
            <td class="mono">{{ row.url }}</td>
            <td>
              <button
                class="btn sm"
                :disabled="!row.url || loading.download"
                @click="runDownload(row.url, row.api)"
              >
                下載
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="muted">尚無紀錄</p>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import {
  downloadBIReportExcel,
  genGrossProfitExcel,
  genSaleAnalysisExcel,
  genSaleCounterAnalysisExcel,
  genSaleRecordAnalysisExcel,
  getBiReportMockEnabled,
  setBiReportMockEnabled,
  triggerBrowserDownload,
} from '../api/biReportApi.js';

const today = new Date().toISOString().slice(0, 10);

const useMock = ref(getBiReportMockEnabled());
const batchRunning = ref(false);
const downloadPath = ref('');
const logs = ref([]);

const form = reactive({
  sale_s_date: today,
  sale_e_date: today,
  search_floor: 'All',
  isContrast: 'false',
  cont_sale_s_date: '',
});

const loading = reactive({
  saleAnalysis: false,
  saleRecord: false,
  grossProfit: false,
  saleCounter: false,
  download: false,
});

const results = reactive({
  saleAnalysis: null,
  saleRecord: null,
  grossProfit: null,
  saleCounter: null,
});

const apiCards = [
  {
    key: 'saleAnalysis',
    title: '樓層部類業績分析',
    path: 'GET /BIReport/genSaleAnalysisExcel',
    call: (p, opts) => genSaleAnalysisExcel(p, opts),
  },
  {
    key: 'saleRecord',
    title: '交易筆單價分析',
    path: 'GET /BIReport/genSaleRecordAnalysisExcel',
    call: (p, opts) => genSaleRecordAnalysisExcel(p, opts),
  },
  {
    key: 'grossProfit',
    title: '毛利狀況分析',
    path: 'GET /BIReport/genGrossProfitExcel',
    call: (p, opts) => genGrossProfitExcel(p, opts),
  },
  {
    key: 'saleCounter',
    title: '各櫃業績分析',
    path: 'GET /BIReport/genSaleCounterAnalysisExcel',
    call: (p, opts) => genSaleCounterAnalysisExcel(p, opts),
  },
];

function handleMockToggle(checked) {
  useMock.value = setBiReportMockEnabled(checked);
}

function pushLog(api, mock, success, url) {
  logs.value.unshift({
    time: new Date().toLocaleTimeString(),
    api,
    mock: Boolean(mock),
    success: success || 'N',
    url: url || '',
  });
}

async function runSingleReport(key) {
  const card = apiCards.find((c) => c.key === key);
  if (!card) return;

  loading[key] = true;
  try {
    const res = await card.call({ ...form }, { useMock: useMock.value });
    results[key] = res;
    if (res?.Url) {
      downloadPath.value = res.Url;
    }
    pushLog(card.path, res?.mock ?? useMock.value, res?.Success, res?.Url);
  } catch (err) {
    const errObj = {
      Success: 'N',
      Url: '',
      ErrorMessage: err?.message || '呼叫失敗',
    };
    results[key] = errObj;
    pushLog(card.path, useMock.value, 'N', '');
  } finally {
    loading[key] = false;
  }
}

async function runAllReports() {
  batchRunning.value = true;
  try {
    for (const card of apiCards) {
      await runSingleReport(card.key);
    }
  } finally {
    batchRunning.value = false;
  }
}

async function runDownload(url, label) {
  if (!url) return;
  loading.download = true;
  try {
    const { blob, filename, mock } = await downloadBIReportExcel(
      url,
      { ...form },
      { useMock: useMock.value }
    );
    triggerBrowserDownload(blob, filename);
    pushLog(`GET /BIReport/download (${label})`, mock, 'Y', url);
  } catch (err) {
    pushLog(`GET /BIReport/download (${label})`, useMock.value, 'N', url);
  } finally {
    loading.download = false;
  }
}
</script>

<style scoped>
.bi-report-dashboard { padding: 20px; font-family: system-ui, sans-serif; color: #1f2937; }
.topbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
.sub { margin: 4px 0 0; color: #6b7280; font-size: 13px; }
.mock-toggle { display: flex; align-items: center; gap: 8px; background: #f3f4f6; padding: 8px 12px; border-radius: 8px; cursor: pointer; }
.filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; background: #f9fafb; border: 1px solid #e5e7eb; padding: 14px; border-radius: 8px; margin-bottom: 16px; }
.filters label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; }
.filters input, .filters select { padding: 6px 8px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; }
.btn-group { display: flex; align-items: flex-end; }
.api-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; margin-bottom: 16px; }
.api-card, .panel { border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px; background: #fff; margin-bottom: 14px; }
.card-head h3 { margin: 0 0 4px; font-size: 15px; }
.card-head code { font-size: 11px; color: #4b5563; }
.card-actions { display: flex; gap: 8px; margin-top: 10px; }
.card-meta { margin-top: 10px; font-size: 12px; background: #f9fafb; padding: 8px; border-radius: 6px; }
.download-bar { display: flex; gap: 8px; }
.download-bar input { flex: 1; padding: 8px; border: 1px solid #d1d5db; border-radius: 6px; }
.log-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.log-table th, .log-table td { border-bottom: 1px solid #e5e7eb; padding: 8px; text-align: left; }
.mono { font-family: monospace; word-break: break-all; }
.btn { padding: 6px 12px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; cursor: pointer; }
.btn.primary { background: #2563eb; border-color: #2563eb; color: #fff; }
.btn.success { background: #059669; border-color: #059669; color: #fff; }
.btn.sm { padding: 4px 8px; font-size: 12px; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.err { color: #dc2626; }
.muted { color: #6b7280; font-size: 13px; }
</style>