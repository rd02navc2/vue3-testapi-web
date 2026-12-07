<template>
  <div class="mail-report-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>派報業績分析報表產生 (BIMailReport)</h2>
          <p class="sub">產生樓層、營業部門與部類派報業績分析 Excel 檔案</p>
        </div>
      </header>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <section class="card">
        <h3>報表類型與參數設定</h3>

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

        <form class="form-grid" @submit.prevent="handleGenerateCurrent">
          <div class="field">
            <label>基準銷售日期 (sale_s_date) *</label>
            <input v-model="form.sale_s_date" type="date" required />
          </div>

          <div class="field">
            <label>查詢樓層 (search_floor)</label>
            <select v-model="form.search_floor">
              <option value="">全部 (預設空字串)</option>
              <option value="All">All</option>
              <option value="1F">1F</option>
              <option value="2F">2F</option>
              <option value="3F">3F</option>
              <option value="4F">4F</option>
              <option value="5F">5F</option>
              <option value="B1">B1</option>
              <option value="B2">B2</option>
            </select>
          </div>

          <div class="field">
            <label>對比日期模式 (isContrast)</label>
            <select v-model="form.isContrast">
              <option value="false">自動計算去年同期 (false)</option>
              <option value="true">手動指定對比日期 (true)</option>
            </select>
          </div>

          <div class="field">
            <label>對比銷售日期 (cont_sale_s_date)</label>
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
              @click="handleGenerateAll"
            >
              一次產生全部三份報表
            </button>
            <button type="button" class="btn btn-outline" :disabled="submitting" @click="resetForm">
              重設條件
            </button>
          </div>
        </form>

        <div v-if="latestResult.url" class="result-box">
          <div class="result-title">最近產生結果 — {{ latestResult.reportLabel }}</div>
          <div class="result-row">
            <span class="label">檔案路徑 (Url)：</span>
            <code class="mono">{{ latestResult.url }}</code>
            <button type="button" class="btn btn-sm btn-outline" @click="copyText(latestResult.url)">
              複製路徑
            </button>
          </div>
          <div class="result-meta">
            <span>基準日期：{{ latestResult.saleSDate }}</span>
            <span>樓層：{{ latestResult.searchFloor || '未指定' }}</span>
            <span>對比模式：{{ latestResult.isContrast === 'true' ? '手動指定' : '自動去年同期' }}</span>
            <span>產生時間：{{ latestResult.createdAt }}</span>
          </div>
        </div>
      </section>

      <section class="card">
        <h3>本次工作階段產生紀錄</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>產生時間</th>
                <th>報表類型</th>
                <th>基準日期</th>
                <th>樓層</th>
                <th>對比日期</th>
                <th>檔案路徑 (Url)</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="historyList.length === 0">
                <td colspan="7" class="empty-td">尚無報表產生紀錄</td>
              </tr>
              <tr v-for="item in historyList" :key="item.id">
                <td>{{ item.createdAt }}</td>
                <td>{{ item.reportLabel }}</td>
                <td>{{ item.saleSDate }}</td>
                <td>{{ item.searchFloor || '-' }}</td>
                <td>{{ item.isContrast === 'true' ? item.contSaleSDate || '-' : '自動去年同期' }}</td>
                <td class="mono path-cell">{{ item.url }}</td>
                <td>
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
import { biMailReportApi } from '@/api/biMailReportApi';

const reportTabs = [
  {
    key: 'floor',
    label: '派報-樓層業績分析',
    apiFn: biMailReportApi.genMailFloorAnalysisExcel,
  },
  {
    key: 'sales',
    label: '派報-營業部門業績分析',
    apiFn: biMailReportApi.genMailSalesAnalysisExcel,
  },
  {
    key: 'dept',
    label: '派報-部類業績分析',
    apiFn: biMailReportApi.genMailDeptAnalysisExcel,
  },
];

const todayStr = new Date().toISOString().slice(0, 10);

function getLastYearDate(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

const activeTab = ref('floor');
const currentTab = computed(
  () => reportTabs.find((t) => t.key === activeTab.value) || reportTabs[0]
);

const submitting = ref(false);
const feedback = reactive({ ok: true, msg: '' });

const form = reactive({
  sale_s_date: todayStr,
  search_floor: '',
  isContrast: 'false',
  cont_sale_s_date: getLastYearDate(todayStr),
});

const latestResult = reactive({
  reportLabel: '',
  url: '',
  saleSDate: '',
  searchFloor: '',
  isContrast: 'false',
  createdAt: '',
});

const historyList = ref([]);

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function resetForm() {
  form.sale_s_date = todayStr;
  form.search_floor = '';
  form.isContrast = 'false';
  form.cont_sale_s_date = getLastYearDate(todayStr);
  setFeedback(true, '');
}

function buildPayload() {
  const fallbackCont = form.cont_sale_s_date || form.sale_s_date;
  return {
    sale_s_date: form.sale_s_date,
    search_floor: form.search_floor,
    isContrast: form.isContrast,
    // genMailSalesAnalysisExcel / genMailDeptAnalysisExcel 會直接讀取 cont_sale_s_date，確保永遠帶有效日期字串
    cont_sale_s_date: form.isContrast === 'true' ? fallbackCont : getLastYearDate(form.sale_s_date),
  };
}

async function generateByTab(tab, payload) {
  const res = await tab.apiFn(payload);
  const nowTime = new Date().toLocaleTimeString('zh-TW', { hour12: false });
  const fileUrl = res.Url || '';

  latestResult.reportLabel = tab.label;
  latestResult.url = fileUrl;
  latestResult.saleSDate = payload.sale_s_date;
  latestResult.searchFloor = payload.search_floor;
  latestResult.isContrast = payload.isContrast;
  latestResult.createdAt = nowTime;

  historyList.value.unshift({
    id: `${Date.now()}-${tab.key}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: nowTime,
    reportLabel: tab.label,
    saleSDate: payload.sale_s_date,
    searchFloor: payload.search_floor,
    isContrast: payload.isContrast,
    contSaleSDate: payload.cont_sale_s_date,
    url: fileUrl,
  });

  return fileUrl;
}

async function handleGenerateCurrent() {
  if (!form.sale_s_date) {
    setFeedback(false, '請選擇基準銷售日期 (sale_s_date)');
    return;
  }

  submitting.value = true;
  setFeedback(true, '');

  try {
    const payload = buildPayload();
    const fileUrl = await generateByTab(currentTab.value, payload);
    setFeedback(true, `已產生「${currentTab.value.label}」：${fileUrl}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
  }
}

async function handleGenerateAll() {
  if (!form.sale_s_date) {
    setFeedback(false, '請選擇基準銷售日期 (sale_s_date)');
    return;
  }

  submitting.value = true;
  setFeedback(true, '');

  try {
    const payload = buildPayload();
    for (const tab of reportTabs) {
      await generateByTab(tab, payload);
    }
    setFeedback(true, '已依序產生「樓層、營業部門、部類」三份派報分析 Excel 報表');
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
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
.mail-report-page {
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