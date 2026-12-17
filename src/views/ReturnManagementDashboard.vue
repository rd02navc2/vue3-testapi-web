<script setup>
import { ref, computed, onMounted } from 'vue';
import {
  getReturnUseMock,
  setReturnUseMock,
  resetReturnMockData,
  fetchReturnList,
  fetchReturnAbList,
  submitReturnAction,
} from '../api/returnManagementApi.js';

const useMock = ref(getReturnUseMock());
const activeTab = ref('returns'); // 'returns' | 'abnormal'
const loading = ref(false);
const submitting = ref(false);
const feedback = ref({ type: '', text: '' });

// 退貨查詢條件
const query = ref({
  platform: 'ALL', // 'ALL' | 'Yahoo' | 'Rakuten' | 'PChome' | 'momo'
  sale_s_date: '2026-12-01',
  sale_e_date: '2026-12-31',
  search_orderid: '',
});

const returnRows = ref([]);
const selectedKeys = ref([]); // `${row.return_id}__${row.transaction_id}`
const rejectReason = ref('');

// 退貨異常查詢條件
const abQuery = ref({
  sale_s_date: '2026-12-01',
  sale_e_date: '2026-12-31',
});
const returnAbRows = ref([]);

function setMessage(type, text) {
  feedback.value = { type, text };
}

function rowKey(row) {
  return `${row.return_id}__${row.transaction_id}`;
}

const isAllSelected = computed(() => {
  return returnRows.value.length > 0 && returnRows.value.every((r) => selectedKeys.value.includes(rowKey(r)));
});

function toggleSelectAll(e) {
  if (e.target.checked) {
    selectedKeys.value = returnRows.value.map((r) => rowKey(r));
  } else {
    selectedKeys.value = [];
  }
}

const summary = computed(() => {
  const totalCount = returnRows.value.length;
  const totalReturnAmount = returnRows.value.reduce((sum, r) => sum + Number(r.ReturnPrice || 0), 0);
  const totalCostAmount = returnRows.value.reduce((sum, r) => sum + Number(r.CostPrice || 0), 0);
  return {
    totalCount,
    selectedCount: selectedKeys.value.length,
    totalReturnAmount,
    totalCostAmount,
  };
});

async function loadReturns() {
  loading.value = true;
  try {
    const res = await fetchReturnList({
      platform: query.value.platform,
      sale_s_date: query.value.sale_s_date,
      sale_e_date: query.value.sale_e_date,
      search_orderid: query.value.search_orderid.trim(),
    });
    if (res.Success === 'Y' || Array.isArray(res.rows)) {
      returnRows.value = res.rows || [];
      selectedKeys.value = [];
    } else {
      setMessage('error', res.ErrorMessage || '查詢退貨明細失敗');
    }
  } catch (err) {
    setMessage('error', err.message || '查詢退貨明細發生例外');
  } finally {
    loading.value = false;
  }
}

async function loadReturnAb() {
  loading.value = true;
  try {
    const res = await fetchReturnAbList({
      sale_s_date: abQuery.value.sale_s_date,
      sale_e_date: abQuery.value.sale_e_date,
    });
    if (res.Success === 'Y' || Array.isArray(res.rows)) {
      returnAbRows.value = res.rows || [];
    } else {
      setMessage('error', res.ErrorMessage || '查詢退貨異常明細失敗');
    }
  } catch (err) {
    setMessage('error', err.message || '查詢退貨異常發生例外');
  } finally {
    loading.value = false;
  }
}

async function handleSubmit(action) {
  const selectData = returnRows.value
    .filter((r) => selectedKeys.value.includes(rowKey(r)))
    .map((r) => ({
      return_id: r.return_id,
      transaction_id: r.transaction_id,
    }));

  if (selectData.length === 0) {
    setMessage('error', '請先勾選至少一筆退貨資料');
    return;
  }

  if (action === 'No' && !rejectReason.value.trim()) {
    setMessage('error', '駁回（No）時請填寫駁回原因');
    return;
  }

  submitting.value = true;
  try {
    const res = await submitReturnAction({
      action,
      returnReason: rejectReason.value.trim(),
      select_data: selectData,
    });

    if (res.Success === 'Y') {
      setMessage(
        'success',
        `已成功送出 ${selectData.length} 筆退貨審核（action=${action}，並同步狀態）`
      );
      if (action === 'No') rejectReason.value = '';
      await loadReturns();
    } else {
      setMessage('error', res.ErrorMessage || '退貨審核送出失敗');
    }
  } catch (err) {
    setMessage('error', err.message || '退貨審核發生例外');
  } finally {
    submitting.value = false;
  }
}

async function handleToggleMock() {
  useMock.value = setReturnUseMock(!useMock.value);
  setMessage(
    'success',
    useMock.value
      ? '已切換為 Mock 模式（使用本地退貨/退貨異常假資料）'
      : '已切換為真實 API 模式（連接 /Yahoo/rest/Return）'
  );
  await loadReturns();
  await loadReturnAb();
}

async function handleResetMock() {
  resetReturnMockData();
  rejectReason.value = '';
  setMessage('success', '已重設退貨 Mock 資料');
  await loadReturns();
  await loadReturnAb();
}

onMounted(async () => {
  await loadReturns();
  await loadReturnAb();
});
</script>

<template>
  <div class="return-dashboard">
    <header class="header">
      <div>
        <h1>退貨審核與異常處理 Dashboard</h1>
        <p class="sub">對應 `/Yahoo/rest/Return`（`getReturn`、`getReturnAb`、`submit`）</p>
      </div>
      <div class="header-actions">
        <label class="mock-switch">
          <input type="checkbox" :checked="useMock" @change="handleToggleMock" />
          <span>{{ useMock ? 'Mock 模式：ON' : 'Mock 模式：OFF（真實 API）' }}</span>
        </label>
        <button v-if="useMock" class="btn btn-ghost" @click="handleResetMock">重設 Mock</button>
      </div>
    </header>

    <div v-if="feedback.text" :class="['alert', `alert-${feedback.type}`]">
      {{ feedback.text }}
    </div>

    <nav class="tabs">
      <button :class="['tab', { active: activeTab === 'returns' }]" @click="activeTab = 'returns'">
        退貨明細與批次審核（getReturn / submit）
      </button>
      <button :class="['tab', { active: activeTab === 'abnormal' }]" @click="activeTab = 'abnormal'">
        退貨異常明細（getReturnAb）
      </button>
    </nav>

    <!-- 分頁一：退貨明細與批次審核 -->
    <template v-if="activeTab === 'returns'">
      <section class="stats">
        <div class="stat-card">
          <span>退貨筆數</span>
          <strong>{{ summary.totalCount }}</strong>
        </div>
        <div class="stat-card">
          <span>已勾選筆數</span>
          <strong class="accent">{{ summary.selectedCount }}</strong>
        </div>
        <div class="stat-card">
          <span>退貨金額合計</span>
          <strong>${{ summary.totalReturnAmount.toLocaleString() }}</strong>
        </div>
        <div class="stat-card">
          <span>成本金額合計</span>
          <strong>${{ summary.totalCostAmount.toLocaleString() }}</strong>
        </div>
      </section>

      <section class="panel">
        <h3>退貨條件查詢</h3>
        <div class="row-flex">
          <select v-model="query.platform">
            <option value="ALL">全部平台（Mock 檢視用）</option>
            <option value="Yahoo">Yahoo</option>
            <option value="Rakuten">Rakuten</option>
            <option value="PChome">PChome</option>
            <option value="momo">momo</option>
          </select>
          <input v-model="query.sale_s_date" type="date" />
          <span>至</span>
          <input v-model="query.sale_e_date" type="date" />
          <input
            v-model="query.search_orderid"
            type="text"
            placeholder="訂單編號 / 交易編號 / 退貨編號"
            class="grow"
          />
          <button class="btn btn-secondary" :disabled="loading" @click="loadReturns">
            {{ loading ? '查詢中...' : '查詢退貨' }}
          </button>
        </div>
      </section>

      <section class="panel action-bar">
        <div class="row-flex">
          <button class="btn btn-success" :disabled="submitting" @click="handleSubmit('Yes')">
            {{ submitting ? '處理中...' : '批次核准 (Yes)' }}
          </button>
          <input
            v-model="rejectReason"
            type="text"
            placeholder="駁回原因（action=No 時必填）"
            class="w-64"
          />
          <button class="btn btn-danger" :disabled="submitting" @click="handleSubmit('No')">
            {{ submitting ? '處理中...' : '批次駁回 (No)' }}
          </button>
        </div>
      </section>

      <section class="table-wrap">
        <table>
          <thead>
            <tr>
              <th><input type="checkbox" :checked="isAllSelected" @change="toggleSelectAll" /></th>
              <th>平台</th>
              <th>建立日期</th>
              <th>退貨編號</th>
              <th>訂單編號</th>
              <th>交易編號</th>
              <th>買家</th>
              <th>商品名稱</th>
              <th>規格</th>
              <th>數量</th>
              <th>退貨價</th>
              <th>成本</th>
              <th>退貨原因</th>
              <th>狀態</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="returnRows.length === 0">
              <td colspan="14" class="center">查無符合條件的退貨資料</td>
            </tr>
            <tr v-for="row in returnRows" :key="rowKey(row)">
              <td>
                <input v-model="selectedKeys" type="checkbox" :value="rowKey(row)" />
              </td>
              <td><span class="pill">{{ row.platform }}</span></td>
              <td>{{ row.ReturnCreateDate }}</td>
              <td><code>{{ row.return_id }}</code></td>
              <td>{{ row.order_id }}</td>
              <td><code>{{ row.transaction_id }}</code></td>
              <td>{{ row.BuyerName || '-' }}</td>
              <td>{{ row.ProductName }}</td>
              <td>{{ row.Spec || '-' }}</td>
              <td class="num">{{ row.Amount ?? 1 }}</td>
              <td class="num">${{ Number(row.ReturnPrice || 0).toLocaleString() }}</td>
              <td class="num">${{ Number(row.CostPrice || 0).toLocaleString() }}</td>
              <td>{{ row.ReturnReason }}</td>
              <td>
                <span class="status-badge">
                  {{ row.ReturnStatus || row.ReturnStatusDesc || row.ReturnStatusCode || '-' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>

    <!-- 分頁二：退貨異常明細 -->
    <template v-else>
      <section class="panel">
        <h3>退貨異常日期區間查詢</h3>
        <div class="row-flex">
          <input v-model="abQuery.sale_s_date" type="date" />
          <span>至</span>
          <input v-model="abQuery.sale_e_date" type="date" />
          <button class="btn btn-primary" :disabled="loading" @click="loadReturnAb">
            {{ loading ? '查詢中...' : '查詢異常明細' }}
          </button>
        </div>
      </section>

      <section class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>退貨建立日</th>
              <th>異常建立日</th>
              <th>異常單號</th>
              <th>退貨編號</th>
              <th>訂單編號</th>
              <th>買家</th>
              <th>商品名稱</th>
              <th>退貨價</th>
              <th>成本</th>
              <th>異常狀態</th>
              <th>異常備註</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="returnAbRows.length === 0">
              <td colspan="11" class="center">查無符合條件的退貨異常紀錄</td>
            </tr>
            <tr v-for="ab in returnAbRows" :key="ab.return_abnormality_id">
              <td>{{ ab.ReturnCreateDate }}</td>
              <td>{{ ab.ReturnAbnormalityCreateDate }}</td>
              <td><code>{{ ab.return_abnormality_id }}</code></td>
              <td><code>{{ ab.return_id }}</code></td>
              <td>{{ ab.order_id }}</td>
              <td>{{ ab.BuyerName || '-' }}</td>
              <td>{{ ab.ProductName }}</td>
              <td class="num">${{ Number(ab.ReturnPrice || 0).toLocaleString() }}</td>
              <td class="num">${{ Number(ab.CostPrice || 0).toLocaleString() }}</td>
              <td><span class="pill pill-warn">{{ ab.ReturnAbnormalityStatus }}</span></td>
              <td>{{ ab.ReturnAbnormalityRemark }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
  </div>
</template>

<style scoped>
.return-dashboard {
  max-width: 1360px;
  margin: 0 auto;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1f2937;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.sub { margin: 4px 0 0; color: #6b7280; font-size: 13px; }
.header-actions, .row-flex {
  display: flex;
  align-items: center;
  gap: 8px;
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
}
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 14px;
}
.alert-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.alert-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.tabs {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 16px;
}
.tab {
  padding: 8px 14px;
  border: 1px solid transparent;
  border-bottom: none;
  background: none;
  cursor: pointer;
  font-size: 14px;
  color: #6b7280;
  border-radius: 6px 6px 0 0;
}
.tab.active {
  color: #1d4ed8;
  font-weight: 600;
  background: #eff6ff;
  border-color: #dbeafe;
}
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.stat-card {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px 14px;
}
.stat-card span { display: block; font-size: 12px; color: #6b7280; }
.stat-card strong { display: block; font-size: 20px; margin-top: 4px; }
.stat-card strong.accent { color: #2563eb; }
.panel {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 14px 16px;
  margin-bottom: 14px;
  background: #fff;
}
.panel h3 { margin: 0 0 10px; font-size: 15px; }
.action-bar { background: #f9fafb; }
input, select {
  padding: 6px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
}
.w-64 { width: 256px; }
.grow { flex: 1; min-width: 180px; }
.table-wrap { overflow-x: auto; border: 1px solid #e5e7eb; border-radius: 8px; background: #fff; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { padding: 8px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap; }
th { background: #f9fafb; font-weight: 600; }
td.num { text-align: right; }
td.center { text-align: center; padding: 20px; }
.pill { padding: 2px 8px; border-radius: 999px; background: #e0e7ff; color: #1e40af; font-size: 12px; }
.pill-warn { background: #fef3c7; color: #92400e; }
.status-badge { padding: 2px 8px; border-radius: 6px; background: #f3f4f6; font-size: 12px; }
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
.btn-danger { background: #dc2626; color: #fff; }
.btn-ghost { background: #fff; color: #374151; border-color: #d1d5db; }
</style>