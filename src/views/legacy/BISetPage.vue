<template>
  <div class="bi-set-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>業績對比日設定管理 (BISet)</h2>
          <p class="sub">查詢、調整與批次儲存各報表日期對應之同期對比日 (BI_CONTRAST_DAY)</p>
        </div>
      </header>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <section class="card">
        <h3>查詢條件與快速操作</h3>
        <div class="toolbar">
          <div class="field">
            <label>已建檔年月清單</label>
            <select v-model="selectedYM" @change="onSelectYM">
              <option value="">-- 請選擇年月 --</option>
              <option v-for="ym in ymOptions" :key="ym" :value="ym">
                {{ ym }}
              </option>
            </select>
          </div>

          <div class="field">
            <label>指定查詢年月 (ym, YYYY-MM) *</label>
            <input
              v-model="queryYM"
              type="month"
              @keyup.enter="handleSearch"
            />
          </div>

          <div class="actions">
            <button type="button" class="btn btn-primary" :disabled="loading" @click="handleSearch">
              {{ loading ? '查詢中...' : '查詢對比日' }}
            </button>
            <button
              type="button"
              class="btn btn-outline"
              :disabled="loading || rows.length === 0"
              @click="applyLastYearSameDate"
            >
              全列套用去年同日
            </button>
            <button
              type="button"
              class="btn btn-success"
              :disabled="saving || dirtyCount === 0"
              @click="handleSave"
            >
              {{ saving ? '儲存中...' : `儲存變更 (${dirtyCount})` }}
            </button>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <h3>對比日明細列表（共 {{ rows.length }} 筆）</h3>
          <span v-if="dirtyCount > 0" class="dirty-badge">有 {{ dirtyCount }} 筆未儲存修改</span>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>報表日期 (report_date)</th>
                <th>報表星期</th>
                <th>對比日期 (contrast_date)</th>
                <th>對比星期</th>
                <th>異動人員</th>
                <th>異動時間</th>
                <th>狀態</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="7" class="empty-td">資料載入中...</td>
              </tr>
              <tr v-else-if="rows.length === 0">
                <td colspan="7" class="empty-td">查無對比日資料，請選擇或輸入年月後查詢</td>
              </tr>
              <tr
                v-for="item in rows"
                :key="item.report_date"
                :class="{ 'row-dirty': item._dirty }"
              >
                <td class="mono">{{ item.report_date }}</td>
                <td>{{ item.report_week || calcWeekLabel(item.report_date) }}</td>
                <td>
                  <input
                    v-model="item.contrast_date"
                    type="date"
                    class="date-input"
                    @change="markDirty(item)"
                  />
                </td>
                <td>{{ calcWeekLabel(item.contrast_date) }}</td>
                <td>{{ item.access_id || '-' }}</td>
                <td class="mono">{{ item.access_date || '-' }}</td>
                <td>
                  <span :class="['status-pill', item._dirty ? 'pill-dirty' : 'pill-clean']">
                    {{ item._dirty ? '已修改' : '已同步' }}
                  </span>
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
import { ref, reactive, computed, onMounted } from 'vue';
import { biSetApi } from '@/api/biSetApi';

const WEEK_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

function calcWeekLabel(dateStr) {
  if (!dateStr) return '-';
  const parts = String(dateStr).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '-';
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(d.getTime())) return '-';
  return WEEK_NAMES[d.getDay()];
}

function shiftOneYear(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const d = new Date(parts[0] - 1, parts[1] - 1, parts[2]);
  const yyyy = String(d.getFullYear());
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

const currentYM = new Date().toISOString().slice(0, 7);

const ymOptions = ref([]);
const selectedYM = ref('');
const queryYM = ref(currentYM);

const rows = ref([]);
const loading = ref(false);
const saving = ref(false);
const feedback = reactive({ ok: true, msg: '' });

const dirtyCount = computed(() => rows.value.filter((r) => r._dirty).length);

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

function markDirty(item) {
  item._dirty = true;
}

async function loadYMList() {
  try {
    const res = await biSetApi.getAllContrast();
    const list = Array.isArray(res.rows) ? res.rows : [];
    const uniqueYMs = Array.from(
      new Set(
        list
          .map((r) => (r.report_ym ? String(r.report_ym).slice(0, 7) : ''))
          .filter(Boolean)
      )
    ).sort((a, b) => b.localeCompare(a));

    ymOptions.value = uniqueYMs;
    if (uniqueYMs.length > 0 && !queryYM.value) {
      queryYM.value = uniqueYMs[0];
      selectedYM.value = uniqueYMs[0];
    } else if (uniqueYMs.includes(queryYM.value)) {
      selectedYM.value = queryYM.value;
    }
  } catch (err) {
    setFeedback(false, `載入年月清單失敗：${err.message}`);
  }
}

function onSelectYM() {
  if (selectedYM.value) {
    queryYM.value = selectedYM.value;
    handleSearch();
  }
}

async function handleSearch() {
  const ym = (queryYM.value || '').trim();
  if (!ym) {
    setFeedback(false, '請選擇或輸入查詢年月 (ym)');
    return;
  }

  loading.value = true;
  setFeedback(true, '');

  try {
    const res = await biSetApi.getContrastByYM(ym);
    const list = Array.isArray(res.rows) ? res.rows : [];
    rows.value = list.map((r) => ({
      ...r,
      contrast_date: r.contrast_date ? String(r.contrast_date).slice(0, 10) : '',
      _dirty: false,
    }));
    setFeedback(true, `已載入 ${ym} 對比日共 ${rows.value.length} 筆`);
  } catch (err) {
    setFeedback(false, `查詢失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

function applyLastYearSameDate() {
  let updated = 0;
  for (const item of rows.value) {
    const nextDate = shiftOneYear(item.report_date);
    if (nextDate && item.contrast_date !== nextDate) {
      item.contrast_date = nextDate;
      item._dirty = true;
      updated += 1;
    }
  }
  if (updated > 0) {
    setFeedback(true, `已更新 ${updated} 筆去年同日資料，請按「儲存變更」寫入資料庫`);
  } else {
    setFeedback(true, '目前資料已為去年同日或無可更新日期');
  }
}

async function handleSave() {
  const changedRows = rows.value.filter((r) => r._dirty);
  if (changedRows.length === 0) return;

  const invalid = changedRows.find((r) => !r.contrast_date);
  if (invalid) {
    setFeedback(false, `報表日期 ${invalid.report_date} 的對比日期不可為空白`);
    return;
  }

  saving.value = true;
  setFeedback(true, '');

  try {
    const payloadData = changedRows.map((r) => ({
      report_date: r.report_date,
      contrast_date: r.contrast_date,
    }));

    await biSetApi.saveContrast(payloadData);
    setFeedback(true, `已成功儲存 ${changedRows.length} 筆對比日設定`);
    await handleSearch();
    await loadYMList();
  } catch (err) {
    setFeedback(false, `儲存失敗：${err.message}`);
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  await loadYMList();
  if (queryYM.value) {
    await handleSearch();
  }
});
</script>

<style scoped>
.bi-set-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1180px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.page-header {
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
.card h3 {
  margin: 0 0 14px;
  font-size: 16px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.card-head h3 {
  margin: 0;
}
.dirty-badge {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fde68a;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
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
  min-width: 190px;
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
  padding: 8px 10px;
  font-size: 13px;
  background: #fff;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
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
.row-dirty {
  background: #fffbeb;
}
.date-input {
  border: 1px solid #d1d5db;
  border-radius: 4px;
  padding: 5px 8px;
  font-size: 13px;
}
.status-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}
.pill-clean {
  background: #f3f4f6;
  color: #4b5563;
}
.pill-dirty {
  background: #fde68a;
  color: #92400e;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.empty-td {
  text-align: center !important;
  padding: 24px !important;
  color: #9ca3af;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 16px;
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