<template>
  <div class="coupon-page">
    <header class="top-bar">
      <div>
        <h2>票券管理與查詢</h2>
        <p class="sub">查詢票券狀態/異動歷程、批次調整票券有效日期及檢視領券交易紀錄</p>
      </div>
      <div class="mode-tabs">
        <button
          :class="['tab-btn', { active: activeTab === 'coupon' }]"
          @click="activeTab = 'coupon'"
        >
          票券查詢與效期調整
        </button>
        <button
          :class="['tab-btn', { active: activeTab === 'log' }]"
          @click="activeTab = 'log'"
        >
          領券交易紀錄 (Log)
        </button>
      </div>
    </header>

    <div v-if="notice.msg" :class="['notice', notice.ok ? 'ok' : 'err']">
      {{ notice.msg }}
    </div>

    <!-- 分頁 1：票券查詢與有效日期批次調整 -->
    <section v-show="activeTab === 'coupon'" class="stack">
      <!-- 批次調整效期卡片 -->
      <div class="card">
        <h3>批次調整票券有效日期</h3>
        <p class="hint">
          票券起迄格式需含 3 碼前綴與流水號（例如 <code>CPN000000001</code>～<code>CPN000000010</code>）；狀態為「3 作廢」或「4 核銷」之票券不會被調整。
        </p>
        <form class="form-grid-4" @submit.prevent="handleBatchUpdateDate">
          <div class="field">
            <label>起始券號 (coupon_from) *</label>
            <input
              v-model.trim="updateForm.coupon_from"
              type="text"
              required
              placeholder="例如：CPN000000001"
            />
          </div>
          <div class="field">
            <label>結束券號 (coupon_end) *</label>
            <input
              v-model.trim="updateForm.coupon_end"
              type="text"
              required
              placeholder="例如：CPN000000010"
            />
          </div>
          <div class="field">
            <label>新啟用日期 (sale_s_date) *</label>
            <input v-model="updateForm.sale_s_date" type="date" required />
          </div>
          <div class="field">
            <label>新截止日期 (sale_e_date) *</label>
            <input v-model="updateForm.sale_e_date" type="date" required />
          </div>
          <div class="action-span">
            <button type="submit" class="btn btn-primary" :disabled="updating">
              {{ updating ? '更新中...' : '執行效期調整' }}
            </button>
          </div>
        </form>
      </div>

      <!-- 票券現況 / 異動歷程查詢卡片 -->
      <div class="card">
        <div class="card-head">
          <h3>票券清單查詢</h3>
          <div class="hist-toggle">
            <label class="radio-lbl">
              <input v-model="couponQuery.isHist" type="radio" value="N" @change="fetchCoupons(1)" />
              <span>票券現況 (isHist = N)</span>
            </label>
            <label class="radio-lbl">
              <input v-model="couponQuery.isHist" type="radio" value="Y" @change="fetchCoupons(1)" />
              <span>異動歷程 (isHist = Y)</span>
            </label>
          </div>
        </div>

        <form class="query-bar" @submit.prevent="fetchCoupons(1)">
          <input
            v-model.trim="couponQuery.coupon_from"
            type="text"
            placeholder="起始券號 (coupon_from)"
          />
          <input
            v-model.trim="couponQuery.coupon_end"
            type="text"
            placeholder="結束券號 (coupon_end)"
          />
          <button type="submit" class="btn btn-secondary" :disabled="loadingCoupon">
            {{ loadingCoupon ? '查詢中...' : '查詢票券' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>券號</th>
                <th>狀態</th>
                <th>發放日</th>
                <th>出售/狀態日</th>
                <template v-if="couponQuery.isHist === 'N'">
                  <th>生效日</th>
                  <th>截止日</th>
                </template>
                <template v-else>
                  <th>原生效日</th>
                  <th>原截止日</th>
                  <th>新生效日</th>
                  <th>新截止日</th>
                </template>
                <th>使用日</th>
                <th>使用櫃位</th>
                <th>POS 機號</th>
                <template v-if="couponQuery.isHist === 'Y'">
                  <th>異動人員</th>
                  <th>異動時間</th>
                </template>
              </tr>
            </thead>
            <tbody>
              <tr v-if="couponRows.length === 0">
                <td :colspan="couponQuery.isHist === 'N' ? 9 : 13" class="empty">
                  查無票券資料
                </td>
              </tr>
              <tr v-for="(row, idx) in couponRows" :key="`${row.coupon_no}-${idx}`">
                <td><strong>{{ row.coupon_no }}</strong></td>
                <td>{{ row.coupon_status }}</td>
                <td>{{ row.release_date }}</td>
                <td>{{ row.sale_date }}</td>
                <template v-if="couponQuery.isHist === 'N'">
                  <td>{{ row.active_date }}</td>
                  <td>{{ row.end_date }}</td>
                </template>
                <template v-else>
                  <td>{{ row.active_date }}</td>
                  <td>{{ row.end_date }}</td>
                  <td>{{ row.new_active_date }}</td>
                  <td>{{ row.new_end_date }}</td>
                </template>
                <td>{{ row.used_date }}</td>
                <td>{{ row.used_counter }}</td>
                <td>{{ row.used_posid }}</td>
                <template v-if="couponQuery.isHist === 'Y'">
                  <td>{{ row.access_id }}</td>
                  <td>{{ row.access_date }}</td>
                </template>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pager">
          <span>
            共 {{ couponPager.records }} 筆，第 {{ couponPager.page }} / {{ couponPager.total || 1 }} 頁
          </span>
          <div class="btns">
            <button
              class="btn btn-ghost btn-sm"
              :disabled="couponPager.page <= 1 || loadingCoupon"
              @click="fetchCoupons(couponPager.page - 1)"
            >
              上一頁
            </button>
            <button
              class="btn btn-ghost btn-sm"
              :disabled="couponPager.page >= couponPager.total || loadingCoupon"
              @click="fetchCoupons(couponPager.page + 1)"
            >
              下一頁
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- 分頁 2：領券 / 交易紀錄 Log -->
    <section v-show="activeTab === 'log'" class="card">
      <h3>領券與交易紀錄查詢</h3>
      <form class="query-bar" @submit.prevent="fetchCouponLogs(1)">
        <div class="field">
          <label>系統別 (system_type)</label>
          <input
            v-model.trim="logQuery.system_type"
            type="text"
            placeholder="預設：全部"
          />
        </div>
        <div class="field">
          <label>起始日期 (sale_s_date)</label>
          <input v-model="logQuery.sale_s_date" type="date" />
        </div>
        <div class="field">
          <label>結束日期 (sale_e_date)</label>
          <input v-model="logQuery.sale_e_date" type="date" />
        </div>
        <div class="field">
          <label>排序欄位</label>
          <select v-model="logQuery.sidx">
            <option value="access_date">異動時間 (access_date)</option>
            <option value="sale_no">單號 (sale_no)</option>
            <option value="card_no">卡號 (card_no)</option>
          </select>
        </div>
        <div class="field">
          <label>排序方向</label>
          <select v-model="logQuery.sord">
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
        </div>
        <div class="align-end">
          <button type="submit" class="btn btn-primary" :disabled="loadingLog">
            {{ loadingLog ? '查詢中...' : '查詢紀錄' }}
          </button>
        </div>
      </form>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>異動時間</th>
              <th>交易單號</th>
              <th>交易別</th>
              <th>來源系統</th>
              <th>卡號</th>
              <th>起始券號</th>
              <th>迄止券號</th>
              <th>張數</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="logRows.length === 0">
              <td colspan="8" class="empty">查無領券交易紀錄</td>
            </tr>
            <tr v-for="(item, idx) in logRows" :key="idx">
              <td>{{ item.access_date }}</td>
              <td><strong>{{ item.sale_no }}</strong></td>
              <td>{{ item.trade_type }}</td>
              <td>{{ item.client_system }}</td>
              <td>{{ item.card_no }}</td>
              <td>{{ item.coupon_from }}</td>
              <td>{{ item.coupon_to }}</td>
              <td><strong>{{ item.pieces }}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <span>
          共 {{ logPager.records }} 筆，第 {{ logPager.page }} / {{ logPager.total || 1 }} 頁
        </span>
        <div class="btns">
          <button
            class="btn btn-ghost btn-sm"
            :disabled="logPager.page <= 1 || loadingLog"
            @click="fetchCouponLogs(logPager.page - 1)"
          >
            上一頁
          </button>
          <button
            class="btn btn-ghost btn-sm"
            :disabled="logPager.page >= logPager.total || loadingLog"
            @click="fetchCouponLogs(logPager.page + 1)"
          >
            下一頁
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { couponApi2 } from '@/api/couponApi2';

const activeTab = ref('coupon');
const updating = ref(false);
const loadingCoupon = ref(false);
const loadingLog = ref(false);

const notice = reactive({
  ok: true,
  msg: '',
});

const now = new Date();
const y = now.getFullYear();
const m = String(now.getMonth() + 1).padStart(2, '0');
const lastDay = String(new Date(y, now.getMonth() + 1, 0).getDate()).padStart(2, '0');

const updateForm = reactive({
  coupon_from: '',
  coupon_end: '',
  sale_s_date: `${y}-${m}-01`,
  sale_e_date: `${y}-${m}-${lastDay}`,
});

const couponQuery = reactive({
  coupon_from: '',
  coupon_end: '',
  isHist: 'N',
});

const couponRows = ref([]);
const couponPager = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});

const logQuery = reactive({
  system_type: '全部',
  sale_s_date: `${y}-${m}-01`,
  sale_e_date: `${y}-${m}-${lastDay}`,
  sidx: 'access_date',
  sord: 'ASC',
});

const logRows = ref([]);
const logPager = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});

onMounted(async () => {
  await Promise.all([fetchCoupons(1), fetchCouponLogs(1)]);
});

function showNotice(ok, msg) {
  notice.ok = ok;
  notice.msg = msg;
}

async function handleBatchUpdateDate() {
  updating.value = true;
  showNotice(true, '');
  try {
    await couponApi.updateCouponDate({ ...updateForm });
    showNotice(
      true,
      `票券區間 [${updateForm.coupon_from} ～ ${updateForm.coupon_end}] 有效日期已更新為 ${updateForm.sale_s_date} ～ ${updateForm.sale_e_date}。`
    );
    couponQuery.coupon_from = updateForm.coupon_from;
    couponQuery.coupon_end = updateForm.coupon_end;
    await fetchCoupons(1);
  } catch (err) {
    showNotice(false, err.message);
  } finally {
    updating.value = false;
  }
}

async function fetchCoupons(page = 1) {
  couponPager.page = page;
  loadingCoupon.value = true;
  try {
    const res = await couponApi.getCoupon({
      page: couponPager.page,
      rows: couponPager.rows,
      ...couponQuery,
    });
    couponRows.value = res.rows || [];
    couponPager.page = res.page || page;
    couponPager.total = res.total || 1;
    couponPager.records = res.records || 0;
  } catch (err) {
    showNotice(false, err.message);
  } finally {
    loadingCoupon.value = false;
  }
}

async function fetchCouponLogs(page = 1) {
  logPager.page = page;
  loadingLog.value = true;
  try {
    const res = await couponApi.getCouponLog({
      page: logPager.page,
      rows: logPager.rows,
      ...logQuery,
    });
    logRows.value = res.rows || [];
    logPager.page = res.page || page;
    logPager.total = res.total || 1;
    logPager.records = res.records || 0;
  } catch (err) {
    showNotice(false, err.message);
  } finally {
    loadingLog.value = false;
  }
}
</script>

<style scoped>
.coupon-page {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  margin-bottom: 14px;
}
.top-bar h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: #6b7280;
}
.mode-tabs {
  display: flex;
  gap: 8px;
}
.tab-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  padding: 7px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}
.tab-btn.active {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}
.notice {
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 13px;
}
.notice.ok {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}
.notice.err {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.card {
  background: #fff;
  border-radius: 8px;
  padding: 20px 22px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.card h3 {
  margin: 0 0 8px;
  font-size: 16px;
}
.hint {
  margin: 0 0 14px;
  font-size: 12px;
  color: #6b7280;
}
.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}
.hist-toggle {
  display: flex;
  gap: 14px;
  font-size: 13px;
}
.radio-lbl {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
}
.form-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  align-items: end;
}
.action-span {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
}
.query-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-end;
  margin-bottom: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.align-end {
  display: flex;
  align-items: flex-end;
}
input,
select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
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
.empty {
  text-align: center;
  padding: 24px;
  color: #9ca3af;
}
.pager {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 14px;
  font-size: 13px;
  color: #4b5563;
}
.btns {
  display: flex;
  gap: 8px;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 7px 15px;
  cursor: pointer;
  font-size: 13px;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-secondary {
  background: #059669;
  color: #fff;
}
.btn-ghost {
  background: #e5e7eb;
  color: #374151;
}
</style>