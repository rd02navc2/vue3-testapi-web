<!-- src/views/CounterDashboard.vue -->
<template>
  <div class="counter-dashboard">
    <header class="topbar">
      <div>
        <h1>Counter 專櫃與排除清單 Dashboard</h1>
        <p class="subtitle">對應 /Surrounding/rest/app/Counter 全 8 支 API</p>
      </div>
      <div class="topbar-actions">
        <button type="button" class="btn" :disabled="loading.all" @click="handleGetAllCounter">
          {{ loading.all ? '載入中...' : '全部專櫃 (getAllCounter)' }}
        </button>
        <button type="button" class="btn" :disabled="loading.list" @click="handleGetCounterList">
          {{ loading.list ? '載入中...' : '專櫃清單 (getCounterList)' }}
        </button>
        <button type="button" class="btn" :disabled="loading.dept" @click="handleGetDeptList">
          {{ loading.dept ? '載入中...' : '部門清單 (getDeptList)' }}
        </button>
        <label class="mock-toggle">
          <input type="checkbox" v-model="useMock" @change="onToggleMock" />
          <span>Mock 模式（{{ useMock ? '開啟' : '關閉' }}）</span>
        </label>
      </div>
    </header>

    <section v-if="banner.message" :class="['banner', `banner--${banner.type}`]">
      <span>{{ banner.message }}</span>
      <button type="button" @click="banner.message = ''">關閉</button>
    </section>

    <!-- 查詢專櫃：依 ID / 依發票 -->
    <section class="grid-2">
      <div class="panel">
        <h2>依專櫃編號查詢 (getCounterByID)</h2>
        <div class="row-form">
          <input v-model.trim="idQuery.counterId" type="text" placeholder="如 C001,C002" />
          <button type="button" class="btn btn--primary" :disabled="loading.byId" @click="handleGetCounterByID">
            {{ loading.byId ? '查詢中...' : '查詢' }}
          </button>
        </div>
        <div class="table-wrap mt-12">
          <table>
            <thead>
              <tr>
                <th>館別</th>
                <th>專櫃代號</th>
                <th>專櫃名稱</th>
                <th>部門</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="byIdRows.length === 0">
                <td colspan="4" class="empty">尚無查詢結果</td>
              </tr>
              <tr v-for="(r, idx) in byIdRows" :key="`${r.lnt06}-${idx}`">
                <td>{{ r.lntplant || '-' }}</td>
                <td>{{ r.lnt06 || '-' }}</td>
                <td>{{ r.lnt09 || '-' }}</td>
                <td>{{ r.lnt30 || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <h2>依發票查詢專櫃 (getCounterByInvoice)</h2>
        <div class="row-form">
          <input v-model.trim="invoiceQuery.invoiceNo" type="text" placeholder="發票號碼" />
          <input v-model.trim="invoiceQuery.randomNo" type="text" placeholder="隨機碼 / 金額" />
          <button
            type="button"
            class="btn btn--primary"
            :disabled="loading.byInvoice"
            @click="handleGetCounterByInvoice"
          >
            {{ loading.byInvoice ? '查詢中...' : '查詢' }}
          </button>
        </div>
        <div class="result-box mt-12" v-if="invoiceCounter">
          <div><strong>專櫃代號 (lnt06)：</strong>{{ invoiceCounter.lnt06 || '-' }}</div>
          <div><strong>專櫃名稱 (lnt09)：</strong>{{ invoiceCounter.lnt09 || '-' }}</div>
        </div>
      </div>
    </section>

    <!-- 排除專櫃管理 -->
    <section class="panel">
      <div class="panel-header">
        <h2>排除專櫃管理 (excludeCounter/list, add, remove)</h2>
        <button type="button" class="btn" :disabled="loading.excludeList" @click="handleGetExcludeList">
          {{ loading.excludeList ? '載入中...' : '重新整理排除清單' }}
        </button>
      </div>
      <div class="row-form mb-12">
        <input v-model.trim="excludeForm.counterId" type="text" placeholder="專櫃代碼 (counterId)" />
        <input v-model.trim="excludeForm.counterName" type="text" placeholder="專櫃名稱 (counterName)" />
        <input v-model.trim="excludeForm.createUserId" type="text" placeholder="建立人員" />
        <button type="button" class="btn btn--primary" :disabled="loading.addExclude" @click="handleAddExclude">
          {{ loading.addExclude ? '新增中...' : '新增排除專櫃' }}
        </button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>專櫃代碼</th>
              <th>專櫃名稱</th>
              <th>建立人員</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="excludeRows.length === 0">
              <td colspan="4" class="empty">尚無排除專櫃資料</td>
            </tr>
            <tr v-for="row in excludeRows" :key="row.counterId">
              <td>{{ row.counterId }}</td>
              <td>{{ row.counterName }}</td>
              <td>{{ row.createUserId }}</td>
              <td>
                <button
                  type="button"
                  class="btn btn--sm btn--danger"
                  :disabled="loading.removeId === row.counterId"
                  @click="handleRemoveExclude(row)"
                >
                  {{ loading.removeId === row.counterId ? '移除中...' : '移除' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 全部專櫃 / 專櫃清單 / 部門清單 -->
    <section class="grid-2">
      <div class="panel">
        <h2>全部專櫃 (getAllCounter) — {{ allCounterRows.length }} 筆</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>館別</th>
                <th>代號</th>
                <th>名稱</th>
                <th>部門</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="allCounterRows.length === 0">
                <td colspan="4" class="empty">無資料</td>
              </tr>
              <tr v-for="(r, idx) in allCounterRows" :key="`all-${r.lnt06}-${idx}`">
                <td>{{ r.lntplant || '-' }}</td>
                <td>{{ r.lnt06 || '-' }}</td>
                <td>{{ r.lnt09 || '-' }}</td>
                <td>{{ r.lnt30 || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <h2>專櫃清單 (getCounterList) &amp; 部門清單 (getDeptList)</h2>
        <div class="table-wrap mb-12">
          <table>
            <thead>
              <tr>
                <th>專櫃代號</th>
                <th>專櫃名稱</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="counterListRows.length === 0">
                <td colspan="2" class="empty">無專櫃清單</td>
              </tr>
              <tr v-for="(r, idx) in counterListRows" :key="`cnt-${r.lnt06}-${idx}`">
                <td>{{ r.lnt06 || '-' }}</td>
                <td>{{ r.lnt09 || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>部門名稱 (lnt09)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="deptRows.length === 0">
                <td class="empty">無部門清單</td>
              </tr>
              <tr v-for="(d, idx) in deptRows" :key="`dept-${idx}`">
                <td>{{ d.lnt09 || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import {
  addExcludeCounter,
  getAllCounter,
  getCounterByID,
  getCounterByInvoice,
  getCounterList,
  getDeptList,
  getExcludeCounterList,
  getUseMock,
  removeExcludeCounter,
  setUseMock
} from '../api/counterApi.js';

const useMock = ref(getUseMock());

const allCounterRows = ref([]);
const counterListRows = ref([]);
const deptRows = ref([]);
const byIdRows = ref([]);
const excludeRows = ref([]);
const invoiceCounter = ref(null);

const loading = reactive({
  all: false,
  list: false,
  dept: false,
  byId: false,
  byInvoice: false,
  excludeList: false,
  addExclude: false,
  removeId: ''
});

const idQuery = reactive({ counterId: 'C001,C002' });
const invoiceQuery = reactive({ invoiceNo: 'AB12345678', randomNo: '1200' });
const excludeForm = reactive({
  counterId: '',
  counterName: '',
  createUserId: 'davidchung'
});

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  refreshAll();
}

async function handleGetAllCounter() {
  loading.all = true;
  try {
    const res = await getAllCounter();
    if (res.ok) {
      allCounterRows.value = Array.isArray(res.data) ? res.data : [];
    } else {
      showBanner('error', res.message || '查詢全部專櫃失敗');
    }
  } finally {
    loading.all = false;
  }
}

async function handleGetCounterList() {
  loading.list = true;
  try {
    const res = await getCounterList();
    if (res.ok) {
      counterListRows.value = Array.isArray(res.data) ? res.data : [];
    } else {
      showBanner('error', res.message || '查詢專櫃清單失敗');
    }
  } finally {
    loading.list = false;
  }
}

async function handleGetDeptList() {
  loading.dept = true;
  try {
    const res = await getDeptList();
    if (res.ok) {
      deptRows.value = Array.isArray(res.data) ? res.data : [];
    } else {
      showBanner('error', res.message || '查詢部門清單失敗');
    }
  } finally {
    loading.dept = false;
  }
}

async function handleGetCounterByID() {
  loading.byId = true;
  try {
    const res = await getCounterByID({ counterId: idQuery.counterId });
    if (res.ok) {
      byIdRows.value = Array.isArray(res.data) ? res.data : [];
      showBanner('info', `依 ID 查得 ${byIdRows.value.length} 筆專櫃`);
    } else {
      showBanner('error', res.message || '依 ID 查詢失敗');
    }
  } finally {
    loading.byId = false;
  }
}

async function handleGetCounterByInvoice() {
  loading.byInvoice = true;
  try {
    const res = await getCounterByInvoice(invoiceQuery.invoiceNo, invoiceQuery.randomNo);
    if (res.ok) {
      invoiceCounter.value = res.data || null;
      showBanner('success', '已取得發票對應專櫃');
    } else {
      showBanner('error', res.message || '依發票查詢專櫃失敗');
    }
  } finally {
    loading.byInvoice = false;
  }
}

async function handleGetExcludeList() {
  loading.excludeList = true;
  try {
    const res = await getExcludeCounterList();
    if (!res.ok) {
      showBanner('error', res.message || '查詢排除清單失敗');
      return;
    }
    const dto = res.data;
    if (dto?.code && dto.code !== '0') {
      showBanner('error', dto.message || '查詢排除清單失敗');
      return;
    }
    excludeRows.value = Array.isArray(dto?.data) ? dto.data : [];
  } finally {
    loading.excludeList = false;
  }
}

async function handleAddExclude() {
  loading.addExclude = true;
  try {
    const res = await addExcludeCounter({ ...excludeForm });
    const dto = res.data;
    if (res.ok && (!dto?.code || dto.code === '0')) {
      showBanner('success', '新增排除專櫃成功');
      excludeForm.counterId = '';
      excludeForm.counterName = '';
      await handleGetExcludeList();
    } else {
      showBanner('error', dto?.message || res.message || '新增排除專櫃失敗');
    }
  } finally {
    loading.addExclude = false;
  }
}

async function handleRemoveExclude(row) {
  loading.removeId = row.counterId;
  try {
    const res = await removeExcludeCounter({
      counterId: row.counterId,
      counterName: row.counterName
    });
    const dto = res.data;
    if (res.ok && (!dto?.code || dto.code === '0')) {
      showBanner('success', `已移除排除專櫃 ${row.counterId}`);
      await handleGetExcludeList();
    } else {
      showBanner('error', dto?.message || res.message || '移除排除專櫃失敗');
    }
  } finally {
    loading.removeId = '';
  }
}

function refreshAll() {
  handleGetAllCounter();
  handleGetCounterList();
  handleGetDeptList();
  handleGetExcludeList();
}

onMounted(() => {
  refreshAll();
});
</script>

<style scoped>
.counter-dashboard {
  max-width: 1180px;
  margin: 0 auto;
  padding: 24px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1f2937;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 20px;
}

.topbar h1 {
  margin: 0;
  font-size: 22px;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.topbar-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.mock-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #f9fafb;
  font-size: 14px;
  cursor: pointer;
}

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 14px;
}

.banner--info {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e40af;
}

.banner--success {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
}

.banner--error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 18px;
  margin-bottom: 18px;
}

.panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 18px;
  margin-bottom: 18px;
}

.panel h2 {
  margin: 0 0 12px;
  font-size: 16px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 12px;
}

.panel-header h2 {
  margin: 0;
}

.row-form {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.row-form input {
  flex: 1 1 150px;
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
}

.result-box {
  padding: 12px;
  border-radius: 8px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  font-size: 14px;
  line-height: 1.6;
}

.mt-12 {
  margin-top: 12px;
}

.mb-12 {
  margin-bottom: 12px;
}

.btn {
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 13px;
  background: #ffffff;
  cursor: pointer;
}

.btn--sm {
  padding: 5px 10px;
}

.btn--primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
}

.btn--danger {
  background: #dc2626;
  border-color: #dc2626;
  color: #ffffff;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

th,
td {
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}

th {
  background: #f9fafb;
  font-weight: 600;
}

.empty {
  text-align: center;
  color: #6b7280;
  padding: 20px;
}
</style>