<template>
  <div class="member-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>Member 會員與點數作業 Dashboard</h1>
        <p class="dash-sub">完整串接全部 12 支 /Member API、Mock 開關與本地假資料</p>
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
      <button type="button" class="banner-x" @click="banner.text = ''">✕</button>
    </div>

    <!-- 1~4. 會員查詢區 -->
    <section class="panel">
      <div class="panel-head">
        <h2>會員查詢 (getMemberData / 4VipRoom / 4PD / 4Campaign)</h2>
        <div class="inline-actions">
          <input type="text" v-model.trim="memberQuery.card_id" placeholder="輸入 card_id" />
          <input type="text" v-model.trim="memberQuery.sno" placeholder="活動 sno" />
          <button type="button" class="btn btn-primary" :disabled="loading" @click="handleGetMemberData">
            會員點數
          </button>
          <button type="button" class="btn btn-secondary" :disabled="loading" @click="handleGetMemberVipRoom">
            VIP 廳資訊
          </button>
          <button type="button" class="btn btn-secondary" :disabled="loading" @click="handleGetMemberPD">
            PD 資訊
          </button>
          <button type="button" class="btn btn-info" :disabled="loading" @click="handleGetMemberCampaign">
            活動資格
          </button>
        </div>
      </div>

      <div class="grid-3">
        <div class="info-card">
          <h3>基本與點數 (getMemberData)</h3>
          <div><strong>姓名：</strong>{{ memberInfo.name || '-' }} ({{ memberInfo.user_id || '-' }})</div>
          <div><strong>生日：</strong>{{ memberInfo.birthday || '-' }}</div>
          <div><strong>總點數：</strong>{{ memberInfo.total_point ?? 0 }}</div>
        </div>
        <div class="info-card">
          <h3>VIP 廳 / PD 資訊</h3>
          <div><strong>電話：</strong>{{ vipRoomInfo.mobile || pdInfo.mobile || '-' }}</div>
          <div><strong>地址：</strong>{{ vipRoomInfo.address || pdInfo.address || '-' }}</div>
          <div><strong>預約/累計：</strong>{{ vipRoomInfo.rec_cnt ?? 0 }} / {{ vipRoomInfo.tot_rec_cnt ?? 0 }}</div>
        </div>
        <div class="info-card">
          <h3>活動資格 (getMember4Campaign)</h3>
          <div><strong>VIP 等級：</strong>{{ campaignInfo.vip_level || '-' }}</div>
          <div><strong>卡別：</strong>{{ campaignInfo.card_level || '-' }}</div>
          <div><strong>兌換次數：</strong>{{ campaignInfo.rec_cnt ?? 0 }} / {{ campaignInfo.tot_rec_cnt ?? 0 }}</div>
        </div>
      </div>
    </section>

    <!-- 5~8. VIP 名單、去年/今年明細、狀態更新 -->
    <section class="panel">
      <div class="panel-head">
        <h2>VIP 名單與明細 (getVipData / getLYVipDtl / getTYVipDtl / updateStatus)</h2>
        <div class="inline-actions">
          <input type="text" v-model.trim="vipFilter.user_id" placeholder="明細 user_id" />
          <button type="button" class="btn btn-primary" :disabled="loading" @click="loadVipData">
            查詢 VIP 名單
          </button>
          <button type="button" class="btn btn-secondary" :disabled="loading" @click="loadLYVipDtl">
            去年明細
          </button>
          <button type="button" class="btn btn-secondary" :disabled="loading" @click="loadTYVipDtl">
            今年明細
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>會員編號</th>
              <th>姓名</th>
              <th>性別</th>
              <th>年齡</th>
              <th>VIP</th>
              <th>去年金額</th>
              <th>今年金額</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="vipRows.length === 0">
              <td colspan="8" class="empty-td">無 VIP 資料</td>
            </tr>
            <tr v-for="row in vipRows" :key="row.user_id">
              <td><span class="mono">{{ row.user_id }}</span></td>
              <td>{{ row.user_name }}</td>
              <td>{{ row.sex }}</td>
              <td>{{ row.age }}</td>
              <td>{{ row.vip }}</td>
              <td>{{ row.last_year_amt }}</td>
              <td>{{ row.this_year_amt }}</td>
              <td class="inline-actions">
                <button type="button" class="btn btn-sm btn-secondary" @click="pickVipUser(row.user_id)">
                  選取
                </button>
                <button type="button" class="btn btn-sm btn-success" @click="handleUpdateStatus(row.user_id)">
                  切換狀態
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="grid-2 mt-12">
        <div>
          <h3>去年明細 (getLYVipDtl)</h3>
          <table class="tbl">
            <thead>
              <tr>
                <th>日期</th>
                <th>櫃號</th>
                <th>櫃名</th>
                <th>發票</th>
                <th>金額</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="lyRows.length === 0">
                <td colspan="5" class="empty-td">無資料</td>
              </tr>
              <tr v-for="(row, idx) in lyRows" :key="`ly-${idx}`">
                <td>{{ row.transaction_date }}</td>
                <td>{{ row.counter_no }}</td>
                <td>{{ row.counter_name }}</td>
                <td>{{ row.receipt_no }}</td>
                <td>{{ row.amount }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div>
          <h3>今年明細 (getTYVipDtl)</h3>
          <table class="tbl">
            <thead>
              <tr>
                <th>日期</th>
                <th>櫃號</th>
                <th>櫃名</th>
                <th>發票</th>
                <th>金額</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="tyRows.length === 0">
                <td colspan="5" class="empty-td">無資料</td>
              </tr>
              <tr v-for="(row, idx) in tyRows" :key="`ty-${idx}`">
                <td>{{ row.transaction_date }}</td>
                <td>{{ row.counter_no }}</td>
                <td>{{ row.counter_name }}</td>
                <td>{{ row.receipt_no }}</td>
                <td>{{ row.amount }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- 9~10. 點數轉移 -->
    <section class="panel">
      <div class="panel-head">
        <h2>點數轉移 (getPointTransfer / transferPoint)</h2>
        <div class="inline-actions">
          <input type="text" v-model.trim="transferForm.old_card_id" placeholder="轉出卡號" />
          <input type="text" v-model.trim="transferForm.new_card_id" placeholder="轉入卡號" />
          <input type="text" v-model.trim="transferForm.invoice_no" placeholder="發票號碼(選填)" />
          <button type="button" class="btn btn-primary" :disabled="loading" @click="handleTransferPoint">
            執行轉點
          </button>
          <button type="button" class="btn btn-secondary" :disabled="loading" @click="loadPointTransfer">
            重新查詢
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>轉出卡號</th>
              <th>轉入卡號</th>
              <th>轉出前點數</th>
              <th>轉入後點數</th>
              <th>發票</th>
              <th>經手人</th>
              <th>日期</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="transferRows.length === 0">
              <td colspan="7" class="empty-td">無轉點紀錄</td>
            </tr>
            <tr v-for="(row, idx) in transferRows" :key="`tr-${idx}`">
              <td>{{ row.old_card_id }}</td>
              <td>{{ row.new_card_id }}</td>
              <td>{{ row.old_card_point1 }}</td>
              <td>{{ row.new_card_point2 }}</td>
              <td>{{ row.invoice_no || '-' }}</td>
              <td>{{ row.access_id }}</td>
              <td>{{ row.access_date }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 11~12. 補贈點數與紀錄 -->
    <section class="panel">
      <div class="panel-head">
        <h2>點數補贈與紀錄 (runBetPoint / showBetPointLog)</h2>
        <div class="inline-actions">
          <input type="number" v-model.number="betForm.reach_price" placeholder="門檻金額" />
          <input type="number" step="0.5" v-model.number="betForm.bet" placeholder="倍率" />
          <input type="text" v-model.trim="betForm.counter_no" placeholder="櫃號" />
          <input type="date" v-model="betForm.sale_s_date" />
          <input type="date" v-model="betForm.sale_e_date" />
          <button type="button" class="btn btn-success" :disabled="loading" @click="handleRunBetPoint">
            執行補贈
          </button>
          <button type="button" class="btn btn-secondary" :disabled="loading" @click="loadBetPointLog">
            查詢紀錄
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>櫃號</th>
              <th>日期</th>
              <th>卡號</th>
              <th>姓名</th>
              <th>金額</th>
              <th>基準</th>
              <th>點數</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="betLogRows.length === 0">
              <td colspan="7" class="empty-td">無補贈紀錄</td>
            </tr>
            <tr v-for="(row, idx) in betLogRows" :key="`bet-${idx}`">
              <td>{{ row.tc_psa01 }}</td>
              <td>{{ row.tc_psa04 }}</td>
              <td>{{ row.tc_psa13 }}</td>
              <td>{{ row.user_name }}</td>
              <td>{{ row.tc_psa40 }}</td>
              <td>{{ row.point_base }}</td>
              <td>{{ row.point }}</td>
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
  getMemberData,
  getMemberData4VipRoom,
  getMemberData4PD,
  getMember4Campaign,
  getVipData,
  getLYVipDtl,
  getTYVipDtl,
  updateStatus,
  getPointTransfer,
  transferPoint,
  runBetPoint,
  showBetPointLog,
} from '../api/memberApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const memberQuery = reactive({
  card_id: '770800001001',
  sno: 'CAMP2026',
});

const memberInfo = ref({});
const vipRoomInfo = ref({});
const pdInfo = ref({});
const campaignInfo = ref({});

const vipFilter = reactive({
  user_id: 'M20260001',
});
const vipRows = ref([]);
const lyRows = ref([]);
const tyRows = ref([]);

const transferForm = reactive({
  old_card_id: '770800001001',
  new_card_id: '770800002001',
  invoice_no: '',
  is_delete: 'N',
  is_main_card: 'N',
});
const transferRows = ref([]);

const betForm = reactive({
  reach_price: 2000,
  is_beyond_pay: false,
  is_beyond_card: false,
  is_unlimited_price: false,
  sale_s_date: '2026-12-01',
  sale_e_date: '2026-12-21',
  bet: 1,
  bet_rule: false,
  counter_no: 'C101',
});
const betLogRows = ref([]);

function showBanner(type, text) {
  banner.value = { type, text };
}

async function handleGetMemberData() {
  loading.value = true;
  try {
    const res = await getMemberData({ card_id: memberQuery.card_id });
    if (res?.Success === 'Y') {
      memberInfo.value = res;
      showBanner('info', '已查詢會員點數資料');
    } else {
      showBanner('error', res?.ErrorMessage || '查詢會員資料失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function handleGetMemberVipRoom() {
  loading.value = true;
  try {
    const res = await getMemberData4VipRoom({ card_id: memberQuery.card_id });
    if (res?.Success === 'Y') {
      vipRoomInfo.value = res;
      showBanner('info', '已查詢 VIP 廳會員資料');
    } else {
      showBanner('error', res?.ErrorMessage || '查詢 VIP 廳資料失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function handleGetMemberPD() {
  loading.value = true;
  try {
    const res = await getMemberData4PD({ card_id: memberQuery.card_id });
    if (res?.Success === 'Y') {
      pdInfo.value = res;
      showBanner('info', '已查詢 PD 會員資料');
    } else {
      showBanner('error', res?.ErrorMessage || '查詢 PD 資料失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function handleGetMemberCampaign() {
  loading.value = true;
  try {
    const res = await getMember4Campaign({
      card_id: memberQuery.card_id,
      sno: memberQuery.sno,
    });
    if (res?.Success === 'Y') {
      campaignInfo.value = res;
      showBanner('info', '已查詢活動會員資格');
    } else {
      showBanner('error', res?.ErrorMessage || '查詢活動資格失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function loadVipData() {
  const res = await getVipData({}, { page: 1, rows: 20 });
  if (res?.Success === 'Y') {
    vipRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

function pickVipUser(userId) {
  vipFilter.user_id = userId;
  loadLYVipDtl();
  loadTYVipDtl();
}

async function loadLYVipDtl() {
  const res = await getLYVipDtl({ user_id: vipFilter.user_id }, { page: 1, rows: 20 });
  if (res?.Success === 'Y') {
    lyRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadTYVipDtl() {
  const res = await getTYVipDtl({ user_id: vipFilter.user_id }, { page: 1, rows: 20 });
  if (res?.Success === 'Y') {
    tyRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function handleUpdateStatus(userId) {
  loading.value = true;
  try {
    const res = await updateStatus({ user_id: userId });
    if (res?.Success === 'Y') {
      await loadVipData();
      showBanner('success', `已更新會員 ${userId} 狀態`);
    } else {
      showBanner('error', res?.ErrorMessage || '更新狀態失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function loadPointTransfer() {
  const res = await getPointTransfer({ sKey: '' }, { page: 1, rows: 20 });
  if (res?.Success === 'Y') {
    transferRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function handleTransferPoint() {
  loading.value = true;
  try {
    const res = await transferPoint({ ...transferForm });
    if (res?.Success === 'Y') {
      await loadPointTransfer();
      showBanner('success', '點數轉移完成');
    } else {
      showBanner('error', res?.ErrorMessage || '點數轉移失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function handleRunBetPoint() {
  loading.value = true;
  try {
    const res = await runBetPoint({ ...betForm });
    if (res?.Success === 'Y') {
      await loadBetPointLog();
      showBanner('success', '補贈點數執行完成');
    } else {
      showBanner('error', res?.ErrorMessage || '補贈點數失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function loadBetPointLog() {
  const res = await showBetPointLog({});
  if (res?.Success === 'Y') {
    betLogRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadAll();
}

async function loadAll() {
  loading.value = true;
  try {
    await Promise.all([
      handleGetMemberData(),
      handleGetMemberVipRoom(),
      handleGetMemberPD(),
      handleGetMemberCampaign(),
      loadVipData(),
      loadLYVipDtl(),
      loadTYVipDtl(),
      loadPointTransfer(),
      loadBetPointLog(),
    ]);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadAll();
});
</script>

<style scoped>
.member-dashboard-view {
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

.dash-header h1 { margin: 0; font-size: 21px; font-weight: 700; }
.dash-sub { margin: 4px 0 0; font-size: 13px; color: #6b7280; }

.mock-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-tag { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
.mode-tag.is-mock { background: #fef3c7; color: #92400e; }
.mode-tag.is-live { background: #dcfce7; color: #166534; }

.switch-label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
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
.banner-x { background: none; border: none; cursor: pointer; color: inherit; }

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
.panel-head h2 { margin: 0; font-size: 15px; font-weight: 700; }

.inline-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
.grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 14px; }
.mt-12 { margin-top: 12px; }

.info-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.info-card h3 { margin: 0 0 4px; font-size: 14px; }

input, select {
  padding: 6px 8px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.btn { height: 34px; padding: 0 12px; border: none; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; }
.btn-sm { height: 28px; padding: 0 8px; font-size: 12px; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #4b5563; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-info { background: #0284c7; color: #fff; }

.table-wrap { overflow-x: auto; }
.tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
.tbl th, .tbl td { padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: left; }
.tbl th { background: #f9fafb; font-weight: 600; color: #374151; white-space: nowrap; }

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}

.empty-td { text-align: center !important; padding: 18px !important; color: #6b7280; }
</style>