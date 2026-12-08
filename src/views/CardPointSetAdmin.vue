<template>
  <div class="card-admin-page">
    <header class="top-header">
      <div>
        <h2>卡片點數規則設定</h2>
        <span class="subtitle">維護卡片活動序號、檔期/星期規則、點數倍率、每週上限與達標門檻</span>
      </div>
      <div class="header-actions">
        <button class="btn btn-primary" @click="startCreate">+ 新增卡片規則</button>
        <button class="btn btn-ghost" :disabled="loading" @click="loadCardList">重新整理</button>
      </div>
    </header>

    <div v-if="feedback.msg" :class="['banner-msg', feedback.ok ? 'ok' : 'err']">
      {{ feedback.msg }}
    </div>

    <div class="split-grid">
      <!-- 左側：卡片設定清單 -->
      <aside class="panel list-panel">
        <div class="panel-header">
          <span>卡片設定清單 ({{ cardList.length }})</span>
          <div class="sort-controls">
            <select v-model="sort.sidx" class="mini-select" @change="loadCardList">
              <option value="sort_order">排序順序</option>
              <option value="card_id">卡別代號</option>
              <option value="sno">活動序號</option>
              <option value="card_name">卡片名稱</option>
            </select>
            <button class="mini-btn" @click="toggleSortOrder">
              {{ sort.sord === 'ASC' ? '↑' : '↓' }}
            </button>
          </div>
        </div>

        <ul class="card-items">
          <li
            v-if="cardList.length === 0"
            class="empty-item"
          >
            尚無卡片設定資料
          </li>
          <li
            v-for="item in cardList"
            :key="`${item.card_id}-${item.sno}`"
            :class="[
              'card-item',
              { active: isSelected(item) },
            ]"
            @click="selectCard(item)"
          >
            <div class="item-top">
              <strong class="card-id">{{ item.card_id }}</strong>
              <span class="sno-tag">{{ item.sno }}</span>
            </div>
            <div class="item-name">{{ item.card_name || '未命名卡片' }}</div>
          </li>
        </ul>
      </aside>

      <!-- 右側：卡片點數規則表單 -->
      <main class="panel form-panel">
        <div class="form-panel-head">
          <h3>
            {{ mode === 'I' ? '新增卡片規則 (I)' : `編輯卡片規則 (U)：${form.card_id} / ${form.sno}` }}
          </h3>
          <div v-if="metaInfo.access_id || metaInfo.access_date" class="audit-meta">
            <span>最後異動：{{ metaInfo.access_id || '-' }}</span>
            <span v-if="metaInfo.access_date">（{{ metaInfo.access_date }}）</span>
          </div>
        </div>

        <form @submit.prevent="handleSave">
          <!-- 基本識別與狀態 -->
          <div class="section-box">
            <h4>基本設定</h4>
            <div class="grid-4">
              <div class="field">
                <label>卡別代號 (card_id) *</label>
                <input
                  v-model.trim="form.card_id"
                  type="text"
                  required
                  :disabled="mode === 'U'"
                  placeholder="例如：VIP01"
                />
              </div>

              <div class="field">
                <label>活動序號 (sno) *</label>
                <input
                  v-model.trim="form.sno"
                  type="text"
                  required
                  :disabled="mode === 'U'"
                  placeholder="例如：S202601"
                />
              </div>

              <div class="field">
                <label>卡片名稱 (card_name)</label>
                <input
                  v-model.trim="form.card_name"
                  type="text"
                  placeholder="例如：尊榮聯名卡"
                />
              </div>

              <div class="field">
                <label>顯示排序 (sort_order)</label>
                <input
                  v-model.number="form.sort_order"
                  type="number"
                  min="0"
                />
              </div>
            </div>

            <div class="check-row">
              <label class="checkbox-label">
                <input v-model="form.is_active" type="checkbox" />
                <span>啟用此卡片規則 (is_active)</span>
              </label>
            </div>
          </div>

          <!-- 有效期間與星期設定 -->
          <div class="section-box">
            <h4>有效期間與開放星期</h4>
            <div class="grid-3">
              <div class="field">
                <label>起始日期 (sale_s_date)</label>
                <input
                  v-model="form.sale_s_date"
                  type="date"
                  :disabled="form.is_unlimited_date"
                />
              </div>

              <div class="field">
                <label>結束日期 (sale_e_date)</label>
                <input
                  v-model="form.sale_e_date"
                  type="date"
                  :disabled="form.is_unlimited_date"
                />
              </div>

              <div class="field align-end">
                <label class="checkbox-label">
                  <input v-model="form.is_unlimited_date" type="checkbox" />
                  <span>不限日期期間 (is_unlimited_date)</span>
                </label>
              </div>
            </div>

            <div class="field" style="margin-top: 12px">
              <label>開放星期設定</label>
              <div class="week-group">
                <label v-for="w in weekOptions" :key="w.key" class="checkbox-label">
                  <input v-model="form[w.key]" type="checkbox" />
                  <span>{{ w.label }}</span>
                </label>
              </div>
            </div>
          </div>

          <!-- 點數與門檻規則 -->
          <div class="section-box">
            <h4>點數倍率、每週上限與達標金額</h4>
            <div class="grid-2">
              <div class="field">
                <label>點數倍率 (point_bet)</label>
                <input
                  v-model="form.point_bet"
                  type="number"
                  step="any"
                  placeholder="例如：1 或 2.5"
                />
              </div>

              <div class="field">
                <label>每週點數上限 (week_point_max)</label>
                <div class="inline-combo">
                  <input
                    v-model="form.week_point_max"
                    type="number"
                    step="1"
                    :disabled="form.is_unlimited_point"
                    placeholder="輸入上限點數"
                  />
                  <label class="checkbox-label nowrap">
                    <input v-model="form.is_unlimited_point" type="checkbox" />
                    <span>點數無上限</span>
                  </label>
                </div>
              </div>

              <div class="field">
                <label>達標門檻金額 (reach_price)</label>
                <div class="inline-combo">
                  <input
                    v-model="form.reach_price"
                    type="number"
                    step="1"
                    :disabled="form.is_unlimited_price"
                    placeholder="輸入達標金額"
                  />
                  <label class="checkbox-label nowrap">
                    <input v-model="form.is_unlimited_price" type="checkbox" />
                    <span>金額無上限</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div class="form-footer">
            <button type="button" class="btn btn-ghost" @click="startCreate">清空 / 新增模式</button>
            <button type="submit" class="btn btn-success" :disabled="saving">
              {{ saving ? '儲存中...' : mode === 'I' ? '確認新增' : '儲存修改' }}
            </button>
          </div>
        </form>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { cardApi2 } from '@/api/cardApi2';

const weekOptions = [
  { key: 'w_1', label: '週一' },
  { key: 'w_2', label: '週二' },
  { key: 'w_3', label: '週三' },
  { key: 'w_4', label: '週四' },
  { key: 'w_5', label: '週五' },
  { key: 'w_6', label: '週六' },
  { key: 'w_7', label: '週日' },
];

const loading = ref(false);
const saving = ref(false);
const cardList = ref([]);
const mode = ref('I'); // 'I' 新增 | 'U' 修改

const sort = reactive({
  sidx: 'sort_order',
  sord: 'ASC',
});

const feedback = reactive({
  ok: true,
  msg: '',
});

const metaInfo = reactive({
  access_id: '',
  access_date: '',
});

const createDefaultForm = () => ({
  card_id: '',
  sno: '',
  card_name: '',
  sort_order: 0,
  is_active: true,
  is_unlimited_date: false,
  sale_s_date: '',
  sale_e_date: '',
  w_1: true,
  w_2: true,
  w_3: true,
  w_4: true,
  w_5: true,
  w_6: true,
  w_7: true,
  point_bet: '',
  is_unlimited_point: false,
  week_point_max: '',
  is_unlimited_price: false,
  reach_price: '',
});

const form = reactive(createDefaultForm());

const ynToBool = (val) => {
  if (typeof val === 'boolean') return val;
  if (val === undefined || val === null || val === '') return true;
  return String(val).trim().toUpperCase() !== 'N' && String(val).trim().toLowerCase() !== 'false';
};

const isSelected = (item) =>
  mode.value === 'U' && form.card_id === item.card_id && form.sno === item.sno;

onMounted(async () => {
  await loadCardList();
  if (cardList.value.length > 0) {
    await selectCard(cardList.value[0]);
  }
});

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

async function loadCardList() {
  loading.value = true;
  try {
    const res = await cardApi.getCard({
      sidx: sort.sidx,
      sord: sort.sord,
    });
    cardList.value = res.rows || [];
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

function toggleSortOrder() {
  sort.sord = sort.sord === 'ASC' ? 'DESC' : 'ASC';
  loadCardList();
}

function startCreate() {
  mode.value = 'I';
  metaInfo.access_id = '';
  metaInfo.access_date = '';
  Object.assign(form, createDefaultForm());
  setFeedback(true, '');
}

async function selectCard(item) {
  loading.value = true;
  setFeedback(true, '');
  try {
    const detail = await cardApi.getCardByID(item.card_id, item.sno);
    mode.value = 'U';
    Object.assign(form, {
      card_id: detail.card_id ?? item.card_id ?? '',
      sno: detail.sno ?? item.sno ?? '',
      card_name: detail.card_name ?? item.card_name ?? '',
      sort_order: detail.sort_order ?? 0,
      is_active: ynToBool(detail.is_active),
      is_unlimited_date: ynToBool(detail.is_unlimited_date),
      sale_s_date: detail.sale_s_date || '',
      sale_e_date: detail.sale_e_date || '',
      w_1: ynToBool(detail.w_1),
      w_2: ynToBool(detail.w_2),
      w_3: ynToBool(detail.w_3),
      w_4: ynToBool(detail.w_4),
      w_5: ynToBool(detail.w_5),
      w_6: ynToBool(detail.w_6),
      w_7: ynToBool(detail.w_7),
      point_bet: detail.point_bet ?? '',
      is_unlimited_point: ynToBool(detail.is_unlimited_point),
      week_point_max: detail.week_point_max ?? '',
      is_unlimited_price: ynToBool(detail.is_unlimited_price),
      reach_price: detail.reach_price ?? '',
    });
    metaInfo.access_id = detail.access_id || '';
    metaInfo.access_date = detail.access_date || '';
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    loading.value = false;
  }
}

async function handleSave() {
  saving.value = true;
  setFeedback(true, '');
  try {
    const payload = {
      status: mode.value,
      card_id: form.card_id,
      sno: form.sno,
      card_name: form.card_name,
      sort_order: Number(form.sort_order ?? 0),
      is_active: String(form.is_active),
      is_unlimited_date: String(form.is_unlimited_date),
      sale_s_date: form.is_unlimited_date ? '' : (form.sale_s_date || ''),
      sale_e_date: form.is_unlimited_date ? '' : (form.sale_e_date || ''),
      w_1: String(form.w_1),
      w_2: String(form.w_2),
      w_3: String(form.w_3),
      w_4: String(form.w_4),
      w_5: String(form.w_5),
      w_6: String(form.w_6),
      w_7: String(form.w_7),
      point_bet: form.point_bet === '' ? '' : String(form.point_bet),
      is_unlimited_point: String(form.is_unlimited_point),
      week_point_max:
        form.is_unlimited_point || form.week_point_max === '' ? '' : String(form.week_point_max),
      is_unlimited_price: String(form.is_unlimited_price),
      reach_price:
        form.is_unlimited_price || form.reach_price === '' ? '' : String(form.reach_price),
    };

    await cardApi.saveCard(payload);
    mode.value = 'U';
    setFeedback(true, `卡片規則 [${form.card_id} / ${form.sno}] 儲存成功`);
    await loadCardList();
    await selectCard({ card_id: form.card_id, sno: form.sno, card_name: form.card_name });
  } catch (err) {
    setFeedback(false, err.message);
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.card-admin-page {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.top-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  margin-bottom: 14px;
}
.top-header h2 {
  margin: 0;
  font-size: 20px;
}
.subtitle {
  font-size: 12px;
  color: #6b7280;
}
.header-actions {
  display: flex;
  gap: 8px;
}
.banner-msg {
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 13px;
}
.banner-msg.ok {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}
.banner-msg.err {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.split-grid {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 16px;
}
.panel {
  background: #fff;
  border-radius: 8px;
  padding: 18px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  font-size: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 10px;
}
.sort-controls {
  display: flex;
  gap: 4px;
}
.mini-select {
  border: 1px solid #d1d5db;
  border-radius: 4px;
  padding: 3px 6px;
  font-size: 12px;
}
.mini-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  border-radius: 4px;
  padding: 3px 7px;
  cursor: pointer;
  font-size: 12px;
}
.card-items {
  list-style: none;
  padding: 0;
  margin: 0;
  max-height: 72vh;
  overflow-y: auto;
}
.card-item {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 10px 12px;
  margin-bottom: 8px;
  cursor: pointer;
}
.card-item:hover {
  border-color: #60a5fa;
}
.card-item.active {
  background: #eff6ff;
  border-color: #2563eb;
}
.item-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}
.sno-tag {
  font-size: 11px;
  background: #e5e7eb;
  color: #374151;
  padding: 1px 7px;
  border-radius: 10px;
}
.item-name {
  font-size: 13px;
  color: #4b5563;
}
.empty-item {
  text-align: center;
  color: #9ca3af;
  padding: 24px 0;
  font-size: 13px;
}
.form-panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 16px;
}
.form-panel-head h3 {
  margin: 0;
  font-size: 16px;
}
.audit-meta {
  font-size: 12px;
  color: #6b7280;
}
.section-box {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 14px 16px;
  margin-bottom: 14px;
  background: #fcfcfd;
}
.section-box h4 {
  margin: 0 0 12px;
  font-size: 14px;
  color: #111827;
}
.grid-4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}
.grid-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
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
.field input[type="text"],
.field input[type="number"],
.field input[type="date"] {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.field input:disabled {
  background: #f3f4f6;
  color: #6b7280;
}
.align-end {
  justify-content: flex-end;
}
.check-row {
  margin-top: 12px;
}
.week-group {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}
.checkbox-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  font-weight: 400 !important;
  cursor: pointer;
}
.nowrap {
  white-space: nowrap;
}
.inline-combo {
  display: flex;
  align-items: center;
  gap: 10px;
}
.inline-combo input {
  flex: 1;
}
.form-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 16px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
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
.btn-ghost {
  background: #f3f4f6;
  color: #374151;
}
</style>