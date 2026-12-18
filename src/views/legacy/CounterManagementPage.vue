<template>
  <div class="counter-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>專櫃資訊查詢與排除專櫃管理</h2>
          <p class="sub">整合專櫃清單、依代號／發票查櫃、部門列表與排除專櫃維護（/Surrounding/rest/app/Counter）</p>
        </div>
        <button type="button" class="btn btn-outline" :disabled="loading" @click="refreshActiveTab">
          {{ loading ? '載入中...' : '重新整理目前分頁' }}
        </button>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <section class="card">
        <div class="tab-bar">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            :class="['tab-btn', { active: activeTab === tab.key }]"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Tab 1: 專櫃清單與部門查詢 (getCounterList / getAllCounter / getDeptList) -->
        <template v-if="activeTab === 'list'">
          <div class="toolbar">
            <div class="mode-group">
              <button
                type="button"
                :class="['chip-btn', { active: listMode === 'counterList' }]"
                @click="loadListByMode('counterList')"
              >
                有效專櫃清單 (getCounterList)
              </button>
              <button
                type="button"
                :class="['chip-btn', { active: listMode === 'allCounter' }]"
                @click="loadListByMode('allCounter')"
              >
                全部專櫃 (getAllCounter)
              </button>
              <button
                type="button"
                :class="['chip-btn', { active: listMode === 'deptList' }]"
                @click="loadListByMode('deptList')"
              >
                部門／樓層清單 (getDeptList)
              </button>
            </div>

            <div class="field">
              <label>關鍵字篩選</label>
              <input v-model.trim="listKeyword" type="text" placeholder="搜尋專櫃代號、部門或名稱" />
            </div>
          </div>

          <div class="stat-row mt-12">
            <span class="stat-pill">
              顯示 <strong>{{ filteredListRows.length }}</strong> / {{ rawListRows.length }} 筆
            </span>
          </div>

          <div class="table-wrap mt-12">
            <table class="data-table">
              <thead>
                <tr v-if="listColumns.length > 0">
                  <th>#</th>
                  <th v-for="col in listColumns" :key="col">{{ col }}</th>
                  <th v-if="hasCounterIdCol">排除狀態</th>
                </tr>
                <tr v-else>
                  <th>查詢結果</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="filteredListRows.length === 0">
                  <td :colspan="listColumns.length + (hasCounterIdCol ? 2 : 1)" class="empty-td">
                    {{ loading ? '資料載入中...' : '查無專櫃或部門資料' }}
                  </td>
                </tr>
                <tr v-for="(row, idx) in filteredListRows" :key="idx">
                  <td class="mono">{{ idx + 1 }}</td>
                  <td v-for="col in listColumns" :key="col">{{ formatCell(row[col]) }}</td>
                  <td v-if="hasCounterIdCol">
                    <span
                      :class="[
                        'badge',
                        excludedIdSet.has(String(row.lnt06 ?? row.counterId ?? '').trim())
                          ? 'badge-warn'
                          : 'badge-ok',
                      ]"
                    >
                      {{
                        excludedIdSet.has(String(row.lnt06 ?? row.counterId ?? '').trim())
                          ? '已排除'
                          : '正常'
                      }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 2: 依專櫃代號或發票查櫃 (getCounterByID / getCounterByInvoice) -->
        <template v-else-if="activeTab === 'lookup'">
          <div class="two-col">
            <form class="sub-card" @submit.prevent="handleQueryById">
              <h3 class="section-title">依專櫃代號查詢 (getCounterByID)</h3>
              <p class="hint">支援單筆或以逗號分隔多筆專櫃代號（例如：C001, C002）</p>
              <div class="field mt-10">
                <label>專櫃代號 (counterId) *</label>
                <input
                  v-model.trim="idQuery.counterId"
                  type="text"
                  required
                  placeholder="例如：1001 或 1001,1002"
                />
              </div>
              <div class="actions mt-12">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  {{ loading ? '查詢中...' : '查詢專櫃' }}
                </button>
              </div>
            </form>

            <form class="sub-card" @submit.prevent="handleQueryByInvoice">
              <h3 class="section-title">依發票查詢所屬專櫃 (getCounterByInvoice)</h3>
              <p class="hint">若不檢核隨機碼，隨機碼可填 <code>uncheck</code></p>
              <div class="form-grid mt-10">
                <div class="field">
                  <label>發票號碼 (invoiceNo) *</label>
                  <input
                    v-model.trim="invoiceQuery.invoiceNo"
                    type="text"
                    required
                    placeholder="例如：AB12345678"
                  />
                </div>
                <div class="field">
                  <label>隨機碼 (randomNo)</label>
                  <input
                    v-model.trim="invoiceQuery.randomNo"
                    type="text"
                    placeholder="uncheck 或 4 碼隨機碼"
                  />
                </div>
              </div>
              <div class="actions mt-12">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  {{ loading ? '查詢中...' : '查詢發票專櫃' }}
                </button>
              </div>
            </form>
          </div>

          <div v-if="lookupResults.length > 0" class="table-wrap mt-16">
            <h3 class="section-title mb-8">查櫃結果</h3>
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th v-for="col in lookupColumns" :key="col">{{ col }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, idx) in lookupResults" :key="idx">
                  <td class="mono">{{ idx + 1 }}</td>
                  <td v-for="col in lookupColumns" :key="col">{{ formatCell(item[col]) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 3: 排除專櫃管理 (excludeCounter/list / add / remove) -->
        <template v-else>
          <form class="toolbar" @submit.prevent="handleAddExclude">
            <div class="field">
              <label>專櫃代號 (counterId) *</label>
              <input
                v-model.trim="excludeForm.counterId"
                type="text"
                required
                placeholder="例如：C009"
              />
            </div>
            <div class="field">
              <label>專櫃名稱 (counterName) *</label>
              <input
                v-model.trim="excludeForm.counterName"
                type="text"
                required
                placeholder="例如：快閃櫃"
              />
            </div>
            <div class="field">
              <label>建立人員 (createUserId)</label>
              <input
                v-model.trim="excludeForm.createUserId"
                type="text"
                placeholder="例如：admin"
              />
            </div>
            <div class="actions">
              <button type="submit" class="btn btn-primary" :disabled="savingExclude">
                {{ savingExclude ? '新增中...' : '新增排除專櫃' }}
              </button>
              <button type="button" class="btn btn-outline" :disabled="loading" @click="fetchExcludeList">
                重新整理清單
              </button>
            </div>
          </form>

          <div class="toolbar mt-16">
            <div class="field">
              <label>搜尋排除專櫃</label>
              <input
                v-model.trim="excludeKeyword"
                type="text"
                placeholder="依代號、名稱或建立人員篩選"
              />
            </div>
            <span class="stat-pill">
              共 <strong>{{ filteredExcludeList.length }}</strong> / {{ excludeList.length }} 筆排除專櫃
            </span>
          </div>

          <div class="table-wrap mt-12">
            <table class="data-table">
              <thead>
                <tr>
                  <th>專櫃代號 (counterId)</th>
                  <th>專櫃名稱 (counterName)</th>
                  <th>建立人員 (createUserId)</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="filteredExcludeList.length === 0">
                  <td colspan="4" class="empty-td">
                    {{ loading ? '載入中...' : '目前無排除專櫃資料' }}
                  </td>
                </tr>
                <tr v-for="item in filteredExcludeList" :key="item.counterId">
                  <td class="mono">{{ item.counterId }}</td>
                  <td>{{ item.counterName || '-' }}</td>
                  <td>{{ item.createUserId || '-' }}</td>
                  <td>
                    <button
                      type="button"
                      class="btn btn-sm btn-danger"
                      :disabled="removingId === item.counterId"
                      @click="handleRemoveExclude(item)"
                    >
                      {{ removingId === item.counterId ? '移除中...' : '移除' }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { counterApi } from '@/api/counterApi';

const tabs = [
  { key: 'list', label: '專櫃與部門清單' },
  { key: 'lookup', label: '代號／發票查櫃' },
  { key: 'exclude', label: '排除專櫃管理' },
];

const activeTab = ref('list');
const loading = ref(false);
const savingExclude = ref(false);
const removingId = ref('');

const alert = reactive({
  isError: false,
  message: '',
});

function notify(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function collectColumns(rows) {
  const set = new Set();
  for (const r of rows || []) {
    if (r && typeof r === 'object') {
      Object.keys(r).forEach((k) => {
        if (r[k] !== null && r[k] !== undefined) set.add(k);
      });
    }
  }
  if (set.size === 0 && rows?.length > 0) {
    Object.keys(rows[0]).forEach((k) => set.add(k));
  }
  return Array.from(set);
}

// --- 共用排除專櫃清單（供狀態標記與排除專櫃分頁使用） ---
const excludeList = ref([]);
const excludeKeyword = ref('');
const excludeForm = reactive({
  counterId: '',
  counterName: '',
  createUserId: 'admin',
});

const excludedIdSet = computed(
  () => new Set(excludeList.value.map((x) => String(x.counterId || '').trim()))
);

const filteredExcludeList = computed(() => {
  const kw = excludeKeyword.value.toLowerCase();
  if (!kw) return excludeList.value;
  return excludeList.value.filter(
    (x) =>
      String(x.counterId || '').toLowerCase().includes(kw) ||
      String(x.counterName || '').toLowerCase().includes(kw) ||
      String(x.createUserId || '').toLowerCase().includes(kw)
  );
});

async function fetchExcludeList() {
  loading.value = true;
  try {
    excludeList.value = await counterApi.getExcludeCounterList();
  } catch (err) {
    notify(true, `查詢排除專櫃清單失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function handleAddExclude() {
  if (!excludeForm.counterId) {
    notify(true, '專櫃代號 (counterId) 不能為空');
    return;
  }
  savingExclude.value = true;
  notify(false, '');
  try {
    await counterApi.addExcludeCounter({
      counterId: excludeForm.counterId,
      counterName: excludeForm.counterName,
      createUserId: excludeForm.createUserId,
    });
    notify(false, `已新增排除專櫃：${excludeForm.counterId}`);
    excludeForm.counterId = '';
    excludeForm.counterName = '';
    await fetchExcludeList();
  } catch (err) {
    notify(true, `新增排除專櫃失敗：${err.message}`);
  } finally {
    savingExclude.value = false;
  }
}

async function handleRemoveExclude(item) {
  if (!window.confirm(`確定移除排除專櫃「${item.counterId} - ${item.counterName || ''}」？`)) {
    return;
  }
  removingId.value = item.counterId;
  notify(false, '');
  try {
    await counterApi.removeExcludeCounter({ counterId: item.counterId });
    notify(false, `已移除排除專櫃：${item.counterId}`);
    await fetchExcludeList();
  } catch (err) {
    notify(true, `移除排除專櫃失敗：${err.message}`);
  } finally {
    removingId.value = '';
  }
}

// --- Tab 1: 專櫃與部門清單 ---
const listMode = ref('counterList');
const listKeyword = ref('');
const rawListRows = ref([]);

const listColumns = computed(() => collectColumns(rawListRows.value));
const hasCounterIdCol = computed(
  () => listColumns.value.includes('lnt06') || listColumns.value.includes('counterId')
);

const filteredListRows = computed(() => {
  const kw = listKeyword.value.toLowerCase();
  if (!kw) return rawListRows.value;
  return rawListRows.value.filter((row) =>
    Object.values(row || {}).some((v) => String(v ?? '').toLowerCase().includes(kw))
  );
});

async function loadListByMode(mode = listMode.value) {
  listMode.value = mode;
  loading.value = true;
  notify(false, '');
  try {
    if (mode === 'allCounter') {
      rawListRows.value = await counterApi.getAllCounter();
    } else if (mode === 'deptList') {
      rawListRows.value = await counterApi.getDeptList();
    } else {
      rawListRows.value = await counterApi.getCounterList();
    }
  } catch (err) {
    rawListRows.value = [];
    notify(true, `查詢清單失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

// --- Tab 2: 代號／發票查櫃 ---
const idQuery = reactive({ counterId: '' });
const invoiceQuery = reactive({ invoiceNo: '', randomNo: 'uncheck' });
const lookupResults = ref([]);
const lookupColumns = computed(() => collectColumns(lookupResults.value));

async function handleQueryById() {
  loading.value = true;
  notify(false, '');
  try {
    lookupResults.value = await counterApi.getCounterByID(idQuery.counterId);
    notify(false, `查詢完成，共 ${lookupResults.value.length} 筆專櫃資料`);
  } catch (err) {
    lookupResults.value = [];
    notify(true, `依專櫃代號查詢失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function handleQueryByInvoice() {
  loading.value = true;
  notify(false, '');
  try {
    const res = await counterApi.getCounterByInvoice(
      invoiceQuery.invoiceNo,
      invoiceQuery.randomNo || 'uncheck'
    );
    lookupResults.value = res ? [res] : [];
    notify(false, res ? '已查得發票對應專櫃' : '查無對應專櫃');
  } catch (err) {
    lookupResults.value = [];
    notify(true, `依發票查詢專櫃失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

function refreshActiveTab() {
  if (activeTab.value === 'list') {
    loadListByMode(listMode.value);
    fetchExcludeList();
  } else if (activeTab.value === 'exclude') {
    fetchExcludeList();
  }
}

function switchTab(key) {
  activeTab.value = key;
  notify(false, '');
  if (key === 'list') {
    loadListByMode(listMode.value);
  } else if (key === 'exclude') {
    fetchExcludeList();
  }
}

onMounted(() => {
  loadListByMode('counterList');
  fetchExcludeList();
});
</script>

<style scoped>
.counter-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1240px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.page-header h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 13px;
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
.card {
  background: #fff;
  padding: 20px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
}
.tab-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  color: #374151;
  border-radius: 6px;
  padding: 7px 14px;
  font-size: 13px;
  cursor: pointer;
}
.tab-btn.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 14px;
}
.mode-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chip-btn {
  border: 1px solid #d1d5db;
  background: #fff;
  color: #374151;
  border-radius: 999px;
  padding: 6px 13px;
  font-size: 12px;
  cursor: pointer;
}
.chip-btn.active {
  background: #1d4ed8;
  border-color: #1d4ed8;
  color: #fff;
  font-weight: 600;
}
.two-col {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 16px;
}
.sub-card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  background: #fcfcfd;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.hint {
  margin: 4px 0 0;
  font-size: 12px;
  color: #6b7280;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 180px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.stat-row {
  display: flex;
  align-items: center;
}
.stat-pill {
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 5px 13px;
  font-size: 12px;
  color: #374151;
}
.mb-8 {
  margin-bottom: 8px;
}
.mt-10 {
  margin-top: 10px;
}
.mt-12 {
  margin-top: 12px;
}
.mt-16 {
  margin-top: 16px;
}
.table-wrap {
  overflow-x: auto;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th,
.data-table td {
  padding: 9px 10px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  white-space: nowrap;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.empty-td {
  text-align: center !important;
  padding: 24px !important;
  color: #9ca3af;
}
.badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}
.badge-ok {
  background: #ecfdf5;
  color: #065f46;
}
.badge-warn {
  background: #fef2f2;
  color: #991b1b;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 15px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-sm {
  padding: 4px 9px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-danger {
  background: #dc2626;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>