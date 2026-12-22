<template>
  <div class="invoice-process-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>InvoiceProcess 發票補登與銷退作業 Dashboard</h1>
        <p class="dash-sub">完整串接 5 支 /InvoiceProcess API、Mock 開關與本地假資料</p>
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

    <!-- 共用參數區 -->
    <section class="panel">
      <div class="panel-head">
        <h2>發票補登作業表單</h2>
        <span class="badge">5 支 API 皆可獨立執行</span>
      </div>

      <div class="form-grid">
        <div class="field">
          <label for="cardId">會員卡號 (card_id)</label>
          <input id="cardId" type="text" v-model.trim="form.card_id" placeholder="M2026001" />
        </div>
        <div class="field">
          <label for="invoiceNo">發票號碼 (invoice_no)</label>
          <input id="invoiceNo" type="text" v-model.trim="form.invoice_no" placeholder="AB12345678" />
        </div>
        <div class="field">
          <label for="invoiceDate">發票日期 (invoice_date)</label>
          <input id="invoiceDate" type="date" v-model="form.invoice_date" />
        </div>
        <div class="field">
          <label for="totalPrice">發票金額 (total_price)</label>
          <input id="totalPrice" type="number" v-model.number="form.total_price" />
        </div>
        <div class="field">
          <label for="carNo">車號 (car_no)</label>
          <input id="carNo" type="text" v-model.trim="form.car_no" placeholder="ABC-1234" />
        </div>
        <div class="field">
          <label for="channel">通路 (sChannel)</label>
          <input id="channel" type="text" v-model.trim="form.sChannel" placeholder="WEB" />
        </div>
        <div class="field">
          <label for="pointType">點數類型 (point_type)</label>
          <input id="pointType" type="text" v-model.trim="form.point_type" placeholder="1" />
        </div>

        <div class="btn-row">
          <button class="btn btn-primary" :disabled="loading" @click="runAppendInvoice">
            一般發票補登 (appendInvoice)
          </button>
          <button class="btn btn-info" :disabled="loading" @click="runAppendInvoice4Parking">
            停車發票補登 (appendInvoice4Parking)
          </button>
          <button class="btn btn-success" :disabled="loading" @click="runAppendInvoicePrize">
            發票贈獎補登 (appendInvoicePrize)
          </button>
          <button class="btn btn-purple" :disabled="loading" @click="runTheaterAppend">
            影城發票補登 (TheaterAppend)
          </button>
          <button class="btn btn-danger" :disabled="loading" @click="runAppendReturn">
            發票銷退補登 (appendReturn)
          </button>
        </div>
      </div>
    </section>

    <!-- 最近一次回應明細 -->
    <section class="panel" v-if="lastResponse">
      <div class="panel-head">
        <h2>最近一次 API 回應</h2>
        <span class="mono">{{ lastResponse.api }}</span>
      </div>
      <pre class="json-box">{{ JSON.stringify(lastResponse.data, null, 2) }}</pre>
    </section>

    <!-- 作業紀錄清單 -->
    <section class="panel">
      <div class="panel-head">
        <h2>發票作業紀錄</h2>
        <span class="badge">共 {{ historyRows.length }} 筆</span>
      </div>
      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>作業 API</th>
              <th>作業名稱</th>
              <th>代碼</th>
              <th>發票號碼</th>
              <th>卡號</th>
              <th>金額</th>
              <th>點數</th>
              <th>專櫃</th>
              <th>操作時間</th>
              <th>說明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="historyRows.length === 0">
              <td colspan="10" class="empty-td">尚無作業紀錄</td>
            </tr>
            <tr v-for="(row, idx) in historyRows" :key="`ip-${idx}`">
              <td><span class="mono">{{ row.api }}</span></td>
              <td>{{ row.label }}</td>
              <td>{{ row.code || '-' }}</td>
              <td>{{ row.invoice_no || '-' }}</td>
              <td>{{ row.card_id || '-' }}</td>
              <td>{{ row.amt ?? '-' }}</td>
              <td>{{ row.point ?? '-' }}</td>
              <td>{{ row.counter_id ? `${row.counter_id} ${row.counter_name || ''}` : '-' }}</td>
              <td>{{ row.op_time || '-' }}</td>
              <td>{{ row.message || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import {
  getUseMock,
  setUseMock,
  getInitialMockHistory,
  appendInvoice4Parking,
  appendReturn,
  appendInvoice,
  appendInvoicePrize,
  theaterAppend,
} from '../api/invoiceProcessApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });
const lastResponse = ref(null);
const historyRows = ref(getInitialMockHistory());

const form = reactive({
  card_id: 'M2026001',
  invoice_no: 'AB12345678',
  invoice_date: '2026-12-18',
  total_price: 2500,
  car_no: 'ABC-1234',
  sChannel: 'WEB',
  point_type: '1',
});

function showBanner(type, text) {
  banner.value = { type, text };
}

function pushHistory(api, label, data) {
  lastResponse.value = { api, data };
  historyRows.value.unshift({
    api,
    label,
    code: data?.code ?? '',
    invoice_no: form.invoice_no,
    card_id: form.card_id,
    amt: data?.amt ?? form.total_price,
    point: data?.point ?? 0,
    counter_id: data?.counter_id ?? '',
    counter_name: data?.counter_name ?? '',
    op_time: data?.op_time ?? '',
    message: data?.return_message || data?.ResponseMessage || data?.ErrorMessage || '',
  });
}

async function executeApi(api, label, fn) {
  loading.value = true;
  banner.value.text = '';
  try {
    const res = await fn();
    pushHistory(api, label, res);
    if (res?.Success === 'Y') {
      showBanner('success', `${label}執行成功`);
    } else {
      showBanner('error', res?.ErrorMessage || res?.return_message || `${label}執行失敗`);
    }
  } catch (err) {
    showBanner('error', err.message || `${label}發生錯誤`);
  } finally {
    loading.value = false;
  }
}

function runAppendInvoice4Parking() {
  return executeApi('appendInvoice4Parking', '停車發票補登', () =>
    appendInvoice4Parking({
      sChannel: form.sChannel,
      invoice_no: form.invoice_no,
      car_no: form.car_no,
    })
  );
}

function runAppendReturn() {
  return executeApi('appendReturn', '發票銷退補登', () =>
    appendReturn({
      card_id: form.card_id,
      invoice_no: form.invoice_no,
      total_price: String(form.total_price),
      invoice_date: form.invoice_date,
    })
  );
}

function runAppendInvoice() {
  return executeApi('appendInvoice', '一般發票補登', () =>
    appendInvoice({
      card_id: form.card_id,
      invoice_no: form.invoice_no,
    })
  );
}

function runAppendInvoicePrize() {
  return executeApi('appendInvoicePrize', '發票贈獎補登', () =>
    appendInvoicePrize({
      card_id: form.card_id,
      invoice_no: form.invoice_no,
    })
  );
}

function runTheaterAppend() {
  return executeApi('TheaterAppend', '影城發票補登', () =>
    theaterAppend({
      card_id: form.card_id,
      invoice_no: form.invoice_no,
      invoice_date: form.invoice_date,
      total_price: String(form.total_price),
      point_type: form.point_type,
    })
  );
}

function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
}
</script>

<style scoped>
.invoice-process-dashboard-view {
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

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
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
.btn-info { background: #0284c7; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-purple { background: #7c3aed; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }

.json-box {
  margin: 0;
  padding: 12px;
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 8px;
  font-size: 12px;
  overflow-x: auto;
}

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