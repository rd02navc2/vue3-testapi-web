<template>
  <div class="punch-report-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>排班與打卡異常、加班報表 (PunchReport)</h2>
          <p class="sub">比對排班表與打卡紀錄，查詢休假出勤/未打卡、未成對打卡與超過 13.5 小時加班名單</p>
        </div>
      </header>

      <nav class="tabs">
        <button :class="['tab-btn', { active: activeTab === 'off' }]" @click="switchTab('off')">
          休假出勤 / 未打卡 (getOffPunch)
        </button>
        <button :class="['tab-btn', { active: activeTab === 'unpair' }]" @click="switchTab('unpair')">
          未成對打卡異常 (getUnpairPunch)
        </button>
        <button :class="['tab-btn', { active: activeTab === 'overtime' }]" @click="switchTab('overtime')">
          超時加班報表 (getOvertime)
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <section class="card">
        <h3>{{ currentTitle }}</h3>
        <form class="filter-bar" @submit.prevent="fetchReport">
          <div class="field">
            <label>起始日期 (sale_s_date)</label>
            <input v-model="filter.sale_s_date" type="date" />
          </div>
          <div class="field">
            <label>結束日期 (sale_e_date)</label>
            <input v-model="filter.sale_e_date" type="date" />
          </div>
          <div class="field">
            <label>排序欄位 (sidx)</label>
            <select v-model="filter.sidx">
              <option value="date">排班日期 (date)</option>
              <option value="code">員工編號 (code)</option>
            </select>
          </div>
          <div class="field">
            <label>排序方向 (sord)</label>
            <select v-model="filter.sord">
              <option value="ASC">升冪 (ASC)</option>
              <option value="DESC">降冪 (DESC)</option>
            </select>
          </div>
          <div class="field grow">
            <label>人員 / 說明快速篩選</label>
            <input v-model.trim="keyword" type="text" placeholder="輸入工號、姓名或異常說明..." />
          </div>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '查詢中...' : '查詢報表' }}
          </button>
        </form>

        <!-- 1. getOffPunch 表格 -->
        <div v-if="activeTab === 'off'" class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>員工編號</th>
                <th>員工姓名</th>
                <th>上班打卡時間</th>
                <th>下班打卡時間</th>
                <th>出勤狀態說明</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredRows.length === 0">
                <td colspan="6" class="empty-td">查無休假出勤或未打卡紀錄</td>
              </tr>
              <tr v-for="(r, idx) in filteredRows" :key="`${r.date}-${r.code}-${idx}`">
                <td><strong>{{ r.date || '-' }}</strong></td>
                <td>{{ r.code || '-' }}</td>
                <td>{{ r.cnname || '-' }}</td>
                <td>{{ r.begin_time || '-' }}</td>
                <td>{{ r.end_time || '-' }}</td>
                <td><span class="desc-tag">{{ r.desc || '-' }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 2. getUnpairPunch 表格 -->
        <div v-else-if="activeTab === 'unpair'" class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>員工編號</th>
                <th>員工姓名</th>
                <th>異常狀態</th>
                <th>打卡備註</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredRows.length === 0">
                <td colspan="5" class="empty-td">查無未成對打卡異常紀錄</td>
              </tr>
              <tr v-for="(r, idx) in filteredRows" :key="`${r.date}-${r.code}-${idx}`">
                <td><strong>{{ r.date || '-' }}</strong></td>
                <td>{{ r.code || '-' }}</td>
                <td>{{ r.cnname || '-' }}</td>
                <td><span class="warn-tag">{{ r.desc || '-' }}</span></td>
                <td>{{ r.memo || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 3. getOvertime 表格 -->
        <div v-else class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>員工編號</th>
                <th>員工姓名</th>
                <th>上班打卡時間</th>
                <th>下班打卡時間</th>
                <th class="num">總工時 / 加班時數</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredRows.length === 0">
                <td colspan="6" class="empty-td">查無超過 13.5 小時之加班紀錄</td>
              </tr>
              <tr v-for="(r, idx) in filteredRows" :key="`${r.date}-${r.code}-${idx}`">
                <td><strong>{{ r.date || '-' }}</strong></td>
                <td>{{ r.code || '-' }}</td>
                <td>{{ r.cnname || '-' }}</td>
                <td>{{ r.begin_time || '-' }}</td>
                <td>{{ r.end_time || '-' }}</td>
                <td class="num highlight">{{ r.over_hour ?? '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { punchReportApi } from '@/api/punchReportApi';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('off');
const loading = ref(false);
const keyword = ref('');
const feedback = reactive({ ok: true, msg: '' });

const filter = reactive({
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  sidx: 'date',
  sord: 'ASC',
});

const rows = ref([]);

const currentTitle = computed(() => {
  if (activeTab.value === 'off') return '休假出勤與應上班未打卡比對 (getOffPunch)';
  if (activeTab.value === 'unpair') return '打卡未成對異常清單 (getUnpairPunch)';
  return '工時超過 13.5 小時加班清單 (getOvertime)';
});

const filteredRows = computed(() => {
  const kw = keyword.value.toLowerCase();
  if (!kw) return rows.value;
  return rows.value.filter((item) =>
    [item.date, item.code, item.cnname, item.desc, item.memo, item.begin_time, item.end_time]
      .filter((v) => v !== undefined && v !== null)
      .some((v) => String(v).toLowerCase().includes(kw))
  );
});

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
  rows.value = [];
}

async function fetchReport() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      sale_s_date: filter.sale_s_date,
      sale_e_date: filter.sale_e_date,
      sidx: filter.sidx,
      sord: filter.sord,
    };
    let res;
    if (activeTab.value === 'off') {
      res = await punchReportApi.getOffPunch(payload);
    } else if (activeTab.value === 'unpair') {
      res = await punchReportApi.getUnpairPunch(payload);
    } else {
      res = await punchReportApi.getOvertime(payload);
    }
    rows.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.punch-report-page {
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
.field.grow { flex: 1; min-width: 200px; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select { border: 1px solid #d1d5db; border-radius: 5px; padding: 7px 10px; font-size: 13px; }
.desc-tag { background: #eff6ff; color: #1e40af; padding: 2px 8px; border-radius: 10px; font-size: 12px; font-weight: 600; }
.warn-tag { background: #fef3c7; color: #92400e; padding: 2px 8px; border-radius: 10px; font-size: 12px; font-weight: 600; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap; }
.data-table th { background: #f9fafb; font-weight: 600; }
.data-table th.num, .data-table td.num { text-align: right; }
.data-table td.highlight { color: #dc2626; font-weight: 700; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
</style>