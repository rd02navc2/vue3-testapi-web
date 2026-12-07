<template>
  <div class="bi-analysis-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>BI 營收、毛利與同期對比分析中心</h2>
          <p class="sub">整合部類業績與毛利、專櫃區間對比、年度趨勢、特約專櫃與對比日設定</p>
        </div>
        <div class="badge-group">
          <span class="pill">樓層範圍：1F ~ 5F、B1 ~ B2</span>
        </div>
      </header>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <section class="card">
        <div class="tab-bar">
          <button
            v-for="t in tabs"
            :key="t.key"
            type="button"
            :class="['tab-btn', { active: activeTab === t.key }]"
            @click="switchTab(t.key)"
          >
            {{ t.label }}
          </button>
        </div>

        <!-- Tab 1: 部類業績與毛利分析 -->
        <template v-if="activeTab === 'dept'">
          <div class="toolbar">
            <div class="field">
              <label>基準日期 (sale_s_date)</label>
              <input v-model="deptQuery.sale_s_date" type="date" />
            </div>
            <div class="field">
              <label>樓層 (search_floor)</label>
              <select v-model="deptQuery.search_floor">
                <option v-for="fl in floorOptions" :key="fl" :value="fl">
                  {{ fl === 'ALL' ? '全部樓層 (ALL)' : fl }}
                </option>
              </select>
            </div>
            <div class="field">
              <label>分析模式</label>
              <select v-model="deptQuery.mode">
                <option value="record">業績與交易筆數 (getSaleRecordAnalysis)</option>
                <option value="profit">業績與毛利額 (getGrossProfit)</option>
              </select>
            </div>
            <div class="actions">
              <button type="button" class="btn btn-primary" :disabled="loading" @click="fetchDeptAnalysis">
                {{ loading ? '查詢中...' : '執行分析' }}
              </button>
            </div>
          </div>

          <div class="kpi-strip mt-16">
            <div class="kpi-box">
              <span class="kpi-label">本月累計金額</span>
              <strong class="kpi-val">{{ fmtNum(deptSummary.monthAmt) }}</strong>
            </div>
            <div class="kpi-box">
              <span class="kpi-label">去年本月累計金額</span>
              <strong class="kpi-val">{{ fmtNum(deptSummary.lyMonthAmt) }}</strong>
            </div>
            <div class="kpi-box">
              <span class="kpi-label">今年累計金額</span>
              <strong class="kpi-val">{{ fmtNum(deptSummary.yearAmt) }}</strong>
            </div>
            <div class="kpi-box">
              <span class="kpi-label">去年累計金額</span>
              <strong class="kpi-val">{{ fmtNum(deptSummary.lyYearAmt) }}</strong>
            </div>
          </div>

          <div class="table-wrap mt-16">
            <table class="data-table">
              <thead>
                <tr>
                  <th>樓層</th>
                  <th>部類代號</th>
                  <th>部類名稱</th>
                  <th>本月累計業績</th>
                  <th>去年本月業績</th>
                  <th>本月 YoY</th>
                  <template v-if="deptQuery.mode === 'record'">
                    <th>本月累計筆數</th>
                    <th>去年本月筆數</th>
                  </template>
                  <template v-else>
                    <th>本月累計毛利</th>
                    <th>去年本月毛利</th>
                  </template>
                  <th>今年累計業績</th>
                  <th>去年累計業績</th>
                  <th>今年 YoY</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="deptRows.length === 0">
                  <td colspan="11" class="empty-td">尚無部類分析資料</td>
                </tr>
                <tr v-for="(r, i) in deptRows" :key="i">
                  <td>{{ r.floor }}</td>
                  <td class="mono">{{ r.lnt33 }}</td>
                  <td>{{ r.oba02 }}</td>
                  <td class="num">{{ fmtNum(r.tcPsa09aMonthAccu) }}</td>
                  <td class="num">{{ fmtNum(r.tcPsa09aLastYearMonthAccu ?? r.monthAccuLyTcPsa09a) }}</td>
                  <td :class="['num', yoyClass(r.tcPsa09aMonthAccu, r.tcPsa09aLastYearMonthAccu ?? r.monthAccuLyTcPsa09a)]">
                    {{ calcYoy(r.tcPsa09aMonthAccu, r.tcPsa09aLastYearMonthAccu ?? r.monthAccuLyTcPsa09a) }}
                  </td>
                  <template v-if="deptQuery.mode === 'record'">
                    <td class="num">{{ fmtNum(r.tcPsa07MonthAccu) }}</td>
                    <td class="num">{{ fmtNum(r.tcPsa07LastYearMonthAccu) }}</td>
                  </template>
                  <template v-else>
                    <td class="num">{{ fmtNum(r.monthAccuGrossProfit) }}</td>
                    <td class="num">{{ fmtNum(r.monthAccuLyGrossProfit) }}</td>
                  </template>
                  <td class="num">{{ fmtNum(r.tcPsa09aYearAccu) }}</td>
                  <td class="num">{{ fmtNum(r.tcPsa09aLastYearYearAccu ?? r.yearAccuLyTcPsa09a) }}</td>
                  <td :class="['num', yoyClass(r.tcPsa09aYearAccu, r.tcPsa09aLastYearYearAccu ?? r.yearAccuLyTcPsa09a)]">
                    {{ calcYoy(r.tcPsa09aYearAccu, r.tcPsa09aLastYearYearAccu ?? r.yearAccuLyTcPsa09a) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 2: 專櫃區間同期對比分析 -->
        <template v-else-if="activeTab === 'counter'">
          <div class="toolbar">
            <div class="field">
              <label>本期起日 (sale_s_date)</label>
              <input v-model="counterQuery.sale_s_date" type="date" />
            </div>
            <div class="field">
              <label>本期迄日 (sale_e_date)</label>
              <input v-model="counterQuery.sale_e_date" type="date" />
            </div>
            <div class="field">
              <label>樓層 (search_floor)</label>
              <select v-model="counterQuery.search_floor">
                <option v-for="fl in floorOptions" :key="fl" :value="fl">
                  {{ fl === 'ALL' ? '全部樓層 (ALL)' : fl }}
                </option>
              </select>
            </div>
            <div class="field">
              <label>專櫃關鍵字篩選</label>
              <input v-model.trim="counterKeyword" type="text" placeholder="專櫃代號或名稱" />
            </div>
            <div class="actions">
              <button type="button" class="btn btn-primary" :disabled="loading" @click="fetchCounterAnalysis">
                {{ loading ? '查詢中...' : '查詢專櫃對比' }}
              </button>
            </div>
          </div>

          <div class="table-wrap mt-16">
            <table class="data-table">
              <thead>
                <tr>
                  <th>樓層</th>
                  <th>部類</th>
                  <th>專櫃代號</th>
                  <th>專櫃名稱</th>
                  <th>本期業績</th>
                  <th>同期業績</th>
                  <th>業績成長率</th>
                  <th>本期毛利</th>
                  <th>同期毛利</th>
                  <th>本期筆數</th>
                  <th>同期筆數</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="filteredCounterRows.length === 0">
                  <td colspan="11" class="empty-td">尚無專櫃對比資料</td>
                </tr>
                <tr v-for="(r, i) in filteredCounterRows" :key="i">
                  <td>{{ r.floor }}</td>
                  <td>{{ r.lnt33 }} {{ r.oba02 }}</td>
                  <td class="mono">{{ r.lnt06 }}</td>
                  <td>{{ r.tqa02 }}</td>
                  <td class="num">{{ fmtNum(r.period_tc_psa09a) }}</td>
                  <td class="num">{{ fmtNum(r.cont_tc_psa09a) }}</td>
                  <td :class="['num', yoyClass(r.period_tc_psa09a, r.cont_tc_psa09a)]">
                    {{ calcYoy(r.period_tc_psa09a, r.cont_tc_psa09a) }}
                  </td>
                  <td class="num">{{ fmtNum(r.period_gross_profit) }}</td>
                  <td class="num">{{ fmtNum(r.cont_gross_profit) }}</td>
                  <td class="num">{{ fmtNum(r.period_tc_psa07) }}</td>
                  <td class="num">{{ fmtNum(r.cont_tc_psa07) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 3: 年度/月度趨勢與去年同期 -->
        <template v-else-if="activeTab === 'annual'">
          <div class="toolbar">
            <div class="field">
              <label>基準日期 (sale_s_date)</label>
              <input v-model="annualQuery.sale_s_date" type="date" />
            </div>
            <div class="field">
              <label>彙總維度 (YearMonth)</label>
              <select v-model="annualQuery.YearMonth">
                <option value="0">年度彙總 (0)</option>
                <option value="1">月／日明細對照 (1)</option>
              </select>
            </div>
            <div class="actions">
              <button type="button" class="btn btn-primary" :disabled="loading" @click="fetchAnnualAnalysis">
                {{ loading ? '查詢中...' : '查詢趨勢與同期' }}
              </button>
            </div>
          </div>

          <div class="table-wrap mt-16">
            <table class="data-table">
              <thead>
                <tr>
                  <th>期間 (report_date)</th>
                  <th>本期業績</th>
                  <th>去年同期業績</th>
                  <th>同期成長率</th>
                  <th>本期毛利</th>
                  <th>去年同期毛利</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="annualRows.length === 0">
                  <td colspan="6" class="empty-td">尚無年度/同期趨勢資料</td>
                </tr>
                <tr v-for="(r, i) in annualRows" :key="i">
                  <td class="mono">{{ r.report_date }}</td>
                  <td class="num">{{ fmtNum(r.day_tc_psa09a) }}</td>
                  <td class="num">{{ fmtNum(r.ly_tc_psa09a) }}</td>
                  <td :class="['num', yoyClass(r.day_tc_psa09a, r.ly_tc_psa09a)]">
                    {{ calcYoy(r.day_tc_psa09a, r.ly_tc_psa09a) }}
                  </td>
                  <td class="num">{{ fmtNum(r.day_gross_profit) }}</td>
                  <td class="num">{{ fmtNum(r.ly_gross_profit) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab 4: 特約專櫃 SUSHI / UNIQLO -->
        <template v-else-if="activeTab === 'special'">
          <div class="toolbar">
            <div class="field">
              <label>查詢日期 (sFromDate)</label>
              <input v-model="specialQuery.sFromDate" type="date" />
            </div>
            <div class="field">
              <label>同期基準日 (sContDate)</label>
              <input v-model="specialQuery.sContDate" type="date" />
            </div>
            <div class="actions">
              <button type="button" class="btn btn-primary" :disabled="loading" @click="fetchSpecialCounters">
                {{ loading ? '查詢中...' : '查詢 SUSHI / UNIQLO' }}
              </button>
            </div>
          </div>

          <div class="two-col mt-16">
            <div class="sub-card">
              <h3>SUSHI 特約專櫃</h3>
              <table class="data-table">
                <thead>
                  <tr>
                    <th>指標區間</th>
                    <th>本期客數 (Cust)</th>
                    <th>本期餐飲/業績 (Food)</th>
                    <th>去年同期客數</th>
                    <th>去年同期餐飲/業績</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>當日</td>
                    <td class="num">{{ fmtNum(sushiCur.dayCust) }}</td>
                    <td class="num">{{ fmtNum(sushiCur.dayFood) }}</td>
                    <td class="num">{{ fmtNum(sushiLy.dayCust) }}</td>
                    <td class="num">{{ fmtNum(sushiLy.dayFood) }}</td>
                  </tr>
                  <tr>
                    <td>本月累計</td>
                    <td class="num">{{ fmtNum(sushiCur.monthAccuCust) }}</td>
                    <td class="num">{{ fmtNum(sushiCur.monthAccuFood) }}</td>
                    <td class="num">{{ fmtNum(sushiLy.monthAccuCust) }}</td>
                    <td class="num">{{ fmtNum(sushiLy.monthAccuFood) }}</td>
                  </tr>
                  <tr>
                    <td>今年累計</td>
                    <td class="num">{{ fmtNum(sushiCur.yearAccuCust) }}</td>
                    <td class="num">{{ fmtNum(sushiCur.yearAccuFood) }}</td>
                    <td class="num">{{ fmtNum(sushiLy.yearAccuCust) }}</td>
                    <td class="num">{{ fmtNum(sushiLy.yearAccuFood) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="sub-card">
              <h3>UNIQLO 特約專櫃</h3>
              <table class="data-table">
                <thead>
                  <tr>
                    <th>指標區間</th>
                    <th>本期客數 (Cust)</th>
                    <th>本期業績 (Food)</th>
                    <th>去年同期客數</th>
                    <th>去年同期業績</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>當日</td>
                    <td class="num">{{ fmtNum(uniqloCur.dayCust) }}</td>
                    <td class="num">{{ fmtNum(uniqloCur.dayFood) }}</td>
                    <td class="num">{{ fmtNum(uniqloLy.dayCust) }}</td>
                    <td class="num">{{ fmtNum(uniqloLy.dayFood) }}</td>
                  </tr>
                  <tr>
                    <td>本月累計</td>
                    <td class="num">{{ fmtNum(uniqloCur.monthAccuCust) }}</td>
                    <td class="num">{{ fmtNum(uniqloCur.monthAccuFood) }}</td>
                    <td class="num">{{ fmtNum(uniqloLy.monthAccuCust) }}</td>
                    <td class="num">{{ fmtNum(uniqloLy.monthAccuFood) }}</td>
                  </tr>
                  <tr>
                    <td>今年累計</td>
                    <td class="num">{{ fmtNum(uniqloCur.yearAccuCust) }}</td>
                    <td class="num">{{ fmtNum(uniqloCur.yearAccuFood) }}</td>
                    <td class="num">{{ fmtNum(uniqloLy.yearAccuCust) }}</td>
                    <td class="num">{{ fmtNum(uniqloLy.yearAccuFood) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>

        <!-- Tab 5: 對比日設定 (BI_CONTRAST_DAY) -->
        <template v-else>
          <div class="toolbar">
            <div class="field">
              <label>報表年月 (report_ym)</label>
              <select v-model="contrastYM" @change="fetchContrastByYM">
                <option v-for="ym in contrastYMList" :key="ym" :value="ym">{{ ym }}</option>
                <option v-if="!contrastYMList.includes(contrastYM)" :value="contrastYM">
                  {{ contrastYM }}
                </option>
              </select>
            </div>
            <div class="field">
              <label>或手動輸入年月 (YYYY-MM)</label>
              <input v-model.trim="contrastYM" type="month" @change="fetchContrastByYM" />
            </div>
            <div class="actions">
              <button type="button" class="btn btn-outline" :disabled="loading" @click="fetchAllContrastYM">
                重新載入年月清單
              </button>
              <button type="button" class="btn btn-success" :disabled="saving" @click="saveContrastRows">
                {{ saving ? '儲存中...' : '批次儲存對比日' }}
              </button>
            </div>
          </div>

          <div class="table-wrap mt-16">
            <table class="data-table">
              <thead>
                <tr>
                  <th>報表日期 (report_date)</th>
                  <th>報表星期</th>
                  <th>對比日期 (contrast_date)</th>
                  <th>對比星期</th>
                  <th>異動人員</th>
                  <th>異動時間</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="contrastRows.length === 0">
                  <td colspan="6" class="empty-td">該年月尚無對比日資料</td>
                </tr>
                <tr v-for="(row, i) in contrastRows" :key="row.report_date ?? i">
                  <td class="mono">{{ row.report_date }}</td>
                  <td>{{ row.report_week || '-' }}</td>
                  <td>
                    <input v-model="row.contrast_date" type="date" class="inline-date" />
                  </td>
                  <td>{{ row.contrast_week || '-' }}</td>
                  <td>{{ row.access_id || '-' }}</td>
                  <td class="mono">{{ row.access_date || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { biRevenueAnalysisApi } from '@/api/biRevenueAnalysisApi';

const todayStr = new Date().toISOString().slice(0, 10);
const currentYM = todayStr.slice(0, 7);

const floorOptions = ['ALL', '1F', '2F', '3F', '4F', '5F', 'B1', 'B2'];

const tabs = [
  { key: 'dept', label: '部類業績與毛利' },
  { key: 'counter', label: '專櫃區間同期對比' },
  { key: 'annual', label: '年度/同期趨勢' },
  { key: 'special', label: 'SUSHI / UNIQLO' },
  { key: 'contrast', label: '對比日設定' },
];

const activeTab = ref('dept');
const loading = ref(false);
const saving = ref(false);
const feedback = reactive({ ok: true, msg: '' });

function notify(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function fmtNum(v) {
  if (v === null || v === undefined || v === '') return '-';
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  return n.toLocaleString('zh-TW', { maximumFractionDigits: 2 });
}

function calcYoy(cur, prev) {
  const c = Number(cur);
  const p = Number(prev);
  if (!Number.isFinite(c) || !Number.isFinite(p) || p === 0) return '-';
  const pct = ((c - p) / Math.abs(p)) * 100;
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

function yoyClass(cur, prev) {
  const c = Number(cur);
  const p = Number(prev);
  if (!Number.isFinite(c) || !Number.isFinite(p) || p === 0) return '';
  return c >= p ? 'pos' : 'neg';
}

// --- Tab 1: Dept ---
const deptQuery = reactive({
  sale_s_date: todayStr,
  search_floor: 'ALL',
  mode: 'record',
});
const deptRows = ref([]);

const deptSummary = computed(() => {
  return deptRows.value.reduce(
    (acc, r) => {
      acc.monthAmt += Number(r.tcPsa09aMonthAccu || 0);
      acc.lyMonthAmt += Number(r.tcPsa09aLastYearMonthAccu ?? r.monthAccuLyTcPsa09a ?? 0);
      acc.yearAmt += Number(r.tcPsa09aYearAccu || 0);
      acc.lyYearAmt += Number(r.tcPsa09aLastYearYearAccu ?? r.yearAccuLyTcPsa09a ?? 0);
      return acc;
    },
    { monthAmt: 0, lyMonthAmt: 0, yearAmt: 0, lyYearAmt: 0 }
  );
});

async function fetchDeptAnalysis() {
  loading.value = true;
  notify(true, '');
  try {
    const payload = {
      sale_s_date: deptQuery.sale_s_date,
      search_floor: deptQuery.search_floor,
    };
    deptRows.value =
      deptQuery.mode === 'profit'
        ? await biRevenueAnalysisApi.getGrossProfit(payload)
        : await biRevenueAnalysisApi.getSaleRecordAnalysis(payload);
  } catch (e) {
    notify(false, `查詢部類分析失敗：${e.message}`);
  } finally {
    loading.value = false;
  }
}

// --- Tab 2: Counter ---
const counterQuery = reactive({
  sale_s_date: `${currentYM}-01`,
  sale_e_date: todayStr,
  search_floor: 'ALL',
});
const counterKeyword = ref('');
const counterRows = ref([]);

const filteredCounterRows = computed(() => {
  const kw = counterKeyword.value.toLowerCase();
  if (!kw) return counterRows.value;
  return counterRows.value.filter(
    (r) =>
      String(r.lnt06 || '').toLowerCase().includes(kw) ||
      String(r.tqa02 || '').toLowerCase().includes(kw) ||
      String(r.oba02 || '').toLowerCase().includes(kw)
  );
});

async function fetchCounterAnalysis() {
  loading.value = true;
  notify(true, '');
  try {
    counterRows.value = await biRevenueAnalysisApi.getSaleCounterAnalysis({
      sale_s_date: counterQuery.sale_s_date,
      sale_e_date: counterQuery.sale_e_date,
      search_floor: counterQuery.search_floor,
    });
  } catch (e) {
    notify(false, `查詢專櫃同期對比失敗：${e.message}`);
  } finally {
    loading.value = false;
  }
}

// --- Tab 3: Annual ---
const annualQuery = reactive({
  sale_s_date: todayStr,
  YearMonth: '1',
});
const annualRows = ref([]);

async function fetchAnnualAnalysis() {
  loading.value = true;
  notify(true, '');
  try {
    const [curList, lyMap] = await Promise.all([
      biRevenueAnalysisApi.getAnnual({
        sale_s_date: annualQuery.sale_s_date,
        YearMonth: annualQuery.YearMonth,
      }),
      biRevenueAnalysisApi.getLYAnnual({
        sale_s_date: annualQuery.sale_s_date,
        YearMonth: annualQuery.YearMonth,
      }),
    ]);

    annualRows.value = curList.map((item) => {
      const lyItem = lyMap?.[item.report_date] || {};
      return {
        ...item,
        ly_tc_psa09a: lyItem.day_tc_psa09a ?? null,
        ly_gross_profit: lyItem.day_gross_profit ?? null,
      };
    });
  } catch (e) {
    notify(false, `查詢年度/同期趨勢失敗：${e.message}`);
  } finally {
    loading.value = false;
  }
}

// --- Tab 4: Special Counters (SUSHI / UNIQLO) ---
const specialQuery = reactive({
  sFromDate: todayStr,
  sContDate: todayStr,
});
const sushiCur = ref({});
const sushiLy = ref({});
const uniqloCur = ref({});
const uniqloLy = ref({});

async function fetchSpecialCounters() {
  loading.value = true;
  notify(true, '');
  try {
    const [sCur, sLy, uCur, uLy] = await Promise.all([
      biRevenueAnalysisApi.getSushiSaleData({ sFromDate: specialQuery.sFromDate }),
      biRevenueAnalysisApi.getSushiContSaleData({
        sFromDate: specialQuery.sFromDate,
        sContDate: specialQuery.sContDate,
      }),
      biRevenueAnalysisApi.getUniqloSaleData({ sFromDate: specialQuery.sFromDate }),
      biRevenueAnalysisApi.getUniqloContSaleData({
        sFromDate: specialQuery.sFromDate,
        sContDate: specialQuery.sContDate,
      }),
    ]);
    sushiCur.value = sCur || {};
    sushiLy.value = sLy || {};
    uniqloCur.value = uCur || {};
    uniqloLy.value = uLy || {};
  } catch (e) {
    notify(false, `查詢特約專櫃資料失敗：${e.message}`);
  } finally {
    loading.value = false;
  }
}

// --- Tab 5: Contrast Day ---
const contrastYMList = ref([]);
const contrastYM = ref(currentYM);
const contrastRows = ref([]);

async function fetchAllContrastYM() {
  try {
    const list = await biRevenueAnalysisApi.getAllContrast();
    const yms = list
      .map((x) => x.report_ym || x.report_date)
      .filter(Boolean);
    contrastYMList.value = yms;
    if (yms.length > 0 && !yms.includes(contrastYM.value)) {
      contrastYM.value = yms[0];
    }
  } catch (e) {
    notify(false, `載入報表年月清單失敗：${e.message}`);
  }
}

async function fetchContrastByYM() {
  if (!contrastYM.value) return;
  loading.value = true;
  notify(true, '');
  try {
    contrastRows.value = await biRevenueAnalysisApi.getContrastByYM(contrastYM.value);
  } catch (e) {
    notify(false, `查詢對比日失敗：${e.message}`);
  } finally {
    loading.value = false;
  }
}

async function saveContrastRows() {
  saving.value = true;
  notify(true, '');
  try {
    const payload = contrastRows.value.map((r) => ({
      report_date: r.report_date,
      contrast_date: r.contrast_date,
    }));
    await biRevenueAnalysisApi.saveContrast(payload, {
      sale_s_date: `${contrastYM.value}-01`,
    });
    notify(true, '已批次儲存對比日設定');
    await fetchContrastByYM();
  } catch (e) {
    notify(false, `儲存對比日失敗：${e.message}`);
  } finally {
    saving.value = false;
  }
}

function switchTab(key) {
  activeTab.value = key;
  notify(true, '');
  if (key === 'dept') fetchDeptAnalysis();
  if (key === 'counter') fetchCounterAnalysis();
  if (key === 'annual') fetchAnnualAnalysis();
  if (key === 'special') fetchSpecialCounters();
  if (key === 'contrast') {
    fetchAllContrastYM();
    fetchContrastByYM();
  }
}

onMounted(() => {
  fetchDeptAnalysis();
});
</script>

<style scoped>
.bi-analysis-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1320px;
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
.pill {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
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
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 170px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input,
.field select,
.inline-date {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.mt-16 {
  margin-top: 16px;
}
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
}
.kpi-box {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.kpi-label {
  font-size: 12px;
  color: #6b7280;
}
.kpi-val {
  font-size: 18px;
  font-variant-numeric: tabular-nums;
}
.two-col {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(460px, 1fr));
  gap: 16px;
}
.sub-card {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 14px;
  background: #fcfcfd;
}
.sub-card h3 {
  margin: 0 0 10px;
  font-size: 15px;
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
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
  white-space: nowrap;
}
.num {
  text-align: right !important;
  font-variant-numeric: tabular-nums;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.pos {
  color: #059669;
  font-weight: 600;
}
.neg {
  color: #dc2626;
  font-weight: 600;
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
.btn-success {
  background: #059669;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>