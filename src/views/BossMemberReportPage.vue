<template>
  <div class="report-page">
    <div class="report-container">
      <!-- 頁首 -->
      <header class="report-header">
        <div>
          <h2>高階會員紀錄儀表板 (BOSS_MEMBER_LOG Dashboard)</h2>
          <p class="report-sub">
            端點：/Yahoo/rest/BossReport/getBossMember — 整合 KPI 摘要、性別比例、年齡分布、掃描趨勢與明細查詢
          </p>
        </div>
        <div class="header-actions">
          <span class="badge">目前篩選：<strong>{{ filteredRows.length }}</strong> / {{ allRows.length }} 筆</span>
          <button
            type="button"
            :class="['btn', useMock ? 'btn-mock-on' : 'btn-outline']"
            @click="useMock = !useMock; handleSearch(1)"
          >
            Mock 假資料：{{ useMock ? '開啟中' : '已關閉' }}
          </button>
          <button
            v-if="chartFilter.sex || chartFilter.ageGroup"
            type="button"
            class="btn btn-warn"
            @click="clearChartFilter"
          >
            清除圖表篩選
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="loading || sortedRows.length === 0"
            @click="exportCsv"
          >
            匯出 CSV
          </button>
          <button type="button" class="btn btn-outline" @click="resetQuery">重設查詢</button>
        </div>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <!-- 查詢條件表單 -->
      <section class="card">
        <form class="form-grid" @submit.prevent="handleSearch(1)">
          <div class="field">
            <label>起始日期 (from_date)</label>
            <input v-model.trim="query.from_date" type="date" />
          </div>
          <div class="field">
            <label>結束日期 (end_date)</label>
            <input v-model.trim="query.end_date" type="date" />
          </div>
          <div class="field">
            <label>會員編號 (search_user_id)</label>
            <input
              v-model.trim="query.search_user_id"
              type="text"
              placeholder="輸入 user_id / lpk01"
            />
          </div>
          <div class="field">
            <label>地址關鍵字 (search_address)</label>
            <input
              v-model.trim="query.search_address"
              type="text"
              placeholder="輸入 lpk15 關鍵字"
            />
          </div>
          <div class="field">
            <label>每頁筆數 (rows)</label>
            <select v-model.number="pager.rows" @change="handleSearch(1)">
              <option :value="10">10 筆</option>
              <option :value="20">20 筆</option>
              <option :value="50">50 筆</option>
              <option :value="100">100 筆</option>
            </select>
          </div>
          <div class="field">
            <label>排序欄位 (sidx)</label>
            <select v-model="pager.sidx" @change="handleSearch(1)">
              <option value="scan_date">掃描日期 (scan_date)</option>
              <option value="lpk01">會員編號 (lpk01)</option>
              <option value="lpk04">姓名 (lpk04)</option>
              <option value="lpk15">地址 (lpk15)</option>
              <option value="lpk18">lpk18</option>
              <option value="sex">性別 (sex)</option>
              <option value="age">年齡 (age)</option>
            </select>
          </div>
          <div class="field">
            <label>排序方向 (sord)</label>
            <select v-model="pager.sord" @change="handleSearch(1)">
              <option value="desc">降冪 (desc)</option>
              <option value="asc">升冪 (asc)</option>
            </select>
          </div>
          <div class="field">
            <label>HTTP 請求方式</label>
            <select v-model="httpMethod">
              <option value="POST">POST（建議，Body JSON 穩定）</option>
              <option value="GET">GET（依規格傳送 Body JSON）</option>
            </select>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '查詢中...' : '查詢紀錄' }}
            </button>
          </div>
        </form>
      </section>

      <!-- KPI 摘要卡片列 -->
      <section class="kpi-grid" aria-label="關鍵指標摘要">
        <div class="kpi-card">
          <span class="kpi-label">總紀錄筆數</span>
          <strong class="kpi-value">{{ effectiveTotal.toLocaleString('zh-TW') }}</strong>
          <span class="kpi-sub">本批次載入 {{ allRows.length }} 筆</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">不重複高階會員數 (lpk01)</span>
          <strong class="kpi-value">{{ uniqueMemberCount.toLocaleString('zh-TW') }}</strong>
          <span class="kpi-sub">人均掃描 {{ avgScanPerMember }} 次</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">會員平均年齡</span>
          <strong class="kpi-value">{{ averageAgeDisplay }}</strong>
          <span class="kpi-sub">有效年齡樣本 {{ validAgeCount }} 筆</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">掃描活躍天數</span>
          <strong class="kpi-value">{{ scanTrendList.length }} 天</strong>
          <span class="kpi-sub">單日最高 {{ maxDailyScan }} 筆</span>
        </div>
      </section>

      <!-- 視覺化圖表列 -->
      <section class="charts-grid" aria-label="會員分析圖表">
        <!-- 圖表 1：性別比例分布 -->
        <div class="card chart-card">
          <div class="chart-head">
            <div>
              <h3 class="section-title">性別比例分布 (sex)</h3>
              <p class="chart-hint">點擊列可篩選對應性別紀錄</p>
            </div>
            <span v-if="chartFilter.sex" class="filter-chip" @click="chartFilter.sex = ''">
              篩選：{{ chartFilter.sex }} ✕
            </span>
          </div>

          <div v-if="allRows.length === 0" class="chart-empty">尚無統計資料</div>
          <div v-else class="donut-layout">
            <div class="donut-wrap">
              <div class="donut-ring" :style="{ background: sexConicGradient }">
                <div class="donut-hole">
                  <span class="donut-num">{{ allRows.length }}</span>
                  <span class="donut-txt">總筆數</span>
                </div>
              </div>
            </div>

            <div class="legend-list">
              <button
                v-for="item in sexStats"
                :key="item.key"
                type="button"
                :class="['legend-row', { active: chartFilter.sex === item.key }]"
                @click="toggleSexFilter(item.key)"
              >
                <span class="legend-left">
                  <span class="dot" :style="{ backgroundColor: item.color }"></span>
                  <span class="legend-name">{{ item.label }}</span>
                </span>
                <span class="legend-right mono">
                  {{ item.count }} 筆 ({{ item.percent }}%)
                </span>
              </button>
            </div>
          </div>
        </div>

        <!-- 圖表 2：年齡層級距分布 -->
        <div class="card chart-card">
          <div class="chart-head">
            <div>
              <h3 class="section-title">年齡層級距分布 (age)</h3>
              <p class="chart-hint">點擊長條可篩選該年齡區間</p>
            </div>
            <span v-if="chartFilter.ageGroup" class="filter-chip" @click="chartFilter.ageGroup = ''">
              篩選：{{ chartFilter.ageGroup }} ✕
            </span>
          </div>

          <div v-if="allRows.length === 0" class="chart-empty">尚無統計資料</div>
          <div v-else class="bar-list">
            <button
              v-for="bucket in ageStats"
              :key="bucket.key"
              type="button"
              :class="['bar-row', { active: chartFilter.ageGroup === bucket.key }]"
              @click="toggleAgeFilter(bucket.key)"
            >
              <span class="bar-label">{{ bucket.label }}</span>
              <span class="bar-track">
                <span
                  class="bar-fill"
                  :style="{ width: `${bucket.barWidth}%`, backgroundColor: bucket.color }"
                ></span>
              </span>
              <span class="bar-val mono">{{ bucket.count }} ({{ bucket.percent }}%)</span>
            </button>
          </div>
        </div>

        <!-- 圖表 3：近期每日掃描趨勢 -->
        <div class="card chart-card chart-wide">
          <div class="chart-head">
            <div>
              <h3 class="section-title">每日掃描人次趨勢 (scan_date)</h3>
              <p class="chart-hint">依掃描日期彙整每日高階會員到訪／掃描筆數（最多顯示最近 14 個有紀錄日期）</p>
            </div>
          </div>

          <div v-if="recentScanTrend.length === 0" class="chart-empty">尚無日期趨勢資料</div>
          <div v-else class="trend-bars">
            <div
              v-for="day in recentScanTrend"
              :key="day.date"
              class="trend-col"
              :title="`${day.date}：${day.count} 筆`"
            >
              <span class="trend-count mono">{{ day.count }}</span>
              <div class="trend-bar-bg">
                <div
                  class="trend-bar-fill"
                  :style="{ height: `${day.heightPercent}%` }"
                ></div>
              </div>
              <span class="trend-date mono">{{ day.shortDate }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 查詢結果表格 -->
      <section class="card">
        <div class="section-top mb-12">
          <div class="title-row">
            <h3 class="section-title">查詢結果清單 (rows)</h3>
            <span v-if="chartFilter.sex || chartFilter.ageGroup" class="active-filter-note">
              （已套用圖表篩選：
              {{ [chartFilter.sex, chartFilter.ageGroup].filter(Boolean).join(' / ') }}）
            </span>
          </div>
          <span class="mono page-meta">
            第 <strong>{{ pager.page }}</strong> / <strong>{{ totalPages }}</strong> 頁
          </span>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th class="sortable" @click="sortBy('scan_date')">
                  掃描日期 (scan_date) {{ arrow('scan_date') }}
                </th>
                <th class="sortable" @click="sortBy('lpk01')">
                  會員編號 (lpk01) {{ arrow('lpk01') }}
                </th>
                <th class="sortable" @click="sortBy('lpk04')">
                  姓名 (lpk04) {{ arrow('lpk04') }}
                </th>
                <th class="sortable" @click="sortBy('lpk15')">
                  地址 (lpk15) {{ arrow('lpk15') }}
                </th>
                <th class="sortable" @click="sortBy('lpk18')">
                  lpk18 {{ arrow('lpk18') }}
                </th>
                <th class="sortable" @click="sortBy('sex')">
                  性別 (sex) {{ arrow('sex') }}
                </th>
                <th class="sortable" @click="sortBy('age')">
                  年齡 (age) {{ arrow('age') }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="8" class="empty-cell">資料查詢中，請稍候...</td>
              </tr>
              <tr v-else-if="pagedRows.length === 0">
                <td colspan="8" class="empty-cell">查無符合條件的高階會員紀錄</td>
              </tr>
              <tr
                v-for="(row, idx) in pagedRows"
                :key="`${row.lpk01 || 'item'}-${row.scan_date || idx}-${idx}`"
              >
                <td class="mono">{{ (pager.page - 1) * pager.rows + idx + 1 }}</td>
                <td class="mono">{{ display(row.scan_date) }}</td>
                <td class="mono">{{ display(row.lpk01) }}</td>
                <td>{{ display(row.lpk04) }}</td>
                <td>{{ display(row.lpk15) }}</td>
                <td>{{ display(row.lpk18) }}</td>
                <td>{{ display(row.sex) }}</td>
                <td class="mono">{{ display(row.age) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 分頁列 -->
        <div class="pager-footer mt-16">
          <div class="mono pager-range">
            顯示 {{ rangeStart }} - {{ rangeEnd }} 筆（共 {{ effectiveTotal }} 筆）
          </div>
          <div class="pager-buttons">
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page <= 1"
              @click="goPage(1)"
            >
              首頁
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page <= 1"
              @click="goPage(pager.page - 1)"
            >
              上一頁
            </button>
            <span class="mono pager-now">第 {{ pager.page }} 頁</span>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page >= totalPages"
              @click="goPage(pager.page + 1)"
            >
              下一頁
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="loading || pager.page >= totalPages"
              @click="goPage(totalPages)"
            >
              末頁
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { bossReportApi } from '@/api/bossReportApi';

const loading = ref(false);
const httpMethod = ref('POST');
const useMock = ref(true); // 預設開啟 Mock 假資料方便測試，接通後端可改為 false 或點頁首按鈕切換
const allRows = ref([]);
const serverTotal = ref(null);

const alert = reactive({
  isError: false,
  message: '',
});

const query = reactive({
  from_date: '2026-01-01',
  end_date: '2026-12-31',
  search_user_id: '',
  search_address: '',
});

const pager = reactive({
  page: 1,
  rows: 10,
  sidx: 'scan_date',
  sord: 'desc',
});

const chartFilter = reactive({
  sex: '',
  ageGroup: '',
});

function setAlert(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function display(val) {
  if (val === null || val === undefined || val === '') return '-';
  return String(val);
}

function normalizeSexCategory(rawSex) {
  const s = String(rawSex ?? '').trim().toUpperCase();
  if (s === 'M' || s === '男' || s === 'MALE' || s === '1') return '男性';
  if (s === 'F' || s === '女' || s === 'FEMALE' || s === '2') return '女性';
  return '未標示';
}

function normalizeAgeBucket(rawAge) {
  if (rawAge === null || rawAge === undefined || rawAge === '') return '未填寫';
  const n = Number(rawAge);
  if (Number.isNaN(n) || n <= 0) return '未填寫';
  if (n <= 25) return '25歲以下';
  if (n <= 35) return '26–35歲';
  if (n <= 45) return '36–45歲';
  if (n <= 55) return '46–55歲';
  return '56歲以上';
}

/* ================= Dashboard KPI 與圖表統計 ================= */
const uniqueMemberCount = computed(() => {
  const set = new Set();
  for (const r of allRows.value) {
    if (r?.lpk01) set.add(String(r.lpk01).trim());
  }
  return set.size;
});

const avgScanPerMember = computed(() => {
  if (uniqueMemberCount.value === 0) return '0.0';
  return (allRows.value.length / uniqueMemberCount.value).toFixed(1);
});

const validAges = computed(() => {
  return allRows.value
    .map((r) => Number(r?.age))
    .filter((n) => !Number.isNaN(n) && n > 0 && n < 130);
});

const validAgeCount = computed(() => validAges.value.length);

const averageAgeDisplay = computed(() => {
  if (validAges.value.length === 0) return '-';
  const sum = validAges.value.reduce((acc, v) => acc + v, 0);
  return `${(sum / validAges.value.length).toFixed(1)} 歲`;
});

const sexStats = computed(() => {
  const total = allRows.value.length;
  const counts = { 男性: 0, 女性: 0, 未標示: 0 };
  for (const r of allRows.value) {
    counts[normalizeSexCategory(r?.sex)] += 1;
  }

  const meta = [
    { key: '男性', label: '男性 (M)', color: '#2563eb' },
    { key: '女性', label: '女性 (F)', color: '#ec4899' },
    { key: '未標示', label: '未標示', color: '#94a3b8' },
  ];

  return meta.map((m) => {
    const count = counts[m.key];
    const percent = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;
    return { ...m, count, percent };
  });
});

const sexConicGradient = computed(() => {
  const total = allRows.value.length;
  if (total === 0) return 'conic-gradient(#e2e8f0 0% 100%)';

  let acc = 0;
  const stops = sexStats.value.map((item) => {
    const start = acc;
    const pct = (item.count / total) * 100;
    acc += pct;
    return `${item.color} ${start.toFixed(2)}% ${acc.toFixed(2)}%`;
  });
  return `conic-gradient(${stops.join(', ')})`;
});

const ageStats = computed(() => {
  const total = allRows.value.length;
  const buckets = [
    { key: '25歲以下', label: '25 歲以下', color: '#38bdf8', count: 0 },
    { key: '26–35歲', label: '26–35 歲', color: '#2563eb', count: 0 },
    { key: '36–45歲', label: '36–45 歲', color: '#4f46e5', count: 0 },
    { key: '46–55歲', label: '46–55 歲', color: '#7c3aed', count: 0 },
    { key: '56歲以上', label: '56 歲以上', color: '#0d9488', count: 0 },
    { key: '未填寫', label: '未填寫', color: '#94a3b8', count: 0 },
  ];

  const map = Object.fromEntries(buckets.map((b) => [b.key, b]));
  for (const r of allRows.value) {
    const key = normalizeAgeBucket(r?.age);
    if (map[key]) map[key].count += 1;
  }

  const maxCount = Math.max(...buckets.map((b) => b.count), 1);

  return buckets.map((b) => ({
    ...b,
    percent: total > 0 ? Math.round((b.count / total) * 1000) / 10 : 0,
    barWidth: b.count === 0 ? 0 : Math.max(Math.round((b.count / maxCount) * 100), 6),
  }));
});

const scanTrendList = computed(() => {
  const counter = new Map();
  for (const r of allRows.value) {
    const rawDate = String(r?.scan_date ?? '').trim();
    const dateOnly = rawDate.slice(0, 10);
    if (!dateOnly) continue;
    counter.set(dateOnly, (counter.get(dateOnly) || 0) + 1);
  }
  return Array.from(counter.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({
      date,
      shortDate: date.length >= 10 ? date.slice(5) : date,
      count,
    }));
});

const maxDailyScan = computed(() => {
  if (scanTrendList.value.length === 0) return 0;
  return Math.max(...scanTrendList.value.map((d) => d.count));
});

const recentScanTrend = computed(() => {
  const slice = scanTrendList.value.slice(-14);
  const maxVal = Math.max(...slice.map((d) => d.count), 1);
  return slice.map((d) => ({
    ...d,
    heightPercent: Math.max(Math.round((d.count / maxVal) * 100), 8),
  }));
});

function toggleSexFilter(sexKey) {
  chartFilter.sex = chartFilter.sex === sexKey ? '' : sexKey;
  pager.page = 1;
}

function toggleAgeFilter(ageKey) {
  chartFilter.ageGroup = chartFilter.ageGroup === ageKey ? '' : ageKey;
  pager.page = 1;
}

function clearChartFilter() {
  chartFilter.sex = '';
  chartFilter.ageGroup = '';
  pager.page = 1;
}

/* ================= 篩選、排序與匯出 ================= */
const filteredRows = computed(() => {
  return allRows.value.filter((row) => {
    if (chartFilter.sex && normalizeSexCategory(row?.sex) !== chartFilter.sex) {
      return false;
    }
    if (chartFilter.ageGroup && normalizeAgeBucket(row?.age) !== chartFilter.ageGroup) {
      return false;
    }
    return true;
  });
});

function escapeCsvCell(val) {
  const text = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportCsv() {
  if (sortedRows.value.length === 0) return;

  const headers = ['scan_date', 'lpk01', 'lpk04', 'lpk15', 'lpk18', 'sex', 'age'];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...sortedRows.value.map((row) => headers.map((col) => escapeCsvCell(row?.[col])).join(',')),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  link.href = url;
  link.download = `boss_member_dashboard_${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function compareValues(a, b, field, order) {
  const va = a?.[field] ?? '';
  const vb = b?.[field] ?? '';

  if (field === 'age') {
    const na = Number(va);
    const nb = Number(vb);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) {
      return order === 'asc' ? na - nb : nb - na;
    }
  }

  const cmp = String(va).localeCompare(String(vb), 'zh-Hant', { numeric: true });
  return order === 'asc' ? cmp : -cmp;
}

const sortedRows = computed(() => {
  const list = [...filteredRows.value];
  if (!pager.sidx) return list;
  return list.sort((a, b) => compareValues(a, b, pager.sidx, pager.sord));
});

const hasLocalChartFilter = computed(() => Boolean(chartFilter.sex || chartFilter.ageGroup));

const effectiveTotal = computed(() => {
  if (hasLocalChartFilter.value) {
    return sortedRows.value.length;
  }
  if (typeof serverTotal.value === 'number' && serverTotal.value >= 0) {
    return serverTotal.value;
  }
  return sortedRows.value.length;
});

const totalPages = computed(() => {
  return Math.max(1, Math.ceil(effectiveTotal.value / (pager.rows || 10)));
});

const pagedRows = computed(() => {
  if (
    !hasLocalChartFilter.value &&
    typeof serverTotal.value === 'number' &&
    sortedRows.value.length <= pager.rows
  ) {
    return sortedRows.value;
  }
  const start = (pager.page - 1) * pager.rows;
  return sortedRows.value.slice(start, start + pager.rows);
});

const rangeStart = computed(() => {
  if (effectiveTotal.value === 0 || pagedRows.value.length === 0) return 0;
  return (pager.page - 1) * pager.rows + 1;
});

const rangeEnd = computed(() => {
  if (effectiveTotal.value === 0 || pagedRows.value.length === 0) return 0;
  return Math.min(effectiveTotal.value, rangeStart.value + pagedRows.value.length - 1);
});

function arrow(col) {
  if (pager.sidx !== col) return '';
  return pager.sord === 'asc' ? '▲' : '▼';
}

function sortBy(col) {
  if (pager.sidx === col) {
    pager.sord = pager.sord === 'asc' ? 'desc' : 'asc';
  } else {
    pager.sidx = col;
    pager.sord = 'desc';
  }
  pager.page = 1;
}

function goPage(targetPage) {
  pager.page = Math.min(Math.max(1, targetPage), totalPages.value);
  if (!hasLocalChartFilter.value && typeof serverTotal.value === 'number') {
    handleSearch(pager.page);
  }
}

function resetQuery() {
  query.from_date = '2026-01-01';
  query.end_date = '2026-12-31';
  query.search_user_id = '';
  query.search_address = '';
  pager.page = 1;
  pager.rows = 10;
  pager.sidx = 'scan_date';
  pager.sord = 'desc';
  serverTotal.value = null;
  clearChartFilter();
  setAlert(false, '');
  handleSearch(1);
}

async function handleSearch(targetPage = 1) {
  pager.page = Math.max(1, Number(targetPage) || 1);
  loading.value = true;
  setAlert(false, '');

  try {
    const res = await bossReportApi.getBossMember({
      page: pager.page,
      rows: pager.rows,
      sidx: pager.sidx,
      sord: pager.sord,
      from_date: query.from_date,
      end_date: query.end_date,
      search_user_id: query.search_user_id,
      search_address: query.search_address,
      method: httpMethod.value,
      useMock: useMock.value,
    });

    if (res?.Success !== 'Y') {
      allRows.value = [];
      serverTotal.value = null;
      setAlert(true, res?.ErrorMessage || res?.errorMessage || '查詢失敗');
      return;
    }

    const list = Array.isArray(res?.rows) ? res.rows : [];
    allRows.value = list;

    const totalCandidate = res?.records ?? res?.totalRecords ?? res?.total ?? null;
    serverTotal.value = totalCandidate !== null ? Number(totalCandidate) : null;

    setAlert(false, `查詢成功，取得 ${list.length} 筆資料`);
  } catch (err) {
    allRows.value = [];
    serverTotal.value = null;
    setAlert(true, `查詢發生錯誤：${err?.message || err}`);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  handleSearch(1);
});
</script>

<style scoped>
.report-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.report-container {
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.report-header {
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
.report-header h2 {
  margin: 0;
  font-size: 20px;
}
.report-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.badge {
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 5px 13px;
  font-size: 12px;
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
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
  align-items: end;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input,
.field select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.form-actions {
  grid-column: 1 / -1;
  display: flex;
  gap: 10px;
}

/* KPI 摘要卡片 */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}
.kpi-card {
  background: #fff;
  border-radius: 8px;
  padding: 16px 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  border-left: 4px solid #2563eb;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.kpi-card:nth-child(2) {
  border-left-color: #0d9488;
}
.kpi-card:nth-child(3) {
  border-left-color: #7c3aed;
}
.kpi-card:nth-child(4) {
  border-left-color: #d97706;
}
.kpi-label {
  font-size: 12px;
  font-weight: 600;
  color: #6b7280;
}
.kpi-value {
  font-size: 22px;
  font-weight: 700;
  color: #111827;
  font-variant-numeric: tabular-nums;
}
.kpi-sub {
  font-size: 12px;
  color: #9ca3af;
}

/* 圖表卡片列 */
.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.chart-wide {
  grid-column: 1 / -1;
}
.chart-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.chart-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}
.chart-hint {
  margin: 3px 0 0;
  font-size: 12px;
  color: #6b7280;
}
.filter-chip {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.chart-empty {
  padding: 28px 0;
  text-align: center;
  color: #9ca3af;
  font-size: 13px;
}

/* 環形圖與性別明細 */
.donut-layout {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}
.donut-wrap {
  flex: 0 0 auto;
}
.donut-ring {
  width: 132px;
  height: 132px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.donut-hole {
  width: 82px;
  height: 82px;
  border-radius: 50%;
  background: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.donut-num {
  font-size: 18px;
  font-weight: 700;
  color: #111827;
}
.donut-txt {
  font-size: 11px;
  color: #6b7280;
}
.legend-list {
  flex: 1;
  min-width: 190px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.legend-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #e5e7eb;
  background: #f9fafb;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.15s ease;
}
.legend-row:hover {
  background: #f1f5f9;
}
.legend-row.active {
  background: #eff6ff;
  border-color: #2563eb;
}
.legend-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.legend-name {
  font-weight: 600;
  color: #1f2937;
}
.legend-right {
  color: #4b5563;
}

/* 年齡層橫向長條圖 */
.bar-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.bar-row {
  display: grid;
  grid-template-columns: 76px 1fr 94px;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  cursor: pointer;
  text-align: left;
}
.bar-row:hover {
  background: #f8fafc;
}
.bar-row.active {
  background: #eff6ff;
  border-color: #93c5fd;
}
.bar-label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.bar-track {
  height: 10px;
  background: #e5e7eb;
  border-radius: 999px;
  overflow: hidden;
}
.bar-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  transition: width 0.25s ease;
}
.bar-val {
  text-align: right;
  color: #4b5563;
}

/* 每日掃描趨勢柱狀圖 */
.trend-bars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(46px, 1fr));
  gap: 10px;
  align-items: end;
  height: 165px;
  padding-top: 12px;
  border-bottom: 1px solid #e5e7eb;
}
.trend-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  height: 100%;
  gap: 6px;
}
.trend-count {
  font-size: 11px;
  font-weight: 600;
  color: #374151;
}
.trend-bar-bg {
  width: 100%;
  max-width: 30px;
  height: 105px;
  background: #f1f5f9;
  border-radius: 5px 5px 0 0;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}
.trend-bar-fill {
  width: 100%;
  background: linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%);
  border-radius: 5px 5px 0 0;
  transition: height 0.25s ease;
}
.trend-date {
  font-size: 11px;
  color: #6b7280;
  padding-bottom: 4px;
}

/* 表格與分頁 */
.section-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.active-filter-note {
  font-size: 12px;
  color: #1d4ed8;
  font-weight: 600;
}
.page-meta {
  font-size: 13px;
  color: #4b5563;
}
.mb-12 {
  margin-bottom: 12px;
}
.mt-16 {
  margin-top: 16px;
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
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  white-space: nowrap;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.data-table th.sortable {
  cursor: pointer;
  user-select: none;
}
.data-table th.sortable:hover {
  background: #f3f4f6;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.empty-cell {
  text-align: center !important;
  padding: 28px !important;
  color: #9ca3af;
}
.pager-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.pager-range {
  font-size: 12px;
  color: #4b5563;
}
.pager-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pager-now {
  font-size: 12px;
  padding: 0 4px;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 15px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-secondary {
  background: #4b5563;
  color: #fff;
}
.btn-warn {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fcd34d;
}
.btn-mock-on {
  background: #ede9fe;
  color: #5b21b6;
  border: 1px solid #c4b5fd;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}

@media (max-width: 900px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}
</style>
