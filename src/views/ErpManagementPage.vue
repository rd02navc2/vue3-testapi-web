<template>
  <div class="erp-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>ERP 紅利點數、優惠券與發票字軌作業</h2>
          <p class="sub">整合 Bonus、Coupon 與 Invoice 端點（/Surrounding/rest/erp/*）</p>
        </div>
        <button type="button" class="btn btn-outline" @click="clearAll">
          清除結果與紀錄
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

        <!-- Tab 1: ERP 點數與換券 (usePoint / processPoint / exchangeCoupon) -->
        <template v-if="activeTab === 'bonus'">
          <div class="mode-group">
            <button
              type="button"
              :class="['chip-btn', { active: bonusMode === 'usePoint' }]"
              @click="bonusMode = 'usePoint'"
            >
              扣點 (usePoint)
            </button>
            <button
              type="button"
              :class="['chip-btn', { active: bonusMode === 'processPoint' }]"
              @click="bonusMode = 'processPoint'"
            >
              點數核銷處理 (processPoint)
            </button>
            <button
              type="button"
              :class="['chip-btn', { active: bonusMode === 'exchangeCoupon' }]"
              @click="bonusMode = 'exchangeCoupon'"
            >
              點數換券 (exchangeCoupon)
            </button>
          </div>

          <form class="form-grid mt-14" @submit.prevent="handleBonusSubmit">
            <div class="field">
              <label>據點代號 (sCenter) *</label>
              <input v-model.trim="bonusForm.sCenter" type="text" required placeholder="例如：BY001" />
            </div>

            <div class="field">
              <label>會員卡號 (sCardNO) {{ bonusMode !== 'exchangeCoupon' ? '*' : '' }}</label>
              <input v-model.trim="bonusForm.sCardNO" type="text" :required="bonusMode !== 'exchangeCoupon'" />
            </div>

            <div class="field">
              <label>異動點數 (iPoint) *</label>
              <input v-model.number="bonusForm.iPoint" type="number" step="1" required />
            </div>

            <template v-if="bonusMode !== 'exchangeCoupon'">
              <div class="field">
                <label>專櫃代號 (sCounterID)</label>
                <input v-model.trim="bonusForm.sCounterID" type="text" placeholder="例如：EC / APP / GIFTCENTER" />
              </div>
              <div class="field">
                <label>機台代號 (sPosID)</label>
                <input v-model.trim="bonusForm.sPosID" type="text" />
              </div>
              <div class="field">
                <label>交易序號 (sSerialNO)</label>
                <input v-model.trim="bonusForm.sSerialNO" type="text" />
              </div>
              <div class="field">
                <label>起始發票號 (sInvoiceB)</label>
                <input v-model.trim="bonusForm.sInvoiceB" type="text" />
              </div>
              <div class="field">
                <label>結束發票號 (sInvoiceE)</label>
                <input v-model.trim="bonusForm.sInvoiceE" type="text" />
              </div>
            </template>

            <template v-if="bonusMode === 'processPoint'">
              <div class="field">
                <label>卡別 (sCardType)</label>
                <input v-model.trim="bonusForm.sCardType" type="text" />
              </div>
              <div class="field">
                <label>消費金額 (iAmt) *</label>
                <input v-model.number="bonusForm.iAmt" type="number" step="1" required />
              </div>
            </template>

            <template v-if="bonusMode === 'exchangeCoupon'">
              <div class="field">
                <label>日期 (sDate)</label>
                <input v-model.trim="bonusForm.sDate" type="text" placeholder="yyyy/MM/dd 或 yyyyMMdd" />
              </div>
              <div class="field">
                <label>會員／使用者 ID (sUserID)</label>
                <input v-model.trim="bonusForm.sUserID" type="text" />
              </div>
              <div class="field">
                <label>活動案號 (sCaseNO)</label>
                <input v-model.trim="bonusForm.sCaseNO" type="text" />
              </div>
              <div class="field">
                <label>活動項次 (sCaseItem)</label>
                <input v-model.trim="bonusForm.sCaseItem" type="text" />
              </div>
              <div class="field">
                <label>優惠券號 (sCouponNO)</label>
                <input v-model.trim="bonusForm.sCouponNO" type="text" />
              </div>
              <div class="field">
                <label>兌換數量 (iQty)</label>
                <input v-model.number="bonusForm.iQty" type="number" min="1" step="1" />
              </div>
            </template>

            <div class="field">
              <label>會員姓名 (sUserName)</label>
              <input v-model.trim="bonusForm.sUserName" type="text" />
            </div>

            <div class="field">
              <label>操作人員 (sLoginID)</label>
              <input v-model.trim="bonusForm.sLoginID" type="text" />
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '送出中...' : `執行 ${bonusMode}` }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 2: ERP 優惠券作業 (connectTest / checkCoupon / useCoupon / getChangeCoupon / getSaleCoupon) -->
        <template v-else-if="activeTab === 'coupon'">
          <div class="mode-group">
            <button
              type="button"
              :class="['chip-btn', { active: couponMode === 'connectTest' }]"
              @click="couponMode = 'connectTest'"
            >
              連線測試 (connectTest)
            </button>
            <button
              type="button"
              :class="['chip-btn', { active: couponMode === 'checkCoupon' }]"
              @click="couponMode = 'checkCoupon'"
            >
              檢核優惠券 (checkCoupon)
            </button>
            <button
              type="button"
              :class="['chip-btn', { active: couponMode === 'useCoupon' }]"
              @click="couponMode = 'useCoupon'"
            >
              核銷優惠券 (useCoupon)
            </button>
            <button
              type="button"
              :class="['chip-btn', { active: couponMode === 'getChangeCoupon' }]"
              @click="couponMode = 'getChangeCoupon'"
            >
              換券作業 (getChangeCoupon)
            </button>
            <button
              type="button"
              :class="['chip-btn', { active: couponMode === 'getSaleCoupon' }]"
              @click="couponMode = 'getSaleCoupon'"
            >
              發券作業 (getSaleCoupon)
            </button>
          </div>

          <form class="form-grid mt-14" @submit.prevent="handleCouponSubmit">
            <template v-if="couponMode === 'connectTest'">
              <div class="field wide-col">
                <label>優惠券號 (couponNO) *</label>
                <input v-model.trim="couponForm.couponNO" type="text" required placeholder="請輸入優惠券號" />
              </div>
            </template>

            <template v-else>
              <div class="field">
                <label>日期 (sDate) *</label>
                <input v-model.trim="couponForm.sDate" type="text" required placeholder="例如：2026/12/08" />
              </div>
              <div class="field">
                <label>據點代號 (sCenter) *</label>
                <input v-model.trim="couponForm.sCenter" type="text" required placeholder="例如：BY001" />
              </div>
            </template>

            <template v-if="couponMode === 'checkCoupon'">
              <div class="field wide-col">
                <label>券號清單／號碼 (lCouponNO)</label>
                <input v-model.trim="couponForm.lCouponNO" type="text" placeholder="請輸入優惠券號" />
              </div>
            </template>

            <template v-if="couponMode === 'useCoupon'">
              <div class="field">
                <label>銷貨單號 (sSaleNO)</label>
                <input v-model.trim="couponForm.sSaleNO" type="text" />
              </div>
              <div class="field">
                <label>專櫃代號 (sCounterID)</label>
                <input v-model.trim="couponForm.sCounterID" type="text" />
              </div>
              <div class="field">
                <label>機台代號 (sPOSID)</label>
                <input v-model.trim="couponForm.sPOSID" type="text" />
              </div>
              <div class="field">
                <label>券號 (lCouponNO)</label>
                <input v-model.trim="couponForm.lCouponNO" type="text" />
              </div>
            </template>

            <template v-if="couponMode === 'getChangeCoupon'">
              <div class="field">
                <label>類別 (sType)</label>
                <input v-model.trim="couponForm.sType" type="text" />
              </div>
              <div class="field">
                <label>銷貨單號 (sSaleNO)</label>
                <input v-model.trim="couponForm.sSaleNO" type="text" />
              </div>
              <div class="field">
                <label>原券號 (sCouponNO)</label>
                <input v-model.trim="couponForm.sCouponNO" type="text" />
              </div>
              <div class="field">
                <label>機台代號 (sPOSID)</label>
                <input v-model.trim="couponForm.sPOSID" type="text" />
              </div>
              <div class="field">
                <label>專櫃代號 (sCounterID)</label>
                <input v-model.trim="couponForm.sCounterID" type="text" />
              </div>
              <div class="field">
                <label>金額 (iAmt)</label>
                <input v-model.number="couponForm.iAmt" type="number" step="1" />
              </div>
            </template>

            <template v-if="couponMode === 'getSaleCoupon'">
              <div class="field">
                <label>交易類別 (sTradeType)</label>
                <input v-model.trim="couponForm.sTradeType" type="text" />
              </div>
              <div class="field">
                <label>前置系統 (sClientSystem) *</label>
                <input v-model.trim="couponForm.sClientSystem" type="text" required placeholder="例如：EC" />
              </div>
              <div class="field">
                <label>會員卡號 (sCardNO) *</label>
                <input v-model.trim="couponForm.sCardNO" type="text" required />
              </div>
              <div class="field">
                <label>銷貨單號 (sSaleNO)</label>
                <input v-model.trim="couponForm.sSaleNO" type="text" />
              </div>
              <div class="field">
                <label>字首代碼 (sHeadCode)</label>
                <input v-model.trim="couponForm.sHeadCode" type="text" />
              </div>
              <div class="field">
                <label>張數 (iPieces)</label>
                <input v-model.number="couponForm.iPieces" type="number" min="1" step="1" />
              </div>
            </template>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '送出中...' : `執行 ${couponMode}` }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 3: ERP 發票字軌 (getInvoiceNO) -->
        <template v-else>
          <form class="form-grid" @submit.prevent="handleInvoiceSubmit">
            <div class="field">
              <label>據點代號 (sCenter) *</label>
              <input v-model.trim="invoiceForm.sCenter" type="text" required placeholder="例如：BY001" />
            </div>

            <div class="field">
              <label>機台代號 (sPOSID) *</label>
              <input v-model.trim="invoiceForm.sPOSID" type="text" required placeholder="例如：POS01" />
            </div>

            <div class="field">
              <label>發票年月 (sMonth) *</label>
              <input v-model.trim="invoiceForm.sMonth" type="text" required placeholder="例如：202612" />
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '查詢中...' : '取得 ERP 發票號碼' }}
              </button>
            </div>
          </form>
        </template>

        <!-- 回應欄位明細 -->
        <div v-if="resultEntries.length > 0" class="result-panel mt-16">
          <h3 class="section-title mb-8">最新 API 回應內容</h3>
          <dl class="kv-grid">
            <div v-for="[k, v] in resultEntries" :key="k">
              <dt>{{ k }}</dt>
              <dd class="mono">{{ formatCell(v) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 操作紀錄 -->
        <div class="table-wrap mt-16">
          <h3 class="section-title mb-8">近期執行紀錄</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>模組／端點</th>
                <th>狀態</th>
                <th>摘要／訊息</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="logs.length === 0">
                <td colspan="4" class="empty-td">尚無執行紀錄</td>
              </tr>
              <tr v-for="(item, idx) in logs" :key="idx">
                <td class="mono">{{ item.time }}</td>
                <td class="mono">{{ item.endpoint }}</td>
                <td>
                  <span :class="['pill', item.ok ? 'pill-ok' : 'pill-err']">
                    {{ item.ok ? '成功' : '失敗' }}
                  </span>
                </td>
                <td>{{ item.summary }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { erpServiceApi } from '@/api/erpServiceApi';

const tabs = [
  { key: 'bonus', label: '紅利點數與換券 (Bonus)' },
  { key: 'coupon', label: '優惠券作業 (Coupon)' },
  { key: 'invoice', label: '發票字軌查詢 (Invoice)' },
];

function todaySlash() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}/${m}/${day}`;
}

function currentYearMonth() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const activeTab = ref('bonus');
const bonusMode = ref('usePoint');
const couponMode = ref('connectTest');
const loading = ref(false);
const latestResult = ref(null);
const logs = ref([]);

const alert = reactive({
  isError: false,
  message: '',
});

const bonusForm = reactive({
  sCenter: 'BY001',
  sCounterID: '',
  sCardNO: '',
  sCardType: '',
  sUserID: '',
  sUserName: '',
  sLoginID: 'admin',
  sPosID: '',
  sSerialNO: '',
  sInvoiceB: '',
  sInvoiceE: '',
  sDate: todaySlash(),
  sCaseNO: '',
  sCaseItem: '',
  sCouponNO: '',
  iQty: 1,
  iAmt: 0,
  iPoint: 0,
});

const couponForm = reactive({
  couponNO: '',
  sDate: todaySlash(),
  sCenter: 'BY001',
  lCouponNO: '',
  sSaleNO: '',
  sCounterID: '',
  sPOSID: '',
  sType: '',
  sCouponNO: '',
  iAmt: 0,
  sTradeType: '',
  sClientSystem: 'EC',
  sCardNO: '',
  sHeadCode: '',
  iPieces: 1,
});

const invoiceForm = reactive({
  sCenter: 'BY001',
  sPOSID: 'POS01',
  sMonth: currentYearMonth(),
});

function notify(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function switchTab(key) {
  activeTab.value = key;
  notify(false, '');
}

function clearAll() {
  latestResult.value = null;
  logs.value = [];
  notify(false, '');
}

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

const resultEntries = computed(() => {
  if (!latestResult.value || typeof latestResult.value !== 'object') return [];
  return Object.entries(latestResult.value).filter(
    ([, v]) => v !== null && v !== undefined && v !== ''
  );
});

function recordLog(endpoint, ok, summary) {
  logs.value.unshift({
    time: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
    endpoint,
    ok,
    summary,
  });
}

async function handleBonusSubmit() {
  loading.value = true;
  notify(false, '');
  const endpoint = `/Bonus/${bonusMode.value}`;
  try {
    let res;
    if (bonusMode.value === 'usePoint') {
      res = await erpServiceApi.usePoint({ ...bonusForm });
    } else if (bonusMode.value === 'processPoint') {
      res = await erpServiceApi.processPoint({ ...bonusForm });
    } else {
      res = await erpServiceApi.exchangeCoupon({ ...bonusForm });
    }
    latestResult.value = res;
    const msg = res?.message || `${endpoint} 執行完成`;
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const errMsg = `${endpoint} 失敗：${err?.message || err}`;
    notify(true, errMsg);
    recordLog(endpoint, false, errMsg);
  } finally {
    loading.value = false;
  }
}

async function handleCouponSubmit() {
  loading.value = true;
  notify(false, '');
  const endpoint = `/Coupon/${couponMode.value}`;
  try {
    let res;
    if (couponMode.value === 'connectTest') {
      res = await erpServiceApi.connectTest(couponForm.couponNO);
    } else if (couponMode.value === 'checkCoupon') {
      res = await erpServiceApi.checkCoupon({ ...couponForm });
    } else if (couponMode.value === 'useCoupon') {
      res = await erpServiceApi.useCoupon({ ...couponForm });
    } else if (couponMode.value === 'getChangeCoupon') {
      res = await erpServiceApi.getChangeCoupon({ ...couponForm });
    } else {
      res = await erpServiceApi.getSaleCoupon({ ...couponForm });
    }
    latestResult.value = res;
    const msg = res?.message || `${endpoint} 執行完成`;
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const errMsg = `${endpoint} 失敗：${err?.message || err}`;
    notify(true, errMsg);
    recordLog(endpoint, false, errMsg);
  } finally {
    loading.value = false;
  }
}

async function handleInvoiceSubmit() {
  loading.value = true;
  notify(false, '');
  const endpoint = '/Invoice/getInvoiceNO';
  try {
    const res = await erpServiceApi.getInvoiceNO({ ...invoiceForm });
    latestResult.value = res;
    const msg = res?.message || '取得 ERP 發票號碼完成';
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const errMsg = `${endpoint} 失敗：${err?.message || err}`;
    notify(true, errMsg);
    recordLog(endpoint, false, errMsg);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.erp-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1280px;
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
.mode-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chip-btn {
  border: 1px solid #d1d5db;
  background: #fff;
  color: #374151;
  border-radius: 999px;
  padding: 6px 13px;
  font-size: 12px;
  cursor: pointer;
}
.chip-btn.active {
  background: #1d4ed8;
  border-color: #1d4ed8;
  color: #fff;
  font-weight: 600;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
}
.wide-col {
  grid-column: 1 / -1;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.form-actions {
  grid-column: 1 / -1;
  display: flex;
  gap: 10px;
}
.result-panel {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 14px 16px;
  background: #fcfcfd;
}
.kv-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 10px;
}
.kv-grid dt {
  font-size: 11px;
  color: #6b7280;
  margin-bottom: 2px;
}
.kv-grid dd {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  word-break: break-all;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.mb-8 {
  margin-bottom: 8px;
}
.mt-14 {
  margin-top: 14px;
}
.mt-16 {
  margin-top: 16px;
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
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.empty-td {
  text-align: center !important;
  padding: 24px !important;
  color: #9ca3af;
}
.pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}
.pill-ok {
  background: #d1fae5;
  color: #065f46;
}
.pill-err {
  background: #fee2e2;
  color: #991b1b;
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
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>
