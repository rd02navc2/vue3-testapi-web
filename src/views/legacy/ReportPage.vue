<template>
  <div class="report-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>報表產出與下載中心 (Report)</h2>
          <p class="sub">產生 HR 打卡/加班、預算、資產與個人資產 Excel 報表，檢視功能權限樹並下載檔案</p>
        </div>
      </header>

      <nav class="tabs">
        <button :class="['tab-btn', { active: activeTab === 'hr' }]" @click="switchTab('hr')">
          HR 打卡 / 加班報表
        </button>
        <button :class="['tab-btn', { active: activeTab === 'assetBudget' }]" @click="switchTab('assetBudget')">
          預算與資產報表
        </button>
        <button :class="['tab-btn', { active: activeTab === 'funcTree' }]" @click="switchTab('funcTree')">
          功能權限樹 (getUserFunction)
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 1. HR 打卡 / 加班報表 -->
      <section v-if="activeTab === 'hr'" class="card">
        <h3>HR 打卡與加班 Excel 報表</h3>
        <form class="form-grid" @submit.prevent="handleGenHrReport">
          <div class="field">
            <label>報表類型</label>
            <select v-model="hrForm.type">
              <option value="off">休假出勤 / 未打卡 (genOffPunchExcel)</option>
              <option value="unpair">上下班刷卡不成對 (genUnpairExcel)</option>
              <option value="overtime">加班異常 > 13.5 小時 (genOvertimeExcel)</option>
            </select>
          </div>
          <div class="field">
            <label>查詢起日 (sale_s_date)</label>
            <input v-model="hrForm.sale_s_date" type="date" required />
          </div>
          <div class="field">
            <label>查詢迄日 (sale_e_date)</label>
            <input v-model="hrForm.sale_e_date" type="date" required />
          </div>
          <div class="field">
            <label>排序欄位 / 方向 (sidx / sord)</label>
            <div class="inline-pair">
              <input v-model.trim="hrForm.sidx" type="text" placeholder="date" />
              <select v-model="hrForm.sord">
                <option value="ASC">ASC</option>
                <option value="DESC">DESC</option>
              </select>
            </div>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '產生中...' : '產生 HR Excel 報表' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 2. 預算與資產報表 -->
      <section v-else-if="activeTab === 'assetBudget'" class="card">
        <div class="card-head">
          <h3>預算、資產盤點與個人資產 Excel 報表</h3>
          <button type="button" class="btn btn-sm btn-outline" @click="fillSampleRows">
            填入範例明細 JSON
          </button>
        </div>

        <form class="form-grid" @submit.prevent="handleGenAssetOrBudget">
          <div class="field">
            <label>報表種類</label>
            <select v-model="abForm.type">
              <option value="budget">預算報表 (genBudgetExcel)</option>
              <option value="asset">資產盤點報表 (genAssetExcel)</option>
              <option value="staffJson">個人資產設備 - JSON (genStaffAssetExcelJson)</option>
              <option value="staffForm">個人資產設備 - Form (genStaffAssetExcel)</option>
            </select>
          </div>

          <div v-if="abForm.type === 'budget'" class="field">
            <label>預算月份 (b_month)</label>
            <input v-model.trim="abForm.b_month" type="text" required placeholder="例如 2026-11" />
          </div>

          <div v-if="abForm.type === 'asset'" class="field">
            <label>盤點日期 (inventory_date)</label>
            <input v-model="abForm.inventory_date" type="date" required />
          </div>

          <div class="field span-2">
            <label>明細資料陣列 (select_data JSON Array) *</label>
            <textarea
              v-model="abForm.selectDataJson"
              rows="5"
              required
              placeholder='[{"item":"範例項目","amount":1000}]'
            ></textarea>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '產生中...' : '產生 Excel 報表' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 3. 功能權限樹查詢 -->
      <section v-else class="card">
        <div class="card-head">
          <h3>登入者功能選單樹 (getUserFunction)</h3>
          <button type="button" class="btn btn-primary" :disabled="loading" @click="fetchUserFunction">
            {{ loading ? '查詢中...' : '查詢功能選單' }}
          </button>
        </div>
        <pre class="json-box">{{ functionTreeJson }}</pre>
      </section>

      <!-- 報表產出紀錄與檔案下載區 -->
      <section class="card">
        <h3>報表產出紀錄與檔案下載 (GET /download)</h3>

        <form class="filter-bar" @submit.prevent="handleManualDownload">
          <div class="field grow">
            <label>檔案參數 (filename，可填相對路徑如 StaffAsset/xxx.xlsx 或完整路徑)</label>
            <input
              v-model.trim="downloadPath"
              type="text"
              placeholder="輸入檔名或路徑後點擊下載..."
            />
          </div>
          <button type="submit" class="btn btn-success" :disabled="downloading || !downloadPath">
            {{ downloading ? '下載中...' : '下載檔案' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>產生時間</th>
                <th>報表名稱</th>
                <th>回傳路徑 / 檔名 (Url)</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="exportHistory.length === 0">
                <td colspan="4" class="empty-td">尚無本次產出的報表檔案</td>
              </tr>
              <tr v-for="(item, idx) in exportHistory" :key="`${item.url}-${idx}`">
                <td>{{ item.createdAt }}</td>
                <td><span class="tag">{{ item.name }}</span></td>
                <td class="mono">{{ item.url }}</td>
                <td>
                  <button
                    class="btn btn-sm btn-success"
                    :disabled="downloading"
                    @click="triggerDownload(item.url)"
                  >
                    下載 Excel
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
import { ref, reactive } from 'vue';
import { reportApi } from '@/api/reportApi';

const todayStr = new Date().toISOString().slice(0, 10);
const currentMonthStr = todayStr.slice(0, 7);

const activeTab = ref('hr');
const loading = ref(false);
const downloading = ref(false);
const downloadPath = ref('');
const feedback = reactive({ ok: true, msg: '' });
const exportHistory = ref([]);
const functionTreeJson = ref('尚未查詢，請點擊「查詢功能選單」。');

const hrForm = reactive({
  type: 'off',
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  sidx: 'date',
  sord: 'ASC',
});

const abForm = reactive({
  type: 'budget',
  b_month: currentMonthStr,
  inventory_date: todayStr,
  selectDataJson: '[\n  { "name": "測試項目", "amount": 1200 }\n]',
});

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
  if (tab === 'funcTree') {
    fetchUserFunction();
  }
}

function fillSampleRows() {
  abForm.selectDataJson = JSON.stringify(
    [
      { code: 'A001', name: 'POS 設備', qty: 2, amount: 36000 },
      { code: 'A002', name: '條碼掃描器', qty: 4, amount: 12000 },
    ],
    null,
    2
  );
}

function recordExport(name, url) {
  if (!url) return;
  downloadPath.value = url;
  exportHistory.value.unshift({
    name,
    url,
    createdAt: new Date().toLocaleTimeString(),
  });
}

async function handleGenHrReport() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      sale_s_date: hrForm.sale_s_date,
      sale_e_date: hrForm.sale_e_date,
      sidx: hrForm.sidx,
      sord: hrForm.sord,
    };
    let res;
    let label;
    if (hrForm.type === 'off') {
      label = '出勤異常報表';
      res = await reportApi.genOffPunchExcel(payload);
    } else if (hrForm.type === 'unpair') {
      label = '上下班刷卡不成對報表';
      res = await reportApi.genUnpairExcel(payload);
    } else {
      label = '加班異常報表';
      res = await reportApi.genOvertimeExcel(payload);
    }
    recordExport(label, res.Url);
    setFeedback(true, `已產出${label}：${res.Url}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleGenAssetOrBudget() {
  loading.value = true;
  setFeedback(true, '');
  try {
    let parsedRows;
    try {
      parsedRows = JSON.parse(abForm.selectDataJson);
      if (!Array.isArray(parsedRows)) {
        throw new Error('select_data 必須為 JSON 陣列');
      }
    } catch (parseErr) {
      throw new Error(`select_data JSON 格式錯誤：${parseErr.message}`);
    }

    let res;
    let label;
    if (abForm.type === 'budget') {
      label = `${abForm.b_month} 預算報表`;
      res = await reportApi.genBudgetExcel({
        b_month: abForm.b_month,
        select_data: parsedRows,
      });
    } else if (abForm.type === 'asset') {
      label = `${abForm.inventory_date} 資產盤點報表`;
      res = await reportApi.genAssetExcel({
        inventory_date: abForm.inventory_date,
        select_data: parsedRows,
      });
    } else if (abForm.type === 'staffJson') {
      label = '個人資產設備報表 (JSON)';
      res = await reportApi.genStaffAssetExcelJson({
        select_data: parsedRows,
      });
    } else {
      label = '個人資產設備報表 (Form)';
      res = await reportApi.genStaffAssetExcel(parsedRows);
    }

    recordExport(label, res.Url);
    setFeedback(true, `已產出${label}：${res.Url}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function fetchUserFunction() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const res = await reportApi.getUserFunction();
    functionTreeJson.value = JSON.stringify(res.UserFunction ?? res, null, 2);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function triggerDownload(rawPath) {
  if (!rawPath) return;
  downloading.value = true;
  setFeedback(true, '');
  try {
    // 若後端回傳完整路徑且包含 /HR/、/Budget/、/Asset/、/StaffAsset/，可依需求傳入對應相對路徑或完整檔名
    const resp = await reportApi.downloadFile(rawPath);
    const contentType = resp.headers['content-type'] || '';
    const blob = new Blob([resp.data], {
      type: contentType || 'application/octet-stream',
    });
    const parts = String(rawPath).split(/[/\\]/);
    const defaultName = parts[parts.length - 1] || 'report.xlsx';
    const disposition = resp.headers['content-disposition'] || '';
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match ? decodeURIComponent(match[1]) : defaultName;

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
    setFeedback(true, `已開始下載檔案：${filename}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    downloading.value = false;
  }
}

function handleManualDownload() {
  triggerDownload(downloadPath.value);
}
</script>

<style scoped>
.report-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container { max-width: 1280px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
.page-header { background: #fff; padding: 16px 22px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.page-header h2 { margin: 0; font-size: 20px; }
.sub { margin: 4px 0 0; font-size: 13px; color: #6b7280; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tab-btn { background: #fff; border: 1px solid #d1d5db; padding: 9px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500; color: #374151; }
.tab-btn.active { background: #2563eb; color: #fff; border-color: #2563eb; }
.alert { padding: 10px 14px; border-radius: 6px; font-size: 13px; }
.alert-ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.alert-err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.card { background: #fff; padding: 20px 22px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 12px; }
.card h3 { margin: 0 0 12px; font-size: 16px; }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px 18px; }
.field { display: flex; flex-direction: column; gap: 5px; }
.field.grow { flex: 1; min-width: 240px; }
.field.span-2 { grid-column: span 2; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select, .field textarea { border: 1px solid #d1d5db; border-radius: 5px; padding: 8px 10px; font-size: 13px; font-family: inherit; }
.inline-pair { display: flex; gap: 8px; }
.inline-pair input { flex: 1; }
.form-actions { grid-column: span 2; display: flex; justify-content: flex-end; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 14px; }
.json-box { background: #111827; color: #e5e7eb; padding: 14px; border-radius: 6px; font-size: 12px; overflow-x: auto; max-height: 360px; margin: 0; }
.tag { background: #eff6ff; color: #1e40af; padding: 2px 8px; border-radius: 10px; font-size: 12px; font-weight: 600; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12px; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; }
.data-table th { background: #f9fafb; font-weight: 600; white-space: nowrap; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; white-space: nowrap; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 4px 10px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-outline { background: #fff; color: #374151; border: 1px solid #d1d5db; }
@media (max-width: 768px) {
  .form-grid { grid-template-columns: 1fr; }
  .field.span-2, .form-actions { grid-column: span 1; }
}
</style>