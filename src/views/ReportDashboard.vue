<template>
  <div class="report-dashboard">
    <header class="header">
      <div>
        <h2>報表匯出與檔案下載 Dashboard</h2>
        <p class="subtitle">對應 ReportController (/Report/rest/Report) 全部匯出、授權與下載 API</p>
      </div>
      <label class="mock-toggle">
        <input type="checkbox" :checked="useMock" @change="handleToggleMock" />
        <span>{{ useMock ? 'Mock 模式：開啟' : 'Mock 模式：關閉 (真實 API)' }}</span>
      </label>
    </header>

    <div v-if="notice.message" :class="['notice', `notice-${notice.type}`]">
      <span>{{ notice.message }}</span>
      <button type="button" @click="notice.message = ''">×</button>
    </div>

    <!-- 授權功能樹 (getUserFunction) -->
    <section class="card">
      <div class="card-header">
        <h3>使用者授權功能 (getUserFunction)</h3>
        <button class="btn btn-sm" @click="fetchUserFunction">重新載入</button>
      </div>
      <div class="chips">
        <span v-for="fn in userFunctions" :key="fn.id" class="chip">
          {{ fn.name }} ({{ fn.program_name }})
        </span>
      </div>
    </section>

    <!-- HR 三支 Excel 報表 (genOffPunchExcel / genUnpairExcel / genOvertimeExcel) -->
    <section class="card">
      <div class="card-header">
        <h3>HR 出勤 / 未配對 / 加班 Excel 報表</h3>
      </div>
      <div class="form-row">
        <label>
          起始日期 (sale_s_date)
          <input v-model="hrFilter.sale_s_date" type="date" />
        </label>
        <label>
          結束日期 (sale_e_date)
          <input v-model="hrFilter.sale_e_date" type="date" />
        </label>
        <button class="btn btn-primary" @click="handleGen('off')">
          產生出勤異常 Excel (genOffPunchExcel)
        </button>
        <button class="btn btn-warning" @click="handleGen('unpair')">
          產生不成對 Excel (genUnpairExcel)
        </button>
        <button class="btn btn-secondary" @click="handleGen('overtime')">
          產生加班異常 Excel (genOvertimeExcel)
        </button>
      </div>
    </section>

    <!-- 預算與資產 Excel 報表 (genBudgetExcel / genAssetExcel / genStaffAssetExcel) -->
    <div class="grid-3">
      <section class="card">
        <h3>預算 Excel (genBudgetExcel)</h3>
        <label class="block">
          預算月份 (b_month)
          <input v-model="budgetMonth" type="month" />
        </label>
        <button class="btn btn-primary" @click="handleGenBudget">產生預算報表</button>
      </section>

      <section class="card">
        <h3>資產盤點 Excel (genAssetExcel)</h3>
        <label class="block">
          盤點日期 (inventory_date)
          <input v-model="inventoryDate" type="date" />
        </label>
        <button class="btn btn-secondary" @click="handleGenAsset">產生資產盤點報表</button>
      </section>

      <section class="card">
        <h3>個人資產設備 Excel (genStaffAssetExcel)</h3>
        <p class="hint">使用目前人員資產明細產生報表</p>
        <button class="btn btn-dark" @click="handleGenStaffAsset">產生個人資產報表</button>
      </section>
    </div>

    <!-- 檔案下載與產出紀錄 (download) -->
    <section class="card">
      <div class="card-header">
        <h3>報表檔案下載 (download)</h3>
      </div>
      <div class="form-row">
        <input
          v-model.trim="downloadFilename"
          type="text"
          class="wide-input"
          placeholder="例如 HR/HR_OFF_PUNCH_202612221800.xlsx"
        />
        <button class="btn btn-primary" @click="handleDownload(downloadFilename)">
          下載檔案
        </button>
      </div>

      <div class="table-wrap" style="margin-top: 12px;">
        <table class="report-table">
          <thead>
            <tr>
              <th>報表類型</th>
              <th>回傳路徑 / 檔名</th>
              <th>狀態</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="generatedFiles.length === 0">
              <td colspan="4" class="empty">尚未產生報表</td>
            </tr>
            <tr v-for="(item, idx) in generatedFiles" :key="`${item.filename}-${idx}`">
              <td>{{ item.type }}</td>
              <td class="mono">{{ item.url }}</td>
              <td>{{ item.status }}</td>
              <td>
                <button class="btn btn-sm btn-secondary" @click="handleDownload(item.filename)">
                  下載
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getUserFunction,
  genOffPunchExcel,
  genUnpairExcel,
  genOvertimeExcel,
  genBudgetExcel,
  genAssetExcel,
  genStaffAssetExcel,
  downloadReportFile,
  mockBudgetRows,
  mockAssetRows,
  mockStaffAssetRows,
  mockDownloadableFiles
} from '../api/reportApi.js';

const useMock = ref(getUseMock());
const notice = reactive({ type: 'info', message: '' });
const userFunctions = ref([]);

const hrFilter = reactive({
  sale_s_date: '2026-12-01',
  sale_e_date: '2026-12-22'
});

const budgetMonth = ref('2026-12');
const inventoryDate = ref('2026-12-22');
const downloadFilename = ref(mockDownloadableFiles[0].filename);

const generatedFiles = ref(
  mockDownloadableFiles.map((f) => ({
    type: '預設範例',
    url: f.filename,
    filename: f.filename,
    status: '可下載'
  }))
);

function showNotice(message, type = 'info') {
  notice.message = message;
  notice.type = type;
}

function handleToggleMock(e) {
  useMock.value = e.target.checked;
  setUseMock(useMock.value);
  showNotice(useMock.value ? '已切換為 Mock 模式' : '已切換為真實後端 API 模式', 'info');
  fetchUserFunction();
}

async function fetchUserFunction() {
  try {
    const res = await getUserFunction();
    userFunctions.value = Array.isArray(res?.UserFunction) ? res.UserFunction : [];
  } catch (err) {
    showNotice(`取得授權功能失敗: ${err.message}`, 'error');
  }
}

function recordGenerated(type, res, fallbackFolder) {
  if (res?.Success === 'Y') {
    const rawUrl = res.Url || '';
    const filename =
      res.relativePath ||
      (rawUrl.includes('/') ? rawUrl.split('/').slice(-2).join('/') : `${fallbackFolder}/${rawUrl}`);
    downloadFilename.value = filename;
    generatedFiles.value.unshift({
      type,
      url: rawUrl || filename,
      filename,
      status: '已產生'
    });
    showNotice(`${type} 產生成功`, 'info');
  } else {
    showNotice(res?.ErrorMessage || `${type} 產生失敗`, 'error');
  }
}

async function handleGen(kind) {
  if (kind === 'off') {
    const res = await genOffPunchExcel({ ...hrFilter });
    recordGenerated('出勤異常報表', res, 'HR');
  } else if (kind === 'unpair') {
    const res = await genUnpairExcel({ ...hrFilter });
    recordGenerated('未配對打卡報表', res, 'HR');
  } else if (kind === 'overtime') {
    const res = await genOvertimeExcel({ ...hrFilter });
    recordGenerated('加班異常報表', res, 'HR');
  }
}

async function handleGenBudget() {
  const res = await genBudgetExcel({
    b_month: budgetMonth.value,
    select_data: mockBudgetRows
  });
  recordGenerated('預算報表', res, 'Budget');
}

async function handleGenAsset() {
  const res = await genAssetExcel({
    inventory_date: inventoryDate.value,
    select_data: mockAssetRows
  });
  recordGenerated('資產盤點報表', res, 'Asset');
}

async function handleGenStaffAsset() {
  const res = await genStaffAssetExcel({
    select_data: mockStaffAssetRows
  });
  recordGenerated('個人資產設備報表', res, 'StaffAsset');
}

async function handleDownload(filename) {
  const result = await downloadReportFile(filename);
  if (result.ok) {
    showNotice(`已觸發下載：${result.filename}`, 'info');
  } else {
    showNotice(result.error || '下載失敗', 'error');
  }
}

onMounted(() => {
  fetchUserFunction();
});
</script>

<style scoped>
.report-dashboard {
  padding: 20px;
  background: #f8fafc;
  color: #1f2937;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.header h2 { margin: 0; font-size: 22px; }
.subtitle { margin: 4px 0 0; font-size: 13px; color: #6b7280; }

.mock-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  border: 1px solid #cbd5e1;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}

.notice {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 14px;
}

.notice-info { background: #e0f2fe; color: #075985; }
.notice-error { background: #fee2e2; color: #991b1b; }
.notice button { border: none; background: transparent; font-size: 18px; cursor: pointer; }

.card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.card h3 { margin: 0 0 10px; font-size: 16px; }
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.grid-3 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
}

.form-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; }
.block { display: flex; flex-direction: column; gap: 4px; font-size: 12px; margin-bottom: 10px; }
.hint { font-size: 12px; color: #64748b; margin: 0 0 12px; }
.wide-input { min-width: 320px; flex: 1; }

input {
  padding: 6px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  font-size: 13px;
  background: #fff;
}

.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip {
  background: #eef2ff;
  color: #3730a3;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 999px;
}

.btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.btn-sm { padding: 4px 8px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #0f766e; color: #fff; }
.btn-warning { background: #d97706; color: #fff; }
.btn-dark { background: #334155; color: #fff; }

.table-wrap { overflow-x: auto; }
.report-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.report-table th, .report-table td {
  padding: 8px 10px;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  text-align: left;
}
.report-table th { background: #f1f5f9; font-weight: 600; }
.empty { text-align: center !important; color: #6b7280; padding: 18px !important; }

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}
</style>