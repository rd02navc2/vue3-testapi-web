<template>
  <div class="ec-inv-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>EC 發票字軌號碼查詢 (InvoiceController)</h2>
          <p class="sub">查詢指定據點、機台與期別之發票字軌區間（POST /Surrounding/rest/ec/getInvoiceNO）</p>
        </div>
        <button type="button" class="btn btn-outline" @click="resetAll">
          清除查詢
        </button>
      </header>

      <div v-if="errorMsg" class="alert alert-err">
        {{ errorMsg }}
      </div>

      <section class="card">
        <form class="toolbar" @submit.prevent="handleQuery">
          <div class="field">
            <label>據點代號 (center) *</label>
            <input
              v-model.trim="form.center"
              type="text"
              required
              placeholder="例如：BY001"
            />
          </div>

          <div class="field">
            <label>機台代號 (posId) *</label>
            <input
              v-model.trim="form.posId"
              type="text"
              required
              placeholder="例如：EC01"
            />
          </div>

          <div class="field">
            <label>發票期別／年月 (month) *</label>
            <input
              v-model.trim="form.month"
              type="text"
              required
              placeholder="例如：202612"
            />
          </div>

          <div class="actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '查詢中...' : '取得發票號碼' }}
            </button>
          </div>
        </form>

        <div v-if="result" class="mt-16">
          <div class="status-bar">
            <span class="badge badge-ok">作業完成 ({{ result.code || '0000' }})</span>
            <span class="status-msg">{{ result.message || '取得成功' }}</span>
            <span class="mono">期別 (oom02)：{{ result.oom02 || form.month || '-' }}</span>
          </div>

          <div class="two-col mt-12">
            <div class="sub-card">
              <h3 class="section-title">發票字軌 A 組</h3>
              <dl class="kv-list">
                <div>
                  <dt>字軌 (oom07a)</dt>
                  <dd class="mono">{{ result.oom07a || '-' }}</dd>
                </div>
                <div>
                  <dt>起號 (oom071a)</dt>
                  <dd class="mono">{{ result.oom071a || '-' }}</dd>
                </div>
                <div>
                  <dt>迄號 (oom081a)</dt>
                  <dd class="mono">{{ result.oom081a || '-' }}</dd>
                </div>
              </dl>
            </div>

            <div class="sub-card">
              <h3 class="section-title">發票字軌 B 組</h3>
              <dl class="kv-list">
                <div>
                  <dt>字軌 (oom07b)</dt>
                  <dd class="mono">{{ result.oom07b || '-' }}</dd>
                </div>
                <div>
                  <dt>起號 (oom071b)</dt>
                  <dd class="mono">{{ result.oom071b || '-' }}</dd>
                </div>
                <div>
                  <dt>迄號 (oom081b)</dt>
                  <dd class="mono">{{ result.oom081b || '-' }}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        <div class="table-wrap mt-16">
          <h3 class="section-title mb-8">近期查詢紀錄</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>據點</th>
                <th>機台</th>
                <th>期別</th>
                <th>字軌 A</th>
                <th>起號 A</th>
                <th>迄號 A</th>
                <th>字軌 B</th>
                <th>起號 B</th>
                <th>迄號 B</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="history.length === 0">
                <td colspan="10" class="empty-td">尚無查詢紀錄</td>
              </tr>
              <tr v-for="(item, idx) in history" :key="idx">
                <td class="mono">{{ item.time }}</td>
                <td class="mono">{{ item.center }}</td>
                <td class="mono">{{ item.posId }}</td>
                <td class="mono">{{ item.month }}</td>
                <td class="mono">{{ item.oom07a || '-' }}</td>
                <td class="mono">{{ item.oom071a || '-' }}</td>
                <td class="mono">{{ item.oom081a || '-' }}</td>
                <td class="mono">{{ item.oom07b || '-' }}</td>
                <td class="mono">{{ item.oom071b || '-' }}</td>
                <td class="mono">{{ item.oom081b || '-' }}</td>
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
import { ecInvoiceApi } from '@/api/ecInvoiceApi';

function getCurrentYYYYMM() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}${m}`;
}

const form = reactive({
  center: 'BY001',
  posId: 'EC01',
  month: getCurrentYYYYMM(),
});

const loading = ref(false);
const errorMsg = ref('');
const result = ref(null);
const history = ref([]);

function resetAll() {
  errorMsg.value = '';
  result.value = null;
  history.value = [];
}

async function handleQuery() {
  if (!form.center || !form.posId || !form.month) return;
  loading.value = true;
  errorMsg.value = '';

  const snapshot = {
    center: form.center,
    posId: form.posId,
    month: form.month,
  };

  try {
    const res = await ecInvoiceApi.getInvoiceNO(snapshot);
    result.value = res;
    history.value.unshift({
      time: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
      ...snapshot,
      oom07a: res?.oom07a,
      oom071a: res?.oom071a,
      oom081a: res?.oom081a,
      oom07b: res?.oom07b,
      oom071b: res?.oom071b,
      oom081b: res?.oom081b,
    });
  } catch (err) {
    result.value = null;
    errorMsg.value = `查詢發票號碼失敗：${err?.message || err}`;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.ec-inv-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1240px;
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
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 13px;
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
  min-width: 180px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.actions {
  display: flex;
  gap: 10px;
}
.status-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 13px;
}
.badge {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
}
.badge-ok {
  background: #d1fae5;
  color: #065f46;
}
.two-col {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 16px;
}
.sub-card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  background: #fcfcfd;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.kv-list {
  margin: 12px 0 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}
.kv-list dt {
  font-size: 11px;
  color: #6b7280;
  margin-bottom: 4px;
}
.kv-list dd {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}
.mb-8 {
  margin-bottom: 8px;
}
.mt-12 {
  margin-top: 12px;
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
  padding: 9px 10px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  white-space: nowrap;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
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
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>