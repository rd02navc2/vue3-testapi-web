<!-- src/views/PosDashboard.vue -->
<template>
  <div class="pos-dashboard">
    <header class="topbar">
      <div>
        <h1>POS 明細、贈品券、發票還原與條碼驗證 Dashboard</h1>
        <p class="subtitle">對應 Action / Coupon / Invoice / Detail 共 7 支 API</p>
      </div>
      <label class="mock-toggle">
        <input type="checkbox" v-model="useMock" @change="onToggleMock" />
        <span>Mock 模式（{{ useMock ? '開啟' : '關閉' }}）</span>
      </label>
    </header>

    <section v-if="banner.message" :class="['banner', `banner--${banner.type}`]">
      <span>{{ banner.message }}</span>
      <button type="button" @click="banner.message = ''">關閉</button>
    </section>

    <!-- 條碼驗證 & 發票還原 -->
    <section class="grid-2">
      <div class="panel">
        <h2>條碼驗證 (Action/checkBarcode)</h2>
        <div class="form-grid">
          <label>
            館別 (center)
            <input v-model.trim="barcodeForm.center" type="text" placeholder="BY001" />
          </label>
          <label>
            專櫃 (counterID)
            <input v-model.trim="barcodeForm.counterID" type="text" placeholder="C001" />
          </label>
          <label>
            機台 (posID)
            <input v-model.trim="barcodeForm.posID" type="text" placeholder="POS01" />
          </label>
          <label>
            Hex 條碼 (barcode)
            <input v-model.trim="barcodeForm.barcode" type="text" placeholder="2f41424331323334" />
          </label>
        </div>
        <div class="actions">
          <button
            type="button"
            class="btn btn--primary"
            :disabled="loading.barcode"
            @click="handleCheckBarcode"
          >
            {{ loading.barcode ? '驗證中...' : '驗證條碼' }}
          </button>
          <button type="button" class="chip" @click="fillCarrierHex">填入載具 Hex (/ABC1234)</button>
        </div>
        <div class="result-box mt-12" v-if="barcodeResult">
          <div><strong>代碼：</strong>{{ barcodeResult.code }}｜<strong>訊息：</strong>{{ barcodeResult.message }}</div>
          <div>
            <strong>類型 (sActionType)：</strong>{{ barcodeResult.sActionType || '-' }}｜
            <strong>行動支付 (sMoPayType)：</strong>{{ barcodeResult.sMoPayType || '-' }}
          </div>
        </div>
      </div>

      <div class="panel">
        <h2>發票還原 (Invoice/doRecoveryInvoice)</h2>
        <div class="form-grid">
          <label>
            發票號碼 (invoiceNO)
            <input v-model.trim="recoveryForm.invoiceNO" type="text" placeholder="AB12345678" />
          </label>
          <label>
            收銀員代號 (cashierID)
            <input v-model.trim="recoveryForm.cashierID" type="text" placeholder="davidchung" />
          </label>
        </div>
        <div class="actions">
          <button
            type="button"
            class="btn btn--danger"
            :disabled="loading.recovery"
            @click="handleRecoveryInvoice"
          >
            {{ loading.recovery ? '還原中...' : '執行發票還原' }}
          </button>
        </div>
      </div>
    </section>

    <!-- POS 明細查詢（發票 / 信用卡 / 會員卡） -->
    <section class="panel">
      <h2>POS 明細查詢 (Detail)</h2>
      <div class="form-grid">
        <label>
          館別 (center)
          <input v-model.trim="detailForm.center" type="text" placeholder="BY001" />
        </label>
        <label>
          起始日期 (invoiceDateS)
          <input v-model.trim="detailForm.invoiceDateS" type="text" placeholder="20261201" />
        </label>
        <label>
          結束日期 (invoiceDateE)
          <input v-model.trim="detailForm.invoiceDateE" type="text" placeholder="20261225" />
        </label>
        <label>
          發票號碼 (invoiceNo)
          <input v-model.trim="detailForm.invoiceNo" type="text" placeholder="AB12345678" />
        </label>
        <label>
          卡號前段 (preCardNo)
          <input v-model.trim="detailForm.preCardNo" type="text" placeholder="431195" />
        </label>
        <label>
          卡號後段 (endCardNo)
          <input v-model.trim="detailForm.endCardNo" type="text" placeholder="1234" />
        </label>
        <label>
          會員卡號 (cardNo)
          <input v-model.trim="detailForm.cardNo" type="text" placeholder="77081234561" />
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="loading.detail" @click="handleDetailByInvoice">
          發票查詢 (getDetailByInvoiceNO)
        </button>
        <button type="button" class="btn" :disabled="loading.detail" @click="handleDetailByCreditCard">
          信用卡查詢 (getDetailByCreditCardNO)
        </button>
        <button type="button" class="btn" :disabled="loading.detail" @click="handleDetailByCard">
          會員卡查詢 (getDetailByCardNO)
        </button>
      </div>

      <div class="table-wrap mt-12">
        <table>
          <thead>
            <tr>
              <th>日期</th>
              <th>館別</th>
              <th>機台</th>
              <th>專櫃</th>
              <th>發票號碼</th>
              <th>會員卡號</th>
              <th>總銷額</th>
              <th>發票金額</th>
              <th>信用卡備註</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="detailRows.length === 0">
              <td colspan="9" class="empty">尚無明細資料</td>
            </tr>
            <tr v-for="(row, idx) in detailRows" :key="`${row.trancation?.seqNo || idx}`">
              <td>{{ row.trancation?.salDate || '-' }}</td>
              <td>{{ row.trancation?.storeNo || '-' }}</td>
              <td>{{ row.trancation?.posNo || '-' }}</td>
              <td>{{ row.trancation?.tentNo || '-' }}</td>
              <td>{{ row.trancation?.invNo || '-' }}</td>
              <td>{{ row.trancation?.vipNo || '-' }}</td>
              <td>{{ row.trancation?.totSales ?? '-' }}</td>
              <td>{{ row.trancation?.invAmt ?? '-' }}</td>
              <td>{{ row.creditCard?.memo3 || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 贈品券查詢與失效 -->
    <section class="panel">
      <div class="panel-header">
        <h2>贈品券查詢與失效 (Coupon)</h2>
        <div class="row-inline">
          <input v-model.trim="couponForm.invoiceNO" type="text" placeholder="發票號碼" />
          <button
            type="button"
            class="btn btn--primary"
            :disabled="loading.coupon"
            @click="handleGetCoupons"
          >
            {{ loading.coupon ? '查詢中...' : '查詢贈品券' }}
          </button>
          <input v-model.trim="couponForm.invalidIDs" type="text" placeholder="批次失效券號 (逗號分隔)" />
          <button
            type="button"
            class="btn btn--danger"
            :disabled="loading.invalid"
            @click="handleInvalidBatch"
          >
            批次失效
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>券號 (couponNO)</th>
              <th>面額 (price)</th>
              <th>已使用 (isUsed)</th>
              <th>APP 券 (isAPP)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="couponRows.length === 0">
              <td colspan="5" class="empty">尚無贈品券資料</td>
            </tr>
            <tr v-for="(c, idx) in couponRows" :key="`${c.couponNO}-${idx}`">
              <td>{{ c.couponNO }}</td>
              <td>{{ c.price }}</td>
              <td>{{ c.isUsed }}</td>
              <td>{{ c.isAPP }}</td>
              <td>
                <button
                  type="button"
                  class="btn btn--sm btn--danger"
                  :disabled="loading.invalid || c.isUsed === 'Y'"
                  @click="handleInvalidSingle(c.couponNO)"
                >
                  失效
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import {
  checkBarcode,
  doCouponInvalid,
  doRecoveryInvoice,
  encodeHexUtf8,
  getCouponByInvoiceNO,
  getDetailByCardNO,
  getDetailByCreditCardNO,
  getDetailByInvoiceNO,
  getUseMock,
  setUseMock
} from '../api/posApi.js';

const useMock = ref(getUseMock());
const barcodeResult = ref(null);
const detailRows = ref([]);
const couponRows = ref([]);

const loading = reactive({
  barcode: false,
  recovery: false,
  detail: false,
  coupon: false,
  invalid: false
});

const barcodeForm = reactive({
  center: 'BY001',
  counterID: 'C001',
  posID: 'POS01',
  barcode: encodeHexUtf8('/ABC1234')
});

const recoveryForm = reactive({
  invoiceNO: 'AB12345678',
  cashierID: 'davidchung'
});

const detailForm = reactive({
  center: 'BY001',
  invoiceDateS: '20261201',
  invoiceDateE: '20261225',
  invoiceNo: 'AB12345678',
  preCardNo: '431195',
  endCardNo: '1234',
  cardNo: '77081234561'
});

const couponForm = reactive({
  invoiceNO: 'AB12345678',
  invalidIDs: ''
});

const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
}

function fillCarrierHex() {
  barcodeForm.barcode = encodeHexUtf8('/ABC1234');
}

async function handleCheckBarcode() {
  loading.barcode = true;
  try {
    const res = await checkBarcode({ ...barcodeForm });
    if (res.ok) {
      barcodeResult.value = res.data || null;
      showBanner('info', `條碼驗證：${res.data?.message || '完成'}`);
    } else {
      showBanner('error', res.message || '條碼驗證失敗');
    }
  } finally {
    loading.barcode = false;
  }
}

async function handleRecoveryInvoice() {
  loading.recovery = true;
  try {
    const res = await doRecoveryInvoice(recoveryForm.invoiceNO, recoveryForm.cashierID);
    if (res.ok) {
      showBanner('success', `發票還原結果：${res.data?.code || ''} ${res.data?.message || ''}`);
    } else {
      showBanner('error', res.message || '發票還原失敗');
    }
  } finally {
    loading.recovery = false;
  }
}

async function handleDetailByInvoice() {
  loading.detail = true;
  try {
    const res = await getDetailByInvoiceNO(
      detailForm.center,
      detailForm.invoiceDateE,
      detailForm.invoiceNo
    );
    if (res.ok) {
      detailRows.value = Array.isArray(res.data) ? res.data : [];
      showBanner('info', `發票查詢完成（${detailRows.value.length} 筆）`);
    } else {
      showBanner('error', res.message || '發票查詢失敗');
    }
  } finally {
    loading.detail = false;
  }
}

async function handleDetailByCreditCard() {
  loading.detail = true;
  try {
    const res = await getDetailByCreditCardNO(
      detailForm.center,
      detailForm.invoiceDateS,
      detailForm.invoiceDateE,
      detailForm.preCardNo,
      detailForm.endCardNo
    );
    if (res.ok) {
      detailRows.value = Array.isArray(res.data) ? res.data : [];
      showBanner('info', `信用卡查詢完成（${detailRows.value.length} 筆）`);
    } else {
      showBanner('error', res.message || '信用卡查詢失敗');
    }
  } finally {
    loading.detail = false;
  }
}

async function handleDetailByCard() {
  loading.detail = true;
  try {
    const res = await getDetailByCardNO(
      detailForm.center,
      detailForm.invoiceDateS,
      detailForm.invoiceDateE,
      detailForm.cardNo
    );
    if (res.ok) {
      detailRows.value = Array.isArray(res.data) ? res.data : [];
      showBanner('info', `會員卡查詢完成（${detailRows.value.length} 筆）`);
    } else {
      showBanner('error', res.message || '會員卡查詢失敗');
    }
  } finally {
    loading.detail = false;
  }
}

async function handleGetCoupons() {
  loading.coupon = true;
  try {
    const res = await getCouponByInvoiceNO(couponForm.invoiceNO);
    if (res.ok) {
      couponRows.value = Array.isArray(res.data) ? res.data : [];
      showBanner('info', `查得 ${couponRows.value.length} 張贈品券`);
    } else {
      showBanner('error', res.message || '贈品券查詢失敗');
    }
  } finally {
    loading.coupon = false;
  }
}

async function handleInvalidSingle(couponNO) {
  loading.invalid = true;
  try {
    const res = await doCouponInvalid(detailForm.center, couponNO);
    if (res.ok) {
      showBanner('success', `已將贈品券 ${couponNO} 設為失效`);
      await handleGetCoupons();
    } else {
      showBanner('error', res.message || '贈品券失效失敗');
    }
  } finally {
    loading.invalid = false;
  }
}

async function handleInvalidBatch() {
  loading.invalid = true;
  try {
    const res = await doCouponInvalid(detailForm.center, couponForm.invalidIDs);
    if (res.ok) {
      showBanner('success', '批次贈品券失效完成');
      couponForm.invalidIDs = '';
      await handleGetCoupons();
    } else {
      showBanner('error', res.message || '批次失效失敗');
    }
  } finally {
    loading.invalid = false;
  }
}
</script>

<style scoped>
.pos-dashboard {
  max-width: 1220px;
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

.banner--success {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
}

.banner--error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 18px;
  margin-bottom: 18px;
}

.panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 18px;
  margin-bottom: 18px;
}

.panel h2 {
  margin: 0 0 12px;
  font-size: 16px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}

.panel-header h2 {
  margin: 0;
}

.row-inline {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.row-inline input {
  padding: 7px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 13px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 10px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #374151;
}

input {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
}

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
  margin-top: 12px;
}

.result-box {
  padding: 10px 12px;
  border-radius: 8px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  font-size: 13px;
  line-height: 1.6;
}

.mt-12 {
  margin-top: 12px;
}

.chip {
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid #d1d5db;
  background: #f9fafb;
  font-size: 12px;
  cursor: pointer;
}

.btn {
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 13px;
  background: #ffffff;
  cursor: pointer;
}

.btn--sm {
  padding: 5px 10px;
}

.btn--primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
}

.btn--danger {
  background: #dc2626;
  border-color: #dc2626;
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
  font-size: 13px;
}

th,
td {
  padding: 9px 10px;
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
  padding: 20px;
}
</style>