<script setup>
import { ref, computed, onMounted } from 'vue';
import {
  getReportUseMock,
  setReportUseMock,
  resetReportMockData,
  fetchWebSignList,
  submitWebSignDuty,
  generateWebSignExcel,
  fetchDownloadableFiles,
  buildReportDownloadUrl,
  downloadReportFile,
  fetchBossMemberLogs,
} from '../api/yahooReportApi.js';

const useMock = ref(getReportUseMock());
const activeTab = ref('websign'); // 'websign' | 'bossmember'
const loading = ref(false);
const exporting = ref(false);
const downloading = ref(false);
const feedback = ref({ type: '', text: '' });

// 模擬目前登入角色 (beyondplaza 可查全廠商，其餘僅查自家 c_no)
const loginRole = ref('beyondplaza');

// WebSign 查詢條件
const signFilter = ref({
  search_cno: '',
  sale_s_date: '2026-12',
});
const signRows = ref([]);
const lastExportUrl = ref('');

// Download UI 狀態（對應 /Yahoo/rest/Report/download?filename=...）
const manualFilename = ref('./download/WebSign/WebSign_20261214090000.xlsx');
const downloadFiles = ref([]);

// 模擬現場簽到/簽退面板
const dutyForm = ref({
  c_no: 'C001',
  access_id: 'davidchung',
  serviceEndTime: '18:00',
});

// BossMember 查詢條件
const memberFilter = ref({
  from_date: '2026-12-01',
  end_date: '2026-12-31',
  user_id: '',
  address: '',
});
const memberRows = ref([]);

function setMessage(type, text) {
  feedback.value = { type, text };
}

const signStats = computed(() => {
  const total = signRows.value.length;
  const completed = signRows.value.filter((r) => Boolean(r.SignOutTime)).length;
  const working = total - completed;
  const totalMins = signRows.value.reduce(
    (sum, r) => sum + Number(r.TotHours || 0) * 60 + Number(r.TotMinutes || 0),
    0
  );
  const totalHoursFormatted = `${Math.floor(totalMins / 60)} 小時 ${totalMins % 60} 分`;
  return { total, completed, working, totalHoursFormatted };
});

const memberStats = computed(() => {
  const total = memberRows.value.length;
  const vipCount = memberRows.value.filter((r) => String(r.lpk18 || '').includes('VIP') || String(r.lpk18 || '').includes('黑卡')).length;
  const avgAge =
    total > 0
      ? Math.round(memberRows.value.reduce((sum, r) => sum + Number(r.age || 0), 0) / total)
      : 0;
  return { total, vipCount, avgAge };
});

async function loadDownloadFiles() {
  try {
    const res = await fetchDownloadableFiles();
    if (res.Success === 'Y' && Array.isArray(res.files)) {
      downloadFiles.value = res.files;
      if (res.files.length > 0 && !manualFilename.value) {
        manualFilename.value = res.files[0].filename;
      }
    }
  } catch {
    // 若後端尚未提供 listDownloadFiles，仍可手動輸入 filename 下載
  }
}

async function loadWebSign() {
  loading.value = true;
  try {
    const res = await fetchWebSignList({
      login_c_no: loginRole.value,
      search_cno: loginRole.value === 'beyondplaza' ? signFilter.value.search_cno.trim() : loginRole.value,
      sale_s_date: signFilter.value.sale_s_date.trim(),
    });
    if (res.Success === 'Y' || Array.isArray(res.rows)) {
      signRows.value = res.rows || [];
    } else {
      setMessage('error', res.ErrorMessage || '查詢廠商工時明細失敗');
    }
  } catch (err) {
    setMessage('error', err.message || '查詢發生例外');
  } finally {
    loading.value = false;
  }
}

async function handleDutyAction(dutyCode) {
  try {
    const res = await submitWebSignDuty({
      c_no: dutyForm.value.c_no.trim() || 'C001',
      access_id: dutyForm.value.access_id.trim() || 'davidchung',
      duty: dutyCode,
      serviceEndTime: dutyForm.value.serviceEndTime,
    });
    if (res.Success === 'Y') {
      setMessage('success', res.message || (dutyCode === '2' ? '簽到成功' : '簽退成功'));
      await loadWebSign();
    } else {
      setMessage('error', res.ErrorMessage || '簽核執行失敗');
    }
  } catch (err) {
    setMessage('error', err.message || '簽核發生例外');
  }
}

async function handleExportWebSignExcel() {
  exporting.value = true;
  try {
    const res = await generateWebSignExcel({
      search_cno: loginRole.value === 'beyondplaza' ? signFilter.value.search_cno.trim() : loginRole.value,
      sale_s_date: signFilter.value.sale_s_date.trim(),
    });
    if (res.Success === 'Y' && res.Url) {
      lastExportUrl.value = res.Url;
      manualFilename.value = res.Url;
      await loadDownloadFiles();
      setMessage('success', `Excel 報表已產生：${res.Url}（可直接於下方下載區下載）`);
    } else {
      setMessage('error', res.ErrorMessage || '產生 Excel 報表失敗');
    }
  } catch (err) {
    setMessage('error', err.message || '匯出報表發生例外');
  } finally {
    exporting.value = false;
  }
}

async function handleDownloadByFilename(targetPath) {
  downloading.value = true;
  try {
    const pathToUse = (targetPath ?? manualFilename.value).trim();
    const res = await downloadReportFile({
      filename: pathToUse,
      rows: signRows.value,
    });
    if (res.ok) {
      setMessage('success', res.message);
    } else {
      setMessage('error', res.message || '檔案下載失敗');
    }
  } catch (err) {
    setMessage('error', err.message || '下載發生例外');
  } finally {
    downloading.value = false;
  }
}

async function loadBossMember() {
  loading.value = true;
  try {
    const res = await fetchBossMemberLogs({
      from_date: memberFilter.value.from_date,
      end_date: memberFilter.value.end_date,
      user_id: memberFilter.value.user_id.trim(),
      address: memberFilter.value.address.trim(),
    });
    if (res.Success === 'Y' || Array.isArray(res.rows)) {
      memberRows.value = res.rows || [];
    } else {
      setMessage('error', res.ErrorMessage || '查詢會員進出紀錄失敗');
    }
  } catch (err) {
    setMessage('error', err.message || '查詢發生例外');
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock() {
  useMock.value = setReportUseMock(!useMock.value);
  setMessage(
    'success',
    useMock.value
      ? '已切換為 Mock 模式（使用本地假資料與模擬報表下載）'
      : '已切換為真實 API 模式（連接 /Yahoo/rest/Report）'
  );
  await loadDownloadFiles();
  if (activeTab.value === 'websign') {
    await loadWebSign();
  } else {
    await loadBossMember();
  }
}

async function handleResetMock() {
  resetReportMockData();
  lastExportUrl.value = '';
  manualFilename.value = './download/WebSign/WebSign_20261214090000.xlsx';
  setMessage('success', '已重設報表 Mock 測試資料與可下載檔案清單');
  await loadDownloadFiles();
  await loadWebSign();
  await loadBossMember();
}

onMounted(async () => {
  await loadDownloadFiles();
  await loadWebSign();
  await loadBossMember();
});
</script>

<template>
  <div class="report-dashboard">
    <header class="header">
      <div>
        <h1>營運報表與廠商工時簽核 Dashboard</h1>
        <p class="sub">對應 `/Yahoo/rest/Report`（`genWebSignExcel`、`download`、`WebSignService`、`getBossMember`）</p>
      </div>
      <div class="header-actions">
        <label class="mock-switch">
          <input type="checkbox" :checked="useMock" @change="handleToggleMock" />
          <span>{{ useMock ? 'Mock 模式：ON' : 'Mock 模式：OFF（真實 API）' }}</span>
        </label>
        <button v-if="useMock" class="btn btn-ghost" @click="handleResetMock">重設 Mock</button>
      </div>
    </header>

    <div v-if="feedback.text" :class="['alert', `alert-${feedback.type}`]">
      {{ feedback.text }}
    </div>

    <nav class="tabs">
      <button
        :class="['tab', { active: activeTab === 'websign' }]"
        @click="activeTab = 'websign'"
      >
        廠商工時明細與簽核（WebSign）
      </button>
      <button
        :class="['tab', { active: activeTab === 'bossmember' }]"
        @click="activeTab = 'bossmember'"
      >
        貴賓會員進出紀錄（BossMember）
      </button>
    </nav>

    <!-- 分頁一：廠商工時明細與簽核 -->
    <template v-if="activeTab === 'websign'">
      <section class="stats">
        <div class="stat-card">
          <span>篩選筆數</span>
          <strong>{{ signStats.total }}</strong>
        </div>
        <div class="stat-card">
          <span>已完成簽退</span>
          <strong>{{ signStats.completed }}</strong>
        </div>
        <div class="stat-card">
          <span>執勤中（未簽退）</span>
          <strong class="warn">{{ signStats.working }}</strong>
        </div>
        <div class="stat-card">
          <span>累計總工時</span>
          <strong class="accent">{{ signStats.totalHoursFormatted }}</strong>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h3>查詢與匯出廠商工時明細表</h3>
          <div class="row-flex">
            <label class="inline-field">
              登入身分模擬
              <select v-model="loginRole" @change="loadWebSign">
                <option value="beyondplaza">beyondplaza（管理端可查全廠商）</option>
                <option value="C001">C001（限定單一廠商）</option>
                <option value="C002">C002（限定單一廠商）</option>
              </select>
            </label>
          </div>
        </div>

        <div class="row-flex mt-10">
          <input
            v-model="signFilter.search_cno"
            type="text"
            placeholder="廠商代號 search_cno（如 C001）"
            :disabled="loginRole !== 'beyondplaza'"
          />
          <input
            v-model="signFilter.sale_s_date"
            type="month"
            placeholder="月份（YYYY-MM）"
          />
          <button class="btn btn-secondary" :disabled="loading" @click="loadWebSign">
            {{ loading ? '查詢中...' : '查詢工時' }}
          </button>
          <button class="btn btn-primary" :disabled="exporting" @click="handleExportWebSignExcel">
            {{ exporting ? '產生報表中...' : '產生 Excel（genWebSignExcel）' }}
          </button>
        </div>

        <p v-if="lastExportUrl" class="export-hint">
          最近產生檔案路徑：<code>{{ lastExportUrl }}</code>
        </p>
      </section>

      <!-- 獨立 Download UI 區塊：對應 @RequestMapping("/download")?filename=... -->
      <section class="panel download-panel">
        <div class="panel-head">
          <h3>報表檔案下載中心（GET /Yahoo/rest/Report/download）</h3>
          <span class="sub">支援指定 `filename` 路徑下載或點選已產生檔案下載</span>
        </div>

        <div class="row-flex mt-10">
          <input
            v-model="manualFilename"
            type="text"
            placeholder="輸入檔案路徑 filename（例如 ./download/WebSign/WebSign_20261214090000.xlsx）"
            class="grow"
          />
          <button class="btn btn-success" :disabled="downloading" @click="handleDownloadByFilename()">
            {{ downloading ? '下載中...' : '下載檔案' }}
          </button>
          <a
            v-if="manualFilename.trim()"
            class="btn btn-ghost link-btn"
            :href="buildReportDownloadUrl(manualFilename.trim())"
            target="_blank"
            rel="noopener"
          >
            直連 URL
          </a>
        </div>

        <div v-if="downloadFiles.length > 0" class="file-list mt-10">
          <div v-for="file in downloadFiles" :key="file.filename" class="file-item">
            <div class="file-meta">
              <strong>{{ file.displayName }}</strong>
              <span class="file-path">{{ file.filename }}</span>
              <span class="file-sub">{{ file.category }} · {{ file.createdAt }} · {{ file.sizeText }}</span>
            </div>
            <div class="row-flex">
              <button class="btn btn-ghost btn-sm" @click="manualFilename = file.filename">帶入路徑</button>
              <button class="btn btn-primary btn-sm" :disabled="downloading" @click="handleDownloadByFilename(file.filename)">
                下載
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="panel">
        <h3>快速模擬簽到 / 簽退（sign2My）</h3>
        <div class="row-flex">
          <input v-model="dutyForm.c_no" type="text" placeholder="廠商代號 (c_no)" class="w-32" />
          <input v-model="dutyForm.access_id" type="text" placeholder="人員帳號 (access_id)" class="w-40" />
          <input v-model="dutyForm.serviceEndTime" type="time" class="w-32" />
          <button class="btn btn-success" @click="handleDutyAction('2')">執行簽到 (duty=2)</button>
          <button class="btn btn-warning" @click="handleDutyAction('3')">執行簽退 (duty=3)</button>
        </div>
      </section>

      <section class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>廠商代號</th>
              <th>廠商名稱</th>
              <th>人員帳號</th>
              <th>人員姓名</th>
              <th>簽到時間</th>
              <th>簽退時間</th>
              <th>累計工時</th>
              <th>歸屬月份</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="signRows.length === 0">
              <td colspan="9" class="center">查無符合條件的廠商簽核紀錄</td>
            </tr>
            <tr v-for="row in signRows" :key="row.id">
              <td>{{ row.id }}</td>
              <td><code>{{ row.Company }}</code></td>
              <td>{{ row.CompanyName }}</td>
              <td>{{ row.access_id }}</td>
              <td>{{ row.access_name }}</td>
              <td>{{ row.SignInTime }}</td>
              <td>
                <span v-if="row.SignOutTime">{{ row.SignOutTime }}</span>
                <span v-else class="pill pill-working">執勤中</span>
              </td>
              <td class="num">{{ row.TotHours }} 時 {{ row.TotMinutes }} 分</td>
              <td>{{ row.saleSDate }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>

    <!-- 分頁二：貴賓會員進出紀錄 -->
    <template v-else>
      <section class="stats">
        <div class="stat-card">
          <span>查詢紀錄筆數</span>
          <strong>{{ memberStats.total }}</strong>
        </div>
        <div class="stat-card">
          <span>VIP / 黑卡人數</span>
          <strong class="accent">{{ memberStats.vipCount }}</strong>
        </div>
        <div class="stat-card">
          <span>平均年齡</span>
          <strong>{{ memberStats.avgAge }} 歲</strong>
        </div>
      </section>

      <section class="panel">
        <h3>跨庫會員掃碼紀錄查詢（PermissionDB + Oracle ERP LPK_FILE）</h3>
        <div class="row-flex">
          <input v-model="memberFilter.from_date" type="date" />
          <span>至</span>
          <input v-model="memberFilter.end_date" type="date" />
          <input v-model="memberFilter.user_id" type="text" placeholder="會員編號 user_id" />
          <input v-model="memberFilter.address" type="text" placeholder="地址關鍵字（lpk15）" class="grow" />
          <button class="btn btn-primary" :disabled="loading" @click="loadBossMember">
            {{ loading ? '查詢中...' : '查詢紀錄' }}
          </button>
        </div>
      </section>

      <section class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>掃碼時間（scan_date）</th>
              <th>會員編號（user_id）</th>
              <th>姓名（lpk04）</th>
              <th>聯絡電話（lpk06）</th>
              <th>會員等級（lpk18）</th>
              <th>年齡</th>
              <th>通訊地址（lpk15）</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="memberRows.length === 0">
              <td colspan="7" class="center">查無符合條件的會員紀錄</td>
            </tr>
            <tr v-for="(m, idx) in memberRows" :key="`${m.user_id}-${idx}`">
              <td>{{ m.scan_date }}</td>
              <td><code>{{ m.user_id }}</code></td>
              <td>{{ m.lpk04 || m.user_name }}</td>
              <td>{{ m.lpk06 || '-' }}</td>
              <td><span class="pill">{{ m.lpk18 || '一般會員' }}</span></td>
              <td class="num">{{ m.age }}</td>
              <td>{{ m.lpk15 || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
  </div>
</template>

<style scoped>
.report-dashboard {
  max-width: 1280px;
  margin: 0 auto;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1f2937;
}
.header, .panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.header { margin-bottom: 16px; }
.sub { margin: 4px 0 0; color: #6b7280; font-size: 13px; }
.header-actions, .row-flex {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.mt-10 { margin-top: 10px; }
.inline-field { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; }
.mock-switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  background: #f9fafb;
  font-size: 13px;
  cursor: pointer;
}
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 14px;
}
.alert-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.alert-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.tabs {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 16px;
}
.tab {
  padding: 8px 14px;
  border: 1px solid transparent;
  border-bottom: none;
  background: none;
  cursor: pointer;
  font-size: 14px;
  color: #6b7280;
  border-radius: 6px 6px 0 0;
}
.tab.active {
  color: #1d4ed8;
  font-weight: 600;
  background: #eff6ff;
  border-color: #dbeafe;
}
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.stat-card {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px 14px;
}
.stat-card span { display: block; font-size: 12px; color: #6b7280; }
.stat-card strong { display: block; font-size: 20px; margin-top: 4px; }
.stat-card strong.accent { color: #2563eb; }
.stat-card strong.warn { color: #d97706; }
.panel {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 14px 16px;
  margin-bottom: 14px;
  background: #fff;
}
.download-panel {
  border-left: 4px solid #059669;
}
.panel h3 { margin: 0 0 8px; font-size: 15px; }
.panel-head h3 { margin: 0; }
.export-hint { margin: 8px 0 0; font-size: 12px; color: #4b5563; }
.file-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.file-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px 12px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
}
.file-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.file-path {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  color: #374151;
}
.file-sub {
  font-size: 12px;
  color: #6b7280;
}
input, select {
  padding: 6px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
}
.w-32 { width: 128px; }
.w-40 { width: 160px; }
.grow { flex: 1; min-width: 180px; }
.table-wrap { overflow-x: auto; border: 1px solid #e5e7eb; border-radius: 8px; background: #fff; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { padding: 9px 10px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap; }
th { background: #f9fafb; font-weight: 600; }
td.num { text-align: right; }
td.center { text-align: center; padding: 20px; }
.pill { padding: 2px 8px; border-radius: 999px; background: #e5e7eb; font-size: 12px; }
.pill-working { background: #fef3c7; color: #92400e; }
.btn {
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
  font-size: 13px;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
}
.btn-sm { padding: 4px 10px; font-size: 12px; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #4b5563; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-warning { background: #d97706; color: #fff; }
.btn-ghost { background: #fff; color: #374151; border-color: #d1d5db; }
</style>