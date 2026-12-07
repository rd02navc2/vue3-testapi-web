<template>
  <div class="door-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>門禁不受限名單管理</h2>
          <p class="sub">透過卡號/會員識別新增或移除門禁不受限人員，並查詢現有不受限名單</p>
        </div>
        <button class="btn btn-ghost" :disabled="loading" @click="fetchUnlimitList()">
          重新整理
        </button>
      </header>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 卡號新增 / 移除操作區 -->
      <section class="card action-card">
        <h3>卡號作業（新增 / 移除不受限名單）</h3>
        <form class="action-form" @submit.prevent="handleAddByCard">
          <div class="field grow">
            <label>卡號 (card_id) *</label>
            <input
              v-model.trim="cardInput"
              type="text"
              required
              placeholder="請輸入卡號，例如：C123456789"
            />
          </div>
          <div class="btn-group">
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '處理中...' : '+ 加入不受限名單' }}
            </button>
            <button
              type="button"
              class="btn btn-danger"
              :disabled="submitting || !cardInput"
              @click="handleRemoveByCard(cardInput)"
            >
              - 移除不受限名單
            </button>
          </div>
        </form>
      </section>

      <!-- 名單查詢與列表區 -->
      <section class="card">
        <div class="list-top">
          <h3>不受限名單列表（共 {{ filteredRows.length }} 筆）</h3>
          <form class="search-form" @submit.prevent="fetchUnlimitList(filterCardId)">
            <input
              v-model.trim="filterCardId"
              type="text"
              placeholder="依卡號查詢或輸入關鍵字篩選..."
            />
            <button type="submit" class="btn btn-secondary" :disabled="loading">查詢</button>
            <button
              v-if="filterCardId"
              type="button"
              class="btn btn-ghost"
              @click="resetFilter"
            >
              清除
            </button>
          </form>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 70px">#</th>
                <th>人員編號 (user_id)</th>
                <th>人員姓名 (user_name)</th>
                <th style="width: 140px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredRows.length === 0">
                <td colspan="4" class="empty-td">查無門禁不受限名單資料</td>
              </tr>
              <tr v-for="(item, idx) in filteredRows" :key="item.user_id || idx">
                <td>{{ idx + 1 }}</td>
                <td><strong>{{ item.user_id }}</strong></td>
                <td>{{ item.user_name || '-' }}</td>
                <td>
                  <button
                    class="btn btn-danger-outline btn-sm"
                    :disabled="submitting"
                    @click="handleRemoveByCard(item.user_id)"
                  >
                    移除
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
import { ref, reactive, computed, onMounted } from 'vue';
import { doorControlApi } from '@/api/doorControlApi';

const loading = ref(false);
const submitting = ref(false);
const cardInput = ref('');
const filterCardId = ref('');
const rows = ref([]);

const feedback = reactive({
  ok: true,
  msg: '',
});

const filteredRows = computed(() => {
  const kw = filterCardId.value.trim().toLowerCase();
  if (!kw) return rows.value;
  return rows.value.filter(
    (r) =>
      String(r.user_id || '').toLowerCase().includes(kw) ||
      String(r.user_name || '').toLowerCase().includes(kw)
  );
});

onMounted(() => {
  fetchUnlimitList();
});

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

async function fetchUnlimitList(cardId = '') {
  loading.value = true;
  try {
    const res = await doorControlApi.getUnlimitData({ card_id: cardId });
    rows.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

function resetFilter() {
  filterCardId.value = '';
  fetchUnlimitList('');
}

async function handleAddByCard() {
  if (!cardInput.value) return;
  submitting.value = true;
  setFeedback(true, '');
  try {
    const res = await doorControlApi.insertUnlimitData(cardInput.value);
    setFeedback(
      true,
      `已新增卡號 [${cardInput.value}] 至不受限名單（人員編號：${res.user_id || '-'}）。`
    );
    cardInput.value = '';
    await fetchUnlimitList(filterCardId.value);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
  }
}

async function handleRemoveByCard(targetId) {
  if (!targetId) return;
  if (!confirm(`確定要將 [${targetId}] 從門禁不受限名單移除嗎？`)) {
    return;
  }
  submitting.value = true;
  setFeedback(true, '');
  try {
    const res = await doorControlApi.deleteUnlimitData(targetId);
    setFeedback(
      true,
      `已自不受限名單移除 [${targetId}]（人員編號：${res.user_id || targetId}）。`
    );
    if (cardInput.value === targetId) {
      cardInput.value = '';
    }
    await fetchUnlimitList(filterCardId.value);
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.door-page {
  padding: 24px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1000px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 18px 22px;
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
  margin: 0 0 12px;
  font-size: 16px;
}
.action-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.field.grow {
  flex: 1;
  min-width: 240px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input,
.search-form input {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
}
.btn-group {
  display: flex;
  gap: 8px;
}
.list-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}
.list-top h3 {
  margin: 0;
}
.search-form {
  display: flex;
  gap: 8px;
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
.empty-td {
  text-align: center;
  padding: 24px;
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
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-secondary {
  background: #059669;
  color: #fff;
}
.btn-danger {
  background: #dc2626;
  color: #fff;
}
.btn-danger-outline {
  background: #fff;
  color: #dc2626;
  border: 1px solid #fca5a5;
}
.btn-ghost {
  background: #f3f4f6;
  color: #374151;
}
</style>