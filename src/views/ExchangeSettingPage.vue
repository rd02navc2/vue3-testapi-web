<template>
  <div class="exchange-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>點數與排除專櫃兌換設定查詢</h2>
          <p class="sub">查詢生效中兌換主檔 (LPQ_FILE) 與明細子檔 (lprFile)（GET /Surrounding/rest/app/Exchange/getExchangeSetting/{cardType}）</p>
        </div>
        <button type="button" class="btn btn-outline" @click="clearAll">
          清除查詢結果
        </button>
      </header>

      <div v-if="errorMsg" class="alert alert-err">
        {{ errorMsg }}
      </div>

      <section class="card">
        <form class="toolbar" @submit.prevent="handleQuery">
          <div class="field">
            <label>卡別代碼 (cardType / LPQ03) *</label>
            <input
              v-model.trim="form.cardType"
              type="text"
              required
              placeholder="例如：EC 或會員卡別"
            />
          </div>

          <div class="field">
            <label>廠區／據點 (plant / LPQPLANT) *</label>
            <input
              v-model.trim="form.plant"
              type="text"
              required
              placeholder="例如：BY001"
            />
          </div>

          <div class="actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '查詢中...' : '查詢兌換設定' }}
            </button>
          </div>
        </form>

        <div class="mt-16">
          <div class="section-header mb-8">
            <h3 class="section-title">兌換主檔設定 (LPQ_FILE)</h3>
            <span class="stat-pill">{{ masterEntries.length }} 個欄位</span>
          </div>

          <div v-if="masterEntries.length === 0" class="empty-box">
            {{ loading ? '查詢中...' : '尚無兌換主檔資料，請輸入卡別與廠區查詢' }}
          </div>
          <dl v-else class="kv-grid sub-card">
            <div v-for="[k, v] in masterEntries" :key="k">
              <dt>{{ k }}</dt>
              <dd class="mono">{{ formatCell(v) }}</dd>
            </div>
          </dl>
        </div>

        <div class="table-wrap mt-16">
          <div class="section-header mb-8">
            <h3 class="section-title">兌換明細子檔 (lprFile / LPR_FILE)</h3>
            <span class="stat-pill">共 <strong>{{ detailRows.length }}</strong> 筆明細</span>
          </div>

          <table class="data-table">
            <thead>
              <tr v-if="detailColumns.length > 0">
                <th>#</th>
                <th v-for="col in detailColumns" :key="col">{{ col }}</th>
              </tr>
              <tr v-else>
                <th>兌換明細資料</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="detailRows.length === 0">
                <td :colspan="detailColumns.length + 1" class="empty-td">
                  {{ loading ? '查詢中...' : '尚無兌換明細資料' }}
                </td>
              </tr>
              <tr v-for="(row, idx) in detailRows" :key="idx">
                <td class="mono">{{ idx + 1 }}</td>
                <td v-for="col in detailColumns" :key="col">{{ formatCell(row[col]) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { exchangeApi } from '@/api/exchangeApi';

const form = reactive({
  cardType: '',
  plant: 'BY001',
});

const loading = ref(false);
const errorMsg = ref('');
const settingData = ref(null);

function clearAll() {
  errorMsg.value = '';
  settingData.value = null;
}

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

const masterEntries = computed(() => {
  const data = settingData.value;
  if (!data || typeof data !== 'object') return [];
  return Object.entries(data).filter(
    ([k, v]) => k !== 'lprFile' && v !== null && v !== undefined && v !== ''
  );
});

const detailRows = computed(() => {
  const list = settingData.value?.lprFile;
  return Array.isArray(list) ? list : [];
});

const detailColumns = computed(() => {
  const rows = detailRows.value;
  const set = new Set();
  for (const r of rows) {
    if (r && typeof r === 'object') {
      Object.keys(r).forEach((k) => {
        if (r[k] !== null && r[k] !== undefined) set.add(k);
      });
    }
  }
  if (set.size === 0 && rows.length > 0) {
    Object.keys(rows[0]).forEach((k) => set.add(k));
  }
  return Array.from(set);
});

async function handleQuery() {
  if (!form.cardType || !form.plant) return;
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await exchangeApi.getExchangeSetting(form.cardType, form.plant);
    if (!res) {
      settingData.value = null;
      errorMsg.value = '查無相關點數兌換設定資料';
      return;
    }
    settingData.value = res;
  } catch (err) {
    settingData.value = null;
    errorMsg.value = `查詢點數兌換設定失敗：${err?.message || err}`;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.exchange-page {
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
  align-items: flex-end;
  gap: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 210px;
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
  gap: 10px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.stat-pill {
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 12px;
  color: #374151;
}
.sub-card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  background: #fcfcfd;
}
.kv-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 12px;
}
.kv-grid dt {
  font-size: 11px;
  color: #6b7280;
  margin-bottom: 2px;
}
.kv-grid dd {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  word-break: break-all;
}
.empty-box {
  font-size: 13px;
  color: #9ca3af;
  padding: 12px 0;
}
.mb-8 {
  margin-bottom: 8px;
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