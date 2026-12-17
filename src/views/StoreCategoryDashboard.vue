<template>
  <div class="category-dashboard">
    <!-- 標題與 Mock 開關 -->
    <header class="dashboard-header">
      <div>
        <h1>商店類別管理 Dashboard</h1>
        <p class="subtitle">查詢與檢視 Yahoo / momo 商店階層類別（StoreCategory Console）</p>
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
          <label for="platformSelect">平台來源</label>
          <select
            id="platformSelect"
            v-model="filters.platform"
            @change="loadCategories"
          >
            <option value="Yahoo">Yahoo</option>
            <option value="momo">momo</option>
          </select>
        </div>

        <div class="form-group">
          <label for="level0Select">第一層類別 (mytype_name0)</label>
          <select id="level0Select" v-model="filters.level0">
            <option value="">全部第一層類別</option>
            <option v-for="lv0 in level0Options" :key="lv0" :value="lv0">
              {{ lv0 }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label for="keywordInput">類別代碼或名稱搜尋</label>
          <input
            id="keywordInput"
            type="text"
            v-model.trim="filters.keyword"
            placeholder="輸入 mytype_no 或類別名稱"
          />
        </div>

        <div v-if="filters.platform === 'Yahoo'" class="form-group">
          <label for="rowsSelect">每頁筆數 (rows)</label>
          <select id="rowsSelect" v-model.number="pagination.rows" @change="loadCategories">
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" :disabled="loading" @click="loadCategories">
            {{ loading ? '查詢中...' : '重新查詢' }}
          </button>
          <button class="btn btn-secondary" :disabled="loading" @click="resetFilters">
            重設篩選
          </button>
        </div>
      </div>
    </section>

    <!-- 訊息提示 -->
    <div v-if="alertMsg.text" :class="['alert-banner', `is-${alertMsg.type}`]">
      <span>{{ alertMsg.text }}</span>
      <button class="alert-close" @click="alertMsg.text = ''">✕</button>
    </div>

    <!-- 統計摘要 -->
    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">目前篩選類別數</div>
        <div class="kpi-value">{{ filteredCategories.length }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">第一層類別數</div>
        <div class="kpi-value">{{ level0Options.length }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">三階分類筆數</div>
        <div class="kpi-value">{{ threeLevelCount }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">資料來源模式</div>
        <div class="kpi-value">{{ useMock ? 'MOCK' : 'LIVE' }}</div>
      </div>
    </section>

    <!-- 類別清單表格 -->
    <section class="content-card">
      <div class="table-header">
        <h2>{{ filters.platform }} 商店類別清單</h2>
        <span class="total-badge">共 {{ filteredCategories.length }} 筆</span>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>類別代碼 (mytype_no)</th>
              <th>第一層 (name0)</th>
              <th>第二層 (name1)</th>
              <th>第三層 (name2)</th>
              <th>完整階層路徑</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredCategories.length === 0">
              <td colspan="6" class="empty-cell">查無符合條件的商店類別資料</td>
            </tr>
            <tr v-for="row in filteredCategories" :key="`${filters.platform}-${row.mytype_no}`">
              <td>
                <span class="code-pill">{{ row.mytype_no }}</span>
              </td>
              <td>{{ row.mytype_name0 || '-' }}</td>
              <td>{{ row.mytype_name1 || '-' }}</td>
              <td>{{ row.mytype_name2 || '-' }}</td>
              <td class="path-text">{{ row.fullPath || '-' }}</td>
              <td>
                <button class="btn btn-sm btn-secondary" @click="copyCode(row.mytype_no)">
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
  fetchYahooStoreCategories,
  fetchMomoStoreCategories,
} from '../api/storeCategoryApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const categories = ref([]);

const filters = ref({
  platform: 'Yahoo',
  level0: '',
  keyword: '',
});

const pagination = ref({
  page: 1,
  rows: 20,
});

const alertMsg = ref({
  type: 'info',
  text: '',
});

function showAlert(type, text) {
  alertMsg.value = { type, text };
}

const level0Options = computed(() => {
  const set = new Set(
    categories.value.map((item) => item.mytype_name0).filter(Boolean)
  );
  return Array.from(set);
});

const filteredCategories = computed(() => {
  const kw = (filters.value.keyword || '').toLowerCase();
  return categories.value.filter((item) => {
    if (filters.value.level0 && item.mytype_name0 !== filters.value.level0) {
      return false;
    }
    if (!kw) return true;
    return [
      item.mytype_no,
      item.mytype_name0,
      item.mytype_name1,
      item.mytype_name2,
      item.fullPath,
    ]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(kw));
  });
});

const threeLevelCount = computed(() =>
  filteredCategories.value.filter((item) => Boolean(item.mytype_name2)).length
);

async function loadCategories() {
  loading.value = true;
  alertMsg.value.text = '';
  try {
    const res =
      filters.value.platform === 'momo'
        ? await fetchMomoStoreCategories({})
        : await fetchYahooStoreCategories({
            page: pagination.value.page,
            rows: pagination.value.rows,
          });

    if (res.Success === 'Y') {
      categories.value = Array.isArray(res.rows) ? res.rows : [];
      filters.value.level0 = '';
    } else {
      const errPrefix = res.ErrorCode ? `[${res.ErrorCode}] ` : '';
      showAlert('error', `${errPrefix}${res.ErrorMessage || '查詢商店類別失敗'}`);
    }
  } catch (err) {
    showAlert('error', `查詢商店類別發生錯誤：${err.message}`);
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
      : '已切換為 LIVE 模式（將呼叫 /Yahoo/rest/StoreCategory 後端 API）'
  );
  await loadCategories();
}

function resetFilters() {
  filters.value.level0 = '';
  filters.value.keyword = '';
}

async function copyCode(code) {
  try {
    await navigator.clipboard.writeText(String(code));
    showAlert('success', `已複製類別代碼：${code}`);
  } catch {
    showAlert('info', `類別代碼：${code}`);
  }
}

onMounted(() => {
  loadCategories();
});
</script>

<style scoped>
.category-dashboard {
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

.path-text {
  font-weight: 500;
  color: #111827;
}

.empty-cell {
  text-align: center !important;
  padding: 28px !important;
  color: #6b7280;
}
</style>