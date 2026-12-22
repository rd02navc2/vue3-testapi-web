<template>
  <div class="dashboard-container">
    <!-- 頂部標題與 Mock 開關 -->
    <header class="dashboard-header">
      <div>
        <h2>多平台商品管理 Dashboard</h2>
        <p class="subtitle">對應 ProductController (`/Yahoo/rest/Product`) 全 6 支 API</p>
      </div>
      <div class="header-actions">
        <label class="mock-switch">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleToggleMock"
          />
          <span class="switch-label">
            {{ useMock ? 'Mock 模式：開啟' : 'Mock 模式：關閉 (真實 API)' }}
          </span>
        </label>
        <button class="btn btn-primary" @click="openCreateModal">
          + 新增產品
        </button>
      </div>
    </header>

    <!-- 訊息提示列 -->
    <div v-if="notice.message" :class="['notice-bar', `notice-${notice.type}`]">
      <span>{{ notice.message }}</span>
      <button class="notice-close" @click="notice.message = ''">×</button>
    </div>

    <!-- 篩選列與批次動作 -->
    <section class="toolbar">
      <div class="filters">
        <select v-model="query.platform" @change="fetchProducts(1)">
          <option value="">全部平台</option>
          <option value="Yahoo">Yahoo</option>
          <option value="Rakuten">Rakuten</option>
          <option value="PChome">PChome</option>
          <option value="momo">momo</option>
        </select>

        <select v-model="query.status_id" @change="fetchProducts(1)">
          <option value="">全部狀態</option>
          <option value="0">待審核 (0)</option>
          <option value="00">異動待重審 (00)</option>
          <option value="1">已上架 (1)</option>
          <option value="2">已下架 (2)</option>
        </select>

        <input
          v-model="query.key"
          type="text"
          placeholder="搜尋貨號 / 商品ID / 名稱..."
          @keyup.enter="fetchProducts(1)"
        />
        <button class="btn" @click="fetchProducts(1)">查詢</button>
      </div>

      <div class="batch-actions">
        <span class="selected-count">已選 {{ selectedKeys.length }} 筆</span>
        <button
          class="btn btn-success"
          :disabled="selectedKeys.length === 0 || loading"
          @click="handleBatchAction('ApproveOn')"
        >
          核准上架 (ApproveOn)
        </button>
        <button
          class="btn btn-warning"
          :disabled="selectedKeys.length === 0 || loading"
          @click="handleBatchAction('Off')"
        >
          下架 (Off)
        </button>
        <button
          class="btn btn-info"
          :disabled="selectedKeys.length === 0 || loading"
          @click="handleBatchAction('ReOn')"
        >
          重新上架 (ReOn)
        </button>
        <button
          class="btn btn-danger"
          :disabled="selectedKeys.length === 0 || loading"
          @click="handleBatchAction('Delete')"
        >
          刪除 (Delete)
        </button>
      </div>
    </section>

    <!-- 商品列表表格 -->
    <section class="table-wrapper">
      <div v-if="loading" class="loading-overlay">載入中...</div>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 40px">
              <input
                type="checkbox"
                :checked="isAllSelected"
                @change="toggleSelectAll"
              />
            </th>
            <th>平台</th>
            <th>狀態</th>
            <th>廠商</th>
            <th>主貨號</th>
            <th>商品ID</th>
            <th>商品名稱</th>
            <th class="num">市價</th>
            <th class="num">售價</th>
            <th class="num">成本</th>
            <th class="num">庫存</th>
            <th class="num">佣金率</th>
            <th>異動時間</th>
            <th style="width: 90px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="products.length === 0">
            <td colspan="14" class="empty-row">查無資料</td>
          </tr>
          <tr v-for="row in products" :key="rowKey(row)">
            <td>
              <input
                v-model="selectedKeys"
                type="checkbox"
                :value="rowKey(row)"
              />
            </td>
            <td>
              <span class="badge badge-platform">{{ row.platform }}</span>
            </td>
            <td>
              <span :class="['badge', `status-${row.status_id}`]">
                {{ row.status_name || row.status_id }}
              </span>
            </td>
            <td>{{ row.c_no }} {{ row.c_name }}</td>
            <td>{{ row.CustomizedMainProductId }}</td>
            <td>{{ row.ProductId || '-' }}</td>
            <td class="product-name">{{ row.ProductName }}</td>
            <td class="num">{{ row.MarketPrice }}</td>
            <td class="num">{{ row.SalePrice }}</td>
            <td class="num">{{ row.CostPrice }}</td>
            <td class="num">{{ row.Stock }}</td>
            <td class="num">{{ row.CommissionRate }}%</td>
            <td>{{ row.access_date || '-' }}</td>
            <td>
              <button class="btn btn-sm" @click="openEditModal(row)">
                詳細/編輯
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- 分頁控制 -->
    <footer class="pagination">
      <span>共 {{ pagination.records }} 筆，第 {{ pagination.page }} / {{ pagination.total }} 頁</span>
      <div class="page-controls">
        <button
          class="btn btn-sm"
          :disabled="pagination.page <= 1"
          @click="fetchProducts(pagination.page - 1)"
        >
          上一頁
        </button>
        <button
          class="btn btn-sm"
          :disabled="pagination.page >= pagination.total"
          @click="fetchProducts(pagination.page + 1)"
        >
          下一頁
        </button>
        <select v-model.number="pagination.rows" @change="fetchProducts(1)">
          <option :value="5">5 筆/頁</option>
          <option :value="10">10 筆/頁</option>
          <option :value="20">20 筆/頁</option>
        </select>
      </div>
    </footer>

    <!-- 新增 / 編輯 Modal -->
    <div v-if="modal.visible" class="modal-backdrop">
      <div class="modal-card">
        <div class="modal-header">
          <h3>{{ modal.mode === 'create' ? '新增產品' : '編輯產品明細' }}</h3>
          <button class="notice-close" @click="modal.visible = false">×</button>
        </div>

        <form class="modal-body" @submit.prevent="handleSaveForm">
          <div class="form-grid">
            <label>
              廠商編號 (c_no)
              <input v-model="form.c_no" :disabled="modal.mode === 'edit'" required />
            </label>
            <label>
              主貨號後綴 (CustomizedMainProductId)
              <input
                v-model="form.CustomizedMainProductId"
                :disabled="modal.mode === 'edit'"
                placeholder="例如: P2026009"
                required
              />
            </label>
            <label class="span-2">
              商品名稱 (限 130 字)
              <input v-model="form.ProductName" maxlength="130" required />
            </label>

            <label>
              市價 (MarketPrice)
              <input v-model.number="form.MarketPrice" type="number" required />
            </label>
            <label>
              售價 (SalePrice)
              <input v-model.number="form.SalePrice" type="number" required />
            </label>
            <label>
              成本 (CostPrice)
              <input v-model.number="form.CostPrice" type="number" required />
            </label>
            <label>
              庫存 (inv_qty)
              <input v-model="form.inv_qty" type="number" required />
            </label>

            <div class="span-2 checkbox-row">
              <span>上架平台：</span>
              <label><input v-model="form.Yahoo" true-value="Y" false-value="N" type="checkbox" /> Yahoo</label>
              <label><input v-model="form.Rakuten" true-value="Y" false-value="N" type="checkbox" /> Rakuten</label>
              <label><input v-model="form.PChome" true-value="Y" false-value="N" type="checkbox" /> PChome</label>
              <label><input v-model="form.momo" true-value="Y" false-value="N" type="checkbox" /> momo</label>
            </div>

            <label class="span-2">
              商品簡述 (限 50 字)
              <input v-model="form.brief_desc" maxlength="50" />
            </label>
            <label class="span-2">
              商品介紹 (限 4000 字)
              <textarea v-model="form.detail_desc" rows="3" maxlength="4000"></textarea>
            </label>

            <!-- 圖片上傳區塊 (POST /uploadImage) -->
            <div class="span-2 upload-section">
              <label>
                上傳主圖 (限 1MB 以內，JPG/PNG)
                <input type="file" accept="image/*" @change="handleFileUpload" />
              </label>
              <div v-if="uploadInfo.fileName" class="upload-result">
                已上傳：{{ uploadInfo.fileName }} ({{ uploadInfo.url }})
              </div>
            </div>

            <!-- 編輯模式下顯示規格與平台狀態摘要 -->
            <div v-if="modal.mode === 'edit' && form.SpecDimensionAll?.length" class="span-2 spec-box">
              <strong>現有規格 (SpecDimensionAll)：</strong>
              <ul>
                <li v-for="s in form.SpecDimensionAll" :key="s.MallSpecId || s.SpecDimension">
                  {{ s.SpecDimension }} / 自訂貨號: {{ s.self_p_no }} / 庫存: {{ s.inv_qty }}
                </li>
              </ul>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn" @click="modal.visible = false">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="saving">
              {{ saving ? '儲存中...' : (modal.mode === 'create' ? '確認新增' : '確認更新') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getProductList,
  getProductById,
  saveProduct,
  saveUpdProduct,
  submitProductAction,
  uploadProductImage
} from '../api/productApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const saving = ref(false);
const products = ref([]);
const selectedKeys = ref([]);

const notice = reactive({
  type: 'info',
  message: ''
});

const query = reactive({
  platform: '',
  status_id: '',
  key: ''
});

const pagination = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0
});

const modal = reactive({
  visible: false,
  mode: 'create' // 'create' | 'edit'
});

const uploadInfo = reactive({
  fileName: '',
  url: ''
});

function createDefaultForm() {
  return {
    c_no: 'C001',
    CustomizedMainProductId: '',
    ProductName: '',
    MarketPrice: 0,
    SalePrice: 0,
    CostPrice: 0,
    inv_qty: '10',
    safty_qty: '2',
    buy_qty: '5',
    self_p_no: '',
    ean_p_no: '',
    brief_desc: '',
    detail_desc: '',
    youtube_url: '',
    SpecTypeDimension: '0',
    Yahoo: 'Y',
    Rakuten: 'N',
    PChome: 'N',
    momo: 'N',
    a00_file: '',
    SpecDimensionAll: []
  };
}

const form = reactive(createDefaultForm());

function showNotice(message, type = 'info') {
  notice.message = message;
  notice.type = type;
}

function rowKey(row) {
  return `${row.c_no}::${row.CustomizedMainProductId}::${row.platform}`;
}

const isAllSelected = computed(() => {
  return (
    products.value.length > 0 &&
    products.value.every((row) => selectedKeys.value.includes(rowKey(row)))
  );
});

function toggleSelectAll(e) {
  if (e.target.checked) {
    selectedKeys.value = products.value.map(rowKey);
  } else {
    selectedKeys.value = [];
  }
}

function handleToggleMock(e) {
  const checked = e.target.checked;
  useMock.value = checked;
  setUseMock(checked);
  selectedKeys.value = [];
  showNotice(checked ? '已切換為 Mock 資料模式' : '已切換為真實後端 API 模式', 'info');
  fetchProducts(1);
}

// 呼叫 GET /Product/getProduct
async function fetchProducts(page = pagination.page) {
  loading.value = true;
  pagination.page = page;
  try {
    const res = await getProductList({
      page: pagination.page,
      rows: pagination.rows,
      platform: query.platform,
      status_id: query.status_id,
      key: query.key
    });
    if (res.Success === 'Y') {
      products.value = res.rows || [];
      pagination.total = res.total || 1;
      pagination.records = res.records || 0;
      selectedKeys.value = [];
    } else {
      showNotice(res.ErrorMessage || '查詢產品列表失敗', 'error');
    }
  } catch (err) {
    showNotice(`查詢錯誤: ${err.message}`, 'error');
  } finally {
    loading.value = false;
  }
}

// 呼叫 POST /Product/submit
async function handleBatchAction(action) {
  const select_data = selectedKeys.value.map((k) => {
    const [c_no, CustomizedMainProductId, platform] = k.split('::');
    return { c_no, CustomizedMainProductId, platform };
  });

  if (select_data.length === 0) return;
  if (!window.confirm(`確定要對選取的 ${select_data.length} 筆資料執行「${action}」嗎？`)) {
    return;
  }

  loading.value = true;
  try {
    const res = await submitProductAction({ action, select_data });
    if (res.Success === 'Y') {
      showNotice(`批次動作 ${action} 執行成功`, 'success');
      await fetchProducts(pagination.page);
    } else {
      showNotice(res.ErrorMessage || `批次動作 ${action} 失敗`, 'error');
    }
  } catch (err) {
    showNotice(`執行失敗: ${err.message}`, 'error');
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  Object.assign(form, createDefaultForm());
  uploadInfo.fileName = '';
  uploadInfo.url = '';
  modal.mode = 'create';
  modal.visible = true;
}

// 呼叫 GET /Product/getProductById
async function openEditModal(row) {
  loading.value = true;
  try {
    const detail = await getProductById({
      c_no: row.c_no,
      CustomizedMainProductId: row.CustomizedMainProductId
    });
    if (detail.Success === 'N') {
      showNotice(detail.ErrorMessage || '取得商品明細失敗', 'error');
      return;
    }

    Object.assign(form, createDefaultForm(), {
      c_no: row.c_no,
      CustomizedMainProductId: row.CustomizedMainProductId,
      ProductName: detail.ProductName || row.ProductName,
      MarketPrice: detail.MarketPrice ?? row.MarketPrice,
      SalePrice: detail.SalePrice ?? row.SalePrice,
      CostPrice: detail.CostPrice ?? row.CostPrice,
      inv_qty: detail.inv_qty ?? row.Stock,
      brief_desc: detail.brief_desc || '',
      detail_desc: detail.detail_desc || '',
      Yahoo: detail.Yahoo || 'N',
      Rakuten: detail.Rakuten || 'N',
      PChome: detail.PChome || 'N',
      momo: detail.momo || 'N',
      a00_file: detail.a00 || '',
      SpecDimensionAll: detail.SpecDimensionAll || []
    });

    uploadInfo.fileName = detail.a00 || '';
    uploadInfo.url = detail.a00 || '';
    modal.mode = 'edit';
    modal.visible = true;
  } catch (err) {
    showNotice(`取得明細錯誤: ${err.message}`, 'error');
  } finally {
    loading.value = false;
  }
}

// 呼叫 POST /Product/uploadImage
async function handleFileUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    const res = await uploadProductImage(file, form.c_no);
    if (res.Success === 'Y') {
      uploadInfo.fileName = res.FileName;
      uploadInfo.url = `${res.ImageURL}/${res.CNO}/${res.FileName}`;
      form.a00_file = uploadInfo.url;
      showNotice(`圖片 ${res.FileName} 上傳成功`, 'success');
    } else {
      showNotice(res.ErrorMessage || '圖片上傳失敗', 'error');
    }
  } catch (err) {
    showNotice(`圖片上傳錯誤: ${err.message}`, 'error');
  }
}

// 呼叫 POST /Product/saveProduct 或 POST /Product/saveUpdProduct
async function handleSaveForm() {
  saving.value = true;
  try {
    const payload = { ...form };
    let res;
    if (modal.mode === 'create') {
      res = await saveProduct(payload);
    } else {
      res = await saveUpdProduct(payload);
    }

    if (
      res.Success === 'Y' ||
      res.Success === 'R' ||
      res.Success_Rakuten === 'Y' ||
      res.Success_Rakuten === 'R' ||
      res.Success_PChome === 'Y' ||
      res.Success_PChome === 'R' ||
      res.Success_momo === 'Y' ||
      res.Success_momo === 'R'
    ) {
      const needReapprove =
        res.Success === 'R' ||
        res.Success_Rakuten === 'R' ||
        res.Success_PChome === 'R' ||
        res.Success_momo === 'R';
      showNotice(
        needReapprove
          ? '更新成功（核心財務欄位或名稱異動，狀態已轉為 00 異動待重審）'
          : modal.mode === 'create'
          ? '新增產品成功'
          : '更新產品成功',
        'success'
      );
      modal.visible = false;
      await fetchProducts(modal.mode === 'create' ? 1 : pagination.page);
    } else {
      showNotice(res.ErrorMessage || '儲存失敗', 'error');
    }
  } catch (err) {
    showNotice(`儲存錯誤: ${err.message}`, 'error');
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  fetchProducts(1);
});
</script>

<style scoped>
.dashboard-container {
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1f2937;
  background: #f8fafc;
  min-height: 100vh;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.dashboard-header h2 {
  margin: 0;
  font-size: 22px;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.mock-switch {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #ffffff;
  border: 1px solid #d1d5db;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}

.notice-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 14px;
}

.notice-info { background: #e0f2fe; color: #075985; }
.notice-success { background: #dcfce7; color: #166534; }
.notice-error { background: #fee2e2; color: #991b1b; }

.notice-close {
  border: none;
  background: transparent;
  font-size: 18px;
  cursor: pointer;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px;
  background: #ffffff;
  padding: 12px 16px;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  margin-bottom: 14px;
}

.filters, .batch-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.filters select, .filters input {
  padding: 6px 10px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 13px;
}

.selected-count {
  font-size: 13px;
  color: #4b5563;
  margin-right: 4px;
}

.btn {
  padding: 6px 12px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: #ffffff;
  cursor: pointer;
  font-size: 13px;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-sm { padding: 4px 8px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; border-color: #2563eb; }
.btn-success { background: #16a34a; color: #fff; border-color: #16a34a; }
.btn-warning { background: #d97706; color: #fff; border-color: #d97706; }
.btn-info { background: #0284c7; color: #fff; border-color: #0284c7; }
.btn-danger { background: #dc2626; color: #fff; border-color: #dc2626; }

.table-wrapper {
  position: relative;
  background: #ffffff;
  border-radius: 8px;
  overflow-x: auto;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.loading-overlay {
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.data-table th, .data-table td {
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}

.data-table th {
  background: #f1f5f9;
  font-weight: 600;
  white-space: nowrap;
}

.data-table .num { text-align: right; }
.empty-row { text-align: center; color: #6b7280; padding: 24px; }
.product-name { max-width: 240px; }

.badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  white-space: nowrap;
}

.badge-platform { background: #ede9fe; color: #5b21b6; }
.status-0 { background: #fef3c7; color: #92400e; }
.status-00 { background: #ffedd5; color: #9a3412; }
.status-1 { background: #dcfce7; color: #166534; }
.status-2 { background: #e5e7eb; color: #374151; }

.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 14px;
  font-size: 13px;
}

.page-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.modal-card {
  width: 680px;
  max-width: 95vw;
  max-height: 90vh;
  overflow-y: auto;
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  border-bottom: 1px solid #e5e7eb;
}

.modal-header h3 { margin: 0; }
.modal-body { padding: 16px 20px; }

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form-grid label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
}

.form-grid input, .form-grid textarea {
  padding: 6px 10px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 13px;
}

.span-2 { grid-column: span 2; }

.checkbox-row {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 13px;
}

.checkbox-row label {
  flex-direction: row;
  align-items: center;
  gap: 4px;
}

.upload-section {
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  padding: 10px;
  border-radius: 6px;
}

.upload-result {
  margin-top: 6px;
  font-size: 12px;
  color: #166534;
}

.spec-box {
  background: #f1f5f9;
  padding: 10px;
  border-radius: 6px;
  font-size: 12px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
}
</style>