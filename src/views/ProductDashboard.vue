<script setup>
import { ref, computed, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  fetchProducts,
  fetchProductDetail,
  submitProductAction,
  saveNewProduct,
  resetMockProducts,
} from '../api/productApi.js';

const platforms = ['momo', 'Yahoo', 'Rakuten', 'PChome'];
const useMock = ref(getUseMock());

const filters = ref({
  platform: 'momo',
  status_id: '',
  key: '',
  page: 1,
  rows: 10,
});

const loading = ref(false);
const rows = ref([]);
const totalPages = ref(1);
const totalRecords = ref(0);
const selectedKeys = ref([]);
const message = ref({ type: '', text: '' });

// 新增商品 Modal 狀態
const showCreateModal = ref(false);
const newProduct = ref({
  c_no: 'C001',
  CustomizedMainProductId: '',
  ProductName: '',
  momo: 'Y',
  Yahoo: 'N',
  Rakuten: 'N',
  PChome: 'N',
  MarketPrice: 1200,
  SalePrice: 950,
  CostPrice: 600,
  inv_qty: '50',
  brief_desc: '',
  detail_desc: '',
});

// 明細檢視狀態
const detailData = ref(null);
const showDetailModal = ref(false);

const kpiStats = computed(() => {
  const list = rows.value;
  const pending = list.filter((r) => r.status_id === '0' || r.status_id === '00').length;
  const online = list.filter((r) => r.status_id === '1').length;
  const offline = list.filter((r) => r.status_id === '2').length;
  const avgMargin =
    list.length > 0
      ? Math.round(list.reduce((acc, cur) => acc + Number(cur.CommissionRate || 0), 0) / list.length)
      : 0;
  return { pending, online, offline, avgMargin };
});

function rowKey(item) {
  return `${item.c_no}::${item.CustomizedMainProductId}`;
}

const allSelected = computed(
  () => rows.value.length > 0 && rows.value.every((r) => selectedKeys.value.includes(rowKey(r)))
);

function toggleSelectAll(e) {
  if (e.target.checked) {
    selectedKeys.value = rows.value.map(rowKey);
  } else {
    selectedKeys.value = [];
  }
}

function setFeedback(type, text) {
  message.value = { type, text };
}

async function toggleMockMode() {
  useMock.value = setUseMock(!useMock.value);
  setFeedback(
    'success',
    useMock.value ? '已切換為 Mock 模式（本地假資料）' : '已切換為真實 API 模式（走 VITE_YAHOO_API_BASE）'
  );
  await loadData(1);
}

async function loadData(targetPage = filters.value.page) {
  filters.value.page = targetPage;
  loading.value = true;
  try {
    const res = await fetchProducts(filters.value);
    if (res.Success === 'Y') {
      rows.value = res.rows || [];
      totalPages.value = res.total || 1;
      totalRecords.value = res.records || 0;
      selectedKeys.value = [];
    } else {
      setFeedback('error', res.ErrorMessage || '查詢失敗');
    }
  } catch (err) {
    setFeedback('error', err.message || '網路請求發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function handleAction(action) {
  const picked = rows.value.filter((r) => selectedKeys.value.includes(rowKey(r)));
  if (picked.length === 0) {
    setFeedback('error', '請先勾選至少一筆商品資料');
    return;
  }

  const select_data = picked.map((r) => ({
    platform: r.platform || filters.value.platform,
    c_no: r.c_no,
    CustomizedMainProductId: r.CustomizedMainProductId,
  }));

  loading.value = true;
  try {
    const res = await submitProductAction({ action, select_data });
    if (res.Success === 'Y') {
      setFeedback('success', `動作 [${action}] 執行成功（共 ${select_data.length} 筆）`);
      await loadData(filters.value.page);
    } else {
      setFeedback('error', res.ErrorMessage || `動作 [${action}] 執行失敗`);
    }
  } finally {
    loading.value = false;
  }
}

async function handleInspect(item) {
  const res = await fetchProductDetail({
    c_no: item.c_no,
    CustomizedMainProductId: item.CustomizedMainProductId,
  });
  if (res.Success === 'Y') {
    detailData.value = res;
    showDetailModal.value = true;
  }
}

async function handleCreateSubmit() {
  if (!newProduct.value.CustomizedMainProductId.trim() || !newProduct.value.ProductName.trim()) {
    setFeedback('error', '請填寫主貨號與商品名稱');
    return;
  }
  const payload = {
    ...newProduct.value,
    momo_MarketPrice: newProduct.value.MarketPrice,
    momo_SalePrice: newProduct.value.SalePrice,
    momo_CostPrice: newProduct.value.CostPrice,
  };
  const res = await saveNewProduct(payload);
  if (res.Success === 'Y') {
    showCreateModal.value = false;
    newProduct.value.CustomizedMainProductId = '';
    newProduct.value.ProductName = '';
    setFeedback('success', useMock.value ? '新增商品成功（Mock 已寫入清單）' : '新增商品成功');
    await loadData(1);
  } else {
    setFeedback('error', res.ErrorMessage || '新增失敗');
  }
}

function handleResetMock() {
  resetMockProducts();
  setFeedback('success', '已還原初始 Mock 測試資料');
  loadData(1);
}

onMounted(() => {
  loadData(1);
});
</script>

<template>
  <div class="dashboard">
    <header class="topbar">
      <div>
        <h1>商品上下架與審核 Dashboard</h1>
        <p class="subtitle">支援 momo / Yahoo / Rakuten / PChome 商品狀態管理與 Mock 測試</p>
      </div>
      <div class="topbar-actions">
        <label class="mock-switch">
          <input type="checkbox" :checked="useMock" @change="toggleMockMode" />
          <span>{{ useMock ? 'Mock 模式：ON' : 'Mock 模式：OFF（真實 API）' }}</span>
        </label>
        <button class="btn btn-primary" @click="showCreateModal = true">+ 新增商品</button>
        <button v-if="useMock" class="btn btn-ghost" @click="handleResetMock">重設 Mock 資料</button>
      </div>
    </header>

    <div v-if="message.text" :class="['alert', `alert-${message.type}`]">
      {{ message.text }}
    </div>

    <section class="kpi-grid">
      <div class="kpi-card">
        <span class="kpi-label">目前頁面筆數 / 總筆數</span>
        <strong class="kpi-value">{{ rows.length }} / {{ totalRecords }}</strong>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">待審核（本頁）</span>
        <strong class="kpi-value warn">{{ kpiStats.pending }}</strong>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">已上架（本頁）</span>
        <strong class="kpi-value ok">{{ kpiStats.online }}</strong>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">平均毛利率（本頁）</span>
        <strong class="kpi-value">{{ kpiStats.avgMargin }}%</strong>
      </div>
    </section>

    <section class="toolbar">
      <div class="platform-tabs">
        <button
          v-for="p in platforms"
          :key="p"
          :class="['tab-btn', { active: filters.platform === p }]"
          @click="filters.platform = p; loadData(1)"
        >
          {{ p }}
        </button>
      </div>

      <div class="filter-controls">
        <select v-model="filters.status_id" @change="loadData(1)">
          <option value="">全部狀態</option>
          <option value="0">0 - 待審核</option>
          <option value="1">1 - 已上架</option>
          <option value="2">2 - 已下架</option>
        </select>

        <input
          v-model="filters.key"
          type="text"
          placeholder="搜尋貨號、商品ID、品名..."
          @keyup.enter="loadData(1)"
        />
        <button class="btn btn-secondary" @click="loadData(1)">查詢</button>
      </div>
    </section>

    <section class="batch-bar">
      <span>已選 {{ selectedKeys.length }} 筆：</span>
      <button class="btn btn-success" @click="handleAction('ApproveOn')">核准上架 (ApproveOn)</button>
      <button class="btn btn-warning" @click="handleAction('Off')">下架 (Off)</button>
      <button class="btn btn-info" @click="handleAction('ReOn')">重新上架 (ReOn)</button>
      <button class="btn btn-danger" @click="handleAction('Delete')">刪除 (Delete)</button>
    </section>

    <section class="table-wrap">
      <table>
        <thead>
          <tr>
            <th><input type="checkbox" :checked="allSelected" @change="toggleSelectAll" /></th>
            <th>廠商</th>
            <th>主貨號</th>
            <th>平台商品ID</th>
            <th>商品名稱</th>
            <th>狀態</th>
            <th>市價</th>
            <th>網路價</th>
            <th>成本</th>
            <th>毛利率</th>
            <th>庫存</th>
            <th>異動時間</th>
            <th>明細</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="13" class="center">載入中...</td>
          </tr>
          <tr v-else-if="rows.length === 0">
            <td colspan="13" class="center">查無符合條件的商品資料</td>
          </tr>
          <tr v-for="item in rows" :key="rowKey(item)">
            <td>
              <input type="checkbox" :value="rowKey(item)" v-model="selectedKeys" />
            </td>
            <td>{{ item.c_no }} ({{ item.c_name }})</td>
            <td>{{ item.CustomizedMainProductId }}</td>
            <td>{{ item.ProductId || '-' }}</td>
            <td class="prod-name">{{ item.ProductName }}</td>
            <td>
              <span :class="['badge', `st-${item.status_id}`]">
                {{ item.status_name || item.status_id }}
              </span>
            </td>
            <td class="num">{{ item.MarketPrice }}</td>
            <td class="num">{{ item.SalePrice }}</td>
            <td class="num">{{ item.CostPrice }}</td>
            <td class="num">{{ item.CommissionRate }}%</td>
            <td class="num">{{ item.Stock }}</td>
            <td>{{ item.access_date || '-' }}</td>
            <td>
              <button class="btn-link" @click="handleInspect(item)">查看</button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <footer class="pager">
      <button class="btn btn-ghost" :disabled="filters.page <= 1" @click="loadData(filters.page - 1)">
        上一頁
      </button>
      <span>第 {{ filters.page }} / {{ totalPages }} 頁（共 {{ totalRecords }} 筆）</span>
      <button
        class="btn btn-ghost"
        :disabled="filters.page >= totalPages"
        @click="loadData(filters.page + 1)"
      >
        下一頁
      </button>
    </footer>

    <!-- 新增商品 Modal -->
    <div v-if="showCreateModal" class="modal-backdrop" @click.self="showCreateModal = false">
      <div class="modal">
        <h3>新增商品（{{ useMock ? 'Mock' : 'saveProduct' }}）</h3>
        <div class="form-grid">
          <label>
            廠商編號
            <input v-model="newProduct.c_no" type="text" />
          </label>
          <label>
            自訂主貨號
            <input v-model="newProduct.CustomizedMainProductId" type="text" placeholder="例如 M2026099" />
          </label>
          <label class="full">
            商品名稱
            <input v-model="newProduct.ProductName" type="text" placeholder="請輸入商品名稱" />
          </label>
          <label>
            市價
            <input v-model.number="newProduct.MarketPrice" type="number" />
          </label>
          <label>
            網路價
            <input v-model.number="newProduct.SalePrice" type="number" />
          </label>
          <label>
            成本價
            <input v-model.number="newProduct.CostPrice" type="number" />
          </label>
          <label>
            庫存量
            <input v-model="newProduct.inv_qty" type="number" />
          </label>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showCreateModal = false">取消</button>
          <button class="btn btn-primary" @click="handleCreateSubmit">儲存</button>
        </div>
      </div>
    </div>

    <!-- 明細 Modal -->
    <div v-if="showDetailModal" class="modal-backdrop" @click.self="showDetailModal = false">
      <div class="modal wide">
        <h3>商品明細（getProductById）</h3>
        <pre class="json-view">{{ JSON.stringify(detailData, null, 2) }}</pre>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="showDetailModal = false">關閉</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  max-width: 1360px;
  margin: 0 auto;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1f2937;
}
.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.subtitle {
  margin: 4px 0 0;
  color: #6b7280;
  font-size: 14px;
}
.topbar-actions, .batch-bar, .filter-controls, .platform-tabs, .modal-footer {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.mock-switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  background: #f9fafb;
  font-size: 13px;
  cursor: pointer;
  user-select: none;
}
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 14px;
}
.alert-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.alert-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.kpi-card {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 14px;
}
.kpi-label { display: block; font-size: 13px; color: #6b7280; }
.kpi-value { font-size: 22px; margin-top: 6px; display: block; }
.kpi-value.ok { color: #059669; }
.kpi-value.warn { color: #d97706; }
.toolbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.tab-btn {
  padding: 6px 14px;
  border: 1px solid #d1d5db;
  background: #fff;
  border-radius: 6px;
  cursor: pointer;
}
.tab-btn.active {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}
input, select {
  padding: 6px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
}
.batch-bar {
  background: #f3f4f6;
  padding: 10px 12px;
  border-radius: 8px;
  margin-bottom: 12px;
}
.table-wrap {
  overflow-x: auto;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
th, td {
  padding: 10px 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  white-space: nowrap;
}
th { background: #f9fafb; font-weight: 600; }
td.prod-name { white-space: normal; min-width: 220px; }
td.num { text-align: right; }
td.center { text-align: center; padding: 24px; }
.badge {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
}
.st-0, .st-00 { background: #fef3c7; color: #92400e; }
.st-1 { background: #d1fae5; color: #065f46; }
.st-2 { background: #e5e7eb; color: #374151; }
.pager {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 14px;
}
.btn {
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
  font-size: 13px;
}
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #4b5563; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-warning { background: #d97706; color: #fff; }
.btn-info { background: #0284c7; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }
.btn-ghost { background: #fff; color: #374151; border-color: #d1d5db; }
.btn-link { background: none; border: none; color: #2563eb; cursor: pointer; text-decoration: underline; }
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}
.modal {
  background: #fff;
  padding: 20px;
  border-radius: 10px;
  width: 480px;
  max-width: 92vw;
}
.modal.wide { width: 720px; }
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin: 14px 0;
}
.form-grid label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
.form-grid label.full { grid-column: 1 / -1; }
.json-view {
  background: #111827;
  color: #f9fafb;
  padding: 12px;
  border-radius: 6px;
  max-height: 360px;
  overflow: auto;
  font-size: 12px;
}
</style>