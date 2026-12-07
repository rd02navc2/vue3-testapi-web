<template>
  <div class="cd-page">
    <header class="page-head">
      <div>
        <h2>部門、櫃位與合約查詢</h2>
        <span class="sub">查詢部門/櫃位清單、合約明細與費用項目、零鍵明細及依條件查合約</span>
      </div>
      <div class="tabs">
        <button :class="['tab', { active: section === 'contract' }]" @click="section = 'contract'">
          合約查詢與明細
        </button>
        <button :class="['tab', { active: section === 'deptCounter' }]" @click="section = 'deptCounter'">
          部門與櫃位清單
        </button>
        <button :class="['tab', { active: section === 'byCno' }]" @click="section = 'byCno'">
          依廠商/櫃位查合約
        </button>
      </div>
    </header>

    <!-- 區塊 A：合約清單 + 合約明細 + 零鍵明細 -->
    <section v-show="section === 'contract'" class="card">
      <form class="search-bar" @submit.prevent="fetchContracts(1)">
        <input
          v-model.trim="contractQuery.search_key"
          type="text"
          placeholder="輸入關鍵字搜尋合約..."
        />
        <select v-model="contractQuery.sord" @change="fetchContracts(1)">
          <option value="desc">樓層降冪 (desc)</option>
          <option value="asc">樓層升冪 (asc)</option>
        </select>
        <button type="submit" class="btn btn-primary" :disabled="loading">搜尋合約</button>
      </form>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>合約單號 (lnt01)</th>
              <th>樓層 (lnt09)</th>
              <th>部門 (oba01 / oba02)</th>
              <th>櫃位 (lnt06 / tqa02)</th>
              <th>廠商 (lnt04 / lne06)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="contractRows.length === 0">
              <td colspan="6" class="empty">查無合約資料</td>
            </tr>
            <tr v-for="(c, idx) in contractRows" :key="`${c.lnt01}-${idx}`">
              <td><strong>{{ c.lnt01 }}</strong></td>
              <td>{{ c.lnt09 }}</td>
              <td>{{ c.oba01 }} {{ c.oba02 }}</td>
              <td>{{ c.lnt06 }} {{ c.tqa02 }}</td>
              <td>{{ c.lnt04 }} {{ c.lne06 }}</td>
              <td class="ops">
                <button class="link-btn" @click="openContractDetail(c.lnt01)">合約明細</button>
                <button class="link-btn" @click="openZeroKeyDetail(c.lnt01)">零鍵明細</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <span>共 {{ contractPager.records }} 筆，第 {{ contractPager.page }} / {{ contractPager.total || 1 }} 頁</span>
        <div class="btns">
          <button class="btn btn-ghost btn-sm" :disabled="contractPager.page <= 1" @click="fetchContracts(contractPager.page - 1)">
            上一頁
          </button>
          <button class="btn btn-ghost btn-sm" :disabled="contractPager.page >= contractPager.total" @click="fetchContracts(contractPager.page + 1)">
            下一頁
          </button>
        </div>
      </div>
    </section>

    <!-- 區塊 B：部門與櫃位清單 -->
    <section v-show="section === 'deptCounter'" class="two-col">
      <div class="card">
        <div class="sub-head">
          <h3>部門清單</h3>
          <div class="inline-ctrls">
            <select v-model="deptQuery.sidx" @change="fetchDeptList">
              <option value="oba01">部門代號</option>
              <option value="lnt09">樓層</option>
              <option value="oba02">部門名稱</option>
            </select>
            <select v-model="deptQuery.sord" @change="fetchDeptList">
              <option value="ASC">ASC</option>
              <option value="DESC">DESC</option>
            </select>
          </div>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>樓層 (lnt09)</th>
              <th>部門代號 (oba01)</th>
              <th>部門名稱 (oba02)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(d, i) in deptRows" :key="i">
              <td>{{ d.lnt09 }}</td>
              <td>{{ d.oba01 }}</td>
              <td>{{ d.oba02 }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="card">
        <div class="sub-head">
          <h3>櫃位清單</h3>
          <form class="inline-ctrls" @submit.prevent="fetchCounterList">
            <input v-model.trim="counterQuery.search_key" type="text" placeholder="搜尋櫃位..." />
            <button type="submit" class="btn btn-primary btn-sm">查詢</button>
          </form>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>樓層</th>
                <th>部門</th>
                <th>櫃位代號/名稱</th>
                <th>生效起迄</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(ct, i) in counterRows" :key="i">
                <td>{{ ct.lnt09 }}</td>
                <td>{{ ct.oba01 }} {{ ct.oba02 }}</td>
                <td>{{ ct.lnt06 }} {{ ct.tqa02 }}</td>
                <td>{{ ct.lnt21 }} ~ {{ ct.lnt22 }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- 區塊 C：依廠商/櫃位/樓層查合約 -->
    <section v-show="section === 'byCno'" class="card">
      <form class="search-bar" @submit.prevent="fetchByCno">
        <input v-model.trim="cnoQuery.lnt04" type="text" placeholder="廠商代號 (lnt04)" />
        <input v-model.trim="cnoQuery.lnt06" type="text" placeholder="櫃位代號 (lnt06)" />
        <input v-model.trim="cnoQuery.lnt09" type="text" placeholder="樓層 (lnt09)" />
        <button type="submit" class="btn btn-primary" :disabled="loading">查詢合約</button>
      </form>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>合約單號</th>
              <th>廠商代號</th>
              <th>樓層</th>
              <th>部門</th>
              <th>櫃位</th>
              <th>合約起迄</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="cnoRows.length === 0">
              <td colspan="6" class="empty">查無符合條件的合約</td>
            </tr>
            <tr v-for="(item, idx) in cnoRows" :key="idx">
              <td><strong>{{ item.lnt01 }}</strong></td>
              <td>{{ item.lnt04 }}</td>
              <td>{{ item.lnt09 }}</td>
              <td>{{ item.oba01 }} {{ item.oba02 }}</td>
              <td>{{ item.lnt06 }} {{ item.tqa02 }}</td>
              <td>{{ item.lnt21 }} ~ {{ item.lnt22 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 合約明細 Modal -->
    <div v-if="detailModal.open" class="modal-mask">
      <div class="modal-card wide">
        <div class="modal-top">
          <h3>合約明細：{{ detailModal.data.lnt01 }}</h3>
          <button class="btn btn-ghost btn-sm" @click="detailModal.open = false">關閉</button>
        </div>
        <div class="kv-grid">
          <div><strong>樓層：</strong>{{ detailModal.data.lnt09 }}</div>
          <div><strong>櫃位：</strong>{{ detailModal.data.lnt06 }} {{ detailModal.data.tqa02 }}</div>
          <div><strong>廠商：</strong>{{ detailModal.data.lnt04 }} {{ detailModal.data.lne06 }}</div>
          <div><strong>合約期間：</strong>{{ detailModal.data.lnt21 }} ~ {{ detailModal.data.lnt22 }}</div>
          <div><strong>合約狀態：</strong>{{ detailModal.data.contract_status }}</div>
          <div><strong>ta_lnt02 / lnu04：</strong>{{ detailModal.data.ta_lnt02 }} / {{ detailModal.data.lnu04 }}</div>
          <div><strong>ta_lnt12 / lnt29：</strong>{{ detailModal.data.ta_lnt12 }} / {{ detailModal.data.lnt29 }}</div>
        </div>
        <h4>各項費用與抽成設定</h4>
        <div class="fee-grid">
          <div v-for="k in feeKeys" :key="k" class="fee-item">
            <span>{{ k }}</span>
            <strong>{{ detailModal.data[k] ?? '-' }}</strong>
          </div>
        </div>
      </div>
    </div>

    <!-- 零鍵明細 Modal -->
    <div v-if="zeroModal.open" class="modal-mask">
      <div class="modal-card wide">
        <div class="modal-top">
          <h3>零鍵明細 (tc_lnd01)：{{ zeroModal.lnt01 }}</h3>
          <button class="btn btn-ghost btn-sm" @click="zeroModal.open = false">關閉</button>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>tc_lnd01</th>
              <th>tc_lnd02</th>
              <th>tc_lnd03</th>
              <th>tc_lnd04</th>
              <th>tc_lnd07</th>
              <th>起日 (tc_lnd10)</th>
              <th>迄日 (tc_lnd11)</th>
              <th>tc_lnd12</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="zeroModal.rows.length === 0">
              <td colspan="8" class="empty">查無零鍵明細</td>
            </tr>
            <tr v-for="(z, i) in zeroModal.rows" :key="i">
              <td>{{ z.tc_lnd01 }}</td>
              <td>{{ z.tc_lnd02 }}</td>
              <td>{{ z.tc_lnd03 }}</td>
              <td>{{ z.tc_lnd04 }}</td>
              <td>{{ z.tc_lnd07 }}</td>
              <td>{{ z.tc_lnd10 }}</td>
              <td>{{ z.tc_lnd11 }}</td>
              <td>{{ z.tc_lnd12 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { catchApi } from '@/api/catchApi';

const feeKeys = [
  'credit_card_fee',
  'credit_card_installment_fee',
  'third_party_payment_fee',
  'ad_sponsor_fee',
  'sf_sponsor_fee',
  'md_sponsor_fee',
  'my_sponsor_fee',
  'fd_sponsor_fee',
  'sd_sponsor_fee',
  'anniversary_sponsor_fee',
  'pos_rent_fee',
  'packaging_fee',
  'dispatch_fee',
  'tableware_consumption_fee',
  'drainage_pipe_clear_fee',
  'disinfection_clean_fee',
  'management_fee',
  'ac_fee',
  'gas_fee',
  'water_fee',
  'electricity_fee',
  'mis_fee',
  'performance_fee',
];

const section = ref('contract');
const loading = ref(false);

// 合約清單
const contractQuery = reactive({ search_key: '', sord: 'desc' });
const contractRows = ref([]);
const contractPager = reactive({ page: 1, rows: 10, total: 1, records: 0 });

// 部門與櫃位
const deptQuery = reactive({ sidx: 'oba01', sord: 'ASC' });
const deptRows = ref([]);
const counterQuery = reactive({ search_key: '', sidx: 'lnt09', sord: 'ASC' });
const counterRows = ref([]);

// 依條件查合約
const cnoQuery = reactive({ lnt04: '', lnt06: '', lnt09: '' });
const cnoRows = ref([]);

// 明細視窗
const detailModal = reactive({ open: false, data: {} });
const zeroModal = reactive({ open: false, lnt01: '', rows: [] });

onMounted(async () => {
  await Promise.all([fetchContracts(1), fetchDeptList(), fetchCounterList()]);
});

async function fetchContracts(page = 1) {
  contractPager.page = page;
  loading.value = true;
  try {
    const res = await catchApi.getContractList({
      page: contractPager.page,
      rows: contractPager.rows,
      ...contractQuery,
    });
    contractRows.value = res.rows || [];
    contractPager.page = res.page || page;
    contractPager.total = res.total || 1;
    contractPager.records = res.records || 0;
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

async function fetchDeptList() {
  try {
    const res = await catchApi.getDeptList({ ...deptQuery });
    deptRows.value = res.rows || [];
  } catch (err) {
    alert(err.message);
  }
}

async function fetchCounterList() {
  try {
    const res = await catchApi.getCounterList({ ...counterQuery });
    counterRows.value = res.rows || [];
  } catch (err) {
    alert(err.message);
  }
}

async function fetchByCno() {
  loading.value = true;
  try {
    const res = await catchApi.getContractListByCNO({ ...cnoQuery });
    cnoRows.value = res.rows || [];
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

async function openContractDetail(lnt01) {
  loading.value = true;
  try {
    const res = await catchApi.getContractDetail(lnt01);
    detailModal.data = res || {};
    detailModal.open = true;
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}

async function openZeroKeyDetail(lnt01) {
  loading.value = true;
  try {
    const res = await catchApi.get0KeyDetail(lnt01);
    zeroModal.lnt01 = lnt01;
    zeroModal.rows = res.rows || [];
    zeroModal.open = true;
  } catch (err) {
    alert(err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.cd-page {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  margin-bottom: 16px;
}
.page-head h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  font-size: 12px;
  color: #6b7280;
}
.tabs {
  display: flex;
  gap: 6px;
}
.tab {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  padding: 6px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}
.tab.active {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}
.card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.two-col {
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: 16px;
}
.sub-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.sub-head h3 {
  margin: 0;
  font-size: 16px;
}
.inline-ctrls,
.search-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}
.inline-ctrls {
  margin-bottom: 0;
}
input,
select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 6px 10px;
  font-size: 13px;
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
  padding: 9px 12px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.ops {
  display: flex;
  gap: 8px;
}
.link-btn {
  background: none;
  border: none;
  color: #2563eb;
  cursor: pointer;
  text-decoration: underline;
  padding: 0;
  font-size: 12px;
}
.empty {
  text-align: center;
  padding: 24px;
  color: #9ca3af;
}
.pager {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 14px;
  font-size: 13px;
}
.btns {
  display: flex;
  gap: 8px;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 7px 14px;
  cursor: pointer;
  font-size: 13px;
}
.btn-sm {
  padding: 5px 10px;
  font-size: 12px;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-ghost {
  background: #e5e7eb;
  color: #374151;
}
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}
.modal-card.wide {
  background: #fff;
  width: 820px;
  max-width: 94vw;
  max-height: 86vh;
  overflow-y: auto;
  border-radius: 8px;
  padding: 22px;
}
.modal-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 10px;
  margin-bottom: 14px;
}
.modal-top h3 {
  margin: 0;
}
.kv-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px 16px;
  font-size: 13px;
  margin-bottom: 14px;
}
.fee-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  font-size: 12px;
}
.fee-item {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 5px;
  padding: 6px 10px;
  display: flex;
  justify-content: space-between;
}
</style>