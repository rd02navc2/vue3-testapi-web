<template>
  <div class="ym-category-dashboard">
    <header class="dashboard-header">
      <div>
        <h1>Yahoo / momo 商店類別查詢 Dashboard</h1>
        <p class="subtitle">支援階層路徑篩選、排序欄位控制與 Mock / LIVE 開關切換</p>
      </div>

      <div class="mock-switch-box">
        <span :class="['mode-badge', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式' : 'LIVE 模式' }}
        </span>
        <label class="toggle-switch">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleMockSwitch($event.target.checked)"
          />
          <span class="toggle-slider"></span>
          <span class="toggle-label">Mock 開關</span>
        </label>
      </div>
    </header>

    <!-- 查詢與排序參數列 -->
    <section class="filter-card">
      <div class="filter-grid">
        <div class="form-group">
          <label for="platformSelect">平台</label>
          <select id="platformSelect" v-model="query.platform" @change="fetchData">
            <option value="Yahoo">Yahoo</option>
            <option value="momo">momo</option>
          </select>
        </div>

        <div class="form-group">
          <label for="sidxSelect">排序欄位 (sidx)</label>
          <select id="sidxSelect" v-model="query.sidx" @change="fetchData">
            <option value="mytype_no">mytype_no（類別代碼）</option>
            <option value="mytype_name0">mytype_name0（第一層）</option>
            <option value="mytype_name1">mytype_name1（第二層）</option>
            <option value="mytype_name2">mytype_name2（第三層）</option>
          </select>
        </div>

        <div class="form-group">
          <label for="sordSelect">排序方向 (sord)</label>
          <select id="sordSelect" v-model="query.sord" @change="fetchData">
            <option value="asc">升冪 (asc)</option>
            <option value="desc">降冪 (desc)</option>
          </select>
        </div>

        <div v-if="query.platform === 'Yahoo'" class="form-group">
          <label for="rowsSelect">每頁筆數 (rows)</label>
          <select id="rowsSelect" v-model.number="query.rows" @change="fetchData">
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </div>

        <div class="form-group">
          <label for="keywordInput">關鍵字篩選</label>
          <input
            id="keywordInput"
            type="text"
            v-model.trim="query.keyword"
            placeholder="代碼或分類名稱"
          />
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" :disabled="loading" @click="fetchData">
            {{ loading ? '載入中...' : '查詢' }}
          </button>
          <button class="btn btn-secondary" :disabled="loading" @click="resetQuery">
            重設
          </button>
        </div>
      </div>
    </section>

    <div v-if="alertMsg.text" :class="['alert-banner', `is-${alertMsg.type}`]">
      <span>{{ alertMsg.text }}</span>
      <button class="alert-close" @click="alertMsg.text = ''">✕</button>
    </div>

    <!-- 摘要指標 -->
    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">篩選後類別筆數</div>
        <div class="kpi-value">{{ displayedRows.length }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">第一層主類別數</div>
        <div class="kpi-value">{{ mainCategoryCount }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">三階完整路徑數</div>
        <div class="kpi-value">{{ fullDepthCount }}</div>
      </div>
    </section>

    <!-- 類別資料表 -->
    <section class="content-card">
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>mytype_no</th>
              <th>mytype_name0</th>
              <th>mytype_name1</th>
              <th>mytype_name2</th>
              <th>完整階層路徑</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="displayedRows.length === 0">
              <td colspan="6" class="empty-cell">無符合條件的商店類別資料</td>
            </tr>
            <tr v-for="(item, idx) in displayedRows" :key="`${item.mytype_no}-${idx}`">
              <td><span class="code-pill">{{ item.mytype_no }}</span></td>
              <td>{{ item.mytype_name0 || '-' }}</td>
              <td>{{ item.mytype_name1 || '-' }}</td>
              <td>{{ item.mytype_name2 || '-' }}</td>
              <td>{{ item.fullPath || '-' }}</td>
              <td>
                <button class="btn btn-sm btn-secondary" @click="copyId(item.mytype_no)">
                  複製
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
  getYahooStoreCategory,
  getMomoStoreCategory,
} from '../api/yahooMomoCategoryApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const rawRows = ref([]);

const query = ref({
  platform: 'Yahoo',
  page: 1,
  rows: 20,
  sidx: 'mytype_no',
  sord: 'asc',
  keyword: '',
});

const alertMsg = ref({
  type: 'info',
  text: '',
});

function showAlert(type, text) {
  alertMsg.value = { type, text };
}

const displayedRows = computed(() => {
  const kw = (query.value.keyword || '').toLowerCase();
  if (!kw) return rawRows.value;
  return rawRows.value.filter((row) =>
    [row.mytype_no, row.mytype_name0, row.mytype_name1, row.mytype_name2, row.fullPath]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(kw))
  );
});

const mainCategoryCount = computed(() => {
  const set = new Set(displayedRows.value.map((r) => r.mytype_name0).filter(Boolean));
  return set.size;
});

const fullDepthCount = computed(() =>
  displayedRows.value.filter((r) => Boolean(r.mytype_name2)).length
);

async function fetchData() {
  loading.value = true;
  alertMsg.value.text = '';
  try {
    const res =
      query.value.platform === 'momo'
        ? await getMomoStoreCategory({
            sidx: query.value.sidx,
            sord: query.value.sord,
            body: {},
          })
        : await getYahooStoreCategory({
            page: query.value.page,
            rows: query.value.rows,
            sidx: query.value.sidx,
            sord: query.value.sord,
            body: {},
          });

    if (res.Success === 'Y') {
      rawRows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      const code = res.ErrorCode ? `[${res.ErrorCode}] ` : '';
      showAlert('error', `${code}${res.ErrorMessage || '查詢失敗'}`);
    }
  } catch (err) {
    showAlert('error', `查詢發生錯誤：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function handleMockSwitch(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showAlert('info', checked ? '已切換至 MOCK 模式' : '已切換至 LIVE 後端 API 模式');
  await fetchData();
}

function resetQuery() {
  query.value.page = 1;
  query.value.rows = 20;
  query.value.sidx = 'mytype_no';
  query.value.sord = 'asc';
  query.value.keyword = '';
  fetchData();
}

async function copyId(val) {
  try {
    await navigator.clipboard.writeText(String(val));
    showAlert('success', `已複製代碼：${val}`);
  } catch {
    showAlert('info', `代碼：${val}`);
  }
}

onMounted(() => {
  fetchData();
});
</script>

<style scoped>
.ym-category-dashboard {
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
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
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

.empty-cell {
  text-align: center !important;
  padding: 28px !important;
  color: #6b7280;
}
</style>