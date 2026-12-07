<template>
  <div class="pos-report-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>POS 交易報表與員工資料查詢 (PosReport)</h2>
          <p class="sub">查詢指定日期、櫃號與金額條件之 POS 交易與補登點數紀錄，並查詢員工基本檔案</p>
        </div>
      </header>

      <nav class="tabs">
        <button :class="['tab-btn', { active: activeTab === 'pos' }]" @click="switchTab('pos')">
          POS 交易資料查詢
        </button>
        <button :class="['tab-btn', { active: activeTab === 'employee' }]" @click="switchTab('employee')">
          員工基本資料查詢
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 1. POS 交易資料查詢 -->
      <section v-if="activeTab === 'pos'" class="card">
        <h3>POS 交易明細查詢 (getPosData)</h3>
        <form class="filter-bar" @submit.prevent="fetchPosData">
          <div class="field">
            <label>交易日期 (fromDate)</label>
            <input v-model="posFilter.fromDate" type="date" />
          </div>
          <div class="field">
            <label>專櫃代號 (counter_id)</label>
            <input v-model.trim="posFilter.counter_id" type="text" placeholder="選填，輸入櫃號" />
          </div>
          <div class="field">
            <label>最低金額門檻 (amt)</label>
            <input v-model="posFilter.amt" type="number" step="any" placeholder="預設 0" />
          </div>
          <div class="field">
            <label>排序欄位 (sidx)</label>
            <input v-model.trim="posFilter.sidx" type="text" placeholder="選填，例如 tc_psa04" />
          </div>
          <div class="field">
            <label>排序方向 (sord)</label>
            <select v-model="posFilter.sord">
              <option value="asc">升冪 (ASC)</option>
              <option value="desc">降冪 (DESC)</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢交易' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>交易日期</th>
                <th>交易時間</th>
                <th>卡號</th>
                <th>會員姓名</th>
                <th>專櫃名稱</th>
                <th>發票號碼</th>
                <th class="num">交易金額</th>
                <th>補登人員</th>
                <th>補登時間</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="posRows.length === 0">
                <td colspan="9" class="empty-td">查無 POS 交易資料</td>
              </tr>
              <tr v-for="(row, idx) in posRows" :key="`${row.invoice_no || 'row'}-${idx}`">
                <td>{{ formatDateLabel(row.trade_date) }}</td>
                <td>{{ row.trade_time || '-' }}</td>
                <td>{{ row.card_no || '-' }}</td>
                <td>{{ row.user_name || '-' }}</td>
                <td>{{ row.counter_name || '-' }}</td>
                <td><strong>{{ row.invoice_no || '-' }}</strong></td>
                <td class="num highlight">{{ formatNum(row.amt) }}</td>
                <td>{{ row.access_id || '-' }}</td>
                <td>{{ row.access_date || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 2. 員工基本資料查詢 -->
      <section v-else class="card">
        <h3>員工基本資料查詢 (getEmployeeByID)</h3>
        <form class="filter-bar" @submit.prevent="fetchEmployee">
          <div class="field grow">
            <label>員工編號 (employee_id) *</label>
            <input v-model.trim="empQueryId" type="text" required placeholder="請輸入員工編號" />
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢員工' }}
          </button>
        </form>

        <div v-if="employeeData" class="kv-grid">
          <div class="kv"><span class="k">員工編號 (code)</span><span class="v">{{ employeeData.code || '-' }}</span></div>
          <div class="kv"><span class="k">員工姓名 (employee_name)</span><span class="v">{{ employeeData.employee_name || '-' }}</span></div>
          <div class="kv"><span class="k">部門名稱 (dept_name)</span><span class="v">{{ employeeData.dept_name || '-' }}</span></div>
          <div class="kv"><span class="k">職稱 (title)</span><span class="v">{{ employeeData.title || '-' }}</span></div>
          <div class="kv"><span class="k">到職日期 (job_date)</span><span class="v">{{ employeeData.job_date || '-' }}</span></div>
          <div class="kv"><span class="k">出生日期 (birthday)</span><span class="v">{{ employeeData.birthday || '-' }}</span></div>
          <div class="kv"><span class="k">行動電話 (mobile)</span><span class="v">{{ employeeData.mobile || '-' }}</span></div>
          <div class="kv"><span class="k">電子信箱 (email)</span><span class="v">{{ employeeData.email || '-' }}</span></div>
          <div class="kv"><span class="k">畢業學校 (school)</span><span class="v">{{ employeeData.school || '-' }}</span></div>
          <div class="kv"><span class="k">主修科系 (major)</span><span class="v">{{ employeeData.major || '-' }}</span></div>
          <div class="kv"><span class="k">學歷程度 (degree)</span><span class="v">{{ employeeData.degree || '-' }}</span></div>
          <div class="kv"><span class="k">通訊地址 (address)</span><span class="v">{{ employeeData.address || '-' }}</span></div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { posReportApi } from '@/api/posReportApi';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('pos');
const loading = ref(false);
const feedback = reactive({ ok: true, msg: '' });

// 1. POS 交易查詢
const posFilter = reactive({
  fromDate: todayStr,
  counter_id: '',
  amt: '',
  sidx: '',
  sord: 'asc',
});
const posRows = ref([]);

// 2. 員工查詢
const empQueryId = ref('');
const employeeData = ref(null);

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
}

function formatDateLabel(val) {
  if (!val) return '-';
  return String(val).slice(0, 10);
}

function formatNum(val) {
  if (val === undefined || val === null || val === '') return '-';
  const num = Number(val);
  return Number.isNaN(num) ? String(val) : num.toLocaleString();
}

async function fetchPosData() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      fromDate: posFilter.fromDate,
      counter_id: posFilter.counter_id,
      amt: posFilter.amt === '' ? 0 : Number(posFilter.amt),
      sidx: posFilter.sidx,
      sord: posFilter.sord,
    };
    const res = await posReportApi.getPosData(payload, {
      page: 1,
      rows: 50,
      sidx: posFilter.sidx,
      sord: posFilter.sord,
    });
    posRows.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function fetchEmployee() {
  if (!empQueryId.value) return;
  loading.value = true;
  setFeedback(true, '');
  employeeData.value = null;
  try {
    const res = await posReportApi.getEmployeeByID(empQueryId.value);
    if (!res.code && !res.employee_name) {
      setFeedback(false, `查無員工編號 [${empQueryId.value}] 的資料`);
      return;
    }
    employeeData.value = res;
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.pos-report-page {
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
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 14px; }
.field { display: flex; flex-direction: column; gap: 4px; min-width: 145px; }
.field.grow { flex: 1; min-width: 220px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select { border: 1px solid #d1d5db; border-radius: 5px; padding: 7px 10px; font-size: 13px; }
.kv-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 18px; margin-top: 8px; }
.kv { display: flex; flex-direction: column; gap: 2px; border-bottom: 1px solid #f3f4f6; padding-bottom: 6px; }
.kv .k { font-size: 12px; color: #6b7280; }
.kv .v { font-size: 13px; font-weight: 500; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap; }
.data-table th { background: #f9fafb; font-weight: 600; }
.data-table th.num, .data-table td.num { text-align: right; }
.data-table td.highlight { color: #2563eb; font-weight: 700; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
</style>