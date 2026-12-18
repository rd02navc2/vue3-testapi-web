<template>
  <div class="bonus-page">
    <div class="container">
      <header class="page-header">
        <div>
          <h2>點數作業與排除專櫃管理</h2>
          <p class="sub">會員扣點／補點作業與排除專櫃清單維護（/Surrounding/rest/bonus/Point）</p>
        </div>
        <button type="button" class="btn btn-outline" :disabled="testing" @click="handleHealthTest">
          {{ testing ? '連線測試中...' : '測試服務連線' }}
        </button>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <section class="card">
        <div class="tab-bar">
          <button
            type="button"
            :class="['tab-btn', { active: activeTab === 'point' }]"
            @click="activeTab = 'point'"
          >
            扣點 / 補點作業
          </button>
          <button
            type="button"
            :class="['tab-btn', { active: activeTab === 'exclude' }]"
            @click="switchToExclude"
          >
            排除專櫃管理
          </button>
        </div>

        <!-- Tab 1: 扣點 / 補點作業 -->
        <template v-if="activeTab === 'point'">
          <div class="mode-switch">
            <label class="radio-item">
              <input v-model="pointForm.mode" type="radio" value="use" />
              <span>會員扣點 (usePoint)</span>
            </label>
            <label class="radio-item">
              <input v-model="pointForm.mode" type="radio" value="add" />
              <span>會員補點 (addPoint)</span>
            </label>
          </div>

          <form class="form-grid mt-16" @submit.prevent="handlePointSubmit">
            <div class="field">
              <label>據點 / 館別 (center) *</label>
              <input v-model.trim="pointForm.center" type="text" required placeholder="例如：BY001" />
            </div>

            <div class="field">
              <label>專櫃代號 (counterId) *</label>
              <input
                v-model.trim="pointForm.counterId"
                type="text"
                required
                placeholder="例如：1001"
                @blur="checkCounterExcluded"
              />
              <small v-if="excludedCounterSet.has(pointForm.counterId)" class="warn-text">
                此專櫃目前位於排除專櫃清單中
              </small>
            </div>

            <div class="field">
              <label>會員卡號 (cardNo) *</label>
              <input v-model.trim="pointForm.cardNo" type="text" required placeholder="請輸入會員卡號" />
            </div>

            <div class="field">
              <label>點數 (point) *</label>
              <input
                v-model.number="pointForm.point"
                type="number"
                min="1"
                step="1"
                required
              />
            </div>

            <template v-if="pointForm.mode === 'use'">
              <div class="field">
                <label>起始發票號碼 (invoiceB)</label>
                <input v-model.trim="pointForm.invoiceB" type="text" placeholder="選填" />
              </div>
              <div class="field">
                <label>結束發票號碼 (invoiceE)</label>
                <input v-model.trim="pointForm.invoiceE" type="text" placeholder="選填" />
              </div>
            </template>

            <div class="form-actions">
              <button
                type="submit"
                :class="['btn', pointForm.mode === 'use' ? 'btn-danger' : 'btn-primary']"
                :disabled="submittingPoint"
              >
                {{
                  submittingPoint
                    ? '處理中...'
                    : pointForm.mode === 'use'
                      ? '執行扣點'
                      : '執行補點'
                }}
              </button>
              <button type="button" class="btn btn-outline" @click="resetPointForm">
                清除表單
              </button>
            </div>
          </form>

          <div v-if="lastResult" class="result-box mt-16">
            <div class="result-title">最近一次作業回應</div>
            <pre class="mono">{{ JSON.stringify(lastResult, null, 2) }}</pre>
          </div>
        </template>

        <!-- Tab 2: 排除專櫃管理 -->
        <template v-else>
          <form class="toolbar" @submit.prevent="handleAddExclude">
            <div class="field">
              <label>專櫃代號 (counterId) *</label>
              <input v-model.trim="excludeForm.counterId" type="text" required placeholder="例如：00002" />
            </div>
            <div class="field">
              <label>專櫃名稱 (counterName) *</label>
              <input v-model.trim="excludeForm.counterName" type="text" required placeholder="例如：特賣櫃" />
            </div>
            <div class="field">
              <label>建立人員 (createUserId)</label>
              <input v-model.trim="excludeForm.createUserId" type="text" placeholder="例如：admin" />
            </div>
            <div class="actions">
              <button type="submit" class="btn btn-primary" :disabled="savingExclude">
                {{ savingExclude ? '新增中...' : '新增排除專櫃' }}
              </button>
              <button type="button" class="btn btn-outline" :disabled="loadingList" @click="fetchExcludeList">
                {{ loadingList ? '載入中...' : '重新整理清單' }}
              </button>
            </div>
          </form>

          <div class="field filter-row mt-16">
            <label>關鍵字搜尋</label>
            <input
              v-model.trim="excludeKeyword"
              type="text"
              placeholder="依專櫃代號、名稱或建立人員篩選"
            />
          </div>

          <div class="table-wrap mt-16">
            <table class="data-table">
              <thead>
                <tr>
                  <th>專櫃代號</th>
                  <th>專櫃名稱</th>
                  <th>建立人員</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="filteredExcludeList.length === 0">
                  <td colspan="4" class="empty-td">
                    {{ loadingList ? '載入中...' : '目前無排除專櫃資料' }}
                  </td>
                </tr>
                <tr v-for="item in filteredExcludeList" :key="item.counterId">
                  <td class="mono">{{ item.counterId }}</td>
                  <td>{{ item.counterName }}</td>
                  <td>{{ item.createUserId || '-' }}</td>
                  <td>
                    <button
                      type="button"
                      class="btn btn-sm btn-danger"
                      :disabled="removingId === item.counterId"
                      @click="handleRemoveExclude(item)"
                    >
                      {{ removingId === item.counterId ? '移除中...' : '移除' }}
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
import { ref, reactive, computed, onMounted } from 'vue';
import { bonusPointApi } from '@/api/bonusPointApi';

const activeTab = ref('point');
const testing = ref(false);
const submittingPoint = ref(false);
const loadingList = ref(false);
const savingExclude = ref(false);
const removingId = ref('');
const lastResult = ref(null);

const alert = reactive({
  isError: false,
  message: '',
});

function showMessage(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

// --- 扣點 / 補點 ---
const pointForm = reactive({
  mode: 'use',
  center: 'BY001',
  counterId: '',
  cardNo: '',
  point: 10,
  invoiceB: '',
  invoiceE: '',
});

function resetPointForm() {
  pointForm.counterId = '';
  pointForm.cardNo = '';
  pointForm.point = 10;
  pointForm.invoiceB = '';
  pointForm.invoiceE = '';
  lastResult.value = null;
}

async function handlePointSubmit() {
  if (!pointForm.point || Number(pointForm.point) <= 0) {
    showMessage(true, '點數必須大於 0');
    return;
  }

  submittingPoint.value = true;
  showMessage(false, '');
  lastResult.value = null;

  try {
    const basePayload = {
      center: pointForm.center,
      counterId: pointForm.counterId,
      cardNo: pointForm.cardNo,
      point: Number(pointForm.point),
    };

    const res =
      pointForm.mode === 'use'
        ? await bonusPointApi.usePoint({
            ...basePayload,
            invoiceB: pointForm.invoiceB,
            invoiceE: pointForm.invoiceE,
          })
        : await bonusPointApi.addPoint(basePayload);

    lastResult.value = res;
    showMessage(
      false,
      pointForm.mode === 'use'
        ? `會員 ${pointForm.cardNo} 扣點 ${pointForm.point} 點成功`
        : `會員 ${pointForm.cardNo} 補點 ${pointForm.point} 點成功`
    );
  } catch (err) {
    showMessage(true, `點數作業失敗：${err.message}`);
  } finally {
    submittingPoint.value = false;
  }
}

// --- 排除專櫃 ---
const excludeList = ref([]);
const excludeKeyword = ref('');
const excludeForm = reactive({
  counterId: '',
  counterName: '',
  createUserId: 'admin',
});

const excludedCounterSet = computed(
  () => new Set(excludeList.value.map((x) => String(x.counterId || '').trim()))
);

const filteredExcludeList = computed(() => {
  const kw = excludeKeyword.value.toLowerCase();
  if (!kw) return excludeList.value;
  return excludeList.value.filter(
    (x) =>
      String(x.counterId || '').toLowerCase().includes(kw) ||
      String(x.counterName || '').toLowerCase().includes(kw) ||
      String(x.createUserId || '').toLowerCase().includes(kw)
  );
});

function checkCounterExcluded() {
  if (pointForm.counterId && excludedCounterSet.value.has(pointForm.counterId)) {
    showMessage(true, `提醒：專櫃 ${pointForm.counterId} 為排除專櫃，可能無法進行點數作業`);
  }
}

async function fetchExcludeList() {
  loadingList.value = true;
  try {
    excludeList.value = await bonusPointApi.getExcludeCounterList();
  } catch (err) {
    showMessage(true, `查詢排除專櫃清單失敗：${err.message}`);
  } finally {
    loadingList.value = false;
  }
}

async function handleAddExclude() {
  savingExclude.value = true;
  showMessage(false, '');
  try {
    await bonusPointApi.addExcludeCounter({
      counterId: excludeForm.counterId,
      counterName: excludeForm.counterName,
      createUserId: excludeForm.createUserId,
    });
    showMessage(false, `已新增排除專櫃：${excludeForm.counterId} - ${excludeForm.counterName}`);
    excludeForm.counterId = '';
    excludeForm.counterName = '';
    await fetchExcludeList();
  } catch (err) {
    showMessage(true, `新增排除專櫃失敗：${err.message}`);
  } finally {
    savingExclude.value = false;
  }
}

async function handleRemoveExclude(item) {
  if (!window.confirm(`確定移除排除專櫃「${item.counterId} - ${item.counterName}」？`)) {
    return;
  }
  removingId.value = item.counterId;
  showMessage(false, '');
  try {
    await bonusPointApi.removeExcludeCounter({
      counterId: item.counterId,
      counterName: item.counterName,
    });
    showMessage(false, `已移除排除專櫃：${item.counterId}`);
    await fetchExcludeList();
  } catch (err) {
    showMessage(true, `移除排除專櫃失敗：${err.message}`);
  } finally {
    removingId.value = '';
  }
}

async function handleHealthTest() {
  testing.value = true;
  try {
    const msg = await bonusPointApi.test();
    showMessage(false, `服務連線正常：${msg}`);
  } catch (err) {
    showMessage(true, `服務連線失敗：${err.message}`);
  } finally {
    testing.value = false;
  }
}

function switchToExclude() {
  activeTab.value = 'exclude';
  fetchExcludeList();
}

onMounted(() => {
  fetchExcludeList();
});
</script>

<style scoped>
.bonus-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.container {
  max-width: 1120px;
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
.mode-switch {
  display: flex;
  gap: 20px;
}
.radio-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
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
.warn-text {
  color: #dc2626;
  font-size: 12px;
}
.filter-row {
  max-width: 340px;
}
.form-actions,
.actions {
  grid-column: 1 / -1;
  display: flex;
  gap: 10px;
}
.mt-16 {
  margin-top: 16px;
}
.result-box {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 12px 14px;
}
.result-title {
  font-size: 12px;
  font-weight: 600;
  color: #4b5563;
  margin-bottom: 6px;
}
.result-box pre {
  margin: 0;
  font-size: 12px;
  overflow-x: auto;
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
.btn-sm {
  padding: 4px 9px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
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