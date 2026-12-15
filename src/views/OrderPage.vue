<template>
  <div class="order-page">
    <div class="order-container">
      <!-- 頁首 -->
      <header class="page-header">
        <div>
          <h1 class="page-title">訂單與未付款查詢儀表板</h1>
          <p class="page-sub">
            查詢各平台訂單、未付款訂單及樂天未付款清單，並支援檢視單筆訂單明細（/Yahoo/rest/Order）
          </p>
        </div>
        <div class="header-actions">
          <button
            type="button"
            :class="['btn', useMock ? 'btn-mock-on' : 'btn-outline']"
            @click="useMock = !useMock; executeQuery()"
          >
            Mock 假資料：{{ useMock ? '開啟中' : '已關閉' }}
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="loading || rows.length === 0"
            @click="exportCsv"
          >
            匯出 CSV
          </button>
          <button
            type="button"
            @click="resetCurrentMode"
            :disabled="loading"
            class="btn btn-outline"
          >
            重設條件
          </button>
          <button
            type="button"
            @click="executeQuery"
            :disabled="loading"
            class="btn btn-dark"
          >
            {{ loading ? '查詢中...' : '重新查詢' }}
          </button>
        </div>
      </header>

      <!-- 模式切換列 -->
      <nav class="card mode-bar" aria-label="查詢模式">
        <button
          v-for="m in modes"
          :key="m.key"
          type="button"
          :class="['mode-btn', { active: activeMode === m.key }]"
          @click="switchMode(m.key)"
        >
          {{ m.label }}
        </button>
      </nav>

      <!-- 訊息提示列 -->
      <div
        v-if="alert.message"
        :class="['alert', alert.type === 'success' ? 'alert-ok' : 'alert-err']"
        role="alert"
      >
        <span>{{ alert.message }}</span>
        <button type="button" @click="alert.message = ''" class="alert-close">
          關閉
        </button>
      </div>

      <!-- 查詢條件區：模式 1（訂單查詢） -->
      <section v-if="activeMode === 'order'" class="card filter-card">
        <form @submit.prevent="executeQuery" class="filter-grid">
          <div class="field">
            <label for="ord-platform">平台別</label>
            <select
              id="ord-platform"
              v-model="orderQuery.platform"
              class="input-control"
            >
              <option value="Yahoo">Yahoo</option>
              <option value="Rakuten">Rakuten</option>
              <option value="PChome">PChome</option>
              <option value="momo">momo</option>
            </select>
          </div>

          <div class="field">
            <label for="ord-s-date">起始日期 (sale_s_date)</label>
            <input
              id="ord-s-date"
              v-model="orderQuery.sale_s_date"
              type="date"
              class="input-control"
            />
          </div>

          <div class="field">
            <label for="ord-e-date">結束日期 (sale_e_date)</label>
            <input
              id="ord-e-date"
              v-model="orderQuery.sale_e_date"
              type="date"
              class="input-control"
            />
          </div>

          <div class="field">
            <label for="ord-status">訂單狀態 (status_id)</label>
            <select
              id="ord-status"
              v-model="orderQuery.status_id"
              class="input-control"
            >
              <option value="">全部狀態</option>
              <option value="0">NEW (0)</option>
              <option value="1">CANCEL (1)</option>
              <option value="2">SHIPPED (2)</option>
            </select>
          </div>

          <div class="field">
            <label for="ord-id">訂單編號 (search_orderid)</label>
            <input
              id="ord-id"
              v-model.trim="orderQuery.search_orderid"
              type="text"
              placeholder="輸入訂單編號"
              class="input-control"
            />
          </div>

          <div class="field">
            <label for="ord-prod-id">客製商品編號 (search_mcproductid)</label>
            <input
              id="ord-prod-id"
              v-model.trim="orderQuery.search_mcproductid"
              type="text"
              placeholder="輸入商品編號"
              class="input-control"
            />
          </div>

          <div class="filter-actions">
            <button type="submit" :disabled="loading" class="btn btn-primary">
              {{ loading ? '查詢中...' : '查詢訂單' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 查詢條件區：模式 2 / 3（未付款訂單 / 樂天未付款） -->
      <section v-else class="card filter-card">
        <form @submit.prevent="executeQuery" class="filter-grid">
          <div class="field">
            <label for="np-s-date">起始日期 (sale_s_date)</label>
            <input
              id="np-s-date"
              v-model="nonPayQuery.sale_s_date"
              type="date"
              class="input-control"
            />
          </div>

          <div class="field">
            <label for="np-e-date">結束日期 (sale_e_date)</label>
            <input
              id="np-e-date"
              v-model="nonPayQuery.sale_e_date"
              type="date"
              class="input-control"
            />
          </div>

          <div class="field">
            <label for="np-skey">商品關鍵字 (sKey)</label>
            <input
              id="np-skey"
              v-model.trim="nonPayQuery.sKey"
              type="text"
              placeholder="商品編號或名稱關鍵字"
              class="input-control"
            />
          </div>

          <div class="filter-actions">
            <button type="submit" :disabled="loading" class="btn btn-primary">
              {{ loading ? '查詢中...' : '查詢未付款' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 摘要統計列 -->
      <section class="summary-grid" aria-label="查詢統計">
        <div class="summary-card">
          <span class="summary-label">查詢筆數</span>
          <strong class="summary-val">{{ rows.length }}</strong>
          <span class="summary-sub">毛利率：{{ grossMarginText }}</span>
        </div>
        <div class="summary-card">
          <span class="summary-label">商品總數量</span>
          <strong class="summary-val">{{ formatNumber(totalAmount) }}</strong>
          <span class="summary-sub">平均單價：{{ avgUnitPriceText }}</span>
        </div>
        <div class="summary-card">
          <span class="summary-label">小計總額</span>
          <strong class="summary-val">${{ formatNumber(totalSubtotal) }}</strong>
          <span class="summary-sub">預估毛利：${{ formatNumber(totalSubtotal - totalCostPrice) }}</span>
        </div>
        <div class="summary-card">
          <span class="summary-label">成本總額</span>
          <strong class="summary-val">${{ formatNumber(totalCostPrice) }}</strong>
          <span class="summary-sub">小計 ÷ 成本：{{ costRatioText }}</span>
        </div>
      </section>

      <!-- 列表區：訂單查詢 -->
      <section v-if="activeMode === 'order'" class="card list-card">
        <div class="section-top">
          <div class="title-group">
            <h2 class="section-title">訂單清單（{{ orderQuery.platform }}）</h2>
            <span class="record-count">共 {{ rows.length }} 筆</span>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="idx-col">#</th>
                <th>交易序號</th>
                <th>訂單編號</th>
                <th>訂單狀態</th>
                <th>轉檔時間</th>
                <th>商品編號</th>
                <th>客製商品編號</th>
                <th>商品名稱</th>
                <th class="num-col">數量</th>
                <th class="num-col">小計</th>
                <th class="num-col">成本</th>
                <th>入帳日</th>
                <th class="center-col">明細</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="13" class="empty-cell">訂單資料載入中...</td>
              </tr>
              <tr v-else-if="rows.length === 0">
                <td colspan="13" class="empty-cell">查無符合條件的訂單資料</td>
              </tr>
              <tr
                v-else
                v-for="(item, idx) in rows"
                :key="item.id || idx"
                class="data-row"
              >
                <td class="idx-col text-muted">{{ idx + 1 }}</td>
                <td class="mono">{{ item.transaction_id || '-' }}</td>
                <td class="mono code-cell">{{ item.order_id || '-' }}</td>
                <td>
                  <span class="status-tag">{{ item.order_status || '-' }}</span>
                </td>
                <td class="mono">{{ item.TransferDate || '-' }}</td>
                <td class="mono">{{ item.ProductId || '-' }}</td>
                <td class="mono">{{ item.CustomizedProductId || '-' }}</td>
                <td class="name-cell">{{ item.ProductName || '-' }}</td>
                <td class="num-col num-val">{{ formatNumber(item.Amount) }}</td>
                <td class="num-col num-val subtotal-val">{{ formatNumber(item.Subtotal) }}</td>
                <td class="num-col num-val">{{ formatNumber(item.CostPrice) }}</td>
                <td class="mono">{{ item.EntryAccountDate || '-' }}</td>
                <td class="center-col">
                  <button
                    type="button"
                    @click="openOrderDetail(item)"
                    class="btn-detail"
                  >
                    查看明細
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 列表區：未付款訂單 / 樂天未付款 -->
      <section v-else class="card list-card">
        <div class="section-top">
          <div class="title-group">
            <h2 class="section-title">
              {{ activeMode === 'rakutenNonPay' ? '樂天未付款訂單清單' : '未付款訂單清單' }}
            </h2>
            <span class="record-count">共 {{ rows.length }} 筆</span>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="idx-col">#</th>
                <th>公司別</th>
                <th>交易序號</th>
                <th>訂單編號</th>
                <th>訂單日期</th>
                <th>買家姓名</th>
                <th>付款方式</th>
                <th>狀態說明</th>
                <th>商品編號</th>
                <th>商品名稱</th>
                <th class="num-col">數量</th>
                <th class="num-col">小計</th>
                <th class="num-col">成本</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="13" class="empty-cell">未付款資料載入中...</td>
              </tr>
              <tr v-else-if="rows.length === 0">
                <td colspan="13" class="empty-cell">查無未付款訂單資料</td>
              </tr>
              <tr
                v-else
                v-for="(item, idx) in rows"
                :key="item.id || idx"
                class="data-row"
              >
                <td class="idx-col text-muted">{{ idx + 1 }}</td>
                <td class="mono">{{ item.c_name || item.c_no || '-' }}</td>
                <td class="mono">{{ item.transaction_id || '-' }}</td>
                <td class="mono code-cell">{{ item.order_id || '-' }}</td>
                <td class="mono">{{ item.order_date || '-' }}</td>
                <td>{{ item.BuyerName || '-' }}</td>
                <td>{{ item.pay_type || '-' }}</td>
                <td>
                  <span class="status-tag status-warn">{{ item.OrderStatusDesc || '未付款' }}</span>
                </td>
                <td class="mono">{{ item.ProductId || '-' }}</td>
                <td class="name-cell">{{ item.ProductName || '-' }}</td>
                <td class="num-col num-val">{{ formatNumber(item.Amount) }}</td>
                <td class="num-col num-val subtotal-val">{{ formatNumber(item.Subtotal) }}</td>
                <td class="num-col num-val">{{ formatNumber(item.CostPrice) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 單筆訂單明細 Modal -->
      <div
        v-if="detailModal.open"
        class="modal-backdrop"
        @click.self="closeDetailModal"
      >
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-label="訂單明細">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">
                訂單明細 — {{ detailModal.orderId || '-' }}
              </h3>
              <p class="modal-sub">
                平台：{{ detailModal.platform }} ｜ 交易序號：{{ detailModal.transactionId || '-' }}
              </p>
            </div>
            <button type="button" @click="closeDetailModal" class="modal-close">
              ✕
            </button>
          </div>

          <div class="modal-body">
            <div v-if="detailModal.loading" class="empty-cell">明細載入中...</div>
            <div v-else-if="detailModal.error" class="alert alert-err">
              {{ detailModal.error }}
            </div>
            <template v-else>
              <div class="info-grid">
                <div class="info-box">
                  <h4 class="info-title">買家與付款資訊</h4>
                  <p><strong>買家姓名：</strong>{{ detailModal.buyer.BuyerName || '-' }}</p>
                  <p><strong>買家電話：</strong>{{ detailModal.buyer.BuyerPhone || '-' }}</p>
                  <p><strong>付款方式：</strong>{{ detailModal.buyer.pay_type || '-' }}</p>
                  <p><strong>訂單備註：</strong>{{ detailModal.buyer.TransactionRemark || '-' }}</p>
                </div>
                <div class="info-box">
                  <h4 class="info-title">收件人資訊</h4>
                  <p><strong>收件人：</strong>{{ detailModal.receiver.ReceiverName || '-' }}</p>
                  <p><strong>市話：</strong>{{ detailModal.receiver.ReceiverPhone || '-' }}</p>
                  <p><strong>手機：</strong>{{ detailModal.receiver.ReceiverMobile || '-' }}</p>
                  <p><strong>地址：</strong>{{ detailModal.receiver.ReceiverAddress || '-' }}</p>
                </div>
              </div>

              <h4 class="info-title mt-14">商品明細（{{ detailModal.products.length }} 筆）</h4>
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>商品編號</th>
                      <th>客製商品編號</th>
                      <th>商品名稱</th>
                      <th>規格</th>
                      <th class="num-col">數量</th>
                      <th class="num-col">小計</th>
                      <th class="num-col">成本</th>
                      <th>配送單號</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="detailModal.products.length === 0">
                      <td colspan="8" class="empty-cell">無商品明細資料</td>
                    </tr>
                    <tr
                      v-for="prod in detailModal.products"
                      :key="prod.id"
                      class="data-row"
                    >
                      <td class="mono">{{ prod.ProductId || '-' }}</td>
                      <td class="mono">{{ prod.CustomizedProductId || '-' }}</td>
                      <td>{{ prod.ProductName || '-' }}</td>
                      <td>{{ prod.Spec || '-' }}</td>
                      <td class="num-col num-val">{{ formatNumber(prod.Amount) }}</td>
                      <td class="num-col num-val subtotal-val">{{ formatNumber(prod.Subtotal) }}</td>
                      <td class="num-col num-val">{{ formatNumber(prod.CostPrice) }}</td>
                      <td class="mono">{{ prod.OrderShippingId || '-' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
          </div>

          <div class="modal-footer">
            <button type="button" @click="closeDetailModal" class="btn btn-outline">
              關閉
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import {
  getMonthStartIsoDate,
  getTodayIsoDate,
  orderApi,
} from '@/api/orderApi';

const modes = [
  { key: 'order', label: '訂單查詢' },
  { key: 'nonPay', label: '未付款訂單' },
  { key: 'rakutenNonPay', label: '樂天未付款' },
];

const activeMode = ref('order');
const loading = ref(false);
const useMock = ref(true); // 預設開啟 Mock 假資料方便測試，接通後端可改為 false 或點頁首按鈕切換
const rows = ref([]);

const alert = reactive({
  type: 'success',
  message: '',
});

const orderQuery = reactive({
  platform: 'Yahoo',
  sale_s_date: getMonthStartIsoDate(),
  sale_e_date: getTodayIsoDate(),
  status_id: '',
  search_orderid: '',
  search_mcproductid: '',
});

const nonPayQuery = reactive({
  sale_s_date: getMonthStartIsoDate(),
  sale_e_date: getTodayIsoDate(),
  sKey: '',
});

const detailModal = reactive({
  open: false,
  loading: false,
  error: '',
  platform: 'Yahoo',
  transactionId: '',
  orderId: '',
  buyer: {
    BuyerName: '',
    BuyerPhone: '',
    pay_type: '',
    TransactionRemark: '',
  },
  receiver: {
    ReceiverName: '',
    ReceiverPhone: '',
    ReceiverMobile: '',
    ReceiverAddress: '',
  },
  products: [],
});

const totalAmount = computed(() =>
  rows.value.reduce((sum, item) => sum + (Number(item.Amount) || 0), 0)
);

const totalSubtotal = computed(() =>
  rows.value.reduce((sum, item) => sum + (Number(item.Subtotal) || 0), 0)
);

const totalCostPrice = computed(() =>
  rows.value.reduce((sum, item) => sum + (Number(item.CostPrice) || 0), 0)
);

const grossMarginText = computed(() => {
  if (totalSubtotal.value <= 0) return '-';
  const margin = ((totalSubtotal.value - totalCostPrice.value) / totalSubtotal.value) * 100;
  return `${margin.toFixed(1)}%`;
});

const avgUnitPriceText = computed(() => {
  if (totalAmount.value <= 0) return '-';
  return `$${Math.round(totalSubtotal.value / totalAmount.value).toLocaleString('zh-TW')}`;
});

const costRatioText = computed(() => {
  if (totalCostPrice.value <= 0) return '-';
  return `${(totalSubtotal.value / totalCostPrice.value).toFixed(2)}x`;
});

function escapeCsvCell(val) {
  const text = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportCsv() {
  if (rows.value.length === 0) return;
  const headers =
    activeMode.value === 'order'
      ? ['transaction_id', 'order_id', 'order_status', 'TransferDate', 'ProductId', 'CustomizedProductId', 'ProductName', 'Amount', 'Subtotal', 'CostPrice', 'EntryAccountDate']
      : ['c_name', 'transaction_id', 'order_id', 'order_date', 'BuyerName', 'pay_type', 'OrderStatusDesc', 'ProductId', 'ProductName', 'Amount', 'Subtotal', 'CostPrice'];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.value.map((r) => headers.map((col) => escapeCsvCell(r?.[col])).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `order_${activeMode.value}_${getTodayIsoDate().replace(/-/g, '')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function showAlert(type, message) {
  alert.type = type;
  alert.message = message;
}

function formatNumber(val) {
  if (val === null || val === undefined || val === '') return '0';
  const num = Number(val);
  return Number.isNaN(num) ? String(val) : num.toLocaleString('zh-TW');
}

function switchMode(modeKey) {
  if (activeMode.value === modeKey) return;
  activeMode.value = modeKey;
  rows.value = [];
  alert.message = '';
  executeQuery();
}

function resetCurrentMode() {
  if (activeMode.value === 'order') {
    orderQuery.platform = 'Yahoo';
    orderQuery.sale_s_date = getMonthStartIsoDate();
    orderQuery.sale_e_date = getTodayIsoDate();
    orderQuery.status_id = '';
    orderQuery.search_orderid = '';
    orderQuery.search_mcproductid = '';
  } else {
    nonPayQuery.sale_s_date = getMonthStartIsoDate();
    nonPayQuery.sale_e_date = getTodayIsoDate();
    nonPayQuery.sKey = '';
  }
  executeQuery();
}

async function executeQuery() {
  loading.value = true;
  alert.message = '';
  try {
    if (activeMode.value === 'order') {
      if (
        orderQuery.sale_s_date &&
        orderQuery.sale_e_date &&
        orderQuery.sale_s_date > orderQuery.sale_e_date
      ) {
        throw new Error('起始日期不可晚於結束日期');
      }
      rows.value = await orderApi.getOrder({ ...orderQuery, useMock: useMock.value });
    } else if (activeMode.value === 'rakutenNonPay') {
      rows.value = await orderApi.getRakutenNonPayment({ ...nonPayQuery, useMock: useMock.value });
    } else {
      rows.value = await orderApi.getNonPayment({ ...nonPayQuery, useMock: useMock.value });
    }
  } catch (err) {
    rows.value = [];
    showAlert('error', err?.message || '查詢訂單發生例外');
  } finally {
    loading.value = false;
  }
}

async function openOrderDetail(item) {
  detailModal.open = true;
  detailModal.loading = true;
  detailModal.error = '';
  detailModal.platform = item.platform || orderQuery.platform || 'Yahoo';
  detailModal.transactionId = item.transaction_id || '';
  detailModal.orderId = item.order_id || '';
  detailModal.products = [];

  try {
    const detail = await orderApi.getOrderDetail({
      platform: detailModal.platform,
      transaction_id: detailModal.transactionId,
      order_id: detailModal.orderId,
      useMock: useMock.value,
    });
    detailModal.buyer = detail.buyer;
    detailModal.receiver = detail.receiver;
    detailModal.products = detail.products;
  } catch (err) {
    detailModal.error = err?.message || '載入訂單明細失敗';
  } finally {
    detailModal.loading = false;
  }
}

function closeDetailModal() {
  detailModal.open = false;
  detailModal.error = '';
}

onMounted(() => {
  executeQuery();
});
</script>

<style scoped>
.order-page {
  min-height: 100vh;
  padding: 20px;
  background: #f4f6f9;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  box-sizing: border-box;
}

.order-page *,
.order-page *::before,
.order-page *::after {
  box-sizing: border-box;
}

.order-container {
  max-width: 1440px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  background: #ffffff;
  padding: 18px 22px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.page-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.card {
  background: #ffffff;
  padding: 18px 20px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.mode-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 16px;
}

.mode-btn {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  border-radius: 7px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.mode-btn:hover {
  background: #eff6ff;
  border-color: #93c5fd;
  color: #1d4ed8;
}

.mode-btn.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
}

.alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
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

.alert-close {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 12px;
  text-decoration: underline;
  cursor: pointer;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
  gap: 12px;
  align-items: end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.input-control {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  padding: 8px 11px;
  font-size: 14px;
  color: #111827;
  background: #ffffff;
}

.input-control:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
}

.summary-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-left: 4px solid #2563eb;
  border-radius: 10px;
  padding: 15px 18px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.summary-card:nth-child(2) {
  border-left-color: #0d9488;
}

.summary-card:nth-child(3) {
  border-left-color: #7c3aed;
}

.summary-card:nth-child(4) {
  border-left-color: #d97706;
}

.summary-label {
  font-size: 12px;
  color: #6b7280;
  font-weight: 600;
}

.summary-val {
  font-size: 19px;
  color: #111827;
  font-variant-numeric: tabular-nums;
}

.summary-sub {
  font-size: 12px;
  color: #9ca3af;
}

.list-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.title-group {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.section-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #111827;
}

.record-count {
  font-size: 13px;
  color: #6b7280;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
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
  white-space: nowrap;
  vertical-align: middle;
}

.data-table thead th {
  background: #f8fafc;
  color: #334155;
  font-weight: 600;
  text-align: left;
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

.data-row:hover {
  background: #f8fafc;
}

.idx-col {
  width: 52px;
  text-align: center !important;
}

.text-muted {
  color: #6b7280;
}

.center-col {
  text-align: center !important;
}

.num-col {
  text-align: right !important;
}

.num-val {
  font-variant-numeric: tabular-nums;
  color: #1f2937;
}

.subtotal-val {
  font-weight: 600;
  color: #111827;
}

.code-cell {
  font-weight: 600;
  color: #0f172a;
}

.name-cell {
  color: #1f2937;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.status-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}

.status-warn {
  background: #fffbeb;
  color: #b45309;
  border-color: #fde68a;
}

.empty-cell {
  text-align: center !important;
  padding: 32px 16px !important;
  color: #9ca3af;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 7px;
  padding: 8px 15px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
  white-space: nowrap;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: #2563eb;
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: #1d4ed8;
}

.btn-secondary {
  background: #4b5563;
  color: #ffffff;
}

.btn-secondary:hover:not(:disabled) {
  background: #374151;
}

.btn-mock-on {
  background: #ede9fe;
  color: #5b21b6;
  border: 1px solid #c4b5fd;
}

.btn-dark {
  background: #1e293b;
  color: #ffffff;
}

.btn-dark:hover:not(:disabled) {
  background: #0f172a;
}

.btn-outline {
  background: #ffffff;
  color: #374151;
  border: 1px solid #cbd5e1;
}

.btn-outline:hover:not(:disabled) {
  background: #f8fafc;
}

.btn-detail {
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1d4ed8;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-detail:hover {
  background: #dbeafe;
}

/* Modal 樣式 */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 1000;
}

.modal-dialog {
  width: 100%;
  max-width: 1040px;
  max-height: 90vh;
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 20px 25px -5px rgba(15, 23, 42, 0.15);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
}

.modal-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: #111827;
}

.modal-sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: #6b7280;
}

.modal-close {
  border: none;
  background: transparent;
  font-size: 18px;
  color: #6b7280;
  cursor: pointer;
  padding: 2px 6px;
}

.modal-close:hover {
  color: #111827;
}

.modal-body {
  padding: 18px 20px;
  overflow-y: auto;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
}

.info-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px 14px;
  font-size: 13px;
}

.info-box p {
  margin: 5px 0 0;
  color: #334155;
}

.info-title {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}

.mt-14 {
  margin-top: 14px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px;
  border-top: 1px solid #e5e7eb;
  background: #f8fafc;
}

@media (max-width: 640px) {
  .order-page {
    padding: 12px;
  }

  .page-header,
  .card {
    padding: 15px;
  }
}
</style>