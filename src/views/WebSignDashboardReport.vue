<!-- src/views/WebSignDashboard.vue -->
<template>
  <div class="websign-dashboard">
    <header class="topbar">
      <div>
        <h1>WebSign 線上簽到退 Dashboard</h1>
        <p class="subtitle">對應 /Report/rest/WebSign（getSignData、sign）</p>
      </div>
      <label class="mock-toggle">
        <input type="checkbox" v-model="useMock" @change="onToggleMock" />
        <span>Mock 模式（{{ useMock ? '開啟' : '關閉' }}）</span>
      </label>
    </header>

    <section v-if="banner.message" :class="['banner', `banner--${banner.type}`]">
      <span>{{ banner.message }}</span>
      <button type="button" @click="banner.message = ''">關閉</button>
    </section>

    <section class="panel">
      <h2>線上簽到 / 簽退</h2>
      <div class="sign-actions">
        <select v-model="duty" :disabled="loadingSign">
          <option value="2">2 - 上班簽到</option>
          <option value="3">3 - 下班簽退</option>
        </select>
        <button type="button" class="btn btn--primary" :disabled="loadingSign" @click="handleSign">
          {{ loadingSign ? '處理中...' : '執行簽到退' }}
        </button>
        <button type="button" class="btn" :disabled="loadingList" @click="fetchSignData(pagination.page)">
          重新整理紀錄
        </button>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <h2>簽到退紀錄</h2>
        <div class="pager-controls">
          <label>
            每頁筆數：
            <select v-model.number="pagination.rows" @change="fetchSignData(1)">
              <option :value="5">5</option>
              <option :value="10">10</option>
              <option :value="20">20</option>
            </select>
          </label>
          <span>第 {{ pagination.page }} / {{ pagination.total || 1 }} 頁（共 {{ pagination.records }} 筆）</span>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>打卡時間 (LogTime)</th>
              <th>類別 (WSName)</th>
              <th>來源 IP (LogIP)</th>
              <th>帳號 (LoginId)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loadingList">
              <td colspan="4" class="empty">載入中...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="4" class="empty">查無簽到退紀錄</td>
            </tr>
            <tr v-for="(item, idx) in rows" :key="`${item.LogTime}-${item.LoginId}-${idx}`">
              <td>{{ item.LogTime }}</td>
              <td>
                <span :class="['badge', item.WSName === '上班' ? 'badge--in' : 'badge--out']">
                  {{ item.WSName }}
                </span>
              </td>
              <td>{{ item.LogIP }}</td>
              <td>{{ item.LoginId }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pagination">
        <button
          type="button"
          class="btn"
          :disabled="loadingList || pagination.page <= 1"
          @click="fetchSignData(pagination.page - 1)"
        >
          上一頁
        </button>
        <button
          type="button"
          class="btn"
          :disabled="loadingList || pagination.page >= (pagination.total || 1)"
          @click="fetchSignData(pagination.page + 1)"
        >
          下一頁
        </button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { getSignData, getUseMock, setUseMock, sign } from '../api/webSignApiReport.js';

const useMock = ref(getUseMock());
const duty = ref('2');
const loadingSign = ref(false);
const loadingList = ref(false);
const rows = ref([]);

const pagination = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0
});

const banner = reactive({
  type: 'info',
  message: ''
});

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  fetchSignData(1);
}

async function fetchSignData(targetPage = 1) {
  loadingList.value = true;
  try {
    const res = await getSignData({
      page: targetPage,
      rows: pagination.rows
    });
    if (res.Success === 'Y') {
      rows.value = Array.isArray(res.rows) ? res.rows : [];
      pagination.page = Number(res.page) || targetPage;
      pagination.total = Math.max(1, Number(res.total) || 1);
      pagination.records = Number(res.records) || rows.value.length;
    } else {
      rows.value = [];
      showBanner('error', res.ErrorMessage || '查詢簽到資料失敗');
    }
  } catch (err) {
    rows.value = [];
    showBanner('error', err.message || '查詢簽到資料發生例外');
  } finally {
    loadingList.value = false;
  }
}

async function handleSign() {
  loadingSign.value = true;
  try {
    const res = await sign({
      search_duty: duty.value,
      loginId: 'davidchung'
    });
    if (res.Success === 'Y') {
      showBanner('success', `線上${duty.value === '2' ? '簽到' : '簽退'}成功`);
      await fetchSignData(1);
    } else {
      showBanner('error', res.ErrorMessage || '簽到退失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '簽到退發生例外');
  } finally {
    loadingSign.value = false;
  }
}

onMounted(() => {
  fetchSignData(1);
});
</script>

<style scoped>
.websign-dashboard {
  max-width: 1040px;
  margin: 0 auto;
  padding: 24px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1f2937;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.topbar h1 {
  margin: 0;
  font-size: 22px;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #f9fafb;
  font-size: 14px;
  cursor: pointer;
}

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 14px;
}

.banner--info {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e40af;
}

.banner--success {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
}

.banner--error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 18px;
  margin-bottom: 18px;
}

.panel h2 {
  margin: 0 0 12px;
  font-size: 16px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 12px;
}

.panel-header h2 {
  margin: 0;
}

.sign-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.pager-controls {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 13px;
  color: #4b5563;
}

select,
.btn {
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
  background: #ffffff;
  cursor: pointer;
}

.btn--primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

th,
td {
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}

th {
  background: #f9fafb;
  font-weight: 600;
}

.empty {
  text-align: center;
  color: #6b7280;
  padding: 24px;
}

.badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.badge--in {
  background: #dcfce7;
  color: #166534;
}

.badge--out {
  background: #fef3c7;
  color: #92400e;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
}
</style>