<!-- src/views/CardTypeDashboard.vue -->
<template>
  <div class="card-dashboard">
    <header class="topbar">
      <div>
        <h1>Card 卡別查詢 Dashboard</h1>
        <p class="subtitle">對應 /Surrounding/rest/app/Card/getCardType</p>
      </div>
      <div class="topbar-actions">
        <button type="button" class="btn btn--primary" :disabled="loading" @click="fetchCardTypes">
          {{ loading ? '查詢中...' : '重新查詢 (getCardType)' }}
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

    <section class="panel">
      <div class="panel-header">
        <h2>有效卡別清單</h2>
        <div class="filter-group">
          <input
            v-model.trim="keyword"
            type="text"
            placeholder="搜尋卡別代碼 (lph01) 或名稱 (lph02)"
          />
          <span class="count">共 {{ filteredRows.length }} / {{ rows.length }} 筆</span>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>卡別代碼 (lph01)</th>
              <th>卡別名稱 (lph02)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="2" class="empty">載入中...</td>
            </tr>
            <tr v-else-if="filteredRows.length === 0">
              <td colspan="2" class="empty">查無卡別資料</td>
            </tr>
            <tr v-for="(item, idx) in filteredRows" :key="`${item.lph01}-${idx}`">
              <td>{{ item.lph01 }}</td>
              <td>{{ item.lph02 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { getCardType, getUseMock, setUseMock } from '../api/cardApiSurrounding.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const keyword = ref('');
const rows = ref([]);

const banner = reactive({
  type: 'info',
  message: ''
});

const filteredRows = computed(() => {
  const kw = keyword.value.toLowerCase();
  if (!kw) return rows.value;
  return rows.value.filter(
    (r) =>
      String(r.lph01 || '').toLowerCase().includes(kw) ||
      String(r.lph02 || '').toLowerCase().includes(kw)
  );
});

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  fetchCardTypes();
}

async function fetchCardTypes() {
  loading.value = true;
  try {
    const res = await getCardType();
    if (res.ok) {
      rows.value = Array.isArray(res.data) ? res.data : [];
      showBanner('info', `已載入 ${rows.value.length} 筆卡別資料`);
    } else {
      rows.value = [];
      showBanner('error', res.message || '查詢卡別失敗');
    }
  } catch (err) {
    rows.value = [];
    showBanner('error', err.message || '查詢卡別發生例外');
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  fetchCardTypes();
});
</script>

<style scoped>
.card-dashboard {
  max-width: 960px;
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
  gap: 16px;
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
  gap: 10px;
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

.banner--error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 18px;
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
  font-size: 16px;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.filter-group input {
  width: 260px;
  max-width: 100%;
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
}

.count {
  font-size: 13px;
  color: #4b5563;
}

.btn {
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
  background: #ffffff;
  cursor: pointer;
}

.btn--primary {
  background: #2563eb;
  border-color: #2563eb;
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
  padding: 24px;
}
</style>