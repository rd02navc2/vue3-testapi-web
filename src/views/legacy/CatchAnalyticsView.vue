<template>
  <div class="catch-page">
    <header class="page-head">
      <div>
        <h2>營運與會員消費分析</h2>
        <span class="sub">商品排行、會員名單篩選、部門交易與會員/年齡層消費統計</span>
      </div>
      <div class="tab-bar">
        <button :class="['tab-btn', { active: activeTab === 'rank' }]" @click="activeTab = 'rank'">
          商品排行
        </button>
        <button :class="['tab-btn', { active: activeTab === 'member' }]" @click="activeTab = 'member'">
          會員名單
        </button>
        <button :class="['tab-btn', { active: activeTab === 'deptTx' }]" @click="activeTab = 'deptTx'">
          部門交易
        </button>
        <button :class="['tab-btn', { active: activeTab === 'memberBuy' }]" @click="activeTab = 'memberBuy'">
          會員消費
        </button>
        <button :class="['tab-btn', { active: activeTab === 'ageBuy' }]" @click="activeTab = 'ageBuy'">
          年齡層消費
        </button>
      </div>
    </header>

    <div v-if="errorMsg" class="err-box">{{ errorMsg }}</div>

    <!-- 1. 商品排行 -->
    <section v-show="activeTab === 'rank'" class="card">
      <form class="filter-row" @submit.prevent="loadProductRank(1)">
        <div class="f-group">
          <label>銷售起日</label>
          <input v-model="rankQuery.sale_s_date" type="date" />
        </div>
        <div class="f-group">
          <label>銷售迄日</label>
          <input v-model="rankQuery.sale_e_date" type="date" />
        </div>
        <div class="f-group">
          <label>專櫃代號</label>
          <input v-model.trim="rankQuery.search_counterid" type="text" placeholder="例如：70037" />
        </div>
        <div class="f-group">
          <label>上限筆數 (search_count)</label>
          <input v-model.number="rankQuery.search_count" type="number" min="1" />
        </div>
        <button type="submit" class="btn btn-primary" :disabled="loading">查詢排行</button>
      </form>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>品號 (tc_psb19)</th>
              <th>品名 (ima02)</th>
              <th>數量 (tc_psb09)</th>
              <th>金額 (tc_psb13)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="rankRows.length === 0">
              <td colspan="4" class="empty">查無商品排行資料</td>
            </tr>
            <tr v-for="(r, i) in rankRows" :key="i">
              <td><strong>{{ r.tc_psb19 }}</strong></td>
              <td>{{ r.ima02 }}</td>
              <td>{{ Number(r.tc_psb09 || 0).toLocaleString() }}</td>
              <td>{{ Number(r.tc_psb13 || 0).toLocaleString() }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <span>共 {{ rankPager.records }} 筆，第 {{ rankPager.page }} / {{ rankPager.total || 1 }} 頁</span>
        <div class="btns">
          <button class="btn btn-ghost btn-sm" :disabled="rankPager.page <= 1" @click="loadProductRank(rankPager.page - 1)">
            上一頁
          </button>
          <button class="btn btn-ghost btn-sm" :disabled="rankPager.page >= rankPager.total" @click="loadProductRank(rankPager.page + 1)">
            下一頁
          </button>
        </div>
      </div>
    </section>

    <!-- 2. 會員名單 -->
    <section v-show="activeTab === 'member'" class="card">
      <form class="filter-row" @submit.prevent="loadMemberList(1)">
        <div class="f-group">
          <label>銷售起日 *</label>
          <input v-model="memberQuery.sale_s_date" type="date" required />
        </div>
        <div class="f-group">
          <label>銷售迄日 *</label>
          <input v-model="memberQuery.sale_e_date" type="date" required />
        </div>
        <div class="f-group">
          <label>查詢類型 (search_type) *</label>
          <input v-model.trim="memberQuery.search_type" type="text" required placeholder="例如：ALL" />
        </div>
        <div class="f-group">
          <label>專櫃代號 (逗號分隔)</label>
          <input v-model.trim="memberQuery.search_counterid" type="text" placeholder="例如：C001,C002" />
        </div>
        <div class="f-group">
          <label>包含地區</label>
          <input v-model.trim="memberQuery.search_city" type="text" placeholder="縣市或郵遞區號" />
        </div>
        <div class="f-group">
          <label>排除地區</label>
          <input v-model.trim="memberQuery.exclude_city" type="text" placeholder="排除縣市" />
        </div>
        <div class="f-group">
          <label>排除名單 (逗號分隔)</label>
          <input v-model.trim="memberQuery.excludeIdsText" type="text" placeholder="會員編號,以逗號分隔" />
        </div>
        <div class="f-group">
          <label>顯示筆數上限</label>
          <input v-model.number="memberQuery.search_count" type="number" min="1" />
        </div>
        <div class="f-checks">
          <label><input v-model="memberQuery.isInclude" type="checkbox" /> isInclude</label>
          <label><input v-model="memberQuery.isExclude" type="checkbox" /> isExclude</label>
        </div>
        <button type="submit" class="btn btn-primary" :disabled="loading">查詢會員</button>
      </form>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>會員編號</th>
              <th>姓名</th>
              <th>生日</th>
              <th>性別</th>
              <th>年齡</th>
              <th>消費次數</th>
              <th>消費金額</th>
              <th>拒收DM</th>
              <th>聯絡資訊</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="memberRows.length === 0">
              <td colspan="9" class="empty">查無會員資料</td>
            </tr>
            <tr v-for="(m, idx) in memberRows" :key="`${m.lpk01}-${idx}`">
              <td><strong>{{ m.lpk01 }}</strong></td>
              <td>{{ m.lpk04 }}</td>
              <td>{{ m.lpk05 }}</td>
              <td>{{ m.sex }}</td>
              <td>{{ m.age }}</td>
              <td>{{ m.lpk01_cnt }}</td>
              <td>{{ Number(m.tc_psb08 || 0).toLocaleString() }}</td>
              <td>{{ m.noDM }}</td>
              <td>{{ [m.lpk15, m.lpk18].filter(Boolean).join(' / ') || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <span>共 {{ memberPager.records }} 筆，第 {{ memberPager.page }} / {{ memberPager.total || 1 }} 頁</span>
        <div class="btns">
          <button class="btn btn-ghost btn-sm" :disabled="memberPager.page <= 1" @click="loadMemberList(memberPager.page - 1)">
            上一頁
          </button>
          <button class="btn btn-ghost btn-sm" :disabled="memberPager.page >= memberPager.total" @click="loadMemberList(memberPager.page + 1)">
            下一頁
          </button>
        </div>
      </div>
    </section>

    <!-- 3. 部門交易 -->
    <section v-show="activeTab === 'deptTx'" class="card">
      <form class="filter-row" @submit.prevent="loadDeptTx">
        <div class="f-group">
          <label>起始日期</label>
          <input v-model="deptTxQuery.sale_s_date" type="date" />
        </div>
        <div class="f-group">
          <label>結束日期</label>
          <input v-model="deptTxQuery.sale_e_date" type="date" />
        </div>
        <div class="f-group">
          <label>排序欄位</label>
          <input v-model.trim="deptTxQuery.sidx" type="text" />
        </div>
        <div class="f-group">
          <label>排序方向</label>
          <select v-model="deptTxQuery.sord">
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
        </div>
        <button type="submit" class="btn btn-primary" :disabled="loading">查詢部門交易</button>
      </form>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>樓層 (lnt09)</th>
              <th>部門代號 (lnt33)</th>
              <th>部門名稱 (oba02)</th>
              <th>業績1 (tc_psa08_1)</th>
              <th>業績2 (tc_psa08_2)</th>
              <th>筆數1</th>
              <th>筆數2</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="deptTxRows.length === 0">
              <td colspan="7" class="empty">查無部門交易資料</td>
            </tr>
            <tr v-for="(d, i) in deptTxRows" :key="i">
              <td>{{ d.lnt09 }}</td>
              <td>{{ d.lnt33 }}</td>
              <td>{{ d.oba02 }}</td>
              <td>{{ Number(d.tc_psa08_1 || 0).toLocaleString() }}</td>
              <td>{{ Number(d.tc_psa08_2 || 0).toLocaleString() }}</td>
              <td>{{ d.tc_psa08_cnt1 }}</td>
              <td>{{ d.tc_psa08_cnt2 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 4. 會員消費 -->
    <section v-show="activeTab === 'memberBuy'" class="card">
      <form class="filter-row" @submit.prevent="loadMemberBuy">
        <div class="f-group">
          <label>起始日期</label>
          <input v-model="memberBuyQuery.sale_s_date" type="date" />
        </div>
        <div class="f-group">
          <label>結束日期</label>
          <input v-model="memberBuyQuery.sale_e_date" type="date" />
        </div>
        <div class="f-group">
          <label>性別類型</label>
          <input v-model.trim="memberBuyQuery.sex_type" type="text" placeholder="全部或 0/1" />
        </div>
        <div class="f-group">
          <label>年齡層</label>
          <input v-model.trim="memberBuyQuery.age_level" type="text" />
        </div>
        <div class="f-group">
          <label>地區</label>
          <input v-model.trim="memberBuyQuery.search_city" type="text" />
        </div>
        <button type="submit" class="btn btn-primary" :disabled="loading">查詢會員消費</button>
      </form>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>樓層</th>
              <th>部門代號</th>
              <th>部門名稱</th>
              <th>消費金額 (tc_psa08)</th>
              <th>平均客單 (m_avg_price)</th>
              <th>tc_psa07</th>
              <th>tc_psa39</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="memberBuyRows.length === 0">
              <td colspan="7" class="empty">查無會員消費資料</td>
            </tr>
            <tr v-for="(b, i) in memberBuyRows" :key="i">
              <td>{{ b.lnt09 }}</td>
              <td>{{ b.lnt33 }}</td>
              <td>{{ b.oba02 }}</td>
              <td>{{ Number(b.tc_psa08 || 0).toLocaleString() }}</td>
              <td>{{ Number(b.m_avg_price || 0).toLocaleString() }}</td>
              <td>{{ b.tc_psa07 }}</td>
              <td>{{ b.tc_psa39 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 5. 年齡層消費 -->
    <section v-show="activeTab === 'ageBuy'" class="card">
      <form class="filter-row" @submit.prevent="loadAgeBuy">
        <div class="f-group">
          <label>起始日期</label>
          <input v-model="ageBuyQuery.sale_s_date" type="date" />
        </div>
        <div class="f-group">
          <label>結束日期</label>
          <input v-model="ageBuyQuery.sale_e_date" type="date" />
        </div>
        <div class="f-group">
          <label>查詢類型</label>
          <input v-model.trim="ageBuyQuery.search_type" type="text" />
        </div>
        <div class="f-group">
          <label>專櫃代號</label>
          <input v-model.trim="ageBuyQuery.search_counterid" type="text" />
        </div>
        <div class="f-group">
          <label>性別類型</label>
          <input v-model.trim="ageBuyQuery.sex_type" type="text" />
        </div>
        <div class="f-group">
          <label>地區</label>
          <input v-model.trim="ageBuyQuery.search_city" type="text" />
        </div>
        <button type="submit" class="btn btn-primary" :disabled="loading">查詢年齡層</button>
      </form>

      <div v-if="ageChartItems.length > 0" class="chart-box">
        <h4>年齡層消費金額分佈 (list0 / list1)</h4>
        <div v-for="c in ageChartItems" :key="c.label" class="bar-line">
          <span class="bar-name">{{ c.label }}</span>
          <div class="bar-bg">
            <div
              class="bar-fg"
              :style="{ width: `${maxAgeAmt > 0 ? (c.amount / maxAgeAmt) * 100 : 0}%` }"
            />
          </div>
          <span class="bar-val">{{ Number(c.amount || 0).toLocaleString() }}</span>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>年齡層 (age_level)</th>
              <th>消費金額 (tc_psa08)</th>
              <th>平均客單 (m_avg_price)</th>
              <th>筆數 (rec_cnt)</th>
              <th>tc_psa07</th>
              <th>tc_psa39</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="ageBuyRows.length === 0">
              <td colspan="6" class="empty">查無年齡層消費資料</td>
            </tr>
            <tr v-for="(a, i) in ageBuyRows" :key="i">
              <td><strong>{{ a.age_level }}</strong></td>
              <td>{{ Number(a.tc_psa08 || 0).toLocaleString() }}</td>
              <td>{{ Number(a.m_avg_price || 0).toLocaleString() }}</td>
              <td>{{ a.rec_cnt }}</td>
              <td>{{ a.tc_psa07 }}</td>
              <td>{{ a.tc_psa39 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { catchApi } from '@/api/catchApi';

const activeTab = ref('rank');
const loading = ref(false);
const errorMsg = ref('');

const now = new Date();
const y = now.getFullYear();
const m = String(now.getMonth() + 1).padStart(2, '0');
const defaultStart = `${y}-${m}-01`;
const defaultEnd = `${y}-${m}-${String(new Date(y, now.getMonth() + 1, 0).getDate()).padStart(2, '0')}`;

// 商品排行
const rankQuery = reactive({
  sale_s_date: defaultStart,
  sale_e_date: defaultEnd,
  search_counterid: '',
  search_count: 100,
});
const rankRows = ref([]);
const rankPager = reactive({ page: 1, rows: 10, total: 1, records: 0 });

// 會員名單
const memberQuery = reactive({
  sale_s_date: defaultStart,
  sale_e_date: defaultEnd,
  search_type: 'ALL',
  search_counterid: '',
  search_city: '',
  exclude_city: '',
  excludeIdsText: '',
  search_count: 100,
  isInclude: false,
  isExclude: false,
});
const memberRows = ref([]);
const memberPager = reactive({ page: 1, rows: 10, total: 1, records: 0 });

// 部門交易
const deptTxQuery = reactive({
  sale_s_date: defaultStart,
  sale_e_date: defaultEnd,
  sidx: 'tc_psa04',
  sord: 'ASC',
});
const deptTxRows = ref([]);

// 會員消費
const memberBuyQuery = reactive({
  sale_s_date: defaultStart,
  sale_e_date: defaultEnd,
  sex_type: '',
  age_level: '',
  search_city: '',
  sidx: '',
  sord: '',
});
const memberBuyRows = ref([]);

// 年齡層消費
const ageBuyQuery = reactive({
  sale_s_date: defaultStart,
  sale_e_date: defaultEnd,
  search_type: '',
  search_counterid: '',
  sex_type: '',
  search_city: '',
  sidx: '',
  sord: '',
});
const ageBuyRows = ref([]);
const ageChartItems = ref([]);
const maxAgeAmt = computed(() =>
  ageChartItems.value.reduce((acc, x) => Math.max(acc, Number(x.amount || 0)), 0)
);

onMounted(() => {
  loadProductRank(1);
});

function runSafe(fn) {
  errorMsg.value = '';
  loading.value = true;
  return fn().catch((err) => {
    errorMsg.value = err.message || '查詢發生錯誤';
  }).finally(() => {
    loading.value = false;
  });
}

function loadProductRank(page = 1) {
  rankPager.page = page;
  return runSafe(async () => {
    const res = await catchApi.getProductRank({
      page: rankPager.page,
      rows: rankPager.rows,
      ...rankQuery,
    });
    rankRows.value = res.rows || [];
    rankPager.page = res.page || page;
    rankPager.total = res.total || 1;
    rankPager.records = res.records || 0;
  });
}

function loadMemberList(page = 1) {
  memberPager.page = page;
  return runSafe(async () => {
    const excludeArr = memberQuery.excludeIdsText
      ? memberQuery.excludeIdsText.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    const res = await catchApi.getMemberList({
      page: memberPager.page,
      rows: memberPager.rows,
      payload: {
        sale_s_date: memberQuery.sale_s_date,
        sale_e_date: memberQuery.sale_e_date,
        search_type: memberQuery.search_type,
        search_counterid: memberQuery.search_counterid,
        search_city: memberQuery.search_city,
        exclude_city: memberQuery.exclude_city,
        search_exclude: excludeArr,
        search_count: memberQuery.search_count,
        isInclude: String(memberQuery.isInclude),
        isExclude: String(memberQuery.isExclude),
      },
    });
    memberRows.value = res.rows || [];
    memberPager.page = res.page || page;
    memberPager.total = res.total || 1;
    memberPager.records = res.records || 0;
  });
}

function loadDeptTx() {
  return runSafe(async () => {
    const res = await catchApi.getDeptTransaction({ ...deptTxQuery });
    deptTxRows.value = res.rows || [];
  });
}

function loadMemberBuy() {
  return runSafe(async () => {
    const res = await catchApi.getMemberBuy({ ...memberBuyQuery });
    memberBuyRows.value = res.rows || [];
  });
}

function loadAgeBuy() {
  return runSafe(async () => {
    const res = await catchApi.getMemberAgeBuy({ ...ageBuyQuery });
    ageBuyRows.value = res.rows || [];
    const labels = res.list0 || [];
    const vals = res.list1 || [];
    ageChartItems.value = labels.map((label, idx) => ({
      label,
      amount: Number(vals[idx] ?? 0),
    }));
  });
}
</script>

<style scoped>
.catch-page {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  margin-bottom: 16px;
}
.page-head h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  font-size: 12px;
  color: #6b7280;
}
.tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.tab-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}
.tab-btn.active {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}
.err-box {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 13px;
}
.card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
  background: #f9fafb;
  padding: 14px;
  border-radius: 6px;
  margin-bottom: 16px;
}
.f-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.f-group label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.f-group input,
.f-group select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 6px 9px;
  font-size: 13px;
}
.f-checks {
  display: flex;
  gap: 10px;
  font-size: 12px;
  padding-bottom: 6px;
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
  padding: 9px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.empty {
  text-align: center;
  padding: 24px;
  color: #9ca3af;
}
.pager {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 14px;
  font-size: 13px;
}
.btns {
  display: flex;
  gap: 8px;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 7px 14px;
  cursor: pointer;
  font-size: 13px;
}
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-ghost {
  background: #e5e7eb;
  color: #374151;
}
.chart-box {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 14px;
  margin-bottom: 16px;
}
.chart-box h4 {
  margin: 0 0 10px;
  font-size: 14px;
}
.bar-line {
  display: grid;
  grid-template-columns: 140px 1fr 120px;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
  font-size: 12px;
}
.bar-bg {
  background: #e5e7eb;
  height: 12px;
  border-radius: 6px;
  overflow: hidden;
}
.bar-fg {
  background: #2563eb;
  height: 100%;
}
.bar-val {
  text-align: right;
  font-weight: 600;
}
</style>