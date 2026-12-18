<template>
  <div class="redeem-page">
    <!-- 上半部：活動兌換登錄卡片 -->
    <section class="card redeem-card">
      <h2>活動兌換作業</h2>
      <p class="sub">僅顯示今日開放兌換之有效活動，送出時自動檢核每日與每月每人上限。</p>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <form class="redeem-form" @submit.prevent="handleRedeem">
        <div class="form-row">
          <div class="field span-2">
            <label>今日開放活動 *</label>
            <select v-model="redeemForm.sno" required>
              <option v-for="opt in comboOptions" :key="opt.value" :value="opt.value">
                {{ opt.text }}
              </option>
            </select>
          </div>

          <div class="field">
            <label>兌換份數 (unit) *</label>
            <input v-model.number="redeemForm.unit" type="number" min="1" required />
          </div>

          <div class="field">
            <label>館別 (center)</label>
            <input v-model.trim="redeemForm.center" type="text" placeholder="例如：A館" />
          </div>
        </div>

        <div class="form-row">
          <div class="field">
            <label>會員編號 (user_id) *</label>
            <input v-model.trim="redeemForm.user_id" type="text" required placeholder="輸入會員編號" />
          </div>

          <div class="field">
            <label>會員卡號 (card_id)</label>
            <input v-model.trim="redeemForm.card_id" type="text" placeholder="輸入卡號" />
          </div>

          <div class="field">
            <label>會員姓名 (name)</label>
            <input v-model.trim="redeemForm.name" type="text" placeholder="輸入姓名" />
          </div>

          <div class="field">
            <label>VIP / 卡別等級</label>
            <div class="dual-input">
              <input v-model.trim="redeemForm.vip_level" type="text" placeholder="VIP等級" />
              <input v-model.trim="redeemForm.card_level" type="text" placeholder="卡別" />
            </div>
          </div>
        </div>

        <div class="form-footer">
          <button type="submit" class="btn btn-primary" :disabled="submitting">
            {{ submitting ? '處理中...' : '確認兌換登錄' }}
          </button>
        </div>
      </form>
    </section>

    <!-- 下半部：兌換紀錄分頁查詢 -->
    <section class="card history-card">
      <div class="history-head">
        <h3>活動兌換紀錄查詢</h3>
        <form class="filter-inline" @submit.prevent="searchRecords(1)">
          <select v-model="filter.sno" required>
            <option value="">-- 請選擇查詢活動 --</option>
            <option v-for="s in allCampaigns" :key="s.sno" :value="s.sno">
              {{ s.sno }} - {{ s.campaign_name }}
            </option>
          </select>
          <input
            v-model.trim="filter.user_id"
            type="text"
            placeholder="會員編號 (選填)"
          />
          <button type="submit" class="btn btn-secondary" :disabled="loadingList">查詢</button>
        </form>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>交易時間</th>
              <th>活動序號</th>
              <th>活動名稱</th>
              <th>兌換份數</th>
              <th>經辦人員</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="records.length === 0">
              <td colspan="5" class="empty-td">查無兌換紀錄（請先選擇活動並查詢）</td>
            </tr>
            <tr v-for="(r, idx) in records" :key="idx">
              <td>{{ r.transaction_date }}</td>
              <td>{{ r.sno }}</td>
              <td>{{ r.campaign_name }}</td>
              <td><strong>{{ r.unit }}</strong></td>
              <td>{{ r.access_id }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pagination-bar">
        <span>共 {{ pager.records }} 筆，第 {{ pager.page }} / {{ pager.total || 1 }} 頁</span>
        <div class="page-btns">
          <button
            class="btn btn-ghost btn-sm"
            :disabled="pager.page <= 1 || loadingList"
            @click="searchRecords(pager.page - 1)"
          >
            上一頁
          </button>
          <button
            class="btn btn-ghost btn-sm"
            :disabled="pager.page >= pager.total || loadingList"
            @click="searchRecords(pager.page + 1)"
          >
            下一頁
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { campaignApi } from '@/api/campaignApi';

const comboOptions = ref([]);
const allCampaigns = ref([]);
const submitting = ref(false);
const loadingList = ref(false);

const feedback = reactive({
  ok: true,
  msg: '',
});

const redeemForm = reactive({
  sno: '',
  unit: 1,
  user_id: '',
  card_id: '',
  name: '',
  center: '',
  vip_level: '',
  card_level: '',
});

const filter = reactive({
  sno: '',
  user_id: '',
});

const records = ref([]);
const pager = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});

onMounted(async () => {
  try {
    const [comboRes, setRes] = await Promise.all([
      campaignApi.getCampaignSetCombo(),
      campaignApi.getCampaignSet({ page: 1, rows: 100 }),
    ]);
    comboOptions.value = comboRes || [];
    allCampaigns.value = setRes.rows || [];
    if (allCampaigns.value.length > 0) {
      filter.sno = allCampaigns.value[0].sno;
      await searchRecords(1);
    }
  } catch (err) {
    feedback.ok = false;
    feedback.msg = err.message;
  }
});

async function handleRedeem() {
  if (!redeemForm.sno) {
    feedback.ok = false;
    feedback.msg = '請選擇要兌換的活動';
    return;
  }
  submitting.value = true;
  feedback.msg = '';
  try {
    await campaignApi.saveCampaignRedeem({ ...redeemForm });
    feedback.ok = true;
    feedback.msg = `兌換成功！活動 [${redeemForm.sno}] 已登錄 ${redeemForm.unit} 份。`;
    filter.sno = redeemForm.sno;
    await searchRecords(1);
  } catch (err) {
    feedback.ok = false;
    feedback.msg = err.message;
  } finally {
    submitting.value = false;
  }
}

async function searchRecords(page = 1) {
  if (!filter.sno) return;
  loadingList.value = true;
  pager.page = page;
  try {
    const res = await campaignApi.getCampaignRecords({
      page: pager.page,
      rows: pager.rows,
      sno: filter.sno,
      user_id: filter.user_id,
    });
    records.value = res.rows || [];
    pager.page = res.page || page;
    pager.total = res.total || 1;
    pager.records = res.records || 0;
  } catch (err) {
    alert(err.message);
  } finally {
    loadingList.value = false;
  }
}
</script>

<style scoped>
.redeem-page {
  padding: 24px;
  background: #f4f6f9;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  gap: 18px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
}
.card {
  max-width: 1140px;
  width: 100%;
  margin: 0 auto;
  background: #fff;
  padding: 22px 24px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  box-sizing: border-box;
}
.card h2,
.card h3 {
  margin: 0;
}
.sub {
  margin: 4px 0 16px;
  font-size: 13px;
  color: #6b7280;
}
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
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
.form-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 12px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.field.span-2 {
  grid-column: span 2;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input,
.field select,
.filter-inline input,
.filter-inline select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
}
.dual-input {
  display: flex;
  gap: 6px;
}
.dual-input input {
  width: 50%;
}
.form-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}
.history-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}
.filter-inline {
  display: flex;
  gap: 8px;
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
}
.pagination-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 14px;
  font-size: 13px;
  color: #4b5563;
}
.page-btns {
  display: flex;
  gap: 8px;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 7px 16px;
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
  background: #059669;
  color: #fff;
}
.btn-secondary {
  background: #2563eb;
  color: #fff;
}
.btn-ghost {
  background: #f3f4f6;
  color: #374151;
}
.empty-td {
  text-align: center;
  padding: 24px;
  color: #9ca3af;
}
</style>