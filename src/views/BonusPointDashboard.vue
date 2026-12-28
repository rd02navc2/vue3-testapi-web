<!-- src/views/BonusPointDashboard.vue -->
<template>
  <div class="bonus-dashboard">
    <header class="topbar">
      <div>
        <h1>Bonus 點數與排除專櫃 Dashboard</h1>
        <p class="subtitle">對應 /Surrounding/rest/bonus/Point 全 6 支 API</p>
      </div>
      <div class="topbar-actions">
        <button type="button" class="btn" :disabled="loading.test" @click="handleTest">
          {{ loading.test ? '測試中...' : '測試連線 (test)' }}
        </button>
        <label class="mock-toggle">
          <input type="checkbox" v-model="useMock" @change="onToggleMock" />
          <span>Mock 模式（{{ useMock ? '開啟' : '關閉' }}）</span>
        </label>
      </div>
    </header>

    <section v-if="banner.message" :class="['banner', `banner--${banner.type}`]">
      <span>{{ banner.message }}</span>
      <button type="button" @click="banner.message = ''">關閉</button>
    </section>

    <!-- 點數使用 / 點數加值 -->
    <section class="grid-2">
      <div class="panel">
        <h2>點數使用 (usePoint)</h2>
        <div class="form-grid">
          <label>
            館別 (center)
            <input v-model.trim="pointForm.center" type="text" placeholder="如 BY001" />
          </label>
          <label>
            專櫃代碼 (counterId)
            <input v-model.trim="pointForm.counterId" type="text" placeholder="如 C001" />
          </label>
          <label>
            會員卡號 (cardNo)
            <input v-model.trim="pointForm.cardNo" type="text" placeholder="如 M001001" />
          </label>
          <label>
            點數 (point)
            <input v-model.number="pointForm.point" type="number" min="1" />
          </label>
          <label>
            起始發票 (invoiceB)
            <input v-model.trim="pointForm.invoiceB" type="text" placeholder="選填" />
          </label>
          <label>
            結束發票 (invoiceE)
            <input v-model.trim="pointForm.invoiceE" type="text" placeholder="選填" />
          </label>
        </div>
        <div class="actions">
          <button type="button" class="btn btn--danger" :disabled="loading.usePoint" @click="handleUsePoint">
            {{ loading.usePoint ? '扣點中...' : '執行點數使用' }}
          </button>
          <button type="button" class="btn btn--primary" :disabled="loading.addPoint" @click="handleAddPoint">
            {{ loading.addPoint ? '加值中...' : '執行點數加值' }}
          </button>
        </div>
      </div>

      <div class="panel">
        <h2>新增排除專櫃 (excludeCounter/add)</h2>
        <div class="form-grid">
          <label>
            專櫃代碼 (counterId)
            <input v-model.trim="excludeForm.counterId" type="text" placeholder="如 E101" />
          </label>
          <label>
            專櫃名稱 (counterName)
            <input v-model.trim="excludeForm.counterName" type="text" placeholder="如 臨時快閃櫃" />
          </label>
          <label>
            建立人員 (createUserId)
            <input v-model.trim="excludeForm.createUserId" type="text" placeholder="davidchung" />
          </label>
        </div>
        <div class="actions">
          <button
            type="button"
            class="btn btn--primary"
            :disabled="loading.addExclude"
            @click="handleAddExclude"
          >
            {{ loading.addExclude ? '新增中...' : '新增排除專櫃' }}
          </button>
        </div>
      </div>
    </section>

    <!-- 排除專櫃清單與移除 -->
    <section class="panel">
      <div class="panel-header">
        <h2>排除專櫃清單 (excludeCounter/list &amp; remove)</h2>
        <button type="button" class="btn" :disabled="loading.list" @click="fetchExcludeList">
          {{ loading.list ? '載入中...' : '重新整理' }}
        </button>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>專櫃代碼 (counterId)</th>
              <th>專櫃名稱 (counterName)</th>
              <th>建立人員 (createUserId)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading.list">
              <td colspan="4" class="empty">載入中...</td>
            </tr>
            <tr v-else-if="excludeList.length === 0">
              <td colspan="4" class="empty">尚無排除專櫃資料</td>
            </tr>
            <tr v-for="row in excludeList" :key="row.counterId">
              <td>{{ row.counterId }}</td>
              <td>{{ row.counterName }}</td>
              <td>{{ row.createUserId }}</td>
              <td>
                <button
                  type="button"
                  class="btn btn--sm btn--danger"
                  :disabled="loading.removeId === row.counterId"
                  @click="handleRemoveExclude(row)"
                >
                  {{ loading.removeId === row.counterId ? '移除中...' : '移除' }}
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
import { onMounted, reactive, ref } from 'vue';
import {
  addExcludeCounter,
  addPoint,
  getExcludeCounterList,
  getUseMock,
  removeExcludeCounter,
  setUseMock,
  testBonusEndpoint,
  usePoint
} from '../api/bonusPointApi.js';

const useMock = ref(getUseMock());
const excludeList = ref([]);

const loading = reactive({
  test: false,
  list: false,
  usePoint: false,
  addPoint: false,
  addExclude: false,
  removeId: ''
});

const pointForm = reactive({
  center: 'BY001',
  counterId: 'C001',
  cardNo: 'M001001',
  point: 10,
  invoiceB: '',
  invoiceE: ''
});

const excludeForm = reactive({
  counterId: '',
  counterName: '',
  createUserId: 'davidchung'
});

const banner = reactive({
  type: 'info',
  message: ''
});

function showBanner(type, message) {
  banner.type = type;
  banner.message = message;
}

function onToggleMock() {
  setUseMock(useMock.value);
  showBanner('info', `已切換為 ${useMock.value ? 'Mock' : '真實後端'} 模式`);
  fetchExcludeList();
}

async function fetchExcludeList() {
  loading.list = true;
  try {
    const res = await getExcludeCounterList();
    if (!res.ok) {
      excludeList.value = [];
      showBanner('error', res.message || '查詢排除專櫃清單失敗');
      return;
    }
    const payload = res.data;
    if (payload && payload.code && payload.code !== '0') {
      excludeList.value = [];
      showBanner('error', payload.message || '查詢排除專櫃清單失敗');
      return;
    }
    excludeList.value = Array.isArray(payload?.data) ? payload.data : [];
  } catch (err) {
    excludeList.value = [];
    showBanner('error', err.message || '查詢排除專櫃清單發生例外');
  } finally {
    loading.list = false;
  }
}

async function handleUsePoint() {
  loading.usePoint = true;
  try {
    const res = await usePoint({ ...pointForm });
    if (res.ok) {
      showBanner('success', `點數使用完成（${pointForm.cardNo} / ${pointForm.point} 點）`);
    } else {
      showBanner('error', res.message || '點數使用失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '點數使用發生例外');
  } finally {
    loading.usePoint = false;
  }
}

async function handleAddPoint() {
  loading.addPoint = true;
  try {
    const res = await addPoint({ ...pointForm });
    if (res.ok) {
      showBanner('success', `點數加值完成（${pointForm.cardNo} / ${pointForm.point} 點）`);
    } else {
      showBanner('error', res.message || '點數加值失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '點數加值發生例外');
  } finally {
    loading.addPoint = false;
  }
}

async function handleAddExclude() {
  loading.addExclude = true;
  try {
    const res = await addExcludeCounter({ ...excludeForm });
    const dto = res.data;
    if (res.ok && (!dto?.code || dto.code === '0')) {
      showBanner('success', dto?.data || '新增排除專櫃成功');
      excludeForm.counterId = '';
      excludeForm.counterName = '';
      await fetchExcludeList();
    } else {
      showBanner('error', dto?.message || res.message || '新增排除專櫃失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '新增排除專櫃發生例外');
  } finally {
    loading.addExclude = false;
  }
}

async function handleRemoveExclude(row) {
  loading.removeId = row.counterId;
  try {
    const res = await removeExcludeCounter({
      counterId: row.counterId,
      counterName: row.counterName
    });
    const dto = res.data;
    if (res.ok && (!dto?.code || dto.code === '0')) {
      showBanner('success', dto?.data || `已移除專櫃 ${row.counterId}`);
      await fetchExcludeList();
    } else {
      showBanner('error', dto?.message || res.message || '移除排除專櫃失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '移除排除專櫃發生例外');
  } finally {
    loading.removeId = '';
  }
}

async function handleTest() {
  loading.test = true;
  try {
    const res = await testBonusEndpoint();
    if (res.ok) {
      showBanner('success', res.data?.text || '連線測試成功');
    } else {
      showBanner('error', res.message || '連線測試失敗');
    }
  } catch (err) {
    showBanner('error', err.message || '連線測試發生例外');
  } finally {
    loading.test = false;
  }
}

onMounted(() => {
  fetchExcludeList();
});
</script>

<style scoped>
.bonus-dashboard {
  max-width: 1120px;
  margin: 0 auto;
  padding: 24px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1f2937;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 20px;
}

.topbar h1 {
  margin: 0;
  font-size: 22px;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mock-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #f9fafb;
  font-size: 14px;
  cursor: pointer;
}

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 14px;
}

.banner--info {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e40af;
}

.banner--success {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
}

.banner--error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 18px;
  margin-bottom: 18px;
}

.panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 18px;
  margin-bottom: 18px;
}

.panel h2 {
  margin: 0 0 12px;
  font-size: 16px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.panel-header h2 {
  margin: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
  color: #374151;
}

input {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
}

.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 14px;
}

.btn {
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  font-size: 14px;
  background: #ffffff;
  cursor: pointer;
}

.btn--sm {
  padding: 5px 10px;
  font-size: 13px;
}

.btn--primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
}

.btn--danger {
  background: #dc2626;
  border-color: #dc2626;
  color: #ffffff;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

th,
td {
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}

th {
  background: #f9fafb;
  font-weight: 600;
}

.empty {
  text-align: center;
  color: #6b7280;
  padding: 24px;
}
</style>