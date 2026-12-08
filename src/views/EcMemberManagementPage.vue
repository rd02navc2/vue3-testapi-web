<template>
  <div class="ec-member-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>EC 會員資料、點數與歸戶轉正管理</h2>
          <p class="sub">整合會員與點數查詢、暫存會員註冊、資料更新、扣點交易、歸戶與轉正作業（/Surrounding/rest/ec/Member）</p>
        </div>
        <button type="button" class="btn btn-outline" @click="clearMessages">
          清除提示訊息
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

        <!-- Tab 1: 會員與點數查詢 (getMemberByID / getPointByID / getPointHistByID) -->
        <template v-if="activeTab === 'query'">
          <form class="form-grid" @submit.prevent="handleQueryAll">
            <div class="field">
              <label>會員／身分證 ID (id) *</label>
              <input
                v-model.trim="queryForm.id"
                type="text"
                required
                placeholder="請輸入會員 ID 或身分證字號"
              />
            </div>

            <div class="field">
              <label>點數明細起日 (startDate)</label>
              <input v-model="queryForm.startDate" type="date" />
            </div>

            <div class="field">
              <label>點數明細迄日 (endDate)</label>
              <input v-model="queryForm.endDate" type="date" />
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '查詢中...' : '查詢會員、點數與明細' }}
              </button>
              <button
                type="button"
                class="btn btn-outline"
                :disabled="loading || !queryForm.id"
                @click="handleQueryMemberAndPointOnly"
              >
                僅查主檔與點數
              </button>
            </div>
          </form>

          <div class="two-col mt-16">
            <div class="sub-card">
              <h3 class="section-title mb-8">會員基本資料 (LPK_FILE)</h3>
              <div v-if="memberEntries.length === 0" class="empty-box">尚無會員資料</div>
              <dl v-else class="kv-grid">
                <div v-for="[k, v] in memberEntries" :key="k">
                  <dt>{{ k }}</dt>
                  <dd class="mono">{{ formatCell(v) }}</dd>
                </div>
              </dl>
            </div>

            <div class="sub-card">
              <h3 class="section-title mb-8">點數主檔資料 (LPJ_FILE)</h3>
              <div v-if="pointEntries.length === 0" class="empty-box">尚無點數主檔資料</div>
              <dl v-else class="kv-grid">
                <div v-for="[k, v] in pointEntries" :key="k">
                  <dt>{{ k }}</dt>
                  <dd class="mono">{{ formatCell(v) }}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div class="table-wrap mt-16">
            <div class="table-header-row mb-8">
              <h3 class="section-title">點數歷史明細 (LSM_FILE)</h3>
              <span class="stat-pill">共 <strong>{{ pointHistRows.length }}</strong> 筆</span>
            </div>
            <table class="data-table">
              <thead>
                <tr v-if="histColumns.length > 0">
                  <th>#</th>
                  <th v-for="col in histColumns" :key="col">{{ col }}</th>
                </tr>
                <tr v-else>
                  <th>明細資料</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="pointHistRows.length === 0">
                  <td :colspan="histColumns.length + 1" class="empty-td">
                    {{ loading ? '查詢中...' : '尚無點數歷史明細' }}
                  </td>
                </tr>
                <tr v-for="(row, idx) in pointHistRows" :key="idx">
                  <td class="mono">{{ idx + 1 }}</td>
                  <td v-for="col in histColumns" :key="col">{{ formatCell(row[col]) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 2: 暫存會員註冊與通訊更新 (addTempMember / updMemberByID) -->
        <template v-else-if="activeTab === 'profile'">
          <div class="two-col">
            <form class="sub-card" @submit.prevent="handleAddTempMember">
              <h3 class="section-title">註冊暫存會員 (addTempMember)</h3>
              <p class="hint">同時建立暫存會員基本檔 (LPK) 與點數主檔 (LPJ)</p>
              <div class="form-grid mt-10">
                <div class="field">
                  <label>據點代號 (center) *</label>
                  <input v-model.trim="tempForm.center" type="text" required placeholder="例如：BY001" />
                </div>
                <div class="field">
                  <label>暫存卡號 (cardNo) *</label>
                  <input v-model.trim="tempForm.cardNo" type="text" required placeholder="請輸入卡號" />
                </div>
              </div>
              <div class="actions mt-12">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  {{ loading ? '送出中...' : '新增暫存會員' }}
                </button>
              </div>
            </form>

            <form class="sub-card" @submit.prevent="handleUpdateMember">
              <h3 class="section-title">更新會員通訊資料 (updMemberByID)</h3>
              <p class="hint">依會員 ID 更新手機、Email 與聯絡地址</p>
              <div class="form-grid mt-10">
                <div class="field">
                  <label>會員 ID (id) *</label>
                  <input v-model.trim="updateForm.id" type="text" required placeholder="請輸入會員 ID" />
                </div>
                <div class="field">
                  <label>手機號碼 (mobile)</label>
                  <input v-model.trim="updateForm.mobile" type="text" placeholder="例如：0912345678" />
                </div>
                <div class="field">
                  <label>電子信箱 (email)</label>
                  <input v-model.trim="updateForm.email" type="email" placeholder="user@example.com" />
                </div>
                <div class="field wide-col">
                  <label>通訊地址 (addr)</label>
                  <input v-model.trim="updateForm.addr" type="text" placeholder="請輸入聯絡地址" />
                </div>
              </div>
              <div class="actions mt-12">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  {{ loading ? '更新中...' : '儲存通訊資料' }}
                </button>
              </div>
            </form>
          </div>
        </template>

        <!-- Tab 3: 點數交易作業 (processPoint) -->
        <template v-else-if="activeTab === 'point'">
          <form class="form-grid" @submit.prevent="handleProcessPoint">
            <div class="field">
              <label>據點代號 (center) *</label>
              <input v-model.trim="pointTxForm.center" type="text" required placeholder="例如：BY001" />
            </div>

            <div class="field">
              <label>專櫃代號 (counterId) *</label>
              <input v-model.trim="pointTxForm.counterId" type="text" required placeholder="請輸入專櫃代號" />
            </div>

            <div class="field">
              <label>會員卡號 (cardNo) *</label>
              <input v-model.trim="pointTxForm.cardNo" type="text" required placeholder="請輸入會員卡號" />
            </div>

            <div class="field">
              <label>會員內部 ID (userId) *</label>
              <input v-model.trim="pointTxForm.userId" type="text" required placeholder="LPK01 / LPJ01" />
            </div>

            <div class="field">
              <label>會員姓名 (userName)</label>
              <input v-model.trim="pointTxForm.userName" type="text" placeholder="選填" />
            </div>

            <div class="field">
              <label>消費金額 (amt) *</label>
              <input v-model.number="pointTxForm.amt" type="number" step="1" required />
            </div>

            <div class="field">
              <label>異動點數 (point) *</label>
              <input v-model.number="pointTxForm.point" type="number" step="1" required />
            </div>

            <div class="field">
              <label>操作人員 (loginId) *</label>
              <input v-model.trim="pointTxForm.loginId" type="text" required placeholder="例如：admin" />
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '交易處理中...' : '送出點數交易 (processPoint)' }}
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 4: 暫存卡歸戶與轉正 (doHouseHold / doFormal) -->
        <template v-else>
          <div class="two-col">
            <form class="sub-card" @submit.prevent="handleDoHouseHold">
              <h3 class="section-title">暫存卡歸戶至正式主卡 (doHouseHold)</h3>
              <p class="hint">僅限狀態為 000 的暫存卡歸戶至 7708 / EC / APP / TS 開頭主卡</p>
              <div class="form-grid mt-10">
                <div class="field">
                  <label>暫存會員卡號 (cardNo) *</label>
                  <input v-model.trim="houseHoldForm.cardNo" type="text" required placeholder="狀態 000 暫存卡號" />
                </div>
                <div class="field">
                  <label>正式會員身分證／ID (id) *</label>
                  <input v-model.trim="houseHoldForm.id" type="text" required placeholder="正式會員身分證字號" />
                </div>
              </div>
              <div class="actions mt-12">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  {{ loading ? '歸戶中...' : '執行卡片歸戶' }}
                </button>
              </div>

              <div v-if="mergedPointEntries.length > 0" class="merged-box mt-12">
                <div class="merged-title">歸戶後最新主卡點數狀態 (LPJ_FILE)</div>
                <dl class="kv-grid">
                  <div v-for="[k, v] in mergedPointEntries" :key="k">
                    <dt>{{ k }}</dt>
                    <dd class="mono">{{ formatCell(v) }}</dd>
                  </div>
                </dl>
              </div>
            </form>

            <form class="sub-card" @submit.prevent="handleDoFormal">
              <h3 class="section-title">暫存會員升級正式會員 (doFormal)</h3>
              <p class="hint">依身分證字號第 2 碼自動判定性別，並將卡片轉為 EC 正式卡</p>
              <div class="form-grid mt-10">
                <div class="field">
                  <label>暫存會員卡號 (cardNo) *</label>
                  <input v-model.trim="formalForm.cardNo" type="text" required placeholder="狀態 000 暫存卡號" />
                </div>
                <div class="field">
                  <label>會員姓名 (userName) *</label>
                  <input v-model.trim="formalForm.userName" type="text" required placeholder="請輸入姓名" />
                </div>
                <div class="field">
                  <label>身分證字號 (id) *</label>
                  <input v-model.trim="formalForm.id" type="text" required placeholder="例如：A123456789" />
                </div>
                <div class="field">
                  <label>出生日期 (birthday)</label>
                  <input v-model="formalForm.birthday" type="date" />
                </div>
                <div class="field">
                  <label>手機號碼 (mobile)</label>
                  <input v-model.trim="formalForm.mobile" type="text" placeholder="0912345678" />
                </div>
                <div class="field">
                  <label>電子信箱 (email)</label>
                  <input v-model.trim="formalForm.email" type="email" placeholder="user@example.com" />
                </div>
                <div class="field wide-col">
                  <label>聯絡地址 (addr)</label>
                  <input v-model.trim="formalForm.addr" type="text" placeholder="請輸入聯絡地址" />
                </div>
              </div>
              <div class="actions mt-12">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  {{ loading ? '升級處理中...' : '升級為正式會員' }}
                </button>
              </div>
            </form>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { ecmemberApi22 } from '@/api/ecmemberApi22';

const tabs = [
  { key: 'query', label: '會員與點數查詢' },
  { key: 'profile', label: '暫存註冊與通訊更新' },
  { key: 'point', label: '點數扣點交易' },
  { key: 'upgrade', label: '暫存歸戶與轉正' },
];

const activeTab = ref('query');
const loading = ref(false);

const alert = reactive({
  isError: false,
  message: '',
});

function notify(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function clearMessages() {
  notify(false, '');
}

function switchTab(key) {
  activeTab.value = key;
  clearMessages();
}

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function nonEmptyEntries(obj) {
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && v !== '');
}

function collectColumns(rows) {
  const set = new Set();
  for (const r of rows || []) {
    if (r && typeof r === 'object') {
      Object.keys(r).forEach((k) => {
        if (r[k] !== null && r[k] !== undefined) set.add(k);
      });
    }
  }
  if (set.size === 0 && rows?.length > 0) {
    Object.keys(rows[0]).forEach((k) => set.add(k));
  }
  return Array.from(set);
}

function getDefaultDateRange() {
  const now = new Date();
  const end = now.toISOString().slice(0, 10);
  const startObj = new Date(now);
  startObj.setMonth(startObj.getMonth() - 3);
  const start = startObj.toISOString().slice(0, 10);
  return { start, end };
}

// --- Tab 1: 會員與點數查詢 ---
const defaultRange = getDefaultDateRange();
const queryForm = reactive({
  id: '',
  startDate: defaultRange.start,
  endDate: defaultRange.end,
});

const memberDetail = ref(null);
const pointDetail = ref(null);
const pointHistRows = ref([]);

const memberEntries = computed(() => nonEmptyEntries(memberDetail.value));
const pointEntries = computed(() => nonEmptyEntries(pointDetail.value));
const histColumns = computed(() => collectColumns(pointHistRows.value));

async function handleQueryMemberAndPointOnly() {
  if (!queryForm.id) return;
  loading.value = true;
  clearMessages();
  try {
    const [mRes, pRes] = await Promise.all([
      ecmemberApi22.getMemberById(queryForm.id),
      ecmemberApi22.getPointById(queryForm.id),
    ]);
    memberDetail.value = mRes;
    pointDetail.value = pRes;
    notify(false, '會員主檔與點數主檔查詢完成');
  } catch (err) {
    notify(true, `查詢失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function handleQueryAll() {
  if (!queryForm.id) return;
  if (queryForm.startDate && queryForm.endDate && queryForm.startDate > queryForm.endDate) {
    notify(true, '點數明細起日不可晚於迄日');
    return;
  }
  loading.value = true;
  clearMessages();
  try {
    const [mRes, pRes, hRes] = await Promise.all([
      ecmemberApi22.getMemberById(queryForm.id),
      ecmemberApi22.getPointById(queryForm.id),
      queryForm.startDate && queryForm.endDate
        ? ecmemberApi22.getPointHistById(queryForm.id, queryForm.startDate, queryForm.endDate)
        : Promise.resolve([]),
    ]);
    memberDetail.value = mRes;
    pointDetail.value = pRes;
    pointHistRows.value = hRes;
    notify(false, `查詢完成（點數明細共 ${pointHistRows.value.length} 筆）`);
  } catch (err) {
    notify(true, `查詢會員與點數資料失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

// --- Tab 2: 暫存註冊與通訊更新 ---
const tempForm = reactive({
  center: 'BY001',
  cardNo: '',
});

const updateForm = reactive({
  id: '',
  mobile: '',
  email: '',
  addr: '',
});

async function handleAddTempMember() {
  if (!tempForm.center || !tempForm.cardNo) return;
  loading.value = true;
  clearMessages();
  try {
    const res = await ecmemberApi22.addTempMember({ ...tempForm });
    notify(false, res?.message || `暫存會員 ${tempForm.cardNo} 註冊完成`);
    tempForm.cardNo = '';
  } catch (err) {
    notify(true, `註冊暫存會員失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function handleUpdateMember() {
  if (!updateForm.id) return;
  loading.value = true;
  clearMessages();
  try {
    const res = await ecmemberApi22.updateMemberById({ ...updateForm });
    notify(false, res?.message || `會員 ${updateForm.id} 通訊資料更新完成`);
  } catch (err) {
    notify(true, `更新會員通訊資料失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

// --- Tab 3: 點數交易作業 ---
const pointTxForm = reactive({
  center: 'BY001',
  counterId: '',
  cardNo: '',
  userId: '',
  userName: '',
  amt: 0,
  point: 0,
  loginId: 'admin',
});

async function handleProcessPoint() {
  if (!window.confirm(`確定對卡號「${pointTxForm.cardNo}」執行異動點數 ${pointTxForm.point} 的交易？`)) {
    return;
  }
  loading.value = true;
  clearMessages();
  try {
    const res = await ecmemberApi22.processPoint({ ...pointTxForm });
    notify(false, res?.message || '點數交易處理完成');
  } catch (err) {
    notify(true, `點數交易失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

// --- Tab 4: 暫存歸戶與轉正 ---
const houseHoldForm = reactive({
  cardNo: '',
  id: '',
});
const mergedPointResult = ref(null);
const mergedPointEntries = computed(() => nonEmptyEntries(mergedPointResult.value));

const formalForm = reactive({
  cardNo: '',
  userName: '',
  id: '',
  birthday: '',
  mobile: '',
  email: '',
  addr: '',
});

async function handleDoHouseHold() {
  if (!houseHoldForm.cardNo || !houseHoldForm.id) return;
  if (!window.confirm(`確定將暫存卡「${houseHoldForm.cardNo}」歸戶至正式會員「${houseHoldForm.id}」？`)) {
    return;
  }
  loading.value = true;
  clearMessages();
  try {
    mergedPointResult.value = await ecmemberApi22.doHouseHold({ ...houseHoldForm });
    notify(false, '暫存卡歸戶完成，已更新主卡點數狀態');
  } catch (err) {
    mergedPointResult.value = null;
    notify(true, `暫存卡歸戶失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function handleDoFormal() {
  if (!formalForm.cardNo || !formalForm.userName || !formalForm.id) return;
  if (!window.confirm(`確定將暫存卡「${formalForm.cardNo}」升級為正式會員（${formalForm.userName}）？`)) {
    return;
  }
  loading.value = true;
  clearMessages();
  try {
    const payload = {
      ...formalForm,
      birthday: formalForm.birthday || null,
    };
    const res = await ecmemberApi22.doFormal(payload);
    notify(false, res?.message || '已成功升級為正式會員');
  } catch (err) {
    notify(true, `升級正式會員失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.ec-member-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1260px;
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
.two-col {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
  gap: 16px;
}
.sub-card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  background: #fcfcfd;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.hint {
  margin: 4px 0 0;
  font-size: 12px;
  color: #6b7280;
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
.field input {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.form-actions,
.actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.kv-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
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
.empty-box {
  font-size: 13px;
  color: #9ca3af;
  padding: 12px 0;
}
.merged-box {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  border-radius: 6px;
  padding: 12px;
}
.merged-title {
  font-size: 12px;
  font-weight: 700;
  color: #065f46;
  margin-bottom: 8px;
}
.table-header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.stat-pill {
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 12px;
  color: #374151;
}
.mb-8 {
  margin-bottom: 8px;
}
.mt-10 {
  margin-top: 10px;
}
.mt-12 {
  margin-top: 12px;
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