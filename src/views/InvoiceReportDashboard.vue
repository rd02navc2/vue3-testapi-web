<template>
  <div class="invoice-report-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>InvoiceReport 發票補登與停車報表 Dashboard</h1>
        <p class="dash-sub">完整串接 3 支 /InvoiceReport API、Mock 開關與本地假資料</p>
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

    <!-- 1. 停車記錄查詢 (POST /InvoiceReport/getParkingLog) -->
    <section class="panel">
      <div class="panel-head">
        <h2>停車記錄查詢 (POST /InvoiceReport/getParkingLog)</h2>
        <span class="badge">共 {{ parkingRows.length }} 筆</span>
      </div>

      <div class="filter-bar">
        <div class="field">
          <label for="carNoInput">車號 (car_no)</label>
          <input
            id="carNoInput"
            type="text"
            v-model.trim="parkingFilter.car_no"
            placeholder="例如 ABC-1234"
          />
        </div>
        <button class="btn btn-primary" :disabled="loading" @click="loadParkingLogs">
          {{ loading ? '查詢中...' : '查詢停車記錄 (getParkingLog)' }}
        </button>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>停車單號 (p_no)</th>
              <th>發票時間 (invoice_time)</th>
              <th>發票號碼 (invoice_no)</th>
              <th>專櫃代號 (counter_id)</th>
              <th>促銷金額 (promote_amt)</th>
              <th>建檔時間 (access_date)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="parkingRows.length === 0">
              <td colspan="6" class="empty-td">無停車記錄資料</td>
            </tr>
            <tr v-for="(r, idx) in parkingRows" :key="`pkg-${r.p_no}-${idx}`">
              <td><span class="mono">{{ r.p_no }}</span></td>
              <td>{{ r.invoice_time || '-' }}</td>
              <td>{{ r.invoice_no || '-' }}</td>
              <td>{{ r.counter_id || '-' }}</td>
              <td>{{ r.promote_amt ?? 0 }}</td>
              <td>{{ r.access_date || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 2. 發票補登查詢 (POST /InvoiceReport/getInvoiceAppendQry) -->
    <section class="panel">
      <div class="panel-head">
        <h2>發票補登查詢 (POST /InvoiceReport/getInvoiceAppendQry)</h2>
        <span class="badge">共 {{ appendRows.length }} 筆</span>
      </div>

      <div class="filter-bar">
        <div class="field">
          <label for="pointTypeInput">點數類型 (point_type)</label>
          <input id="pointTypeInput" type="text" v-model.trim="appendFilter.point_type" placeholder="全部" />
        </div>
        <div class="field">
          <label for="fromDateInput">起始日期 (from_date)</label>
          <input id="fromDateInput" type="date" v-model="appendFilter.from_date" />
        </div>
        <div class="field">
          <label for="endDateInput">結束日期 (end_date)</label>
          <input id="endDateInput" type="date" v-model="appendFilter.end_date" />
        </div>
        <button class="btn btn-primary" :disabled="loading" @click="loadAppendQry">
          查詢發票補登 (getInvoiceAppendQry)
        </button>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>發票日期</th>
              <th>發票號碼</th>
              <th>專櫃名稱</th>
              <th>促銷金額</th>
              <th>卡號</th>
              <th>會員姓名</th>
              <th>點數基準</th>
              <th>點數</th>
              <th>操作人員</th>
              <th>操作時間</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="appendRows.length === 0">
              <td colspan="10" class="empty-td">無發票補登資料</td>
            </tr>
            <tr v-for="(r, idx) in appendRows" :key="`app-${r.invoice_no}-${idx}`">
              <td>{{ r.invoice_date || '-' }}</td>
              <td><span class="mono">{{ r.invoice_no }}</span></td>
              <td>{{ r.counter_name || '-' }}</td>
              <td>{{ r.promote_amt ?? 0 }}</td>
              <td>{{ r.card_no || '-' }}</td>
              <td>{{ r.user_name || '-' }}</td>
              <td>{{ r.point_base ?? 0 }}</td>
              <td>{{ r.point ?? 0 }}</td>
              <td>{{ r.access_id || '-' }}</td>
              <td>{{ r.access_date || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 3. 依使用者編號查詢發票補登 (POST /InvoiceReport/getInvAppQryByUID) -->
    <section class="panel">
      <div class="panel-head">
        <h2>依使用者編號查詢發票補登 (POST /InvoiceReport/getInvAppQryByUID)</h2>
        <span class="badge">共 {{ uidRows.length }} 筆</span>
      </div>

      <div class="filter-bar">
        <div class="field">
          <label for="userIdInput">使用者編號 (user_id)</label>
          <input id="userIdInput" type="text" v-model.trim="uidFilter.user_id" placeholder="例如 01001504" />
        </div>
        <button class="btn btn-primary" :disabled="loading" @click="loadInvAppByUID">
          依編號查詢 (getInvAppQryByUID)
        </button>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>發票日期</th>
              <th>發票號碼</th>
              <th>專櫃名稱</th>
              <th>促銷金額</th>
              <th>點數基準</th>
              <th>點數</th>
              <th>操作人員</th>
              <th>操作時間</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="uidRows.length === 0">
              <td colspan="8" class="empty-td">無使用者補登資料</td>
            </tr>
            <tr v-for="(r, idx) in uidRows" :key="`uid-${r.invoice_no}-${idx}`">
              <td>{{ r.invoice_date || '-' }}</td>
              <td><span class="mono">{{ r.invoice_no }}</span></td>
              <td>{{ r.counter_name || '-' }}</td>
              <td>{{ r.promote_amt ?? 0 }}</td>
              <td>{{ r.point_base ?? 0 }}</td>
              <td>{{ r.point ?? 0 }}</td>
              <td>{{ r.access_id || '-' }}</td>
              <td>{{ r.access_date || '-' }}</td>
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
  getParkingLog,
  getInvoiceAppendQry,
  getInvAppQryByUID,
} from '../api/invoiceReportApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const parkingRows = ref([]);
const appendRows = ref([]);
const uidRows = ref([]);

const parkingFilter = reactive({ car_no: '' });
const appendFilter = reactive({
  point_type: '',
  from_date: '2026-12-01',
  end_date: '2026-12-31',
});
const uidFilter = reactive({ user_id: '' });

function showBanner(type, text) {
  banner.value = { type, text };
}

async function loadParkingLogs() {
  const res = await getParkingLog(
    { car_no: parkingFilter.car_no },
    { page: 1, rows: 10, sidx: 'access_date', sord: 'DESC' }
  );
  if (res?.Success === 'Y') {
    parkingRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadAppendQry() {
  const res = await getInvoiceAppendQry(
    {
      point_type: appendFilter.point_type,
      from_date: appendFilter.from_date,
      end_date: appendFilter.end_date,
    },
    { page: 1, rows: 10, sidx: 'access_date', sord: 'asc' }
  );
  if (res?.Success === 'Y') {
    appendRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadInvAppByUID() {
  const res = await getInvAppQryByUID(
    { user_id: uidFilter.user_id },
    { page: 1, rows: 10, sidx: 'access_date', sord: 'asc' }
  );
  if (res?.Success === 'Y') {
    uidRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadAll() {
  loading.value = true;
  banner.value.text = '';
  try {
    await Promise.all([loadParkingLogs(), loadAppendQry(), loadInvAppByUID()]);
  } catch (err) {
    showBanner('error', err.message || '載入 InvoiceReport 資料失敗');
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
.invoice-report-dashboard-view {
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

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 180px;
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

.mt-12 { margin-top: 12px; }

.btn {
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }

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