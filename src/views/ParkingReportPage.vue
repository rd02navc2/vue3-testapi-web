<template>
  <div class="park-report-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>停車折抵統計報表與明細查詢 (ParkingReport)</h2>
          <p class="sub">查詢各卡別與優惠方案停車折抵彙總報表，以及依條件分頁檢視折抵明細</p>
        </div>
      </header>

      <nav class="tabs">
        <button :class="['tab-btn', { active: activeTab === 'summary' }]" @click="switchTab('summary')">
          停車折抵統計報表
        </button>
        <button :class="['tab-btn', { active: activeTab === 'detail' }]" @click="switchTab('detail')">
          停車折抵明細查詢
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 1. 停車折抵統計報表 -->
      <section v-if="activeTab === 'summary'" class="card">
        <h3>停車折抵彙總統計 (getParkingDiscount)</h3>
        <form class="filter-bar" @submit.prevent="fetchSummary">
          <div class="field">
            <label>起始日期 (fromDate)</label>
            <input v-model="summaryFilter.fromDate" type="date" />
          </div>
          <div class="field">
            <label>結束日期 (endDate)</label>
            <input v-model="summaryFilter.endDate" type="date" />
          </div>
          <div class="field">
            <label>櫃號 (counterId)</label>
            <input v-model.trim="summaryFilter.counterId" type="text" placeholder="選填，輸入櫃號" />
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢報表' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>資料日期</th>
                <th class="num">消費時數</th>
                <th class="num">直接折抵</th>
                <th class="num">壽星券</th>
                <th class="num">國泰卡</th>
                <th class="num">世紀亞洲</th>
                <th class="num">會員卡</th>
                <th class="num">特約平日</th>
                <th class="num">特約假日</th>
                <th class="num">VIP</th>
                <th class="num">VIP平日</th>
                <th class="num">VIP假日</th>
                <th class="num">黑卡</th>
                <th class="num">車輛數</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="summaryRows.length === 0">
                <td colspan="14" class="empty-td">查無停車折抵統計資料</td>
              </tr>
              <tr v-for="(row, idx) in summaryRows" :key="`${row.access_date}-${idx}`">
                <td><strong>{{ formatDateLabel(row.access_date) }}</strong></td>
                <td class="num">{{ formatNum(row.sale_hour) }}</td>
                <td class="num">{{ formatNum(row.hour_direct) }}</td>
                <td class="num">{{ formatNum(row.birthday_coupon) }}</td>
                <td class="num">{{ formatNum(row.cathay_card) }}</td>
                <td class="num">{{ formatNum(row.centuryasia) }}</td>
                <td class="num">{{ formatNum(row.member_card) }}</td>
                <td class="num">{{ formatNum(row.ts_common) }}</td>
                <td class="num">{{ formatNum(row.ts_holiday) }}</td>
                <td class="num">{{ formatNum(row.vip) }}</td>
                <td class="num">{{ formatNum(row.vip_common) }}</td>
                <td class="num">{{ formatNum(row.vip_holiday) }}</td>
                <td class="num">{{ formatNum(row.black_card) }}</td>
                <td class="num highlight">{{ formatNum(row.car_cnt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 2. 停車折抵明細查詢 -->
      <section v-else class="card">
        <h3>停車折抵明細查詢 (getParkingDiscountQry)</h3>
        <form class="filter-bar" @submit.prevent="fetchDetail(1)">
          <div class="field">
            <label>車牌號碼 (car_no)</label>
            <input v-model.trim="detailFilter.car_no" type="text" placeholder="例如 ABC-1234" />
          </div>
          <div class="field">
            <label>會員卡號 (card_id)</label>
            <input v-model.trim="detailFilter.card_id" type="text" placeholder="選填，輸入卡號" />
          </div>
          <div class="field">
            <label>起始日期 (fromDate)</label>
            <input v-model="detailFilter.fromDate" type="date" />
          </div>
          <div class="field">
            <label>結束日期 (endDate)</label>
            <input v-model="detailFilter.endDate" type="date" />
          </div>
          <div class="field">
            <label>排序欄位 (sidx)</label>
            <select v-model="detailFilter.sidx">
              <option value="car_no">車牌號碼 (car_no)</option>
              <option value="enter_date">進場時間 (enter_date)</option>
              <option value="exit_date">出場時間 (exit_date)</option>
              <option value="card_id">卡號 (card_id)</option>
              <option value="disc_id">折抵代號 (disc_id)</option>
              <option value="access_date">異動時間 (access_date)</option>
            </select>
          </div>
          <div class="field">
            <label>排序方向 (sord)</label>
            <select v-model="detailFilter.sord">
              <option value="asc">升冪 (ASC)</option>
              <option value="desc">降冪 (DESC)</option>
            </select>
          </div>
          <div class="field">
            <label>每頁筆數 (rows)</label>
            <select v-model.number="detailFilter.rows">
              <option :value="10">10 筆</option>
              <option :value="20">20 筆</option>
              <option :value="50">50 筆</option>
            </select>
          </div>
          <div class="field check-field">
            <label class="inline-check">
              <input v-model="detailFilter.onlyKLM" type="checkbox" true-value="true" false-value="false" />
              <span>僅限 KLM (onlyKLM)</span>
            </label>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢明細' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>車牌號碼</th>
                <th>進場時間</th>
                <th>出場時間</th>
                <th>卡號</th>
                <th>折抵代號</th>
                <th>折抵名稱</th>
                <th class="num">折抵時數</th>
                <th>已使用</th>
                <th>預約/折抵日期</th>
                <th>預約人員</th>
                <th>異動時間</th>
                <th>異動人員</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="detailRows.length === 0">
                <td colspan="12" class="empty-td">查無停車折抵明細資料</td>
              </tr>
              <tr v-for="(item, idx) in detailRows" :key="`${item.car_no}-${item.access_date}-${idx}`">
                <td><strong>{{ item.car_no || '-' }}</strong></td>
                <td>{{ item.enter_date || '-' }}</td>
                <td>{{ item.exit_date || '-' }}</td>
                <td>{{ item.card_id || '-' }}</td>
                <td>{{ item.disc_id || '-' }}</td>
                <td>{{ item.disc_name || '-' }}</td>
                <td class="num">{{ formatNum(item.disc_hour) }}</td>
                <td>{{ item.is_used || 'N' }}</td>
                <td>{{ item.booking_date || '-' }}</td>
                <td>{{ item.booking_id || '-' }}</td>
                <td>{{ item.access_date || '-' }}</td>
                <td>{{ item.access_id || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pager">
          <span>
            第 <strong>{{ detailFilter.page }}</strong> / <strong>{{ Math.max(detailPaging.total, 1) }}</strong> 頁，共 <strong>{{ detailPaging.records }}</strong> 筆
          </span>
          <div class="pager-btns">
            <button class="btn btn-ghost btn-sm" :disabled="loading || detailFilter.page <= 1" @click="fetchDetail(detailFilter.page - 1)">
              上一頁
            </button>
            <button class="btn btn-ghost btn-sm" :disabled="loading || detailFilter.page >= detailPaging.total" @click="fetchDetail(detailFilter.page + 1)">
              下一頁
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { parkingReportApi } from '@/api/parkingReportApi';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('summary');
const loading = ref(false);
const feedback = reactive({ ok: true, msg: '' });

// 1. 統計報表
const summaryFilter = reactive({
  fromDate: todayStr,
  endDate: todayStr,
  counterId: '',
});
const summaryRows = ref([]);

// 2. 明細查詢
const detailFilter = reactive({
  car_no: '',
  card_id: '',
  fromDate: todayStr,
  endDate: todayStr,
  onlyKLM: 'false',
  sidx: 'car_no',
  sord: 'asc',
  page: 1,
  rows: 10,
});
const detailPaging = reactive({ total: 1, records: 0 });
const detailRows = ref([]);

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
}

function formatDateLabel(val) {
  if (!val) return '-';
  return String(val).slice(0, 10);
}

function formatNum(val) {
  if (val === undefined || val === null || val === '') return '-';
  const num = Number(val);
  return Number.isNaN(num) ? String(val) : num.toLocaleString();
}

async function fetchSummary() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const res = await parkingReportApi.getParkingDiscount({
      fromDate: summaryFilter.fromDate,
      endDate: summaryFilter.endDate,
      counterId: summaryFilter.counterId,
    });
    summaryRows.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function fetchDetail(targetPage = 1) {
  detailFilter.page = targetPage;
  loading.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      car_no: detailFilter.car_no.toUpperCase(),
      card_id: detailFilter.card_id,
      fromDate: detailFilter.fromDate,
      endDate: detailFilter.endDate,
      onlyKLM: detailFilter.onlyKLM,
      sidx: detailFilter.sidx,
      sord: detailFilter.sord,
    };
    const res = await parkingReportApi.getParkingDiscountQry(payload, {
      page: detailFilter.page,
      rows: detailFilter.rows,
      sidx: detailFilter.sidx,
      sord: detailFilter.sord,
    });
    detailRows.value = res.rows || [];
    detailFilter.page = res.page || targetPage;
    detailPaging.total = res.total || 1;
    detailPaging.records = res.records ?? detailRows.value.length;
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.park-report-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container { max-width: 1360px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
.page-header { background: #fff; padding: 16px 22px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.page-header h2 { margin: 0; font-size: 20px; }
.sub { margin: 4px 0 0; font-size: 13px; color: #6b7280; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tab-btn { background: #fff; border: 1px solid #d1d5db; padding: 9px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500; color: #374151; }
.tab-btn.active { background: #2563eb; color: #fff; border-color: #2563eb; }
.alert { padding: 10px 14px; border-radius: 6px; font-size: 13px; }
.alert-ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.alert-err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.card { background: #fff; padding: 20px 22px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.card h3 { margin: 0 0 12px; font-size: 16px; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 14px; }
.field { display: flex; flex-direction: column; gap: 4px; min-width: 145px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select { border: 1px solid #d1d5db; border-radius: 5px; padding: 7px 10px; font-size: 13px; }
.check-field { justify-content: flex-end; padding-bottom: 4px; }
.inline-check { display: flex !important; align-items: center; gap: 6px; font-size: 13px !important; cursor: pointer; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap; }
.data-table th { background: #f9fafb; font-weight: 600; }
.data-table th.num, .data-table td.num { text-align: right; }
.data-table td.highlight { color: #2563eb; font-weight: 700; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.pager { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; font-size: 13px; color: #4b5563; }
.pager-btns { display: flex; gap: 8px; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 5px 11px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-ghost { background: #f3f4f6; color: #374151; }
</style>