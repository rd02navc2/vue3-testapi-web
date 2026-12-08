<template>
  <div class="redeem-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>EC 點數折抵規則查詢 (RedeemController)</h2>
          <p class="sub">查詢目前生效之折抵規則主檔設定（GET /Surrounding/rest/ec/Redeem/getRule）</p>
        </div>
        <button type="button" class="btn btn-primary" :disabled="loading" @click="fetchRule">
          {{ loading ? '查詢中...' : '重新查詢規則' }}
        </button>
      </header>

      <div v-if="errorMsg" class="alert alert-err">
        {{ errorMsg }}
      </div>

      <section class="card">
        <div class="toolbar">
          <div class="field wide-field">
            <label>欄位名稱或內容篩選</label>
            <input
              v-model.trim="keyword"
              type="text"
              placeholder="輸入關鍵字篩選規則欄位或值"
            />
          </div>
          <span class="stat-pill">
            顯示 <strong>{{ filteredEntries.length }}</strong> / {{ allEntries.length }} 個欄位
          </span>
        </div>

        <div v-if="loading && allEntries.length === 0" class="empty-state mt-16">
          折抵規則資料載入中...
        </div>

        <div v-else-if="filteredEntries.length === 0" class="empty-state mt-16">
          查無折抵規則資料
        </div>

        <div v-else class="table-wrap mt-16">
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>規則欄位 (Key)</th>
                <th>設定值 (Value)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="([key, val], idx) in filteredEntries" :key="key">
                <td class="mono">{{ idx + 1 }}</td>
                <td class="mono key-col">{{ key }}</td>
                <td class="mono">{{ formatValue(val) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { redeemApi } from '@/api/redeemApi';

const loading = ref(false);
const errorMsg = ref('');
const ruleData = ref(null);
const keyword = ref('');

function formatValue(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

const allEntries = computed(() => {
  if (!ruleData.value || typeof ruleData.value !== 'object') return [];
  return Object.entries(ruleData.value).filter(
    ([, v]) => v !== null && v !== undefined && v !== ''
  );
});

const filteredEntries = computed(() => {
  const kw = keyword.value.toLowerCase();
  if (!kw) return allEntries.value;
  return allEntries.value.filter(
    ([k, v]) =>
      String(k).toLowerCase().includes(kw) ||
      formatValue(v).toLowerCase().includes(kw)
  );
});

async function fetchRule() {
  loading.value = true;
  errorMsg.value = '';
  try {
    ruleData.value = await redeemApi.getRule();
  } catch (err) {
    ruleData.value = null;
    errorMsg.value = `查詢折抵規則失敗：${err?.message || err}`;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  fetchRule();
});
</script>

<style scoped>
.redeem-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1120px;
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
}
.wide-field {
  flex: 1;
  min-width: 260px;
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
.stat-pill {
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 5px 13px;
  font-size: 12px;
  color: #374151;
}
.mt-16 {
  margin-top: 16px;
}
.empty-state {
  text-align: center;
  padding: 28px;
  color: #9ca3af;
  font-size: 13px;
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
  padding: 9px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.key-col {
  font-weight: 600;
  color: #1d4ed8;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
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
</style>