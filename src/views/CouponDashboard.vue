<template>
  <div class="coupon-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>Coupon 優惠券查詢與日期調整 Dashboard</h1>
        <p class="dash-sub">完整串接 3 支 /Coupon API、Mock 開關與本地假資料</p>
      </div>

      <div class="mock-box">
        <span :class="['mode-tag', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式（本地假資料）' : 'LIVE 模式（後端 API）' }}
        </span>
        <label class="switch-label">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleToggleMock($event.target.checked)"
          />
          <span class="switch-track"></span>
          <span class="switch-text">Mock 開關</span>
        </label>
      </div>
    </header>

    <div v-if="banner.text" :class="['banner', `is-${banner.type}`]">
      <span>{{ banner.text }}</span>
      <button class="banner-x" @click="banner.text = ''">✕</button>
    </div>

    <!-- 優惠券查詢與日期更新 (POST /Coupon/getCoupon & POST /Coupon/updateCouponDate) -->
    <section class="panel">
      <div class="panel-head">
        <h2>優惠券查詢與日期更新 (POST /Coupon/getCoupon & POST /Coupon/updateCouponDate)</h2>
        <span class="badge">共 {{ couponRows.length }} 筆</span>
      </div>

      <div class="form-grid">
        <div class="field">
          <label for="couponFrom">起始券號 (coupon_from)</label>
          <input id="couponFrom" type="text" v-model.trim="couponForm.coupon_from" placeholder="CPN000000001" />
        </div>

        <div class="field">
          <label for="couponEnd">結束券號 (coupon_end)</label>
          <input id="couponEnd" type="text" v-model.trim="couponForm.coupon_end" placeholder="CPN000000005" />
        </div>

        <div class="field">
          <label for="isHistSelect">查詢模式 (isHist)</label>
          <select id="isHistSelect" v-model="couponForm.isHist" @change="loadCoupons">
            <option value="N">N（目前優惠券狀態）</option>
            <option value="Y">Y（日期調整歷程）</option>
          </select>
        </div>

        <div class="field">
          <label for="saleSDate">新起始日期 (sale_s_date)</label>
          <input id="saleSDate" type="date" v-model="couponForm.sale_s_date" />
        </div>

        <div class="field">
          <label for="saleEDate">新結束日期 (sale_e_date)</label>
          <input id="saleEDate" type="date" v-model="couponForm.sale_e_date" />
        </div>

        <div class="btn-row">
          <button class="btn btn-primary" :disabled="loading" @click="loadCoupons">
            {{ loading ? '查詢中...' : '查詢優惠券 (getCoupon)' }}
          </button>
          <button class="btn btn-success" :disabled="loading" @click="onUpdateCouponDate">
            更新券號日期 (updateCouponDate)
          </button>
        </div>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>券號 (coupon_no)</th>
              <th>狀態 (coupon_status)</th>
              <th>發行日</th>
              <th>銷售日</th>
              <th>生效日</th>
              <th>截止日</th>
              <template v-if="couponForm.isHist === 'Y'">
                <th>新起日</th>
                <th>新迄日</th>
                <th>異動人員</th>
                <th>異動時間</th>
              </template>
              <template v-else>
                <th>核銷日</th>
                <th>核銷櫃位</th>
                <th>核銷 POS</th>
              </template>
            </tr>
          </thead>
          <tbody>
            <tr v-if="couponRows.length === 0">
              <td :colspan="couponForm.isHist === 'Y' ? 10 : 9" class="empty-td">
                無優惠券資料
              </td>
            </tr>
            <tr v-for="(c, idx) in couponRows" :key="`cpn-${c.coupon_no}-${idx}`">
              <td><span class="mono">{{ c.coupon_no }}</span></td>
              <td>{{ c.coupon_status || '-' }}</td>
              <td>{{ c.release_date || '-' }}</td>
              <td>{{ c.sale_date || '-' }}</td>
              <td>{{ c.active_date || '-' }}</td>
              <td>{{ c.end_date || '-' }}</td>
              <template v-if="couponForm.isHist === 'Y'">
                <td>{{ c.new_active_date || '-' }}</td>
                <td>{{ c.new_end_date || '-' }}</td>
                <td>{{ c.access_id || '-' }}</td>
                <td>{{ c.access_date || '-' }}</td>
              </template>
              <template v-else>
                <td>{{ c.used_date || '-' }}</td>
                <td>{{ c.used_counter || '-' }}</td>
                <td>{{ c.used_posid || '-' }}</td>
              </template>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 優惠券異動日誌 (POST /Coupon/getCouponLog) -->
    <section class="panel">
      <div class="panel-head">
        <h2>優惠券異動日誌 (POST /Coupon/getCouponLog)</h2>
        <span class="badge">共 {{ logRows.length }} 筆</span>
      </div>

      <div class="log-filter-bar">
        <div class="field">
          <label for="systemType">來源系統 (system_type)</label>
          <select id="systemType" v-model="logFilter.system_type">
            <option value="全部">全部</option>
            <option value="POS">POS</option>
            <option value="WEB">WEB</option>
          </select>
        </div>

        <div class="field">
          <label for="logSDate">起始日期 (sale_s_date)</label>
          <input id="logSDate" type="date" v-model="logFilter.sale_s_date" />
        </div>

        <div class="field">
          <label for="logEDate">結束日期 (sale_e_date)</label>
          <input id="logEDate" type="date" v-model="logFilter.sale_e_date" />
        </div>

        <button class="btn btn-primary" :disabled="loading" @click="loadCouponLogs">
          查詢異動日誌 (getCouponLog)
        </button>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>異動時間 (access_date)</th>
              <th>交易單號 (sale_no)</th>
              <th>交易別 (trade_type)</th>
              <th>系統別 (client_system)</th>
              <th>卡號 (card_no)</th>
              <th>起券號 (coupon_from)</th>
              <th>迄券號 (coupon_to)</th>
              <th>張數 (pieces)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="logRows.length === 0">
              <td colspan="8" class="empty-td">無優惠券異動日誌</td>
            </tr>
            <tr v-for="(lg, idx) in logRows" :key="`log-${lg.sale_no}-${idx}`">
              <td>{{ lg.access_date || '-' }}</td>
              <td><span class="mono">{{ lg.sale_no }}</span></td>
              <td>{{ lg.trade_type || '-' }}</td>
              <td>{{ lg.client_system || '-' }}</td>
              <td>{{ lg.card_no || '-' }}</td>
              <td>{{ lg.coupon_from || '-' }}</td>
              <td>{{ lg.coupon_to || '-' }}</td>
              <td>{{ lg.pieces ?? 0 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getCoupon,
  updateCouponDate,
  getCouponLog,
} from '../api/couponApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const couponRows = ref([]);
const logRows = ref([]);

const couponForm = reactive({
  coupon_from: '',
  coupon_end: '',
  isHist: 'N',
  sale_s_date: '2026-12-01',
  sale_e_date: '2027-01-31',
});

const logFilter = reactive({
  system_type: '全部',
  sale_s_date: '2026-12-01',
  sale_e_date: '2026-12-31',
  sidx: 'access_date',
  sord: 'ASC',
});

function showBanner(type, text) {
  banner.value = { type, text };
}

async function loadCoupons() {
  const res = await getCoupon(
    {
      coupon_from: couponForm.coupon_from,
      coupon_end: couponForm.coupon_end,
      isHist: couponForm.isHist,
    },
    { page: 1, rows: 10 }
  );
  if (res?.Success === 'Y') {
    couponRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function onUpdateCouponDate() {
  loading.value = true;
  try {
    const res = await updateCouponDate({
      coupon_from: couponForm.coupon_from,
      coupon_end: couponForm.coupon_end,
      sale_s_date: couponForm.sale_s_date,
      sale_e_date: couponForm.sale_e_date,
    });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '優惠券日期更新成功');
      await loadCoupons();
    } else {
      showBanner('error', res?.ErrorMessage || '優惠券日期更新失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '優惠券日期更新發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function loadCouponLogs() {
  const res = await getCouponLog(
    {
      system_type: logFilter.system_type,
      sale_s_date: logFilter.sale_s_date,
      sale_e_date: logFilter.sale_e_date,
      sidx: logFilter.sidx,
      sord: logFilter.sord,
    },
    { page: 1, rows: 10 }
  );
  if (res?.Success === 'Y') {
    logRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadAll() {
  loading.value = true;
  banner.value.text = '';
  try {
    await Promise.all([loadCoupons(), loadCouponLogs()]);
  } catch (err) {
    showBanner('error', err.message || '載入 Coupon 資料失敗');
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadAll();
}

onMounted(() => {
  loadAll();
});
</script>

<style scoped>
.coupon-dashboard-view {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dash-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.dash-header h1 {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
}

.dash-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-tag {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}

.mode-tag.is-mock { background: #fef3c7; color: #92400e; }
.mode-tag.is-live { background: #dcfce7; color: #166534; }

.switch-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.switch-label input { display: none; }

.switch-track {
  position: relative;
  width: 38px;
  height: 20px;
  background: #cbd5e1;
  border-radius: 999px;
  transition: 0.2s;
}

.switch-track::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  transition: 0.2s;
}

.switch-label input:checked + .switch-track { background: #2563eb; }
.switch-label input:checked + .switch-track::after { transform: translateX(18px); }
.switch-text { font-size: 13px; font-weight: 600; }

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 600;
}

.banner.is-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
.banner.is-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.banner.is-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

.banner-x {
  background: none;
  border: none;
  cursor: pointer;
  color: inherit;
}

.panel {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.badge {
  font-size: 12px;
  font-weight: 600;
  background: #f3f4f6;
  color: #374151;
  padding: 4px 10px;
  border-radius: 999px;
}

.form-grid,
.log-filter-bar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  align-items: end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.field select,
.field input {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.btn-row {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.mt-12 { margin-top: 12px; }

.btn {
  height: 34px;
  padding: 0 12px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-success { background: #059669; color: #fff; }

.table-wrap { overflow-x: auto; }

.tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.tbl th,
.tbl td {
  padding: 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  vertical-align: middle;
}

.tbl th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}

.empty-td {
  text-align: center !important;
  padding: 20px !important;
  color: #6b7280;
}
</style>