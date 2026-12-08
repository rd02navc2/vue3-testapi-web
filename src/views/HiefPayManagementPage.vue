<template>
  <div class="hiefpay-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>ChiefPay 錢包、贈獎與點數兌換管理</h2>
          <p class="sub">整合錢包清單、消費贈獎、可兌換查詢、贈品兌換、發票檢核與退貨作業（/Surrounding/rest/hiefpay）</p>
        </div>
        <button type="button" class="btn btn-outline" :disabled="loadingWallet" @click="fetchWallets">
          {{ loadingWallet ? '載入錢包中...' : '重新載入錢包清單' }}
        </button>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <section class="card">
        <div class="tab-bar">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            :class="['tab-btn', { active: activeTab === tab.key }]"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Tab 1: 消費贈獎 (purchase) & 發票檢核 (checkInvoiceNO) -->
        <template v-if="activeTab === 'purchase'">
          <form class="form-grid" @submit.prevent="handlePurchase">
            <div class="field">
              <label>會員卡號 (cardNo) *</label>
              <input v-model.trim="purchaseForm.cardNo" type="text" required placeholder="請輸入會員卡號" />
            </div>
            <div class="field">
              <label>信用卡卡號 / 末碼 (creditCard)</label>
              <input v-model.trim="purchaseForm.creditCard" type="text" placeholder="選填" />
            </div>
            <div class="field">
              <label>POS 機號 (deviceId) *</label>
              <input v-model.trim="purchaseForm.deviceId" type="text" required placeholder="例如：POS01" />
            </div>
            <div class="field">
              <label>專櫃代號 (counterId) *</label>
              <input v-model.trim="purchaseForm.counterId" type="text" required placeholder="例如：1001" />
            </div>
            <div class="field">
              <label>發票號碼 (invoiceNO) *</label>
              <input v-model.trim="purchaseForm.invoiceNO" type="text" required placeholder="例如：AB12345678" />
            </div>
            <div class="field">
              <label>交易序號 (invoiceSN) *</label>
              <input v-model.trim="purchaseForm.invoiceSN" type="text" required placeholder="例如：0001" />
            </div>
            <div class="field">
              <label>發票總金額 (invoiceAmt) *</label>
              <input v-model.number="purchaseForm.invoiceAmt" type="number" min="0" step="1" required />
            </div>
            <div class="field">
              <label>促銷累計金額 (promoteAmt) *</label>
              <input v-model.number="purchaseForm.promoteAmt" type="number" min="0" step="1" required />
            </div>
            <div class="field">
              <label>信用卡刷卡金額 (creditAmt)</label>
              <input v-model.number="purchaseForm.creditAmt" type="number" min="0" step="1" />
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="submitting">
                {{ submitting ? '送出中...' : '執行消費贈獎 (purchase)' }}
              </button>
              <button type="button" class="btn btn-secondary" :disabled="submitting" @click="handleCheckInvoice">
                檢核發票資格 (checkInvoiceNO)
              </button>
              <button type="button" class="btn btn-outline" @click="resetPurchaseForm">
                重設欄位
              </button>
            </div>
          </form>

          <div v-if="checkResult" class="mt-16">
            <h3 class="section-title">發票檢核結果（點數與符合活動贈品）</h3>
            <div class="two-col">
              <div>
                <h4 class="mini-title">點數明細 (pointList)</h4>
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>點數代碼 (pointCode)</th>
                      <th>點數 (point)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="!checkResult.pointList?.length">
                      <td colspan="2" class="empty-td">無點數資料</td>
                    </tr>
                    <tr v-for="(p, idx) in checkResult.pointList" :key="idx">
                      <td class="mono">{{ p.pointCode }}</td>
                      <td class="num">{{ formatNum(p.point) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div>
                <h4 class="mini-title">贈品明細 (prizeList)</h4>
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>活動代碼 / 名稱</th>
                      <th>贈品代碼 / 名稱</th>
                      <th>所需點數</th>
                      <th>可兌換數量</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="!checkResult.prizeList?.length">
                      <td colspan="4" class="empty-td">無符合贈品資料</td>
                    </tr>
                    <tr v-for="(pr, idx) in checkResult.prizeList" :key="idx">
                      <td>{{ pr.activityCode }} {{ pr.activityName }}</td>
                      <td>{{ pr.prizeCode }} {{ pr.prizeName }}</td>
                      <td class="num">{{ formatNum(pr.needPoint) }}</td>
                      <td class="num">{{ formatNum(pr.redeemableQty) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </template>

        <!-- Tab 2: 可兌換查詢與兌換 (redeemable / redeem) -->
        <template v-else-if="activeTab === 'redeem'">
          <div class="toolbar">
            <div class="field">
              <label>會員卡號 (cardNo) *</label>
              <input v-model.trim="redeemQuery.cardNo" type="text" placeholder="請輸入會員卡號" />
            </div>
            <div class="field">
              <label>裝置代號 (deviceId)</label>
              <input v-model.trim="redeemQuery.deviceId" type="text" placeholder="例如：APP" />
            </div>
            <div class="actions">
              <button type="button" class="btn btn-primary" :disabled="submitting" @click="handleQueryRedeemable">
                {{ submitting ? '查詢中...' : '查詢可兌換項目 (redeemable)' }}
              </button>
              <button
                type="button"
                class="btn btn-success"
                :disabled="submitting || selectedPrizes.length === 0"
                @click="handleRedeemSubmit"
              >
                執行兌換已勾選項目 ({{ selectedPrizes.length }})
              </button>
            </div>
          </div>

          <div v-if="redeemableData.pointList.length > 0" class="kpi-strip mt-16">
            <div v-for="(pt, idx) in redeemableData.pointList" :key="idx" class="kpi-box">
              <span class="kpi-label">點數帳戶：{{ pt.pointCode }}</span>
              <strong class="kpi-val">{{ formatNum(pt.point) }} 點</strong>
            </div>
          </div>

          <div class="table-wrap mt-16">
            <table class="data-table">
              <thead>
                <tr>
                  <th>選取</th>
                  <th>活動代碼</th>
                  <th>活動名稱</th>
                  <th>贈品代碼</th>
                  <th>贈品名稱</th>
                  <th>類型</th>
                  <th>點數別</th>
                  <th>單件點數</th>
                  <th>可兌數量</th>
                  <th>本次兌換數</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="redeemableData.prizeList.length === 0">
                  <td colspan="10" class="empty-td">尚無可兌換贈品，請先輸入卡號查詢</td>
                </tr>
                <tr v-for="(item, idx) in redeemableData.prizeList" :key="`${item.activityCode}-${item.prizeCode}-${idx}`">
                  <td>
                    <input v-model="item._selected" type="checkbox" :disabled="Number(item.redeemableQty) <= 0" />
                  </td>
                  <td class="mono">{{ item.activityCode }}</td>
                  <td>{{ item.activityName }}</td>
                  <td class="mono">{{ item.prizeCode }}</td>
                  <td>{{ item.prizeName }}</td>
                  <td>{{ item.prizeType }}</td>
                  <td class="mono">{{ item.pointCode }}</td>
                  <td class="num">{{ formatNum(item.needPoint) }}</td>
                  <td class="num">{{ formatNum(item.redeemableQty) }}</td>
                  <td>
                    <input
                      v-model.number="item._redeemQty"
                      type="number"
                      min="1"
                      :max="Math.max(1, Number(item.redeemableQty || 1))"
                      class="qty-input"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="redeemReceipt" class="mt-16 sub-card">
            <h3 class="section-title">兌換完成憑證明細</h3>
            <table class="data-table">
              <thead>
                <tr>
                  <th>券號 (couponNo)</th>
                  <th>面額 (value)</th>
                  <th>生效起日 (startDate)</th>
                  <th>有效迄日 (endDate)</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!redeemReceipt.couponList?.length">
                  <td colspan="4" class="empty-td">無實體/電子券號產生</td>
                </tr>
                <tr v-for="(c, idx) in redeemReceipt.couponList" :key="idx">
                  <td class="mono">{{ c.couponNo }}</td>
                  <td class="num">{{ formatNum(c.value) }}</td>
                  <td class="mono">{{ c.startDate }}</td>
                  <td class="mono">{{ c.endDate }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 3: 贈獎 / 兌換退貨 (refund) -->
        <template v-else-if="activeTab === 'refund'">
          <form @submit.prevent="handleRefundSubmit">
            <div class="form-grid">
              <div class="field">
                <label>會員卡號 (cardNo) *</label>
                <input v-model.trim="refundForm.cardNo" type="text" required />
              </div>
              <div class="field">
                <label>信用卡資訊 (creditCard)</label>
                <input v-model.trim="refundForm.creditCard" type="text" placeholder="選填" />
              </div>
              <div class="field">
                <label>POS 機號 (deviceId) *</label>
                <input v-model.trim="refundForm.deviceId" type="text" required />
              </div>
              <div class="field">
                <label>原發票號碼 (invoiceNO) *</label>
                <input v-model.trim="refundForm.invoiceNO" type="text" required />
              </div>
            </div>

            <div class="mt-16">
              <div class="row-between">
                <h3 class="section-title">退貨沖銷贈品／券號明細 (prizeList)</h3>
                <button type="button" class="btn btn-sm btn-outline" @click="addRefundPrizeRow">
                  + 新增明細列
                </button>
              </div>
              <div class="table-wrap mt-8">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>活動代碼 (activityCode)</th>
                      <th>贈品代碼 (prizeCode)</th>
                      <th>贈品類型 (prizeType)</th>
                      <th>數量 (redeemableQty)</th>
                      <th>金額 (price)</th>
                      <th>券號 (couponNo)</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, idx) in refundForm.prizeList" :key="idx">
                      <td><input v-model.trim="row.activityCode" type="text" class="cell-input" required /></td>
                      <td><input v-model.trim="row.prizeCode" type="text" class="cell-input" required /></td>
                      <td><input v-model.trim="row.prizeType" type="text" class="cell-input" placeholder="如 C/P" /></td>
                      <td><input v-model.number="row.redeemableQty" type="number" min="1" class="qty-input" required /></td>
                      <td><input v-model.number="row.price" type="number" min="0" class="qty-input" /></td>
                      <td><input v-model.trim="row.couponNo" type="text" class="cell-input" /></td>
                      <td>
                        <button
                          type="button"
                          class="btn btn-sm btn-danger"
                          :disabled="refundForm.prizeList.length <= 1"
                          @click="removeRefundPrizeRow(idx)"
                        >
                          刪除
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="actions mt-16">
              <button type="submit" class="btn btn-danger" :disabled="submitting">
                {{ submitting ? '退貨處理中...' : '確認執行退貨沖銷 (refund)' }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 4: 錢包清單 (getWallet) -->
        <template v-else>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr v-if="walletColumns.length > 0">
                  <th v-for="col in walletColumns" :key="col">{{ col }}</th>
                </tr>
                <tr v-else>
                  <th>錢包資料</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="walletList.length === 0">
                  <td :colspan="Math.max(1, walletColumns.length)" class="empty-td">
                    {{ loadingWallet ? '載入中...' : '目前無錢包設定資料' }}
                  </td>
                </tr>
                <tr v-for="(w, idx) in walletList" :key="idx">
                  <td v-for="col in walletColumns" :key="col">{{ w[col] ?? '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { hiefPayApi } from '@/api/hiefPayApi';

const tabs = [
  { key: 'purchase', label: '消費贈獎與發票檢核' },
  { key: 'redeem', label: '可兌換查詢與兌換' },
  { key: 'refund', label: '贈獎／兌換退貨' },
  { key: 'wallet', label: '錢包清單' },
];

const activeTab = ref('purchase');
const submitting = ref(false);
const loadingWallet = ref(false);

const alert = reactive({
  isError: false,
  message: '',
});

function notify(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function formatNum(v) {
  if (v === null || v === undefined || v === '') return '-';
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  return n.toLocaleString('zh-TW', { maximumFractionDigits: 2 });
}

// --- Tab 1: Purchase & CheckInvoiceNO ---
const purchaseForm = reactive({
  cardNo: '',
  creditCard: '',
  deviceId: 'POS01',
  counterId: '',
  invoiceNO: '',
  invoiceSN: '',
  invoiceAmt: 0,
  promoteAmt: 0,
  creditAmt: 0,
});
const checkResult = ref(null);

function resetPurchaseForm() {
  purchaseForm.cardNo = '';
  purchaseForm.creditCard = '';
  purchaseForm.counterId = '';
  purchaseForm.invoiceNO = '';
  purchaseForm.invoiceSN = '';
  purchaseForm.invoiceAmt = 0;
  purchaseForm.promoteAmt = 0;
  purchaseForm.creditAmt = 0;
  checkResult.value = null;
}

async function handlePurchase() {
  submitting.value = true;
  notify(false, '');
  try {
    await hiefPayApi.purchase({ ...purchaseForm });
    notify(false, `發票 ${purchaseForm.invoiceNO} ChiefPay 贈獎處理完成`);
  } catch (err) {
    notify(true, `消費贈獎失敗：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

async function handleCheckInvoice() {
  if (!purchaseForm.cardNo) {
    notify(true, '請先輸入會員卡號 (cardNo)');
    return;
  }
  submitting.value = true;
  notify(false, '');
  try {
    checkResult.value = await hiefPayApi.checkInvoiceNO({
      cardNo: purchaseForm.cardNo,
      deviceId: purchaseForm.deviceId || 'APP',
      invoiceNO: purchaseForm.invoiceNO,
    });
    notify(false, '發票贈獎／兌換資格查詢完成');
  } catch (err) {
    checkResult.value = null;
    notify(true, `發票檢核失敗：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

// --- Tab 2: Redeemable & Redeem ---
const redeemQuery = reactive({
  cardNo: '',
  deviceId: 'APP',
});
const redeemableData = reactive({
  pointList: [],
  prizeList: [],
});
const redeemReceipt = ref(null);

const selectedPrizes = computed(() =>
  redeemableData.prizeList.filter((item) => item._selected && Number(item._redeemQty) > 0)
);

async function handleQueryRedeemable() {
  if (!redeemQuery.cardNo) {
    notify(true, '請輸入會員卡號 (cardNo)');
    return;
  }
  submitting.value = true;
  notify(false, '');
  redeemReceipt.value = null;
  try {
    const res = await hiefPayApi.redeemable({
      cardNo: redeemQuery.cardNo,
      deviceId: redeemQuery.deviceId || 'APP',
    });
    redeemableData.pointList = res?.pointList || [];
    redeemableData.prizeList = (res?.prizeList || []).map((p) => ({
      ...p,
      _selected: false,
      _redeemQty: 1,
    }));
    notify(false, `已載入會員 ${redeemQuery.cardNo} 可兌換點數與贈品清單`);
  } catch (err) {
    redeemableData.pointList = [];
    redeemableData.prizeList = [];
    notify(true, `查詢可兌換項目失敗：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

async function handleRedeemSubmit() {
  if (selectedPrizes.value.length === 0) return;
  submitting.value = true;
  notify(false, '');
  try {
    const prizePayload = selectedPrizes.value.map((p) => ({
      activityCode: p.activityCode,
      activityName: p.activityName,
      prizeCode: p.prizeCode,
      prizeName: p.prizeName,
      prizeType: p.prizeType,
      pointCode: p.pointCode,
      needPoint: p.needPoint,
      redeemableQty: Number(p._redeemQty),
    }));
    redeemReceipt.value = await hiefPayApi.redeem({
      cardNo: redeemQuery.cardNo,
      deviceId: redeemQuery.deviceId || 'APP',
      prizeList: prizePayload,
    });
    notify(false, '贈品／票券兌換成功');
    await handleQueryRedeemable();
  } catch (err) {
    notify(true, `兌換失敗：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

// --- Tab 3: Refund ---
const refundForm = reactive({
  cardNo: '',
  creditCard: '',
  deviceId: 'POS01',
  invoiceNO: '',
  prizeList: [
    {
      activityCode: '',
      prizeCode: '',
      prizeType: '',
      redeemableQty: 1,
      price: 0,
      couponNo: '',
    },
  ],
});

function addRefundPrizeRow() {
  refundForm.prizeList.push({
    activityCode: '',
    prizeCode: '',
    prizeType: '',
    redeemableQty: 1,
    price: 0,
    couponNo: '',
  });
}

function removeRefundPrizeRow(idx) {
  if (refundForm.prizeList.length > 1) {
    refundForm.prizeList.splice(idx, 1);
  }
}

async function handleRefundSubmit() {
  submitting.value = true;
  notify(false, '');
  try {
    const res = await hiefPayApi.refund({
      cardNo: refundForm.cardNo,
      creditCard: refundForm.creditCard,
      deviceId: refundForm.deviceId,
      invoiceNO: refundForm.invoiceNO,
      prizeList: refundForm.prizeList,
    });
    notify(false, `發票 ${res?.invoiceNo || refundForm.invoiceNO} 退貨沖銷完成`);
  } catch (err) {
    notify(true, `退貨處理失敗：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

// --- Tab 4: Wallet ---
const walletList = ref([]);
const walletColumns = computed(() => {
  if (!walletList.value.length) return [];
  return Object.keys(walletList.value[0]);
});

async function fetchWallets() {
  loadingWallet.value = true;
  try {
    walletList.value = await hiefPayApi.getWallet({});
  } catch (err) {
    notify(true, `讀取錢包清單失敗：${err.message}`);
  } finally {
    loadingWallet.value = false;
  }
}

function switchTab(key) {
  activeTab.value = key;
  notify(false, '');
  if (key === 'wallet' && walletList.value.length === 0) {
    fetchWallets();
  }
}

onMounted(() => {
  fetchWallets();
});
</script>

<style scoped>
.hiefpay-page {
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
.alert-ok {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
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
.tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
}
.tab-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  color: #374151;
  border-radius: 6px;
  padding: 7px 14px;
  font-size: 13px;
  cursor: pointer;
}
.tab-btn.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 14px;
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
  min-width: 180px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input,
.cell-input,
.qty-input {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.cell-input {
  width: 120px;
}
.qty-input {
  width: 78px;
  text-align: right;
}
.form-actions,
.actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.row-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.mini-title {
  margin: 0 0 8px;
  font-size: 13px;
  color: #4b5563;
}
.mt-8 {
  margin-top: 8px;
}
.mt-16 {
  margin-top: 16px;
}
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.kpi-box {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.kpi-label {
  font-size: 12px;
  color: #6b7280;
}
.kpi-val {
  font-size: 18px;
}
.two-col {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(460px, 1fr));
  gap: 16px;
  margin-top: 10px;
}
.sub-card {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 14px;
  background: #fcfcfd;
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
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
  white-space: nowrap;
}
.num {
  text-align: right !important;
  font-variant-numeric: tabular-nums;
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
.btn-sm {
  padding: 4px 9px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-secondary {
  background: #4f46e5;
  color: #fff;
}
.btn-success {
  background: #059669;
  color: #fff;
}
.btn-danger {
  background: #dc2626;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>