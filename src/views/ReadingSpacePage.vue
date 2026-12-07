<template>
  <div class="reading-space-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>閱讀空間管理與報表 (ReadingSpace)</h2>
          <p class="sub">即時進出狀態切換、免限名單維護、系統參數與暫存卡設定及使用統計報表</p>
        </div>
      </header>

      <nav class="tabs">
        <button :class="['tab-btn', { active: activeTab === 'live' }]" @click="switchTab('live')">
          即時進出與狀態
        </button>
        <button :class="['tab-btn', { active: activeTab === 'unlimit' }]" @click="switchTab('unlimit')">
          免限名單管理
        </button>
        <button :class="['tab-btn', { active: activeTab === 'params' }]" @click="switchTab('params')">
          參數與暫存卡設定
        </button>
        <button :class="['tab-btn', { active: activeTab === 'reports' }]" @click="switchTab('reports')">
          統計與會員報表
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 1. 即時進出與狀態 -->
      <section v-if="activeTab === 'live'" class="card">
        <div class="card-head">
          <h3>即時使用紀錄與進出狀態切換 (getNowData / updateStatus)</h3>
          <button class="btn btn-primary" :disabled="loading" @click="fetchNowData">
            {{ loading ? '載入中...' : '重新整理' }}
          </button>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>交易時間</th>
                <th>會員編號</th>
                <th>會員姓名</th>
                <th>卡號</th>
                <th>進場時間</th>
                <th>離場時間</th>
                <th>退費時間</th>
                <th>發票號碼</th>
                <th>VIP</th>
                <th>場內狀態</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="nowRows.length === 0">
                <td colspan="11" class="empty-td">目前無即時使用紀錄</td>
              </tr>
              <tr v-for="(r, idx) in nowRows" :key="`${r.user_id || 'u'}-${idx}`">
                <td>{{ r.transaction_time || '-' }}</td>
                <td><strong>{{ r.user_id || '-' }}</strong></td>
                <td>{{ r.user_name || '-' }}</td>
                <td>{{ r.card_no || '-' }}</td>
                <td>{{ r.enter_date || '-' }}</td>
                <td>{{ r.exit_date || '-' }}</td>
                <td>{{ r.refund_date || '-' }}</td>
                <td>{{ r.invoice_no || '-' }}</td>
                <td>{{ r.vip || '-' }}</td>
                <td>
                  <span :class="['badge', isInRoom(r.in_room) ? 'badge-in' : 'badge-out']">
                    {{ isInRoom(r.in_room) ? '場內 (Y)' : '場外' }}
                  </span>
                </td>
                <td>
                  <button
                    class="btn btn-sm btn-outline"
                    :disabled="loading || !r.user_id"
                    @click="handleToggleStatus(r.user_id)"
                  >
                    {{ isInRoom(r.in_room) ? '登記離場' : '登記進場' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 2. 免限名單管理 -->
      <section v-else-if="activeTab === 'unlimit'" class="card">
        <h3>閱讀空間免限名單管理 (getUnlimitData / insertUnlimitData / deleteUnlimitData)</h3>

        <form class="filter-bar" @submit.prevent="fetchUnlimitList">
          <div class="field grow">
            <label>查詢卡號 (sCardID)</label>
            <input v-model.trim="unlimitSearchCard" type="text" placeholder="留空查詢全部，或輸入卡號查詢" />
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">查詢名單</button>
        </form>

        <form class="filter-bar add-box" @submit.prevent="handleInsertUnlimit">
          <div class="field grow">
            <label>新增免限卡號 (card_id) *</label>
            <input v-model.trim="newUnlimitCardId" type="text" required placeholder="輸入會員卡號加入免限名單" />
          </div>
          <button type="submit" class="btn btn-success" :disabled="loading">新增免限</button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>會員編號 (user_id)</th>
                <th>會員姓名 (user_name)</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="unlimitRows.length === 0">
                <td colspan="3" class="empty-td">查無免限名單資料</td>
              </tr>
              <tr v-for="(item, idx) in unlimitRows" :key="`${item.user_id}-${idx}`">
                <td><strong>{{ item.user_id }}</strong></td>
                <td>{{ item.user_name || '-' }}</td>
                <td>
                  <button
                    class="btn btn-sm btn-danger"
                    :disabled="loading"
                    @click="handleDeleteUnlimit(item.user_id)"
                  >
                    移除
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 3. 參數與暫存卡設定 -->
      <section v-else-if="activeTab === 'params'" class="grid-2">
        <div class="card">
          <h3>人數上限與扣點參數 (getRSParam / saveRSParam)</h3>
          <form class="stack-form" @submit.prevent="handleSaveParam">
            <div class="field">
              <label>人數上限 (member_limit)</label>
              <input v-model.number="paramForm.member_limit" type="number" required />
            </div>
            <div class="field">
              <label>扣點數值 (minus_point)</label>
              <input v-model.number="paramForm.minus_point" type="number" required />
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-outline" :disabled="loading" @click="loadParamAndTempCard">
                重新讀取
              </button>
              <button type="submit" class="btn btn-primary" :disabled="loading">儲存參數</button>
            </div>
          </form>
        </div>

        <div class="card">
          <h3>暫存卡號區間設定 (getRSTempCard / saveRSTempCard)</h3>
          <p class="hint">
            目前設定區間：<strong>{{ oldTempFrom ?? '-' }}</strong> ～ <strong>{{ oldTempTo ?? '-' }}</strong>
          </p>
          <form class="stack-form" @submit.prevent="handleSaveTempCard">
            <div class="field">
              <label>新暫存卡號起 (new_temp_card_from)</label>
              <input v-model.number="tempCardForm.new_temp_card_from" type="number" required />
            </div>
            <div class="field">
              <label>新暫存卡號迄 (new_temp_card_to)</label>
              <input v-model.number="tempCardForm.new_temp_card_to" type="number" required />
            </div>
            <div class="btn-row">
              <button type="submit" class="btn btn-primary" :disabled="loading">儲存並建立暫存卡</button>
            </div>
          </form>
        </div>
      </section>

      <!-- 4. 統計與會員報表 -->
      <section v-else class="card">
        <h3>閱讀空間統計與會員明細 (getStatistics / getRSMember)</h3>

        <form class="filter-bar" @submit.prevent="fetchReports">
          <div class="field">
            <label>起始日期 (from_date)</label>
            <input v-model="reportFilter.from_date" type="date" required />
          </div>
          <div class="field">
            <label>結束日期 (end_date)</label>
            <input v-model="reportFilter.end_date" type="date" required />
          </div>
          <div class="field">
            <label>明細篩選卡號 (search_card_id / card_id)</label>
            <input v-model.trim="reportFilter.search_card_id" type="text" placeholder="選填" />
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢報表' }}
          </button>
        </form>

        <h4>每日統計明細 (getStatistics)</h4>
        <div class="table-wrap mb-20">
          <table class="data-table">
            <thead>
              <tr>
                <th>交易日期</th>
                <th class="num">點數合計</th>
                <th class="num">點數筆數</th>
                <th class="num">金額合計</th>
                <th class="num">金額筆數</th>
                <th class="num">單日人數</th>
                <th class="num">VIP 人數</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="statRows.length === 0">
                <td colspan="7" class="empty-td">查無統計資料</td>
              </tr>
              <tr v-for="(s, idx) in statRows" :key="`${s.transaction_date}-${idx}`">
                <td><strong>{{ s.transaction_date }}</strong></td>
                <td class="num">{{ formatNum(s.points) }}</td>
                <td class="num">{{ formatNum(s.points_count) }}</td>
                <td class="num highlight">{{ formatNum(s.price) }}</td>
                <td class="num">{{ formatNum(s.price_count) }}</td>
                <td class="num">{{ formatNum(s.one_day_count) }}</td>
                <td class="num">{{ formatNum(s.vip_count) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h4>會員使用名單 (getRSMember)</h4>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>會員代號 (lpk01)</th>
                <th>會員姓名 (lpk04)</th>
                <th>性別</th>
                <th class="num">年齡</th>
                <th>使用次數 (rec_cnt)</th>
                <th>lpk15</th>
                <th>lpk18</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="memberRows.length === 0">
                <td colspan="7" class="empty-td">查無會員使用明細</td>
              </tr>
              <tr v-for="(m, idx) in memberRows" :key="`${m.lpk01 || 'm'}-${idx}`">
                <td><strong>{{ m.lpk01 || '-' }}</strong></td>
                <td>{{ m.lpk04 || '-' }}</td>
                <td>{{ m.sex || '-' }}</td>
                <td class="num">{{ m.age ?? '-' }}</td>
                <td>{{ m.rec_cnt ?? '-' }}</td>
                <td>{{ m.lpk15 || '-' }}</td>
                <td>{{ m.lpk18 || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { readingSpaceApi } from '@/api/readingSpaceApi';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('live');
const loading = ref(false);
const feedback = reactive({ ok: true, msg: '' });

// 1. 即時進出
const nowRows = ref([]);

// 2. 免限名單
const unlimitSearchCard = ref('');
const newUnlimitCardId = ref('');
const unlimitRows = ref([]);

// 3. 參數與暫存卡
const paramForm = reactive({ member_limit: 0, minus_point: 0 });
const oldTempFrom = ref(null);
const oldTempTo = ref(null);
const tempCardForm = reactive({ new_temp_card_from: 1, new_temp_card_to: 10 });

// 4. 統計與會員報表
const reportFilter = reactive({
  from_date: todayStr,
  end_date: todayStr,
  search_card_id: '',
});
const statRows = ref([]);
const memberRows = ref([]);

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function isInRoom(val) {
  return String(val || '').toUpperCase() === 'Y';
}

function formatNum(val) {
  if (val === undefined || val === null || val === '') return '-';
  const num = Number(val);
  return Number.isNaN(num) ? String(val) : num.toLocaleString();
}

async function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
  if (tab === 'live') await fetchNowData();
  if (tab === 'unlimit') await fetchUnlimitList();
  if (tab === 'params') await loadParamAndTempCard();
}

async function fetchNowData() {
  loading.value = true;
  try {
    const res = await readingSpaceApi.getNowData();
    nowRows.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleToggleStatus(userId) {
  loading.value = true;
  setFeedback(true, '');
  try {
    await readingSpaceApi.updateStatus(userId);
    setFeedback(true, `已更新會員 [${userId}] 進出狀態`);
    await fetchNowData();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function fetchUnlimitList() {
  loading.value = true;
  try {
    const res = await readingSpaceApi.getUnlimitData(unlimitSearchCard.value);
    unlimitRows.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleInsertUnlimit() {
  if (!newUnlimitCardId.value) return;
  loading.value = true;
  setFeedback(true, '');
  try {
    const res = await readingSpaceApi.insertUnlimitData(newUnlimitCardId.value);
    setFeedback(true, `已新增免限名單（會員編號：${res.user_id || newUnlimitCardId.value}）`);
    newUnlimitCardId.value = '';
    await fetchUnlimitList();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleDeleteUnlimit(userId) {
  loading.value = true;
  setFeedback(true, '');
  try {
    await readingSpaceApi.deleteUnlimitData(userId);
    setFeedback(true, `已移除免限名單 [${userId}]`);
    await fetchUnlimitList();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function loadParamAndTempCard() {
  loading.value = true;
  try {
    const [pRes, tRes] = await Promise.all([
      readingSpaceApi.getRSParam(),
      readingSpaceApi.getRSTempCard(),
    ]);
    if (pRes.member_limit !== undefined) paramForm.member_limit = pRes.member_limit;
    if (pRes.minus_point !== undefined) paramForm.minus_point = pRes.minus_point;
    oldTempFrom.value = tRes.old_temp_card_from ?? null;
    oldTempTo.value = tRes.old_temp_card_to ?? null;
    if (tRes.old_temp_card_from !== undefined) tempCardForm.new_temp_card_from = tRes.old_temp_card_from;
    if (tRes.old_temp_card_to !== undefined) tempCardForm.new_temp_card_to = tRes.old_temp_card_to;
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleSaveParam() {
  loading.value = true;
  setFeedback(true, '');
  try {
    await readingSpaceApi.saveRSParam(paramForm);
    setFeedback(true, '已儲存人數上限與扣點參數');
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleSaveTempCard() {
  loading.value = true;
  setFeedback(true, '');
  try {
    await readingSpaceApi.saveRSTempCard(tempCardForm);
    setFeedback(true, '已更新暫存卡號區間並完成建立');
    await loadParamAndTempCard();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function fetchReports() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      from_date: reportFilter.from_date,
      end_date: reportFilter.end_date,
      search_card_id: reportFilter.search_card_id,
      card_id: reportFilter.search_card_id,
    };
    const [sRes, mRes] = await Promise.all([
      readingSpaceApi.getStatistics(payload),
      readingSpaceApi.getRSMember(payload),
    ]);
    statRows.value = sRes.rows || [];
    memberRows.value = mRes.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  fetchNowData();
});
</script>

<style scoped>
.reading-space-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container { max-width: 1320px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
.page-header { background: #fff; padding: 16px 22px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.page-header h2 { margin: 0; font-size: 20px; }
.sub { margin: 4px 0 0; font-size: 13px; color: #6b7280; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tab-btn { background: #fff; border: 1px solid #d1d5db; padding: 9px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500; color: #374151; }
.tab-btn.active { background: #2563eb; color: #fff; border-color: #2563eb; }
.alert { padding: 10px 14px; border-radius: 6px; font-size: 13px; }
.alert-ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.alert-err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.card { background: #fff; padding: 20px 22px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 12px; }
.card h3 { margin: 0 0 12px; font-size: 16px; }
.card h4 { margin: 8px 0 10px; font-size: 14px; color: #374151; }
.grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 14px; }
.add-box { background: #f9fafb; padding: 12px 14px; border-radius: 6px; border: 1px solid #e5e7eb; }
.stack-form { display: flex; flex-direction: column; gap: 12px; }
.field { display: flex; flex-direction: column; gap: 4px; min-width: 150px; }
.field.grow { flex: 1; min-width: 220px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input { border: 1px solid #d1d5db; border-radius: 5px; padding: 7px 10px; font-size: 13px; }
.hint { margin: 0 0 10px; font-size: 13px; color: #4b5563; }
.btn-row { display: flex; gap: 8px; margin-top: 4px; }
.badge { padding: 2px 8px; border-radius: 10px; font-size: 12px; font-weight: 600; }
.badge-in { background: #dcfce7; color: #166534; }
.badge-out { background: #f3f4f6; color: #4b5563; }
.table-wrap { overflow-x: auto; }
.mb-20 { margin-bottom: 20px; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap; }
.data-table th { background: #f9fafb; font-weight: 600; }
.data-table th.num, .data-table td.num { text-align: right; }
.data-table td.highlight { color: #2563eb; font-weight: 700; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 4px 10px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }
.btn-outline { background: #fff; color: #374151; border: 1px solid #d1d5db; }
@media (max-width: 900px) { .grid-2 { grid-template-columns: 1fr; } }
</style>