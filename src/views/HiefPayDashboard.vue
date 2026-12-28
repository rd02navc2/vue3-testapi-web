<!-- src/views/HiefPayDashboard.vue -->
<template>
  <div class="hiefpay-dashboard">
    <header class="topbar">
      <div>
        <h1>HiefPay / ChiefPay 贈獎與兌換 Dashboard</h1>
        <p class="subtitle">對應 /Surrounding/rest/hiefpay 全 6 支 API</p>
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

    <!-- 共用交易與發票參數 -->
    <section class="panel">
      <div class="panel-header">
        <h2>交易與查詢參數 (RequestPOSBody)</h2>
        <div class="btn-group">
          <button type="button" class="btn" :disabled="loading.wallet" @click="handleGetWallet">
            {{ loading.wallet ? '查詢中...' : '查詢錢包 (getWallet)' }}
          </button>
          <button type="button" class="btn btn--primary" :disabled="loading.redeemable" @click="handleRedeemable">
            {{ loading.redeemable ? '查詢中...' : '查可兌換獎項 (redeemable)' }}
          </button>
          <button type="button" class="btn" :disabled="loading.checkInvoice" @click="handleCheckInvoice">
            {{ loading.checkInvoice ? '驗證中...' : '驗證發票 (checkInvoiceNO)' }}
          </button>
        </div>
      </div>

      <div class="form-grid">
        <label>
          會員卡號 (cardNo)
          <input v-model.trim="form.cardNo" type="text" placeholder="M001001" />
        </label>
        <label>
          信用卡號 (creditCard)
          <input v-model.trim="form.creditCard" type="text" placeholder="431195xxxxxx1234" />
        </label>
        <label>
          機台編號 (deviceId)
          <input v-model.trim="form.deviceId" type="text" placeholder="POS01" />
        </label>
        <label>
          專櫃代碼 (counterId)
          <input v-model.trim="form.counterId" type="text" placeholder="C001" />
        </label>
        <label>
          發票金額 (invoiceAmt)
          <input v-model.number="form.invoiceAmt" type="number" min="0" />
        </label>
        <label>
          促銷金額 (promoteAmt)
          <input v-model.number="form.promoteAmt" type="number" min="0" />
        </label>
        <label>
          刷卡金額 (creditAmt)
          <input v-model.number="form.creditAmt" type="number" min="0" />
        </label>
        <label>
          發票序號 (invoiceSN)
          <input v-model.trim="form.invoiceSN" type="text" placeholder="SN001" />
        </label>
        <label>
          發票號碼 (invoiceNO)
          <input v-model.trim="form.invoiceNO" type="text" placeholder="AB12345678" />
        </label>
      </div>

      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="loading.purchase" @click="handlePurchase">
          {{ loading.purchase ? '送出中...' : 'ChiefPay 購買 (purchase)' }}
        </button>
        <button type="button" class="btn btn--danger" :disabled="loading.refund" @click="handleRefund">
          {{ loading.refund ? '退回中...' : '兌換退回 (refund)' }}
        </button>
        <button type="button" class="btn btn--success" :disabled="loading.redeem" @click="handleRedeem">
          {{ loading.redeem ? '兌換中...' : '執行獎項兌換 (redeem)' }}
        </button>
      </div>
    </section>

    <!-- 錢包清單 -->
    <section class="panel">
      <h2>錢包資料 (walletList)</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>錢包代碼</th>
              <th>錢包名稱</th>
              <th>餘額</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="wallets.length === 0">
              <td colspan="3" class="empty">尚未載入錢包資料</td>
            </tr>
            <tr v-for="(w, idx) in wallets" :key="`${w.walletCode || idx}`">
              <td>{{ w.walletCode || '-' }}</td>
              <td>{{ w.walletName || '-' }}</td>
              <td>{{ w.balance ?? '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 點數與可兌換獎項 -->
    <section class="grid-2">
      <div class="panel">
        <h2>點數餘額 (pointList)</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>點數代碼</th>
                <th>點數</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="points.length === 0">
                <td colspan="2" class="empty">尚無點數資料</td>
              </tr>
              <tr v-for="(p, idx) in points" :key="`${p.pointCode}-${idx}`">
                <td>{{ p.pointCode }}</td>
                <td>{{ p.point }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <h2>票券結果 (couponList)</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>券號</th>
                <th>起日</th>
                <th>迄日</th>
                <th>面額</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="coupons.length === 0">
                <td colspan="4" class="empty">尚無票券結果</td>
              </tr>
              <tr v-for="(c, idx) in coupons" :key="`${c.couponNo}-${idx}`">
                <td>{{ c.couponNo }}</td>
                <td>{{ c.startDate }}</td>
                <td>{{ c.endDate }}</td>
                <td>{{ c.value }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- 獎項清單（勾選後可執行 redeem / refund） -->
    <section class="panel">
      <h2>獎項清單 (prizeList)</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>選取</th>
              <th>活動代碼</th>
              <th>活動名稱</th>
              <th>獎項代碼</th>
              <th>獎項名稱</th>
              <th>點數代碼</th>
              <th>所需點數</th>
              <th>兌換數量</th>
              <th>金額</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="prizes.length === 0">
              <td colspan="9" class="empty">尚無獎項資料</td>
            </tr>
            <tr v-for="(prize, idx) in prizes" :key="`${prize.prizeCode}-${idx}`">
              <td>
                <input type="checkbox" v-model="selectedIndices" :value="idx" />
              </td>
              <td>{{ prize.activityCode }}</td>
              <td>{{ prize.activityName }}</td>
              <td>{{ prize.prizeCode }}</td>
              <td>{{ prize.prizeName }}</td>
              <td>{{ prize.pointCode }}</td>
              <td>{{ prize.needPoint }}</td>
              <td>{{ prize.redeemableQty }}</td>
              <td>{{ prize.price ?? '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import {
  checkInvoiceNO,
  getUseMock,
  getWallet,
  purchase,
  redeem,
  redeemable,
  refund,
  setUseMock
} from '../api/hiefPayApi.js';

const useMock = ref(getUseMock());
const wallets = ref([]);
const points = ref([]);
const prizes = ref([]);
const coupons = ref([]);
const selectedIndices = ref([0]);

const loading = reactive({
  wallet: false,
  purchase: false,
  redeemable: false,
  redeem: false,
  refund: false,
  checkInvoice: false
});

const form = reactive({
  cardNo: 'M001001',
  creditCard: '4311950000001234',
  deviceId: 'POS01',
  counterId: 'C001',
  invoiceAmt: 1200,
  promoteAmt: 1000,
  creditAmt: 1200,
  invoiceSN: 'SN001',
  invoiceNO: 'AB12345678'
});

const banner = reactive({
  type: 'info',
  message: ''
});

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function getSelectedPrizes() {
  return selectedIndices.value
    .map((idx) => prizes.value[idx])
    .filter(Boolean);
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  handleGetWallet();
  handleRedeemable();
}

async function handleGetWallet() {
  loading.wallet = true;
  try {
    const res = await getWallet({ cardNo: form.cardNo, deviceId: form.deviceId });
    if (res.ok) {
      wallets.value = Array.isArray(res.data) ? res.data : [];
    } else {
      showBanner('error', res.message || '查詢錢包失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '查詢錢包發生例外');
  } finally {
    loading.wallet = false;
  }
}

async function handlePurchase() {
  loading.purchase = true;
  try {
    const res = await purchase({ ...form });
    if (res.ok) {
      showBanner('success', `ChiefPay 購買成功（${res.data?.invoiceNO || form.invoiceNO}）`);
    } else {
      showBanner('error', res.message || 'ChiefPay 購買失敗');
    }
  } catch (err) {
    showBanner('error', err.message || 'ChiefPay 購買發生例外');
  } finally {
    loading.purchase = false;
  }
}

async function handleRedeemable() {
  loading.redeemable = true;
  try {
    const res = await redeemable({ cardNo: form.cardNo, deviceId: form.deviceId });
    if (res.ok) {
      points.value = Array.isArray(res.data?.pointList) ? res.data.pointList : [];
      prizes.value = Array.isArray(res.data?.prizeList) ? res.data.prizeList : [];
      selectedIndices.value = prizes.value.length ? [0] : [];
      showBanner('info', `已載入 ${prizes.value.length} 項可兌換獎項`);
    } else {
      showBanner('error', res.message || '查詢可兌換獎項失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '查詢可兌換獎項發生例外');
  } finally {
    loading.redeemable = false;
  }
}

async function handleRedeem() {
  loading.redeem = true;
  try {
    const chosen = getSelectedPrizes();
    const res = await redeem({
      cardNo: form.cardNo,
      deviceId: form.deviceId,
      prizeList: chosen
    });
    if (res.ok) {
      coupons.value = Array.isArray(res.data?.couponList) ? res.data.couponList : [];
      if (Array.isArray(res.data?.prizeList) && res.data.prizeList.length) {
        prizes.value = res.data.prizeList;
      }
      showBanner('success', `獎項兌換完成（取得 ${coupons.value.length} 張票券）`);
    } else {
      showBanner('error', res.message || '獎項兌換失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '獎項兌換發生例外');
  } finally {
    loading.redeem = false;
  }
}

async function handleRefund() {
  loading.refund = true;
  try {
    const res = await refund({
      cardNo: form.cardNo,
      creditCard: form.creditCard,
      deviceId: form.deviceId,
      invoiceNO: form.invoiceNO,
      prizeList: getSelectedPrizes()
    });
    if (res.ok) {
      showBanner('success', `兌換退回完成（發票：${res.data?.invoiceNo || form.invoiceNO}）`);
    } else {
      showBanner('error', res.message || '兌換退回失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '兌換退回發生例外');
  } finally {
    loading.refund = false;
  }
}

async function handleCheckInvoice() {
  loading.checkInvoice = true;
  try {
    const res = await checkInvoiceNO({
      cardNo: form.cardNo,
      deviceId: form.deviceId,
      invoiceNO: form.invoiceNO
    });
    if (res.ok) {
      points.value = Array.isArray(res.data?.pointList) ? res.data.pointList : points.value;
      prizes.value = Array.isArray(res.data?.prizeList) ? res.data.prizeList : prizes.value;
      showBanner('success', `發票號碼驗證通過（${form.invoiceNO}）`);
    } else {
      showBanner('error', res.message || '發票號碼驗證失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '發票號碼驗證發生例外');
  } finally {
    loading.checkInvoice = false;
  }
}

onMounted(() => {
  handleGetWallet();
  handleRedeemable();
});
</script>

<style scoped>
.hiefpay-dashboard {
  max-width: 1180px;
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
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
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
  gap: 12px;
  margin-bottom: 12px;
}

.panel-header h2 {
  margin: 0;
}

.btn-group,
.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.actions {
  margin-top: 14px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 12px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
  color: #374151;
}

input {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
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

.btn--success {
  background: #0f766e;
  border-color: #0f766e;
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