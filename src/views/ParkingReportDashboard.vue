<template>
  <div class="parking-dashboard">
    <header class="header">
      <div>
        <h2>停車折抵報表 Dashboard</h2>
        <p class="subtitle">對應 ParkingReportController (`/Report/rest/ParkingReport`) 全 2 支 API</p>
      </div>
      <label class="mock-toggle">
        <input type="checkbox" :checked="useMock" @change="handleToggleMock" />
        <span>{{ useMock ? 'Mock 模式：開啟' : 'Mock 模式：關閉 (真實 API)' }}</span>
      </label>
    </header>

    <div v-if="notice.message" :class="['notice', `notice-${notice.type}`]">
      <span>{{ notice.message }}</span>
      <button type="button" @click="notice.message = ''">×</button>
    </div>

    <!-- 共用查詢條件列 -->
    <section class="filter-panel">
      <div class="filter-grid">
        <label>
          起始日期 (fromDate)
          <input v-model="filters.fromDate" type="date" />
        </label>
        <label>
          結束日期 (endDate)
          <input v-model="filters.endDate" type="date" />
        </label>
        <label>
          櫃位編號 (counterId)
          <input v-model="filters.counterId" type="text" placeholder="選填" />
        </label>
        <label>
          會員卡號 (card_id)
          <input v-model="filters.card_id" type="text" placeholder="例如: M20260001" />
        </label>
        <label>
          車號 (car_no)
          <input v-model="filters.car_no" type="text" placeholder="例如: ABC-1234" />
        </label>
        <label class="checkbox-field">
          <input v-model="filters.onlyKLM" type="checkbox" />
          <span>僅顯示 KLM (onlyKLM)</span>
        </label>
      </div>

      <div class="filter-actions">
        <button class="btn btn-primary" :disabled="loadingSummary" @click="fetchSummary">
          {{ loadingSummary ? '查詢中...' : '查詢折抵彙總 (getParkingDiscount)' }}
        </button>
        <button class="btn btn-secondary" :disabled="loadingDetail" @click="fetchDetails(1)">
          {{ loadingDetail ? '查詢中...' : '查詢折抵明細 (getParkingDiscountQry)' }}
        </button>
        <button class="btn" @click="fetchAll">全部重新查詢</button>
      </div>
    </section>

    <!-- 1. 停車折抵彙總報表 -->
    <section class="card">
      <div class="card-header">
        <h3>停車折抵統計報表 (getParkingDiscount)</h3>
        <div class="sort-controls">
          <select v-model="summarySort.sidx" @change="fetchSummary">
            <option value="access_date">日期 (access_date)</option>
            <option value="car_cnt">車輛數 (car_cnt)</option>
            <option value="sale_hour">消費時數 (sale_hour)</option>
            <option value="member_card">會員卡 (member_card)</option>
          </select>
          <select v-model="summarySort.sord" @change="fetchSummary">
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>日期</th>
              <th class="num">消費時數</th>
              <th class="num">直接折抵</th>
              <th class="num">生日禮券</th>
              <th class="num">國泰卡</th>
              <th class="num">世紀亞洲</th>
              <th class="num">會員卡</th>
              <th class="num">台新平日</th>
              <th class="num">台新假日</th>
              <th class="num">VIP</th>
              <th class="num">VIP平日</th>
              <th class="num">VIP假日</th>
              <th class="num">黑卡</th>
              <th class="num">車輛數</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="summaryRows.length === 0">
              <td colspan="14" class="empty">查無彙總資料</td>
            </tr>
            <tr v-for="row in summaryRows" :key="row.access_date">
              <td>{{ row.access_date }}</td>
              <td class="num">{{ row.sale_hour }}</td>
              <td class="num">{{ row.hour_direct }}</td>
              <td class="num">{{ row.birthday_coupon }}</td>
              <td class="num">{{ row.cathay_card }}</td>
              <td class="num">{{ row.centuryasia }}</td>
              <td class="num">{{ row.member_card }}</td>
              <td class="num">{{ row.ts_common }}</td>
              <td class="num">{{ row.ts_holiday }}</td>
              <td class="num">{{ row.vip }}</td>
              <td class="num">{{ row.vip_common }}</td>
              <td class="num">{{ row.vip_holiday }}</td>
              <td class="num">{{ row.black_card }}</td>
              <td class="num strong">{{ row.car_cnt }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 2. 停車折抵明細報表 -->
    <section class="card">
      <div class="card-header">
        <h3>停車折抵明細紀錄 (getParkingDiscountQry)</h3>
        <div class="sort-controls">
          <select v-model="detailPagination.sidx" @change="fetchDetails(1)">
            <option value="car_no">車號 (car_no)</option>
            <option value="enter_date">入場時間 (enter_date)</option>
            <option value="exit_date">出場時間 (exit_date)</option>
            <option value="access_date">異動時間 (access_date)</option>
          </select>
          <select v-model="detailPagination.sord" @change="fetchDetails(1)">
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>車號</th>
              <th>入場時間</th>
              <th>出場時間</th>
              <th>會員卡號</th>
              <th>折抵代碼</th>
              <th>折抵名稱</th>
              <th class="num">折抵時數</th>
              <th>已使用</th>
              <th>預約時間</th>
              <th>預約單號</th>
              <th>異動時間</th>
              <th>異動人員</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="detailRows.length === 0">
              <td colspan="12" class="empty">查無明細資料</td>
            </tr>
            <tr
              v-for="(row, idx) in detailRows"
              :key="`${row.car_no}-${row.enter_date}-${idx}`"
            >
              <td class="strong">{{ row.car_no }}</td>
              <td>{{ row.enter_date || '-' }}</td>
              <td>{{ row.exit_date || '-' }}</td>
              <td>{{ row.card_id || '-' }}</td>
              <td>{{ row.disc_id || '-' }}</td>
              <td>{{ row.disc_name || '-' }}</td>
              <td class="num">{{ row.disc_hour }}</td>
              <td>{{ row.is_used || '-' }}</td>
              <td>{{ row.booking_date || '-' }}</td>
              <td>{{ row.booking_id || '-' }}</td>
              <td>{{ row.access_date || '-' }}</td>
              <td>{{ row.access_id || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pagination">
        <span>
          共 {{ detailPagination.records }} 筆，第 {{ detailPagination.page }} /
          {{ Math.max(1, detailPagination.total) }} 頁
        </span>
        <div class="pager-buttons">
          <button
            class="btn btn-sm"
            :disabled="detailPagination.page <= 1 || loadingDetail"
            @click="fetchDetails(detailPagination.page - 1)"
          >
            上一頁
          </button>
          <button
            class="btn btn-sm"
            :disabled="detailPagination.page >= detailPagination.total || loadingDetail"
            @click="fetchDetails(detailPagination.page + 1)"
          >
            下一頁
          </button>
          <select v-model.number="detailPagination.rows" @change="fetchDetails(1)">
            <option :value="5">5 筆/頁</option>
            <option :value="10">10 筆/頁</option>
            <option :value="20">20 筆/頁</option>
          </select>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getParkingDiscount,
  getParkingDiscountQry
} from '../api/parkingReportApi.js';

const useMock = ref(getUseMock());
const loadingSummary = ref(false);
const loadingDetail = ref(false);
const summaryRows = ref([]);
const detailRows = ref([]);

const notice = reactive({
  type: 'info',
  message: ''
});

const filters = reactive({
  fromDate: '2026-12-20',
  endDate: '2026-12-22',
  counterId: '',
  card_id: '',
  car_no: '',
  onlyKLM: false
});

const summarySort = reactive({
  sidx: 'access_date',
  sord: 'ASC'
});

const detailPagination = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
  sidx: 'car_no',
  sord: 'ASC'
});

function showNotice(message, type = 'info') {
  notice.message = message;
  notice.type = type;
}

function handleToggleMock(e) {
  useMock.value = e.target.checked;
  setUseMock(useMock.value);
  showNotice(
    useMock.value ? '已切換為 Mock 資料模式' : '已切換為真實後端 API 模式',
    'info'
  );
  fetchAll();
}

// 對應 API 1: POST /Report/rest/ParkingReport/getParkingDiscount
async function fetchSummary() {
  loadingSummary.value = true;
  try {
    const res = await getParkingDiscount(
      {
        fromDate: filters.fromDate,
        endDate: filters.endDate,
        counterId: filters.counterId
      },
      {
        sidx: summarySort.sidx,
        sord: summarySort.sord
      }
    );
    if (res.Success === 'Y') {
      summaryRows.value = res.rows || [];
    } else {
      showNotice(res.ErrorMessage || '查詢停車折抵彙總失敗', 'error');
    }
  } catch (err) {
    showNotice(`彙總查詢錯誤: ${err.message}`, 'error');
  } finally {
    loadingSummary.value = false;
  }
}

// 對應 API 2: POST /Report/rest/ParkingReport/getParkingDiscountQry
async function fetchDetails(page = detailPagination.page) {
  loadingDetail.value = true;
  detailPagination.page = page;
  try {
    const res = await getParkingDiscountQry(
      {
        fromDate: filters.fromDate,
        endDate: filters.endDate,
        card_id: filters.card_id,
        car_no: filters.car_no,
        onlyKLM: filters.onlyKLM ? 'true' : 'false'
      },
      {
        page: detailPagination.page,
        rows: detailPagination.rows,
        sidx: detailPagination.sidx,
        sord: detailPagination.sord
      }
    );
    if (res.Success === 'Y') {
      detailRows.value = res.rows || [];
      detailPagination.total = res.total || 0;
      detailPagination.records = res.records || 0;
    } else {
      detailRows.value = [];
      detailPagination.records = 0;
      detailPagination.total = 0;
      showNotice(res.ErrorMessage || '查詢停車折抵明細失敗', 'error');
    }
  } catch (err) {
    showNotice(`明細查詢錯誤: ${err.message}`, 'error');
  } finally {
    loadingDetail.value = false;
  }
}

async function fetchAll() {
  await Promise.all([fetchSummary(), fetchDetails(1)]);
}

onMounted(() => {
  fetchAll();
});
</script>

<style scoped>
.parking-dashboard {
  padding: 20px;
  background: #f8fafc;
  color: #1f2937;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.header h2 {
  margin: 0;
  font-size: 22px;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  border: 1px solid #cbd5e1;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}

.notice {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 14px;
}

.notice-info { background: #e0f2fe; color: #075985; }
.notice-error { background: #fee2e2; color: #991b1b; }
.notice button {
  border: none;
  background: transparent;
  font-size: 18px;
  cursor: pointer;
}

.filter-panel,
.card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}

.filter-grid label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
}

.filter-grid input[type="date"],
.filter-grid input[type="text"] {
  padding: 6px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  font-size: 13px;
}

.checkbox-field {
  justify-content: flex-end;
  flex-direction: row !important;
  align-items: center;
  gap: 6px !important;
  padding-bottom: 6px;
}

.filter-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.card-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.card-header h3 {
  margin: 0;
  font-size: 16px;
}

.sort-controls,
.pager-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.table-wrap {
  overflow-x: auto;
}

.report-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.report-table th,
.report-table td {
  padding: 9px 10px;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  text-align: left;
}

.report-table th {
  background: #f1f5f9;
  font-weight: 600;
}

.report-table .num {
  text-align: right;
}

.strong {
  font-weight: 600;
}

.empty {
  text-align: center !important;
  color: #6b7280;
  padding: 20px !important;
}

.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
  font-size: 13px;
}

.btn {
  padding: 6px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
  font-size: 13px;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-sm {
  padding: 4px 8px;
  font-size: 12px;
}

.btn-primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
}

.btn-secondary {
  background: #0f766e;
  border-color: #0f766e;
  color: #fff;
}
</style>