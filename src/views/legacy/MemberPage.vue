<template>
  <div class="mem-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>會員資料、VIP 與點數作業管理</h2>
          <p class="sub">查詢會員與活動/貴賓室/停車資格、管理 VIP 狀態與消費明細、執行轉點與加碼點數</p>
        </div>
      </header>

      <nav class="tabs">
        <button :class="['tab-btn', { active: activeTab === 'lookup' }]" @click="switchTab('lookup')">
          會員與資格查詢
        </button>
        <button :class="['tab-btn', { active: activeTab === 'vip' }]" @click="switchTab('vip')">
          VIP 名單與消費明細
        </button>
        <button :class="['tab-btn', { active: activeTab === 'transfer' }]" @click="switchTab('transfer')">
          點數移轉作業
        </button>
        <button :class="['tab-btn', { active: activeTab === 'bet' }]" @click="switchTab('bet')">
          加碼點數 (BetPoint)
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 1. 會員與資格查詢 -->
      <section v-if="activeTab === 'lookup'" class="card">
        <form class="filter-bar" @submit.prevent="handleMemberLookup">
          <div class="field">
            <label>查詢模式</label>
            <select v-model="lookupForm.mode">
              <option value="base">一般點數與基本資料 (getMemberData)</option>
              <option value="vipRoom">貴賓室與預約次數 (getMemberData4VipRoom)</option>
              <option value="pd">停車折抵與黑卡判斷 (getMemberData4PD)</option>
              <option value="campaign">活動兌換資格與次數 (getMember4Campaign)</option>
            </select>
          </div>
          <div class="field grow">
            <label>卡號 (card_id) *</label>
            <input v-model.trim="lookupForm.card_id" type="text" required placeholder="請輸入卡號（例如 7708...）" />
          </div>
          <div v-if="lookupForm.mode === 'campaign'" class="field">
            <label>活動代號 (sno) *</label>
            <input v-model.trim="lookupForm.sno" type="text" required placeholder="請輸入活動 sno" />
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢會員' }}
          </button>
        </form>

        <div v-if="memberResult" class="kv-grid">
          <div class="kv"><span class="k">會員編號 (user_id)</span><span class="v"><strong>{{ memberResult.user_id || '-' }}</strong></span></div>
          <div class="kv"><span class="k">會員姓名 (name)</span><span class="v">{{ memberResult.name || '-' }}</span></div>
          <div class="kv" v-if="memberResult.sex"><span class="k">性別</span><span class="v">{{ memberResult.sex }}</span></div>
          <div class="kv"><span class="k">生日 (birthday)</span><span class="v">{{ memberResult.birthday || '-' }}</span></div>
          <div class="kv" v-if="memberResult.mobile"><span class="k">手機</span><span class="v">{{ memberResult.mobile }}</span></div>
          <div class="kv" v-if="memberResult.address"><span class="k">地址</span><span class="v">{{ memberResult.address }}</span></div>

          <template v-if="lookupForm.mode === 'base'">
            <div class="kv"><span class="k">點數基準 (point_base)</span><span class="v">{{ formatNum(memberResult.point_base) }}</span></div>
            <div class="kv"><span class="k">前期點數 (pre_point)</span><span class="v">{{ formatNum(memberResult.pre_point) }}</span></div>
            <div class="kv"><span class="k">上期點數 (last_point)</span><span class="v">{{ formatNum(memberResult.last_point) }}</span></div>
            <div class="kv"><span class="k">目前總點數 (total_point)</span><span class="v highlight">{{ formatNum(memberResult.total_point) }}</span></div>
          </template>

          <template v-if="lookupForm.mode === 'vipRoom'">
            <div class="kv"><span class="k">是否 VIP (isVip)</span><span class="v">{{ memberResult.isVip || '-' }}</span></div>
            <div class="kv"><span class="k">當月預約次數 (rec_cnt)</span><span class="v">{{ formatNum(memberResult.rec_cnt) }}</span></div>
            <div class="kv"><span class="k">累計預約次數 (tot_rec_cnt)</span><span class="v">{{ formatNum(memberResult.tot_rec_cnt) }}</span></div>
          </template>

          <template v-if="lookupForm.mode === 'pd'">
            <div class="kv"><span class="k">是否 VIP (isVip)</span><span class="v">{{ memberResult.isVip || '-' }}</span></div>
            <div class="kv"><span class="k">是否黑卡 (isBlackCard)</span><span class="v">{{ memberResult.isBlackCard || '-' }}</span></div>
          </template>

          <template v-if="lookupForm.mode === 'campaign'">
            <div class="kv"><span class="k">VIP 等級 (vip_level)</span><span class="v">{{ memberResult.vip_level || '-' }}</span></div>
            <div class="kv"><span class="k">卡片等級 (card_level)</span><span class="v">{{ memberResult.card_level || '-' }}</span></div>
            <div class="kv"><span class="k">兌換次數 (rec_cnt)</span><span class="v">{{ formatNum(memberResult.rec_cnt) }}</span></div>
            <div class="kv"><span class="k">累計兌換次數 (tot_rec_cnt)</span><span class="v">{{ formatNum(memberResult.tot_rec_cnt) }}</span></div>
          </template>
        </div>
      </section>

      <!-- 2. VIP 名單與消費明細 -->
      <template v-else-if="activeTab === 'vip'">
        <section class="card">
          <div class="section-top">
            <h3>VIP 會員清單與年度消費統計</h3>
            <button class="btn btn-primary" :disabled="loading" @click="fetchVipList">
              {{ loading ? '載入中...' : '重新整理名單' }}
            </button>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>會員編號</th>
                  <th>姓名</th>
                  <th>性別</th>
                  <th class="num">年齡</th>
                  <th>VIP 註記</th>
                  <th class="num">去年消費金額</th>
                  <th class="num">去年次數</th>
                  <th class="num">今年消費金額</th>
                  <th class="num">今年次數</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="vipRows.length === 0">
                  <td colspan="10" class="empty-td">查無 VIP 會員資料</td>
                </tr>
                <tr v-for="v in vipRows" :key="v.user_id" :class="{ selected: selectedVipUserId === v.user_id }">
                  <td><strong>{{ v.user_id }}</strong></td>
                  <td>{{ v.user_name || '-' }}</td>
                  <td>{{ v.sex || '-' }}</td>
                  <td class="num">{{ v.age ?? '-' }}</td>
                  <td><span :class="['pill', v.vip === 'Y' ? 'yes' : 'no']">{{ v.vip || 'N' }}</span></td>
                  <td class="num">{{ formatNum(v.last_year_amt) }}</td>
                  <td class="num">{{ formatNum(v.last_year_cnt) }}</td>
                  <td class="num">{{ formatNum(v.this_year_amt) }}</td>
                  <td class="num">{{ formatNum(v.this_year_cnt) }}</td>
                  <td class="ops">
                    <button class="btn btn-ghost btn-xs" @click="loadVipDetails(v.user_id, 'LY')">去年明細</button>
                    <button class="btn btn-ghost btn-xs" @click="loadVipDetails(v.user_id, 'TY')">今年明細</button>
                    <button class="btn btn-secondary btn-xs" :disabled="acting" @click="handleToggleVipStatus(v.user_id)">
                      切換 VIP
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section v-if="selectedVipUserId" class="card">
          <div class="section-top">
            <h3>
              會員 {{ selectedVipUserId }} — {{ vipDetailPeriod === 'LY' ? '去年 (getLYVipDtl)' : '今年 (getTYVipDtl)' }} 消費明細
            </h3>
            <button class="btn btn-ghost btn-sm" @click="selectedVipUserId = ''">關閉明細</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>交易日期</th>
                  <th>專櫃代號</th>
                  <th>專櫃名稱</th>
                  <th>憑證/發票編號</th>
                  <th class="num">消費金額</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="vipDetailRows.length === 0">
                  <td colspan="5" class="empty-td">查無消費明細</td>
                </tr>
                <tr v-for="(d, idx) in vipDetailRows" :key="`${d.receipt_no}-${idx}`">
                  <td>{{ d.transaction_date || '-' }}</td>
                  <td>{{ d.counter_no || '-' }}</td>
                  <td>{{ d.counter_name || '-' }}</td>
                  <td>{{ d.receipt_no || '-' }}</td>
                  <td class="num">{{ formatNum(d.amount) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </template>

      <!-- 3. 點數移轉作業 -->
      <template v-else-if="activeTab === 'transfer'">
        <section class="card">
          <h3>執行點數移轉 (transferPoint)</h3>
          <form class="form-stack" @submit.prevent="handleTransferPoint">
            <div class="row-2">
              <div class="field">
                <label>轉出卡號 (old_card_id) *</label>
                <input v-model.trim="transferForm.old_card_id" type="text" required placeholder="請輸入轉出卡號" />
              </div>
              <div class="field">
                <label>轉入卡號 (new_card_id) *</label>
                <input v-model.trim="transferForm.new_card_id" type="text" required placeholder="請輸入轉入卡號" />
              </div>
            </div>
            <div class="row-4">
              <div class="field">
                <label>主卡模式 (is_main_card)</label>
                <select v-model="transferForm.is_main_card">
                  <option value="N">否 (N)</option>
                  <option value="Y">是 (Y)</option>
                </select>
              </div>
              <div class="field">
                <label>轉出後刪除舊卡 (is_delete)</label>
                <select v-model="transferForm.is_delete">
                  <option value="N">否 (N)</option>
                  <option value="Y">是 (Y)</option>
                </select>
              </div>
              <div class="field">
                <label>指定發票編號 (invoice_no，留空為全轉)</label>
                <input v-model.trim="transferForm.invoice_no" type="text" placeholder="選填" />
              </div>
              <div class="field">
                <label>銷售日期 (sale_s_date)</label>
                <input v-model="transferForm.sale_s_date" type="date" />
              </div>
            </div>
            <div>
              <button type="submit" class="btn btn-primary" :disabled="acting">
                {{ acting ? '移轉處理中...' : '確認執行轉點' }}
              </button>
            </div>
          </form>
        </section>

        <section class="card">
          <h3>點數移轉紀錄查詢 (getPointTransfer)</h3>
          <form class="filter-bar" @submit.prevent="fetchTransferLogs(1)">
            <div class="field grow">
              <label>搜尋關鍵字 (sKey)</label>
              <input v-model.trim="transferFilter.sKey" type="text" placeholder="卡號、發票號碼或經辦人員..." />
            </div>
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '查詢中...' : '查詢紀錄' }}
            </button>
          </form>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>轉出卡號</th>
                  <th>轉出主卡</th>
                  <th class="num">轉出前點數</th>
                  <th class="num">轉出後點數</th>
                  <th>轉入卡號</th>
                  <th>轉入主卡</th>
                  <th class="num">轉入前點數</th>
                  <th class="num">轉入後點數</th>
                  <th>發票號碼</th>
                  <th>刪除舊卡</th>
                  <th>經辦</th>
                  <th>作業時間</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="transferRows.length === 0">
                  <td colspan="12" class="empty-td">查無點數移轉紀錄</td>
                </tr>
                <tr v-for="(t, idx) in transferRows" :key="`${t.old_card_id}-${idx}`">
                  <td><strong>{{ t.old_card_id }}</strong></td>
                  <td>{{ t.old_mcard_id || '-' }}</td>
                  <td class="num">{{ formatNum(t.old_card_point1) }}</td>
                  <td class="num">{{ formatNum(t.old_card_point2) }}</td>
                  <td><strong>{{ t.new_card_id }}</strong></td>
                  <td>{{ t.new_mcard_id || '-' }}</td>
                  <td class="num">{{ formatNum(t.new_card_point1) }}</td>
                  <td class="num highlight">{{ formatNum(t.new_card_point2) }}</td>
                  <td>{{ t.invoice_no || '-' }}</td>
                  <td>{{ t.is_delete || 'N' }}</td>
                  <td>{{ t.access_id || '-' }}</td>
                  <td>{{ t.access_date || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="pager">
            <span>
              第 <strong>{{ transferPaging.page }}</strong> / <strong>{{ Math.max(transferPaging.total, 1) }}</strong> 頁，共 <strong>{{ transferPaging.records }}</strong> 筆
            </span>
            <div class="pager-btns">
              <button class="btn btn-ghost btn-sm" :disabled="loading || transferPaging.page <= 1" @click="fetchTransferLogs(transferPaging.page - 1)">
                上一頁
              </button>
              <button class="btn btn-ghost btn-sm" :disabled="loading || transferPaging.page >= transferPaging.total" @click="fetchTransferLogs(transferPaging.page + 1)">
                下一頁
              </button>
            </div>
          </div>
        </section>
      </template>

      <!-- 4. 加碼點數 (BetPoint) -->
      <template v-else>
        <section class="card">
          <h3>執行加碼點數計算 (runBetPoint)</h3>
          <form class="form-stack" @submit.prevent="handleRunBetPoint">
            <div class="row-3">
              <div class="field">
                <label>銷售起始日 (sale_s_date) *</label>
                <input v-model="betForm.sale_s_date" type="date" required />
              </div>
              <div class="field">
                <label>銷售結束日 (sale_e_date) *</label>
                <input v-model="betForm.sale_e_date" type="date" required />
              </div>
              <div class="field">
                <label>達標金額 (reach_price)</label>
                <input v-model.number="betForm.reach_price" type="number" min="0" />
              </div>
            </div>

            <div class="row-3">
              <div class="field">
                <label>加碼倍率 / 點數 (bet)</label>
                <input v-model.number="betForm.bet" type="number" step="0.1" />
              </div>
              <div class="field">
                <label>自訂規則旗標 (bet_rule)</label>
                <select v-model="betForm.bet_rule">
                  <option :value="false">標準倍數規則 (false)</option>
                  <option :value="true">自訂規則 (true)</option>
                </select>
              </div>
              <div class="field">
                <label>專櫃代號清單 (counter_no，每行一櫃)</label>
                <textarea v-model="betForm.counter_no" rows="2" placeholder="選填，每行一個櫃號"></textarea>
              </div>
            </div>

            <div class="checks-row">
              <label><input v-model="betForm.is_beyond_pay" type="checkbox" /> 限制指定支付 (is_beyond_pay)</label>
              <label><input v-model="betForm.is_beyond_card" type="checkbox" /> 限制指定卡別 (is_beyond_card)</label>
              <label><input v-model="betForm.is_unlimited_price" type="checkbox" /> 不限金額門檻 (is_unlimited_price)</label>
            </div>

            <div>
              <button type="submit" class="btn btn-primary" :disabled="acting">
                {{ acting ? '執行中...' : '執行加碼點數' }}
              </button>
            </div>
          </form>
        </section>

        <section class="card">
          <div class="section-top">
            <h3>今日未顯示加碼點數明細 (showBetPointLog)</h3>
            <button class="btn btn-ghost btn-sm" :disabled="loading" @click="fetchBetLogs">
              {{ loading ? '載入中...' : '查詢今日明細' }}
            </button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>櫃號 (tc_psa01)</th>
                  <th>交易日期 (tc_psa04)</th>
                  <th>卡號 (tc_psa13)</th>
                  <th class="num">販促金額 (tc_psa40)</th>
                  <th>會員姓名</th>
                  <th class="num">點數基準</th>
                  <th class="num">補登點數</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="betLogRows.length === 0">
                  <td colspan="7" class="empty-td">目前無今日未顯示加碼點數紀錄</td>
                </tr>
                <tr v-for="(b, idx) in betLogRows" :key="`${b.tc_psa01}-${b.tc_psa13}-${idx}`">
                  <td>{{ b.tc_psa01 || '-' }}</td>
                  <td>{{ b.tc_psa04 || '-' }}</td>
                  <td><strong>{{ b.tc_psa13 || '-' }}</strong></td>
                  <td class="num">{{ formatNum(b.tc_psa40) }}</td>
                  <td>{{ b.user_name || '-' }}</td>
                  <td class="num">{{ formatNum(b.point_base) }}</td>
                  <td class="num highlight">{{ formatNum(b.point) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { memberApi22 } from '@/api/memberApi22';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('lookup');
const loading = ref(false);
const acting = ref(false);
const feedback = reactive({ ok: true, msg: '' });

// 1. 會員查詢
const lookupForm = reactive({
  mode: 'base',
  card_id: '',
  sno: '',
});
const memberResult = ref(null);

// 2. VIP
const vipRows = ref([]);
const selectedVipUserId = ref('');
const vipDetailPeriod = ref('LY');
const vipDetailRows = ref([]);

// 3. 點數移轉
const transferForm = reactive({
  old_card_id: '',
  new_card_id: '',
  is_main_card: 'N',
  is_delete: 'N',
  invoice_no: '',
  sale_s_date: todayStr,
});
const transferFilter = reactive({ sKey: '' });
const transferPaging = reactive({ page: 1, rows: 20, total: 1, records: 0 });
const transferRows = ref([]);

// 4. 加碼點數
const betForm = reactive({
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  reach_price: 0,
  bet: 1,
  bet_rule: false,
  counter_no: '',
  is_beyond_pay: false,
  is_beyond_card: false,
  is_unlimited_price: false,
});
const betLogRows = ref([]);

onMounted(() => {
  fetchVipList();
});

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

async function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
  if (tab === 'vip' && vipRows.value.length === 0) {
    await fetchVipList();
  } else if (tab === 'transfer' && transferRows.value.length === 0) {
    await fetchTransferLogs(1);
  } else if (tab === 'bet') {
    await fetchBetLogs();
  }
}

function formatNum(val) {
  if (val === undefined || val === null || val === '') return '-';
  const num = Number(val);
  return Number.isNaN(num) ? String(val) : num.toLocaleString();
}

async function handleMemberLookup() {
  if (!lookupForm.card_id) return;
  loading.value = true;
  setFeedback(true, '');
  memberResult.value = null;
  try {
    const body = { card_id: lookupForm.card_id };
    let res;
    if (lookupForm.mode === 'vipRoom') {
      res = await memberApi22.getMemberData4VipRoom(body);
    } else if (lookupForm.mode === 'pd') {
      res = await memberApi22.getMemberData4PD(body);
    } else if (lookupForm.mode === 'campaign') {
      body.sno = lookupForm.sno;
      res = await memberApi22.getMember4Campaign(body);
    } else {
      res = await memberApi22.getMemberData(body);
    }
    memberResult.value = res;
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function fetchVipList() {
  loading.value = true;
  try {
    const res = await memberApi22.getVipData({}, { page: 1, rows: 50, sidx: '', sord: 'asc' });
    vipRows.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function loadVipDetails(userId, period) {
  selectedVipUserId.value = userId;
  vipDetailPeriod.value = period;
  loading.value = true;
  try {
    const fn = period === 'LY' ? memberApi22.getLYVipDtl : memberApi22.getTYVipDtl;
    const res = await fn({ user_id: userId }, { page: 1, rows: 50, sidx: '', sord: 'asc' });
    vipDetailRows.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleToggleVipStatus(userId) {
  acting.value = true;
  setFeedback(true, '');
  try {
    await memberApi22.updateStatus(userId);
    setFeedback(true, `已切換會員 [${userId}] 的 VIP 狀態`);
    await fetchVipList();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function handleTransferPoint() {
  acting.value = true;
  setFeedback(true, '');
  try {
    await memberApi22.transferPoint({ ...transferForm });
    setFeedback(true, `已成功將點數從 [${transferForm.old_card_id}] 移轉至 [${transferForm.new_card_id}]`);
    await fetchTransferLogs(1);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function fetchTransferLogs(targetPage = 1) {
  loading.value = true;
  try {
    const res = await memberApi22.getPointTransfer(
      { sKey: transferFilter.sKey },
      { page: targetPage, rows: transferPaging.rows, sidx: 'access_date', sord: 'desc' }
    );
    transferRows.value = res.rows || [];
    transferPaging.page = res.page || targetPage;
    transferPaging.total = res.total || 1;
    transferPaging.records = res.records ?? transferRows.value.length;
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleRunBetPoint() {
  acting.value = true;
  setFeedback(true, '');
  try {
    await memberApi22.runBetPoint({ ...betForm });
    setFeedback(true, '加碼點數批次執行完成');
    await fetchBetLogs();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function fetchBetLogs() {
  loading.value = true;
  try {
    const res = await memberApi22.showBetPointLog({});
    betLogRows.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.mem-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container { max-width: 1280px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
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
.card h3 { margin: 0 0 12px; font-size: 16px; }
.section-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.section-top h3 { margin: 0; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 14px; }
.form-stack { display: flex; flex-direction: column; gap: 12px; }
.row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.row-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.row-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.checks-row { display: flex; flex-wrap: wrap; gap: 18px; font-size: 13px; color: #374151; }
.checks-row label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
.field { display: flex; flex-direction: column; gap: 4px; min-width: 150px; }
.field.grow { flex: 1; min-width: 220px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select, .field textarea { border: 1px solid #d1d5db; border-radius: 5px; padding: 7px 10px; font-size: 13px; }
.kv-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 18px; margin-top: 10px; }
.kv { display: flex; flex-direction: column; gap: 2px; border-bottom: 1px solid #f3f4f6; padding-bottom: 6px; }
.kv .k { font-size: 12px; color: #6b7280; }
.kv .v { font-size: 14px; font-weight: 500; }
.kv .v.highlight { color: #2563eb; font-weight: 700; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap; }
.data-table th { background: #f9fafb; font-weight: 600; }
.data-table th.num, .data-table td.num { text-align: right; }
.data-table td.highlight { color: #2563eb; font-weight: 600; }
.data-table tr.selected { background: #eff6ff; }
.ops { display: flex; gap: 6px; }
.pill { padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
.pill.yes { background: #dcfce7; color: #166534; }
.pill.no { background: #f3f4f6; color: #4b5563; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.pager { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; font-size: 13px; color: #4b5563; }
.pager-btns { display: flex; gap: 8px; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 5px 11px; font-size: 12px; }
.btn-xs { padding: 4px 9px; font-size: 11px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #059669; color: #fff; }
.btn-ghost { background: #f3f4f6; color: #374151; }
</style>