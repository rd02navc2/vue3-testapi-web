<template>
  <div class="asset-admin-container">
    <!-- 頂部工具列 -->
    <header class="page-header">
      <div>
        <h2>資產盤點管理作業</h2>
        <span class="subtitle">管理盤點梯次、Excel 批次匯入、明細異動與資產報廢</span>
      </div>
      <div class="header-actions">
        <button class="btn btn-primary" :disabled="loading" @click="handleNewAsset">
          + 發起新盤點
        </button>
        <button class="btn btn-secondary" :disabled="loading" @click="triggerFileInput">
          匯入 Excel 盤點單
        </button>
        <input
          ref="fileInputRef"
          type="file"
          accept=".xlsx,.xls"
          style="display: none"
          @change="handleFileUpload"
        />
        <button class="btn btn-warning" :disabled="loading" @click="handleInform">
          催辦未盤點通知
        </button>
      </div>
    </header>

    <!-- 匯入預覽模式橫幅 (API 4 & 5) -->
    <section v-if="importMode" class="import-preview-card">
      <div class="import-banner">
        <div>
          <strong>Excel 匯入預覽模式</strong>：檔案「{{ importFileName }}」，共
          <span class="highlight">{{ importRows.length }}</span> 筆資料（尚未寫入資料庫）
        </div>
        <div class="banner-btns">
          <button class="btn btn-success" :disabled="loading" @click="handleConfirmImport">
            確認寫入今日盤點單
          </button>
          <button class="btn btn-ghost" @click="cancelImport">取消匯入</button>
        </div>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>財產編號 (self_no)</th>
              <th>資產類別 (type)</th>
              <th>型號 (model_no)</th>
              <th>品名規格 (prod_desc)</th>
              <th>保管人工號</th>
              <th>保管人姓名</th>
              <th>部門 / 職稱</th>
              <th>歷史備註</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, idx) in importRows" :key="idx">
              <td>{{ item.self_no }}</td>
              <td>{{ item.type }}</td>
              <td>{{ item.model_no }}</td>
              <td>{{ item.prod_desc }}</td>
              <td>{{ item.owner_id }}</td>
              <td>{{ item.owner_name || '-' }}</td>
              <td>{{ [item.dept_name, item.title].filter(Boolean).join(' / ') || '-' }}</td>
              <td>{{ item.memo_hist || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 正常盤點管理主畫面 -->
    <div v-else class="main-split-layout">
      <!-- 左側：盤點日期主檔清單 (API 1 & 7) -->
      <aside class="sidebar-panel">
        <div class="panel-title">
          <span>盤點梯次清單</span>
          <button class="btn-icon" title="重新整理" @click="fetchHeaders">↻</button>
        </div>

        <div v-if="headerList.length === 0" class="empty-tip">尚無盤點紀錄</div>

        <ul class="date-list">
          <li
            v-for="h in headerList"
            :key="h.inventory_date"
            :class="['date-item', { active: selectedDate === h.inventory_date }]"
            @click="selectInventoryDate(h)"
          >
            <div class="date-item-top">
              <span class="date-text">{{ h.inventory_date }}</span>
              <span :class="['badge', h.close_date ? 'badge-closed' : 'badge-open']">
                {{ h.close_date ? '已結案' : '盤點中' }}
              </span>
            </div>
            <div class="date-item-meta">
              <span class="type-tag">{{ h.generate_type }}</span>
              <span class="remark-text" :title="h.remark">{{ h.remark || '無備註' }}</span>
            </div>
            <div v-if="h.close_date" class="close-time">結案：{{ h.close_date }}</div>
          </li>
        </ul>
      </aside>

      <!-- 右側：資產盤點明細表 (API 2, 3, 6, 8, 9) -->
      <main class="content-panel">
        <div class="toolbar">
          <div class="toolbar-left">
            <h3>
              盤點明細：<span>{{ selectedDate || '請選擇左側日期' }}</span>
            </h3>
            <input
              v-model.trim="keyword"
              type="text"
              class="search-input"
              placeholder="搜尋財產編號 / 保管人 / 部門..."
            />
            <select v-model="sortField" class="select-control" @change="fetchInventoryDetails">
              <option value="self_no">依財產編號排序</option>
              <option value="dept_name">依部門排序</option>
              <option value="owner_name">依保管人排序</option>
              <option value="model_no">依型號排序</option>
            </select>
            <button class="btn btn-ghost btn-sm" @click="toggleSortOrder">
              {{ sortOrder === 'ASC' ? '↑ 升冪' : '↓ 降冪' }}
            </button>
          </div>

          <div class="toolbar-right" v-if="selectedDate">
            <button class="btn btn-outline btn-sm" @click="addNewRow">+ 新增一筆資產</button>
            <button class="btn btn-success btn-sm" :disabled="loading" @click="handleSaveAssets">
              儲存異動
            </button>
            <button class="btn btn-danger btn-sm" :disabled="loading" @click="handleDeleteAll">
              刪除整批盤點
            </button>
          </div>
        </div>

        <!-- 統計摘要列 -->
        <div v-if="selectedDate" class="summary-bar">
          <span>總筆數：<strong>{{ detailRows.length }}</strong></span>
          <span>已確認：<strong>{{ confirmedCount }}</strong></span>
          <span>未確認：<strong>{{ detailRows.length - confirmedCount }}</strong></span>
        </div>

        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 130px">財產編號</th>
                <th style="width: 150px">資產類別</th>
                <th style="width: 150px">型號</th>
                <th style="width: 180px">品名規格</th>
                <th style="width: 100px">保管人工號</th>
                <th style="width: 130px">保管人 / 部門</th>
                <th style="width: 150px">確認狀態</th>
                <th style="width: 160px">備註 / 維護紀錄</th>
                <th style="width: 130px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredDetails.length === 0">
                <td colspan="9" class="text-center">查無符合條件的資產明細</td>
              </tr>
              <tr v-for="(row, index) in filteredDetails" :key="row._tempKey || row.self_no">
                <!-- 財產編號：僅新增列可編輯 -->
                <td>
                  <input
                    v-if="row._isNew"
                    v-model.trim="row.self_no"
                    class="cell-input"
                    placeholder="輸入財產編號"
                  />
                  <strong v-else>{{ row.self_no }}</strong>
                </td>

                <!-- 資產類別 (對齊 API 3 下拉選單) -->
                <td>
                  <select v-model="row.type" class="cell-select">
                    <option value="">- 請選擇 -</option>
                    <option
                      v-for="opt in assetTypeOptions"
                      :key="opt.value"
                      :value="opt.label"
                    >
                      {{ opt.label }}
                    </option>
                  </select>
                </td>

                <td>
                  <input v-model="row.model_no" class="cell-input" placeholder="型號" />
                </td>

                <td>
                  <input v-model="row.prod_desc" class="cell-input" placeholder="品名描述" />
                </td>

                <td>
                  <input v-model.trim="row.owner_id" class="cell-input" placeholder="員工代號" />
                </td>

                <td>
                  <div class="owner-info">
                    <span>{{ row.owner_name || '儲存後帶入' }}</span>
                    <small>{{ row.dept_name }} {{ row.title }}</small>
                  </div>
                </td>

                <td>
                  <span v-if="row.confirm_date" class="status-ok">
                    ✔ {{ row.confirm_date }}
                  </span>
                  <span v-else class="status-pending">待確認</span>
                </td>

                <td>
                  <input
                    v-model="row.memo_hist"
                    class="cell-input"
                    placeholder="盤點備註"
                    style="margin-bottom: 4px"
                  />
                  <input
                    v-model="row.maintain_hist"
                    class="cell-input"
                    placeholder="維護紀錄"
                  />
                </td>

                <td class="action-cell">
                  <template v-if="!row._isNew">
                    <button
                      class="btn-link text-warning"
                      title="資產報廢"
                      @click="handleScrap(row)"
                    >
                      報廢
                    </button>
                    <button
                      class="btn-link text-danger"
                      title="刪除此筆"
                      @click="handleDeleteOne(row)"
                    >
                      刪除
                    </button>
                  </template>
                  <button
                    v-else
                    class="btn-link text-muted"
                    @click="removeNewRow(index)"
                  >
                    移除
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { assetApi } from '@/api/assetApi';

const loading = ref(false);
const headerList = ref([]);
const selectedDate = ref('');
const detailRows = ref([]);
const assetTypeOptions = ref([]);

// 篩選與排序
const keyword = ref('');
const sortField = ref('self_no');
const sortOrder = ref('ASC');

// Excel 匯入預覽狀態
const fileInputRef = ref(null);
const importMode = ref(false);
const importFileName = ref('');
const importRows = ref([]);

const filteredDetails = computed(() => {
  if (!keyword.value) return detailRows.value;
  const kw = keyword.value.toLowerCase();
  return detailRows.value.filter(
    (r) =>
      (r.self_no && r.self_no.toLowerCase().includes(kw)) ||
      (r.owner_name && r.owner_name.toLowerCase().includes(kw)) ||
      (r.owner_id && r.owner_id.toLowerCase().includes(kw)) ||
      (r.dept_name && r.dept_name.toLowerCase().includes(kw)) ||
      (r.model_no && r.model_no.toLowerCase().includes(kw))
  );
});

const confirmedCount = computed(
  () => detailRows.value.filter((r) => Boolean(r.confirm_date)).length
);

// 初始化載入盤點日期與資產類別
onMounted(async () => {
  await Promise.all([fetchAssetTypes(), fetchHeaders()]);
});

async function fetchAssetTypes() {
  try {
    assetTypeOptions.value = await assetApi.getAssetTypeOptions();
  } catch (err) {
    console.error('載入資產類別失敗:', err);
  }
}

async function fetchHeaders() {
  loading.value = true;
  try {
    const res = await assetApi.getInventoryDate();
    headerList.value = res.rows || [];
    if (headerList.value.length > 0 && !selectedDate.value) {
      selectedDate.value = headerList.value[0].inventory_date;
      await fetchInventoryDetails();
    }
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

async function selectInventoryDate(header) {
  selectedDate.value = header.inventory_date;
  await fetchInventoryDetails();
}

async function fetchInventoryDetails() {
  if (!selectedDate.value) return;
  loading.value = true;
  try {
    const res = await assetApi.getAssetInventory({
      inventory_date: selectedDate.value,
      sidx: sortField.value,
      sord: sortOrder.value,
    });
    detailRows.value = res.rows || [];
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

function toggleSortOrder() {
  sortOrder.value = sortOrder.value === 'ASC' ? 'DESC' : 'ASC';
  fetchInventoryDetails();
}

// 10. 發起新盤點
async function handleNewAsset() {
  if (!confirm('確定要發起新的個人設備資產盤點並寄送通知信給全體同仁嗎？')) return;
  loading.value = true;
  try {
    const res = await assetApi.newAsset();
    alert(res.Message || '盤點發起成功');
    selectedDate.value = '';
    await fetchHeaders();
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

// 4. 上傳 Excel 檔案
function triggerFileInput() {
  fileInputRef.value?.click();
}

async function handleFileUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  loading.value = true;
  try {
    const res = await assetApi.uploadExcel(file);
    importFileName.value = res.FileName || file.name;
    importRows.value = res.rows || [];
    importMode.value = true;
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
    event.target.value = '';
  }
}

// 5. 確認儲存匯入資料
async function handleConfirmImport() {
  if (importRows.value.length === 0) return;
  loading.value = true;
  try {
    const res = await assetApi.saveImport(importRows.value);
    alert(res.Message || '匯入成功');
    importMode.value = false;
    importRows.value = [];
    selectedDate.value = '';
    await fetchHeaders();
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

function cancelImport() {
  importMode.value = false;
  importRows.value = [];
}

// 行內新增一筆資產
function addNewRow() {
  detailRows.value.unshift({
    _isNew: true,
    _tempKey: Date.now(),
    inventory_date: selectedDate.value,
    self_no: '',
    model_no: '',
    type: '',
    prod_desc: '',
    owner_id: '',
    owner_name: '',
    dept_name: '',
    title: '',
    memo_hist: '',
    maintain_hist: '',
    confirm_date: '',
  });
}

function removeNewRow(idx) {
  detailRows.value.splice(idx, 1);
}

// 6. 儲存資產盤點異動
async function handleSaveAssets() {
  if (!selectedDate.value) return;
  const invalid = detailRows.value.some((r) => !r.self_no || !r.self_no.trim());
  if (invalid) {
    alert('請確認所有資產皆已填寫「財產編號 (self_no)」');
    return;
  }

  loading.value = true;
  try {
    const res = await assetApi.saveAsset(selectedDate.value, detailRows.value);
    alert(res.Message || '盤點資料儲存成功');
    await fetchHeaders();
    await fetchInventoryDetails();
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

// 7. 刪除整批盤點資料
async function handleDeleteAll() {
  if (!confirm(`確定要刪除盤點日期【${selectedDate.value}】的所有主檔與明細資料嗎？此操作無法復原！`)) {
    return;
  }
  loading.value = true;
  try {
    const res = await assetApi.deleteAll(selectedDate.value);
    alert(res.Message || '刪除成功');
    selectedDate.value = '';
    detailRows.value = [];
    await fetchHeaders();
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

// 8. 刪除單筆資產
async function handleDeleteOne(row) {
  if (!confirm(`確定要從本次盤點中刪除財產編號【${row.self_no}】嗎？`)) return;
  loading.value = true;
  try {
    const res = await assetApi.deleteAsset(selectedDate.value, row.self_no);
    alert(res.Message || '單筆資產刪除成功');
    await fetchInventoryDetails();
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

// 9. 資產報廢
async function handleScrap(row) {
  if (!confirm(`確定要將財產編號【${row.self_no}】(${row.model_no}) 轉為報廢嗎？報廢後將從盤點清單移除並寫入報廢檔。`)) {
    return;
  }
  loading.value = true;
  try {
    const res = await assetApi.scrapAsset(selectedDate.value, row.self_no);
    alert(res.Message || '報廢成功');
    await fetchInventoryDetails();
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

// 14. 發送未盤點提醒通知
async function handleInform() {
  if (!confirm('確定要向所有尚未完成盤點確認的同仁發送提醒通知信嗎？')) return;
  loading.value = true;
  try {
    const res = await assetApi.informUnconfirmed();
    alert(res.Message || '通知已發送');
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.asset-admin-container {
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
  background: #f5f7fa;
  min-height: 100vh;
  color: #1f2937;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 16px 24px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  margin-bottom: 16px;
}
.page-header h2 {
  margin: 0;
  font-size: 20px;
}
.subtitle {
  font-size: 13px;
  color: #6b7280;
}
.header-actions {
  display: flex;
  gap: 10px;
}
.main-split-layout {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 16px;
}
.sidebar-panel,
.content-panel,
.import-preview-card {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  padding: 16px;
}
.panel-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 12px;
}
.date-list {
  list-style: none;
  padding: 0;
  margin: 0;
  max-height: 72vh;
  overflow-y: auto;
}
.date-item {
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.15s;
}
.date-item:hover {
  border-color: #3b82f6;
}
.date-item.active {
  background: #eff6ff;
  border-color: #2563eb;
}
.date-item-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.date-text {
  font-weight: 700;
  font-size: 15px;
}
.badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 12px;
}
.badge-open {
  background: #fef3c7;
  color: #b45309;
}
.badge-closed {
  background: #d1fae5;
  color: #065f46;
}
.date-item-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #4b5563;
}
.type-tag {
  background: #e5e7eb;
  padding: 1px 6px;
  border-radius: 4px;
  white-space: nowrap;
}
.remark-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.close-time {
  font-size: 11px;
  color: #9ca3af;
  margin-top: 4px;
}
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}
.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.toolbar h3 {
  margin: 0 8px 0 0;
  font-size: 16px;
}
.search-input,
.select-control {
  padding: 6px 10px;
  border: 1px solid #d1d5db;
  border-radius: 5px;
  font-size: 13px;
}
.summary-bar {
  display: flex;
  gap: 20px;
  background: #f9fafb;
  padding: 8px 14px;
  border-radius: 6px;
  font-size: 13px;
  margin-bottom: 12px;
}
.table-wrapper {
  overflow-x: auto;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th,
.data-table td {
  border-bottom: 1px solid #e5e7eb;
  padding: 8px 10px;
  text-align: left;
  vertical-align: middle;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
}
.cell-input,
.cell-select {
  width: 100%;
  box-sizing: border-box;
  padding: 4px 6px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
}
.owner-info {
  display: flex;
  flex-direction: column;
}
.owner-info small {
  color: #6b7280;
  font-size: 11px;
}
.status-ok {
  color: #059669;
  font-weight: 500;
  font-size: 12px;
}
.status-pending {
  color: #d97706;
  font-weight: 500;
  font-size: 12px;
}
.import-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  padding: 12px 16px;
  border-radius: 6px;
  margin-bottom: 14px;
}
.btn {
  padding: 7px 14px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn:disabled {
  opacity: 0.6;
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
.btn-secondary {
  background: #4f46e5;
  color: #fff;
}
.btn-success {
  background: #059669;
  color: #fff;
}
.btn-warning {
  background: #d97706;
  color: #fff;
}
.btn-danger {
  background: #dc2626;
  color: #fff;
}
.btn-outline {
  background: #fff;
  border: 1px solid #2563eb;
  color: #2563eb;
}
.btn-ghost {
  background: #f3f4f6;
  color: #374151;
}
.btn-link {
  background: none;
  border: none;
  cursor: pointer;
  padding: 2px 6px;
  font-size: 12px;
  text-decoration: underline;
}
.text-warning {
  color: #d97706;
}
.text-danger {
  color: #dc2626;
}
.text-muted {
  color: #6b7280;
}
.text-center {
  text-align: center;
  color: #9ca3af;
  padding: 24px;
}
</style>