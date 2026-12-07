<template>
  <div class="staff-asset-container">
    <div class="card">
      <div class="card-header">
        <div>
          <h2>個人設備資產盤點確認</h2>
          <p class="desc">請核對您名下保管的各項公司設備，確認無誤後點擊右側按鈕完成盤點簽核。</p>
        </div>

        <div class="status-box">
          <span v-if="assetStatus === 'Y'" class="badge-done">✔ 本期盤點已完成</span>
          <button
            v-else
            class="btn-confirm"
            :disabled="loading || rows.length === 0"
            @click="handleSubmitConfirm"
          >
            {{ loading ? '提交中...' : '確認名下資產無誤並提交' }}
          </button>
        </div>
      </div>

      <div v-if="rows.length === 0" class="empty-state">
        目前名下無待盤點之個人設備資產資料。
      </div>

      <div v-else class="table-wrapper">
        <table class="staff-table">
          <thead>
            <tr>
              <th>盤點日期</th>
              <th>財產編號</th>
              <th>資產類別</th>
              <th>型號</th>
              <th>品名規格</th>
              <th>保管人 / 部門</th>
              <th>備忘紀錄</th>
              <th>確認狀態</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in rows" :key="item.self_no">
              <td>{{ item.inventory_date }}</td>
              <td><strong>{{ item.self_no }}</strong></td>
              <td>{{ item.type }}</td>
              <td>{{ item.model_no }}</td>
              <td>{{ item.prod_desc }}</td>
              <td>{{ item.owner_name }} ({{ item.dept_name }})</td>
              <td>{{ item.memo_hist || '-' }}</td>
              <td>
                <span v-if="item.confirm_date" class="confirmed-tag">
                  已確認 ({{ item.confirm_date }})
                </span>
                <span v-else class="unconfirmed-tag">尚未確認</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { assetApi } from '@/api/assetApi';

const loading = ref(false);
const assetStatus = ref('Y');
const rows = ref([]);

onMounted(() => {
  fetchMyAssets();
});

async function fetchMyAssets() {
  loading.value = true;
  try {
    const res = await assetApi.getStaffAsset({ sidx: 'self_no', sord: 'ASC' });
    assetStatus.value = res.AssetStatus || 'Y';
    rows.value = res.rows || [];
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

async function handleSubmitConfirm() {
  if (!confirm('確認您名下所有設備皆在保管中且資訊無誤嗎？提交後將完成個人盤點。')) {
    return;
  }
  loading.value = true;
  try {
    const res = await assetApi.submitStaffAsset();
    alert(res.Message || '提交成功');
    await fetchMyAssets();
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.staff-asset-container {
  padding: 24px;
  background: #f5f7fa;
  min-height: 100vh;
}
.card {
  max-width: 1100px;
  margin: 0 auto;
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 16px;
  margin-bottom: 20px;
}
.card-header h2 {
  margin: 0 0 4px 0;
  font-size: 20px;
}
.desc {
  margin: 0;
  font-size: 13px;
  color: #6b7280;
}
.btn-confirm {
  background: #059669;
  color: #fff;
  border: none;
  padding: 10px 20px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.btn-confirm:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.badge-done {
  background: #d1fae5;
  color: #065f46;
  padding: 8px 16px;
  border-radius: 20px;
  font-weight: 600;
  font-size: 14px;
}
.staff-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.staff-table th,
.staff-table td {
  padding: 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}
.staff-table th {
  background: #f9fafb;
  font-weight: 600;
}
.confirmed-tag {
  color: #059669;
  font-weight: 500;
}
.unconfirmed-tag {
  color: #dc2626;
  font-weight: 600;
}
.empty-state {
  text-align: center;
  padding: 40px;
  color: #6b7280;
}
</style>