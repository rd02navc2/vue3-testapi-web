<template>
  <div class="door-control-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>DoorControl 門禁解禁管理 Dashboard</h1>
        <p class="dash-sub">完整串接 3 支 /DoorControl API、Mock 開關與本地假資料</p>
      </div>

      <div class="mock-box">
        <span :class="['mode-tag', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式（本地假資料）' : 'LIVE 模式（後端 API）' }}
        </span>
        <label class="switch-label">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleToggleMock($event.target.checked)"
          />
          <span class="switch-track"></span>
          <span class="switch-text">Mock 開關</span>
        </label>
      </div>
    </header>

    <div v-if="banner.text" :class="['banner', `is-${banner.type}`]">
      <span>{{ banner.text }}</span>
      <button class="banner-x" @click="banner.text = ''">✕</button>
    </div>

    <!-- 查詢與新增門禁解禁資料 (POST /DoorControl/getUnlimitData & POST /DoorControl/insertUnlimitData) -->
    <section class="panel">
      <div class="panel-head">
        <h2>門禁解禁資料操作 (getUnlimitData / insertUnlimitData / deleteUnlimitData)</h2>
        <span class="badge">共 {{ rows.length }} 筆</span>
      </div>

      <div class="form-grid">
        <div class="field">
          <label for="cardIdInput">卡號 / 人員代號 (card_id)</label>
          <input
            id="cardIdInput"
            type="text"
            v-model.trim="form.card_id"
            placeholder="例如 U10004"
          />
        </div>

        <div class="field">
          <label for="userNameInput">人員姓名（Mock 新增備註用）</label>
          <input
            id="userNameInput"
            type="text"
            v-model.trim="form.user_name"
            placeholder="例如 黃小芳"
          />
        </div>

        <div class="btn-row">
          <button class="btn btn-primary" :disabled="loading" @click="loadUnlimitData">
            {{ loading ? '處理中...' : '查詢清單 (getUnlimitData)' }}
          </button>
          <button class="btn btn-success" :disabled="loading" @click="onInsert">
            新增解禁 (insertUnlimitData)
          </button>
          <button
            class="btn btn-danger"
            :disabled="loading || !form.card_id"
            @click="onDelete(form.card_id)"
          >
            刪除解禁 (deleteUnlimitData)
          </button>
        </div>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>使用者代號 (user_id)</th>
              <th>使用者名稱 (user_name)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="rows.length === 0">
              <td colspan="3" class="empty-td">無門禁解禁資料</td>
            </tr>
            <tr v-for="(item, idx) in rows" :key="`dc-${item.user_id}-${idx}`">
              <td><span class="mono">{{ item.user_id }}</span></td>
              <td>{{ item.user_name || '-' }}</td>
              <td>
                <button
                  class="btn-xs btn-del"
                  :disabled="loading"
                  @click="onDelete(item.user_id)"
                >
                  刪除 (deleteUnlimitData)
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  getUnlimitData,
  insertUnlimitData,
  deleteUnlimitData,
} from '../api/doorControlApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const rows = ref([]);

const form = reactive({
  card_id: '',
  user_name: '',
});

function showBanner(type, text) {
  banner.value = { type, text };
}

async function loadUnlimitData() {
  loading.value = true;
  banner.value.text = '';
  try {
    const res = await getUnlimitData({ card_id: form.card_id });
    if (res?.Success === 'Y') {
      rows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showBanner('error', res?.ErrorMessage || '查詢門禁解禁資料失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '查詢門禁解禁資料發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function onInsert() {
  loading.value = true;
  try {
    const res = await insertUnlimitData({
      card_id: form.card_id,
      user_name: form.user_name,
    });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || `已新增門禁解禁資料：${res.user_id || form.card_id}`);
      form.card_id = '';
      form.user_name = '';
      await loadUnlimitData();
    } else {
      showBanner('error', res?.ErrorMessage || '新增門禁解禁資料失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '新增門禁解禁資料發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function onDelete(targetCardId) {
  const id = String(targetCardId || '').trim();
  if (!id) return;
  loading.value = true;
  try {
    const res = await deleteUnlimitData({ card_id: id });
    if (res?.Success === 'Y') {
      showBanner('success', res.Message || `已刪除門禁解禁資料：${res.user_id || id}`);
      await loadUnlimitData();
    } else {
      showBanner('error', res?.ErrorMessage || '刪除門禁解禁資料失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '刪除門禁解禁資料發生錯誤');
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadUnlimitData();
}

onMounted(() => {
  loadUnlimitData();
});
</script>

<style scoped>
.door-control-dashboard-view {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dash-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.dash-header h1 {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
}

.dash-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-tag {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}

.mode-tag.is-mock { background: #fef3c7; color: #92400e; }
.mode-tag.is-live { background: #dcfce7; color: #166534; }

.switch-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.switch-label input { display: none; }

.switch-track {
  position: relative;
  width: 38px;
  height: 20px;
  background: #cbd5e1;
  border-radius: 999px;
  transition: 0.2s;
}

.switch-track::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  transition: 0.2s;
}

.switch-label input:checked + .switch-track { background: #2563eb; }
.switch-label input:checked + .switch-track::after { transform: translateX(18px); }
.switch-text { font-size: 13px; font-weight: 600; }

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 600;
}

.banner.is-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
.banner.is-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.banner.is-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

.banner-x {
  background: none;
  border: none;
  cursor: pointer;
  color: inherit;
}

.panel {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.badge {
  font-size: 12px;
  font-weight: 600;
  background: #f3f4f6;
  color: #374151;
  padding: 4px 10px;
  border-radius: 999px;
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
  gap: 6px;
}

.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.field input {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.btn-row {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.mt-12 { margin-top: 12px; }

.btn {
  height: 34px;
  padding: 0 12px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }

.btn-xs {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-del { background: #dc2626; color: #fff; }

.table-wrap { overflow-x: auto; }

.tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.tbl th,
.tbl td {
  padding: 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  vertical-align: middle;
}

.tbl th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}

.empty-td {
  text-align: center !important;
  padding: 20px !important;
  color: #6b7280;
}
</style>