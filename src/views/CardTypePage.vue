<template>
  <div class="card-type-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>會員卡別設定查詢 (LPH_FILE)</h2>
          <p class="sub">查詢可用卡別清單（GET /Surrounding/rest/app/Card/getCardType）</p>
        </div>
        <div class="header-actions">
          <button type="button" class="btn btn-outline" @click="showRawJson = !showRawJson">
            {{ showRawJson ? '隱藏原始 JSON' : '檢視原始 JSON' }}
          </button>
          <button type="button" class="btn btn-primary" :disabled="loading" @click="fetchCardTypes">
            {{ loading ? '查詢中...' : '重新查詢' }}
          </button>
        </div>
      </header>

      <div v-if="errorMsg" class="alert alert-err">
        {{ errorMsg }}
      </div>

      <section class="card">
        <div class="toolbar">
          <div class="field">
            <label>關鍵字篩選</label>
            <input
              v-model.trim="keyword"
              type="text"
              placeholder="輸入卡別代碼或名稱關鍵字"
            />
          </div>
          <div class="stat-pill">
            共 <strong>{{ filteredCards.length }}</strong> / {{ cardList.length }} 筆卡別資料
          </div>
        </div>

        <div class="table-wrap mt-16">
          <table class="data-table">
            <thead>
              <tr v-if="columns.length > 0">
                <th>#</th>
                <th v-for="col in columns" :key="col">{{ col }}</th>
              </tr>
              <tr v-else>
                <th>卡別資料</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredCards.length === 0">
                <td :colspan="columns.length + 1" class="empty-td">
                  {{ loading ? '資料載入中...' : '查無符合的會員卡別資料' }}
                </td>
              </tr>
              <tr v-for="(row, idx) in filteredCards" :key="idx">
                <td class="mono">{{ idx + 1 }}</td>
                <td v-for="col in columns" :key="col">
                  {{ formatCell(row[col]) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="showRawJson" class="json-box mt-16">
          <div class="json-title">原始回應資料 (JSON)</div>
          <pre class="mono">{{ JSON.stringify(filteredCards, null, 2) }}</pre>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { cardApi } from '@/api/cardApi';

const loading = ref(false);
const errorMsg = ref('');
const keyword = ref('');
const showRawJson = ref(false);
const cardList = ref([]);

const columns = computed(() => {
  const keySet = new Set();
  for (const item of cardList.value) {
    if (item && typeof item === 'object') {
      Object.keys(item).forEach((k) => keySet.add(k));
    }
  }
  return Array.from(keySet);
});

const filteredCards = computed(() => {
  const kw = keyword.value.toLowerCase();
  if (!kw) return cardList.value;
  return cardList.value.filter((item) =>
    Object.values(item || {}).some((val) =>
      String(val ?? '').toLowerCase().includes(kw)
    )
  );
});

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

async function fetchCardTypes() {
  loading.value = true;
  errorMsg.value = '';
  try {
    cardList.value = await cardApi.getCardType();
  } catch (err) {
    cardList.value = [];
    errorMsg.value = `查詢會員卡別失敗：${err?.message || err}`;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  fetchCardTypes();
});
</script>

<style scoped>
.card-type-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1200px;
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
.header-actions {
  display: flex;
  gap: 10px;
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
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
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
  padding: 6px 14px;
  font-size: 12px;
  color: #374151;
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
.json-box {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 12px 14px;
}
.json-title {
  font-size: 12px;
  font-weight: 600;
  color: #4b5563;
  margin-bottom: 6px;
}
.json-box pre {
  margin: 0;
  font-size: 12px;
  overflow-x: auto;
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