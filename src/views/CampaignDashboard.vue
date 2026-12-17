<template>
  <div class="campaign-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>Campaign 活動設定與兌換 Dashboard</h1>
        <p class="dash-sub">完整串接 7 支 /Campaign API、Mock 開關與本地假資料</p>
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

    <!-- 活動設定表單與查詢 (getCampaignSet / getCampaignSetBySN / saveCampaignSet / getCampaignSetCombo) -->
    <section class="panel">
      <div class="panel-head">
        <h2>活動設定管理 (getCampaignSet / getCampaignSetBySN / saveCampaignSet / getCampaignSetCombo)</h2>
        <div class="head-btns">
          <button class="btn btn-primary" :disabled="loading" @click="loadAll">
            {{ loading ? '處理中...' : '重新載入' }}
          </button>
          <button class="btn btn-secondary" :disabled="loading" @click="onLoadCombo">
            載入今日選單 (getCampaignSetCombo)
          </button>
        </div>
      </div>

      <div class="form-grid">
        <div class="field">
          <label for="comboSelect">今日可用活動選單 (getCampaignSetCombo)</label>
          <select id="comboSelect" v-model="selectedComboSno" @change="onSelectCombo">
            <option
              v-for="opt in comboOptions"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.text }}
            </option>
          </select>
        </div>

        <div class="field">
          <label for="setStatus">操作狀態 (status: I 新增 / U 修改)</label>
          <select id="setStatus" v-model="setForm.status">
            <option value="I">I（新增）</option>
            <option value="U">U（修改）</option>
          </select>
        </div>

        <div class="field">
          <label for="setSno">活動編號 (sno)</label>
          <input id="setSno" type="text" v-model.trim="setForm.sno" placeholder="例如 CMP-2026-03" />
        </div>

        <div class="field">
          <label for="setName">活動名稱 (campaign_name)</label>
          <input id="setName" type="text" v-model.trim="setForm.campaign_name" placeholder="活動名稱" />
        </div>

        <div class="field">
          <label for="setActive">是否啟用 (is_active)</label>
          <select id="setActive" v-model="setForm.is_active">
            <option value="Y">Y（啟用）</option>
            <option value="N">N（停用）</option>
          </select>
        </div>

        <div class="field">
          <label for="todayMax">每日上限 (today_unit_max)</label>
          <input id="todayMax" type="number" v-model.number="setForm.today_unit_max" />
        </div>

        <div class="field">
          <label for="monthMax">每月上限 (month_unit_max)</label>
          <input id="monthMax" type="number" v-model.number="setForm.month_unit_max" />
        </div>

        <div class="field week-field">
          <label>開放星期 (w_1 ~ w_7)</label>
          <div class="week-checks">
            <label v-for="w in weekKeys" :key="w.key" class="chk-item">
              <input type="checkbox" v-model="weekState[w.key]" />
              <span>{{ w.label }}</span>
            </label>
          </div>
        </div>

        <div class="btn-row">
          <button class="btn btn-success" :disabled="loading" @click="onSaveCampaignSet">
            儲存活動設定 (saveCampaignSet)
          </button>
          <button class="btn btn-secondary" :disabled="loading" @click="resetSetForm">
            重設表單
          </button>
        </div>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>活動編號</th>
              <th>活動名稱</th>
              <th>啟用</th>
              <th>每日上限</th>
              <th>每月上限</th>
              <th>更新人員</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="campaignSetRows.length === 0">
              <td colspan="7" class="empty-td">無活動設定資料</td>
            </tr>
            <tr v-for="item in campaignSetRows" :key="item.sno">
              <td><span class="mono">{{ item.sno }}</span></td>
              <td>{{ item.campaign_name }}</td>
              <td>{{ item.is_active || '-' }}</td>
              <td>{{ item.is_unlimited_unit_today === 'Y' ? '不限' : (item.today_unit_max ?? '-') }}</td>
              <td>{{ item.is_unlimited_unit === 'Y' ? '不限' : (item.month_unit_max ?? '-') }}</td>
              <td>{{ item.access_id || '-' }}</td>
              <td>
                <button
                  class="btn-xs btn-pri"
                  :disabled="loading"
                  @click="onFetchSetBySN(item.sno)"
                >
                  載入詳情 (BySN)
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 活動兌換記錄與新增兌換 (getCampaign / saveCampaign) -->
    <section class="panel">
      <div class="panel-head">
        <h2>活動兌換記錄與兌換作業 (POST /Campaign/getCampaign & POST /Campaign/saveCampaign)</h2>
        <span class="badge">共 {{ redeemRows.length }} 筆</span>
      </div>

      <div class="form-grid">
        <div class="field">
          <label for="redeemCardId">會員卡號 (card_id)</label>
          <input id="redeemCardId" type="text" v-model.trim="redeemForm.card_id" placeholder="卡號" />
        </div>
        <div class="field">
          <label for="redeemUserId">會員代號 (user_id)</label>
          <input id="redeemUserId" type="text" v-model.trim="redeemForm.user_id" placeholder="會員代號" />
        </div>
        <div class="field">
          <label for="redeemSno">兌換活動 (sno)</label>
          <select id="redeemSno" v-model="redeemForm.sno">
            <option value="">請選擇活動</option>
            <option v-for="c in campaignSetRows" :key="c.sno" :value="c.sno">
              {{ c.sno }} - {{ c.campaign_name }}
            </option>
          </select>
        </div>
        <div class="field">
          <label for="redeemUnit">兌換份數 (unit)</label>
          <input id="redeemUnit" type="number" min="1" v-model.number="redeemForm.unit" />
        </div>

        <div class="btn-row">
          <button class="btn btn-success" :disabled="loading" @click="onSaveCampaign">
            儲存兌換記錄 (saveCampaign)
          </button>
          <button class="btn btn-primary" :disabled="loading" @click="loadCampaignRows">
            查詢兌換記錄 (getCampaign)
          </button>
        </div>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>交易時間</th>
              <th>活動編號</th>
              <th>活動名稱</th>
              <th>兌換份數</th>
              <th>操作人員</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="redeemRows.length === 0">
              <td colspan="5" class="empty-td">無活動兌換記錄</td>
            </tr>
            <tr v-for="(r, idx) in redeemRows" :key="`red-${r.sno}-${r.transaction_date}-${idx}`">
              <td>{{ r.transaction_date || '-' }}</td>
              <td><span class="mono">{{ r.sno }}</span></td>
              <td>{{ r.campaign_name || '-' }}</td>
              <td>{{ r.unit ?? 0 }}</td>
              <td>{{ r.access_id || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 活動統計資料 (getStatistics) -->
    <section class="panel">
      <div class="panel-head">
        <h2>活動統計資料 (POST /Campaign/getStatistics)</h2>
        <span class="badge">共 {{ statisticsRows.length }} 筆</span>
      </div>

      <div class="stat-bar">
        <div class="field">
          <label for="statSDate">起始日期 (sale_s_date)</label>
          <input id="statSDate" type="date" v-model="statFilter.sale_s_date" />
        </div>
        <div class="field">
          <label for="statEDate">結束日期 (sale_e_date)</label>
          <input id="statEDate" type="date" v-model="statFilter.sale_e_date" />
        </div>
        <div class="field">
          <label for="statSno">活動編號 (sno，可選)</label>
          <input id="statSno" type="text" v-model.trim="statFilter.sno" placeholder="全部活動" />
        </div>
        <button class="btn btn-primary" :disabled="loading" @click="loadStatistics">
          查詢統計 (getStatistics)
        </button>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>活動編號</th>
              <th>活動名稱</th>
              <th>兌換次數 (redeem_count)</th>
              <th>兌換加總 (redeem_sum)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="statisticsRows.length === 0">
              <td colspan="4" class="empty-td">無活動統計資料</td>
            </tr>
            <tr v-for="st in statisticsRows" :key="st.sno">
              <td><span class="mono">{{ st.sno }}</span></td>
              <td>{{ st.campaign_name }}</td>
              <td>{{ st.redeem_count }}</td>
              <td>{{ st.redeem_sum }}</td>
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
  getCampaignSet,
  getCampaignSetBySN,
  saveCampaignSet,
  getCampaignSetCombo,
  getCampaign,
  saveCampaign,
  getStatistics,
} from '../api/campaignApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const campaignSetRows = ref([]);
const comboOptions = ref([{ value: '', text: '- 請選擇 -' }]);
const selectedComboSno = ref('');

const redeemRows = ref([]);
const statisticsRows = ref([]);

const weekKeys = [
  { key: 'w_1', label: '一' },
  { key: 'w_2', label: '二' },
  { key: 'w_3', label: '三' },
  { key: 'w_4', label: '四' },
  { key: 'w_5', label: '五' },
  { key: 'w_6', label: '六' },
  { key: 'w_7', label: '日' },
];

const weekState = reactive({
  w_1: true,
  w_2: true,
  w_3: true,
  w_4: true,
  w_5: true,
  w_6: true,
  w_7: true,
});

const setForm = reactive({
  status: 'I',
  sno: '',
  campaign_name: '',
  is_active: 'Y',
  is_unlimited_unit_today: 'N',
  today_unit_max: 2,
  is_unlimited_unit: 'N',
  month_unit_max: 10,
});

const redeemForm = reactive({
  card_id: '',
  user_id: '',
  name: '',
  sno: '',
  unit: 1,
  center: '',
  vip_level: '',
  card_level: '',
});

const statFilter = reactive({
  sale_s_date: '2026-12-01',
  sale_e_date: '2026-12-31',
  sno: '',
});

function showBanner(type, text) {
  banner.value = { type, text };
}

function resetSetForm() {
  setForm.status = 'I';
  setForm.sno = '';
  setForm.campaign_name = '';
  setForm.is_active = 'Y';
  setForm.is_unlimited_unit_today = 'N';
  setForm.today_unit_max = 2;
  setForm.is_unlimited_unit = 'N';
  setForm.month_unit_max = 10;
  weekKeys.forEach((w) => {
    weekState[w.key] = true;
  });
}

async function loadCampaignSets() {
  const res = await getCampaignSet({ page: 1, rows: 20 });
  if (res?.Success === 'Y' && Array.isArray(res.rows)) {
    campaignSetRows.value = res.rows;
    if (!redeemForm.sno && res.rows.length > 0) {
      redeemForm.sno = res.rows[0].sno;
    }
  }
}

async function onLoadCombo() {
  const list = await getCampaignSetCombo();
  if (Array.isArray(list) && list.length > 0) {
    comboOptions.value = list;
  }
}

async function onSelectCombo() {
  if (!selectedComboSno.value) return;
  await onFetchSetBySN(selectedComboSno.value);
}

async function onFetchSetBySN(sno) {
  if (!sno) return;
  loading.value = true;
  try {
    const res = await getCampaignSetBySN(sno);
    if (res?.Success === 'Y') {
      setForm.status = 'U';
      setForm.sno = res.sno || sno;
      setForm.campaign_name = res.campaign_name || '';
      setForm.is_active = res.is_active || 'Y';
      setForm.today_unit_max = res.today_unit_max ?? 2;
      setForm.month_unit_max = res.month_unit_max ?? 10;
      weekKeys.forEach((w) => {
        weekState[w.key] = res[w.key] === 'Y';
      });
      showBanner('info', `已載入活動設定：${setForm.sno}`);
    } else {
      showBanner('error', res?.ErrorMessage || '查詢單筆活動設定失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onSaveCampaignSet() {
  loading.value = true;
  try {
    const payload = {
      ...setForm,
      w_1: weekState.w_1 ? 'Y' : 'N',
      w_2: weekState.w_2 ? 'Y' : 'N',
      w_3: weekState.w_3 ? 'Y' : 'N',
      w_4: weekState.w_4 ? 'Y' : 'N',
      w_5: weekState.w_5 ? 'Y' : 'N',
      w_6: weekState.w_6 ? 'Y' : 'N',
      w_7: weekState.w_7 ? 'Y' : 'N',
    };
    const res = await saveCampaignSet(payload);
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '活動設定儲存成功');
      await Promise.all([loadCampaignSets(), onLoadCombo()]);
    } else {
      showBanner('error', res?.ErrorMessage || '活動設定儲存失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function loadCampaignRows() {
  const res = await getCampaign(
    { user_id: redeemForm.user_id, sno: '' },
    { page: 1, rows: 20 }
  );
  if (res?.Success === 'Y') {
    redeemRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function onSaveCampaign() {
  loading.value = true;
  try {
    const res = await saveCampaign({ ...redeemForm });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '活動兌換記錄儲存成功');
      await Promise.all([loadCampaignRows(), loadStatistics()]);
    } else {
      showBanner('error', res?.ErrorMessage || '活動兌換記錄儲存失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function loadStatistics() {
  const res = await getStatistics({
    sale_s_date: statFilter.sale_s_date,
    sale_e_date: statFilter.sale_e_date,
    sno: statFilter.sno,
  });
  if (res?.Success === 'Y') {
    statisticsRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadAll() {
  loading.value = true;
  banner.value.text = '';
  try {
    await Promise.all([
      loadCampaignSets(),
      onLoadCombo(),
      loadCampaignRows(),
      loadStatistics(),
    ]);
  } catch (err) {
    showBanner('error', err.message || '載入 Campaign 資料失敗');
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
.campaign-dashboard-view {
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

.head-btns {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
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
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  align-items: end;
}

.week-field {
  grid-column: 1 / -1;
}

.week-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.chk-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
}

.stat-bar {
  display: flex;
  flex-wrap: wrap;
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

.field select,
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

.mt-12 { margin-top: 12px; }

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
.btn-success { background: #059669; color: #fff; }
.btn-secondary { background: #e5e7eb; color: #374151; }

.btn-xs {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-pri { background: #2563eb; color: #fff; }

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