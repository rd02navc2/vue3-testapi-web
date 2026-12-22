<template>
  <div class="parking-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>Parking 停車租賃與折抵 Dashboard</h1>
        <p class="dash-sub">完整串接全部 9 支 /Parking API、Mock 開關與本地假資料</p>
      </div>

      <div class="mock-box">
        <span :class="['mode-tag', useMock ? 'is-mock' : 'is-live']">
          {{ useMock ? 'MOCK 模式（本地假資料）' : 'LIVE 模式（後端 API）' }}
        </span>
        <label class="switch-label">
          <input
            type="checkbox"
            :checked="useMock"
            @change="handleToggleMock($event.target.checked)"
          />
          <span class="switch-track"></span>
          <span class="switch-text">Mock 開關</span>
        </label>
      </div>
    </header>

    <div v-if="banner.text" :class="['banner', `is-${banner.type}`]">
      <span>{{ banner.text }}</span>
      <button type="button" class="banner-x" @click="banner.text = ''">✕</button>
    </div>

    <!-- 1~3. 租賃車輛管理 -->
    <section class="panel">
      <div class="panel-head">
        <h2>租賃車輛管理 (getRentCar / saveRentCar / delRentCar)</h2>
        <div class="inline-actions">
          <input type="text" v-model.trim="rentForm.carNo" placeholder="車牌 (carNo)" />
          <input type="text" v-model.trim="rentForm.userName" placeholder="車主姓名" />
          <label class="chk">
            <input type="checkbox" v-model="rentForm.isUnlimitedDate" />
            <span>不限日期</span>
          </label>
          <input type="date" v-model="rentForm.startDate" />
          <input type="date" v-model="rentForm.endDate" />
          <button type="button" class="btn btn-primary btn-sm" :disabled="loading" @click="handleSaveRentCar">
            儲存車輛
          </button>
          <button type="button" class="btn btn-secondary btn-sm" :disabled="loading" @click="loadRentCar">
            重新載入
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>車牌</th>
              <th>車主</th>
              <th>不限日期</th>
              <th>起日</th>
              <th>迄日</th>
              <th>操作人員</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="rentRows.length === 0">
              <td colspan="7" class="empty-td">無租賃車輛資料</td>
            </tr>
            <tr v-for="row in rentRows" :key="row.car_no">
              <td><span class="mono">{{ row.car_no }}</span></td>
              <td>{{ row.user_name }}</td>
              <td>{{ row.is_unlimited_date }}</td>
              <td>{{ row.sale_s_date || '-' }}</td>
              <td>{{ row.sale_e_date || '-' }}</td>
              <td>{{ row.access_id }}</td>
              <td>
                <button type="button" class="btn btn-danger btn-sm" :disabled="loading" @click="handleDelRentCar(row.car_no)">
                  刪除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 4, 5, 7. 停車折抵設定 -->
    <section class="panel">
      <div class="panel-head">
        <h2>停車折抵設定 (getDiscSet / getDiscSetByID / saveDiscSet)</h2>
        <div class="inline-actions">
          <select v-model="discForm.status">
            <option value="I">新增 (I)</option>
            <option value="U">更新 (U)</option>
          </select>
          <input type="text" v-model.trim="discForm.disc_id" placeholder="折抵代號" />
          <input type="text" v-model.trim="discForm.disc_name" placeholder="折抵名稱" />
          <input type="text" v-model.trim="discForm.disc_desc" placeholder="折抵說明" />
          <input type="number" step="0.5" v-model.number="discForm.disc_hour" placeholder="時數" />
          <input type="text" v-model.trim="discForm.hour_max" placeholder="上限時數" />
          <input type="number" v-model.number="discForm.sort_order" placeholder="排序" />
          <label class="chk">
            <input type="checkbox" v-model="discForm.is_active" />
            <span>啟用</span>
          </label>
          <label class="chk">
            <input type="checkbox" v-model="discForm.is_unlimited_hour" />
            <span>不限時數</span>
          </label>
          <button type="button" class="btn btn-primary btn-sm" :disabled="loading" @click="handleSaveDiscSet">
            儲存設定
          </button>
        </div>
      </div>

      <div class="chips">
        <button
          v-for="item in discSetRows"
          :key="item.disc_id"
          type="button"
          class="chip-btn"
          :disabled="loading"
          @click="handleLoadDiscSetByID(item.disc_id)"
        >
          {{ item.disc_id }} - {{ item.disc_name }}
        </button>
      </div>
    </section>

    <!-- 6, 8. 停車折抵試算與執行 -->
    <section class="panel">
      <div class="panel-head">
        <h2>停車折抵試算與更新 (getDiscExec / updateDiscExec)</h2>
        <div class="inline-actions">
          <input type="text" v-model.trim="execForm.card_id" placeholder="卡號 (card_id)" />
          <input type="text" v-model.trim="execForm.car_no" placeholder="車號 (car_no)" />
          <input type="text" v-model.trim="execForm.disc_id" placeholder="折抵代號 (disc_id)" />
          <input type="number" v-model.number="execForm.p_no" placeholder="p_no" />
          <button type="button" class="btn btn-primary btn-sm" :disabled="loading" @click="handleGetDiscExec">
            試算 (getDiscExec)
          </button>
          <button type="button" class="btn btn-success btn-sm" :disabled="loading" @click="handleUpdateDiscExec('Y')">
            套用折抵 (Y)
          </button>
          <button type="button" class="btn btn-danger btn-sm" :disabled="loading" @click="handleUpdateDiscExec('N')">
            取消折抵 (N)
          </button>
        </div>
      </div>

      <div class="grid-4">
        <div class="kv"><strong>入場：</strong>{{ execResult.enter_date || '-' }}</div>
        <div class="kv"><strong>出場：</strong>{{ execResult.exit_date || '-' }}</div>
        <div class="kv"><strong>停車費：</strong>{{ execResult.parking_fee ?? 0 }}</div>
        <div class="kv"><strong>應付金額：</strong>{{ execResult.parking_pay ?? 0 }}</div>
      </div>
    </section>

    <!-- 9. 車號歷史紀錄 -->
    <section class="panel">
      <div class="panel-head">
        <h2>車號歷史紀錄 (getHistByCarNO)</h2>
        <div class="inline-actions">
          <input type="text" v-model.trim="histFilter.car_no" placeholder="輸入車號" />
          <button type="button" class="btn btn-secondary btn-sm" :disabled="loading" @click="loadHistByCarNO">
            查詢歷史
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>車號</th>
              <th>入場時間</th>
              <th>出場時間</th>
              <th>卡號</th>
              <th>折抵代號</th>
              <th>折抵名稱</th>
              <th>折抵時數</th>
              <th>已使用</th>
              <th>操作人員</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="histRows.length === 0">
              <td colspan="9" class="empty-td">無歷史紀錄</td>
            </tr>
            <tr v-for="(row, idx) in histRows" :key="`hist-${idx}`">
              <td><span class="mono">{{ row.car_no }}</span></td>
              <td>{{ row.enter_date || '-' }}</td>
              <td>{{ row.exit_date || '-' }}</td>
              <td>{{ row.card_id || '-' }}</td>
              <td>{{ row.disc_id || '-' }}</td>
              <td>{{ row.disc_name || '-' }}</td>
              <td>{{ row.disc_hour ?? 0 }}</td>
              <td>{{ row.is_used || '-' }}</td>
              <td>{{ row.access_id || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  getUseMock,
  setUseMock,
  delRentCar,
  saveRentCar,
  getRentCar,
  getDiscSet,
  getDiscSetByID,
  getDiscExec,
  saveDiscSet,
  updateDiscExec,
  getHistByCarNO,
} from '../api/parkingApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const rentRows = ref([]);
const rentForm = reactive({
  carNo: 'ABC-1234',
  userName: '王大明',
  isUnlimitedDate: false,
  startDate: '2026-01-01',
  endDate: '2026-12-31',
});

const discSetRows = ref([]);
const discForm = reactive({
  status: 'U',
  disc_id: 'D01',
  disc_name: '消費滿千折 1 小時',
  disc_desc: '當日憑發票折抵 1 小時',
  disc_hour: 1,
  is_active: true,
  is_unlimited_hour: false,
  hour_max: '4',
  sort_order: 1,
});

const execForm = reactive({
  card_id: '770800001001',
  car_no: 'ABC-1234',
  disc_id: 'D01',
  p_no: 1001,
});
const execResult = ref({});

const histFilter = reactive({
  car_no: 'ABC-1234',
});
const histRows = ref([]);

function showBanner(type, text) {
  banner.value = { type, text };
}

async function loadRentCar() {
  try {
    const res = await getRentCar({});
    if (res?.Success === 'Y') {
      rentRows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showBanner('error', res?.ErrorMessage || '載入租賃車輛失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  }
}

async function handleSaveRentCar() {
  loading.value = true;
  try {
    const res = await saveRentCar({ ...rentForm });
    if (res?.Success === 'Y') {
      await loadRentCar();
      showBanner('success', `已儲存租賃車輛 ${rentForm.carNo}`);
    } else {
      showBanner('error', res?.ErrorMessage || '儲存租賃車輛失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function handleDelRentCar(carNo) {
  loading.value = true;
  try {
    const res = await delRentCar({ carNo });
    if (res?.Success === 'Y') {
      await loadRentCar();
      showBanner('info', `已刪除租賃車輛 ${carNo}`);
    } else {
      showBanner('error', res?.ErrorMessage || '刪除失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function loadDiscSet() {
  try {
    const res = await getDiscSet({}, { page: 1, rows: 50 });
    if (res?.Success === 'Y') {
      discSetRows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showBanner('error', res?.ErrorMessage || '載入折抵設定失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  }
}

async function handleLoadDiscSetByID(discId) {
  loading.value = true;
  try {
    const res = await getDiscSetByID({ disc_id: discId });
    if (res?.Success === 'Y') {
      discForm.status = 'U';
      discForm.disc_id = res.disc_id;
      discForm.disc_name = res.disc_name;
      discForm.disc_desc = res.disc_desc || '';
      discForm.disc_hour = Number(res.disc_hour || 0);
      discForm.is_active = res.is_active === 'Y';
      discForm.is_unlimited_hour = res.is_unlimited_hour === 'Y';
      discForm.hour_max = String(res.hour_max ?? '');
      discForm.sort_order = Number(res.sort_order || 0);
      showBanner('info', `已載入折抵設定 ${discId}`);
    } else {
      showBanner('error', res?.ErrorMessage || `查無折抵設定 ${discId}`);
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function handleSaveDiscSet() {
  loading.value = true;
  try {
    const res = await saveDiscSet({ ...discForm });
    if (res?.Success === 'Y') {
      await loadDiscSet();
      showBanner('success', `已儲存折抵設定 ${discForm.disc_id}`);
    } else {
      showBanner('error', res?.ErrorMessage || '儲存折抵設定失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function handleGetDiscExec() {
  try {
    const res = await getDiscExec({
      card_id: execForm.card_id,
      car_no: execForm.car_no,
    });
    if (res?.Success === 'Y' || res?.Success === 'R') {
      execResult.value = res;
      showBanner('info', '已完成停車折抵試算');
    } else {
      showBanner('error', res?.ErrorMessage || '試算失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  }
}

async function handleUpdateDiscExec(isChecked) {
  loading.value = true;
  try {
    const res = await updateDiscExec({
      is_checkd: isChecked,
      p_no: execForm.p_no,
      car_no: execForm.car_no,
      card_id: execForm.card_id,
      disc_id: execForm.disc_id,
    });
    if (res?.Success === 'Y') {
      execResult.value = res;
      await loadHistByCarNO();
      showBanner('success', isChecked === 'Y' ? '已套用停車折抵' : '已取消停車折抵');
    } else {
      showBanner('error', res?.ErrorMessage || '更新折抵狀態失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function loadHistByCarNO() {
  try {
    const res = await getHistByCarNO({
      car_no: histFilter.car_no,
      page: 1,
      rows: 20,
    });
    if (res?.Success === 'Y') {
      histRows.value = Array.isArray(res.rows) ? res.rows : [];
    } else {
      showBanner('error', res?.ErrorMessage || '查詢歷史紀錄失敗');
    }
  } catch (err) {
    showBanner('error', err.message);
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadAll();
}

async function loadAll() {
  loading.value = true;
  try {
    await Promise.all([loadRentCar(), loadDiscSet(), loadHistByCarNO()]);
    await handleGetDiscExec();
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadAll();
});
</script>

<style scoped>
.parking-dashboard-view {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dash-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
.dash-header h1 { margin: 0; font-size: 21px; font-weight: 700; }
.dash-sub { margin: 4px 0 0; font-size: 13px; color: #6b7280; }

.mock-box { display: flex; align-items: center; gap: 12px; background: #fff; padding: 8px 14px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
.mode-tag { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
.mode-tag.is-mock { background: #fef3c7; color: #92400e; }
.mode-tag.is-live { background: #dcfce7; color: #166534; }

.switch-label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
.switch-label input { display: none; }
.switch-track { position: relative; width: 38px; height: 20px; background: #cbd5e1; border-radius: 999px; transition: 0.2s; }
.switch-track::after { content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; background: #fff; border-radius: 50%; transition: 0.2s; }
.switch-label input:checked + .switch-track { background: #2563eb; }
.switch-label input:checked + .switch-track::after { transform: translateX(18px); }
.switch-text { font-size: 13px; font-weight: 600; }

.banner { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 13px; font-weight: 600; }
.banner.is-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
.banner.is-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.banner.is-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.banner-x { background: none; border: none; cursor: pointer; color: inherit; }

.panel { background: #fff; border-radius: 10px; padding: 16px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06); margin-bottom: 16px; }
.panel-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.panel-head h2 { margin: 0; font-size: 15px; font-weight: 700; }

.inline-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
.kv { font-size: 13px; background: #f8fafc; padding: 8px 10px; border-radius: 6px; border: 1px solid #e2e8f0; }
.chk { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; }

.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip-btn { padding: 6px 10px; border-radius: 999px; border: 1px solid #cbd5e1; background: #f8fafc; font-size: 12px; font-weight: 600; cursor: pointer; }
.chip-btn:hover { background: #eff6ff; border-color: #2563eb; color: #1d4ed8; }

input, select { padding: 6px 8px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 13px; background: #fff; }
.btn { height: 34px; padding: 0 12px; border: none; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; }
.btn-sm { height: 28px; padding: 0 8px; font-size: 12px; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #4b5563; color: #fff; }
.btn-success { background: #059669; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }

.table-wrap { overflow-x: auto; }
.tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
.tbl th, .tbl td { padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: left; }
.tbl th { background: #f9fafb; font-weight: 600; color: #374151; white-space: nowrap; }

.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12px; font-weight: 600; background: #eef2ff; color: #3730a3; padding: 2px 6px; border-radius: 4px; }
.empty-td { text-align: center !important; padding: 18px !important; color: #6b7280; }
</style>