<template>
  <div class="mall-cat-page">
    <div class="mall-cat-container">
      <!-- 頁首 -->
      <header class="page-header">
        <div>
          <h1 class="page-title">商城分類查詢儀表板</h1>
          <p class="page-sub">
            查詢 Yahoo、樂天 Rakuten、PChome 與 momo 商城分類，支援下鑽階層與路徑回溯
          </p>
        </div>
        <div class="header-actions">
          <button
            type="button"
            :class="['btn', useMock ? 'btn-mock-on' : 'btn-outline']"
            @click="useMock = !useMock; fetchCategories()"
          >
            Mock 假資料：{{ useMock ? '開啟中' : '已關閉' }}
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="loading || filteredRows.length === 0"
            @click="exportCsv"
          >
            匯出 CSV
          </button>
          <button
            type="button"
            @click="resetToRoot"
            :disabled="loading"
            class="btn btn-outline"
          >
            回最上層
          </button>
          <button
            type="button"
            @click="fetchCategories()"
            :disabled="loading"
            class="btn btn-dark"
          >
            {{ loading ? '查詢中...' : '重新查詢' }}
          </button>
        </div>
      </header>

      <!-- 平台切換列 -->
      <nav class="card platform-bar" aria-label="商城平台">
        <button
          v-for="p in platforms"
          :key="p.value"
          type="button"
          :class="['platform-btn', { active: currentPlatform === p.value }]"
          @click="selectPlatform(p.value)"
        >
          {{ p.label }}
        </button>
      </nav>

      <!-- 訊息提示列 -->
      <div
        v-if="alert.message"
        :class="['alert', alert.type === 'success' ? 'alert-ok' : 'alert-err']"
        role="alert"
      >
        <span>{{ alert.message }}</span>
        <button type="button" @click="alert.message = ''" class="alert-close">
          關閉
        </button>
      </div>

      <!-- KPI 摘要卡片列 -->
      <section class="kpi-grid" aria-label="分類統計摘要">
        <div class="kpi-card">
          <span class="kpi-label">本層分類總數</span>
          <strong class="kpi-value mono">{{ rows.length.toLocaleString('zh-TW') }}</strong>
          <span class="kpi-sub">平台：{{ currentPlatformLabel }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">篩選後顯示筆數</span>
          <strong class="kpi-value mono">{{ filteredRows.length.toLocaleString('zh-TW') }}</strong>
          <span class="kpi-sub">{{ keyword ? `關鍵字：${keyword}` : '未套用關鍵字篩選' }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">目前下鑽階層深度</span>
          <strong class="kpi-value mono">第 {{ historyStack.length + 1 }} 層</strong>
          <span class="kpi-sub">{{ query.type_no ? `父分類：${query.type_no}` : '最上層根節點' }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">主要代碼前綴</span>
          <strong class="kpi-value mono">{{ topPrefixLabel }}</strong>
          <span class="kpi-sub">依本層 type_no 首字彙整</span>
        </div>
      </section>

      <!-- 查詢條件與目前選取分類 -->
      <section class="card filter-card">
        <div class="filter-grid">
          <div class="field">
            <label for="input-type-no">分類代碼 (type_no)</label>
            <input
              id="input-type-no"
              v-model.trim="query.type_no"
              type="text"
              placeholder="留空查最上層，或輸入分類代碼"
              class="input-control"
              @keyup.enter="fetchCategories()"
            />
          </div>

          <div class="field" v-if="supportsLevel">
            <label for="input-level">階層參數 (level)</label>
            <input
              id="input-level"
              v-model.trim="query.level"
              type="text"
              placeholder="選填，例如 1、2（留空查預設層級）"
              class="input-control"
              @keyup.enter="fetchCategories()"
            />
          </div>

          <div class="field" v-if="currentPlatform === 'Yahoo'">
            <label for="input-rows">筆數上限 (rows)</label>
            <input
              id="input-rows"
              v-model.number="query.rows"
              type="number"
              min="1"
              max="500"
              class="input-control num-input"
            />
          </div>

          <div class="filter-actions">
            <button
              type="button"
              @click="fetchCategories()"
              :disabled="loading"
              class="btn btn-primary"
            >
              {{ loading ? '查詢中...' : '查詢分類' }}
            </button>
            <button
              type="button"
              @click="clearQuery"
              :disabled="loading"
              class="btn btn-outline"
            >
              清空條件
            </button>
          </div>
        </div>

        <!-- 麵包屑路徑 -->
        <div class="breadcrumb-bar">
          <span class="crumb-label">目前路徑：</span>
          <button
            type="button"
            class="crumb-item"
            @click="resetToRoot"
          >
            最上層 ({{ currentPlatform }})
          </button>
          <template v-for="(node, idx) in historyStack" :key="`${node.type_no}-${idx}`">
            <span class="crumb-sep">/</span>
            <button
              type="button"
              class="crumb-item"
              @click="jumpToHistory(idx)"
            >
              {{ node.type_name }} ({{ node.type_no }})
            </button>
          </template>
        </div>
      </section>

      <!-- 分類結果列表 -->
      <section class="card list-card">
        <div class="section-top">
          <div class="title-group">
            <h2 class="section-title">{{ currentPlatformLabel }} 分類清單</h2>
            <span class="record-count">共 {{ filteredRows.length }} 筆</span>
          </div>

          <div class="search-box">
            <input
              v-model.trim="keyword"
              type="text"
              placeholder="關鍵字篩選代碼或名稱..."
              class="input-control search-input"
            />
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="idx-col">#</th>
                <th>分類代碼 (type_no)</th>
                <th>分類名稱 (type_name)</th>
                <th class="center-col">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="4" class="empty-cell">分類資料載入中...</td>
              </tr>
              <tr v-else-if="filteredRows.length === 0">
                <td colspan="4" class="empty-cell">查無分類資料</td>
              </tr>
              <tr
                v-else
                v-for="(item, index) in filteredRows"
                :key="`${item.type_no}-${index}`"
                class="data-row"
              >
                <td class="idx-col text-muted">{{ index + 1 }}</td>
                <td class="mono code-cell">{{ item.type_no }}</td>
                <td class="name-cell">{{ item.type_name }}</td>
                <td class="center-col action-cell">
                  <button
                    type="button"
                    @click="drillDown(item)"
                    :disabled="loading"
                    class="btn-drill"
                  >
                    查詢下層
                  </button>
                  <button
                    type="button"
                    @click="copyCode(item.type_no)"
                    class="btn-copy"
                  >
                    複製代碼
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { mallCategoryApi } from '@/api/mallCategoryApi';

const platforms = [
  { label: 'Yahoo', value: 'Yahoo', hasLevel: false },
  { label: '樂天 Rakuten', value: 'Rakuten', hasLevel: true },
  { label: 'PChome', value: 'PChome', hasLevel: true },
  { label: 'momo', value: 'momo', hasLevel: false },
];

const currentPlatform = ref('Yahoo');
const loading = ref(false);
const useMock = ref(true); // 預設開啟 Mock 假資料方便測試，接通後端可改為 false 或點頁首按鈕切換
const rows = ref([]);
const keyword = ref('');
const historyStack = ref([]);

const alert = reactive({
  type: 'success',
  message: '',
});

const query = reactive({
  type_no: '',
  level: '',
  page: 1,
  rows: 50,
});

const currentPlatformMeta = computed(
  () => platforms.find((p) => p.value === currentPlatform.value) || platforms[0]
);

const currentPlatformLabel = computed(() => currentPlatformMeta.value.label);
const supportsLevel = computed(() => currentPlatformMeta.value.hasLevel);

const filteredRows = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return rows.value;
  return rows.value.filter(
    (item) =>
      String(item.type_no ?? '').toLowerCase().includes(kw) ||
      String(item.type_name ?? '').toLowerCase().includes(kw)
  );
});

const topPrefixLabel = computed(() => {
  if (rows.value.length === 0) return '-';
  const counts = new Map();
  for (const item of rows.value) {
    const code = String(item?.type_no || '').trim();
    if (!code) continue;
    const prefix = code.slice(0, 1).toUpperCase();
    counts.set(prefix, (counts.get(prefix) || 0) + 1);
  }
  if (counts.size === 0) return '-';
  let best = '';
  let bestCount = 0;
  for (const [k, v] of counts.entries()) {
    if (v > bestCount) {
      best = k;
      bestCount = v;
    }
  }
  return `${best} (${bestCount} 筆)`;
});

function escapeCsvCell(val) {
  const text = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportCsv() {
  if (filteredRows.value.length === 0) return;
  const headers = ['platform', 'type_no', 'type_name'];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...filteredRows.value.map((r) =>
      [currentPlatform.value, r?.type_no, r?.type_name].map(escapeCsvCell).join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `mall_category_${currentPlatform.value}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function showAlert(type, message) {
  alert.type = type;
  alert.message = message;
}

async function fetchCategories() {
  loading.value = true;
  alert.message = '';
  try {
    const list = await mallCategoryApi.getCategoryByPlatform(currentPlatform.value, {
      type_no: query.type_no,
      level: supportsLevel.value ? query.level : '',
      page: query.page,
      rows: query.rows,
      useMock: useMock.value,
    });

    rows.value = Array.isArray(list) ? list : [];
  } catch (err) {
    rows.value = [];
    showAlert('error', err?.message || '查詢商城分類發生例外');
  } finally {
    loading.value = false;
  }
}

function selectPlatform(platformValue) {
  if (currentPlatform.value === platformValue) return;
  currentPlatform.value = platformValue;
  query.type_no = '';
  query.level = '';
  keyword.value = '';
  historyStack.value = [];
  fetchCategories();
}

function resetToRoot() {
  query.type_no = '';
  query.level = '';
  historyStack.value = [];
  fetchCategories();
}

function clearQuery() {
  query.type_no = '';
  query.level = '';
  keyword.value = '';
  historyStack.value = [];
  fetchCategories();
}

function drillDown(item) {
  if (!item.type_no) return;
  if (query.type_no) {
    const currentLabel =
      rows.value.find((r) => r.type_no === query.type_no)?.type_name || query.type_no;
    historyStack.value.push({
      type_no: query.type_no,
      type_name: currentLabel,
      level: query.level,
    });
  }
  historyStack.value.push({
    type_no: item.type_no,
    type_name: item.type_name,
    level: query.level,
  });
  query.type_no = item.type_no;
  fetchCategories();
}

function jumpToHistory(index) {
  const target = historyStack.value[index];
  if (!target) return;
  historyStack.value = historyStack.value.slice(0, index + 1);
  query.type_no = target.type_no;
  if (supportsLevel.value && target.level !== undefined) {
    query.level = target.level;
  }
  fetchCategories();
}

async function copyCode(code) {
  if (!code) return;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(code);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    showAlert('success', `已複製分類代碼：${code}`);
  } catch {
    showAlert('error', `複製失敗，請手動複製代碼：${code}`);
  }
}

onMounted(() => {
  fetchCategories();
});
</script>

<style scoped>
.mall-cat-page {
  min-height: 100vh;
  padding: 20px;
  background: #f4f6f9;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  box-sizing: border-box;
}

.mall-cat-page *,
.mall-cat-page *::before,
.mall-cat-page *::after {
  box-sizing: border-box;
}

.mall-cat-container {
  max-width: 1280px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  background: #ffffff;
  padding: 18px 22px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.page-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.card {
  background: #ffffff;
  padding: 18px 20px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.platform-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 16px;
}

.platform-btn {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  border-radius: 7px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.platform-btn:hover {
  background: #eff6ff;
  border-color: #93c5fd;
  color: #1d4ed8;
}

.platform-btn.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
}

.alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
}

.alert-ok {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}

.alert-err {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.alert-close {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 12px;
  text-decoration: underline;
  cursor: pointer;
}

/* KPI 摘要卡片 */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
}

.kpi-card {
  background: #ffffff;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  border-left: 4px solid #2563eb;
  padding: 15px 18px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.kpi-card:nth-child(2) {
  border-left-color: #0d9488;
}

.kpi-card:nth-child(3) {
  border-left-color: #7c3aed;
}

.kpi-card:nth-child(4) {
  border-left-color: #d97706;
}

.kpi-label {
  font-size: 12px;
  font-weight: 600;
  color: #6b7280;
}

.kpi-value {
  font-size: 20px;
  font-weight: 700;
  color: #111827;
  font-variant-numeric: tabular-nums;
}

.kpi-sub {
  font-size: 12px;
  color: #9ca3af;
}

.filter-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
  align-items: end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.input-control {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  padding: 8px 11px;
  font-size: 14px;
  color: #111827;
  background: #ffffff;
}

.input-control:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.num-input {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.breadcrumb-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 10px;
  border-top: 1px solid #e5e7eb;
  font-size: 13px;
}

.crumb-label {
  color: #6b7280;
  font-weight: 600;
}

.crumb-item {
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #1e293b;
  border-radius: 6px;
  padding: 3px 9px;
  font-size: 12px;
  cursor: pointer;
}

.crumb-item:hover {
  background: #eff6ff;
  border-color: #93c5fd;
  color: #1d4ed8;
}

.crumb-sep {
  color: #94a3b8;
}

.list-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.title-group {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.section-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #111827;
}

.record-count {
  font-size: 13px;
  color: #6b7280;
}

.search-box {
  min-width: 240px;
}

.search-input {
  padding: 7px 11px;
  font-size: 13px;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.data-table th,
.data-table td {
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  vertical-align: middle;
}

.data-table thead th {
  background: #f8fafc;
  color: #334155;
  font-weight: 600;
  text-align: left;
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

.data-row:hover {
  background: #f8fafc;
}

.idx-col {
  width: 56px;
  text-align: center !important;
}

.text-muted {
  color: #6b7280;
}

.center-col {
  text-align: center !important;
}

.code-cell {
  font-weight: 600;
  color: #0f172a;
}

.name-cell {
  color: #1f2937;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.empty-cell {
  text-align: center !important;
  padding: 32px 16px !important;
  color: #9ca3af;
}

.action-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 7px;
  padding: 8px 15px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: #2563eb;
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: #1d4ed8;
}

.btn-secondary {
  background: #4b5563;
  color: #ffffff;
}

.btn-secondary:hover:not(:disabled) {
  background: #374151;
}

.btn-mock-on {
  background: #ede9fe;
  color: #5b21b6;
  border: 1px solid #c4b5fd;
}

.btn-dark {
  background: #1e293b;
  color: #ffffff;
}

.btn-dark:hover:not(:disabled) {
  background: #0f172a;
}

.btn-outline {
  background: #ffffff;
  color: #374151;
  border: 1px solid #cbd5e1;
}

.btn-outline:hover:not(:disabled) {
  background: #f8fafc;
}

.btn-drill {
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1d4ed8;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-drill:hover:not(:disabled) {
  background: #dbeafe;
}

.btn-copy {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #374151;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.btn-copy:hover {
  background: #f8fafc;
}

@media (max-width: 640px) {
  .mall-cat-page {
    padding: 12px;
  }

  .page-header,
  .card {
    padding: 15px;
  }

  .search-box {
    width: 100%;
  }
}
</style>
