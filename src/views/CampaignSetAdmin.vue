<template>
  <div class="campaign-page">
    <div class="card">
      <header class="page-header">
        <div>
          <h2>活動設定管理</h2>
          <p class="sub">設定行銷活動開放星期、每人每日/每月兌換上限與啟用狀態</p>
        </div>
        <button class="btn btn-primary" @click="openCreateModal">+ 新增活動設定</button>
      </header>

      <!-- 活動設定列表 -->
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>活動序號 (sno)</th>
              <th>活動名稱</th>
              <th>開放星期 (一～日)</th>
              <th>每日每人上限</th>
              <th>每月每人上限</th>
              <th>啟用狀態</th>
              <th>最後異動</th>
              <th style="width: 90px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="rows.length === 0">
              <td colspan="8" class="empty-td">尚無活動設定資料</td>
            </tr>
            <tr v-for="item in rows" :key="item.sno">
              <td><strong>{{ item.sno }}</strong></td>
              <td>{{ item.campaign_name }}</td>
              <td>
                <div class="week-pills">
                  <span
                    v-for="w in weekDays"
                    :key="w.key"
                    :class="['pill', item[w.key] === 'Y' ? 'pill-on' : 'pill-off']"
                  >
                    {{ w.short }}
                  </span>
                </div>
              </td>
              <td>
                <span v-if="item.is_unlimited_unit_today === 'Y'" class="tag-unlimited">無上限</span>
                <span v-else>{{ item.today_unit_max ?? 0 }} 份</span>
              </td>
              <td>
                <span v-if="item.is_unlimited_unit === 'Y'" class="tag-unlimited">無上限</span>
                <span v-else>{{ item.month_unit_max ?? 0 }} 份</span>
              </td>
              <td>
                <span :class="['status-dot', item.is_active === 'Y' ? 'active' : 'inactive']">
                  {{ item.is_active === 'Y' ? '啟用中' : '停用' }}
                </span>
              </td>
              <td class="meta-col">
                <div>{{ item.access_id || '-' }}</div>
                <small>{{ formatTimestamp(item.access_date) }}</small>
              </td>
              <td>
                <button class="link-btn" @click="openEditModal(item)">編輯</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分頁控制列 -->
      <div class="pagination-bar">
        <span>共 {{ pagination.records }} 筆，第 {{ pagination.page }} / {{ pagination.total }} 頁</span>
        <div class="page-btns">
          <button
            class="btn btn-ghost btn-sm"
            :disabled="pagination.page <= 1 || loading"
            @click="changePage(pagination.page - 1)"
          >
            上一頁
          </button>
          <button
            class="btn btn-ghost btn-sm"
            :disabled="pagination.page >= pagination.total || loading"
            @click="changePage(pagination.page + 1)"
          >
            下一頁
          </button>
        </div>
      </div>
    </div>

    <!-- 新增 / 編輯活動設定彈窗 -->
    <div v-if="modal.open" class="modal-mask">
      <div class="modal-box">
        <h3>{{ modal.status === 'I' ? '新增活動設定' : '編輯活動設定' }}</h3>

        <form @submit.prevent="handleSave">
          <div class="form-grid">
            <div class="form-group">
              <label>活動序號 (sno) *</label>
              <input
                v-model.trim="form.sno"
                type="text"
                required
                :disabled="modal.status === 'U'"
                placeholder="例如：CMP202601"
              />
            </div>

            <div class="form-group">
              <label>活動名稱 *</label>
              <input
                v-model.trim="form.campaign_name"
                type="text"
                required
                placeholder="例如：週年慶滿額贈禮"
              />
            </div>
          </div>

          <div class="form-group">
            <label>開放兌換星期</label>
            <div class="week-checks">
              <label v-for="w in weekDays" :key="w.key" class="check-item">
                <input v-model="form[w.key]" type="checkbox" />
                <span>{{ w.label }}</span>
              </label>
            </div>
          </div>

          <div class="limit-panel">
            <div class="limit-row">
              <label class="check-item">
                <input v-model="form.is_unlimited_unit_today" type="checkbox" />
                <span>每日每人無上限</span>
              </label>
              <div class="inline-input">
                <span>每日上限份數：</span>
                <input
                  v-model.number="form.today_unit_max"
                  type="number"
                  min="0"
                  :disabled="form.is_unlimited_unit_today"
                />
              </div>
            </div>

            <div class="limit-row">
              <label class="check-item">
                <input v-model="form.is_unlimited_unit" type="checkbox" />
                <span>每月每人無上限</span>
              </label>
              <div class="inline-input">
                <span>每月上限份數：</span>
                <input
                  v-model.number="form.month_unit_max"
                  type="number"
                  min="0"
                  :disabled="form.is_unlimited_unit"
                />
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="check-item">
              <input v-model="form.is_active" type="checkbox" />
              <span>啟用此活動</span>
            </label>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" @click="modal.open = false">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '儲存中...' : '儲存設定' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { campaignApi } from '@/api/campaignApi';

const weekDays = [
  { key: 'w_1', short: '一', label: '星期一' },
  { key: 'w_2', short: '二', label: '星期二' },
  { key: 'w_3', short: '三', label: '星期三' },
  { key: 'w_4', short: '四', label: '星期四' },
  { key: 'w_5', short: '五', label: '星期五' },
  { key: 'w_6', short: '六', label: '星期六' },
  { key: 'w_7', short: '日', label: '星期日' },
];

const loading = ref(false);
const rows = ref([]);
const pagination = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});

const modal = reactive({
  open: false,
  status: 'I', // 'I' 新增 | 'U' 修改
});

const form = reactive({
  sno: '',
  campaign_name: '',
  w_1: true,
  w_2: true,
  w_3: true,
  w_4: true,
  w_5: true,
  w_6: true,
  w_7: true,
  is_unlimited_unit_today: false,
  today_unit_max: 1,
  is_unlimited_unit: false,
  month_unit_max: 1,
  is_active: true,
});

onMounted(fetchList);

async function fetchList() {
  loading.value = true;
  try {
    const res = await campaignApi.getCampaignSet({
      page: pagination.page,
      rows: pagination.rows,
    });
    rows.value = res.rows || [];
    pagination.page = res.page || 1;
    pagination.total = res.total || 1;
    pagination.records = res.records || 0;
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

function changePage(newPage) {
  pagination.page = newPage;
  fetchList();
}

function openCreateModal() {
  modal.status = 'I';
  Object.assign(form, {
    sno: '',
    campaign_name: '',
    w_1: true,
    w_2: true,
    w_3: true,
    w_4: true,
    w_5: true,
    w_6: true,
    w_7: true,
    is_unlimited_unit_today: false,
    today_unit_max: 1,
    is_unlimited_unit: false,
    month_unit_max: 1,
    is_active: true,
  });
  modal.open = true;
}

async function openEditModal(item) {
  modal.status = 'U';
  loading.value = true;
  try {
    // 呼叫單筆查詢取得最新資料並合併列上完整屬性
    const detail = await campaignApi.getCampaignSetBySN(item.sno);
    const merged = { ...item, ...detail };
    Object.assign(form, {
      sno: merged.sno || '',
      campaign_name: merged.campaign_name || '',
      w_1: merged.w_1 === 'Y',
      w_2: merged.w_2 === 'Y',
      w_3: merged.w_3 === 'Y',
      w_4: merged.w_4 === 'Y',
      w_5: merged.w_5 === 'Y',
      w_6: merged.w_6 === 'Y',
      w_7: merged.w_7 === 'Y',
      is_unlimited_unit_today: merged.is_unlimited_unit_today === 'Y',
      today_unit_max: merged.today_unit_max ?? 0,
      is_unlimited_unit: merged.is_unlimited_unit === 'Y',
      month_unit_max: merged.month_unit_max ?? 0,
      is_active: merged.is_active === 'Y',
    });
    modal.open = true;
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

async function handleSave() {
  loading.value = true;
  try {
    const payload = {
      status: modal.status,
      sno: form.sno,
      campaign_name: form.campaign_name,
      w_1: form.w_1,
      w_2: form.w_2,
      w_3: form.w_3,
      w_4: form.w_4,
      w_5: form.w_5,
      w_6: form.w_6,
      w_7: form.w_7,
      is_unlimited_unit_today: form.is_unlimited_unit_today,
      today_unit_max: form.is_unlimited_unit_today ? '' : String(form.today_unit_max ?? 0),
      is_unlimited_unit: form.is_unlimited_unit,
      month_unit_max: form.is_unlimited_unit ? '' : String(form.month_unit_max ?? 0),
      is_active: form.is_active,
    };
    await campaignApi.saveCampaignSet(payload);
    alert('活動設定儲存成功');
    modal.open = false;
    await fetchList();
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

function formatTimestamp(ts) {
  if (!ts) return '';
  if (typeof ts === 'string') return ts;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('zh-TW');
}
</script>

<style scoped>
.campaign-page {
  padding: 24px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.card {
  max-width: 1180px;
  margin: 0 auto;
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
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
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.week-pills {
  display: flex;
  gap: 4px;
}
.pill {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
}
.pill-on {
  background: #dbeafe;
  color: #1d4ed8;
}
.pill-off {
  background: #f3f4f6;
  color: #9ca3af;
}
.tag-unlimited {
  background: #fef3c7;
  color: #92400e;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
}
.status-dot.active {
  color: #059669;
  font-weight: 600;
}
.status-dot.inactive {
  color: #9ca3af;
}
.meta-col small {
  color: #6b7280;
  font-size: 11px;
}
.pagination-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
  font-size: 13px;
  color: #4b5563;
}
.page-btns {
  display: flex;
  gap: 8px;
}
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}
.modal-box {
  background: #fff;
  width: 540px;
  max-width: 94vw;
  border-radius: 8px;
  padding: 24px;
}
.modal-box h3 {
  margin-top: 0;
}
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
}
.form-group label {
  font-size: 13px;
  font-weight: 600;
}
.form-group input[type="text"] {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
}
.week-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.check-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 400 !important;
  cursor: pointer;
}
.limit-panel {
  background: #f9fafb;
  padding: 12px;
  border-radius: 6px;
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.limit-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.inline-input {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.inline-input input {
  width: 80px;
  padding: 5px 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 7px 14px;
  cursor: pointer;
  font-size: 13px;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-ghost {
  background: #f3f4f6;
  color: #374151;
}
.link-btn {
  background: none;
  border: none;
  color: #2563eb;
  cursor: pointer;
  text-decoration: underline;
}
.empty-td {
  text-align: center;
  padding: 24px;
  color: #9ca3af;
}
</style>