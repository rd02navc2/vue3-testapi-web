<template>
  <div class="scrapped-container">
    <div class="card">
      <h2>已報廢資產查詢</h2>

      <!-- 查詢條件列 -->
      <form class="filter-bar" @submit.prevent="fetchScrappedList">
        <div class="form-group">
          <label>報廢起始日期</label>
          <input v-model="query.sale_s_date" type="date" />
        </div>
        <div class="form-group">
          <label>報廢結束日期</label>
          <input v-model="query.sale_e_date" type="date" />
        </div>
        <div class="form-group">
          <label>財產編號</label>
          <input v-model.trim="query.self_no" type="text" placeholder="例如：AST-2026-001" />
        </div>
        <div class="form-group">
          <label>排序欄位</label>
          <select v-model="query.sidx">
            <option value="self_no">財產編號</option>
            <option value="dept_name">部門名稱</option>
            <option value="owner_name">原保管人</option>
            <option value="model_no">型號</option>
          </select>
        </div>
        <div class="form-group">
          <label>排序方式</label>
          <select v-model="query.sord">
            <option value="ASC">升冪 (ASC)</option>
            <option value="DESC">降冪 (DESC)</option>
          </select>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-search" :disabled="loading">查詢</button>
          <button type="button" class="btn-reset" @click="resetQuery">重置</button>
        </div>
      </form>

      <!-- 報廢清單表格 -->
      <div class="table-wrapper">
        <table class="scrapped-table">
          <thead>
            <tr>
              <th>財產編號</th>
              <th>資產類別</th>
              <th>型號</th>
              <th>品名規格</th>
              <th>原保管人 / 部門</th>
              <th>報廢執行人</th>
              <th>報廢時間</th>
              <th>歷史備註 / 維護紀錄</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="rows.length === 0">
              <td colspan="8" class="text-center">查無已報廢資產紀錄</td>
            </tr>
            <tr v-for="row in rows" :key="row.self_no + row.scrapped_date">
              <td><strong>{{ row.self_no }}</strong></td>
              <td>{{ row.type }}</td>
              <td>{{ row.model_no }}</td>
              <td>{{ row.prod_desc }}</td>
              <td>
                {{ row.owner_name || row.owner_id || '-' }}
                <span v-if="row.dept_name">({{ row.dept_name }})</span>
              </td>
              <td>{{ row.scrapped_id }}</td>
              <td>{{ row.scrapped_date }}</td>
              <td>{{ [row.memo_hist, row.maintain_hist].filter(Boolean).join(' / ') || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { assetApi } from '@/api/assetApi';

const loading = ref(false);
const rows = ref([]);

const currentYear = new Date().getFullYear();
const query = reactive({
  sale_s_date: `${currentYear}-01-01`,
  sale_e_date: `${currentYear}-12-31`,
  self_no: '',
  sidx: 'self_no',
  sord: 'ASC',
});

onMounted(() => {
  fetchScrappedList();
});

async function fetchScrappedList() {
  loading.value = true;
  try {
    const res = await assetApi.getAssetScrapped({ ...query });
    rows.value = res.rows || [];
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

function resetQuery() {
  query.sale_s_date = `${currentYear}-01-01`;
  query.sale_e_date = `${currentYear}-12-31`;
  query.self_no = '';
  query.sidx = 'self_no';
  query.sord = 'ASC';
  fetchScrappedList();
}
</script>

<style scoped>
.scrapped-container {
  padding: 24px;
  background: #f5f7fa;
  min-height: 100vh;
}
.card {
  max-width: 1200px;
  margin: 0 auto;
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.card h2 {
  margin: 0 0 16px 0;
  font-size: 20px;
}
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  align-items: flex-end;
  background: #f9fafb;
  padding: 16px;
  border-radius: 6px;
  margin-bottom: 18px;
}
.form-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.form-group label {
  font-size: 12px;
  font-weight: 600;
  color: #4b5563;
}
.form-group input,
.form-group select {
  padding: 6px 10px;
  border: 1px solid #d1d5db;
  border-radius: 5px;
  font-size: 13px;
}
.form-actions {
  display: flex;
  gap: 8px;
}
.btn-search {
  background: #2563eb;
  color: #fff;
  border: none;
  padding: 7px 18px;
  border-radius: 5px;
  cursor: pointer;
}
.btn-reset {
  background: #e5e7eb;
  color: #374151;
  border: none;
  padding: 7px 14px;
  border-radius: 5px;
  cursor: pointer;
}
.scrapped-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.scrapped-table th,
.scrapped-table td {
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}
.scrapped-table th {
  background: #f9fafb;
  font-weight: 600;
}
.text-center {
  text-align: center;
  padding: 24px;
  color: #9ca3af;
}
</style>