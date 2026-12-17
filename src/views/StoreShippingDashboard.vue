<template>
  <div class="shipping-config-dashboard">
    <!-- 標題與 Mock 開關 -->
    <header class="dashboard-header">
      <div>
        <h1>商店配送方式 Dashboard</h1>
        <p class="subtitle">查詢與檢視 Yahoo / Rakuten / momo 商店配送設定（StoreShipping Console）</p>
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

    <!-- 查詢與篩選區 -->
    <section class="filter-card">
      <div class="filter-grid">
        <div class="form-group">
          <label for="platformSelect">銷售平台</label>
          <select
            id="platformSelect"
            v-model="filters.platform"
            @change="loadShippings"
          >
            <option value="Yahoo">Yahoo</option>
            <option value="Rakuten">Rakuten</option>
            <option value="momo">momo</option>
          </select>
        </div>

        <div class="form-group">
          <label for="keywordInput">配送代碼 / 名稱 / 說明搜尋</label>
          <input
            id="keywordInput"
            type="text"
            v-model.trim="filters.keyword"
            placeholder="輸入 Id、Name 或配送說明"
          />
        </div>

        <div v-if="filters.platform === 'Yahoo'" class="form-group checkbox-group">
          <label class="checkbox-label">
            <input type="checkbox" v-model="filters.onlyDefaultOn" />
            <span>僅顯示預設啟用 (UserDefaultOn = Y)</span>
          </label>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" :disabled="loading" @click="loadShippings">
            {{ loading ? '查詢中...' : '重新查詢' }}
          </button>
          <button class="btn btn-secondary" :disabled="loading" @click="resetFilters">
            重設條件
          </button>
        </div>
      </div>
    </section>

    <!-- 訊息提示 -->
    <div v-if="alertMsg.text" :class="['alert-banner', `is-${alertMsg.type}`]">
      <span>{{ alertMsg.text }}</span>
      <button class="alert-close" @click="alertMsg.text = ''">✕</button>
    </div>

    <!-- KPI 摘要 -->
    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">篩選配送方式數</div>
        <div class="kpi-value">{{ filteredShippings.length }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">預設啟用數 (Yahoo)</div>
        <div class="kpi-value">{{ defaultOnCount }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">目前查詢平台</div>
        <div class="kpi-value">{{ filters.platform }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">資料來源模式</div>
        <div class="kpi-value">{{ useMock ? 'MOCK' : 'LIVE' }}</div>
      </div>
    </section>

    <!-- 配送方式清單表格 -->
    <section class="content-card">
      <div class="table-header">
        <h2>{{ filters.platform }} 商店配送方式清單</h2>
        <span class="total-badge">共 {{ filteredShippings.length }} 筆</span>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>配送代碼 (Id)</th>
              <th>配送方式名稱 (Name)</th>
              <th v-if="filters.platform === 'Yahoo'">預設啟用 (UserDefaultOn)</th>
              <th v-if="filters.platform === 'Yahoo'">運費類型 (FeeType)</th>
              <th v-if="filters.platform === 'Yahoo'">配送說明 (Desc)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredShippings.length === 0">
              <td :colspan="filters.platform === 'Yahoo' ? 6 : 3" class="empty-cell">
                查無符合條件的商店配送方式資料
              </td>
            </tr>
            <tr
              v-for="(row, idx) in filteredShippings"
              :key="`${filters.platform}-${row.Id}-${idx}`"
            >
              <td>
                <span class="code-pill">{{ row.Id }}</span>
              </td>
              <td class="name-text">{{ row.Name || '-' }}</td>
              <td v-if="filters.platform === 'Yahoo'">
                <span
                  :class="[
                    'status-pill',
                    row.UserDefaultOn === 'Y' ? 'is-yes' : 'is-no',
                  ]"
                >
                  {{ row.UserDefaultOn === 'Y' ? 'Y（預設啟用）' : row.UserDefaultOn }}
                </span>
              </td>
              <td v-if="filters.platform === 'Yahoo'">{{ row.FeeType || '-' }}</td>
              <td v-if="filters.platform === 'Yahoo'" class="desc-text">{{ row.Desc || '-' }}</td>
              <td>
                <button class="btn btn-sm btn-secondary" @click="copyShippingId(row.Id)">
                  複製代碼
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
import { ref, computed, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  fetchYahooStoreShippings,
  fetchRakutenStoreShippings,
  fetchMomoStoreShippings,
} from '../api/storeShippingApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const shippings = ref([]);

const filters = ref({
  platform: 'Yahoo',
  keyword: '',
  onlyDefaultOn: false,
});

const alertMsg = ref({
  type: 'info',
  text: '',
});

function showAlert(type, text) {
  alertMsg.value = { type, text };
}

const filteredShippings = computed(() => {
  const kw = (filters.value.keyword || '').toLowerCase();
  return shippings.value.filter((item) => {
    if (
      filters.value.platform === 'Yahoo' &&
      filters.value.onlyDefaultOn &&
      item.UserDefaultOn !== 'Y'
    ) {
      return false;
    }
    if (!kw) return true;
    return [item.Id, item.Name, item.UserDefaultOn, item.FeeType, item.Desc]
      .filter((v) => v !== undefined && v !== null)
      .some((v) => String(v).toLowerCase().includes(kw));
  });
});

const defaultOnCount = computed(() => {
  if (filters.value.platform !== 'Yahoo') return '-';
  return filteredShippings.value.filter((item) => item.UserDefaultOn === 'Y').length;
});

async function loadShippings() {
  loading.value = true;
  alertMsg.value.text = '';
  try {
    let res;
    if (filters.value.platform === 'Rakuten') {
      res = await fetchRakutenStoreShippings({});
    } else if (filters.value.platform === 'momo') {
      res = await fetchMomoStoreShippings({});
    } else {
      res = await fetchYahooStoreShippings({});
    }

    if (res.Success === 'Y') {
      shippings.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      const code = res.ErrorCode ? `[${res.ErrorCode}] ` : '';
      showAlert('error', `${code}${res.ErrorMessage || '查詢商店配送方式失敗'}`);
    }
  } catch (err) {
    showAlert('error', `查詢商店配送方式發生錯誤：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showAlert(
    'info',
    checked
      ? '已切換為 MOCK 模式（使用本地假資料）'
      : '已切換為 LIVE 模式（將呼叫 /Yahoo/rest/StoreShipping 後端 API）'
  );
  await loadShippings();
}

function resetFilters() {
  filters.value.keyword = '';
  filters.value.onlyDefaultOn = false;
}

async function copyShippingId(id) {
  try {
    await navigator.clipboard.writeText(String(id));
    showAlert('success', `已複製配送代碼：${id}`);
  } catch {
    showAlert('info', `配送代碼：${id}`);
  }
}

onMounted(() => {
  loadShippings();
});
</script>

<style scoped>
.shipping-config-dashboard {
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

.form-group input[type="text"],
.form-group select {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.checkbox-group {
  justify-content: center;
  height: 36px;
}

.checkbox-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  cursor: pointer;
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
  height: 28px;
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

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.table-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.total-badge {
  font-size: 12px;
  font-weight: 600;
  color: #4b5563;
  background: #f3f4f6;
  padding: 4px 10px;
  border-radius: 999px;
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

.code-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
}

.name-text {
  font-weight: 500;
  color: #111827;
}

.desc-text {
  color: #4b5563;
}

.status-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.status-pill.is-yes {
  background: #dcfce7;
  color: #166534;
}

.status-pill.is-no {
  background: #f3f4f6;
  color: #4b5563;
}

.empty-cell {
  text-align: center !important;
  padding: 28px !important;
  color: #6b7280;
}
</style>