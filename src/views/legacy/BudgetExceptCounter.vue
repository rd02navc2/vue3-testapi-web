<template>
  <div class="except-page">
    <div class="card">
      <h2>例外專櫃管理</h2>
      <p class="desc">維護例外專櫃清單（新增時後端會依櫃位編號查詢 ERP 專櫃名稱）[cite: 3, 4]。</p>

      <div class="toolbar">
        <input
          v-model.trim="counterIdInput"
          type="text"
          class="input-ctrl"
          placeholder="輸入專櫃編號 (counter_id)"
          @keyup.enter="handleAdd"
        />
        <button class="btn btn-primary" :disabled="loading" @click="handleAdd">
          新增例外專櫃
        </button>
        <button class="btn btn-ghost" :disabled="loading" @click="loadList">
          重新整理
        </button>
      </div>

      <div v-if="message" :class="['msg-box', isError ? 'err' : 'ok']">{{ message }}</div>

      <table class="data-table">
        <thead>
          <tr>
            <th>專櫃編號 (counter_id)</th>
            <th>專櫃名稱 (counter_name)</th>
            <th style="width: 100px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="list.length === 0">
            <td colspan="3" class="empty">目前無例外專櫃資料</td>
          </tr>
          <tr v-for="item in list" :key="item.counter_id">
            <td><strong>{{ item.counter_id }}</strong></td>
            <td>{{ item.counter_name }}</td>
            <td>
              <button class="btn-del" :disabled="loading" @click="handleDelete(item.counter_id)">
                刪除
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { budgetApi } from '@/api/budgetApi';

const loading = ref(false);
const counterIdInput = ref('');
const list = ref([]);
const message = ref('');
const isError = ref(false);

onMounted(loadList);

async function loadList() {
  loading.value = true;
  message.value = '';
  try {
    const res = await budgetApi.getExceptCounter('');
    list.value = res.rows || [];
  } catch (err) {
    isError.value = true;
    message.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function handleAdd() {
  if (!counterIdInput.value) {
    isError.value = true;
    message.value = '請先輸入專櫃編號';
    return;
  }
  loading.value = true;
  message.value = '';
  try {
    await budgetApi.addExceptCounter(counterIdInput.value);
    isError.value = false;
    message.value = `已新增例外專櫃：${counterIdInput.value}`;
    counterIdInput.value = '';
    await loadList();
  } catch (err) {
    isError.value = true;
    message.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function handleDelete(counterId) {
  if (!confirm(`確定要移除例外專櫃【${counterId}】嗎？`)) return;
  loading.value = true;
  message.value = '';
  try {
    await budgetApi.delExceptCounter(counterId);
    isError.value = false;
    message.value = `已移除例外專櫃：${counterId}`;
    await loadList();
  } catch (err) {
    isError.value = true;
    message.value = err.message;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.except-page {
  padding: 24px;
  background: #f4f6f9;
  min-height: 100vh;
}
.card {
  max-width: 780px;
  margin: 0 auto;
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.desc {
  color: #6b7280;
  font-size: 13px;
  margin-top: 4px;
}
.toolbar {
  display: flex;
  gap: 8px;
  margin: 16px 0;
}
.input-ctrl {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 12px;
  font-size: 13px;
  flex: 1;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 7px 14px;
  cursor: pointer;
  font-size: 13px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-ghost {
  background: #f3f4f6;
  color: #374151;
}
.msg-box {
  padding: 10px 12px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 13px;
}
.msg-box.ok {
  background: #ecfdf5;
  color: #065f46;
}
.msg-box.err {
  background: #fef2f2;
  color: #991b1b;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th,
.data-table td {
  border-bottom: 1px solid #e5e7eb;
  padding: 10px;
  text-align: left;
}
.data-table th {
  background: #f9fafb;
}
.empty {
  text-align: center;
  color: #9ca3af;
  padding: 20px;
}
.btn-del {
  background: none;
  border: none;
  color: #dc2626;
  cursor: pointer;
  text-decoration: underline;
}
</style>