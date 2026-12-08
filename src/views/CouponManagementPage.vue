<template>
  <div class="coupon-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>優惠券狀態、歷史紀錄與券別查詢</h2>
          <p class="sub">整合優惠券狀態查詢、會員優惠券歷史與優惠券類型主檔（/Surrounding/rest/app/Coupon）</p>
        </div>
        <button type="button" class="btn btn-outline" :disabled="loading" @click="handleRefreshType">
          {{ loading ? '載入中...' : '重新載入券別主檔' }}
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

        <!-- Tab 1: 優惠券狀態查詢 (getCouponStatus / getCouponStatus2) -->
        <template v-if="activeTab === 'status'">
          <form class="toolbar" @submit.prevent="handleQueryStatus">
            <div class="field wide-field">
              <label>優惠券 ID (couponID) *</label>
              <input
                v-model.trim="statusForm.couponID"
                type="text"
                required
                placeholder="支援單筆或多筆以逗號分隔，例如：CP001,CP002"
              />
            </div>

            <div class="field">
              <label>查詢方式</label>
              <select v-model="statusForm.method" class="select-input">
                <option value="GET">GET (/getCouponStatus)</option>
                <option value="POST">POST (/getCouponStatus2)</option>
              </select>
            </div>

            <div class="actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '查詢中...' : '查詢優惠券狀態' }}
              </button>
              <button type="button" class="btn btn-outline" @click="clearStatusResult">
                清除結果
              </button>
            </div>
          </form>

          <div class="stat-row mt-12">
            <span class="stat-pill">
              共 <strong>{{ statusRows.length }}</strong> 筆優惠券狀態紀錄
            </span>
          </div>

          <div class="table-wrap mt-12">
            <table class="data-table">
              <thead>
                <tr v-if="statusColumns.length > 0">
                  <th>#</th>
                  <th v-for="col in statusColumns" :key="col">{{ col }}</th>
                </tr>
                <tr v-else>
                  <th>優惠券狀態資料</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="statusRows.length === 0">
                  <td :colspan="statusColumns.length + 1" class="empty-td">
                    {{ loading ? '查詢中...' : '尚無優惠券狀態資料，請輸入優惠券 ID 查詢' }}
                  </td>
                </tr>
                <tr v-for="(row, idx) in statusRows" :key="idx">
                  <td class="mono">{{ idx + 1 }}</td>
                  <td v-for="col in statusColumns" :key="col">{{ formatCell(row[col]) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 2: 會員優惠券歷史紀錄 (getCouponHistByMemberID) -->
        <template v-else-if="activeTab === 'history'">
          <form class="form-grid" @submit.prevent="handleQueryHistory">
            <div class="field">
              <label>會員編號 (memberID) *</label>
              <input
                v-model.trim="historyForm.memberID"
                type="text"
                required
                placeholder="請輸入會員編號"
              />
            </div>

            <div class="field">
              <label>起始日期 (startDate) *</label>
              <input
                v-model="historyForm.startDate"
                type="date"
                required
              />
            </div>

            <div class="field">
              <label>結束日期 (endDate) *</label>
              <input
                v-model="historyForm.endDate"
                type="date"
                required
              />
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '查詢中...' : '查詢優惠券歷史' }}
              </button>
              <button type="button" class="btn btn-outline" @click="clearHistoryResult">
                清除結果
              </button>
            </div>
          </form>

          <div class="stat-row mt-12">
            <span class="stat-pill">
              共 <strong>{{ historyRows.length }}</strong> 筆歷史紀錄
            </span>
          </div>

          <div class="table-wrap mt-12">
            <table class="data-table">
              <thead>
                <tr v-if="historyColumns.length > 0">
                  <th>#</th>
                  <th v-for="col in historyColumns" :key="col">{{ col }}</th>
                </tr>
                <tr v-else>
                  <th>優惠券歷史紀錄</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="historyRows.length === 0">
                  <td :colspan="historyColumns.length + 1" class="empty-td">
                    {{ loading ? '查詢中...' : '尚無優惠券歷史資料' }}
                  </td>
                </tr>
                <tr v-for="(row, idx) in historyRows" :key="idx">
                  <td class="mono">{{ idx + 1 }}</td>
                  <td v-for="col in historyColumns" :key="col">{{ formatCell(row[col]) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 3: 優惠券類型主檔 (getCouponType) -->
        <template v-else>
          <div class="toolbar">
            <div class="field">
              <label>關鍵字篩選</label>
              <input
                v-model.trim="typeKeyword"
                type="text"
                placeholder="依券別代碼或名稱篩選"
              />
            </div>
            <span class="stat-pill">
              顯示 <strong>{{ filteredTypeRows.length }}</strong> / {{ typeRows.length }} 筆券別資料
            </span>
          </div>

          <div class="table-wrap mt-12">
            <table class="data-table">
              <thead>
                <tr v-if="typeColumns.length > 0">
                  <th>#</th>
                  <th v-for="col in typeColumns" :key="col">{{ col }}</th>
                </tr>
                <tr v-else>
                  <th>優惠券類型資料</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="filteredTypeRows.length === 0">
                  <td :colspan="typeColumns.length + 1" class="empty-td">
                    {{ loading ? '載入中...' : '查無優惠券類型資料' }}
                  </td>
                </tr>
                <tr v-for="(row, idx) in filteredTypeRows" :key="idx">
                  <td class="mono">{{ idx + 1 }}</td>
                  <td v-for="col in typeColumns" :key="col">{{ formatCell(row[col]) }}</td>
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
import { couponApi } from '@/api/couponApi';

const tabs = [
  { key: 'status', label: '優惠券狀態查詢' },
  { key: 'history', label: '會員優惠券歷史' },
  { key: 'type', label: '優惠券類型主檔' },
];

const activeTab = ref('status');
const loading = ref(false);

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

// --- Tab 1: 優惠券狀態查詢 ---
const statusForm = reactive({
  couponID: '',
  method: 'GET',
});
const statusRows = ref([]);
const statusColumns = computed(() => collectColumns(statusRows.value));

function clearStatusResult() {
  statusRows.value = [];
  notify(false, '');
}

async function handleQueryStatus() {
  if (!statusForm.couponID) {
    notify(true, '請輸入優惠券 ID (couponID)');
    return;
  }
  loading.value = true;
  notify(false, '');
  try {
    statusRows.value =
      statusForm.method === 'POST'
        ? await couponApi.getCouponStatus2(statusForm.couponID)
        : await couponApi.getCouponStatus(statusForm.couponID);
    notify(false, `查詢完成，共 ${statusRows.value.length} 筆狀態紀錄`);
  } catch (err) {
    statusRows.value = [];
    notify(true, `查詢優惠券狀態失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

// --- Tab 2: 會員優惠券歷史紀錄 ---
function getDefaultDateRange() {
  const now = new Date();
  const end = now.toISOString().slice(0, 10);
  const startDateObj = new Date(now);
  startDateObj.setMonth(startDateObj.getMonth() - 1);
  const start = startDateObj.toISOString().slice(0, 10);
  return { start, end };
}

const defaultRange = getDefaultDateRange();
const historyForm = reactive({
  memberID: '',
  startDate: defaultRange.start,
  endDate: defaultRange.end,
});
const historyRows = ref([]);
const historyColumns = computed(() => collectColumns(historyRows.value));

function clearHistoryResult() {
  historyRows.value = [];
  notify(false, '');
}

async function handleQueryHistory() {
  if (!historyForm.memberID || !historyForm.startDate || !historyForm.endDate) {
    notify(true, '請完整填寫會員編號與起迄日期');
    return;
  }
  if (historyForm.startDate > historyForm.endDate) {
    notify(true, '起始日期不可晚於結束日期');
    return;
  }
  loading.value = true;
  notify(false, '');
  try {
    historyRows.value = await couponApi.getCouponHistByMemberID(
      historyForm.memberID,
      historyForm.startDate,
      historyForm.endDate
    );
    notify(false, `查詢完成，共 ${historyRows.value.length} 筆歷史紀錄`);
  } catch (err) {
    historyRows.value = [];
    notify(true, `查詢優惠券歷史失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

// --- Tab 3: 優惠券類型主檔 ---
const typeRows = ref([]);
const typeKeyword = ref('');
const typeColumns = computed(() => collectColumns(typeRows.value));

const filteredTypeRows = computed(() => {
  const kw = typeKeyword.value.toLowerCase();
  if (!kw) return typeRows.value;
  return typeRows.value.filter((row) =>
    Object.values(row || {}).some((v) => String(v ?? '').toLowerCase().includes(kw))
  );
});

async function fetchCouponTypes() {
  loading.value = true;
  try {
    typeRows.value = await couponApi.getCouponType();
  } catch (err) {
    typeRows.value = [];
    notify(true, `查詢優惠券類型失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

function handleRefreshType() {
  activeTab.value = 'type';
  notify(false, '');
  fetchCouponTypes();
}

function switchTab(key) {
  activeTab.value = key;
  notify(false, '');
  if (key === 'type' && typeRows.value.length === 0) {
    fetchCouponTypes();
  }
}

onMounted(() => {
  fetchCouponTypes();
});
</script>

<style scoped>
.coupon-page {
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
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 190px;
}
.wide-field {
  flex: 1;
  min-width: 280px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input,
.select-input {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.form-actions,
.actions {
  grid-column: 1 / -1;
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
.mt-12 {
  margin-top: 12px;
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
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>