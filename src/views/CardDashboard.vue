<template>
  <div class="card-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>Card 卡片點數設定 Dashboard</h1>
        <p class="dash-sub">完整串接 3 支 /Card API、Mock 開關與本地假資料</p>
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

    <!-- 排序與查詢控制 (POST /Card/getCard) -->
    <section class="panel">
      <div class="panel-head">
        <h2>卡片點數設定清單 (POST /Card/getCard)</h2>
        <span class="badge">共 {{ cardRows.length }} 筆</span>
      </div>

      <div class="filter-bar">
        <div class="field">
          <label for="sortField">排序欄位 (sidx)</label>
          <select id="sortField" v-model="sortState.sidx" @change="loadCards">
            <option value="sort_order">sort_order</option>
            <option value="card_id">card_id</option>
            <option value="sno">sno</option>
            <option value="card_name">card_name</option>
          </select>
        </div>

        <div class="field">
          <label for="sortDir">排序方向 (sord)</label>
          <select id="sortDir" v-model="sortState.sord" @change="loadCards">
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
        </div>

        <button class="btn btn-primary" :disabled="loading" @click="loadCards">
          {{ loading ? '查詢中...' : '查詢清單 (getCard)' }}
        </button>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>卡片代號 (card_id)</th>
              <th>序號 (sno)</th>
              <th>卡片名稱 (card_name)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="cardRows.length === 0">
              <td colspan="4" class="empty-td">無卡片點數設定資料</td>
            </tr>
            <tr
              v-for="(item, idx) in cardRows"
              :key="`${item.card_id}-${item.sno}-${idx}`"
            >
              <td><span class="mono">{{ item.card_id }}</span></td>
              <td><span class="mono">{{ item.sno }}</span></td>
              <td>{{ item.card_name }}</td>
              <td>
                <button
                  class="btn-xs btn-pri"
                  :disabled="loading"
                  @click="onFetchCardByID(item.card_id, item.sno)"
                >
                  載入詳情 (getCardByID)
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 卡片點數設定詳情與儲存表單 (POST /Card/getCardByID & POST /Card/saveCard) -->
    <section class="panel">
      <div class="panel-head">
        <h2>卡片點數設定詳情與儲存 (POST /Card/getCardByID & POST /Card/saveCard)</h2>
        <span v-if="form.access_id" class="badge">
          最後異動：{{ form.access_id }}（{{ form.access_date || '-' }}）
        </span>
      </div>

      <div class="form-grid">
        <div class="field">
          <label for="cardStatus">狀態 (status: I 新增 / U 修改)</label>
          <select id="cardStatus" v-model="form.status">
            <option value="I">I（新增）</option>
            <option value="U">U（修改）</option>
          </select>
        </div>

        <div class="field">
          <label for="cardId">卡片代號 (card_id)</label>
          <input id="cardId" type="text" v-model.trim="form.card_id" placeholder="例如 C003" />
        </div>

        <div class="field">
          <label for="cardSno">序號 (sno)</label>
          <input id="cardSno" type="text" v-model.trim="form.sno" placeholder="例如 CRD-2026-03" />
        </div>

        <div class="field">
          <label for="cardName">卡片名稱 (card_name)</label>
          <input id="cardName" type="text" v-model.trim="form.card_name" placeholder="卡片名稱" />
        </div>

        <div class="field">
          <label for="cardActive">是否啟用 (is_active)</label>
          <select id="cardActive" v-model="form.is_active">
            <option value="Y">Y（啟用）</option>
            <option value="N">N（停用）</option>
          </select>
        </div>

        <div class="field">
          <label for="unlimitedDate">不限日期 (is_unlimited_date)</label>
          <select id="unlimitedDate" v-model="form.is_unlimited_date">
            <option value="N">N</option>
            <option value="Y">Y</option>
          </select>
        </div>

        <div class="field">
          <label for="saleSDate">起始日期 (sale_s_date)</label>
          <input id="saleSDate" type="date" v-model="form.sale_s_date" />
        </div>

        <div class="field">
          <label for="saleEDate">結束日期 (sale_e_date)</label>
          <input id="saleEDate" type="date" v-model="form.sale_e_date" />
        </div>

        <div class="field">
          <label for="pointBet">點數倍率 (point_bet)</label>
          <input id="pointBet" type="number" step="0.1" v-model="form.point_bet" />
        </div>

        <div class="field">
          <label for="unlimitedPoint">不限點數上限 (is_unlimited_point)</label>
          <select id="unlimitedPoint" v-model="form.is_unlimited_point">
            <option value="N">N</option>
            <option value="Y">Y</option>
          </select>
        </div>

        <div class="field">
          <label for="weekPointMax">每週點數上限 (week_point_max)</label>
          <input id="weekPointMax" type="number" v-model="form.week_point_max" />
        </div>

        <div class="field">
          <label for="unlimitedPrice">不限金額門檻 (is_unlimited_price)</label>
          <select id="unlimitedPrice" v-model="form.is_unlimited_price">
            <option value="N">N</option>
            <option value="Y">Y</option>
          </select>
        </div>

        <div class="field">
          <label for="reachPrice">達檻金額 (reach_price)</label>
          <input id="reachPrice" type="number" v-model="form.reach_price" />
        </div>

        <div class="field">
          <label for="sortOrder">排序 (sort_order)</label>
          <input id="sortOrder" type="number" v-model.number="form.sort_order" />
        </div>

        <div class="field week-field">
          <label>適用星期 (w_1 ~ w_7)</label>
          <div class="week-checks">
            <label v-for="w in weekKeys" :key="w.key" class="chk-item">
              <input type="checkbox" v-model="weekState[w.key]" />
              <span>{{ w.label }}</span>
            </label>
          </div>
        </div>

        <div class="btn-row">
          <button
            class="btn btn-info"
            :disabled="loading || (!form.card_id && !form.sno)"
            @click="onFetchCardByID(form.card_id, form.sno)"
          >
            查詢詳情 (getCardByID)
          </button>
          <button class="btn btn-success" :disabled="loading" @click="onSaveCard">
            儲存卡片設定 (saveCard)
          </button>
          <button class="btn btn-secondary" :disabled="loading" @click="resetForm">
            重設表單
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getCard,
  getCardByID,
  saveCard,
} from '../api/cardApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const cardRows = ref([]);

const sortState = reactive({
  sidx: 'sort_order',
  sord: 'ASC',
});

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

const form = reactive({
  status: 'I',
  card_id: '',
  sno: '',
  card_name: '',
  is_active: 'Y',
  is_unlimited_date: 'N',
  sale_s_date: '',
  sale_e_date: '',
  point_bet: 1,
  is_unlimited_point: 'N',
  week_point_max: 500,
  is_unlimited_price: 'N',
  reach_price: 1000,
  sort_order: 1,
  access_id: '',
  access_date: '',
});

function showBanner(type, text) {
  banner.value = { type, text };
}

function resetForm() {
  form.status = 'I';
  form.card_id = '';
  form.sno = '';
  form.card_name = '';
  form.is_active = 'Y';
  form.is_unlimited_date = 'N';
  form.sale_s_date = '';
  form.sale_e_date = '';
  form.point_bet = 1;
  form.is_unlimited_point = 'N';
  form.week_point_max = 500;
  form.is_unlimited_price = 'N';
  form.reach_price = 1000;
  form.sort_order = 1;
  form.access_id = '';
  form.access_date = '';
  weekKeys.forEach((w) => {
    weekState[w.key] = true;
  });
}

async function loadCards() {
  loading.value = true;
  banner.value.text = '';
  try {
    const res = await getCard(sortState, sortState);
    if (res?.Success === 'Y') {
      cardRows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showBanner('error', res?.ErrorMessage || '查詢卡片清單失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '查詢卡片清單發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function onFetchCardByID(cardId, sno) {
  loading.value = true;
  try {
    const res = await getCardByID({ card_id: cardId, sno });
    if (res?.Success === 'Y') {
      form.status = 'U';
      form.card_id = res.card_id ?? cardId ?? '';
      form.sno = res.sno ?? sno ?? '';
      form.card_name = res.card_name ?? '';
      form.is_active = res.is_active ?? 'Y';
      form.is_unlimited_date = res.is_unlimited_date ?? 'N';
      form.sale_s_date = res.sale_s_date ?? '';
      form.sale_e_date = res.sale_e_date ?? '';
      form.point_bet = res.point_bet ?? '';
      form.is_unlimited_point = res.is_unlimited_point ?? 'N';
      form.week_point_max = res.week_point_max ?? '';
      form.is_unlimited_price = res.is_unlimited_price ?? 'N';
      form.reach_price = res.reach_price ?? '';
      form.sort_order = res.sort_order ?? 0;
      form.access_id = res.access_id ?? '';
      form.access_date = res.access_date ?? '';

      weekKeys.forEach((w) => {
        weekState[w.key] = res[w.key] === 'Y';
      });

      showBanner('info', `已載入卡片設定：${form.card_id} / ${form.sno}`);
    } else {
      showBanner('error', res?.ErrorMessage || '查詢卡片詳情失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '查詢卡片詳情發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function onSaveCard() {
  loading.value = true;
  try {
    const payload = {
      status: form.status,
      card_id: form.card_id,
      sno: form.sno,
      card_name: form.card_name,
      is_active: form.is_active,
      is_unlimited_date: form.is_unlimited_date,
      sale_s_date: form.sale_s_date || '',
      sale_e_date: form.sale_e_date || '',
      w_1: weekState.w_1 ? 'Y' : 'N',
      w_2: weekState.w_2 ? 'Y' : 'N',
      w_3: weekState.w_3 ? 'Y' : 'N',
      w_4: weekState.w_4 ? 'Y' : 'N',
      w_5: weekState.w_5 ? 'Y' : 'N',
      w_6: weekState.w_6 ? 'Y' : 'N',
      w_7: weekState.w_7 ? 'Y' : 'N',
      point_bet: form.point_bet === '' ? '' : String(form.point_bet),
      is_unlimited_point: form.is_unlimited_point,
      week_point_max: form.week_point_max === '' ? '' : String(form.week_point_max),
      is_unlimited_price: form.is_unlimited_price,
      reach_price: form.reach_price === '' ? '' : String(form.reach_price),
      sort_order: Number(form.sort_order) || 0,
    };

    const res = await saveCard(payload);
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || '卡片點數設定儲存成功');
      await loadCards();
    } else {
      showBanner('error', res?.ErrorMessage || '卡片點數設定儲存失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '卡片點數設定儲存發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadCards();
}

onMounted(() => {
  loadCards();
});
</script>

<style scoped>
.card-dashboard-view {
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
  align-items: end;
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
.btn-info { background: #0284c7; color: #fff; }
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