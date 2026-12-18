<template>
  <div class="pss-page">
    <div class="pss-container">
      <header class="pss-header">
        <div>
          <h2>PSS 停車折抵、發票補登與車位管理作業</h2>
          <p class="pss-sub">
            整合 InvoiceParkingController 與 ParkingController（車牌校驗、剩餘車位、折抵試算、同步與解除綁定）
          </p>
        </div>
        <div class="header-right">
          <button type="button" class="btn btn-outline" :disabled="loading" @click="handleGetRemainSpace">
            查詢剩餘車位 (getRemainSpace)
          </button>
          <button type="button" class="btn btn-outline" @click="clearAll">
            清除結果與紀錄
          </button>
        </div>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <!-- 剩餘車位狀態卡 -->
      <section v-if="spaceInfo" class="space-grid">
        <div class="space-card">
          <span class="space-label">汽車剩餘車位 (car)</span>
          <strong class="space-num">{{ spaceInfo.car ?? '-' }}</strong>
        </div>
        <div class="space-card">
          <span class="space-label">機車剩餘車位 (motor)</span>
          <strong class="space-num">{{ spaceInfo.motor ?? '-' }}</strong>
        </div>
        <div class="space-card">
          <span class="space-label">狀態碼 / 訊息</span>
          <strong class="space-status">{{ spaceInfo.code || '-' }} — {{ spaceInfo.message || '-' }}</strong>
        </div>
      </section>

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

        <!-- Tab 1: 車牌校驗與剩餘車位 -->
        <template v-if="activeTab === 'checkSpace'">
          <form class="form-grid" @submit.prevent="handleCheckCarNo">
            <div class="field">
              <label>車牌號碼 (carNo) *</label>
              <input v-model.trim="carCheckForm.carNo" type="text" required placeholder="例如 ABC-1234" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                校驗車牌 (checkCarNO)
              </button>
              <button type="button" class="btn btn-outline" :disabled="loading" @click="handleGetRemainSpace">
                更新剩餘車位 (getRemainSpace)
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 2: 停車發票補登 -->
        <template v-else-if="activeTab === 'appendInvoice'">
          <form class="form-grid" @submit.prevent="handleAppendInvoice">
            <div class="field">
              <label>通路別 (channel) *</label>
              <select v-model="appendForm.channel">
                <option value="POS">POS</option>
                <option value="Service">Service（含遠端車牌驗證與 uncheck 校驗）</option>
                <option value="APS_UN">APS_UN（無人機日誌校驗）</option>
                <option value="APP">APP / 其他（含隨機碼校驗）</option>
              </select>
            </div>
            <div class="field">
              <label>發票號碼 (invoiceNo) *</label>
              <input v-model.trim="appendForm.invoiceNo" type="text" required placeholder="例如 AB12345678" />
            </div>
            <div class="field">
              <label>車牌號碼 (carNo) *</label>
              <input v-model.trim="appendForm.carNo" type="text" required placeholder="例如 ABC-1234" />
            </div>
            <div class="field">
              <label>隨機碼 (randomNo)</label>
              <input v-model.trim="appendForm.randomNo" type="text" placeholder="4 碼隨機碼或 uncheck" />
            </div>
            <div class="field">
              <label>發票日期 (invoiceDate)</label>
              <input v-model.trim="appendForm.invoiceDate" type="text" placeholder="YYYY-MM-DD" />
            </div>
            <div class="field">
              <label>發票時間 (invoiceTime)</label>
              <input v-model.trim="appendForm.invoiceTime" type="text" placeholder="HH:mm:ss" />
            </div>
            <div class="field">
              <label>據點 (center)</label>
              <input v-model.trim="appendForm.center" type="text" placeholder="例如 BY001" />
            </div>
            <div class="field">
              <label>交易類別 (tranXType)</label>
              <select v-model.number="appendForm.tranXType">
                <option :value="0">0（一般寫入）</option>
                <option :value="1">1（負向/折讓金額寫入）</option>
              </select>
            </div>
            <div class="field">
              <label>櫃位代碼 (counterId)</label>
              <input v-model.trim="appendForm.counterId" type="text" />
            </div>
            <div class="field">
              <label>會員卡號 (cardNo)</label>
              <input v-model.trim="appendForm.cardNo" type="text" />
            </div>
            <div class="field">
              <label>折抵消費金額 (promoteAmt)</label>
              <input v-model.number="appendForm.promoteAmt" type="number" step="0.01" min="0" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                送出停車發票補登 (appendInvoice4Parking)
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 3: 停車折抵試算與同步 -->
        <template v-else-if="activeTab === 'discountSync'">
          <form class="form-grid" @submit.prevent="handleGetDiscount">
            <div class="field">
              <label>據點 (center)</label>
              <input v-model.trim="discountQueryForm.center" type="text" placeholder="例如 BY001" />
            </div>
            <div class="field">
              <label>會員/TS 卡號 (cardNo)</label>
              <input v-model.trim="discountQueryForm.cardNo" type="text" placeholder="例如 TS... 或會員卡號" />
            </div>
            <div class="field">
              <label>車牌號碼 (carNo)</label>
              <input v-model.trim="discountQueryForm.carNo" type="text" placeholder="例如 ABC-1234" />
            </div>
            <div class="field">
              <label>消費金額 (promoteAmt)</label>
              <input v-model.number="discountQueryForm.promoteAmt" type="number" min="0" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                試算停車折抵 (getDiscount)
              </button>
            </div>
          </form>

          <hr class="divider" />

          <h3 class="section-title mb-8">折抵結果同步至系統 (POST /sync)</h3>
          <form class="form-grid" @submit.prevent="handleSyncDiscount">
            <div class="field">
              <label>會員編號 (userId)</label>
              <input v-model.trim="syncForm.userId" type="text" />
            </div>
            <div class="field">
              <label>會員姓名 (userName)</label>
              <input v-model.trim="syncForm.userName" type="text" />
            </div>
            <div class="field">
              <label>據點 (center)</label>
              <input v-model.trim="syncForm.center" type="text" />
            </div>
            <div class="field">
              <label>卡號 (cardNo)</label>
              <input v-model.trim="syncForm.cardNo" type="text" />
            </div>
            <div class="field">
              <label>車牌號碼 (carNo) *</label>
              <input v-model.trim="syncForm.carNo" type="text" required />
            </div>
            <div class="field">
              <label>折抵主鍵流水號 (pNo)</label>
              <input v-model.number="syncForm.pNo" type="number" />
            </div>
            <div class="field">
              <label>是否月租/租賃 (isRent)</label>
              <select v-model="syncForm.isRent">
                <option value="N">N</option>
                <option value="Y">Y</option>
              </select>
            </div>
            <div class="field">
              <label>進場時間 (enterDt)</label>
              <input v-model.trim="syncForm.enterDt" type="text" placeholder="YYYY-MM-DD HH:mm:ss" />
            </div>
            <div class="field">
              <label>出場時間 (exitDt)</label>
              <input v-model.trim="syncForm.exitDt" type="text" placeholder="YYYY-MM-DD HH:mm:ss" />
            </div>
            <div class="field">
              <label>停車時數 (parkingHour)</label>
              <input v-model.number="syncForm.parkingHour" type="number" step="0.5" min="0" />
            </div>
            <div class="field">
              <label>停車費 (parkingFee)</label>
              <input v-model.number="syncForm.parkingFee" type="number" min="0" />
            </div>
            <div class="field">
              <label>折抵金額 (discFee)</label>
              <input v-model.number="syncForm.discFee" type="number" min="0" />
            </div>
            <div class="field">
              <label>應付金額 (payAmt)</label>
              <input v-model.number="syncForm.payAmt" type="number" min="0" />
            </div>
            <div class="field">
              <label>已付金額 (paidAmt)</label>
              <input v-model.number="syncForm.paidAmt" type="number" min="0" />
            </div>
            <div class="field">
              <label>總折抵時數 (totDiscHour)</label>
              <input v-model.number="syncForm.totDiscHour" type="number" step="0.5" min="0" />
            </div>
            <div class="field">
              <label>實際折抵時數 (realDiscHour)</label>
              <input v-model.number="syncForm.realDiscHour" type="number" step="0.5" min="0" />
            </div>
            <div class="field">
              <label>其他折抵金額 (otherDiscFee)</label>
              <input v-model.number="syncForm.otherDiscFee" type="number" min="0" />
            </div>
            <div class="field">
              <label>其他折抵時數 (otherDiscHour)</label>
              <input v-model.number="syncForm.otherDiscHour" type="number" step="0.5" min="0" />
            </div>

            <!-- 折抵明細陣列編輯 -->
            <div class="wide-col">
              <div class="section-header mb-8">
                <span class="sub-label">折抵明細清單 (discount)</span>
                <button type="button" class="btn btn-outline btn-sm" @click="addDiscountItem">
                  + 新增折抵項目
                </button>
              </div>
              <div v-if="syncForm.discount.length === 0" class="empty-hint">
                目前無折抵項目，可先執行「試算停車折抵」帶入或手動新增。
              </div>
              <div v-for="(item, idx) in syncForm.discount" :key="idx" class="discount-row">
                <input v-model.trim="item.discId" type="text" placeholder="discId (如 vip_common)" />
                <input v-model.trim="item.discName" type="text" placeholder="discName" />
                <input v-model.number="item.discHour" type="number" step="0.5" placeholder="discHour" />
                <input v-model.number="item.pNo" type="number" placeholder="pNo" />
                <select v-model="item.modify">
                  <option value="Y">modify: Y</option>
                  <option value="N">modify: N</option>
                </select>
                <select v-model="item.isUsed">
                  <option value="N">isUsed: N</option>
                  <option value="Y">isUsed: Y</option>
                </select>
                <button type="button" class="btn btn-danger btn-sm" @click="removeDiscountItem(idx)">
                  移除
                </button>
              </div>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-secondary" :disabled="loading">
                同步折抵與交易資訊 (sync)
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 4: 解除已綁定卡號折抵 -->
        <template v-else>
          <form class="form-grid" @submit.prevent="handleDelCardNo">
            <div class="field">
              <label>據點 (center) *</label>
              <input v-model.trim="delCardForm.center" type="text" required placeholder="例如 BY001" />
            </div>
            <div class="field">
              <label>卡號 (cardNo) *</label>
              <input v-model.trim="delCardForm.cardNo" type="text" required />
            </div>
            <div class="field">
              <label>折抵流水號 (pNo) *</label>
              <input v-model.number="delCardForm.pNo" type="number" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-secondary" :disabled="loading">
                刪除/取消已綁定卡號 (delCardNO)
              </button>
            </div>
          </form>
        </template>

        <!-- 折抵試算明細表 -->
        <div v-if="discountRows.length > 0" class="table-wrap mt-16">
          <div class="section-header mb-8">
            <h3 class="section-title">折抵明細試算結果</h3>
            <span class="stat-pill">共 <strong>{{ discountRows.length }}</strong> 項</span>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>pNo</th>
                <th>discId</th>
                <th>discName</th>
                <th>discHour</th>
                <th>modify</th>
                <th>isUsed</th>
                <th>bookingDate</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, idx) in discountRows" :key="idx">
                <td class="mono">{{ idx + 1 }}</td>
                <td class="mono">{{ formatCell(row.pNo) }}</td>
                <td class="mono">{{ formatCell(row.discId) }}</td>
                <td>{{ formatCell(row.discName) }}</td>
                <td class="mono">{{ formatCell(row.discHour) }}</td>
                <td class="mono">{{ formatCell(row.modify) }}</td>
                <td class="mono">{{ formatCell(row.isUsed) }}</td>
                <td class="mono">{{ formatCell(row.bookingDate) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 單筆物件回應明細 -->
        <div v-if="objectEntries.length > 0" class="result-panel mt-16">
          <h3 class="section-title mb-8">最新單筆回應內容</h3>
          <dl class="kv-grid">
            <div v-for="[k, v] in objectEntries" :key="k">
              <dt>{{ k }}</dt>
              <dd class="mono">{{ formatCell(v) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 近期操作紀錄 -->
        <div class="table-wrap mt-16">
          <h3 class="section-title mb-8">近期操作紀錄</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>端點</th>
                <th>狀態</th>
                <th>訊息</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="logs.length === 0">
                <td colspan="4" class="empty-td">尚無操作紀錄</td>
              </tr>
              <tr v-for="(item, idx) in logs" :key="idx">
                <td class="mono">{{ item.time }}</td>
                <td class="mono">{{ item.endpoint }}</td>
                <td>
                  <span :class="['pill', item.ok ? 'pill-ok' : 'pill-err']">
                    {{ item.ok ? '成功' : '失敗' }}
                  </span>
                </td>
                <td>{{ item.message }}</td>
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
import { parkingApi } from '@/api/parkingApi';

const tabs = [
  { key: 'checkSpace', label: '車牌校驗與剩餘車位' },
  { key: 'appendInvoice', label: '停車發票補登' },
  { key: 'discountSync', label: '停車折抵試算與同步' },
  { key: 'delCard', label: '解除已綁定卡號' },
];

const activeTab = ref('checkSpace');
const loading = ref(false);
const latestResult = ref(null);
const spaceInfo = ref(null);
const logs = ref([]);

const alert = reactive({
  isError: false,
  message: '',
});

const carCheckForm = reactive({
  carNo: '',
});

const appendForm = reactive({
  channel: 'POS',
  invoiceNo: '',
  carNo: '',
  randomNo: '',
  invoiceDate: '',
  invoiceTime: '',
  center: 'BY001',
  tranXType: 0,
  counterId: '',
  cardNo: '',
  promoteAmt: 0,
});

const discountQueryForm = reactive({
  center: 'BY001',
  cardNo: '',
  carNo: '',
  promoteAmt: 0,
});

const syncForm = reactive({
  userId: '',
  userName: '',
  center: 'BY001',
  cardNo: '',
  carNo: '',
  pNo: -1,
  isRent: 'N',
  enterDt: '',
  exitDt: '',
  parkingHour: 0,
  parkingFee: 0,
  discFee: 0,
  payAmt: 0,
  paidAmt: 0,
  totDiscHour: 0,
  realDiscHour: 0,
  otherDiscFee: 0,
  otherDiscHour: 0,
  discount: [],
});

const delCardForm = reactive({
  center: 'BY001',
  cardNo: '',
  pNo: '',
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
  spaceInfo.value = null;
  logs.value = [];
  notify(false, '');
}

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

const discountRows = computed(() =>
  Array.isArray(latestResult.value?.discount) ? latestResult.value.discount : []
);

const objectEntries = computed(() => {
  const data = latestResult.value;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  return Object.entries(data).filter(
    ([k, v]) => k !== 'discount' && v !== null && v !== undefined && v !== ''
  );
});

function recordLog(endpoint, ok, message) {
  logs.value.unshift({
    time: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
    endpoint,
    ok,
    message,
  });
}

async function runAction(endpoint, fn, successText) {
  loading.value = true;
  notify(false, '');
  try {
    const res = await fn();
    latestResult.value = res;
    const msg =
      typeof successText === 'function' ? successText(res) : res?.message || successText || '執行完成';
    const isLogicalFail = res && typeof res === 'object' && res.yn === 'N';
    notify(Boolean(isLogicalFail), msg);
    recordLog(endpoint, !isLogicalFail, msg);
    return res;
  } catch (err) {
    latestResult.value = null;
    const msg = `作業失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
    return null;
  } finally {
    loading.value = false;
  }
}

function addDiscountItem() {
  syncForm.discount.push({
    discId: '',
    discName: '',
    discHour: 0,
    pNo: null,
    modify: 'Y',
    isUsed: 'N',
  });
}

function removeDiscountItem(idx) {
  syncForm.discount.splice(idx, 1);
}

function handleCheckCarNo() {
  runAction(
    '/Parking/checkCarNO',
    () => parkingApi.checkCarNo(carCheckForm.carNo),
    (res) => `${res?.code || ''} ${res?.message || '車牌校驗完成'}`.trim()
  );
}

async function handleGetRemainSpace() {
  const res = await runAction(
    '/Parking/getRemainSpace',
    () => parkingApi.getRemainSpace(),
    (data) => `汽車剩餘 ${data?.car ?? '-'} 位、機車剩餘 ${data?.motor ?? '-'} 位`
  );
  if (res) {
    spaceInfo.value = res;
  }
}

function handleAppendInvoice() {
  runAction(
    '/InvoiceParking/appendInvoice4Parking',
    () => parkingApi.appendInvoice4Parking(appendForm),
    (res) => `${res?.code || ''} ${res?.message || '發票補登完成'}`.trim()
  );
}

async function handleGetDiscount() {
  const res = await runAction(
    '/Parking/getDiscount',
    () => parkingApi.getDiscount(discountQueryForm),
    (data) =>
      data?.isRent === 'Y'
        ? `租賃車（${data?.userName || ''}）`
        : `試算完成，主鍵 pNo=${data?.pNo ?? '-'}，共 ${data?.discount?.length ?? 0} 項折抵`
  );

  if (res && typeof res === 'object') {
    syncForm.userId = res.userId || res.userNo || '';
    syncForm.userName = res.userName || '';
    syncForm.center = discountQueryForm.center || syncForm.center;
    syncForm.cardNo = res.cardNo || discountQueryForm.cardNo || '';
    syncForm.carNo = res.carNo || discountQueryForm.carNo || '';
    syncForm.pNo = res.pNo ?? -1;
    syncForm.isRent = res.isRent || 'N';
    syncForm.discount = Array.isArray(res.discount)
      ? res.discount.map((d) => ({
          discId: d.discId || '',
          discName: d.discName || '',
          discHour: Number(d.discHour ?? 0),
          pNo: d.pNo ?? null,
          modify: d.modify || 'N',
          isUsed: d.isUsed || 'N',
        }))
      : [];
  }
}

function handleSyncDiscount() {
  runAction(
    '/Parking/sync',
    () => parkingApi.syncDiscount(syncForm),
    (res) => `${res?.code || ''} ${res?.message || '折抵同步完成'}`.trim()
  );
}

function handleDelCardNo() {
  runAction(
    '/Parking/delCardNO',
    () => parkingApi.delCardNo(delCardForm),
    (res) => `${res?.code || ''} ${res?.message || '解除綁定完成'}`.trim()
  );
}
</script>

<style scoped>
.pss-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.pss-container {
  max-width: 1320px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.pss-header {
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
.pss-header h2 {
  margin: 0;
  font-size: 20px;
}
.pss-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.space-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}
.space-card {
  background: #fff;
  padding: 14px 18px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.space-label {
  font-size: 12px;
  color: #6b7280;
}
.space-num {
  font-size: 24px;
  color: #1e40af;
}
.space-status {
  font-size: 14px;
  color: #111827;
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
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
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
.field input,
.field select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.form-actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.divider {
  border: none;
  border-top: 1px solid #e5e7eb;
  margin: 22px 0;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.sub-label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}
.empty-hint {
  font-size: 12px;
  color: #6b7280;
  padding: 8px 0;
}
.discount-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)) auto;
  gap: 8px;
  margin-bottom: 8px;
  align-items: center;
}
.discount-row input,
.discount-row select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 6px 8px;
  font-size: 12px;
  background: #fff;
}
.stat-pill {
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 12px;
  color: #374151;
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
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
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
.mb-8 {
  margin-bottom: 8px;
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
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-secondary {
  background: #4b5563;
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