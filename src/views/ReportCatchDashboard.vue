<template>
  <div class="catch-dashboard">
    <header class="header">
      <div>
        <h2>報表擷取與匯出 Dashboard (ReportCatch)</h2>
        <p class="subtitle">對應 ReportCatchController (/Report/rest/ReportCatch) 全 6 支 API</p>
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

    <!-- 共用查詢條件 (對齊 CatchService 欄位名稱) -->
    <section class="card">
      <div class="card-header">
        <h3>查詢區間與報表條件</h3>
      </div>
      <div class="form-grid">
        <label>
          起始日期 (sale_s_date)
          <input v-model="filters.sale_s_date" type="date" />
        </label>
        <label>
          結束日期 (sale_e_date)
          <input v-model="filters.sale_e_date" type="date" />
        </label>
        <label>
          櫃位代碼 (counter_id)
          <input v-model.trim="filters.counter_id" type="text" placeholder="如 B01" />
        </label>
        <label>
          排行筆數 (count)
          <input v-model.number="filters.count" type="number" min="1" />
        </label>
        <label>
          專櫃查詢 (search_counterid)
          <input v-model.trim="filters.search_counterid" type="text" placeholder="選填" />
        </label>
        <label>
          查詢類別 (search_type)
          <input v-model.trim="filters.search_type" type="text" placeholder="選填" />
        </label>
        <label>
          性別 (sex_type)
          <select v-model="filters.sex_type">
            <option value="">全部</option>
            <option value="M">男 (M)</option>
            <option value="F">女 (F)</option>
          </select>
        </label>
        <label>
          年齡層 (age_level)
          <input v-model.trim="filters.age_level" type="text" placeholder="如 30-39" />
        </label>
        <label>
          城市 (search_city)
          <input v-model.trim="filters.search_city" type="text" placeholder="選填" />
        </label>
        <label>
          排序欄位 (sidx)
          <input v-model.trim="filters.sidx" type="text" placeholder="tc_psa04" />
        </label>
        <label>
          排序方向 (sord)
          <select v-model="filters.sord">
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
        </label>
        <label>
          排除名單 (isExclude)
          <select v-model="filters.isExclude">
            <option value="false">false</option>
            <option value="true">true</option>
          </select>
        </label>
      </div>
    </section>

    <!-- 五支 Excel 產生按鈕卡片 -->
    <section class="grid-5">
      <div class="card action-card">
        <h3>自營商品排行</h3>
        <p class="api-tag">genProductRankExcel</p>
        <button
          class="btn btn-primary"
          :disabled="loading.productRank"
          @click="handleGenerate('productRank')"
        >
          {{ loading.productRank ? '產生中...' : '產生 Excel' }}
        </button>
      </div>

      <div class="card action-card">
        <h3>會員名單</h3>
        <p class="api-tag">genMemberListExcel</p>
        <button
          class="btn btn-secondary"
          :disabled="loading.memberList"
          @click="handleGenerate('memberList')"
        >
          {{ loading.memberList ? '產生中...' : '產生 Excel' }}
        </button>
      </div>

      <div class="card action-card">
        <h3>部類銷售</h3>
        <p class="api-tag">genDeptTransactionExcel</p>
        <button
          class="btn btn-warning"
          :disabled="loading.deptTransaction"
          @click="handleGenerate('deptTransaction')"
        >
          {{ loading.deptTransaction ? '產生中...' : '產生 Excel' }}
        </button>
      </div>

      <div class="card action-card">
        <h3>部類消費</h3>
        <p class="api-tag">genMemberBuyExcel</p>
        <button
          class="btn btn-indigo"
          :disabled="loading.memberBuy"
          @click="handleGenerate('memberBuy')"
        >
          {{ loading.memberBuy ? '產生中...' : '產生 Excel' }}
        </button>
      </div>

      <div class="card action-card">
        <h3>年齡層消費</h3>
        <p class="api-tag">genMemberAgeBuyExcel</p>
        <button
          class="btn btn-dark"
          :disabled="loading.memberAgeBuy"
          @click="handleGenerate('memberAgeBuy')"
        >
          {{ loading.memberAgeBuy ? '產生中...' : '產生 Excel' }}
        </button>
      </div>
    </section>

    <!-- 檔案下載與產生紀錄 (download) -->
    <section class="card">
      <div class="card-header">
        <h3>檔案下載與產出紀錄 (download)</h3>
      </div>
      <div class="form-row">
        <input
          v-model.trim="downloadFilename"
          type="text"
          class="wide-input"
          placeholder="輸入後端回傳的檔案完整路徑 (Url)"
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
              <th>對應 API</th>
              <th>檔案路徑 (Url)</th>
              <th>狀態</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="generatedFiles.length === 0">
              <td colspan="5" class="empty">尚未產生報表</td>
            </tr>
            <tr v-for="(item, idx) in generatedFiles" :key="`${item.filename}-${idx}`">
              <td>{{ item.type }}</td>
              <td class="mono">{{ item.endpoint }}</td>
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
import { ref, reactive } from 'vue';
import {
  getUseMock,
  setUseMock,
  genProductRankExcel,
  genMemberListExcel,
  genDeptTransactionExcel,
  genMemberBuyExcel,
  genMemberAgeBuyExcel,
  downloadReportCatchFile,
  mockGeneratedHistory
} from '../api/reportCatchApi.js';

const useMock = ref(getUseMock());
const notice = reactive({ type: 'info', message: '' });

const filters = reactive({
  sale_s_date: '2026-01-01',
  sale_e_date: '2026-12-22',
  counter_id: 'B01',
  count: 100,
  search_counterid: '',
  search_type: '',
  sex_type: '',
  age_level: '',
  search_city: '',
  sidx: 'tc_psa04',
  sord: 'ASC',
  isExclude: 'false',
  search_exclude: []
});

const loading = reactive({
  productRank: false,
  memberList: false,
  deptTransaction: false,
  memberBuy: false,
  memberAgeBuy: false
});

const generatedFiles = ref(mockGeneratedHistory.map((item) => ({ ...item })));
const downloadFilename = ref(mockGeneratedHistory[0].filename);

function showNotice(message, type = 'info') {
  notice.message = message;
  notice.type = type;
}

function handleToggleMock(e) {
  useMock.value = e.target.checked;
  setUseMock(useMock.value);
  showNotice(
    useMock.value ? '已切換為 Mock 模式' : '已切換為真實後端 API 模式',
    'info'
  );
}

const REPORT_CONFIG = {
  productRank: {
    label: '自營商品排行報表',
    endpoint: 'genProductRankExcel',
    fn: genProductRankExcel
  },
  memberList: {
    label: '會員名單報表',
    endpoint: 'genMemberListExcel',
    fn: genMemberListExcel
  },
  deptTransaction: {
    label: '部類銷售報表',
    endpoint: 'genDeptTransactionExcel',
    fn: genDeptTransactionExcel
  },
  memberBuy: {
    label: '部類消費報表',
    endpoint: 'genMemberBuyExcel',
    fn: genMemberBuyExcel
  },
  memberAgeBuy: {
    label: '年齡層消費報表',
    endpoint: 'genMemberAgeBuyExcel',
    fn: genMemberAgeBuyExcel
  }
};

async function handleGenerate(key) {
  const cfg = REPORT_CONFIG[key];
  if (!cfg) return;

  loading[key] = true;
  try {
    const res = await cfg.fn({ ...filters });
    if (res?.Success === 'Y') {
      const fullUrl = res.Url || '';
      downloadFilename.value = fullUrl;
      generatedFiles.value.unshift({
        type: cfg.label,
        endpoint: cfg.endpoint,
        url: fullUrl,
        filename: fullUrl,
        status: '已產生'
      });
      showNotice(`${cfg.label}產生成功`, 'info');
    } else {
      showNotice(res?.ErrorMessage || `${cfg.label}產生失敗`, 'error');
    }
  } catch (err) {
    showNotice(`${cfg.endpoint} 錯誤: ${err.message}`, 'error');
  } finally {
    loading[key] = false;
  }
}

async function handleDownload(filename) {
  const result = await downloadReportCatchFile(filename);
  if (result.ok) {
    showNotice(`已觸發下載：${result.filename}`, 'info');
  } else {
    showNotice(result.error || '下載失敗', 'error');
  }
}
</script>

<style scoped>
.catch-dashboard {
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

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.card h3 { margin: 0 0 6px; font-size: 15px; }

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px;
}

.grid-5 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.action-card {
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
}

.api-tag {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  color: #475569;
}

.form-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-end;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}

input, select {
  padding: 6px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  font-size: 13px;
  background: #fff;
}

.wide-input {
  min-width: 320px;
  flex: 1;
}

.btn {
  padding: 7px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-sm { padding: 4px 8px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #0f766e; color: #fff; }
.btn-warning { background: #d97706; color: #fff; }
.btn-indigo { background: #4f46e5; color: #fff; }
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