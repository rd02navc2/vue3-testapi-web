<template>
  <div class="param-page">
    <div class="card">
      <h2>預算通知郵件參數設定</h2>
      <p class="desc">設定預算申請收件人（`BUDGET_APPLY`）與審核副本（`BUDGET_APPROVE`）清單，支援多行或分號分隔。</p>

      <div v-if="feedback" :class="['feedback', isError ? 'err' : 'ok']">{{ feedback }}</div>

      <form @submit.prevent="handleSave">
        <div class="form-item">
          <label>預算申請通知對象 (budget_apply)</label>
          <textarea
            v-model="budgetApply"
            rows="6"
            class="textarea-ctrl"
            placeholder="例如：user1@company.com&#10;user2@company.com"
          />
        </div>

        <div class="form-item">
          <label>預算審核副本對象 (budget_approve_cc)</label>
          <textarea
            v-model="budgetApproveCc"
            rows="6"
            class="textarea-ctrl"
            placeholder="例如：mgr1@company.com&#10;mgr2@company.com"
          />
        </div>

        <div class="actions">
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '儲存中...' : '儲存參數' }}
          </button>
          <button type="button" class="btn btn-ghost" :disabled="loading" @click="loadParam">
            重新載入
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { budgetApi } from '@/api/budgetApi';

const loading = ref(false);
const budgetApply = ref('');
const budgetApproveCc = ref('');
const feedback = ref('');
const isError = ref(false);

onMounted(loadParam);

async function loadParam() {
  loading.value = true;
  feedback.value = '';
  try {
    const res = await budgetApi.getBGParam();
    budgetApply.value = res.BudgetApply || '';
    budgetApproveCc.value = res.BudgetApprove || '';
  } catch (err) {
    isError.value = true;
    feedback.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function handleSave() {
  loading.value = true;
  feedback.value = '';
  try {
    await budgetApi.saveBGParam(budgetApply.value, budgetApproveCc.value);
    isError.value = false;
    feedback.value = '預算郵件參數已儲存';
    await loadParam();
  } catch (err) {
    isError.value = true;
    feedback.value = err.message;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.param-page {
  padding: 24px;
  background: #f4f6f9;
  min-height: 100vh;
}
.card {
  max-width: 720px;
  margin: 0 auto;
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.desc {
  color: #6b7280;
  font-size: 13px;
}
.form-item {
  margin: 16px 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.form-item label {
  font-weight: 600;
  font-size: 13px;
}
.textarea-ctrl {
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 10px;
  font-size: 13px;
  font-family: monospace;
}
.actions {
  display: flex;
  gap: 10px;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 16px;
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
.feedback {
  padding: 10px 12px;
  border-radius: 6px;
  margin: 12px 0;
  font-size: 13px;
}
.feedback.ok {
  background: #ecfdf5;
  color: #065f46;
}
.feedback.err {
  background: #fef2f2;
  color: #991b1b;
}
</style>