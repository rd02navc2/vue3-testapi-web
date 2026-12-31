<template>
  <div class="bi-set-dashboard">
    <header class="topbar">
      <div>
        <h1>同期比對日設定 Dashboard</h1>
        <p class="sub">完整對應 BISetController：getAllContrast / getContrastByYM / saveContrast</p>
      </div>
      <label class="mock-switch">
        <input
          type="checkbox"
          :checked="useMock"
          @change="handleToggleMock($event.target.checked)"
        />
        <span>Mock 模式：<strong>{{ useMock ? 'ON' : 'OFF' }}</strong></span>
      </label>
    </header>

    <section class="toolbar">
      <button class="btn" :disabled="loading.all" @click="fetchAllContrast">
        {{ loading.all ? '載入年月中...' : '重新載入年月 (getAllContrast)' }}
      </button>

      <label class="ym-picker">
        <span>年月 (ym)</span>
        <select v-model="selectedYM" @change="fetchContrastByYM">
          <option v-for="m in monthOptions" :key="m" :value="m">{{ m }}</option>
        </select>
      </label>

      <button class="btn primary" :disabled="loading.byYM || !selectedYM" @click="fetchContrastByYM">
        {{ loading.byYM ? '查詢中...' : '查詢明細 (getContrastByYM)' }}
      </button>

      <button class="btn success" :disabled="loading.save || rows.length === 0" @click="handleSaveContrast">
        {{ loading.save ? '儲存中...' : '批次儲存 (saveContrast)' }}
      </button>
    </section>

    <div v-if="statusMessage" :class="['alert', statusType]">
      {{ statusMessage }}
    </div>

    <section class="table-card">
      <table v-if="rows.length > 0" class="contrast-table">
        <thead>
          <tr>
            <th>報表日期</th>
            <th>報表星期</th>
            <th>同期比對日期</th>
            <th>同期星期</th>
            <th>異動人員</th>
            <th>異動時間</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in rows" :key="row.report_date || idx">
            <td class="mono">{{ row.report_date }}</td>
            <td>{{ row.report_week || '-' }}</td>
            <td>
              <input v-model="row.contrast_date" type="date" class="date-input" />
            </td>
            <td>{{ row.contrast_week || '-' }}</td>
            <td>{{ row.access_id || '-' }}</td>
            <td class="mono">{{ row.access_date || '-' }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty">目前無比對日資料，請先查詢年月。</p>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import {
  getAllContrast,
  getBiSetMockEnabled,
  getContrastByYM,
  saveContrast,
  setBiSetMockEnabled,
} from '../api/biSetApi.js';

const useMock = ref(getBiSetMockEnabled());
const monthOptions = ref([]);
const selectedYM = ref('');
const rows = ref([]);
const statusMessage = ref('');
const statusType = ref('info');

const loading = reactive({
  all: false,
  byYM: false,
  save: false,
});

function setStatus(type, msg) {
  statusType.value = type;
  statusMessage.value = msg;
}

function handleToggleMock(checked) {
  useMock.value = setBiSetMockEnabled(checked);
  setStatus('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  fetchAllContrast();
}

async function fetchAllContrast() {
  loading.all = true;
  try {
    const res = await getAllContrast({}, { useMock: useMock.value });
    if (res?.Success === 'Y') {
      const list = (res.rows || []).map((r) => r.report_ym).filter(Boolean);
      monthOptions.value = list;
      if (!selectedYM.value && list.length > 0) {
        selectedYM.value = list[0];
      }
      if (selectedYM.value) {
        await fetchContrastByYM();
      }
    } else {
      setStatus('error', res?.ErrorMessage || '取得年月清單失敗');
    }
  } catch (err) {
    setStatus('error', err?.message || '呼叫 getAllContrast 失敗');
  } finally {
    loading.all = false;
  }
}

async function fetchContrastByYM() {
  if (!selectedYM.value) return;
  loading.byYM = true;
  try {
    const res = await getContrastByYM(selectedYM.value, {}, { useMock: useMock.value });
    if (res?.Success === 'Y') {
      rows.value = Array.isArray(res.rows) ? res.rows : [];
      setStatus('success', `已載入 ${selectedYM.value} 共 ${rows.value.length} 筆比對日設定`);
    } else {
      rows.value = [];
      setStatus('error', res?.ErrorMessage || '查詢比對日失敗');
    }
  } catch (err) {
    setStatus('error', err?.message || '呼叫 getContrastByYM 失敗');
  } finally {
    loading.byYM = false;
  }
}

async function handleSaveContrast() {
  if (rows.value.length === 0) return;
  loading.save = true;
  try {
    const payload = rows.value.map((r) => ({
      report_date: r.report_date,
      contrast_date: r.contrast_date,
    }));
    const res = await saveContrast(payload, { ym: selectedYM.value }, { useMock: useMock.value });
    if (res?.Success === 'Y') {
      setStatus('success', `已儲存 ${selectedYM.value} 共 ${payload.length} 筆比對日設定`);
      await fetchContrastByYM();
    } else {
      setStatus('error', res?.ErrorMessage || '儲存比對日失敗');
    }
  } catch (err) {
    setStatus('error', err?.message || '呼叫 saveContrast 失敗');
  } finally {
    loading.save = false;
  }
}

onMounted(() => {
  fetchAllContrast();
});
</script>

<style scoped>
.bi-set-dashboard { padding: 20px; font-family: system-ui, sans-serif; color: #1f2937; }
.topbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
.sub { margin: 4px 0 0; color: #6b7280; font-size: 13px; }
.mock-switch { display: flex; align-items: center; gap: 8px; background: #f3f4f6; padding: 8px 12px; border-radius: 8px; cursor: pointer; }
.toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; background: #f9fafb; border: 1px solid #e5e7eb; padding: 12px; border-radius: 8px; margin-bottom: 14px; }
.ym-picker { display: flex; align-items: center; gap: 6px; font-size: 13px; }
.ym-picker select, .date-input { padding: 6px 8px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; }
.alert { padding: 10px 12px; border-radius: 6px; margin-bottom: 14px; font-size: 13px; }
.alert.info { background: #eff6ff; color: #1d4ed8; }
.alert.success { background: #ecfdf5; color: #047857; }
.alert.error { background: #fef2f2; color: #b91c1c; }
.table-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; background: #fff; }
.contrast-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.contrast-table th, .contrast-table td { border-bottom: 1px solid #e5e7eb; padding: 8px; text-align: left; }
.mono { font-family: monospace; }
.empty { color: #6b7280; font-size: 13px; }
.btn { padding: 7px 12px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; cursor: pointer; }
.btn.primary { background: #2563eb; border-color: #2563eb; color: #fff; }
.btn.success { background: #059669; border-color: #059669; color: #fff; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>