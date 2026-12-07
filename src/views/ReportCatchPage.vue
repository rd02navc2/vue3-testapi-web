<template>
  <div class="report-catch-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>報表 Excel 匯出與下載中心 (ReportCatch)</h2>
          <p class="sub">設定查詢條件產生五大類 Excel 報表，並透過下載端點取得檔案</p>
        </div>
      </header>

      <nav class="tabs">
        <button
          v-for="tab in tabList"
          :key="tab.key"
          :class="['tab-btn', { active: activeTab === tab.key }]"
          @click="switchTab(tab.key)"
        >
          {{ tab.label }}
        </button>
      </nav>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 1. 自營商品資料排行 Excel -->
      <section v-if="activeTab === 'productRank'" class="card">
        <h3>自營商品資料排行匯出 (genProductRankExcel)</h3>
        <form class="form-grid" @submit.prevent="handleGenProductRank">
          <div class="field">
            <label>銷售起始日期 (sale_s_date)</label>
            <input v-model="productForm.sale_s_date" type="date" required />
          </div>
          <div class="field">
            <label>銷售結束日期 (sale_e_date)</label>
            <input v-model="productForm.sale_e_date" type="date" required />
          </div>
          <div class="field">
            <label>專櫃代號 (counter_id)</label>
            <input v-model.trim="productForm.counter_id" type="text" placeholder="例如 B01 或 70037_BY003" />
          </div>
          <div class="field">
            <label>取用筆數上限 (count)</label>
            <input v-model.number="productForm.count" type="number" min="1" />
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '產生中...' : '產生商品排行 Excel' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 2. 會員名單 Excel -->
      <section v-else-if="activeTab === 'memberList'" class="card">
        <h3>會員名單匯出 (genMemberListExcel)</h3>
        <form class="form-grid" @submit.prevent="handleGenMemberList">
          <div class="field">
            <label>起始日期 (sale_s_date)</label>
            <input v-model="memberListForm.sale_s_date" type="date" />
          </div>
          <div class="field">
            <label>結束日期 (sale_e_date)</label>
            <input v-model="memberListForm.sale_e_date" type="date" />
          </div>
          <div class="field">
            <label>查詢類型 (search_type)</label>
            <input v-model.trim="memberListForm.search_type" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>櫃位清單 (search_counterid，逗號分隔)</label>
            <input v-model.trim="memberListForm.search_counterid" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>包含地區 (search_city)</label>
            <input v-model.trim="memberListForm.search_city" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>排除地區 (exclude_city)</label>
            <input v-model.trim="memberListForm.exclude_city" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>包含條件 (isInclude)</label>
            <input v-model.trim="memberListForm.isInclude" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>是否啟用排除名單 (isExclude)</label>
            <select v-model="memberListForm.isExclude">
              <option value="false">否 (false)</option>
              <option value="true">是 (true)</option>
            </select>
          </div>
          <div class="field span-2">
            <label>排除卡號/編號清單 (search_exclude，每行一筆)</label>
            <textarea
              v-model="memberListForm.excludeText"
              rows="2"
              placeholder="每行輸入一筆排除條件..."
            ></textarea>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '產生中...' : '產生會員名單 Excel' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 3. 部類銷售 Excel -->
      <section v-else-if="activeTab === 'deptTrans'" class="card">
        <h3>部類銷售匯出 (genDeptTransactionExcel)</h3>
        <form class="form-grid" @submit.prevent="handleGenDeptTrans">
          <div class="field">
            <label>銷售起始日期 (sale_s_date)</label>
            <input v-model="deptTransForm.sale_s_date" type="date" required />
          </div>
          <div class="field">
            <label>銷售結束日期 (sale_e_date)</label>
            <input v-model="deptTransForm.sale_e_date" type="date" required />
          </div>
          <div class="field">
            <label>排序欄位 (sidx)</label>
            <input v-model.trim="deptTransForm.sidx" type="text" placeholder="預設 tc_psa04" />
          </div>
          <div class="field">
            <label>排序方向 (sord)</label>
            <select v-model="deptTransForm.sord">
              <option value="ASC">升冪 (ASC)</option>
              <option value="DESC">降冪 (DESC)</option>
            </select>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '產生中...' : '產生部類銷售 Excel' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 4. 部類消費 Excel -->
      <section v-else-if="activeTab === 'memberBuy'" class="card">
        <h3>部類消費匯出 (genMemberBuyExcel)</h3>
        <form class="form-grid" @submit.prevent="handleGenMemberBuy">
          <div class="field">
            <label>銷售起始日期 (sale_s_date)</label>
            <input v-model="memberBuyForm.sale_s_date" type="date" required />
          </div>
          <div class="field">
            <label>銷售結束日期 (sale_e_date)</label>
            <input v-model="memberBuyForm.sale_e_date" type="date" required />
          </div>
          <div class="field">
            <label>性別類型 (sex_type)</label>
            <input v-model.trim="memberBuyForm.sex_type" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>年齡層級 (age_level)</label>
            <input v-model.trim="memberBuyForm.age_level" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>查詢地區 (search_city)</label>
            <input v-model.trim="memberBuyForm.search_city" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>排序欄位 / 方向 (sidx / sord)</label>
            <div class="inline-pair">
              <input v-model.trim="memberBuyForm.sidx" type="text" placeholder="排序欄位" />
              <select v-model="memberBuyForm.sord">
                <option value="ASC">ASC</option>
                <option value="DESC">DESC</option>
              </select>
            </div>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '產生中...' : '產生部類消費 Excel' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 5. 年齡層消費 Excel -->
      <section v-else class="card">
        <h3>年齡層消費匯出 (genMemberAgeBuyExcel)</h3>
        <form class="form-grid" @submit.prevent="handleGenMemberAgeBuy">
          <div class="field">
            <label>銷售起始日期 (sale_s_date)</label>
            <input v-model="ageBuyForm.sale_s_date" type="date" required />
          </div>
          <div class="field">
            <label>銷售結束日期 (sale_e_date)</label>
            <input v-model="ageBuyForm.sale_e_date" type="date" required />
          </div>
          <div class="field">
            <label>查詢類型 (search_type)</label>
            <input v-model.trim="ageBuyForm.search_type" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>專櫃代號 (search_counterid)</label>
            <input v-model.trim="ageBuyForm.search_counterid" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>性別類型 (sex_type)</label>
            <input v-model.trim="ageBuyForm.sex_type" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>查詢地區 (search_city)</label>
            <input v-model.trim="ageBuyForm.search_city" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>排序欄位 (sidx)</label>
            <input v-model.trim="ageBuyForm.sidx" type="text" placeholder="選填" />
          </div>
          <div class="field">
            <label>排序方向 (sord)</label>
            <select v-model="ageBuyForm.sord">
              <option value="ASC">ASC</option>
              <option value="DESC">DESC</option>
            </select>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '產生中...' : '產生年齡層消費 Excel' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 報表產出紀錄與檔案下載區 -->
      <section class="card">
        <h3>已產生報表清單與檔案下載 (download)</h3>

        <form class="filter-bar" @submit.prevent="handleDirectDownload">
          <div class="field grow">
            <label>指定伺服器檔案路徑下載 (filename)</label>
            <input
              v-model.trim="manualFilename"
              type="text"
              placeholder="貼上或輸入伺服器檔案路徑（例如 .../Catch/ProductRank_...xlsx）"
            />
          </div>
          <button type="submit" class="btn btn-success" :disabled="downloading || !manualFilename">
            {{ downloading ? '下載中...' : '下載檔案' }}
          </button>
        </form>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>產生時間</th>
                <th>報表類別</th>
                <th>檔案路徑 (Url)</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="exportHistory.length === 0">
                <td colspan="4" class="empty-td">尚無本次產出的報表檔案</td>
              </tr>
              <tr v-for="(item, idx) in exportHistory" :key="`${item.url}-${idx}`">
                <td>{{ item.createdAt }}</td>
                <td><span class="tag">{{ item.reportName }}</span></td>
                <td class="mono">{{ item.url }}</td>
                <td>
                  <button
                    class="btn btn-sm btn-success"
                    :disabled="downloading"
                    @click="triggerDownload(item.url)"
                  >
                    下載 Excel
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { reportCatchApi } from '@/api/reportCatchApi';

const todayStr = new Date().toISOString().slice(0, 10);

const tabList = [
  { key: 'productRank', label: '自營商品排行' },
  { key: 'memberList', label: '會員名單' },
  { key: 'deptTrans', label: '部類銷售' },
  { key: 'memberBuy', label: '部類消費' },
  { key: 'memberAgeBuy', label: '年齡層消費' },
];

const activeTab = ref('productRank');
const loading = ref(false);
const downloading = ref(false);
const manualFilename = ref('');
const feedback = reactive({ ok: true, msg: '' });
const exportHistory = ref([]);

const productForm = reactive({
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  counter_id: '',
  count: 100,
});

const memberListForm = reactive({
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  search_type: '',
  search_counterid: '',
  search_city: '',
  exclude_city: '',
  isInclude: '',
  isExclude: 'false',
  excludeText: '',
});

const deptTransForm = reactive({
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  sidx: 'tc_psa04',
  sord: 'ASC',
});

const memberBuyForm = reactive({
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  sex_type: '',
  age_level: '',
  search_city: '',
  sidx: '',
  sord: 'ASC',
});

const ageBuyForm = reactive({
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  search_type: '',
  search_counterid: '',
  sex_type: '',
  search_city: '',
  sidx: '',
  sord: 'ASC',
});

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function switchTab(tab) {
  activeTab.value = tab;
  feedback.msg = '';
}

function recordExport(reportName, url) {
  if (!url) return;
  manualFilename.value = url;
  exportHistory.value.unshift({
    reportName,
    url,
    createdAt: new Date().toLocaleTimeString(),
  });
}

async function handleGenProductRank() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      sale_s_date: productForm.sale_s_date,
      sale_e_date: productForm.sale_e_date,
      counter_id: productForm.counter_id,
      search_counterid: productForm.counter_id,
      count: Number(productForm.count) || 100,
    };
    const res = await reportCatchApi.genProductRankExcel(payload);
    recordExport('自營商品資料排行', res.Url);
    setFeedback(true, `已產出自營商品排行 Excel：${res.Url}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleGenMemberList() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const excludeArr = memberListForm.excludeText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      sale_s_date: memberListForm.sale_s_date,
      sale_e_date: memberListForm.sale_e_date,
      search_type: memberListForm.search_type,
      search_counterid: memberListForm.search_counterid,
      search_city: memberListForm.search_city,
      exclude_city: memberListForm.exclude_city,
      isInclude: memberListForm.isInclude,
      isExclude: memberListForm.isExclude,
      search_exclude: excludeArr,
    };
    const res = await reportCatchApi.genMemberListExcel(payload);
    recordExport('會員名單', res.Url);
    setFeedback(true, `已產出會員名單 Excel：${res.Url}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleGenDeptTrans() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      sale_s_date: deptTransForm.sale_s_date,
      sale_e_date: deptTransForm.sale_e_date,
      sidx: deptTransForm.sidx,
      sord: deptTransForm.sord,
    };
    const res = await reportCatchApi.genDeptTransactionExcel(payload);
    recordExport('部類銷售', res.Url);
    setFeedback(true, `已產出部類銷售 Excel：${res.Url}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleGenMemberBuy() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      sale_s_date: memberBuyForm.sale_s_date,
      sale_e_date: memberBuyForm.sale_e_date,
      sex_type: memberBuyForm.sex_type,
      age_level: memberBuyForm.age_level,
      search_city: memberBuyForm.search_city,
      sidx: memberBuyForm.sidx,
      sord: memberBuyForm.sord,
    };
    const res = await reportCatchApi.genMemberBuyExcel(payload);
    recordExport('部類消費', res.Url);
    setFeedback(true, `已產出部類消費 Excel：${res.Url}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleGenMemberAgeBuy() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      sale_s_date: ageBuyForm.sale_s_date,
      sale_e_date: ageBuyForm.sale_e_date,
      search_type: ageBuyForm.search_type,
      search_counterid: ageBuyForm.search_counterid,
      sex_type: ageBuyForm.sex_type,
      search_city: ageBuyForm.search_city,
      sidx: ageBuyForm.sidx,
      sord: ageBuyForm.sord,
    };
    const res = await reportCatchApi.genMemberAgeBuyExcel(payload);
    recordExport('年齡層消費', res.Url);
    setFeedback(true, `已產出年齡層消費 Excel：${res.Url}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function triggerDownload(filepath) {
  if (!filepath) return;
  downloading.value = true;
  setFeedback(true, '');
  try {
    const resp = await reportCatchApi.downloadFile(filepath);
    const contentType = resp.headers['content-type'] || '';
    if (contentType.includes('application/json')) {
      const text = await resp.data.text();
      const json = JSON.parse(text);
      throw new Error(json.ErrorMessage || '下載失敗');
    }

    const blob = new Blob([resp.data], {
      type: contentType || 'application/octet-stream',
    });
    const parts = filepath.split(/[/\\]/);
    const defaultName = parts[parts.length - 1] || 'report.xlsx';
    const disposition = resp.headers['content-disposition'] || '';
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match ? decodeURIComponent(match[1]) : defaultName;

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
    setFeedback(true, `已開始下載檔案：${filename}`);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    downloading.value = false;
  }
}

function handleDirectDownload() {
  triggerDownload(manualFilename.value);
}
</script>

<style scoped>
.report-catch-page {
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
.card h3 { margin: 0 0 14px; font-size: 16px; }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px 18px; }
.field { display: flex; flex-direction: column; gap: 5px; }
.field.grow { flex: 1; min-width: 240px; }
.field.span-2 { grid-column: span 2; }
.field label { font-size: 12px; font-weight: 600; color: #374151; }
.field input, .field select, .field textarea { border: 1px solid #d1d5db; border-radius: 5px; padding: 8px 10px; font-size: 13px; font-family: inherit; }
.inline-pair { display: flex; gap: 8px; }
.inline-pair input { flex: 1; }
.form-actions { grid-column: span 2; display: flex; justify-content: flex-end; margin-top: 4px; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 14px; }
.tag { background: #eff6ff; color: #1e40af; padding: 2px 8px; border-radius: 10px; font-size: 12px; font-weight: 600; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12px; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th, .data-table td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; }
.data-table th { background: #f9fafb; font-weight: 600; white-space: nowrap; }
.empty-td { text-align: center !important; padding: 24px !important; color: #9ca3af; }
.btn { border: none; border-radius: 5px; padding: 8px 15px; cursor: pointer; font-size: 13px; font-weight: 500; white-space: nowrap; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 4px 10px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-success { background: #059669; color: #fff; }
@media (max-width: 768px) {
  .form-grid { grid-template-columns: 1fr; }
  .field.span-2, .form-actions { grid-column: span 1; }
}
</style>