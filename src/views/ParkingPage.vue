<template>
  <div class="park-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>停車折抵、試算與月租車管理 (Parking)</h2>
          <p class="sub">執行停車費試算與折抵勾選、查詢車牌折抵歷程，並維護折抵規則與月租車輛</p>
        </div>
      </header>

      <nav class="tabs">
        <button :class="['tab-btn', { active: activeTab === 'exec' }]" @click="switchTab('exec')">
          停車試算與折抵
        </button>
        <button :class="['tab-btn', { active: activeTab === 'hist' }]" @click="switchTab('hist')">
          車牌折抵歷程
        </button>
        <button :class="['tab-btn', { active: activeTab === 'rules' }]" @click="switchTab('rules')">
          折抵規則設定
        </button>
        <button :class="['tab-btn', { active: activeTab === 'rent' }]" @click="switchTab('rent')">
          月租車管理
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 1. 停車試算與折抵 -->
      <template v-if="activeTab === 'exec'">
        <section class="card">
          <h3>停車費試算 (getDiscExec)</h3>
          <form class="filter-bar" @submit.prevent="handleTrialCalc">
            <div class="field">
              <label>會員卡號 (card_id) *</label>
              <input v-model.trim="execForm.card_id" type="text" required placeholder="請輸入卡號" />
            </div>
            <div class="field">
              <label>車牌號碼 (car_no) *</label>
              <input v-model.trim="execForm.car_no" type="text" required placeholder="例如 ABC-1234" />
            </div>
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '試算中...' : '開始試算' }}
            </button>
          </form>

          <div v-if="unlimitedNotice" class="info-banner">
            此車輛為不限期月租車（Success: R），無須計算臨停折抵費用。
          </div>

          <template v-if="calcData">
            <div class="kv-grid">
              <div class="kv"><span class="k">進場時間 (enter_date)</span><span class="v">{{ calcData.enter_date || '-' }}</span></div>
              <div class="kv"><span class="k">出場時間 (exit_date)</span><span class="v">{{ calcData.exit_date || '-' }}</span></div>
              <div class="kv">
                <span class="k">實際停放時數 / 分鐘</span>
                <span class="v">{{ calcData.parking_time_hour ?? '-' }} 小時 {{ calcData.parking_time_minute ?? '-' }} 分</span>
              </div>
              <div class="kv"><span class="k">計費時數 (parking_hour)</span><span class="v">{{ calcData.parking_hour ?? '-' }}</span></div>
              <div class="kv"><span class="k">原始停車費 (parking_fee)</span><span class="v">{{ formatNum(calcData.parking_fee) }}</span></div>
              <div class="kv"><span class="k">折抵金額 (disc_fee)</span><span class="v">{{ formatNum(calcData.disc_fee) }}</span></div>
              <div class="kv"><span class="k">應付金額 (parking_pay)</span><span class="v highlight">{{ formatNum(calcData.parking_pay) }}</span></div>
              <div class="kv"><span class="k">已繳金額 (paid_amt)</span><span class="v">{{ formatNum(calcData.paid_amt) }}</span></div>
              <div class="kv"><span class="k">總折抵 / 實際折抵時數</span><span class="v">{{ calcData.tot_disc_hour ?? 0 }} / {{ calcData.real_disc_hour ?? 0 }}</span></div>
              <div class="kv"><span class="k">其他折抵時數 / 金額</span><span class="v">{{ calcData.other_disc_hour ?? 0 }} 時 / {{ formatNum(calcData.other_disc_fee) }}</span></div>
            </div>

            <div class="sub-box top-gap">
              <h4>目前折抵明細 (rows)</h4>
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>單號 (p_no)</th>
                      <th>折抵代號</th>
                      <th>折抵名稱</th>
                      <th class="num">折抵時數</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="calcDetailRows.length === 0">
                      <td colspan="5" class="empty-td">尚無折抵明細</td>
                    </tr>
                    <tr v-for="(d, idx) in calcDetailRows" :key="`${d.p_no || idx}-${d.disc_id || idx}`">
                      <td>{{ d.p_no ?? '-' }}</td>
                      <td>{{ d.disc_id || '-' }}</td>
                      <td>{{ d.disc_name || '-' }}</td>
                      <td class="num">{{ d.disc_hour ?? '-' }}</td>
                      <td>
                        <button
                          type="button"
                          class="btn btn-danger btn-xs"
                          :disabled="acting"
                          @click="handleToggleExec(d, 'N')"
                        >
                          取消折抵
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="sub-box top-gap">
              <h4>新增折抵項目 (updateDiscExec)</h4>
              <form class="filter-bar no-mb" @submit.prevent="handleAddExec">
                <div class="field">
                  <label>會員編號 (user_id)</label>
                  <input v-model.trim="addExecForm.user_id" type="text" placeholder="選填" />
                </div>
                <div class="field">
                  <label>折抵方案 (disc_id) *</label>
                  <select v-model="addExecForm.disc_id" required>
                    <option value="">請選擇折抵方案</option>
                    <option v-for="r in discList" :key="r.disc_id" :value="r.disc_id">
                      {{ r.disc_id }} - {{ r.disc_name }}
                    </option>
                  </select>
                </div>
                <div class="field">
                  <label>倍數 / 數值 (update_value)</label>
                  <input v-model.trim="addExecForm.update_value" type="text" placeholder="留空為預設 1 倍" />
                </div>
                <button type="submit" class="btn btn-secondary" :disabled="acting">
                  {{ acting ? '套用中...' : '套用折抵' }}
                </button>
              </form>
            </div>
          </template>
        </section>
      </template>

      <!-- 2. 車牌折抵歷程 -->
      <section v-else-if="activeTab === 'hist'" class="card">
        <h3>車牌折抵歷史紀錄查詢 (getHistByCarNO)</h3>
        <form class="filter-bar" @submit.prevent="fetchHist(1)">
          <div class="field grow">
            <label>車牌號碼 (car_no) *</label>
            <input v-model.trim="histForm.car_no" type="text" required placeholder="請輸入車牌號碼" />
          </div>
          <div class="field">
            <label>每頁筆數 (rows)</label>
            <select v-model.number="histForm.rows">
              <option :value="10">10 筆</option>
              <option :value="20">20 筆</option>
              <option :value="50">50 筆</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢歷程' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>車牌號碼</th>
                <th>進場時間</th>
                <th>出場時間</th>
                <th>卡號</th>
                <th>折抵代號</th>
                <th>折抵名稱</th>
                <th class="num">折抵時數</th>
                <th>已使用</th>
                <th>折抵時間</th>
                <th>折抵人員</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="histRows.length === 0">
                <td colspan="10" class="empty-td">查無停車折抵歷程</td>
              </tr>
              <tr v-for="(h, idx) in histRows" :key="`${h.car_no}-${h.access_date}-${idx}`">
                <td><strong>{{ h.car_no }}</strong></td>
                <td>{{ h.enter_date || '-' }}</td>
                <td>{{ h.exit_date || '-' }}</td>
                <td>{{ h.card_id || '-' }}</td>
                <td>{{ h.disc_id || '-' }}</td>
                <td>{{ h.disc_name || '-' }}</td>
                <td class="num">{{ h.disc_hour ?? '-' }}</td>
                <td>{{ h.is_used || 'N' }}</td>
                <td>{{ h.access_date || '-' }}</td>
                <td>{{ h.access_id || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pager">
          <span>
            第 <strong>{{ histForm.page }}</strong> / <strong>{{ Math.max(histPaging.total, 1) }}</strong> 頁，共 <strong>{{ histPaging.records }}</strong> 筆
          </span>
          <div class="pager-btns">
            <button class="btn btn-ghost btn-sm" :disabled="loading || histForm.page <= 1" @click="fetchHist(histForm.page - 1)">
              上一頁
            </button>
            <button class="btn btn-ghost btn-sm" :disabled="loading || histForm.page >= histPaging.total" @click="fetchHist(histForm.page + 1)">
              下一頁
            </button>
          </div>
        </div>
      </section>

      <!-- 3. 折抵規則設定 -->
      <template v-else-if="activeTab === 'rules'">
        <section class="card">
          <div class="section-top">
            <h3>{{ ruleForm.status === 'I' ? '新增折抵規則 (I)' : `編輯折抵規則：${ruleForm.disc_id} (U)` }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" @click="resetRuleForm">切換為新增模式</button>
          </div>

          <form class="form-stack" @submit.prevent="handleSaveRule">
            <div class="row-4">
              <div class="field">
                <label>作業模式 (status)</label>
                <select v-model="ruleForm.status">
                  <option value="I">新增 (I)</option>
                  <option value="U">更新 (U)</option>
                </select>
              </div>
              <div class="field">
                <label>折抵代號 (disc_id) *</label>
                <input v-model.trim="ruleForm.disc_id" type="text" required :readonly="ruleForm.status === 'U'" placeholder="例如 D01" />
              </div>
              <div class="field">
                <label>折抵名稱 (disc_name) *</label>
                <input v-model.trim="ruleForm.disc_name" type="text" required placeholder="例如 消費折抵1小時" />
              </div>
              <div class="field">
                <label>折抵時數 (disc_hour)</label>
                <input v-model="ruleForm.disc_hour" type="number" step="0.5" placeholder="例如 1" />
              </div>
            </div>

            <div class="row-4">
              <div class="field">
                <label>時數上限 (hour_max)</label>
                <input v-model.trim="ruleForm.hour_max" type="text" placeholder="選填" />
              </div>
              <div class="field">
                <label>排序順序 (sort_order)</label>
                <input v-model.number="ruleForm.sort_order" type="number" />
              </div>
              <div class="field">
                <label>是否啟用 (is_active)</label>
                <select v-model="ruleForm.is_active">
                  <option value="Y">啟用 (Y)</option>
                  <option value="N">停用 (N)</option>
                </select>
              </div>
              <div class="field">
                <label>不限時數 (is_unlimited_hour)</label>
                <select v-model="ruleForm.is_unlimited_hour">
                  <option value="N">否 (N)</option>
                  <option value="Y">是 (Y)</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label>規則說明 (disc_desc)</label>
              <input v-model.trim="ruleForm.disc_desc" type="text" placeholder="選填" />
            </div>

            <div>
              <button type="submit" class="btn btn-primary" :disabled="acting">
                {{ acting ? '儲存中...' : '儲存折抵規則' }}
              </button>
            </div>
          </form>
        </section>

        <section class="card">
          <div class="section-top">
            <h3>折抵規則清單 (getDiscSet)</h3>
            <button type="button" class="btn btn-ghost btn-sm" :disabled="loading" @click="fetchDiscSet">重新整理</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>折抵代號</th>
                  <th>折抵名稱</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="discList.length === 0">
                  <td colspan="3" class="empty-td">尚無折抵規則資料</td>
                </tr>
                <tr v-for="r in discList" :key="r.disc_id">
                  <td><strong>{{ r.disc_id }}</strong></td>
                  <td>{{ r.disc_name }}</td>
                  <td>
                    <button type="button" class="btn btn-ghost btn-xs" @click="editRule(r.disc_id)">
                      載入編輯
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </template>

      <!-- 4. 月租車管理 -->
      <template v-else>
        <section class="card">
          <h3>新增 / 更新月租車 (saveRentCar)</h3>
          <form class="form-stack" @submit.prevent="handleSaveRent">
            <div class="row-4">
              <div class="field">
                <label>車牌號碼 (carNo) *</label>
                <input v-model.trim="rentForm.carNo" type="text" required placeholder="例如 ABC-1234" />
              </div>
              <div class="field">
                <label>車主 / 使用人姓名 (userName)</label>
                <input v-model.trim="rentForm.userName" type="text" placeholder="請輸入姓名" />
              </div>
              <div class="field">
                <label>起始日期 (startDate)</label>
                <input v-model="rentForm.startDate" type="date" :disabled="rentForm.isUnlimitedDate" />
              </div>
              <div class="field">
                <label>結束日期 (endDate)</label>
                <input v-model="rentForm.endDate" type="date" :disabled="rentForm.isUnlimitedDate" />
              </div>
            </div>

            <div class="checks-row">
              <label>
                <input v-model="rentForm.isUnlimitedDate" type="checkbox" />
                <span>不限期月租 (isUnlimitedDate)</span>
              </label>
            </div>

            <div>
              <button type="submit" class="btn btn-primary" :disabled="acting">
                {{ acting ? '儲存中...' : '儲存月租車' }}
              </button>
            </div>
          </form>
        </section>

        <section class="card">
          <div class="section-top">
            <h3>月租車清單 (getRentCar)</h3>
            <button type="button" class="btn btn-ghost btn-sm" :disabled="loading" @click="fetchRentList">重新整理</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>車牌號碼</th>
                  <th>車主姓名</th>
                  <th>不限期</th>
                  <th>起始日期</th>
                  <th>結束日期</th>
                  <th>建檔人員</th>
                  <th>建檔時間</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="rentRows.length === 0">
                  <td colspan="8" class="empty-td">查無月租車資料</td>
                </tr>
                <tr v-for="(item, idx) in rentRows" :key="`${item.car_no}-${idx}`">
                  <td><strong>{{ item.car_no }}</strong></td>
                  <td>{{ item.user_name || '-' }}</td>
                  <td>{{ item.is_unlimited_date || 'N' }}</td>
                  <td>{{ item.sale_s_date || '-' }}</td>
                  <td>{{ item.sale_e_date || '-' }}</td>
                  <td>{{ item.access_id || '-' }}</td>
                  <td>{{ item.access_date || '-' }}</td>
                  <td class="ops">
                    <button type="button" class="btn btn-ghost btn-xs" @click="prefillRent(item)">編輯</button>
                    <button type="button" class="btn btn-danger btn-xs" :disabled="acting" @click="handleDeleteRent(item.car_no)">
                      刪除
                    </button>
                  </td>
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
import { parkingApi2 } from '@/api/parkingApi2';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('exec');
const loading = ref(false);
const acting = ref(false);
const feedback = reactive({ ok: true, msg: '' });

// 1. 試算與折抵
const execForm = reactive({ card_id: '', car_no: '' });
const unlimitedNotice = ref(false);
const calcData = ref(null);
const calcDetailRows = ref([]);
const addExecForm = reactive({ user_id: '', disc_id: '', update_value: '' });

// 2. 歷史紀錄
const histForm = reactive({ car_no: '', page: 1, rows: 10, sidx: '', sord: 'desc' });
const histPaging = reactive({ total: 1, records: 0 });
const histRows = ref([]);

// 3. 折抵規則
const discList = ref([]);
const ruleForm = reactive({
  status: 'I',
  disc_id: '',
  disc_name: '',
  disc_desc: '',
  disc_hour: '',
  is_active: 'Y',
  is_unlimited_hour: 'N',
  hour_max: '',
  sort_order: 0,
});

// 4. 月租車
const rentRows = ref([]);
const rentForm = reactive({
  carNo: '',
  userName: '',
  isUnlimitedDate: false,
  startDate: todayStr,
  endDate: todayStr,
});

onMounted(async () => {
  await fetchDiscSet();
});

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

async function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
  if (tab === 'rules' || tab === 'exec') {
    await fetchDiscSet();
  } else if (tab === 'rent') {
    await fetchRentList();
  }
}

function formatNum(val) {
  if (val === undefined || val === null || val === '') return '-';
  const num = Number(val);
  return Number.isNaN(num) ? String(val) : num.toLocaleString();
}

function parseDetailRows(rawRows) {
  if (!rawRows) return [];
  if (Array.isArray(rawRows)) return rawRows;
  if (typeof rawRows === 'string') {
    try {
      const parsed = JSON.parse(rawRows);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function handleTrialCalc() {
  if (!execForm.card_id || !execForm.car_no) return;
  loading.value = true;
  setFeedback(true, '');
  unlimitedNotice.value = false;
  calcData.value = null;
  calcDetailRows.value = [];
  try {
    const res = await parkingApi2.getDiscExec({
      card_id: execForm.card_id,
      car_no: execForm.car_no.toUpperCase(),
    });
    if (res.Success === 'R') {
      unlimitedNotice.value = true;
      return;
    }
    calcData.value = res;
    calcDetailRows.value = parseDetailRows(res.rows);
    const firstPno = calcDetailRows.value[0]?.p_no;
    if (firstPno !== undefined && firstPno !== null) {
      addExecForm.p_no = firstPno;
    }
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleAddExec() {
  if (!addExecForm.disc_id) return;
  acting.value = true;
  setFeedback(true, '');
  try {
    await parkingApi2.updateDiscExec({
      is_checkd: 'Y',
      p_no: calcDetailRows.value[0]?.p_no ?? null,
      user_id: addExecForm.user_id,
      card_id: execForm.card_id,
      car_no: execForm.car_no.toUpperCase(),
      disc_id: addExecForm.disc_id,
      update_value: addExecForm.update_value,
    });
    setFeedback(true, '已套用折抵方案');
    await handleTrialCalc();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function handleToggleExec(detailRow, flag) {
  acting.value = true;
  setFeedback(true, '');
  try {
    await parkingApi2.updateDiscExec({
      is_checkd: flag,
      p_no: detailRow.p_no ?? null,
      user_id: addExecForm.user_id,
      card_id: execForm.card_id,
      car_no: (detailRow.car_no || execForm.car_no).toUpperCase(),
      disc_id: detailRow.disc_id,
      update_value: '',
    });
    setFeedback(true, '已更新折抵明細');
    await handleTrialCalc();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function fetchHist(targetPage = 1) {
  if (!histForm.car_no) return;
  histForm.page = targetPage;
  loading.value = true;
  setFeedback(true, '');
  try {
    const res = await parkingApi2.getHistByCarNO({
      car_no: histForm.car_no.toUpperCase(),
      page: histForm.page,
      rows: histForm.rows,
      sidx: histForm.sidx,
      sord: histForm.sord,
    });
    histRows.value = res.rows || [];
    histForm.page = res.page || targetPage;
    histPaging.total = res.total || 1;
    histPaging.records = res.records ?? histRows.value.length;
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function fetchDiscSet() {
  loading.value = true;
  try {
    const res = await parkingApi2.getDiscSet({}, { page: 1, rows: 50, sidx: '', sord: 'asc' });
    discList.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

function resetRuleForm() {
  Object.assign(ruleForm, {
    status: 'I',
    disc_id: '',
    disc_name: '',
    disc_desc: '',
    disc_hour: '',
    is_active: 'Y',
    is_unlimited_hour: 'N',
    hour_max: '',
    sort_order: 0,
  });
}

async function editRule(discId) {
  loading.value = true;
  setFeedback(true, '');
  try {
    const res = await parkingApi2.getDiscSetByID(discId);
    Object.assign(ruleForm, {
      status: 'U',
      disc_id: res.disc_id || discId,
      disc_name: res.disc_name || '',
      disc_desc: res.disc_desc || '',
      disc_hour: res.disc_hour ?? '',
      is_active: res.is_active || 'Y',
      is_unlimited_hour: res.is_unlimited_hour || 'N',
      hour_max: res.hour_max || '',
      sort_order: res.sort_order ?? 0,
    });
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleSaveRule() {
  acting.value = true;
  setFeedback(true, '');
  try {
    await parkingApi2.saveDiscSet({
      ...ruleForm,
      disc_hour: ruleForm.disc_hour === '' ? '' : String(ruleForm.disc_hour),
    });
    setFeedback(true, `折抵規則 [${ruleForm.disc_id}] 已儲存`);
    await fetchDiscSet();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function fetchRentList() {
  loading.value = true;
  try {
    const res = await parkingApi2.getRentCar({});
    rentRows.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

function prefillRent(item) {
  rentForm.carNo = item.car_no || '';
  rentForm.userName = item.user_name || '';
  rentForm.isUnlimitedDate = item.is_unlimited_date === 'Y';
  rentForm.startDate = item.sale_s_date || todayStr;
  rentForm.endDate = item.sale_e_date || todayStr;
}

async function handleSaveRent() {
  acting.value = true;
  setFeedback(true, '');
  try {
    await parkingApi2.saveRentCar({
      carNo: rentForm.carNo.toUpperCase(),
      userName: rentForm.userName,
      isUnlimitedDate: rentForm.isUnlimitedDate ? 'true' : 'false',
      startDate: rentForm.isUnlimitedDate ? '' : rentForm.startDate,
      endDate: rentForm.isUnlimitedDate ? '' : rentForm.endDate,
    });
    setFeedback(true, `月租車 [${rentForm.carNo.toUpperCase()}] 已儲存`);
    await fetchRentList();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}

async function handleDeleteRent(carNo) {
  acting.value = true;
  setFeedback(true, '');
  try {
    await parkingApi2.delRentCar(carNo);
    setFeedback(true, `已刪除月租車 [${carNo}]`);
    await fetchRentList();
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    acting.value = false;
  }
}
</script>

<style scoped>
.park-page {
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
.top-gap { margin-top: 14px; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tab-btn { background: #fff; border: 1px solid #d1d5db; padding: 9px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500; color: #374151; }
.tab-btn.active { background: #2563eb; color: #fff; border-color: #2563eb; }
.alert { padding: 10px 14px; border-radius: 6px; font-size: 13px; }
.alert-ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.alert-err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.info-banner { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; padding: 10px 14px; border-radius: 6px; font-size: 13px; }
.card { background: #fff; padding: 20px 22px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.card h3 { margin: 0 0 12px; font-size: 16px; }
.sub-box { border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px 14px; background: #f9fafb; }
.sub-box h4 { margin: 0 0 8px; font-size: 13px; color: #374151; }
.section-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.section-top h3 { margin: 0; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 14px; }
.filter-bar.no-mb { margin-bottom: 0; }
.form-stack { display: flex; flex-direction: column; gap: 12px; }
.row-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.checks-row { display: flex; gap: 16px; font-size: 13px; }
.checks-row label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
.field { display: flex; flex-direction: column; gap: 4px; min-width: 150px; }
.field.grow { flex: 1; min-width: 220px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select { border: 1px solid #d1d5db; border-radius: 5px; padding: 7px 10px; font-size: 13px; }
.kv-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 18px; margin-top: 10px; }
.kv { display: flex; flex-direction: column; gap: 2px; border-bottom: 1px solid #f3f4f6; padding-bottom: 6px; }
.kv .k { font-size: 12px; color: #6b7280; }
.kv .v { font-size: 13px; font-weight: 500; }
.kv .v.highlight { color: #2563eb; font-weight: 700; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap; }
.data-table th { background: #f9fafb; font-weight: 600; }
.data-table th.num, .data-table td.num { text-align: right; }
.ops { display: flex; gap: 6px; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.pager { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; font-size: 13px; color: #4b5563; }
.pager-btns { display: flex; gap: 8px; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 5px 11px; font-size: 12px; }
.btn-xs { padding: 4px 9px; font-size: 11px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #059669; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }
.btn-ghost { background: #f3f4f6; color: #374151; }
</style>