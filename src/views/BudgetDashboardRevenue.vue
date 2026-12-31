<template>
  <div class="budget-dashboard">
    <header class="topbar">
      <div>
        <h1>Budget 管理 Dashboard</h1>
        <p class="sub">完整對應 BudgetController 9 支 API（達成 100% 專櫃 / 其他銷售 / 銷售更新）</p>
      </div>
      <label class="mock-switch">
        <input
          type="checkbox"
          :checked="useMock"
          @change="handleToggleMock($event.target.checked)"
        />
        <span>Mock 模式：<strong>{{ useMock ? 'ON' : 'OFF' }}</strong></span>
      </label>
    </header>

    <nav class="tabs">
      <button :class="['tab', { active: activeTab === 'reach100' }]" @click="activeTab = 'reach100'">
        達成 100% 專櫃
      </button>
      <button :class="['tab', { active: activeTab === 'otherSale' }]" @click="activeTab = 'otherSale'">
        其他銷售
      </button>
      <button :class="['tab', { active: activeTab === 'saleUpdate' }]" @click="activeTab = 'saleUpdate'">
        銷售更新
      </button>
    </nav>

    <div v-if="statusMessage" :class="['alert', statusType]">
      {{ statusMessage }}
    </div>

    <!-- Tab 1: 達成 100% 專櫃 -->
    <section v-if="activeTab === 'reach100'" class="panel">
      <form class="form-grid" @submit.prevent="handleAddReach100">
        <input v-model="reachForm.counter_id" placeholder="專櫃代號 (counter_id)" required />
        <input v-model="reachForm.org_name" placeholder="組織名稱 (org_name)" required />
        <input v-model="reachForm.sale_s_date" type="date" required />
        <input v-model="reachForm.sale_e_date" type="date" required />
        <input v-model.number="reachForm.gross_profit_rate" type="number" step="0.01" placeholder="毛利率 (%)" required />
        <div class="actions">
          <button type="submit" class="btn primary">新增/更新 (addReach100Counter)</button>
          <button type="button" class="btn" @click="fetchReach100">查詢 (getReach100Counter)</button>
        </div>
      </form>

      <table class="data-table">
        <thead>
          <tr>
            <th>樓層</th>
            <th>部門</th>
            <th>專櫃</th>
            <th>組織</th>
            <th>起訖日</th>
            <th>毛利率 (%)</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in reachRows" :key="`${row.counter_id}-${row.sale_s_date}-${i}`">
            <td>{{ row.floor }}</td>
            <td>{{ row.dept_id }} {{ row.dept_name }}</td>
            <td class="mono">{{ row.counter_id }} {{ row.counter_name }}</td>
            <td>{{ row.org_name }}</td>
            <td class="mono">{{ row.sale_s_date }} ~ {{ row.sale_e_date }}</td>
            <td>{{ row.gross_profit_rate }}</td>
            <td>
              <button class="btn danger sm" @click="handleDelReach100(row)">
                刪除 (delReach100Counter)
              </button>
            </td>
          </tr>
          <tr v-if="reachRows.length === 0">
            <td colspan="7" class="empty">查無達成 100% 專櫃資料</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- Tab 2: 其他銷售 -->
    <section v-if="activeTab === 'otherSale'" class="panel">
      <form class="form-grid" @submit.prevent="handleAddOtherSale">
        <input v-model="otherForm.sn" placeholder="序號 sn (空白或 0 為新增)" />
        <input v-model="otherForm.sale_name" placeholder="銷售名稱 (sale_name)" required />
        <input v-model="otherForm.sale_date" type="date" required />
        <input v-model.number="otherForm.sale_amt" type="number" step="0.01" placeholder="金額 (sale_amt)" required />
        <div class="actions">
          <button type="submit" class="btn primary">新增/更新 (addOtherSale)</button>
          <button type="button" class="btn" @click="fetchOtherSale">查詢 (getAllOtherSale)</button>
        </div>
      </form>

      <table class="data-table">
        <thead>
          <tr>
            <th>SN</th>
            <th>銷售名稱</th>
            <th>日期</th>
            <th>金額</th>
            <th>備註</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in otherSaleRows" :key="row.sn">
            <td class="mono">{{ row.sn }}</td>
            <td>{{ row.sale_name }}</td>
            <td class="mono">{{ row.sale_date }}</td>
            <td class="mono">{{ Number(row.sale_amt || 0).toLocaleString() }}</td>
            <td>{{ row.remark || '-' }}</td>
            <td>
              <button class="btn danger sm" @click="handleDelOtherSale(row)">
                刪除 (delOtherSale)
              </button>
            </td>
          </tr>
          <tr v-if="otherSaleRows.length === 0">
            <td colspan="6" class="empty">查無其他銷售資料</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- Tab 3: 銷售更新 -->
    <section v-if="activeTab === 'saleUpdate'" class="panel">
      <form class="form-grid" @submit.prevent="handleAddSaleUpdate">
        <input v-model="updateForm.counter_id" placeholder="專櫃代號 (counter_id)" required />
        <input v-model="updateForm.org_name" placeholder="組織名稱 (org_name)" required />
        <input v-model="updateForm.sale_s_date" type="date" required />
        <input v-model.number="updateForm.old_sale_update_amt" type="number" step="0.01" placeholder="原金額" required />
        <input v-model.number="updateForm.new_sale_update_amt" type="number" step="0.01" placeholder="新金額" required />
        <input v-model.number="updateForm.new_gross_profit" type="number" step="0.01" placeholder="新毛利" required />
        <div class="actions">
          <button type="submit" class="btn primary">新增 (addSaleUpdate)</button>
          <button type="button" class="btn" @click="fetchSaleUpdate">查詢 (getSaleUpdate)</button>
        </div>
      </form>

      <table class="data-table">
        <thead>
          <tr>
            <th>樓層</th>
            <th>專櫃</th>
            <th>日期</th>
            <th>原金額</th>
            <th>新金額</th>
            <th>差異</th>
            <th>新毛利</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in saleUpdateRows" :key="`${row.counter_id}-${row.sale_s_date}-${i}`">
            <td>{{ row.floor }}</td>
            <td class="mono">{{ row.counter_id }} {{ row.counter_name }}</td>
            <td class="mono">{{ row.sale_s_date }}</td>
            <td class="mono">{{ Number(row.old_sale_update_amt || 0).toLocaleString() }}</td>
            <td class="mono">{{ Number(row.new_sale_update_amt || 0).toLocaleString() }}</td>
            <td class="mono">{{ Number(row.diff_sale_update_amt || 0).toLocaleString() }}</td>
            <td class="mono">{{ Number(row.new_gross_profit || 0).toLocaleString() }}</td>
            <td>
              <button class="btn danger sm" @click="handleDelSaleUpdate(row)">
                刪除 (delSaleUpdate)
              </button>
            </td>
          </tr>
          <tr v-if="saleUpdateRows.length === 0">
            <td colspan="8" class="empty">查無銷售更新資料</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import {
  addOtherSale,
  addReach100Counter,
  addSaleUpdate,
  delOtherSale,
  delReach100Counter,
  delSaleUpdate,
  getAllOtherSale,
  getBudgetMockEnabled,
  getReach100Counter,
  getSaleUpdate,
  setBudgetMockEnabled,
} from '../api/budgetApiRevenue.js';

const useMock = ref(getBudgetMockEnabled());
const activeTab = ref('reach100');
const statusMessage = ref('');
const statusType = ref('info');

const reachRows = ref([]);
const otherSaleRows = ref([]);
const saleUpdateRows = ref([]);

const reachForm = reactive({
  counter_id: 'C001',
  org_name: '百貨本館',
  sale_s_date: '2026-12-01',
  sale_e_date: '2026-12-31',
  gross_profit_rate: 25,
});

const otherForm = reactive({
  sn: '',
  sale_name: '',
  sale_date: '2026-12-31',
  sale_amt: 0,
});

const updateForm = reactive({
  counter_id: 'C002',
  org_name: '百貨本館',
  sale_s_date: '2026-12-31',
  old_sale_update_amt: 100000,
  new_sale_update_amt: 120000,
  new_gross_profit: 30000,
});

function setStatus(type, msg) {
  statusType.value = type;
  statusMessage.value = msg;
}

function handleToggleMock(checked) {
  useMock.value = setBudgetMockEnabled(checked);
  setStatus('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  refreshAll();
}

async function fetchReach100() {
  const res = await getReach100Counter({}, { useMock: useMock.value });
  if (res?.Success === 'Y') reachRows.value = res.rows || [];
  else setStatus('error', res?.ErrorMessage || '查詢達成 100% 專櫃失敗');
}

async function handleAddReach100() {
  const res = await addReach100Counter({ ...reachForm }, { useMock: useMock.value });
  if (res?.Success === 'Y') {
    setStatus('success', `已儲存達成 100% 專櫃 ${reachForm.counter_id}`);
    await fetchReach100();
  } else {
    setStatus('error', res?.ErrorMessage || '新增達成 100% 專櫃失敗');
  }
}

async function handleDelReach100(row) {
  const res = await delReach100Counter(
    { counter_id: row.counter_id, sale_s_date: row.sale_s_date, sale_e_date: row.sale_e_date },
    { useMock: useMock.value }
  );
  if (res?.Success === 'Y') {
    setStatus('success', `已刪除達成 100% 專櫃 ${row.counter_id}`);
    await fetchReach100();
  } else {
    setStatus('error', res?.ErrorMessage || '刪除達成 100% 專櫃失敗');
  }
}

async function fetchOtherSale() {
  const res = await getAllOtherSale({}, { useMock: useMock.value });
  if (res?.Success === 'Y') otherSaleRows.value = res.rows || [];
  else setStatus('error', res?.ErrorMessage || '查詢其他銷售失敗');
}

async function handleAddOtherSale() {
  const res = await addOtherSale(
    { ...otherForm, sn: String(otherForm.sn || '0') },
    { useMock: useMock.value }
  );
  if (res?.Success === 'Y') {
    setStatus('success', `已儲存其他銷售資料 (sn=${res.sn})`);
    otherForm.sn = '';
    otherForm.sale_name = '';
    otherForm.sale_amt = 0;
    await fetchOtherSale();
  } else {
    setStatus('error', res?.ErrorMessage || '新增其他銷售失敗');
  }
}

async function handleDelOtherSale(row) {
  const res = await delOtherSale({ sn: String(row.sn) }, { useMock: useMock.value });
  if (res?.Success === 'Y') {
    setStatus('success', `已刪除其他銷售資料 (sn=${row.sn})`);
    await fetchOtherSale();
  } else {
    setStatus('error', res?.ErrorMessage || '刪除其他銷售失敗');
  }
}

async function fetchSaleUpdate() {
  const res = await getSaleUpdate({}, { useMock: useMock.value });
  if (res?.Success === 'Y') saleUpdateRows.value = res.rows || [];
  else setStatus('error', res?.ErrorMessage || '查詢銷售更新失敗');
}

async function handleAddSaleUpdate() {
  const res = await addSaleUpdate({ ...updateForm }, { useMock: useMock.value });
  if (res?.Success === 'Y') {
    setStatus('success', `已新增銷售更新資料 ${updateForm.counter_id}`);
    await fetchSaleUpdate();
  } else {
    setStatus('error', res?.ErrorMessage || '新增銷售更新失敗');
  }
}

async function handleDelSaleUpdate(row) {
  const res = await delSaleUpdate(
    { counter_id: row.counter_id, sale_s_date: row.sale_s_date },
    { useMock: useMock.value }
  );
  if (res?.Success === 'Y') {
    setStatus('success', `已刪除銷售更新資料 ${row.counter_id}`);
    await fetchSaleUpdate();
  } else {
    setStatus('error', res?.ErrorMessage || '刪除銷售更新失敗');
  }
}

async function refreshAll() {
  await Promise.all([fetchReach100(), fetchOtherSale(), fetchSaleUpdate()]);
}

onMounted(() => {
  refreshAll();
});
</script>

<style scoped>
.budget-dashboard { padding: 20px; font-family: system-ui, sans-serif; color: #1f2937; }
.topbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; }
.sub { margin: 4px 0 0; color: #6b7280; font-size: 13px; }
.mock-switch { display: flex; align-items: center; gap: 8px; background: #f3f4f6; padding: 8px 12px; border-radius: 8px; cursor: pointer; }
.tabs { display: flex; gap: 8px; margin-bottom: 12px; }
.tab { padding: 8px 14px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; cursor: pointer; }
.tab.active { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
.alert { padding: 10px 12px; border-radius: 6px; margin-bottom: 12px; font-size: 13px; }
.alert.info { background: #eff6ff; color: #1d4ed8; }
.alert.success { background: #ecfdf5; color: #047857; }
.alert.error { background: #fef2f2; color: #b91c1c; }
.panel { border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px; background: #fff; }
.form-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.form-grid input { padding: 6px 10px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 13px; }
.actions { display: flex; gap: 8px; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { border-bottom: 1px solid #e5e7eb; padding: 8px; text-align: left; }
.mono { font-family: monospace; }
.empty { text-align: center; color: #6b7280; }
.btn { padding: 6px 12px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; cursor: pointer; font-size: 12px; }
.btn.primary { background: #2563eb; border-color: #2563eb; color: #fff; }
.btn.danger { background: #dc2626; border-color: #dc2626; color: #fff; }
.btn.sm { padding: 4px 8px; }
</style>