<template>
  <div class="bi-report-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>營業業績分析報表產生 (BIReport)</h2>
          <p class="sub">產生樓層部類、交易筆單價、毛利狀況與各櫃業績分析 Excel 並支援即時下載</p>
        </div>
      </header>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <section class="card">
        <h3>報表類型與查詢條件</h3>

        <div class="tab-bar">
          <button
            v-for="tab in reportTabs"
            :key="tab.key"
            type="button"
            :class="['tab-btn', { active: activeTab === tab.key }]"
            @click="activeTab = tab.key"
          >
            {{ tab.label }}
          </button>
        </div>

        <form class="form-grid" @submit.prevent="handleGenerate">
          <div class="field">
            <label>
              {{ isCounterReport ? '起始銷售日期 (sale_s_date) *' : '基準銷售日期 (sale_s_date) *' }}
            </label>
            <input v-model="form.sale_s_date" type="date" required />
          </div>

          <div v-if="isCounterReport" class="field">
            <label>結束銷售日期 (sale_e_date)</label>
            <input v-model="form.sale_e_date" type="date" :min="form.sale_s_date" />
          </div>

          <div class="field">
            <label>查詢樓層 (search_floor)</label>
            <select v-model="form.search_floor">
              <option value="All">All (全部樓層)</option>
              <option value="1F">1F</option>
              <option value="2F">2F</option>
              <option value="3F">3F</option>
              <option value="4F">4F</option>
              <option value="5F">5F</option>
              <option value="B1">B1</option>
              <option value="B2">B2</option>
            </select>
          </div>

          <div v-if="isCounterReport" class="field">
            <label>對比日期模式 (isContrast)</label>
            <select v-model="form.isContrast">
              <option value="false">系統自動抓對比日 (false)</option>
              <option value="true">手動指定對比起始日 (true)</option>
            </select>
          </div>

          <div v-if="isCounterReport" class="field">
            <label>對比起始日期 (cont_sale_s_date)</label>
            <input
              v-model="form.cont_sale_s_date"
              type="date"
              :disabled="form.isContrast !== 'true'"
            />
          </div>

          <div class="actions full-row">
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '報表產生中...' : `產生「${currentTab.label}」Excel` }}
            </button>
            <button
              type="button"
              class="btn btn-success"
              :disabled="submitting"
              @click="handleGenerateAndDownload"
            >
              產生並立即下載
            </button>
            <button type="button" class="btn btn-outline" :disabled="submitting" @click="resetForm">
              重設條件
            </button>
          </div>
        </form>

        <div v-if="latestResult.url" class="result-box">
          <div class="result-title">最近產生結果 — {{ latestResult.reportLabel }}</div>
          <div class="result-row">
            <span class="label">伺服器檔案路徑 (Url)：</span>
            <code class="mono">{{ latestResult.url }}</code>
            <button
              type="button"
              class="btn btn-sm btn-success"
              :disabled="downloadingUrl === latestResult.url"
              @click="handleDownload(latestResult.url)"
            >
              {{ downloadingUrl === latestResult.url ? '下載中...' : '下載 Excel' }}
            </button>
            <button type="button" class="btn btn-sm btn-outline" @click="copyText(latestResult.url)">
              複製路徑
            </button>
          </div>
          <div class="result-meta">
            <span>日期條件：{{ latestResult.dateSummary }}</span>
            <span>樓層：{{ latestResult.searchFloor }}</span>
            <span>產生時間：{{ latestResult.createdAt }}</span>
          </div>
        </div>
      </section>

      <section class="card">
        <h3>本次工作階段報表紀錄</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>產生時間</th>
                <th>報表類型</th>
                <th>日期條件</th>
                <th>樓層</th>
                <th>檔案路徑 (Url)</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="historyList.length === 0">
                <td colspan="6" class="empty-td">尚無報表產生紀錄</td>
              </tr>
              <tr v-for="item in historyList" :key="item.id">
                <td>{{ item.createdAt }}</td>
                <td>{{ item.reportLabel }}</td>
                <td>{{ item.dateSummary }}</td>
                <td>{{ item.searchFloor }}</td>
                <td class="mono path-cell">{{ item.url }}</td>
                <td class="op-cell">
                  <button
                    type="button"
                    class="btn btn-sm btn-success"
                    :disabled="downloadingUrl === item.url"
                    @click="handleDownload(item.url)"
                  >
                    下載
                  </button>
                  <button type="button" class="btn btn-sm btn-outline" @click="copyText(item.url)">
                    複製
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { biReportApi } from '@/api/biReportApi';

const reportTabs = [
  {
    key: 'saleAnalysis',
    label: '樓層部類業績分析',
    apiFn: biReportApi.genSaleAnalysisExcel,
  },
  {
    key: 'saleRecord',
    label: '交易筆單價分析',
    apiFn: biReportApi.genSaleRecordAnalysisExcel,
  },
  {
    key: 'grossProfit',
    label: '毛利狀況分析',
    apiFn: biReportApi.genGrossProfitExcel,
  },
  {
    key: 'saleCounter',
    label: '各櫃業績分析',
    apiFn: biReportApi.genSaleCounterAnalysisExcel,
  },
];

const todayStr = new Date().toISOString().slice(0, 10);

function getLastYearDate(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

const activeTab = ref('saleAnalysis');
const currentTab = computed(
  () => reportTabs.find((t) => t.key === activeTab.value) || reportTabs[0]
);
const isCounterReport = computed(() => activeTab.value === 'saleCounter');

const submitting = ref(false);
const downloadingUrl = ref('');
const feedback = reactive({ ok: true, msg: '' });

const form = reactive({
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  search_floor: 'All',
  isContrast: 'false',
  cont_sale_s_date: getLastYearDate(todayStr),
});

const latestResult = reactive({
  reportLabel: '',
  url: '',
  dateSummary: '',
  searchFloor: '',
  createdAt: '',
});

const historyList = ref([]);

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function resetForm() {
  form.sale_s_date = todayStr;
  form.sale_e_date = todayStr;
  form.search_floor = 'All';
  form.isContrast = 'false';
  form.cont_sale_s_date = getLastYearDate(todayStr);
  setFeedback(true, '');
}

function buildPayload() {
  const payload = {
    sale_s_date: form.sale_s_date,
    search_floor: form.search_floor,
    isContrast: form.isContrast,
  };

  if (isCounterReport.value) {
    payload.sale_e_date = form.sale_e_date || form.sale_s_date;
    if (form.isContrast === 'true' && form.cont_sale_s_date) {
      payload.cont_sale_s_date = form.cont_sale_s_date;
    }
  }

  return payload;
}

function formatDateSummary(payload) {
  if (isCounterReport.value && payload.sale_e_date && payload.sale_e_date !== payload.sale_s_date) {
    return `${payload.sale_s_date} ~ ${payload.sale_e_date}`;
  }
  return payload.sale_s_date;
}

async function executeGenerate() {
  if (!form.sale_s_date) {
    setFeedback(false, '請選擇銷售日期 (sale_s_date)');
    return null;
  }
  if (isCounterReport.value && form.sale_e_date && form.sale_e_date < form.sale_s_date) {
    setFeedback(false, '結束銷售日期不可早於起始銷售日期');
    return null;
  }

  submitting.value = true;
  setFeedback(true, '');

  try {
    const payload = buildPayload();
    const res = await currentTab.value.apiFn(payload);
    const fileUrl = res.Url || '';
    const nowTime = new Date().toLocaleTimeString('zh-TW', { hour12: false });
    const dateSummary = formatDateSummary(payload);

    latestResult.reportLabel = currentTab.value.label;
    latestResult.url = fileUrl;
    latestResult.dateSummary = dateSummary;
    latestResult.searchFloor = payload.search_floor || 'All';
    latestResult.createdAt = nowTime;

    historyList.value.unshift({
      id: `${Date.now()}-${activeTab.value}`,
      createdAt: nowTime,
      reportLabel: currentTab.value.label,
      dateSummary,
      searchFloor: payload.search_floor || 'All',
      url: fileUrl,
    });

    setFeedback(true, `已產生「${currentTab.value.label}」Excel 報表`);
    return fileUrl;
  } catch (err) {
    setFeedback(false, err.message);
    return null;
  } finally {
    submitting.value = false;
  }
}

async function handleGenerate() {
  await executeGenerate();
}

async function handleGenerateAndDownload() {
  const fileUrl = await executeGenerate();
  if (fileUrl) {
    await handleDownload(fileUrl);
  }
}

async function handleDownload(fileUrl) {
  if (!fileUrl) return;
  downloadingUrl.value = fileUrl;
  try {
    await biReportApi.downloadExcel(fileUrl);
  } catch (err) {
    setFeedback(false, `下載失敗：${err.message}`);
  } finally {
    downloadingUrl.value = '';
  }
}

async function copyText(text) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    setFeedback(true, '已複製檔案路徑至剪貼簿');
  } catch {
    setFeedback(false, '無法自動複製，請手動選取路徑');
  }
}
</script>

<style scoped>
.bi-report-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1180px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.page-header {
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.page-header h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 13px;
}
.alert-ok {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}
.alert-err {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.card {
  background: #fff;
  padding: 20px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.card h3 {
  margin: 0 0 14px;
  font-size: 16px;
}
.tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
}
.tab-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  color: #374151;
  border-radius: 6px;
  padding: 7px 14px;
  font-size: 13px;
  cursor: pointer;
}
.tab-btn.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input,
.field select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 8px 10px;
  font-size: 13px;
  background: #fff;
}
.field input:disabled {
  background: #f3f4f6;
  color: #9ca3af;
}
.full-row {
  grid-column: 1 / -1;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 4px;
}
.result-box {
  margin-top: 18px;
  padding: 14px 16px;
  border-radius: 6px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.result-title {
  font-size: 13px;
  font-weight: 700;
  color: #065f46;
}
.result-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 13px;
}
.result-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 12px;
  color: #374151;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.path-cell {
  max-width: 340px;
  word-break: break-all;
}
.op-cell {
  display: flex;
  gap: 6px;
  white-space: nowrap;
}
.table-wrap {
  overflow-x: auto;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th,
.data-table td {
  padding: 9px 10px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
  white-space: nowrap;
}
.empty-td {
  text-align: center !important;
  padding: 24px !important;
  color: #9ca3af;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 16px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-success {
  background: #059669;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>