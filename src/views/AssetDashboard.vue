<template>
  <div class="asset-mgmt-view">
    <header class="mgmt-header">
      <div>
        <h1>Asset 資產盤點與作業 Dashboard</h1>
        <p class="mgmt-subtitle">完整實作 14 支 /Asset API、Mock 開關與本地假資料</p>
      </div>

      <div class="mock-switch-panel">
        <span :class="['mode-pill', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式（本地假資料）' : 'LIVE 模式（後端 API）' }}
        </span>
        <label class="switch-control">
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

    <div v-if="alertState.text" :class="['alert-box', `is-${alertState.type}`]">
      <span>{{ alertState.text }}</span>
      <button class="alert-close-btn" @click="alertState.text = ''">✕</button>
    </div>

    <!-- 篩選與全域操作列 -->
    <section class="card-panel">
      <div class="controls-grid">
        <div class="form-field">
          <label for="invDateSelect">盤點日期 (GET /Asset/getInventoryDate)</label>
          <select id="invDateSelect" v-model="selectedDate" @change="loadAssetInventoryRows">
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

        <div class="form-field">
          <label for="assetTypeSelect">資產類別選單 (GET /Asset/getAssetType)</label>
          <select id="assetTypeSelect" v-model="selectedAssetType">
            <option
              v-for="opt in assetTypeOptions"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div class="form-field">
          <label for="scrapSearchNo">報廢資產編號篩選</label>
          <input
            id="scrapSearchNo"
            type="text"
            v-model.trim="scrapFilterNo"
            placeholder="輸入資產編號查詢"
            @keyup.enter="loadScrappedRows"
          />
        </div>

        <div class="action-buttons">
          <button class="btn btn-primary" :disabled="loading" @click="refreshAll">
            {{ loading ? '處理中...' : '重新整理' }}
          </button>
          <button class="btn btn-success" :disabled="loading" @click="onNewAsset">
            建立新盤點 (newAsset)
          </button>
          <button class="btn btn-warning" :disabled="loading" @click="onInform">
            提醒未盤點 (inform)
          </button>
          <button class="btn btn-danger-outline" :disabled="loading" @click="onDeleteAll">
            刪除全部盤點 (deleteAll)
          </button>
        </div>
      </div>
    </section>

    <!-- 上傳資產 Excel 檔案 & 儲存匯入資產資料 -->
    <section class="card-panel">
      <div class="panel-title-row">
        <h2>Excel 匯入作業 (POST /Asset/uploadExcel → POST /Asset/saveImport)</h2>
        <span class="badge-pill">預覽 {{ importPreviewRows.length }} 筆</span>
      </div>

      <div class="excel-bar">
        <input
          ref="fileInputRef"
          type="file"
          accept=".xlsx,.xls,.csv"
          @change="onSelectExcelFile"
        />
        <span class="file-caption">
          {{ pickedExcelFile ? `${pickedExcelFile.name} (${pickedExcelFile.size} bytes)` : '尚未選擇 Excel 檔案' }}
        </span>
        <button
          class="btn btn-primary"
          :disabled="loading || !pickedExcelFile"
          @click="onUploadExcel"
        >
          上傳解析 (uploadExcel)
        </button>
        <button
          class="btn btn-success"
          :disabled="loading || importPreviewRows.length === 0"
          @click="onSaveImport"
        >
          儲存匯入資產 (saveImport)
        </button>
        <button
          v-if="pickedExcelFile || importPreviewRows.length > 0"
          class="btn btn-secondary"
          :disabled="loading"
          @click="resetExcelImport"
        >
          清除
        </button>
      </div>

      <div v-if="importPreviewRows.length > 0" class="table-container mt-12">
        <table class="data-grid">
          <thead>
            <tr>
              <th>#</th>
              <th>資產編號</th>
              <th>型號</th>
              <th>類別</th>
              <th>品名說明</th>
              <th>保管人</th>
              <th>部門</th>
              <th>備註</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, idx) in importPreviewRows" :key="`prev-${item.self_no}-${idx}`">
              <td>{{ idx + 1 }}</td>
              <td><span class="code-chip">{{ item.self_no }}</span></td>
              <td>{{ item.model_no }}</td>
              <td>{{ item.type }}</td>
              <td>{{ item.prod_desc }}</td>
              <td>{{ item.owner_name }} ({{ item.owner_id }})</td>
              <td>{{ item.dept_name }}</td>
              <td>{{ item.memo_hist || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 資產盤點明細 (getAssetInventory / saveAsset / scrapped / delete) -->
    <section class="card-panel">
      <div class="panel-title-row">
        <h2>資產盤點明細 (getAssetInventory / saveAsset / scrapped / delete)</h2>
        <div class="title-actions">
          <span class="badge-pill">共 {{ inventoryRows.length }} 筆</span>
          <button
            class="btn btn-primary"
            :disabled="loading || inventoryRows.length === 0"
            @click="onSaveAsset"
          >
            儲存資產資料 (saveAsset)
          </button>
        </div>
      </div>

      <div class="table-container">
        <table class="data-grid">
          <thead>
            <tr>
              <th>盤點日期</th>
              <th>資產編號</th>
              <th>型號</th>
              <th>類別</th>
              <th>品名說明</th>
              <th>保管人</th>
              <th>部門</th>
              <th>備註</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="inventoryRows.length === 0">
              <td colspan="9" class="empty-cell">查無資產盤點明細</td>
            </tr>
            <tr v-for="(row, idx) in inventoryRows" :key="`${row.self_no}-${idx}`">
              <td>{{ row.inventory_date || selectedDate || '-' }}</td>
              <td><span class="code-chip">{{ row.self_no }}</span></td>
              <td><input class="inline-input" type="text" v-model="row.model_no" /></td>
              <td><input class="inline-input" type="text" v-model="row.type" /></td>
              <td><input class="inline-input" type="text" v-model="row.prod_desc" /></td>
              <td>{{ row.owner_name }} ({{ row.owner_id }})</td>
              <td>{{ row.dept_name }}</td>
              <td><input class="inline-input" type="text" v-model="row.memo_hist" /></td>
              <td class="row-actions">
                <button class="btn-mini btn-warn" :disabled="loading" @click="onScrapped(row)">
                  報廢
                </button>
                <button class="btn-mini btn-del" :disabled="loading" @click="onDeleteOne(row)">
                  刪除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 員工個人資產 (getStaffAsset / submit) -->
    <section class="card-panel">
      <div class="panel-title-row">
        <h2>員工個人資產 (POST /Asset/getStaffAsset & POST /Asset/submit)</h2>
        <div class="title-actions">
          <span class="badge-pill">共 {{ staffRows.length }} 筆</span>
          <button class="btn btn-success" :disabled="loading" @click="onSubmit">
            提交個人資產盤點確認 (submit)
          </button>
        </div>
      </div>

      <div class="table-container">
        <table class="data-grid">
          <thead>
            <tr>
              <th>資產編號</th>
              <th>型號</th>
              <th>類別</th>
              <th>品名說明</th>
              <th>保管人</th>
              <th>部門</th>
              <th>確認時間</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="staffRows.length === 0">
              <td colspan="7" class="empty-cell">無員工個人資產</td>
            </tr>
            <tr v-for="(s, idx) in staffRows" :key="`staff-${s.self_no}-${idx}`">
              <td><span class="code-chip">{{ s.self_no }}</span></td>
              <td>{{ s.model_no }}</td>
              <td>{{ s.type }}</td>
              <td>{{ s.prod_desc }}</td>
              <td>{{ s.owner_name }} ({{ s.owner_id }})</td>
              <td>{{ s.dept_name }}</td>
              <td>{{ s.confirm_date || '未確認' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 已報廢資產 (getAssetScrapped) -->
    <section class="card-panel">
      <div class="panel-title-row">
        <h2>已報廢資產 (POST /Asset/getAssetScrapped)</h2>
        <span class="badge-pill">共 {{ scrappedRows.length }} 筆</span>
      </div>

      <div class="table-container">
        <table class="data-grid">
          <thead>
            <tr>
              <th>資產編號</th>
              <th>型號</th>
              <th>類別</th>
              <th>品名說明</th>
              <th>保管人</th>
              <th>報廢人員</th>
              <th>報廢日期</th>
              <th>備註</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="scrappedRows.length === 0">
              <td colspan="8" class="empty-cell">無已報廢資產</td>
            </tr>
            <tr v-for="(sc, idx) in scrappedRows" :key="`scrap-${sc.self_no}-${idx}`">
              <td><span class="code-chip">{{ sc.self_no }}</span></td>
              <td>{{ sc.model_no }}</td>
              <td>{{ sc.type }}</td>
              <td>{{ sc.prod_desc }}</td>
              <td>{{ sc.owner_name }}</td>
              <td>{{ sc.scrapped_id || '-' }}</td>
              <td>{{ sc.scrapped_date || '-' }}</td>
              <td>{{ sc.memo_hist || sc.maintain_hist || '-' }}</td>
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

const MOCK_STORAGE_KEY = 'BEYOND_ASSET_MGMT_USE_MOCK';

// 不幫你補 /rest，直接以 VITE_REPORT_API_BASE 或 /Report/rest/ 為基底
const assetClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_REPORT_API_BASE) ||
    '/Report/rest/',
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

function delay(ms = 200) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

// ==================== Mock 資料 ====================
const mockInventoryDateRows = [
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

const mockAssetTypeSelectHtml = `<select><option value='choice'>- 請選擇 -</option><option value='NB'>NB 筆記型電腦</option><option value='POS'>POS 刷卡終端機</option><option value='MON'>MON 螢幕</option></select>`;

const mockInventoryDetailRows = [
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

const mockUploadedExcelRows = [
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
];

const mockScrappedAssetRows = [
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

// ==================== 14 支 /Asset API 實作 ====================
// 1. GET /Asset/getInventoryDate — 取得盤點日期清單
async function apiGetInventoryDate() {
  if (getUseMock()) {
    await delay();
    return { Success: 'Y', rows: cloneData(mockInventoryDateRows) };
  }
  const res = await assetClient.post('/Asset/getInventoryDate');
  return res.data;
}

// 2. POST /Asset/getAssetInventory — 取得資產盤點明細
async function apiGetAssetInventory(payload = {}) {
  if (getUseMock()) {
    await delay();
    const list = payload?.inventory_date
      ? mockInventoryDetailRows.filter((r) => r.inventory_date === payload.inventory_date)
      : mockInventoryDetailRows;
    return { Success: 'Y', rows: cloneData(list) };
  }
  const res = await assetClient.post('/Asset/getAssetInventory', payload);
  return res.data;
}

// 3. GET /Asset/getAssetType — 取得資產類別選單
async function apiGetAssetType() {
  if (getUseMock()) {
    await delay();
    return mockAssetTypeSelectHtml;
  }
  const res = await assetClient.get('/Asset/getAssetType', {
    headers: { Accept: 'text/html' },
    responseType: 'text',
  });
  return res.data;
}

// 4. POST /Asset/uploadExcel — 上傳資產 Excel 檔案
async function apiUploadExcel(file) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      FileName: file?.name || 'assets_import.xlsx',
      total: mockUploadedExcelRows.length,
      rows: cloneData(mockUploadedExcelRows),
    };
  }
  const formData = new FormData();
  formData.append('file', file);
  const res = await assetClient.post('/Asset/uploadExcel', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

// 5. POST /Asset/saveImport — 儲存匯入資產資料
async function apiSaveImport(assetInventoryData = []) {
  if (getUseMock()) {
    await delay();
    return { Success: 'Y', Message: `[Mock] 已儲存 ${assetInventoryData.length} 筆匯入資產資料` };
  }
  const res = await assetClient.post('/Asset/saveImport', {
    asset_inventory_data: assetInventoryData,
  });
  return res.data;
}

// 6. POST /Asset/saveAsset — 儲存資產資料
async function apiSaveAsset(payload = {}) {
  if (getUseMock()) {
    await delay();
    return { Success: 'Y', Message: '[Mock] 資產資料儲存成功' };
  }
  const res = await assetClient.post('/Asset/saveAsset', payload);
  return res.data;
}

// 7. POST /Asset/deleteAll — 刪除全部資產盤點資料
async function apiDeleteAll(inventoryDate = '') {
  if (getUseMock()) {
    await delay();
    return { Success: 'Y', Message: `[Mock] 已刪除 ${inventoryDate || '全部'} 資產盤點資料` };
  }
  const res = await assetClient.post('/Asset/deleteAll', {
    inventory_date: inventoryDate,
  });
  return res.data;
}

// 8. POST /Asset/delete — 刪除單筆資產資料
async function apiDelete(payload = {}) {
  if (getUseMock()) {
    await delay();
    return { Success: 'Y', Message: `[Mock] 單筆資產 ${payload.self_no} 刪除成功` };
  }
  const res = await assetClient.post('/Asset/delete', payload);
  return res.data;
}

// 9. POST /Asset/scrapped — 資產報廢
async function apiScrapped(payload = {}) {
  if (getUseMock()) {
    await delay();
    return { Success: 'Y', Message: `[Mock] 資產 ${payload.self_no} 報廢成功` };
  }
  const res = await assetClient.post('/Asset/scrapped', payload);
  return res.data;
}

// 10. POST /Asset/newAsset — 建立新資產盤點
async function apiNewAsset() {
  if (getUseMock()) {
    await delay();
    return { Success: 'Y', Message: '[Mock] 已建立新資產盤點' };
  }
  const res = await assetClient.post('/Asset/newAsset', {});
  return res.data;
}

// 11. POST /Asset/getStaffAsset — 取得員工個人資產
async function apiGetStaffAsset(payload = {}) {
  if (getUseMock()) {
    await delay();
    return { Success: 'Y', AssetStatus: 'Y', rows: cloneData(mockInventoryDetailRows) };
  }
  const res = await assetClient.post('/Asset/getStaffAsset', payload);
  return res.data;
}

// 12. POST /Asset/getAssetScrapped — 取得已報廢資產
async function apiGetAssetScrapped(payload = {}) {
  if (getUseMock()) {
    await delay();
    const list = payload?.self_no
      ? mockScrappedAssetRows.filter((r) => String(r.self_no).includes(payload.self_no))
      : mockScrappedAssetRows;
    return { Success: 'Y', rows: cloneData(list) };
  }
  const res = await assetClient.post('/Asset/getAssetScrapped', payload);
  return res.data;
}

// 13. POST /Asset/submit — 提交個人資產盤點確認
async function apiSubmit() {
  if (getUseMock()) {
    await delay();
    return { Success: 'Y', Message: '[Mock] 個人資產盤點確認已提交' };
  }
  const res = await assetClient.post('/Asset/submit', {});
  return res.data;
}

// 14. POST /Asset/inform — 發送未盤點人員提醒通知
async function apiInform() {
  if (getUseMock()) {
    await delay();
    return { Success: 'Y', Message: '[Mock] 未盤點人員提醒通知已發送' };
  }
  const res = await assetClient.post('/Asset/inform', {});
  return res.data;
}

// ==================== 畫面狀態與操作 ====================
const useMock = ref(getUseMock());
const loading = ref(false);
const alertState = ref({ type: 'info', text: '' });

const inventoryDates = ref([]);
const selectedDate = ref('');
const assetTypeOptions = ref([{ value: 'choice', label: '- 請選擇 -' }]);
const selectedAssetType = ref('choice');
const scrapFilterNo = ref('');

const fileInputRef = ref(null);
const pickedExcelFile = ref(null);
const importPreviewRows = ref([]);

const inventoryRows = ref([]);
const staffRows = ref([]);
const scrappedRows = ref([]);

function showBanner(type, text) {
  alertState.value = { type, text };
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
  return opts.length > 0 ? opts : [{ value: 'choice', label: '- 請選擇 -' }];
}

async function loadInventoryDates() {
  const res = await apiGetInventoryDate();
  if (res?.Success === 'Y' && Array.isArray(res.rows)) {
    inventoryDates.value = res.rows;
    if (!selectedDate.value && res.rows.length > 0) {
      selectedDate.value = res.rows[0].inventory_date || '';
    }
  }
}

async function loadAssetTypes() {
  const html = await apiGetAssetType();
  assetTypeOptions.value = parseSelectHtml(html);
}

async function loadAssetInventoryRows() {
  const res = await apiGetAssetInventory({
    inventory_date: selectedDate.value,
    sidx: 'self_no',
    sord: 'ASC',
  });
  if (res?.Success === 'Y') {
    inventoryRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadStaffAssetRows() {
  const res = await apiGetStaffAsset({
    sidx: 'self_no',
    sord: 'ASC',
  });
  if (res?.Success === 'Y') {
    staffRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadScrappedRows() {
  const res = await apiGetAssetScrapped({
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

async function refreshAll() {
  loading.value = true;
  alertState.value.text = '';
  try {
    await loadInventoryDates();
    await Promise.all([
      loadAssetTypes(),
      loadAssetInventoryRows(),
      loadStaffAssetRows(),
      loadScrappedRows(),
    ]);
  } catch (err) {
    showBanner('error', err.message || '載入資料失敗');
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await refreshAll();
}

function onSelectExcelFile(e) {
  pickedExcelFile.value = e?.target?.files?.[0] || null;
  importPreviewRows.value = [];
}

function resetExcelImport() {
  pickedExcelFile.value = null;
  importPreviewRows.value = [];
  if (fileInputRef.value) fileInputRef.value.value = '';
}

async function onUploadExcel() {
  if (!pickedExcelFile.value) return;
  loading.value = true;
  try {
    const res = await apiUploadExcel(pickedExcelFile.value);
    if (res?.Success === 'Y') {
      importPreviewRows.value = Array.isArray(res.rows) ? res.rows : [];
      showBanner('success', `已解析 ${res.FileName || pickedExcelFile.value.name}（${importPreviewRows.value.length} 筆）`);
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
  if (importPreviewRows.value.length === 0) return;
  loading.value = true;
  try {
    const res = await apiSaveImport(importPreviewRows.value);
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '儲存匯入資產資料成功');
      resetExcelImport();
      selectedDate.value = '';
      await refreshAll();
    } else {
      showBanner('error', res?.ErrorMessage || '儲存匯入資產資料失敗');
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
    const res = await apiSaveAsset({
      inventory_date: selectedDate.value,
      asset_inventory_data: inventoryRows.value,
    });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '資產資料儲存成功');
      await loadAssetInventoryRows();
    } else {
      showBanner('error', res?.ErrorMessage || '資產資料儲存失敗');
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
    const res = await apiDeleteAll(selectedDate.value);
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '已刪除全部資產盤點資料');
      await loadAssetInventoryRows();
    } else {
      showBanner('error', res?.ErrorMessage || '刪除全部資產盤點資料失敗');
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
    const res = await apiDelete({
      inventory_date: row.inventory_date || selectedDate.value,
      self_no: row.self_no,
    });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '刪除單筆資產資料成功');
      await loadAssetInventoryRows();
    } else {
      showBanner('error', res?.ErrorMessage || '刪除單筆資產資料失敗');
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
    const res = await apiScrapped({
      inventory_date: row.inventory_date || selectedDate.value,
      self_no: row.self_no,
    });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '資產報廢成功');
      await Promise.all([loadAssetInventoryRows(), loadScrappedRows()]);
    } else {
      showBanner('error', res?.ErrorMessage || '資產報廢失敗');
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
    const res = await apiNewAsset();
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '建立新資產盤點成功');
      selectedDate.value = '';
      await refreshAll();
    } else {
      showBanner('error', res?.ErrorMessage || '建立新資產盤點失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onSubmit() {
  loading.value = true;
  try {
    const res = await apiSubmit();
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '提交個人資產盤點確認成功');
      await loadStaffAssetRows();
    } else {
      showBanner('error', res?.ErrorMessage || '提交個人資產盤點確認失敗');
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
    const res = await apiInform();
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '已發送未盤點人員提醒通知');
    } else {
      showBanner('error', res?.ErrorMessage || '發送提醒通知失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  refreshAll();
});
</script>

<style scoped>
.asset-mgmt-view {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.mgmt-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.mgmt-header h1 {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
}

.mgmt-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-switch-panel {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-pill {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}

.mode-pill.is-mock {
  background: #fef3c7;
  color: #92400e;
}

.mode-pill.is-live {
  background: #dcfce7;
  color: #166534;
}

.switch-control {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}

.switch-control input {
  display: none;
}

.switch-slider {
  position: relative;
  width: 38px;
  height: 20px;
  background: #cbd5e1;
  border-radius: 999px;
  transition: background-color 0.2s;
}

.switch-slider::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  background: #ffffff;
  border-radius: 50%;
  transition: transform 0.2s;
}

.switch-control input:checked + .switch-slider {
  background: #2563eb;
}

.switch-control input:checked + .switch-slider::after {
  transform: translateX(18px);
}

.switch-label {
  font-size: 13px;
  font-weight: 600;
}

.alert-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 600;
}

.alert-box.is-info {
  background: #eff6ff;
  color: #1e40af;
  border: 1px solid #bfdbfe;
}

.alert-box.is-success {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}

.alert-box.is-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.alert-close-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: inherit;
}

.card-panel {
  background: #ffffff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.panel-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-title-row h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.title-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.badge-pill {
  font-size: 12px;
  font-weight: 600;
  background: #f3f4f6;
  color: #374151;
  padding: 4px 10px;
  border-radius: 999px;
}

.controls-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  align-items: end;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.form-field select,
.form-field input {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #ffffff;
}

.action-buttons {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.excel-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.file-caption {
  font-size: 12px;
  color: #4b5563;
}

.mt-12 {
  margin-top: 12px;
}

.btn {
  height: 34px;
  padding: 0 12px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: #2563eb;
  color: #ffffff;
}

.btn-success {
  background: #059669;
  color: #ffffff;
}

.btn-warning {
  background: #d97706;
  color: #ffffff;
}

.btn-secondary {
  background: #e5e7eb;
  color: #374151;
}

.btn-danger-outline {
  background: #ffffff;
  color: #dc2626;
  border: 1px solid #fca5a5;
}

.table-container {
  overflow-x: auto;
}

.data-grid {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.data-grid th,
.data-grid td {
  padding: 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  vertical-align: middle;
}

.data-grid th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.code-chip {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
}

.inline-input {
  width: 100%;
  min-width: 110px;
  height: 30px;
  padding: 0 6px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
}

.row-actions {
  display: flex;
  gap: 6px;
  white-space: nowrap;
}

.btn-mini {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-warn {
  background: #fef3c7;
  color: #92400e;
}

.btn-del {
  background: #fee2e2;
  color: #991b1b;
}

.empty-cell {
  text-align: center !important;
  padding: 20px !important;
  color: #6b7280;
}
</style>