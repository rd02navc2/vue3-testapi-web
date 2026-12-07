<template>
  <div class="budget-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>預算達成 100%、其他營收與業績調整管理</h2>
          <p class="sub">
            對應 <code>/Revenue/rest/Budget</code> 專櫃維護、其他營收與業績調整作業
          </p>
        </div>
      </header>

      <div v-if="alert.message" :class="['alert', alert.ok ? 'alert-ok' : 'alert-err']">
        {{ alert.message }}
      </div>

      <section class="card">
        <div class="tab-bar">
          <button
            type="button"
            :class="['tab-btn', { active: activeTab === 'reach100' }]"
            @click="switchTab('reach100')"
          >
            達成 100% 預算專櫃
          </button>
          <button
            type="button"
            :class="['tab-btn', { active: activeTab === 'otherSale' }]"
            @click="switchTab('otherSale')"
          >
            其他營收 (OTHER_SALE)
          </button>
          <button
            type="button"
            :class="['tab-btn', { active: activeTab === 'saleUpdate' }]"
            @click="switchTab('saleUpdate')"
          >
            業績調整 (SALE_UPDATE)
          </button>
        </div>

        <!-- ==================== Tab 1: 達成 100% 預算專櫃 ==================== -->
        <template v-if="activeTab === 'reach100'">
          <div class="toolbar">
            <div class="field">
              <label>基準日期 / 起日 (sale_s_date)</label>
              <input v-model="reachQuery.sale_s_date" type="date" />
            </div>
            <div class="field">
              <label>迄日 (sale_e_date)</label>
              <input v-model="reachQuery.sale_e_date" type="date" />
            </div>
            <div class="field">
              <label>專櫃代號篩選 (counter_id)</label>
              <input v-model.trim="reachQuery.counter_id" type="text" placeholder="留空查全部" />
            </div>
            <div class="actions">
              <button type="button" class="btn btn-primary" :disabled="loading" @click="loadReach100">
                {{ loading ? '查詢中...' : '查詢清單' }}
              </button>
            </div>
          </div>

          <form class="form-grid mt-16" @submit.prevent="submitReach100">
            <div class="field">
              <label>專櫃代號 (counter_id) *</label>
              <input v-model.trim="reachForm.counter_id" type="text" required placeholder="例: 10030" />
            </div>
            <div class="field">
              <label>開始日期 (sale_s_date) *</label>
              <input v-model="reachForm.sale_s_date" type="date" required />
            </div>
            <div class="field">
              <label>結束日期 (sale_e_date) *</label>
              <input v-model="reachForm.sale_e_date" type="date" required />
            </div>
            <div class="field">
              <label>毛利率 % (gross_profit_rate) *</label>
              <input
                v-model.number="reachForm.gross_profit_rate"
                type="number"
                step="0.01"
                required
                placeholder="例: 25"
              />
            </div>
            <div class="field">
              <label>組織/業種名稱 (org_name)</label>
              <input v-model.trim="reachForm.org_name" type="text" placeholder="可選填" />
            </div>
            <div class="actions align-end">
              <button type="submit" class="btn btn-success" :disabled="submitting">
                {{ submitting ? '處理中...' : '新增 / 更新專櫃' }}
              </button>
            </div>
          </form>

          <div class="table-wrap mt-16">
            <table class="data-table">
              <thead>
                <tr>
                  <th>樓層</th>
                  <th>部類代號</th>
                  <th>部類名稱</th>
                  <th>專櫃代號</th>
                  <th>專櫃名稱</th>
                  <th>組織/業種</th>
                  <th>起日</th>
                  <th>迄日</th>
                  <th>毛利率 (%)</th>
                  <th>備註</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="reachRows.length === 0">
                  <td colspan="11" class="empty-td">查無達成 100% 預算專櫃資料</td>
                </tr>
                <tr v-for="(r, idx) in reachRows" :key="`${r.counter_id}-${r.sale_s_date}-${r.sale_e_date}-${idx}`">
                  <td>{{ r.floor }}</td>
                  <td class="mono">{{ r.dept_id }}</td>
                  <td>{{ r.dept_name }}</td>
                  <td class="mono">{{ r.counter_id }}</td>
                  <td>{{ r.counter_name }}</td>
                  <td>{{ r.org_name || '-' }}</td>
                  <td class="mono">{{ r.sale_s_date }}</td>
                  <td class="mono">{{ r.sale_e_date }}</td>
                  <td class="num">{{ fmtNum(r.gross_profit_rate) }}%</td>
                  <td>{{ r.remark || '-' }}</td>
                  <td>
                    <button
                      type="button"
                      class="btn btn-danger btn-sm"
                      @click="removeReach100(r)"
                    >
                      刪除
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- ==================== Tab 2: 其他營收 OTHER_SALE ==================== -->
        <template v-else-if="activeTab === 'otherSale'">
          <div class="toolbar">
            <div class="field">
              <label>基準日期 (sale_s_date)</label>
              <input v-model="otherQuery.sale_s_date" type="date" />
            </div>
            <div class="actions">
              <button type="button" class="btn btn-primary" :disabled="loading" @click="loadOtherSale">
                {{ loading ? '查詢中...' : '重新整理' }}
              </button>
              <button type="button" class="btn btn-outline" @click="resetOtherForm">
                清空表單 (新增模式)
              </button>
            </div>
          </div>

          <form class="form-grid mt-16" @submit.prevent="submitOtherSale">
            <div class="field">
              <label>序號 (sn，留空為新增)</label>
              <input v-model.trim="otherForm.sn" type="text" placeholder="留空新增 / 帶入修改" />
            </div>
            <div class="field">
              <label>營收項目名稱 (sale_name) *</label>
              <input v-model.trim="otherForm.sale_name" type="text" required placeholder="請輸入項目名稱" />
            </div>
            <div class="field">
              <label>營收日期 (sale_date) *</label>
              <input v-model="otherForm.sale_date" type="date" required />
            </div>
            <div class="field">
              <label>營收金額 (sale_amt) *</label>
              <input
                v-model.number="otherForm.sale_amt"
                type="number"
                step="0.01"
                required
                placeholder="0"
              />
            </div>
            <div class="actions align-end">
              <button type="submit" class="btn btn-success" :disabled="submitting">
                {{ submitting ? '儲存中...' : otherForm.sn ? '更新其他營收' : '新增其他營收' }}
              </button>
            </div>
          </form>

          <div class="table-wrap mt-16">
            <table class="data-table">
              <thead>
                <tr>
                  <th>序號 (sn)</th>
                  <th>項目名稱</th>
                  <th>營收日期</th>
                  <th>營收金額</th>
                  <th>備註</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="otherRows.length === 0">
                  <td colspan="6" class="empty-td">尚無其他營收資料</td>
                </tr>
                <tr v-for="(r, idx) in otherRows" :key="r.sn ?? idx">
                  <td class="mono">{{ r.sn ?? '-' }}</td>
                  <td>{{ r.sale_name }}</td>
                  <td class="mono">{{ r.sale_date }}</td>
                  <td class="num">{{ fmtNum(r.sale_amt) }}</td>
                  <td>{{ r.remark || '-' }}</td>
                  <td class="op-col">
                    <button
                      v-if="r.sn !== undefined && r.sn !== null"
                      type="button"
                      class="btn btn-outline btn-sm"
                      @click="editOtherSale(r)"
                    >
                      編輯
                    </button>
                    <button
                      v-if="r.sn !== undefined && r.sn !== null"
                      type="button"
                      class="btn btn-danger btn-sm"
                      @click="removeOtherSale(r.sn)"
                    >
                      刪除
                    </button>
                    <span v-else class="muted">無 SN</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- ==================== Tab 3: 業績調整 SALE_UPDATE ==================== -->
        <template v-else>
          <div class="toolbar">
            <div class="field">
              <label>調整日期 (sale_s_date)</label>
              <input v-model="updateQuery.sale_s_date" type="date" />
            </div>
            <div class="field">
              <label>專櫃代號篩選 (counter_id)</label>
              <input v-model.trim="updateQuery.counter_id" type="text" placeholder="留空查全部" />
            </div>
            <div class="actions">
              <button type="button" class="btn btn-primary" :disabled="loading" @click="loadSaleUpdate">
                {{ loading ? '查詢中...' : '查詢業績調整' }}
              </button>
            </div>
          </div>

          <form class="form-grid mt-16" @submit.prevent="submitSaleUpdate">
            <div class="field">
              <label>專櫃代號 (counter_id) *</label>
              <input v-model.trim="updateForm.counter_id" type="text" required placeholder="例: 10030" />
            </div>
            <div class="field">
              <label>生效日期 (sale_s_date) *</label>
              <input v-model="updateForm.sale_s_date" type="date" required />
            </div>
            <div class="field">
              <label>原業績金額 (old_sale_update_amt) *</label>
              <input
                v-model.number="updateForm.old_sale_update_amt"
                type="number"
                step="0.01"
                required
              />
            </div>
            <div class="field">
              <label>新業績金額 (new_sale_update_amt) *</label>
              <input
                v-model.number="updateForm.new_sale_update_amt"
                type="number"
                step="0.01"
                required
              />
            </div>
            <div class="field">
              <label>新毛利金額 (new_gross_profit) *</label>
              <input
                v-model.number="updateForm.new_gross_profit"
                type="number"
                step="0.01"
                required
              />
            </div>
            <div class="field">
              <label>組織/業種名稱 (org_name)</label>
              <input v-model.trim="updateForm.org_name" type="text" placeholder="可選填" />
            </div>
            <div class="field">
              <label>預估差額 (新 - 原)</label>
              <input
                :value="fmtNum((updateForm.new_sale_update_amt || 0) - (updateForm.old_sale_update_amt || 0))"
                type="text"
                readonly
                class="readonly-input"
              />
            </div>
            <div class="actions align-end">
              <button type="submit" class="btn btn-success" :disabled="submitting">
                {{ submitting ? '新增中...' : '新增業績調整' }}
              </button>
            </div>
          </form>

          <div class="table-wrap mt-16">
            <table class="data-table">
              <thead>
                <tr>
                  <th>樓層</th>
                  <th>部類</th>
                  <th>專櫃代號</th>
                  <th>專櫃名稱</th>
                  <th>組織/業種</th>
                  <th>生效日期</th>
                  <th>原業績</th>
                  <th>新業績</th>
                  <th>調整差額</th>
                  <th>新毛利</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="updateRows.length === 0">
                  <td colspan="11" class="empty-td">查無業績調整資料</td>
                </tr>
                <tr v-for="(r, idx) in updateRows" :key="`${r.counter_id}-${r.sale_s_date}-${idx}`">
                  <td>{{ r.floor }}</td>
                  <td>{{ r.dept_id }} {{ r.dept_name }}</td>
                  <td class="mono">{{ r.counter_id }}</td>
                  <td>{{ r.counter_name }}</td>
                  <td>{{ r.org_name || '-' }}</td>
                  <td class="mono">{{ r.sale_s_date }}</td>
                  <td class="num">{{ fmtNum(r.old_sale_update_amt) }}</td>
                  <td class="num">{{ fmtNum(r.new_sale_update_amt) }}</td>
                  <td :class="['num', Number(r.diff_sale_update_amt) >= 0 ? 'pos' : 'neg']">
                    {{ fmtNum(r.diff_sale_update_amt) }}
                  </td>
                  <td class="num">{{ fmtNum(r.new_gross_profit) }}</td>
                  <td>
                    <button
                      type="button"
                      class="btn btn-danger btn-sm"
                      @click="removeSaleUpdate(r)"
                    >
                      刪除
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { budgetApi } from '@/api/budgetApi';

const todayStr = new Date().toISOString().slice(0, 10);

const activeTab = ref('reach100');
const loading = ref(false);
const submitting = ref(false);
const alert = reactive({ ok: true, message: '' });

function showAlert(ok, message) {
  alert.ok = ok;
  alert.message = message;
}

function fmtNum(val) {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  if (Number.isNaN(num)) return String(val);
  return num.toLocaleString('zh-TW', { maximumFractionDigits: 2 });
}

// --- Tab 1: Reach 100 ---
const reachQuery = reactive({
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  counter_id: '',
});
const reachForm = reactive({
  counter_id: '',
  sale_s_date: todayStr,
  sale_e_date: todayStr,
  gross_profit_rate: 0,
  org_name: '',
});
const reachRows = ref([]);

async function loadReach100() {
  loading.value = true;
  showAlert(true, '');
  try {
    reachRows.value = await budgetApi.getReach100Counter({
      sale_s_date: reachQuery.sale_s_date,
      sale_e_date: reachQuery.sale_e_date,
      counter_id: reachQuery.counter_id,
    });
  } catch (err) {
    showAlert(false, `查詢達成 100% 專櫃失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function submitReach100() {
  submitting.value = true;
  showAlert(true, '');
  try {
    await budgetApi.addReach100Counter({
      counter_id: reachForm.counter_id,
      sale_s_date: reachForm.sale_s_date,
      sale_e_date: reachForm.sale_e_date,
      gross_profit_rate: Number(reachForm.gross_profit_rate),
      org_name: reachForm.org_name,
    });
    showAlert(true, `專櫃 ${reachForm.counter_id} 達成 100% 設定已儲存`);
    reachForm.counter_id = '';
    await loadReach100();
  } catch (err) {
    showAlert(false, `儲存失敗：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

async function removeReach100(row) {
  if (!window.confirm(`確定刪除專櫃 ${row.counter_id}（${row.sale_s_date} ~ ${row.sale_e_date}）的設定嗎？`)) {
    return;
  }
  try {
    await budgetApi.delReach100Counter({
      counter_id: row.counter_id,
      sale_s_date: row.sale_s_date,
      sale_e_date: row.sale_e_date,
    });
    showAlert(true, `已刪除專櫃 ${row.counter_id} 設定`);
    await loadReach100();
  } catch (err) {
    showAlert(false, `刪除失敗：${err.message}`);
  }
}

// --- Tab 2: Other Sale ---
const otherQuery = reactive({
  sale_s_date: todayStr,
});
const otherForm = reactive({
  sn: '',
  sale_name: '',
  sale_date: todayStr,
  sale_amt: 0,
});
const otherRows = ref([]);

function resetOtherForm() {
  otherForm.sn = '';
  otherForm.sale_name = '';
  otherForm.sale_date = todayStr;
  otherForm.sale_amt = 0;
}

function editOtherSale(row) {
  otherForm.sn = row.sn !== undefined && row.sn !== null ? String(row.sn) : '';
  otherForm.sale_name = row.sale_name || '';
  otherForm.sale_date = row.sale_date || todayStr;
  otherForm.sale_amt = Number(row.sale_amt || 0);
}

async function loadOtherSale() {
  loading.value = true;
  showAlert(true, '');
  try {
    otherRows.value = await budgetApi.getAllOtherSale({
      sale_s_date: otherQuery.sale_s_date,
    });
  } catch (err) {
    showAlert(false, `查詢其他營收失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function submitOtherSale() {
  submitting.value = true;
  showAlert(true, '');
  try {
    await budgetApi.addOtherSale({
      sn: otherForm.sn,
      sale_name: otherForm.sale_name,
      sale_date: otherForm.sale_date,
      sale_amt: Number(otherForm.sale_amt),
    });
    showAlert(true, otherForm.sn ? `已更新序號 ${otherForm.sn} 其他營收` : '已新增其他營收');
    resetOtherForm();
    await loadOtherSale();
  } catch (err) {
    showAlert(false, `儲存其他營收失敗：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

async function removeOtherSale(sn) {
  if (!window.confirm(`確定刪除序號 ${sn} 的其他營收資料嗎？`)) return;
  try {
    await budgetApi.delOtherSale({ sn: String(sn) });
    showAlert(true, `已刪除序號 ${sn} 其他營收`);
    await loadOtherSale();
  } catch (err) {
    showAlert(false, `刪除其他營收失敗：${err.message}`);
  }
}

// --- Tab 3: Sale Update ---
const updateQuery = reactive({
  sale_s_date: todayStr,
  counter_id: '',
});
const updateForm = reactive({
  counter_id: '',
  sale_s_date: todayStr,
  old_sale_update_amt: 0,
  new_sale_update_amt: 0,
  new_gross_profit: 0,
  org_name: '',
});
const updateRows = ref([]);

async function loadSaleUpdate() {
  loading.value = true;
  showAlert(true, '');
  try {
    updateRows.value = await budgetApi.getSaleUpdate({
      sale_s_date: updateQuery.sale_s_date,
      counter_id: updateQuery.counter_id,
    });
  } catch (err) {
    showAlert(false, `查詢業績調整失敗：${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function submitSaleUpdate() {
  submitting.value = true;
  showAlert(true, '');
  try {
    await budgetApi.addSaleUpdate({
      counter_id: updateForm.counter_id,
      sale_s_date: updateForm.sale_s_date,
      old_sale_update_amt: Number(updateForm.old_sale_update_amt),
      new_sale_update_amt: Number(updateForm.new_sale_update_amt),
      new_gross_profit: Number(updateForm.new_gross_profit),
      org_name: updateForm.org_name,
    });
    showAlert(true, `已新增專櫃 ${updateForm.counter_id} 業績調整`);
    updateForm.counter_id = '';
    await loadSaleUpdate();
  } catch (err) {
    showAlert(false, `新增業績調整失敗：${err.message}`);
  } finally {
    submitting.value = false;
  }
}

async function removeSaleUpdate(row) {
  if (!window.confirm(`確定刪除專櫃 ${row.counter_id}（${row.sale_s_date}）的業績調整嗎？`)) {
    return;
  }
  try {
    await budgetApi.delSaleUpdate({
      counter_id: row.counter_id,
      sale_s_date: row.sale_s_date,
    });
    showAlert(true, `已刪除專櫃 ${row.counter_id} 業績調整`);
    await loadSaleUpdate();
  } catch (err) {
    showAlert(false, `刪除業績調整失敗：${err.message}`);
  }
}

function switchTab(tab) {
  activeTab.value = tab;
  showAlert(true, '');
  if (tab === 'reach100') loadReach100();
  if (tab === 'otherSale') loadOtherSale();
  if (tab === 'saleUpdate') loadSaleUpdate();
}

onMounted(() => {
  loadReach100();
});
</script>

<style scoped>
.budget-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1320px;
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
.tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
}
.tab-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  color: #374151;
  border-radius: 6px;
  padding: 7px 14px;
  font-size: 13px;
  cursor: pointer;
}
.tab-btn.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.toolbar,
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
  gap: 12px;
  align-items: end;
}
.form-grid {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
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
.readonly-input {
  background: #f3f4f6 !important;
  color: #4b5563;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.align-end {
  align-self: end;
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
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
  white-space: nowrap;
}
.num {
  text-align: right !important;
  font-variant-numeric: tabular-nums;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.pos {
  color: #059669;
  font-weight: 600;
}
.neg {
  color: #dc2626;
  font-weight: 600;
}
.empty-td {
  text-align: center !important;
  padding: 24px !important;
  color: #9ca3af;
}
.op-col {
  display: flex;
  gap: 6px;
}
.muted {
  color: #9ca3af;
  font-size: 12px;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 14px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn-sm {
  padding: 4px 10px;
  font-size: 12px;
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
.btn-danger {
  background: #dc2626;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>