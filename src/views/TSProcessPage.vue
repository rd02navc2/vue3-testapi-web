<template>
  <div class="ts-process-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>補登集點與電商交易作業 (TSProcess)</h2>
          <p class="sub">辦理發票信用卡補登集點、查詢電商交易紀錄與執行訂單退款</p>
        </div>
      </header>

      <nav class="tabs">
        <button
          :class="['tab-btn', { active: activeTab === 'appendPoint' }]"
          @click="switchTab('appendPoint')"
        >
          發票補登集點 (appendPoint)
        </button>
        <button
          :class="['tab-btn', { active: activeTab === 'ecLog' }]"
          @click="switchTab('ecLog')"
        >
          電商交易紀錄與退款 (getECLogByOrderNO / refundEC)
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 1. 發票補登集點 -->
      <section v-if="activeTab === 'appendPoint'" class="card">
        <h3>發票補登集點作業</h3>

        <form class="form-grid" @submit.prevent="handleAppendPoint">
          <div class="field">
            <label>發票號碼 (invoice_no / invoiceNo) *</label>
            <input
              v-model.trim="appendForm.invoice_no"
              type="text"
              required
              placeholder="例如 AB12345678"
            />
          </div>
          <div class="field">
            <label>信用卡末四碼 (credit_card_no) *</label>
            <input
              v-model.trim="appendForm.credit_card_no"
              type="text"
              maxlength="4"
              required
              placeholder="輸入 4 碼卡號末碼"
            />
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '處理中...' : '送出補登集點' }}
            </button>
          </div>
        </form>

        <div v-if="appendResult" class="result-panel">
          <h4>補登結果明細</h4>
          <div class="result-grid">
            <div class="res-item">
              <span class="res-label">會員姓名 (name)</span>
              <span class="res-val">{{ appendResult.name || '-' }}</span>
            </div>
            <div class="res-item">
              <span class="res-label">專櫃名稱 (counter_name)</span>
              <span class="res-val">{{ appendResult.counter_name || '-' }}</span>
            </div>
            <div class="res-item">
              <span class="res-label">發票日期時間 (invoice_date)</span>
              <span class="res-val">{{ appendResult.invoice_date || '-' }}</span>
            </div>
            <div class="res-item">
              <span class="res-label">消費金額 (amt)</span>
              <span class="res-val">{{ formatNumber(appendResult.amt) }}</span>
            </div>
            <div class="res-item">
              <span class="res-label">點數基準 (point_base)</span>
              <span class="res-val">{{ formatNumber(appendResult.point_base) }}</span>
            </div>
            <div class="res-item">
              <span class="res-label">本次獲得點數 (point)</span>
              <span class="res-val highlight">{{ formatNumber(appendResult.point) }}</span>
            </div>
            <div class="res-item">
              <span class="res-label">前期點數 (pre_point)</span>
              <span class="res-val">{{ formatNumber(appendResult.pre_point) }}</span>
            </div>
            <div class="res-item">
              <span class="res-label">本期點數 (last_point)</span>
              <span class="res-val">{{ formatNumber(appendResult.last_point) }}</span>
            </div>
            <div class="res-item">
              <span class="res-label">累計總點數 (total_point)</span>
              <span class="res-val highlight">{{ formatNumber(appendResult.total_point) }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. 電商交易紀錄查詢與退款 -->
      <section v-else class="card">
        <h3>電商交易紀錄查詢 (getECLogByOrderNO)</h3>

        <form class="filter-bar" @submit.prevent="searchEcLogs(1)">
          <div class="field">
            <label>起始日期 (sFromDate)</label>
            <input v-model="ecQuery.sFromDate" type="date" />
          </div>
          <div class="field">
            <label>結束日期 (sEndDate)</label>
            <input v-model="ecQuery.sEndDate" type="date" />
          </div>
          <div class="field">
            <label>訂單編號 (sOrderNO)</label>
            <input v-model.trim="ecQuery.sOrderNO" type="text" placeholder="輸入訂單編號" />
          </div>
          <div class="field">
            <label>每頁筆數 (rows)</label>
            <select v-model.number="ecPager.rows" @change="searchEcLogs(1)">
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢紀錄' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>訂單編號 (order_no)</th>
                <th>電商單號 (ec_order_no)</th>
                <th>交易類別 (type_desc)</th>
                <th>卡號 (card_no)</th>
                <th class="num">交易金額 (amt)</th>
                <th class="num">退款金額 (amt_refund)</th>
                <th>授權日期 (auth_date)</th>
                <th>取消授權日期 (auth_cancel_date)</th>
                <th>退款日期 (refund_date)</th>
                <th>回應訊息 (ret_msg)</th>
                <th>退款操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="ecRows.length === 0">
                <td colspan="11" class="empty-td">
                  {{ loading ? '資料載入中...' : '查無電商交易紀錄' }}
                </td>
              </tr>
              <tr v-for="(row, idx) in ecRows" :key="`${row.order_no}-${row.ec_order_no || idx}`">
                <td class="mono">{{ row.order_no }}</td>
                <td class="mono">{{ row.ec_order_no }}</td>
                <td><span class="tag">{{ row.type_desc || '-' }}</span></td>
                <td class="mono">{{ row.card_no }}</td>
                <td class="num">{{ formatNumber(row.amt) }}</td>
                <td class="num">{{ formatNumber(row.amt_refund) }}</td>
                <td>{{ row.auth_date }}</td>
                <td>{{ row.auth_cancel_date }}</td>
                <td>{{ row.refund_date }}</td>
                <td>{{ row.ret_msg }}</td>
                <td>
                  <button
                    class="btn btn-sm btn-danger"
                    :disabled="refunding"
                    @click="selectOrderForRefund(row)"
                  >
                    帶入退款
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pager">
          <span class="pager-info">
            第 {{ ecPager.page }} / {{ Math.max(ecPager.total, 1) }} 頁（共 {{ ecPager.records }} 筆）
          </span>
          <div class="pager-btns">
            <button
              class="btn btn-sm btn-outline"
              :disabled="loading || ecPager.page <= 1"
              @click="searchEcLogs(ecPager.page - 1)"
            >
              上一頁
            </button>
            <button
              class="btn btn-sm btn-outline"
              :disabled="loading || ecPager.page >= ecPager.total"
              @click="searchEcLogs(ecPager.page + 1)"
            >
              下一頁
            </button>
          </div>
        </div>

        <hr class="divider" />

        <h3>電商退款作業 (refundEC)</h3>
        <form class="form-grid" @submit.prevent="handleRefundEc">
          <div class="field">
            <label>訂單編號 (order_no) *</label>
            <input
              v-model.trim="refundForm.order_no"
              type="text"
              required
              placeholder="輸入或從上方表格帶入訂單編號"
            />
          </div>
          <div class="field">
            <label>退款金額 (amt) *</label>
            <input
              v-model.number="refundForm.amt"
              type="number"
              min="1"
              required
              placeholder="輸入整數退款金額"
            />
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-danger" :disabled="refunding">
              {{ refunding ? '退款處理中...' : '執行電商退款' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { tsProcessApi } from '@/api/tsProcessApi';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('appendPoint');
const loading = ref(false);
const refunding = ref(false);
const feedback = reactive({ ok: true, msg: '' });
const appendResult = ref(null);
const ecRows = ref([]);

const appendForm = reactive({
  invoice_no: '',
  credit_card_no: '',
});

const ecQuery = reactive({
  sFromDate: todayStr,
  sEndDate: todayStr,
  sOrderNO: '',
});

const ecPager = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});

const refundForm = reactive({
  order_no: '',
  amt: null,
});

function formatNumber(val) {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  return Number.isNaN(num) ? val : num.toLocaleString();
}

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
}

async function handleAppendPoint() {
  loading.value = true;
  appendResult.value = null;
  setFeedback(true, '');
  try {
    const res = await tsProcessApi.appendPoint({
      invoice_no: appendForm.invoice_no,
      invoiceNo: appendForm.invoice_no,
      credit_card_no: appendForm.credit_card_no,
    });
    appendResult.value = res;
    setFeedback(true, res.ResponseMessage || '補登集點完成');
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function searchEcLogs(targetPage = 1) {
  ecPager.page = targetPage;
  loading.value = true;
  setFeedback(true, '');
  try {
    const res = await tsProcessApi.getECLogByOrderNO(
      {
        sFromDate: ecQuery.sFromDate,
        sEndDate: ecQuery.sEndDate,
        sOrderNO: ecQuery.sOrderNO,
      },
      {
        page: ecPager.page,
        rows: ecPager.rows,
        sidx: 'auth_date',
        sord: 'DESC',
      }
    );
    ecRows.value = Array.isArray(res.rows) ? res.rows : [];
    ecPager.total = Number(res.total) || 1;
    ecPager.records = Number(res.records) || ecRows.value.length;
  } catch (err) {
    ecRows.value = [];
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

function selectOrderForRefund(row) {
  refundForm.order_no = row.order_no || '';
  const rawAmt = row.amt !== '' && row.amt !== undefined ? Number(row.amt) : null;
  refundForm.amt = rawAmt && !Number.isNaN(rawAmt) ? rawAmt : null;
  setFeedback(true, `已帶入訂單 ${refundForm.order_no}，請確認退款金額後送出。`);
}

async function handleRefundEc() {
  const orderNo = refundForm.order_no.trim();
  const amt = Number(refundForm.amt);
  if (!orderNo || !amt || amt <= 0) {
    setFeedback(false, '請輸入有效的訂單編號與大於 0 的退款金額');
    return;
  }
  if (!window.confirm(`確定要對訂單「${orderNo}」執行退款，金額 ${amt.toLocaleString()} 元嗎？`)) {
    return;
  }

  refunding.value = true;
  setFeedback(true, '');
  try {
    const res = await tsProcessApi.refundEC({
      order_no: orderNo,
      amt,
    });
    setFeedback(true, `訂單 ${orderNo} 退款成功（代碼：${res.code || '0000'}）`);
    await searchEcLogs(ecPager.page);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    refunding.value = false;
  }
}
</script>

<style scoped>
.ts-process-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container { max-width: 1280px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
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
.card h3 { margin: 0 0 14px; font-size: 16px; }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px 18px; }
.field { display: flex; flex-direction: column; gap: 5px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select { border: 1px solid #d1d5db; border-radius: 5px; padding: 8px 10px; font-size: 13px; }
.form-actions { grid-column: span 2; display: flex; justify-content: flex-end; }
.result-panel { margin-top: 20px; padding-top: 16px; border-top: 1px solid #e5e7eb; }
.result-panel h4 { margin: 0 0 12px; font-size: 14px; }
.result-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 14px; }
.res-item { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; }
.res-label { font-size: 12px; color: #6b7280; }
.res-val { font-size: 14px; font-weight: 600; color: #111827; }
.res-val.highlight { color: #2563eb; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 16px; }
.divider { border: none; border-top: 1px solid #e5e7eb; margin: 20px 0; }
.tag { background: #eff6ff; color: #1e40af; padding: 2px 8px; border-radius: 10px; font-size: 12px; font-weight: 600; white-space: nowrap; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12px; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; }
.data-table th { background: #f9fafb; font-weight: 600; white-space: nowrap; }
.data-table th.num, .data-table td.num { text-align: right; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.pager { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; flex-wrap: wrap; gap: 10px; }
.pager-info { font-size: 13px; color: #4b5563; }
.pager-btns { display: flex; gap: 8px; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; white-space: nowrap; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 5px 10px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }
.btn-outline { background: #fff; color: #374151; border: 1px solid #d1d5db; }
@media (max-width: 900px) {
  .result-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 768px) {
  .form-grid, .result-grid { grid-template-columns: 1fr; }
  .form-actions { grid-column: span 1; }
}
</style>