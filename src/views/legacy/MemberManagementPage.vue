<template>
  <div class="member-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>會員建檔、聯絡資料、點數與歸戶作業</h2>
          <p class="sub">整合 /Surrounding/rest/app/Member 會員卡號、點數、聯絡資料、歸戶與轉正端點</p>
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

        <!-- Tab 1: 卡片檢查與臨時會員建檔 -->
        <template v-if="activeTab === 'tempMember'">
          <form class="form-grid" @submit.prevent="handleCheckExistLpk">
            <div class="field wide-col">
              <label>檢查卡片／會員 ID 是否存在 (isExistLPK) *</label>
              <div class="inline-row">
                <input v-model.trim="existForm.memberID" type="text" required placeholder="請輸入會員 ID 或卡號" />
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  {{ loading ? '檢查中...' : '檢查 LPK' }}
                </button>
              </div>
            </div>
          </form>

          <form class="form-grid mt-16" @submit.prevent="handleAddTempMember">
            <div class="field">
              <label>據點代碼 (center) *</label>
              <input v-model.trim="tempForm.center" type="text" required placeholder="例如：BY001" />
            </div>
            <div class="field">
              <label>會員編號 (memberId) *</label>
              <input v-model.trim="tempForm.memberId" type="text" required placeholder="請輸入會員編號" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                新增一般臨時會員
              </button>
              <button type="button" class="btn btn-secondary" :disabled="loading" @click="handleAddRsTempMember">
                新增 RS 臨時會員
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 2: 聯絡資料查詢與更新 -->
        <template v-else-if="activeTab === 'contact'">
          <form class="form-grid" @submit.prevent="handleQueryContact">
            <div class="field">
              <label>查詢方式 *</label>
              <select v-model="contactQueryForm.mode">
                <option value="memberId">依會員編號 (getMemberContact)</option>
                <option value="id">依身分證／ID (getMemberContactByID)</option>
                <option value="cardId">依卡號 (getMemberContactByCardID)</option>
                <option value="mainCard">依卡號查主卡 (getMainCard)</option>
              </select>
            </div>
            <div class="field">
              <label>查詢鍵值 *</label>
              <input v-model.trim="contactQueryForm.keyword" type="text" required placeholder="請輸入會員編號、ID 或卡號" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '查詢中...' : '查詢聯絡資料' }}
              </button>
            </div>
          </form>

          <form class="form-grid mt-16" @submit.prevent="handleUpdContact">
            <div class="field">
              <label>會員編號 (memberId) *</label>
              <input v-model.trim="contactUpdForm.memberId" type="text" required />
            </div>
            <div class="field">
              <label>手機 (mobile) *</label>
              <input v-model.trim="contactUpdForm.mobile" type="text" required />
            </div>
            <div class="field">
              <label>電子信箱 (email) *</label>
              <input v-model.trim="contactUpdForm.email" type="email" required />
            </div>
            <div class="field">
              <label>地址 (addr) *</label>
              <input v-model.trim="contactUpdForm.addr" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                更新會員聯絡資料
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 3: 卡片與點數查詢 -->
        <template v-else-if="activeTab === 'cardsPoints'">
          <form class="form-grid" @submit.prevent="handleQueryCardsOrPoint">
            <div class="field">
              <label>查詢項目 *</label>
              <select v-model="cardPointForm.mode">
                <option value="cardsByMemberId">依會員 ID 查所有卡片 (getAllCardByMemberID)</option>
                <option value="cardsById">依身分證 ID 查所有卡片 (getAllCardByID)</option>
                <option value="pointById">依身分證 ID 查點數 (getPointByID)</option>
              </select>
            </div>
            <div class="field">
              <label>查詢鍵值 *</label>
              <input v-model.trim="cardPointForm.keyword" type="text" required placeholder="請輸入會員 ID 或身分證 ID" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '查詢中...' : '執行查詢' }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 4: 會員歸戶與正式化轉正 -->
        <template v-else-if="activeTab === 'householdFormal'">
          <form class="form-grid" @submit.prevent="handleDoHouseHold">
            <div class="field">
              <label>臨時會員 ID (tempMemberId) *</label>
              <input v-model.trim="householdForm.tempMemberId" type="text" required />
            </div>
            <div class="field">
              <label>正式會員身分證 ID (id) *</label>
              <input v-model.trim="householdForm.id" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                執行會員歸戶 (doHouseHold)
              </button>
            </div>
          </form>

          <form class="form-grid mt-16" @submit.prevent="handleDoFormal">
            <div class="field">
              <label>臨時會員 ID (tempMemberId) *</label>
              <input v-model.trim="formalForm.tempMemberId" type="text" required />
            </div>
            <div class="field">
              <label>姓名 (name) *</label>
              <input v-model.trim="formalForm.name" type="text" required />
            </div>
            <div class="field">
              <label>身分證字號 (id) *</label>
              <input v-model.trim="formalForm.id" type="text" required />
            </div>
            <div class="field">
              <label>生日 (birthday) *</label>
              <input v-model.trim="formalForm.birthday" type="text" required placeholder="例如：1990-01-01" />
            </div>
            <div class="field">
              <label>手機 (mobile) *</label>
              <input v-model.trim="formalForm.mobile" type="text" required />
            </div>
            <div class="field">
              <label>信箱 (email) *</label>
              <input v-model.trim="formalForm.email" type="email" required />
            </div>
            <div class="field wide-col">
              <label>地址 (address) *</label>
              <input v-model.trim="formalForm.address" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                執行正式會員轉正 (doFormal)
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 5: 點數歷史紀錄 -->
        <template v-else>
          <form class="form-grid" @submit.prevent="handleQueryPointHist">
            <div class="field">
              <label>會員編號 (memberID) *</label>
              <input v-model.trim="histForm.memberID" type="text" required />
            </div>
            <div class="field">
              <label>起始日期 (startDate) *</label>
              <input v-model.trim="histForm.startDate" type="date" required />
            </div>
            <div class="field">
              <label>結束日期 (endDate) *</label>
              <input v-model.trim="histForm.endDate" type="date" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '查詢中...' : '查詢點數歷史' }}
              </button>
            </div>
          </form>
        </template>

        <!-- 列表型回應表格 -->
        <div v-if="listRows.length > 0" class="table-wrap mt-16">
          <div class="section-header mb-8">
            <h3 class="section-title">查詢結果清單</h3>
            <span class="stat-pill">共 <strong>{{ listRows.length }}</strong> 筆</span>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th v-for="col in listColumns" :key="col">{{ col }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, idx) in listRows" :key="idx">
                <td class="mono">{{ idx + 1 }}</td>
                <td v-for="col in listColumns" :key="col">{{ formatCell(row[col]) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 單筆物件回應明細 -->
        <div v-if="objectEntries.length > 0" class="result-panel mt-16">
          <h3 class="section-title mb-8">單筆作業回應內容</h3>
          <dl class="kv-grid">
            <div v-for="[k, v] in objectEntries" :key="k">
              <dt>{{ k }}</dt>
              <dd class="mono">{{ formatCell(v) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 操作紀錄 -->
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
import { memberApi } from '@/api/memberApi';

const tabs = [
  { key: 'tempMember', label: '卡片檢查與臨時會員' },
  { key: 'contact', label: '聯絡資料查詢／更新' },
  { key: 'cardsPoints', label: '卡片與點數查詢' },
  { key: 'householdFormal', label: '會員歸戶與轉正' },
  { key: 'pointHist', label: '點數歷史紀錄' },
];

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const activeTab = ref('tempMember');
const loading = ref(false);
const latestResult = ref(null);
const logs = ref([]);

const alert = reactive({
  isError: false,
  message: '',
});

const existForm = reactive({ memberID: '' });
const tempForm = reactive({ center: 'BY001', memberId: '' });

const contactQueryForm = reactive({ mode: 'memberId', keyword: '' });
const contactUpdForm = reactive({ memberId: '', mobile: '', email: '', addr: '' });

const cardPointForm = reactive({ mode: 'cardsByMemberId', keyword: '' });

const householdForm = reactive({ tempMemberId: '', id: '' });
const formalForm = reactive({
  tempMemberId: '',
  name: '',
  id: '',
  birthday: '',
  mobile: '',
  email: '',
  address: '',
});

const histForm = reactive({
  memberID: '',
  startDate: todayIso(),
  endDate: todayIso(),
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

const listRows = computed(() => (Array.isArray(latestResult.value) ? latestResult.value : []));

const listColumns = computed(() => {
  const set = new Set();
  for (const row of listRows.value) {
    if (row && typeof row === 'object') {
      Object.keys(row).forEach((k) => {
        if (row[k] !== null && row[k] !== undefined) set.add(k);
      });
    }
  }
  return Array.from(set);
});

const objectEntries = computed(() => {
  const data = latestResult.value;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  return Object.entries(data).filter(([, v]) => v !== null && v !== undefined && v !== '');
});

function recordLog(endpoint, ok, message) {
  logs.value.unshift({
    time: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
    endpoint,
    ok,
    message,
  });
}

async function handleCheckExistLpk() {
  loading.value = true;
  notify(false, '');
  const endpoint = `/isExistLPK/${existForm.memberID}`;
  try {
    const res = await memberApi.isExistLPK(existForm.memberID);
    latestResult.value = res;
    const msg = res?.message || 'LPK 檢查完成';
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `LPK 檢查失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleAddTempMember() {
  loading.value = true;
  notify(false, '');
  const endpoint = '/addTempMember';
  try {
    const res = await memberApi.addTempMember(tempForm.center, tempForm.memberId);
    latestResult.value = res;
    const msg = res?.message || `臨時會員 ${tempForm.memberId} 新增完成`;
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `新增臨時會員失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleAddRsTempMember() {
  if (!tempForm.center || !tempForm.memberId) return;
  loading.value = true;
  notify(false, '');
  const endpoint = '/addRSTempMember';
  try {
    const res = await memberApi.addRSTempMember(tempForm.center, tempForm.memberId);
    latestResult.value = res;
    const msg = res?.message || `RS 臨時會員 ${tempForm.memberId} 新增完成`;
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `新增 RS 臨時會員失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleQueryContact() {
  loading.value = true;
  notify(false, '');
  const { mode, keyword } = contactQueryForm;
  const map = {
    memberId: [`/getMemberContact/${keyword}`, () => memberApi.getMemberContact(keyword)],
    id: [`/getMemberContactByID/${keyword}`, () => memberApi.getMemberContactByID(keyword)],
    cardId: [`/getMemberContactByCardID/${keyword}`, () => memberApi.getMemberContactByCardID(keyword)],
    mainCard: [`/getMainCard/${keyword}`, () => memberApi.getMainCard(keyword)],
  };
  const [endpoint, fn] = map[mode];
  try {
    const res = await fn();
    latestResult.value = res;
    const msg = res ? '查詢會員聯絡資料完成' : '查無會員聯絡資料';
    notify(!res, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `查詢聯絡資料失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleUpdContact() {
  loading.value = true;
  notify(false, '');
  const endpoint = '/updMemberContact';
  try {
    const res = await memberApi.updMemberContact(contactUpdForm);
    latestResult.value = res;
    const msg = res?.message || '更新會員聯絡資料完成';
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `更新聯絡資料失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleQueryCardsOrPoint() {
  loading.value = true;
  notify(false, '');
  const { mode, keyword } = cardPointForm;
  const map = {
    cardsByMemberId: [`/getAllCardByMemberID/${keyword}`, () => memberApi.getAllCardByMemberID(keyword)],
    cardsById: [`/getAllCardByID/${keyword}`, () => memberApi.getAllCardByID(keyword)],
    pointById: [`/getPointByID/${keyword}`, () => memberApi.getPointByID(keyword)],
  };
  const [endpoint, fn] = map[mode];
  try {
    const res = await fn();
    latestResult.value = res;
    const msg = Array.isArray(res) ? `查詢完成，共 ${res.length} 筆卡片` : '點數查詢完成';
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `查詢失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleDoHouseHold() {
  loading.value = true;
  notify(false, '');
  const endpoint = '/doHouseHold';
  try {
    const res = await memberApi.doHouseHold(householdForm.tempMemberId, householdForm.id);
    latestResult.value = res;
    const msg = '會員歸戶完成';
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `會員歸戶失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleDoFormal() {
  loading.value = true;
  notify(false, '');
  const endpoint = '/doFormal';
  try {
    const res = await memberApi.doFormal(formalForm);
    latestResult.value = res;
    const msg = res?.message || '正式會員轉正完成';
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `正式會員轉正失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

async function handleQueryPointHist() {
  loading.value = true;
  notify(false, '');
  const endpoint = `/getPointHistByMemberID/${histForm.memberID}`;
  try {
    const res = await memberApi.getPointHistByMemberID(
      histForm.memberID,
      histForm.startDate,
      histForm.endDate
    );
    latestResult.value = res;
    const count = Array.isArray(res) ? res.length : 0;
    const msg = `查詢點數歷史完成，共 ${count} 筆`;
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `查詢點數歷史失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.member-page {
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
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
}
.wide-col {
  grid-column: 1 / -1;
}
.inline-row {
  display: flex;
  gap: 10px;
}
.inline-row input {
  flex: 1;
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
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.section-title {
  margin: 0;
  font-size: 15px;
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
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>