<template>
  <div class="shipping-dashboard">
    <!-- 頂部標題與 Mock 開關 -->
    <header class="dashboard-header">
      <div>
        <h1>出貨與撿貨作業 Dashboard</h1>
        <p class="subtitle">整合多平台出貨單確認與撿貨庫存檢核（Shipping &amp; Pick Console）</p>
      </div>

      <div class="mock-switch-box">
        <span :class="['mode-badge', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式（本地假資料）' : 'LIVE 模式（後端 API）' }}
        </span>
        <label class="toggle-switch">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleToggleMock($event.target.checked)"
          />
          <span class="toggle-slider"></span>
          <span class="toggle-label">Mock 開關</span>
        </label>
      </div>
    </header>

    <!-- 查詢篩選區 -->
    <section class="filter-card">
      <div class="filter-grid">
        <div class="form-group">
          <label for="platformSelect">銷售平台</label>
          <select
            id="platformSelect"
            v-model="filters.platform"
            @change="handlePlatformChange"
          >
            <option value="Yahoo">Yahoo</option>
            <option value="Rakuten">Rakuten</option>
            <option value="PChome">PChome</option>
          </select>
        </div>

        <div class="form-group">
          <label for="startDate">轉單起始日 (sale_s_date)</label>
          <input id="startDate" type="date" v-model="filters.sale_s_date" />
        </div>

        <div class="form-group">
          <label for="endDate">轉單結束日 (sale_e_date)</label>
          <input id="endDate" type="date" v-model="filters.sale_e_date" />
        </div>

        <div class="form-group">
          <label for="keywordInput">訂單 / 商品 / 買家關鍵字</label>
          <input
            id="keywordInput"
            type="text"
            v-model.trim="filters.keyword"
            placeholder="輸入 order_id、ProductId 或買家姓名"
          />
        </div>

        <div class="form-actions">
          <button
            class="btn btn-primary"
            :disabled="loading"
            @click="loadAllData"
          >
            {{ loading ? '查詢中...' : '查詢資料' }}
          </button>
          <button
            class="btn btn-secondary"
            :disabled="loading"
            @click="resetFilters"
          >
            重設條件
          </button>
        </div>
      </div>
    </section>

    <!-- 訊息提示列 -->
    <div v-if="alertMsg.text" :class="['alert-banner', `is-${alertMsg.type}`]">
      <span>{{ alertMsg.text }}</span>
      <button class="alert-close" @click="alertMsg.text = ''">✕</button>
    </div>

    <!-- KPI 摘要列 -->
    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">篩選出貨筆數</div>
        <div class="kpi-value">{{ filteredOrders.length }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">出貨商品總數量</div>
        <div class="kpi-value">{{ totalOrderQty }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">出貨小計總額</div>
        <div class="kpi-value">NT$ {{ formatNumber(totalSubtotal) }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">商品成本總額</div>
        <div class="kpi-value">NT$ {{ formatNumber(totalCostPrice) }}</div>
      </div>
    </section>

    <!-- 分頁與批次操作列 -->
    <section class="content-card">
      <div class="toolbar">
        <div class="tab-group">
          <button
            :class="['tab-btn', activeTab === 'shipping' ? 'is-active' : '']"
            @click="activeTab = 'shipping'"
          >
            出貨確認清單 ({{ filteredOrders.length }})
          </button>
          <button
            :class="['tab-btn', activeTab === 'pick' ? 'is-active' : '']"
            @click="activeTab = 'pick'"
          >
            撿貨彙總清單 ({{ filteredPickList.length }})
          </button>
        </div>

        <div v-if="activeTab === 'shipping'" class="batch-actions">
          <span class="selected-hint">已勾選 {{ selectedKeys.length }} 筆</span>
          <button
            class="btn btn-success"
            :disabled="submitting || selectedKeys.length === 0"
            @click="handleBatchConfirm"
          >
            {{ submitting ? '出貨送出中...' : '批次確認出貨' }}
          </button>
        </div>
      </div>

      <!-- Tab 1: 出貨確認清單 -->
      <div v-if="activeTab === 'shipping'" class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th class="col-check">
                <input
                  type="checkbox"
                  :checked="isAllSelected"
                  @change="toggleSelectAll($event.target.checked)"
                />
              </th>
              <th>平台</th>
              <th>訂單編號 / 交易序號</th>
              <th>買家 / 收件人</th>
              <th>商品編號 / 名稱 / 規格</th>
              <th class="col-num">數量</th>
              <th class="col-num">小計</th>
              <th>物流商 (ShippingSupplier)</th>
              <th>物流單號 (ShippingNo)</th>
              <th>最晚出貨日</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredOrders.length === 0">
              <td colspan="11" class="empty-cell">查無符合條件的出貨訂單</td>
            </tr>
            <tr
              v-for="row in filteredOrders"
              :key="getRowKey(row)"
              :class="{ 'is-selected': selectedKeys.includes(getRowKey(row)) }"
            >
              <td class="col-check">
                <input
                  type="checkbox"
                  :checked="selectedKeys.includes(getRowKey(row))"
                  @change="toggleRowSelect(row, $event.target.checked)"
                />
              </td>
              <td>
                <span class="platform-tag">{{ row.platform }}</span>
              </td>
              <td>
                <div class="primary-text">{{ row.order_id }}</div>
                <div class="sub-text">{{ row.transaction_id }}</div>
              </td>
              <td>
                <div class="primary-text">{{ row.BuyerName || '-' }}</div>
                <div class="sub-text">收件：{{ row.ReceiverName || '-' }}</div>
              </td>
              <td>
                <div class="primary-text">{{ row.ProductName }}</div>
                <div class="sub-text">
                  {{ row.ProductId }}
                  <span v-if="row.CustomizedProductId"> / {{ row.CustomizedProductId }}</span>
                  <span v-if="row.Spec"> ｜ {{ row.Spec }}</span>
                </div>
              </td>
              <td class="col-num">{{ row.Amount }}</td>
              <td class="col-num">NT$ {{ formatNumber(row.Subtotal) }}</td>
              <td>
                <select
                  v-model="row.ShippingSupplier"
                  class="table-select"
                >
                  <option value="">- 請選擇物流商 -</option>
                  <option
                    v-for="sup in supplierOptions"
                    :key="sup.value"
                    :value="sup.label"
                  >
                    {{ sup.label }}
                  </option>
                  <option
                    v-if="row.ShippingSupplier && !supplierOptions.some(s => s.label === row.ShippingSupplier)"
                    :value="row.ShippingSupplier"
                  >
                    {{ row.ShippingSupplier }}
                  </option>
                </select>
              </td>
              <td>
                <input
                  type="text"
                  v-model.trim="row.ShippingNo"
                  class="table-input"
                  placeholder="輸入物流單號"
                />
              </td>
              <td>
                <div class="primary-text">{{ row.LastShippingDate || '-' }}</div>
                <div class="sub-text">{{ row.TransferDate || '' }}</div>
              </td>
              <td>
                <button
                  class="btn btn-sm btn-primary"
                  :disabled="submitting"
                  @click="handleSingleConfirm(row)"
                >
                  確認出貨
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Tab 2: 撿貨彙總清單 -->
      <div v-else class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>商品編號 (ProductId)</th>
              <th>自訂主貨號 (CustomizedProductId)</th>
              <th>商品名稱 (ProductName)</th>
              <th>規格 (Spec)</th>
              <th class="col-num">需求撿貨量 (Amount)</th>
              <th class="col-num">可用庫存</th>
              <th>庫存狀態</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredPickList.length === 0">
              <td colspan="7" class="empty-cell">查無符合條件的撿貨明細</td>
            </tr>
            <tr v-for="(item, idx) in filteredPickList" :key="`${item.ProductId}-${idx}`">
              <td class="primary-text">{{ item.ProductId }}</td>
              <td>{{ item.CustomizedProductId || '-' }}</td>
              <td>{{ item.ProductName }}</td>
              <td>{{ item.Spec || '-' }}</td>
              <td class="col-num font-bold">{{ item.Amount }}</td>
              <td class="col-num">{{ resolveAvailableStock(item) }}</td>
              <td>
                <span
                  :class="[
                    'status-pill',
                    resolveAvailableStock(item) >= Number(item.Amount || 0)
                      ? 'is-ok'
                      : 'is-short',
                  ]"
                >
                  {{
                    resolveAvailableStock(item) >= Number(item.Amount || 0)
                      ? '庫存充足'
                      : '庫存不足'
                  }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  fetchShippingSuppliers,
  fetchShippingOrders,
  confirmShippingBatch,
  fetchShippingPickList,
} from '../api/shippingApi.js';

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const useMock = ref(getUseMock());
const activeTab = ref('shipping');
const loading = ref(false);
const submitting = ref(false);

const filters = ref({
  platform: 'Yahoo',
  sale_s_date: getTodayStr(),
  sale_e_date: getTodayStr(),
  keyword: '',
});

const alertMsg = ref({
  type: 'info',
  text: '',
});

const supplierOptions = ref([]);
const orders = ref([]);
const pickList = ref([]);
const selectedKeys = ref([]);

function showAlert(type, text) {
  alertMsg.value = { type, text };
}

function getRowKey(row) {
  return `${row.transaction_id}__${row.order_id}`;
}

function formatNumber(val) {
  return Number(val || 0).toLocaleString('zh-TW');
}

// 對應 ShippingController.getShipping4Pick 邏輯：Spec.trim() === '-' 取 Stock，否則取 Stock1
function resolveAvailableStock(item) {
  const specStr = (item.Spec || '').trim();
  const rawStock = specStr === '-' ? item.Stock : item.Stock1;
  return Number(rawStock ?? item.Stock ?? 0);
}

const filteredOrders = computed(() => {
  const kw = (filters.value.keyword || '').toLowerCase();
  return orders.value.filter((row) => {
    if (filters.value.platform && row.platform !== filters.value.platform) {
      return false;
    }
    if (!kw) return true;
    return [
      row.order_id,
      row.transaction_id,
      row.ProductId,
      row.CustomizedProductId,
      row.ProductName,
      row.BuyerName,
      row.ReceiverName,
      row.ShippingNo,
    ]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(kw));
  });
});

const filteredPickList = computed(() => {
  const kw = (filters.value.keyword || '').toLowerCase();
  if (!kw) return pickList.value;
  return pickList.value.filter((item) =>
    [item.ProductId, item.CustomizedProductId, item.ProductName, item.Spec]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(kw))
  );
});

const totalOrderQty = computed(() =>
  filteredOrders.value.reduce((sum, r) => sum + Number(r.Amount || 0), 0)
);

const totalSubtotal = computed(() =>
  filteredOrders.value.reduce((sum, r) => sum + Number(r.Subtotal || 0), 0)
);

const totalCostPrice = computed(() =>
  filteredOrders.value.reduce((sum, r) => sum + Number(r.CostPrice || 0), 0)
);

const isAllSelected = computed(() => {
  if (filteredOrders.value.length === 0) return false;
  return filteredOrders.value.every((r) => selectedKeys.value.includes(getRowKey(r)));
});

function toggleSelectAll(checked) {
  if (checked) {
    const keys = new Set(selectedKeys.value);
    filteredOrders.value.forEach((r) => keys.add(getRowKey(r)));
    selectedKeys.value = Array.from(keys);
  } else {
    const currentSet = new Set(filteredOrders.value.map((r) => getRowKey(r)));
    selectedKeys.value = selectedKeys.value.filter((k) => !currentSet.has(k));
  }
}

function toggleRowSelect(row, checked) {
  const key = getRowKey(row);
  if (checked) {
    if (!selectedKeys.value.includes(key)) {
      selectedKeys.value.push(key);
    }
  } else {
    selectedKeys.value = selectedKeys.value.filter((k) => k !== key);
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showAlert(
    'info',
    checked
      ? '已切換為 MOCK 模式（使用本地模擬資料）'
      : '已切換為 LIVE 模式（將呼叫 /Yahoo/rest/Shipping 後端 API）'
  );
  await loadAllData();
}

async function handlePlatformChange() {
  try {
    supplierOptions.value = await fetchShippingSuppliers(filters.value.platform);
  } catch (err) {
    showAlert('error', `載入物流商清單失敗：${err.message}`);
  }
  await loadShippingOnly();
}

async function loadShippingOnly() {
  loading.value = true;
  try {
    const res = await fetchShippingOrders({
      platform: filters.value.platform,
      sale_s_date: filters.value.sale_s_date,
      sale_e_date: filters.value.sale_e_date,
    });
    if (res.Success === 'Y') {
      orders.value = Array.isArray(res.rows) ? res.rows : [];
      selectedKeys.value = [];
    } else {
      showAlert('error', res.ErrorMessage || '查詢出貨清單失敗');
    }
  } catch (err) {
    showAlert('error', `查詢出貨清單發生錯誤：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function loadAllData() {
  loading.value = true;
  alertMsg.value.text = '';
  try {
    const [suppliers, shippingRes, pickRes] = await Promise.all([
      fetchShippingSuppliers(filters.value.platform),
      fetchShippingOrders({
        platform: filters.value.platform,
        sale_s_date: filters.value.sale_s_date,
        sale_e_date: filters.value.sale_e_date,
      }),
      fetchShippingPickList({
        sale_s_date: filters.value.sale_s_date,
        sale_e_date: filters.value.sale_e_date,
      }),
    ]);

    supplierOptions.value = suppliers;

    if (shippingRes.Success === 'Y') {
      orders.value = Array.isArray(shippingRes.rows) ? shippingRes.rows : [];
      selectedKeys.value = [];
    } else {
      showAlert('error', shippingRes.ErrorMessage || '查詢出貨清單失敗');
    }

    if (pickRes.Success === 'Y') {
      pickList.value = Array.isArray(pickRes.rows) ? pickRes.rows : [];
    } else {
      showAlert('error', pickRes.ErrorMessage || '查詢撿貨清單失敗');
    }
  } catch (err) {
    showAlert('error', `載入資料失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

function resetFilters() {
  const today = getTodayStr();
  filters.value = {
    platform: 'Yahoo',
    sale_s_date: today,
    sale_e_date: today,
    keyword: '',
  };
  loadAllData();
}

function validateShippingRows(rowsToValidate) {
  for (const row of rowsToValidate) {
    if (!row.ShippingSupplier || !String(row.ShippingSupplier).includes(' ')) {
      return `訂單 ${row.order_id} 的物流商格式需包含代碼與名稱（例如：BlackCat 黑貓宅急便）`;
    }
    if (!row.ShippingNo || !String(row.ShippingNo).trim()) {
      return `訂單 ${row.order_id} 尚未填寫物流單號`;
    }
  }
  return '';
}

async function submitConfirmRows(rowsToSubmit) {
  const errMsg = validateShippingRows(rowsToSubmit);
  if (errMsg) {
    showAlert('error', errMsg);
    return;
  }

  submitting.value = true;
  try {
    const payload = rowsToSubmit.map((r) => ({
      platform: r.platform || filters.value.platform,
      transaction_id: r.transaction_id,
      order_id: r.order_id,
      ShippingSupplier: r.ShippingSupplier,
      ShippingNo: r.ShippingNo,
      Amount: Number(r.Amount || 1),
    }));

    const res = await confirmShippingBatch(payload);
    if (res.Success === 'Y') {
      showAlert('success', `已成功確認 ${rowsToSubmit.length} 筆出貨資料`);
      await loadShippingOnly();
    } else {
      const detail = res.ErrorCode ? `[${res.ErrorCode}] ` : '';
      showAlert('error', `${detail}${res.ErrorMessage || '出貨確認失敗'}`);
    }
  } catch (err) {
    showAlert('error', `送出出貨確認發生錯誤：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

async function handleSingleConfirm(row) {
  await submitConfirmRows([row]);
}

async function handleBatchConfirm() {
  const selectedRows = orders.value.filter((r) =>
    selectedKeys.value.includes(getRowKey(r))
  );
  if (selectedRows.length === 0) {
    showAlert('error', '請先勾選至少一筆出貨訂單');
    return;
  }
  await submitConfirmRows(selectedRows);
}

onMounted(() => {
  loadAllData();
});
</script>

<style scoped>
.shipping-dashboard {
  padding: 20px;
  background-color: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.dashboard-header h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-switch-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-badge {
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
}

.mode-badge.is-mock {
  background: #fef3c7;
  color: #92400e;
}

.mode-badge.is-live {
  background: #dcfce7;
  color: #166534;
}

.toggle-switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}

.toggle-switch input {
  display: none;
}

.toggle-slider {
  position: relative;
  width: 40px;
  height: 22px;
  background-color: #cbd5e1;
  border-radius: 999px;
  transition: background-color 0.2s;
}

.toggle-slider::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  background-color: #fff;
  border-radius: 50%;
  transition: transform 0.2s;
}

.toggle-switch input:checked + .toggle-slider {
  background-color: #2563eb;
}

.toggle-switch input:checked + .toggle-slider::after {
  transform: translateX(18px);
}

.toggle-label {
  font-size: 13px;
  font-weight: 600;
}

.filter-card,
.content-card {
  background: #ffffff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  align-items: end;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.form-group input,
.form-group select {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.form-actions {
  display: flex;
  gap: 8px;
}

.btn {
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn-sm {
  height: 30px;
  padding: 0 10px;
  font-size: 12px;
}

.btn-primary {
  background: #2563eb;
  color: #fff;
}

.btn-secondary {
  background: #e5e7eb;
  color: #374151;
}

.btn-success {
  background: #059669;
  color: #fff;
}

.alert-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 500;
}

.alert-banner.is-info {
  background: #eff6ff;
  color: #1e40af;
  border: 1px solid #bfdbfe;
}

.alert-banner.is-success {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}

.alert-banner.is-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.alert-close {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: inherit;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.kpi-card {
  background: #ffffff;
  border-radius: 10px;
  padding: 14px 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.kpi-label {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 6px;
}

.kpi-value {
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}

.tab-group {
  display: flex;
  gap: 8px;
}

.tab-btn {
  height: 36px;
  padding: 0 14px;
  border: 1px solid #d1d5db;
  background: #f9fafb;
  color: #374151;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.tab-btn.is-active {
  background: #1e3a8a;
  color: #ffffff;
  border-color: #1e3a8a;
}

.batch-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.selected-hint {
  font-size: 13px;
  color: #4b5563;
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
  padding: 10px 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  vertical-align: middle;
}

.data-table th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.data-table tr.is-selected {
  background: #eff6ff;
}

.col-check {
  width: 36px;
  text-align: center !important;
}

.col-num {
  text-align: right !important;
  white-space: nowrap;
}

.primary-text {
  font-weight: 600;
  color: #111827;
}

.sub-text {
  font-size: 11px;
  color: #6b7280;
  margin-top: 2px;
}

.platform-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  background: #e0e7ff;
  color: #1e40af;
}

.table-select,
.table-input {
  height: 32px;
  padding: 0 8px;
  border: 1px solid #d1d5db;
  border-radius: 5px;
  font-size: 12px;
  background: #fff;
}

.table-input {
  width: 145px;
}

.status-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.status-pill.is-ok {
  background: #dcfce7;
  color: #166534;
}

.status-pill.is-short {
  background: #fee2e2;
  color: #991b1b;
}

.empty-cell {
  text-align: center !important;
  padding: 28px !important;
  color: #6b7280;
}

.font-bold {
  font-weight: 700;
}
</style>