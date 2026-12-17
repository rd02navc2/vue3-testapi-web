import axios from 'axios';
import {
  mockInventoryDates,
  mockSqlSchema,
  mockSqlQueryResponse,
  mockTerminalDataset,
  mockExportResponse,
  mockAssetInventoryRows,
  mockAssetTypeHtml,
  mockUploadExcelResponse,
  mockStaffAssetResponse,
  mockAssetScrappedRows,
  mockGenOffPunchExcelResponse,
} from './mock/assetDashboardMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_ASSET_DASHBOARD_USE_MOCK';

export const assetClient = axios.create({
  baseURL: import.meta.env?.VITE_REPORT_API_BASE || '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

assetClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'Asset API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[assetClient] Session 驗證失敗或無權限:', status);
    }

    return Promise.reject(new Error(message));
  }
);

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK !== undefined) {
    return String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
  }
  return true;
}

export function setUseMock(enabled) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(enabled)));
}

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function assetEndpoint(subPath) {
  const clean = String(subPath || '').replace(/^\/+/, '');
  return `/Asset/${clean}`;
}

// 1. POST /getInventoryDate
async function getInventoryDate() {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: cloneObj(mockInventoryDates),
    };
  }
  const res = await assetClient.post(assetEndpoint('getInventoryDate'), {});
  return res.data;
}

// 2. POST /sqlSchema
export async function sqlSchema() {
  if (getUseMock()) {
    await delay();
    return structuredClone(mockSqlSchema);
  }
  const res = await assetClient.post(assetEndpoint('sqlSchema'), {});
  return res.data;
}

// 3. POST /sqlQuery
export async function sqlQuery(requestBody = {}) {
  if (getUseMock()) {
    await delay();
    return structuredClone(mockSqlQueryResponse);
  }
  const res = await assetClient.post(assetEndpoint('sqlQuery'), requestBody);
  return res.data;
}

// 4. GET /getTerminalDataset
export async function getTerminalDataset() {
  if (getUseMock()) {
    await delay();
    return structuredClone(mockTerminalDataset);
  }
  const res = await assetClient.get(assetEndpoint('getTerminalDataset'));
  return res.data;
}

// 5. GET /latest0
export async function latest0() {
  if (getUseMock()) {
    await delay();
    return structuredClone(mockTerminalDataset);
  }
  const res = await assetClient.get(assetEndpoint('latest0'));
  return res.data;
}

// 6. POST /exports
export async function exportsDataset(requestBody = {}) {
  if (getUseMock()) {
    await delay();
    return structuredClone(mockExportResponse);
  }
  const res = await assetClient.post(assetEndpoint('exports'), requestBody);
  return res.data;
}

// 7. POST /getAssetInventory
export async function getAssetInventory(payload = {}) {
  const {
    inventory_date = '',
    sidx = 'self_no',
    sord = 'ASC',
  } = payload;

  if (getUseMock()) {
    await delay();
    const rows = inventory_date
      ? mockAssetInventoryRows.filter((r) => r.inventory_date === inventory_date)
      : mockAssetInventoryRows;
    return {
      Success: 'Y',
      rows: structuredClone(rows),
    };
  }
  const res = await assetClient.post(assetEndpoint('getAssetInventory'), {
    inventory_date,
    sidx,
    sord,
  });
  return res.data;
}

// 8. GET /getAssetType (回傳 HTML <select> 字串)
export async function getAssetType() {
  if (getUseMock()) {
    await delay();
    return mockAssetTypeHtml;
  }
  const res = await assetClient.get(assetEndpoint('getAssetType'), {
    headers: { Accept: 'text/html' },
    responseType: 'text',
  });
  return res.data;
}

// 9. POST /uploadExcel (multipart/form-data)
export async function uploadExcel(file) {
  if (getUseMock()) {
    await delay();
    return {
      ...structuredClone(mockUploadExcelResponse),
      FileName: file?.name || mockUploadExcelResponse.FileName,
    };
  }
  const formData = new FormData();
  formData.append('file', file);
  const res = await assetClient.post(assetEndpoint('uploadExcel'), formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

// 10. POST /saveImport
export async function saveImport(assetInventoryData = []) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 匯入成功（${assetInventoryData.length} 筆）`,
    };
  }
  const res = await assetClient.post(assetEndpoint('saveImport'), {
    asset_inventory_data: assetInventoryData,
  });
  return res.data;
}

// 11. POST /saveAsset
export async function saveAsset(inventoryDate = '', assetInventoryData = []) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 盤點資料儲存成功（${inventoryDate}）`,
    };
  }
  const res = await assetClient.post(assetEndpoint('saveAsset'), {
    inventory_date: inventoryDate,
    asset_inventory_data: assetInventoryData,
  });
  return res.data;
}

// 12. POST /deleteAll
export async function deleteAll(inventoryDate = '') {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 已刪除盤點日期 ${inventoryDate} 全部資料`,
    };
  }
  const res = await assetClient.post(assetEndpoint('deleteAll'), {
    inventory_date: inventoryDate,
  });
  return res.data;
}

// 13. POST /delete
export async function deleteAsset(inventoryDate = '', selfNo = '') {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 單筆資產刪除成功（${selfNo}）`,
    };
  }
  const res = await assetClient.post(assetEndpoint('delete'), {
    inventory_date: inventoryDate,
    self_no: selfNo,
  });
  return res.data;
}

// 14. POST /scrapped
export async function scrapped(inventoryDate = '', selfNo = '') {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 報廢成功（${selfNo}）`,
    };
  }
  const res = await assetClient.post(assetEndpoint('scrapped'), {
    inventory_date: inventoryDate,
    self_no: selfNo,
  });
  return res.data;
}

// 15. POST /newAsset
export async function newAsset() {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: '[Mock] 盤點發起成功',
    };
  }
  const res = await assetClient.post(assetEndpoint('newAsset'), {});
  return res.data;
}

// 16. POST /getStaffAsset
export async function getStaffAsset(payload = { sidx: 'self_no', sord: 'ASC' }) {
  if (getUseMock()) {
    await delay();
    return structuredClone(mockStaffAssetResponse);
  }
  const res = await assetClient.post(assetEndpoint('getStaffAsset'), payload);
  return res.data;
}

// 17. GET / POST /getStaffAsset0
export async function getStaffAsset0(params = { sidx: 'self_no', sord: 'ASC' }, method = 'POST') {
  if (getUseMock()) {
    await delay();
    return structuredClone(mockStaffAssetResponse);
  }
  const verb = String(method).toUpperCase() === 'GET' ? 'get' : 'post';
  const res = await assetClient[verb](assetEndpoint('getStaffAsset0'), { params });
  return res.data;
}

// 18. GET / POST /getStaffAsset_OFF
export async function getStaffAssetOff(params = { sidx: 'self_no', sord: 'ASC' }, method = 'POST') {
  if (getUseMock()) {
    await delay();
    return structuredClone(mockStaffAssetResponse);
  }
  const verb = String(method).toUpperCase() === 'GET' ? 'get' : 'post';
  const res = await assetClient[verb](assetEndpoint('getStaffAsset_OFF'), { params });
  return res.data;
}

// 19. POST /getAssetScrapped
export async function getAssetScrapped(payload = {}) {
  const {
    sale_s_date = '',
    sale_e_date = '',
    self_no = '',
    sidx = 'self_no',
    sord = 'ASC',
  } = payload;

  if (getUseMock()) {
    await delay();
    const rows = self_no
      ? mockAssetScrappedRows.filter((r) =>
          String(r.self_no).toLowerCase().includes(String(self_no).toLowerCase())
        )
      : mockAssetScrappedRows;
    return {
      Success: 'Y',
      rows: structuredClone(rows),
    };
  }
  const res = await assetClient.post(assetEndpoint('getAssetScrapped'), {
    sale_s_date,
    sale_e_date,
    self_no,
    sidx,
    sord,
  });
  return res.data;
}<template>
  <div class="asset-dashboard-single">
    <header class="dash-header">
      <div>
        <h1>Asset Dashboard（單檔本地函式版）</h1>
        <p class="dash-sub">所有 API 皆為 .vue 內本地函式，含 Mock 開關與完整 22 支端點</p>
      </div>

      <div class="mock-box">
        <span :class="['mode-tag', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式' : 'LIVE 模式' }}
        </span>
        <label class="switch-btn">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleToggleMock($event.target.checked)"
          />
          <span class="switch-slider"></span>
          <span class="switch-label">Mock 開關</span>
        </label>
      </div>
    </header>

    <div v-if="banner.text" :class="['notice', `is-${banner.type}`]">
      <span>{{ banner.text }}</span>
      <button class="notice-x" @click="banner.text = ''">✕</button>
    </div>

    <section class="panel">
      <div class="controls">
        <div class="field">
          <label for="invDate">盤點日期 (getInventoryDate)</label>
          <select id="invDate" v-model="selectedDate" @change="loadAssetInventory">
            <option value="">全部盤點日期</option>
            <option
              v-for="d in inventoryDates"
              :key="d.inventory_date"
              :value="d.inventory_date"
            >
              {{ d.inventory_date }}（{{ d.generate_type }}）
            </option>
          </select>
        </div>

        <div class="field">
          <label for="assetType">資產類別 (getAssetType)</label>
          <select id="assetType" v-model="selectedType">
            <option
              v-for="opt in assetTypeOptions"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div class="field">
          <label for="scrapNo">報廢資產編號篩選</label>
          <input
            id="scrapNo"
            type="text"
            v-model.trim="scrapFilterNo"
            placeholder="輸入資產編號"
            @keyup.enter="loadScrapped"
          />
        </div>

        <div class="btn-row">
          <button class="btn btn-primary" :disabled="loading" @click="loadAll">
            {{ loading ? '處理中...' : '重新載入' }}
          </button>
          <button class="btn btn-success" :disabled="loading" @click="onNewAsset">
            發起盤點 (newAsset)
          </button>
          <button class="btn btn-warning" :disabled="loading" @click="onInform">
            催收通知 (inform)
          </button>
          <button class="btn btn-secondary" :disabled="loading" @click="onSubmit">
            提交確認 (submit)
          </button>
          <button class="btn btn-info" :disabled="loading" @click="onGenOffPunch">
            出勤異常 Excel
          </button>
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>Excel 匯入 (uploadExcel / saveImport)</h2>
        <span class="badge">預覽 {{ importRows.length }} 筆</span>
      </div>
      <div class="excel-row">
        <input
          ref="fileInputRef"
          type="file"
          accept=".xlsx,.xls,.csv"
          @change="onFilePick"
        />
        <span class="file-txt">
          {{ pickedFile ? pickedFile.name : '尚未選擇檔案' }}
        </span>
        <button class="btn btn-primary" :disabled="loading || !pickedFile" @click="onUploadExcel">
          上傳解析
        </button>
        <button
          class="btn btn-success"
          :disabled="loading || importRows.length === 0"
          @click="onSaveImport"
        >
          儲存匯入
        </button>
        <button
          v-if="pickedFile || importRows.length > 0"
          class="btn btn-secondary"
          @click="clearImport"
        >
          清除
        </button>
      </div>
      <div v-if="importRows.length > 0" class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>資產編號</th>
              <th>型號</th>
              <th>類別</th>
              <th>說明</th>
              <th>保管人</th>
              <th>部門</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, idx) in importRows" :key="`imp-${item.self_no}-${idx}`">
              <td><span class="mono">{{ item.self_no }}</span></td>
              <td>{{ item.model_no }}</td>
              <td>{{ item.type }}</td>
              <td>{{ item.prod_desc }}</td>
              <td>{{ item.owner_name }} ({{ item.owner_id }})</td>
              <td>{{ item.dept_name }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>資產盤點明細 (getAssetInventory / saveAsset / scrapped / delete)</h2>
        <div class="head-btns">
          <span class="badge">共 {{ assetRows.length }} 筆</span>
          <button
            class="btn btn-primary"
            :disabled="loading || assetRows.length === 0"
            @click="onSaveAsset"
          >
            儲存資產資料
          </button>
          <button
            class="btn btn-danger-outline"
            :disabled="loading"
            @click="onDeleteAll"
          >
            刪除全部 (deleteAll)
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>盤點日期</th>
              <th>資產編號</th>
              <th>型號</th>
              <th>類別</th>
              <th>說明</th>
              <th>保管人</th>
              <th>部門</th>
              <th>備註</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="assetRows.length === 0">
              <td colspan="9" class="empty-td">查無資產盤點明細</td>
            </tr>
            <tr v-for="(r, idx) in assetRows" :key="`${r.self_no}-${idx}`">
              <td>{{ r.inventory_date || selectedDate || '-' }}</td>
              <td><span class="mono">{{ r.self_no }}</span></td>
              <td><input class="cell-in" type="text" v-model="r.model_no" /></td>
              <td><input class="cell-in" type="text" v-model="r.type" /></td>
              <td><input class="cell-in" type="text" v-model="r.prod_desc" /></td>
              <td>{{ r.owner_name }} ({{ r.owner_id }})</td>
              <td>{{ r.dept_name }}</td>
              <td><input class="cell-in" type="text" v-model="r.memo_hist" /></td>
              <td class="ops">
                <button class="btn-xs btn-warn" :disabled="loading" @click="onScrapped(r)">
                  報廢
                </button>
                <button class="btn-xs btn-del" :disabled="loading" @click="onDeleteOne(r)">
                  刪除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>員工資產 (getStaffAsset) & 報廢資產 (getAssetScrapped)</h2>
        <span class="badge">員工 {{ staffRows.length }} 筆 / 報廢 {{ scrappedRows.length }} 筆</span>
      </div>
      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>來源</th>
              <th>資產編號</th>
              <th>型號</th>
              <th>類別</th>
              <th>說明</th>
              <th>保管人</th>
              <th>日期／狀態</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(s, idx) in staffRows" :key="`st-${s.self_no}-${idx}`">
              <td><span class="tag-st">員工</span></td>
              <td><span class="mono">{{ s.self_no }}</span></td>
              <td>{{ s.model_no }}</td>
              <td>{{ s.type }}</td>
              <td>{{ s.prod_desc }}</td>
              <td>{{ s.owner_name }}</td>
              <td>{{ s.confirm_date || '未確認' }}</td>
            </tr>
            <tr v-for="(sc, idx) in scrappedRows" :key="`sc-${sc.self_no}-${idx}`">
              <td><span class="tag-sc">報廢</span></td>
              <td><span class="mono">{{ sc.self_no }}</span></td>
              <td>{{ sc.model_no }}</td>
              <td>{{ sc.type }}</td>
              <td>{{ sc.prod_desc }}</td>
              <td>{{ sc.owner_name }}</td>
              <td>{{ sc.scrapped_date || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>SQL 查詢 (sqlSchema / sqlQuery) & 批次機台 (getTerminalDataset)</h2>
        <button class="btn-xs btn-pri" @click="onRunSql">執行 SQL</button>
      </div>
      <textarea v-model="sqlText" rows="2" class="sql-area"></textarea>
      <div class="sql-meta">
        白名單表數：{{ sqlSchemaList.length }} ｜ 批次機台數：{{ terminalList.length }}
        <span v-if="sqlResult">｜耗時 {{ sqlResult.elapsedMs }} ms</span>
      </div>
      <div v-if="sqlResult" class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th v-for="col in sqlResult.columns" :key="col">{{ col }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, rIdx) in sqlResult.rows" :key="rIdx">
              <td v-for="(val, cIdx) in row" :key="cIdx">{{ val }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';

// ==================== Mock 假資料 ====================
const mockInventoryDates = [
  {
    inventory_date: '2026-12-01',
    generate_type: '發起盤點',
    close_date: '',
    remark: '發起資產盤點',
  },
  {
    inventory_date: '2026-06-15',
    generate_type: '匯入',
    close_date: '2026-06-20 17:30:00',
    remark: '年中資產盤點結案',
  },
];

const mockSqlSchema = [
  { tableName: 'export_batch', rowCount: 12 },
  { tableName: 'export_terminal', rowCount: 48 },
  { tableName: 'export_event', rowCount: 135 },
];

const mockSqlQueryResponse = {
  columns: ['terminal_id', 'category', 'counter_no', 'merchant_code'],
  rows: [
    ['TERM-01', '台新刷卡機', 'C101', 'MER-8801'],
    ['TERM-02', '聯合刷卡機', 'C205', 'MER-9912'],
  ],
  rowCount: 2,
  truncated: false,
  maxRows: 1000,
  elapsedMs: 12,
};

const mockTerminalDataset = {
  meta: {
    batchId: 108,
    fileName: 'terminal_batch_202612.xlsx',
    exportedAt: '2026-12-16 09:00:00',
  },
  terminals: [
    {
      terminalId: 'TERM-01',
      category: '台新刷卡機',
      counterNo: 'C101',
      merchantCode: 'MER-8801',
    },
    {
      terminalId: 'TERM-02',
      category: '聯合刷卡機',
      counterNo: 'C205',
      merchantCode: 'MER-9912',
    },
  ],
};

const mockExportResponse = {
  batchId: 109,
  savedTerminals: 2,
  savedEvents: 2,
};

const mockAssetInventoryRows = [
  {
    inventory_date: '2026-12-01',
    self_no: 'AST-2026-001',
    model_no: 'NB-DELL-5440',
    type: 'NB 筆記型電腦',
    prod_desc: 'Latitude 5440 i5 / 16G / 512G',
    owner_id: '01001504',
    owner_name: '鍾昌興',
    dept_name: '資訊部',
    confirm_date: '2026-12-02 10:15:00',
    maintain_hist: '',
    memo_hist: '5F 辦公區',
  },
  {
    inventory_date: '2026-12-01',
    self_no: 'AST-2026-002',
    model_no: 'POS-CT-800',
    type: 'POS 刷卡終端機',
    prod_desc: '櫃位刷卡機主機',
    owner_id: '01002108',
    owner_name: '林美玲',
    dept_name: '營運部',
    confirm_date: '',
    maintain_hist: '',
    memo_hist: '1F 櫃位區',
  },
];

const mockAssetTypeHtml = `<select><option value='choice'>- 請選擇 -</option><option value='NB'>NB 筆記型電腦</option><option value='POS'>POS 刷卡終端機</option><option value='MON'>MON 螢幕</option></select>`;

const mockUploadExcelResponse = {
  Success: 'Y',
  FileName: 'assets_import.xlsx',
  total: 1,
  rows: [
    {
      self_no: 'AST-2026-088',
      model_no: 'MON-LG-27UP',
      type: 'MON 螢幕',
      prod_desc: '27 吋 4K IPS 顯示器',
      owner_id: '01001504',
      owner_name: '鍾昌興',
      dept_name: '資訊部',
      maintain_hist: '',
      memo_hist: 'Excel 匯入測試',
    },
  ],
};

const mockStaffAssetResponse = {
  Success: 'Y',
  AssetStatus: 'Y',
  rows: mockAssetInventoryRows,
};

const mockAssetScrappedRows = [
  {
    self_no: 'AST-2023-099',
    model_no: 'PC-HP-800G4',
    type: 'PC 桌上型電腦',
    prod_desc: '舊款櫃位主機',
    owner_name: '陳建宏',
    scrapped_id: 'davidchung',
    scrapped_date: '2026-11-20 16:00:00',
    maintain_hist: '',
    memo_hist: '已報廢回收',
  },
];

const mockGenOffPunchExcelResponse = {
  Success: 'Y',
  FileName: 'HR_OFF_PUNCH_20261216121000.xlsx',
  Url: '/download/HR/HR_OFF_PUNCH_20261216121000.xlsx',
};

// ==================== Axios 與 Mock 開關 ====================
const MOCK_STORAGE_KEY = 'BEYOND_ASSET_DASHBOARD_USE_MOCK';

const assetClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_REPORT_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

assetClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'Asset API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[assetClient] Session 驗證失敗或無權限:', status);
    }

    return Promise.reject(new Error(message));
  }
);

function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK !== undefined) {
    return String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
  }
  return true;
}

function setUseMock(enabled) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(enabled)));
}

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function assetEndpoint(subPath) {
  const clean = String(subPath || '').replace(/^\/+/, '');
  return `/Asset/${clean}`;
}

function cloneObj(data) {
  return JSON.parse(JSON.stringify(data));
}

// ==================== 22 支本地 API 函式 ====================
// 1. POST /getInventoryDate
async function getInventoryDate() {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: cloneObj(mockInventoryDates),
    };
  }
  const res = await assetClient.post(assetEndpoint('getInventoryDate'), {});
  return res.data;
}

// 2. POST /sqlSchema
async function sqlSchema() {
  if (getUseMock()) {
    await delay();
    return cloneObj(mockSqlSchema);
  }
  const res = await assetClient.post(assetEndpoint('sqlSchema'), {});
  return res.data;
}

// 3. POST /sqlQuery
async function sqlQuery(requestBody = {}) {
  if (getUseMock()) {
    await delay();
    return cloneObj(mockSqlQueryResponse);
  }
  const res = await assetClient.post(assetEndpoint('sqlQuery'), requestBody);
  return res.data;
}

// 4. GET /getTerminalDataset
async function getTerminalDataset() {
  if (getUseMock()) {
    await delay();
    return cloneObj(mockTerminalDataset);
  }
  const res = await assetClient.get(assetEndpoint('getTerminalDataset'));
  return res.data;
}

// 5. GET /latest0
async function latest0() {
  if (getUseMock()) {
    await delay();
    return cloneObj(mockTerminalDataset);
  }
  const res = await assetClient.get(assetEndpoint('latest0'));
  return res.data;
}

// 6. POST /exports
async function exportsDataset(requestBody = {}) {
  if (getUseMock()) {
    await delay();
    return cloneObj(mockExportResponse);
  }
  const res = await assetClient.post(assetEndpoint('exports'), requestBody);
  return res.data;
}

// 7. POST /getAssetInventory
async function getAssetInventory(payload = {}) {
  const {
    inventory_date = '',
    sidx = 'self_no',
    sord = 'ASC',
  } = payload;

  if (getUseMock()) {
    await delay();
    const rows = inventory_date
      ? mockAssetInventoryRows.filter((r) => r.inventory_date === inventory_date)
      : mockAssetInventoryRows;
    return {
      Success: 'Y',
      rows: cloneObj(rows),
    };
  }
  const res = await assetClient.post(assetEndpoint('getAssetInventory'), {
    inventory_date,
    sidx,
    sord,
  });
  return res.data;
}

// 8. GET /getAssetType
async function getAssetType() {
  if (getUseMock()) {
    await delay();
    return mockAssetTypeHtml;
  }
  const res = await assetClient.get(assetEndpoint('getAssetType'), {
    headers: { Accept: 'text/html' },
    responseType: 'text',
  });
  return res.data;
}

// 9. POST /uploadExcel
async function uploadExcel(file) {
  if (getUseMock()) {
    await delay();
    return {
      ...cloneObj(mockUploadExcelResponse),
      FileName: file?.name || mockUploadExcelResponse.FileName,
    };
  }
  const formData = new FormData();
  formData.append('file', file);
  const res = await assetClient.post(assetEndpoint('uploadExcel'), formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

// 10. POST /saveImport
async function saveImport(assetInventoryData = []) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 匯入成功（${assetInventoryData.length} 筆）`,
    };
  }
  const res = await assetClient.post(assetEndpoint('saveImport'), {
    asset_inventory_data: assetInventoryData,
  });
  return res.data;
}

// 11. POST /saveAsset
async function saveAsset(inventoryDate = '', assetInventoryData = []) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 盤點資料儲存成功（${inventoryDate}）`,
    };
  }
  const res = await assetClient.post(assetEndpoint('saveAsset'), {
    inventory_date: inventoryDate,
    asset_inventory_data: assetInventoryData,
  });
  return res.data;
}

// 12. POST /deleteAll
async function deleteAll(inventoryDate = '') {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 已刪除盤點日期 ${inventoryDate} 全部資料`,
    };
  }
  const res = await assetClient.post(assetEndpoint('deleteAll'), {
    inventory_date: inventoryDate,
  });
  return res.data;
}

// 13. POST /delete
async function deleteAsset(inventoryDate = '', selfNo = '') {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 單筆資產刪除成功（${selfNo}）`,
    };
  }
  const res = await assetClient.post(assetEndpoint('delete'), {
    inventory_date: inventoryDate,
    self_no: selfNo,
  });
  return res.data;
}

// 14. POST /scrapped
async function scrapped(inventoryDate = '', selfNo = '') {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 報廢成功（${selfNo}）`,
    };
  }
  const res = await assetClient.post(assetEndpoint('scrapped'), {
    inventory_date: inventoryDate,
    self_no: selfNo,
  });
  return res.data;
}

// 15. POST /newAsset
async function newAsset() {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: '[Mock] 盤點發起成功',
    };
  }
  const res = await assetClient.post(assetEndpoint('newAsset'), {});
  return res.data;
}

// 16. POST /getStaffAsset
async function getStaffAsset(payload = { sidx: 'self_no', sord: 'ASC' }) {
  if (getUseMock()) {
    await delay();
    return cloneObj(mockStaffAssetResponse);
  }
  const res = await assetClient.post(assetEndpoint('getStaffAsset'), payload);
  return res.data;
}

// 17. GET / POST /getStaffAsset0
async function getStaffAsset0(params = { sidx: 'self_no', sord: 'ASC' }, method = 'POST') {
  if (getUseMock()) {
    await delay();
    return cloneObj(mockStaffAssetResponse);
  }
  const verb = String(method).toUpperCase() === 'GET' ? 'get' : 'post';
  const res = await assetClient[verb](assetEndpoint('getStaffAsset0'), { params });
  return res.data;
}

// 18. GET / POST /getStaffAsset_OFF
async function getStaffAssetOff(params = { sidx: 'self_no', sord: 'ASC' }, method = 'POST') {
  if (getUseMock()) {
    await delay();
    return cloneObj(mockStaffAssetResponse);
  }
  const verb = String(method).toUpperCase() === 'GET' ? 'get' : 'post';
  const res = await assetClient[verb](assetEndpoint('getStaffAsset_OFF'), { params });
  return res.data;
}

// 19. POST /getAssetScrapped
async function getAssetScrapped(payload = {}) {
  const {
    sale_s_date = '',
    sale_e_date = '',
    self_no = '',
    sidx = 'self_no',
    sord = 'ASC',
  } = payload;

  if (getUseMock()) {
    await delay();
    const rows = self_no
      ? mockAssetScrappedRows.filter((r) =>
          String(r.self_no).toLowerCase().includes(String(self_no).toLowerCase())
        )
      : mockAssetScrappedRows;
    return {
      Success: 'Y',
      rows: cloneObj(rows),
    };
  }
  const res = await assetClient.post(assetEndpoint('getAssetScrapped'), {
    sale_s_date,
    sale_e_date,
    self_no,
    sidx,
    sord,
  });
  return res.data;
}

// 20. POST /submit
async function submit() {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: '[Mock] 提交成功',
    };
  }
  const res = await assetClient.post(assetEndpoint('submit'), {});
  return res.data;
}

// 21. POST /inform
async function inform() {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: '[Mock] 通知已發送',
    };
  }
  const res = await assetClient.post(assetEndpoint('inform'), {});
  return res.data;
}

// 22. POST /genOffPunchExcel
async function genOffPunchExcel(bodyMap = {}) {
  if (getUseMock()) {
    await delay();
    return cloneObj(mockGenOffPunchExcelResponse);
  }
  const res = await assetClient.post(assetEndpoint('genOffPunchExcel'), bodyMap);
  return res.data;
}

// ==================== 元件狀態與事件 ====================
const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const inventoryDates = ref([]);
const selectedDate = ref('');
const assetTypeOptions = ref([{ value: 'choice', label: '- 請選擇 -' }]);
const selectedType = ref('choice');
const scrapFilterNo = ref('');

const fileInputRef = ref(null);
const pickedFile = ref(null);
const importRows = ref([]);

const assetRows = ref([]);
const staffRows = ref([]);
const scrappedRows = ref([]);
const sqlSchemaList = ref([]);
const terminalList = ref([]);
const sqlText = ref('SELECT terminal_id, category, counter_no, merchant_code FROM export_terminal');
const sqlResult = ref(null);

function showBanner(type, text) {
  banner.value = { type, text };
}

function parseSelectHtml(htmlStr) {
  if (!htmlStr || typeof DOMParser === 'undefined') {
    return [{ value: 'choice', label: '- 請選擇 -' }];
  }
  const doc = new DOMParser().parseFromString(String(htmlStr), 'text/html');
  const opts = Array.from(doc.querySelectorAll('option')).map((opt) => ({
    value: opt.getAttribute('value') || '',
    label: (opt.textContent || '').trim(),
  }));
  return opts.length ? opts : [{ value: 'choice', label: '- 請選擇 -' }];
}

async function loadDates() {
  const res = await getInventoryDate();
  if (res?.Success === 'Y' && Array.isArray(res.rows)) {
    inventoryDates.value = res.rows;
    if (!selectedDate.value && res.rows.length > 0) {
      selectedDate.value = res.rows[0].inventory_date || '';
    }
  }
}

async function loadTypes() {
  const html = await getAssetType();
  assetTypeOptions.value = parseSelectHtml(html);
}

async function loadAssetInventory() {
  const res = await getAssetInventory({
    inventory_date: selectedDate.value,
    sidx: 'self_no',
    sord: 'ASC',
  });
  if (res?.Success === 'Y') {
    assetRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadStaff() {
  const res = await getStaffAsset({ sidx: 'self_no', sord: 'ASC' });
  if (res?.Success === 'Y') {
    staffRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadScrapped() {
  const res = await getAssetScrapped({
    sale_s_date: '',
    sale_e_date: '',
    self_no: scrapFilterNo.value,
    sidx: 'self_no',
    sord: 'ASC',
  });
  if (res?.Success === 'Y') {
    scrappedRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadMeta() {
  const [schema, ds] = await Promise.all([
    sqlSchema().catch(() => []),
    getTerminalDataset().catch(() => null),
  ]);
  sqlSchemaList.value = Array.isArray(schema) ? schema : [];
  terminalList.value = Array.isArray(ds?.terminals) ? ds.terminals : [];
}

async function loadAll() {
  loading.value = true;
  banner.value.text = '';
  try {
    await loadDates();
    await Promise.all([loadTypes(), loadAssetInventory(), loadStaff(), loadScrapped(), loadMeta()]);
  } catch (err) {
    showBanner('error', err.message || '載入失敗');
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadAll();
}

function onFilePick(e) {
  pickedFile.value = e?.target?.files?.[0] || null;
  importRows.value = [];
}

function clearImport() {
  pickedFile.value = null;
  importRows.value = [];
  if (fileInputRef.value) fileInputRef.value.value = '';
}

async function onUploadExcel() {
  if (!pickedFile.value) return;
  loading.value = true;
  try {
    const res = await uploadExcel(pickedFile.value);
    if (res?.Success === 'Y') {
      importRows.value = Array.isArray(res.rows) ? res.rows : [];
      showBanner('success', `已解析 ${res.FileName}（${importRows.value.length} 筆）`);
    } else {
      showBanner('error', res?.ErrorMessage || '上傳解析失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onSaveImport() {
  if (!importRows.value.length) return;
  loading.value = true;
  try {
    const res = await saveImport(importRows.value);
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '匯入成功');
      clearImport();
      await loadAll();
    } else {
      showBanner('error', res?.ErrorMessage || '匯入失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onSaveAsset() {
  loading.value = true;
  try {
    const res = await saveAsset(selectedDate.value, assetRows.value);
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '儲存成功');
      await loadAssetInventory();
    } else {
      showBanner('error', res?.ErrorMessage || '儲存失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onDeleteAll() {
  loading.value = true;
  try {
    const res = await deleteAll(selectedDate.value);
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '刪除成功');
      await loadAssetInventory();
    } else {
      showBanner('error', res?.ErrorMessage || '刪除失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onDeleteOne(row) {
  loading.value = true;
  try {
    const res = await deleteAsset(row.inventory_date || selectedDate.value, row.self_no);
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '刪除成功');
      await loadAssetInventory();
    } else {
      showBanner('error', res?.ErrorMessage || '刪除失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onScrapped(row) {
  loading.value = true;
  try {
    const res = await scrapped(row.inventory_date || selectedDate.value, row.self_no);
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '報廢成功');
      await Promise.all([loadAssetInventory(), loadScrapped()]);
    } else {
      showBanner('error', res?.ErrorMessage || '報廢失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onNewAsset() {
  loading.value = true;
  try {
    const res = await newAsset();
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '盤點發起成功');
      selectedDate.value = '';
      await loadAll();
    } else {
      showBanner('error', res?.ErrorMessage || '發起失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onInform() {
  loading.value = true;
  try {
    const res = await inform();
    showBanner(res?.Success === 'Y' ? 'success' : 'error', res?.Message || res?.ErrorMessage || '');
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onSubmit() {
  loading.value = true;
  try {
    const res = await submit();
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '提交成功');
      await loadStaff();
    } else {
      showBanner('error', res?.ErrorMessage || '提交失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onGenOffPunch() {
  loading.value = true;
  try {
    const res = await genOffPunchExcel({
      sale_s_date: '2026-12-01',
      sale_e_date: '2026-12-16',
    });
    if (res?.Success === 'Y') {
      showBanner('success', `已產生報表：${res.FileName || res.Url}`);
    } else {
      showBanner('error', res?.ErrorMessage || '產生失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onRunSql() {
  loading.value = true;
  try {
    sqlResult.value = await sqlQuery({ sql: sqlText.value });
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadAll();
});
</script>

<style scoped>
.asset-dashboard-single {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dash-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.dash-header h1 {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
}

.dash-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-tag {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}

.mode-tag.is-mock { background: #fef3c7; color: #92400e; }
.mode-tag.is-live { background: #dcfce7; color: #166534; }

.switch-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.switch-btn input { display: none; }

.switch-slider {
  position: relative;
  width: 38px;
  height: 20px;
  background: #cbd5e1;
  border-radius: 999px;
  transition: 0.2s;
}

.switch-slider::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  transition: 0.2s;
}

.switch-btn input:checked + .switch-slider { background: #2563eb; }
.switch-btn input:checked + .switch-slider::after { transform: translateX(18px); }
.switch-label { font-size: 13px; font-weight: 600; }

.notice {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 600;
}

.notice.is-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
.notice.is-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.notice.is-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

.notice-x { background: none; border: none; cursor: pointer; color: inherit; }

.panel {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-head h2 { margin: 0; font-size: 15px; font-weight: 700; }
.head-btns { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.badge {
  font-size: 12px;
  font-weight: 600;
  background: #f3f4f6;
  color: #374151;
  padding: 4px 10px;
  border-radius: 999px;
}

.controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  align-items: end;
}

.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field select,
.field input {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.btn-row { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 8px; }

.excel-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.file-txt { font-size: 12px; color: #4b5563; }
.mt-12 { margin-top: 12px; }

.btn {
  height: 34px;
  padding: 0 12px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-warning { background: #d97706; color: #fff; }
.btn-info { background: #0284c7; color: #fff; }
.btn-secondary { background: #e5e7eb; color: #374151; }
.btn-danger-outline { background: #fff; color: #dc2626; border: 1px solid #fca5a5; }

.table-wrap { overflow-x: auto; }

.tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.tbl th,
.tbl td {
  padding: 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  vertical-align: middle;
}

.tbl th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}

.cell-in {
  width: 100%;
  min-width: 105px;
  height: 30px;
  padding: 0 6px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
}

.ops { display: flex; gap: 6px; white-space: nowrap; }

.btn-xs {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-pri { background: #2563eb; color: #fff; }
.btn-warn { background: #fef3c7; color: #92400e; }
.btn-del { background: #fee2e2; color: #991b1b; }

.tag-st { background: #dbeafe; color: #1e40af; padding: 2px 6px; border-radius: 4px; font-size: 12px; }
.tag-sc { background: #fee2e2; color: #991b1b; padding: 2px 6px; border-radius: 4px; font-size: 12px; }

.sql-area {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 13px;
}

.sql-meta { margin-top: 8px; font-size: 12px; color: #6b7280; }
.empty-td { text-align: center !important; padding: 20px !important; color: #6b7280; }
</style>

// 20. POST /submit
export async function submit() {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: '[Mock] 提交成功',
    };
  }
  const res = await assetClient.post(assetEndpoint('submit'), {});
  return res.data;
}

// 21. POST /inform
export async function inform() {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: '[Mock] 通知已發送',
    };
  }
  const res = await assetClient.post(assetEndpoint('inform'), {});
  return res.data;
}

// 22. POST /genOffPunchExcel
export async function genOffPunchExcel(bodyMap = {}) {
  if (getUseMock()) {
    await delay();
    return structuredClone(mockGenOffPunchExcelResponse);
  }
  const res = await assetClient.post(assetEndpoint('genOffPunchExcel'), bodyMap);
  return res.data;
}