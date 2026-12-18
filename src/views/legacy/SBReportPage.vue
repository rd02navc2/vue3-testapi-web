<template>
  <div class="sb-report-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>接駁車統計與搭乘會員報表 (SBReport)</h2>
          <p class="sub">查詢接駁車每日上下車人次統計與搭乘會員明細資料</p>
        </div>
      </header>

      <nav class="tabs">
        <button
          :class="['tab-btn', { active: activeTab === 'counter' }]"
          @click="switchTab('counter')"
        >
          接駁車上下車統計 (getSBCounter)
        </button>
        <button
          :class="['tab-btn', { active: activeTab === 'member' }]"
          @click="switchTab('member')"
        >
          接駁車搭乘會員 (getSBMember)
        </button>
      </nav>

      <div v-if="errorMsg" class="alert alert-err">{{ errorMsg }}</div>

      <!-- 1. 接駁車上下車統計 -->
      <section v-if="activeTab === 'counter'" class="card">
        <h3>接駁車上下車統計查詢</h3>

        <form class="filter-bar" @submit.prevent="searchCounter(1)">
          <div class="field">
            <label>起始日期</label>
            <input v-model="counterForm.from_date" type="date" />
          </div>
          <div class="field">
            <label>結束日期</label>
            <input v-model="counterForm.end_date" type="date" />
          </div>
          <div class="field">
            <label>排序欄位 (sidx)</label>
            <input v-model.trim="counterForm.sidx" type="text" placeholder="access_date" />
          </div>
          <div class="field">
            <label>排序方向 (sord)</label>
            <select v-model="counterForm.sord">
              <option value="ASC">ASC</option>
              <option value="DESC">DESC</option>
            </select>
          </div>
          <div class="field">
            <label>每頁筆數 (rows)</label>
            <select v-model.number="counterPager.rows" @change="searchCounter(1)">
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>日期 (access_date)</th>
                <th class="num">上車人數 (up_cnt)</th>
                <th class="num">下車人數 (down_cnt)</th>
                <th class="num">總人次 (all_cnt)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="counterRows.length === 0">
                <td colspan="4" class="empty-td">
                  {{ loading ? '資料載入中...' : '查無接駁車統計資料' }}
                </td>
              </tr>
              <tr v-for="(row, idx) in counterRows" :key="`${row.access_date}-${idx}`">
                <td>{{ row.access_date }}</td>
                <td class="num">{{ formatNumber(row.up_cnt) }}</td>
                <td class="num">{{ formatNumber(row.down_cnt) }}</td>
                <td class="num bold">{{ formatNumber(row.all_cnt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pager">
          <span class="pager-info">
            第 {{ counterPager.page }} / {{ Math.max(counterPager.total, 1) }} 頁（共 {{ counterPager.records }} 筆）
          </span>
          <div class="pager-btns">
            <button
              class="btn btn-sm btn-outline"
              :disabled="loading || counterPager.page <= 1"
              @click="searchCounter(counterPager.page - 1)"
            >
              上一頁
            </button>
            <button
              class="btn btn-sm btn-outline"
              :disabled="loading || counterPager.page >= counterPager.total"
              @click="searchCounter(counterPager.page + 1)"
            >
              下一頁
            </button>
          </div>
        </div>
      </section>

      <!-- 2. 接駁車搭乘會員 -->
      <section v-else class="card">
        <h3>接駁車搭乘會員查詢</h3>

        <form class="filter-bar" @submit.prevent="searchMember(1)">
          <div class="field">
            <label>起始日期</label>
            <input v-model="memberForm.from_date" type="date" />
          </div>
          <div class="field">
            <label>結束日期</label>
            <input v-model="memberForm.end_date" type="date" />
          </div>
          <div class="field">
            <label>卡號 (card_id)</label>
            <input v-model.trim="memberForm.card_id" type="text" placeholder="選填，輸入卡號反查會員" />
          </div>
          <div class="field">
            <label>每頁筆數 (rows)</label>
            <select v-model.number="memberPager.rows" @change="searchMember(1)">
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>會員編號 (lpk01)</th>
                <th>姓名 (lpk04)</th>
                <th>性別 (sex)</th>
                <th class="num">年齡 (age)</th>
                <th>聯絡電話 (lpk15)</th>
                <th>地址 / 備註 (lpk18)</th>
                <th class="num">搭乘次數 (lpk01_cnt)</th>
                <th class="num">消費金額 (tc_psb08)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="memberRows.length === 0">
                <td colspan="8" class="empty-td">
                  {{ loading ? '資料載入中...' : '查無搭乘會員資料' }}
                </td>
              </tr>
              <tr v-for="(row, idx) in memberRows" :key="`${row.lpk01 || 'm'}-${idx}`">
                <td>{{ row.lpk01 }}</td>
                <td>{{ row.lpk04 }}</td>
                <td>{{ row.sex }}</td>
                <td class="num">{{ row.age ?? '-' }}</td>
                <td>{{ row.lpk15 }}</td>
                <td>{{ row.lpk18 }}</td>
                <td class="num">{{ formatNumber(row.lpk01_cnt) }}</td>
                <td class="num">{{ formatNumber(row.tc_psb08) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pager">
          <span class="pager-info">第 {{ memberPager.page }} 頁（共 {{ memberRows.length }} 筆）</span>
          <div class="pager-btns">
            <button
              class="btn btn-sm btn-outline"
              :disabled="loading || memberPager.page <= 1"
              @click="searchMember(memberPager.page - 1)"
            >
              上一頁
            </button>
            <button
              class="btn btn-sm btn-outline"
              :disabled="loading || memberRows.length < memberPager.rows"
              @click="searchMember(memberPager.page + 1)"
            >
              下一頁
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { sbReportApi } from '@/api/sbReportApi';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('counter');
const loading = ref(false);
const errorMsg = ref('');

const counterRows = ref([]);
const memberRows = ref([]);

const counterForm = reactive({
  from_date: todayStr,
  end_date: todayStr,
  sidx: 'access_date',
  sord: 'ASC',
});

const counterPager = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});

const memberForm = reactive({
  from_date: todayStr,
  end_date: todayStr,
  card_id: '',
});

const memberPager = reactive({
  page: 1,
  rows: 10,
});

function formatNumber(val) {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  return Number.isNaN(num) ? val : num.toLocaleString();
}

function switchTab(tab) {
  activeTab.value = tab;
  errorMsg.value = '';
}

async function searchCounter(targetPage = 1) {
  counterPager.page = targetPage;
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await sbReportApi.getSBCounter(
      {
        from_date: counterForm.from_date,
        end_date: counterForm.end_date,
      },
      {
        page: counterPager.page,
        rows: counterPager.rows,
        sidx: counterForm.sidx,
        sord: counterForm.sord,
      }
    );
    counterRows.value = Array.isArray(res.rows) ? res.rows : [];
    counterPager.total = Number(res.total) || 1;
    counterPager.records = Number(res.records) || counterRows.value.length;
  } catch (err) {
    counterRows.value = [];
    errorMsg.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function searchMember(targetPage = 1) {
  memberPager.page = targetPage;
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await sbReportApi.getSBMember(
      {
        from_date: memberForm.from_date,
        end_date: memberForm.end_date,
        card_id: memberForm.card_id,
      },
      {
        page: memberPager.page,
        rows: memberPager.rows,
      }
    );
    memberRows.value = Array.isArray(res.rows) ? res.rows : [];
  } catch (err) {
    memberRows.value = [];
    errorMsg.value = err.message;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.sb-report-page {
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
.alert-err { padding: 10px 14px; border-radius: 6px; font-size: 13px; background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.card { background: #fff; padding: 20px 22px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.card h3 { margin: 0 0 14px; font-size: 16px; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 16px; }
.field { display: flex; flex-direction: column; gap: 5px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select { border: 1px solid #d1d5db; border-radius: 5px; padding: 7px 10px; font-size: 13px; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; }
.data-table th { background: #f9fafb; font-weight: 600; white-space: nowrap; }
.data-table th.num, .data-table td.num { text-align: right; }
.bold { font-weight: 600; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.pager { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; flex-wrap: wrap; gap: 10px; }
.pager-info { font-size: 13px; color: #4b5563; }
.pager-btns { display: flex; gap: 8px; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; white-space: nowrap; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 5px 11px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-outline { background: #fff; color: #374151; border: 1px solid #d1d5db; }
</style>