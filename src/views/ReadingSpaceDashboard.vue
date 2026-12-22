<template>
  <div class="rs-dashboard">
    <header class="header">
      <div>
        <h2>閱讀空間管理與報表 Dashboard</h2>
        <p class="subtitle">對應 ReadingSpaceController (/Report/rest/ReadingSpace) 全 11 支 API</p>
      </div>
      <label class="mock-toggle">
        <input type="checkbox" :checked="useMock" @change="handleToggleMock" />
        <span>{{ useMock ? 'Mock 模式：開啟' : 'Mock 模式：關閉 (真實 API)' }}</span>
      </label>
    </header>

    <div v-if="notice.message" :class="['notice', `notice-${notice.type}`]">
      <span>{{ notice.message }}</span>
      <button type="button" @click="notice.message = ''">×</button>
    </div>

    <!-- 參數與臨時卡設定 (getRSParam / saveRSParam / getRSTempCard / saveRSTempCard) -->
    <div class="grid-2">
      <section class="card">
        <div class="card-header">
          <h3>閱讀空間參數 (getRSParam / saveRSParam)</h3>
          <button class="btn btn-sm" @click="fetchRsParam">重新載入</button>
        </div>
        <div class="form-row">
          <label>
            人數上限 (member_limit)
            <input v-model.number="rsParam.member_limit" type="number" min="0" />
          </label>
          <label>
            扣點數 (minus_point)
            <input v-model.number="rsParam.minus_point" type="number" min="0" />
          </label>
          <button class="btn btn-primary" @click="handleSaveRsParam">儲存參數</button>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h3>臨時卡設定 (getRSTempCard / saveRSTempCard)</h3>
          <button class="btn btn-sm" @click="fetchRsTempCard">重新載入</button>
        </div>
        <div class="meta">
          目前區間：<strong>{{ tempCard.old_temp_card_from }}</strong> ～ <strong>{{ tempCard.old_temp_card_to }}</strong>
        </div>
        <div class="form-row">
          <label>
            起始號 (new_temp_card_from)
            <input v-model.number="tempCardForm.new_temp_card_from" type="number" min="1" />
          </label>
          <label>
            結束號 (new_temp_card_to)
            <input v-model.number="tempCardForm.new_temp_card_to" type="number" min="1" />
          </label>
          <button class="btn btn-secondary" @click="handleSaveTempCard">儲存臨時卡</button>
        </div>
      </section>
    </div>

    <!-- 無限期名單管理 (getUnlimitData / insertUnlimitData / deleteUnlimitData) -->
    <section class="card">
      <div class="card-header">
        <h3>無限期名單管理 (getUnlimitData / insertUnlimitData / deleteUnlimitData)</h3>
        <div class="actions">
          <input v-model.trim="unlimitSearchCardId" type="text" placeholder="搜尋卡號/姓名 (sCardID)" />
          <button class="btn btn-primary" @click="fetchUnlimitData">查詢名單</button>
          <input v-model.trim="insertCardId" type="text" placeholder="新增卡號 (如 C003)" />
          <button class="btn btn-secondary" @click="handleInsertUnlimit">新增無限期</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>使用者編號 (user_id)</th>
              <th>姓名 (user_name)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="unlimitRows.length === 0">
              <td colspan="3" class="empty">無無限期資料</td>
            </tr>
            <tr v-for="row in unlimitRows" :key="row.user_id">
              <td class="mono">{{ row.user_id }}</td>
              <td>{{ row.user_name }}</td>
              <td>
                <button class="btn btn-danger btn-sm" @click="handleDeleteUnlimit(row.user_id)">
                  刪除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 即時在館名單 (getNowData / updateStatus) -->
    <section class="card">
      <div class="card-header">
        <h3>即時在館資料 (getNowData / updateStatus)</h3>
        <button class="btn btn-primary" @click="fetchNowData">重新整理即時資料</button>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>交易時間</th>
              <th>會員編號</th>
              <th>姓名</th>
              <th>卡號</th>
              <th>入場時間</th>
              <th>出場時間</th>
              <th>退費時間</th>
              <th>發票號碼</th>
              <th>VIP</th>
              <th>在館狀態</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="nowRows.length === 0">
              <td colspan="11" class="empty">目前無即時資料</td>
            </tr>
            <tr v-for="row in nowRows" :key="row.user_id">
              <td>{{ row.transaction_time || '-' }}</td>
              <td class="mono">{{ row.user_id }}</td>
              <td>{{ row.user_name }}</td>
              <td class="mono">{{ row.card_no }}</td>
              <td>{{ row.enter_date || '-' }}</td>
              <td>{{ row.exit_date || '-' }}</td>
              <td>{{ row.refund_date || '-' }}</td>
              <td class="mono">{{ row.invoice_no || '-' }}</td>
              <td>{{ row.vip || '-' }}</td>
              <td>{{ row.in_room === 'Y' ? '在館中' : '已離館' }}</td>
              <td>
                <button class="btn btn-warning btn-sm" @click="handleUpdateStatus(row.user_id)">
                  切換出入狀態
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 統計報表 (getStatistics) -->
    <section class="card">
      <div class="card-header">
        <h3>閱讀空間統計報表 (getStatistics)</h3>
        <div class="actions">
          <input v-model="statFilter.from_date" type="date" />
          <input v-model="statFilter.end_date" type="date" />
          <select v-model="statQuery.sord" @change="fetchStatistics">
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
          <button class="btn btn-primary" @click="fetchStatistics">查詢統計</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>日期</th>
              <th class="num">點數</th>
              <th class="num">點數筆數</th>
              <th class="num">金額</th>
              <th class="num">金額筆數</th>
              <th class="num">單日票人數</th>
              <th class="num">VIP 人數</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="statisticsRows.length === 0">
              <td colspan="7" class="empty">查無統計資料</td>
            </tr>
            <tr v-for="row in statisticsRows" :key="row.transaction_date">
              <td>{{ row.transaction_date }}</td>
              <td class="num">{{ row.points }}</td>
              <td class="num">{{ row.points_count }}</td>
              <td class="num">{{ row.price }}</td>
              <td class="num">{{ row.price_count }}</td>
              <td class="num">{{ row.one_day_count }}</td>
              <td class="num">{{ row.vip_count }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 會員統計查詢 (getRSMember) -->
    <section class="card">
      <div class="card-header">
        <h3>閱讀空間會員查詢 (getRSMember)</h3>
        <div class="actions">
          <input v-model="memberFilter.from_date" type="date" />
          <input v-model="memberFilter.end_date" type="date" />
          <input v-model.trim="memberFilter.card_id" type="text" placeholder="卡號驗證 (card_id)" />
          <input v-model.trim="memberFilter.search_card_id" type="text" placeholder="關鍵字 (search_card_id)" />
          <button class="btn btn-secondary" @click="fetchRsMember">查詢會員</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th>會員編號 (lpk01)</th>
              <th>姓名 (lpk04)</th>
              <th>電話 (lpk15)</th>
              <th>Email (lpk18)</th>
              <th class="num">次數 (rec_cnt)</th>
              <th>性別</th>
              <th class="num">年齡</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="memberRows.length === 0">
              <td colspan="7" class="empty">查無會員資料</td>
            </tr>
            <tr v-for="row in memberRows" :key="row.lpk01">
              <td class="mono">{{ row.lpk01 }}</td>
              <td>{{ row.lpk04 }}</td>
              <td>{{ row.lpk15 || '-' }}</td>
              <td>{{ row.lpk18 || '-' }}</td>
              <td class="num strong">{{ row.rec_cnt }}</td>
              <td>{{ row.sex || '-' }}</td>
              <td class="num">{{ row.age ?? '-' }}</td>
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
  getUnlimitData,
  getRSParam,
  saveRSParam,
  getRSTempCard,
  saveRSTempCard,
  insertUnlimitData,
  deleteUnlimitData,
  getNowData,
  updateStatus,
  getStatistics,
  getRSMember
} from '../api/readingSpaceApi.js';

const useMock = ref(getUseMock());
const notice = reactive({ type: 'info', message: '' });

const rsParam = reactive({ member_limit: 0, minus_point: 0 });
const tempCard = reactive({ old_temp_card_from: 0, old_temp_card_to: 0 });
const tempCardForm = reactive({ new_temp_card_from: 1, new_temp_card_to: 10 });

const unlimitSearchCardId = ref('');
const insertCardId = ref('C003');
const unlimitRows = ref([]);

const nowRows = ref([]);

const statFilter = reactive({ from_date: '2026-12-20', end_date: '2026-12-22' });
const statQuery = reactive({ sidx: 'transaction_date', sord: 'ASC' });
const statisticsRows = ref([]);

const memberFilter = reactive({
  from_date: '2026-12-01',
  end_date: '2026-12-22',
  card_id: '',
  search_card_id: ''
});
const memberQuery = reactive({ page: 1, rows: 10, sidx: 'rec_cnt', sord: 'DESC' });
const memberRows = ref([]);

function showNotice(message, type = 'info') {
  notice.message = message;
  notice.type = type;
}

function handleToggleMock(e) {
  useMock.value = e.target.checked;
  setUseMock(useMock.value);
  showNotice(useMock.value ? '已切換為 Mock 模式' : '已切換為真實後端 API 模式', 'info');
  fetchAll();
}

async function fetchRsParam() {
  const res = await getRSParam({});
  if (res?.Success === 'Y') {
    rsParam.member_limit = res.member_limit ?? 0;
    rsParam.minus_point = res.minus_point ?? 0;
  } else {
    showNotice(res?.ErrorMessage || '取得參數失敗', 'error');
  }
}

async function handleSaveRsParam() {
  const res = await saveRSParam({
    member_limit: rsParam.member_limit,
    minus_point: rsParam.minus_point
  });
  if (res?.Success === 'Y') {
    showNotice('已儲存閱讀空間參數', 'info');
    await fetchRsParam();
  } else {
    showNotice(res?.ErrorMessage || '儲存參數失敗', 'error');
  }
}

async function fetchRsTempCard() {
  const res = await getRSTempCard({});
  if (res?.Success === 'Y') {
    tempCard.old_temp_card_from = res.old_temp_card_from ?? 0;
    tempCard.old_temp_card_to = res.old_temp_card_to ?? 0;
  } else {
    showNotice(res?.ErrorMessage || '取得臨時卡設定失敗', 'error');
  }
}

async function handleSaveTempCard() {
  const res = await saveRSTempCard({
    new_temp_card_from: tempCardForm.new_temp_card_from,
    new_temp_card_to: tempCardForm.new_temp_card_to
  });
  if (res?.Success === 'Y') {
    showNotice('已儲存臨時卡設定', 'info');
    await fetchRsTempCard();
  } else {
    showNotice(res?.ErrorMessage || '儲存臨時卡失敗', 'error');
  }
}

async function fetchUnlimitData() {
  const res = await getUnlimitData({ sCardID: unlimitSearchCardId.value });
  if (res?.Success === 'Y') {
    unlimitRows.value = Array.isArray(res.rows) ? res.rows : [];
  } else {
    showNotice(res?.ErrorMessage || '查詢無限期名單失敗', 'error');
  }
}

async function handleInsertUnlimit() {
  const res = await insertUnlimitData({ card_id: insertCardId.value });
  if (res?.Success === 'Y') {
    showNotice(`已新增無限期會員：${res.user_id}`, 'info');
    await fetchUnlimitData();
  } else {
    showNotice(res?.ErrorMessage || '新增無限期失敗', 'error');
  }
}

async function handleDeleteUnlimit(userId) {
  const res = await deleteUnlimitData({ card_id: userId });
  if (res?.Success === 'Y') {
    showNotice(`已刪除無限期資料：${res.user_id}`, 'info');
    await fetchUnlimitData();
  } else {
    showNotice(res?.ErrorMessage || '刪除無限期失敗', 'error');
  }
}

async function fetchNowData() {
  const res = await getNowData({});
  if (res?.Success === 'Y') {
    nowRows.value = Array.isArray(res.rows) ? res.rows : [];
  } else {
    showNotice(res?.ErrorMessage || '查詢即時資料失敗', 'error');
  }
}

async function handleUpdateStatus(userId) {
  const res = await updateStatus({ user_id: userId });
  if (res?.Success === 'Y') {
    showNotice(`已更新 ${userId} 出入狀態`, 'info');
    await fetchNowData();
  } else {
    showNotice(res?.ErrorMessage || '更新狀態失敗', 'error');
  }
}

async function fetchStatistics() {
  const res = await getStatistics({ ...statFilter }, { ...statQuery });
  if (res?.Success === 'Y') {
    statisticsRows.value = Array.isArray(res.rows) ? res.rows : [];
  } else {
    showNotice(res?.ErrorMessage || '查詢統計資料失敗', 'error');
  }
}

async function fetchRsMember() {
  const res = await getRSMember({ ...memberFilter }, { ...memberQuery });
  if (res?.Success === 'Y') {
    memberRows.value = Array.isArray(res.rows) ? res.rows : [];
  } else {
    showNotice(res?.ErrorMessage || '查詢會員資料失敗', 'error');
  }
}

async function fetchAll() {
  await Promise.all([
    fetchRsParam(),
    fetchRsTempCard(),
    fetchUnlimitData(),
    fetchNowData(),
    fetchStatistics(),
    fetchRsMember()
  ]);
}

onMounted(() => {
  fetchAll();
});
</script>

<style scoped>
.rs-dashboard {
  padding: 20px;
  background: #f8fafc;
  color: #1f2937;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.header h2 { margin: 0; font-size: 22px; }
.subtitle { margin: 4px 0 0; font-size: 13px; color: #6b7280; }

.mock-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  border: 1px solid #cbd5e1;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}

.notice {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 14px;
}

.notice-info { background: #e0f2fe; color: #075985; }
.notice-error { background: #fee2e2; color: #991b1b; }
.notice button { border: none; background: transparent; font-size: 18px; cursor: pointer; }

.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 16px;
}

.card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.card-header h3 { margin: 0; font-size: 16px; }
.actions, .form-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; }
.meta { font-size: 13px; color: #475569; margin-bottom: 10px; }

label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; }
input, select {
  padding: 6px 8px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  font-size: 13px;
  background: #fff;
}

.btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.btn-sm { padding: 4px 8px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #0f766e; color: #fff; }
.btn-warning { background: #d97706; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }

.table-wrap { overflow-x: auto; }
.report-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.report-table th, .report-table td {
  padding: 8px 10px;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  text-align: left;
}
.report-table th { background: #f1f5f9; font-weight: 600; }
.report-table .num { text-align: right; }
.strong { font-weight: 600; }
.empty { text-align: center !important; color: #6b7280; padding: 18px !important; }

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}
</style>	