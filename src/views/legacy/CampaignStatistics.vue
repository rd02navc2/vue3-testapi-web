<template>
  <div class="stats-page">
    <div class="card">
      <h2>活動兌換統計報表</h2>

      <form class="filter-bar" @submit.prevent="fetchStats">
        <div class="f-item">
          <label>起始日期 *</label>
          <input v-model="query.sale_s_date" type="date" required />
        </div>
        <div class="f-item">
          <label>結束日期 *</label>
          <input v-model="query.sale_e_date" type="date" required />
        </div>
        <div class="f-item">
          <label>活動篩選 (選填)</label>
          <select v-model="query.sno">
            <option value="">全部活動</option>
            <option v-for="c in campaignList" :key="c.sno" :value="c.sno">
              {{ c.sno }} - {{ c.campaign_name }}
            </option>
          </select>
        </div>
        <button type="submit" class="btn-query" :disabled="loading">
          {{ loading ? '統計中...' : '查詢統計' }}
        </button>
      </form>

      <!-- 總計 KPI -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">統計活動數</span>
          <strong class="kpi-val">{{ rows.length }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">總兌換筆數 (redeem_count)</span>
          <strong class="kpi-val">{{ totalCount.toLocaleString() }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">總兌換份數 (redeem_sum)</span>
          <strong class="kpi-val">{{ totalSum.toLocaleString() }}</strong>
        </div>
      </div>

      <!-- 長條圖比較區 (對齊後端 list0 / list1 / list2) -->
      <div v-if="rows.length > 0" class="chart-panel">
        <h4>各活動兌換份數比較</h4>
        <div v-for="item in rows" :key="item.sno" class="bar-row">
          <div class="bar-label" :title="item.campaign_name">
            {{ item.campaign_name }} ({{ item.sno }})
          </div>
          <div class="bar-track">
            <div
              class="bar-fill"
              :style="{ width: `${maxSum > 0 ? (item.redeem_sum / maxSum) * 100 : 0}%` }"
            />
          </div>
          <div class="bar-num">{{ item.redeem_sum }} 份 / {{ item.redeem_count }} 筆</div>
        </div>
      </div>

      <!-- 統計數據明細表 -->
      <table class="data-table">
        <thead>
          <tr>
            <th>活動序號 (sno)</th>
            <th>活動名稱 (campaign_name)</th>
            <th>兌換次數 (redeem_count)</th>
            <th>兌換總份數 (redeem_sum)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="rows.length === 0">
            <td colspan="4" class="empty-td">查無統計資料</td>
          </tr>
          <tr v-for="row in rows" :key="row.sno">
            <td><strong>{{ row.sno }}</strong></td>
            <td>{{ row.campaign_name }}</td>
            <td>{{ row.redeem_count.toLocaleString() }}</td>
            <td><strong>{{ row.redeem_sum.toLocaleString() }}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { campaignApi } from '@/api/campaignApi';

const loading = ref(false);
const campaignList = ref([]);
const rows = ref([]);

const now = new Date();
const yyyy = now.getFullYear();
const mm = String(now.getMonth() + 1).padStart(2, '0');
const lastDay = new Date(yyyy, now.getMonth() + 1, 0).getDate();

const query = reactive({
  sale_s_date: `${yyyy}-${mm}-01`,
  sale_e_date: `${yyyy}-${mm}-${String(lastDay).padStart(2, '0')}`,
  sno: '',
});

const totalCount = computed(() =>
  rows.value.reduce((acc, r) => acc + Number(r.redeem_count || 0), 0)
);
const totalSum = computed(() =>
  rows.value.reduce((acc, r) => acc + Number(r.redeem_sum || 0), 0)
);
const maxSum = computed(() =>
  rows.value.reduce((max, r) => Math.max(max, Number(r.redeem_sum || 0)), 0)
);

onMounted(async () => {
  try {
    const res = await campaignApi.getCampaignSet({ page: 1, rows: 100 });
    campaignList.value = res.rows || [];
  } catch (err) {
    console.error(err);
  }
  await fetchStats();
});

async function fetchStats() {
  loading.value = true;
  try {
    const res = await campaignApi.getStatistics({ ...query });
    rows.value = res.rows || [];
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.stats-page {
  padding: 24px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
}
.card {
  max-width: 1100px;
  margin: 0 auto;
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.card h2 {
  margin: 0 0 16px;
}
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
  background: #f9fafb;
  padding: 14px;
  border-radius: 6px;
  margin-bottom: 18px;
}
.f-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.f-item label {
  font-size: 12px;
  font-weight: 600;
  color: #4b5563;
}
.f-item input,
.f-item select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 6px 10px;
  font-size: 13px;
}
.btn-query {
  background: #2563eb;
  color: #fff;
  border: none;
  border-radius: 5px;
  padding: 7px 18px;
  cursor: pointer;
}
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin-bottom: 18px;
}
.kpi-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.kpi-label {
  font-size: 12px;
  color: #64748b;
}
.kpi-val {
  font-size: 22px;
  color: #0f172a;
}
.chart-panel {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 18px;
}
.chart-panel h4 {
  margin: 0 0 12px;
  font-size: 14px;
}
.bar-row {
  display: grid;
  grid-template-columns: 220px 1fr 130px;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  font-size: 13px;
}
.bar-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bar-track {
  background: #e5e7eb;
  height: 12px;
  border-radius: 6px;
  overflow: hidden;
}
.bar-fill {
  background: #2563eb;
  height: 100%;
  border-radius: 6px;
  transition: width 0.25s ease;
}
.bar-num {
  text-align: right;
  font-size: 12px;
  color: #374151;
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
  text-align: left;
}
.data-table th {
  background: #f9fafb;
}
.empty-td {
  text-align: center;
  padding: 24px;
  color: #9ca3af;
}
</style>