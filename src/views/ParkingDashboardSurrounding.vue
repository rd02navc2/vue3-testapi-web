<!-- src/views/ParkingDashboard.vue -->
<template>
  <div class="parking-dashboard">
    <header class="topbar">
      <div>
        <h1>停車折抵與發票補登整合測試 Dashboard</h1>
        <p class="subtitle">
          InvoiceParking (1) + Parking (5) 共 6 支 API
        </p>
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

    <nav class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab"
        type="button"
        :class="['tab', { 'tab--active': activeTab === tab }]"
        @click="activeTab = tab"
      >
        {{ tab }}
      </button>
    </nav>

    <!-- Tab 1: 車牌、車位與折抵查詢 -->
    <section v-if="activeTab === '車牌與折抵'" class="panel">
      <h2>車牌驗證、剩餘車位與折抵查詢</h2>
      <div class="form-grid">
        <label>館別 (center)<input v-model.trim="form.center" type="text" /></label>
        <label>車牌 (carNo)<input v-model.trim="form.carNo" type="text" /></label>
        <label>卡號 (cardNo)<input v-model.trim="form.cardNo" type="text" /></label>
        <label>消費金額 (promoteAmt)<input v-model.number="form.promoteAmt" type="number" /></label>
        <label>流水號 (pNo)<input v-model.number="form.pNo" type="number" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn" :disabled="busy" @click="runCheckCarNO">
          車牌驗證 (checkCarNO)
        </button>
        <button type="button" class="btn" :disabled="busy" @click="runGetRemainSpace">
          停車位查詢 (getRemainSpace)
        </button>
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runGetDiscount">
          停車折抵查詢 (getDiscount)
        </button>
        <button type="button" class="btn btn--danger" :disabled="busy" @click="runDelCardNO">
          折抵刪除 (delCardNO)
        </button>
      </div>
    </section>

    <!-- Tab 2: 發票補登 -->
    <section v-if="activeTab === '發票補登'" class="panel">
      <h2>停車發票補登 (appendInvoice4Parking)</h2>
      <div class="form-grid">
        <label>發票日期 (invoiceDate)<input v-model.trim="invoice.invoiceDate" type="text" /></label>
        <label>發票號碼 (invoiceNo)<input v-model.trim="invoice.invoiceNo" type="text" /></label>
        <label>隨機碼 (randomNo)<input v-model.trim="invoice.randomNo" type="text" /></label>
        <label>發票時間 (invoiceTime)<input v-model.trim="invoice.invoiceTime" type="text" /></label>
        <label>館別 (center)<input v-model.trim="invoice.center" type="text" /></label>
        <label>通路 (channel)<input v-model.trim="invoice.channel" type="text" /></label>
        <label>交易類型 (tranXType)<input v-model.number="invoice.tranXType" type="number" /></label>
        <label>專櫃 (counterId)<input v-model.trim="invoice.counterId" type="text" /></label>
        <label>卡號 (cardNo)<input v-model.trim="invoice.cardNo" type="text" /></label>
        <label>車牌 (carNo)<input v-model.trim="invoice.carNo" type="text" /></label>
        <label>消費金額 (promoteAmt)<input v-model.number="invoice.promoteAmt" type="number" /></label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runAppendInvoice">
          發票補登 (appendInvoice4Parking)
        </button>
      </div>
    </section>

    <!-- Tab 3: 資訊同步 -->
    <section v-if="activeTab === '資訊同步'" class="panel">
      <h2>停車資訊同步 (sync)</h2>
      <label class="json-field">
        同步 Payload JSON (DiscountDetailBean)
        <textarea v-model="syncJson" rows="10"></textarea>
      </label>
      <div class="actions">
        <button type="button" class="btn btn--primary" :disabled="busy" @click="runSyncParking">
          停車資訊同步 (sync)
        </button>
      </div>
    </section>

    <!-- Mock 狀態快照 -->
    <section v-if="useMock" class="panel">
      <h2>Mock 車位與車輛折抵快照（汽車 {{ snapshot.space.car }} / 機車 {{ snapshot.space.motor }}）</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>車牌</th>
              <th>卡號</th>
              <th>流水號</th>
              <th>停車時數</th>
              <th>應付</th>
              <th>明細數</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in snapshot.cars" :key="c.carNo">
              <td>{{ c.carNo }}</td>
              <td>{{ c.cardNo }}</td>
              <td>{{ c.pNo }}</td>
              <td>{{ c.parkingHour }}</td>
              <td>{{ c.payAmt }}</td>
              <td>{{ c.discount?.length ?? 0 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 執行紀錄 -->
    <section class="panel">
      <div class="panel-header">
        <h2>執行紀錄 ({{ logs.length }})</h2>
        <button type="button" class="btn" :disabled="logs.length === 0" @click="logs = []">
          清空
        </button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>時間</th>
              <th>API</th>
              <th>代碼</th>
              <th>訊息</th>
              <th>原始回應</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="logs.length === 0">
              <td colspan="5" class="empty">尚無執行紀錄</td>
            </tr>
            <tr v-for="(r, idx) in logs" :key="idx">
              <td>{{ r.time }}</td>
              <td>{{ r.api }}</td>
              <td>{{ r.code }}</td>
              <td>{{ r.message }}</td>
              <td class="mono">{{ r.raw }}</td>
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
  appendInvoice4Parking,
  checkCarNO,
  delCardNO,
  getDefaultSyncJson,
  getDiscount,
  getMockParkingSnapshot,
  getRemainSpace,
  getUseMock,
  setUseMock,
  syncParking
} from '../api/parkingApiSurrounding.js';

const tabs = ['車牌與折抵', '發票補登', '資訊同步'];
const activeTab = ref('車牌與折抵');
const useMock = ref(getUseMock());
const busy = ref(false);
const logs = ref([]);
const snapshot = ref({ space: { car: '0', motor: '0' }, cars: [], invoices: [] });

const form = reactive({
  center: 'BY001',
  carNo: 'ABC-1234',
  cardNo: '770800000001',
  promoteAmt: 1200,
  pNo: 101
});

const invoice = reactive({
  invoiceDate: '2026-12-29',
  invoiceNo: 'AB12345678',
  randomNo: '8888',
  invoiceTime: '10:15:00',
  center: 'BY001',
  channel: 'POS',
  tranXType: 0,
  counterId: 'C001',
  cardNo: '770800000001',
  carNo: 'ABC-1234',
  promoteAmt: 1200
});

const syncJson = ref(getDefaultSyncJson());
const banner = reactive({ type: 'info', message: '' });

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function refreshSnapshot() {
  snapshot.value = getMockParkingSnapshot();
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  if (useMock.value) refreshSnapshot();
}

function nowTime() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function execApi(apiName, fn) {
  busy.value = true;
  try {
    const res = await fn();
    const payload = res.data || {};
    const msg = payload.message || res.message || '完成';
    logs.value.unshift({
      time: nowTime(),
      api: apiName,
      code: payload.code ?? res.code ?? '-',
      message: msg,
      raw: JSON.stringify(payload)
    });
    if (res.ok) {
      showBanner('success', `${apiName}：${msg}`);
    } else {
      showBanner('error', `${apiName}：${msg}`);
    }
    if (useMock.value) refreshSnapshot();
  } catch (err) {
    showBanner('error', `${apiName} 例外：${err.message}`);
  } finally {
    busy.value = false;
  }
}

const runCheckCarNO = () => execApi('Parking/checkCarNO', () => checkCarNO(form.carNo));
const runGetRemainSpace = () => execApi('Parking/getRemainSpace', () => getRemainSpace());
const runGetDiscount = () =>
  execApi('Parking/getDiscount', () =>
    getDiscount({
      center: form.center,
      cardNo: form.cardNo,
      carNo: form.carNo,
      promoteAmt: form.promoteAmt
    })
  );
const runDelCardNO = () =>
  execApi('Parking/delCardNO', () =>
    delCardNO({
      center: form.center,
      cardNo: form.cardNo,
      pNo: form.pNo
    })
  );
const runAppendInvoice = () =>
  execApi('InvoiceParking/appendInvoice4Parking', () => appendInvoice4Parking(invoice));
const runSyncParking = () =>
  execApi('Parking/sync', () => syncParking(JSON.parse(syncJson.value)));

onMounted(() => {
  useMock.value = getUseMock();
  if (useMock.value) refreshSnapshot();
});
</script>

<style scoped>
.parking-dashboard {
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
  margin-bottom: 16px;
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

.tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.tab {
  padding: 8px 16px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #ffffff;
  cursor: pointer;
  font-size: 14px;
}

.tab--active {
  background: #1d4ed8;
  border-color: #1d4ed8;
  color: #ffffff;
}

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 14px;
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
  margin-bottom: 12px;
}

.panel-header h2 {
  margin: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
  gap: 10px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #374151;
}

input,
textarea {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
}

.json-field {
  margin-top: 8px;
}

textarea {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  resize: vertical;
}

.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 14px;
}

.btn {
  padding: 8px 14px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 13px;
  background: #ffffff;
  cursor: pointer;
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

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  word-break: break-all;
}

.empty {
  text-align: center;
  color: #6b7280;
  padding: 20px;
}
</style>