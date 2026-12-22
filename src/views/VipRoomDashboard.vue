<template>
  <div class="vip-dashboard">
    <header class="header">
      <div>
        <h2>貴賓室管理 Dashboard (VipRoom)</h2>
        <p class="subtitle">對應 VipRoomController (/Report/rest/VipRoom) 全 7 支 API</p>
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

    <!-- 無限期名單管理 (getUnlimitData / insertUnlimitData / deleteUnlimitData) -->
    <section class="card">
      <div class="card-header">
        <h3>無限期名單管理</h3>
        <span class="mono">getUnlimitData / insertUnlimitData / deleteUnlimitData</span>
      </div>
      <div class="form-row">
        <label>
          查詢關鍵字 (sCardID)
          <input v-model.trim="unlimitForm.sCardID" type="text" placeholder="卡號或姓名" />
        </label>
        <button class="btn btn-primary" :disabled="loading.unlimit" @click="handleGetUnlimit">
          {{ loading.unlimit ? '查詢中...' : '查詢名單' }}
        </button>
        <label>
          新增/刪除卡號 (card_id)
          <input v-model.trim="unlimitForm.card_id" type="text" placeholder="例如 M001001" />
        </label>
        <button class="btn btn-secondary" :disabled="loading.insertUnlimit" @click="handleInsertUnlimit">
          {{ loading.insertUnlimit ? '新增中...' : '新增無限期' }}
        </button>
        <button class="btn btn-danger" :disabled="loading.deleteUnlimit" @click="handleDeleteUnlimit">
          {{ loading.deleteUnlimit ? '刪除中...' : '刪除無限期' }}
        </button>
      </div>

      <div class="table-wrap" style="margin-top: 12px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>會員編號 (user_id)</th>
              <th>姓名 (user_name)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="unlimitRows.length === 0">
              <td colspan="3" class="empty">查無無限期名單</td>
            </tr>
            <tr v-for="row in unlimitRows" :key="row.user_id">
              <td class="mono">{{ row.user_id }}</td>
              <td>{{ row.user_name }}</td>
              <td>
                <button class="btn btn-sm btn-danger" @click="handleDeleteUnlimit(row.user_id)">
                  刪除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 預約與退款操作 (booking / cancelbooking) -->
    <section class="card">
      <div class="card-header">
        <h3>貴賓室預約與退款</h3>
        <span class="mono">booking / cancelbooking</span>
      </div>
      <div class="form-row">
        <label>
          會員卡號 (card_id)
          <input v-model.trim="bookingForm.card_id" type="text" placeholder="例如 M001001" />
        </label>
        <label>
          預約人數 (total_qty)
          <input v-model.number="bookingForm.total_qty" type="number" min="1" />
        </label>
        <button class="btn btn-primary" :disabled="loading.booking" @click="handleBooking">
          {{ loading.booking ? '預約中...' : '預約（購買）' }}
        </button>
        <button class="btn btn-warning" :disabled="loading.cancelBooking" @click="handleCancelBooking">
          {{ loading.cancelBooking ? '退款中...' : '取消預約（退款）' }}
        </button>
      </div>
    </section>

    <!-- 預約紀錄查詢 (getBookingByUID) -->
    <section class="card">
      <div class="card-header">
        <h3>預約紀錄查詢</h3>
        <span class="mono">getBookingByUID</span>
      </div>
      <div class="form-row">
        <label>
          使用者編號 (user_id)
          <input v-model.trim="bookingQuery.user_id" type="text" placeholder="例如 M001001" />
        </label>
        <label>
          頁碼 (page)
          <input v-model.number="bookingQuery.page" type="number" min="1" />
        </label>
        <label>
          每頁筆數 (rows)
          <input v-model.number="bookingQuery.rows" type="number" min="1" />
        </label>
        <button class="btn btn-indigo" :disabled="loading.bookingList" @click="handleGetBookingByUID">
          {{ loading.bookingList ? '查詢中...' : '查詢預約紀錄' }}
        </button>
      </div>

      <div class="table-wrap" style="margin-top: 12px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>交易日期</th>
              <th>交易時間</th>
              <th>入場時間</th>
              <th>離場時間</th>
              <th>退款時間</th>
              <th>人數</th>
              <th>經辦</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="bookingRows.length === 0">
              <td colspan="7" class="empty">查無預約紀錄</td>
            </tr>
            <tr v-for="(row, idx) in bookingRows" :key="idx">
              <td>{{ row.transaction_date || '-' }}</td>
              <td>{{ row.transaction_time || '-' }}</td>
              <td>{{ row.enter_date || '-' }}</td>
              <td>{{ row.exit_date || '-' }}</td>
              <td>{{ row.refund_date || '-' }}</td>
              <td>{{ row.total_qty }}</td>
              <td>{{ row.access_id }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 貴賓會員資料查詢 (getVipMember) -->
    <section class="card">
      <div class="card-header">
        <h3>貴賓會員資料查詢</h3>
        <span class="mono">getVipMember</span>
      </div>
      <div class="form-row">
        <label>
          卡號 (card_id)
          <input v-model.trim="vipQuery.card_id" type="text" placeholder="選填" />
        </label>
        <label>
          起始日期 (fromDate)
          <input v-model="vipQuery.fromDate" type="date" />
        </label>
        <label>
          結束日期 (endDate)
          <input v-model="vipQuery.endDate" type="date" />
        </label>
        <button class="btn btn-dark" :disabled="loading.vipMember" @click="handleGetVipMember">
          {{ loading.vipMember ? '查詢中...' : '查詢貴賓會員' }}
        </button>
      </div>

      <div class="table-wrap" style="margin-top: 12px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>會員編號</th>
              <th>姓名</th>
              <th>地址</th>
              <th>等級</th>
              <th>次數</th>
              <th>性別</th>
              <th>年齡</th>
              <th>累計人數</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="vipMemberRows.length === 0">
              <td colspan="8" class="empty">查無貴賓會員資料</td>
            </tr>
            <tr v-for="row in vipMemberRows" :key="row.lpk01">
              <td class="mono">{{ row.lpk01 }}</td>
              <td>{{ row.lpk04 }}</td>
              <td>{{ row.lpk15 }}</td>
              <td>{{ row.lpk18 }}</td>
              <td>{{ row.rec_cnt }}</td>
              <td>{{ row.sex }}</td>
              <td>{{ row.age }}</td>
              <td>{{ row.total_qty }}</td>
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
  insertUnlimitData,
  deleteUnlimitData,
  getBookingByUID,
  booking,
  cancelbooking,
  getVipMember
} from '../api/vipRoomApi.js';

const useMock = ref(getUseMock());
const notice = reactive({ type: 'info', message: '' });

const loading = reactive({
  unlimit: false,
  insertUnlimit: false,
  deleteUnlimit: false,
  booking: false,
  cancelBooking: false,
  bookingList: false,
  vipMember: false
});

const unlimitForm = reactive({ sCardID: '', card_id: 'M001001' });
const bookingForm = reactive({ card_id: 'M001001', total_qty: 2 });
const bookingQuery = reactive({ user_id: 'M001001', page: 1, rows: 10 });
const vipQuery = reactive({
  card_id: '',
  fromDate: '2026-01-01',
  endDate: '2026-12-22',
  searchCardId: ''
});

const unlimitRows = ref([]);
const bookingRows = ref([]);
const vipMemberRows = ref([]);

function showNotice(message, type = 'info') {
  notice.message = message;
  notice.type = type;
}

function handleToggleMock(e) {
  useMock.value = e.target.checked;
  setUseMock(useMock.value);
  showNotice(
    useMock.value ? '已切換為 Mock 模式' : '已切換為真實後端 API 模式',
    'info'
  );
}

async function handleGetUnlimit() {
  loading.unlimit = true;
  try {
    const res = await getUnlimitData({ sCardID: unlimitForm.sCardID });
    if (res?.Success === 'Y') {
      unlimitRows.value = Array.isArray(res.rows) ? res.rows : [];
      showNotice(`已載入 ${unlimitRows.value.length} 筆無限期名單`, 'info');
    } else {
      showNotice(res?.ErrorMessage || '查詢無限期名單失敗', 'error');
    }
  } catch (err) {
    showNotice(`getUnlimitData 錯誤: ${err.message}`, 'error');
  } finally {
    loading.unlimit = false;
  }
}

async function handleInsertUnlimit() {
  loading.insertUnlimit = true;
  try {
    const res = await insertUnlimitData({ card_id: unlimitForm.card_id });
    if (res?.Success === 'Y') {
      showNotice(`已新增無限期名單：${res.user_id}`, 'info');
      await handleGetUnlimit();
    } else {
      showNotice(res?.ErrorMessage || '新增無限期名單失敗', 'error');
    }
  } catch (err) {
    showNotice(`insertUnlimitData 錯誤: ${err.message}`, 'error');
  } finally {
    loading.insertUnlimit = false;
  }
}

async function handleDeleteUnlimit(targetCardId) {
  const cardId = typeof targetCardId === 'string' ? targetCardId : unlimitForm.card_id;
  loading.deleteUnlimit = true;
  try {
    const res = await deleteUnlimitData({ card_id: cardId });
    if (res?.Success === 'Y') {
      showNotice(`已刪除無限期名單：${res.user_id}`, 'info');
      await handleGetUnlimit();
    } else {
      showNotice(res?.ErrorMessage || '刪除無限期名單失敗', 'error');
    }
  } catch (err) {
    showNotice(`deleteUnlimitData 錯誤: ${err.message}`, 'error');
  } finally {
    loading.deleteUnlimit = false;
  }
}

async function handleBooking() {
  loading.booking = true;
  try {
    const res = await booking({ ...bookingForm });
    if (res?.Success === 'Y') {
      showNotice(`預約成功（經辦：${res.operator || 'test_user'}）`, 'info');
      bookingQuery.user_id = bookingForm.card_id;
      await handleGetBookingByUID();
    } else {
      showNotice(res?.ErrorMessage || '預約失敗', 'error');
    }
  } catch (err) {
    showNotice(`booking 錯誤: ${err.message}`, 'error');
  } finally {
    loading.booking = false;
  }
}

async function handleCancelBooking() {
  loading.cancelBooking = true;
  try {
    const res = await cancelbooking({ card_id: bookingForm.card_id });
    if (res?.Success === 'Y') {
      showNotice(`取消預約並退款成功（經辦：${res.operator || 'test_user'}）`, 'info');
      await handleGetBookingByUID();
    } else {
      showNotice(res?.ErrorMessage || '取消預約失敗', 'error');
    }
  } catch (err) {
    showNotice(`cancelbooking 錯誤: ${err.message}`, 'error');
  } finally {
    loading.cancelBooking = false;
  }
}

async function handleGetBookingByUID() {
  loading.bookingList = true;
  try {
    const res = await getBookingByUID(
      { user_id: bookingQuery.user_id },
      { page: bookingQuery.page, rows: bookingQuery.rows }
    );
    if (res?.Success === 'Y') {
      bookingRows.value = Array.isArray(res.rows) ? res.rows : [];
      showNotice(`已載入 ${bookingRows.value.length} 筆預約紀錄`, 'info');
    } else {
      showNotice(res?.ErrorMessage || '查詢預約紀錄失敗', 'error');
    }
  } catch (err) {
    showNotice(`getBookingByUID 錯誤: ${err.message}`, 'error');
  } finally {
    loading.bookingList = false;
  }
}

async function handleGetVipMember() {
  loading.vipMember = true;
  try {
    const res = await getVipMember(
      { ...vipQuery },
      { page: 1, rows: 10 }
    );
    if (res?.Success === 'Y') {
      vipMemberRows.value = Array.isArray(res.rows) ? res.rows : [];
      showNotice(`已載入 ${vipMemberRows.value.length} 筆貴賓會員資料`, 'info');
    } else {
      showNotice(res?.ErrorMessage || '查詢貴賓會員失敗', 'error');
    }
  } catch (err) {
    showNotice(`getVipMember 錯誤: ${err.message}`, 'error');
  } finally {
    loading.vipMember = false;
  }
}

onMounted(() => {
  handleGetUnlimit();
  handleGetBookingByUID();
  handleGetVipMember();
});
</script>

<style scoped>
.vip-dashboard {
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

.card h3 { margin: 0; font-size: 15px; }

.form-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-end;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}

input {
  padding: 6px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  font-size: 13px;
  background: #fff;
}

.btn {
  padding: 7px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-sm { padding: 4px 8px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #0f766e; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }
.btn-warning { background: #d97706; color: #fff; }
.btn-indigo { background: #4f46e5; color: #fff; }
.btn-dark { background: #334155; color: #fff; }

.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td {
  padding: 8px 10px;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  text-align: left;
}
.data-table th { background: #f1f5f9; font-weight: 600; }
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