<template>
  <div class="catch-dashboard-view">
    <header class="dash-header">
      <div>
        <h1>Catch 營運分析與合約查詢 Dashboard</h1>
        <p class="dash-sub">完整串接 11 支 /Catch API、Mock 開關與本地假資料</p>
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
      <button class="banner-x" @click="banner.text = ''">✕</button>
    </div>

    <!-- 共用查詢條件列 -->
    <section class="panel">
      <div class="filter-grid">
        <div class="field">
          <label for="saleSDate">起始日期 (sale_s_date)</label>
          <input id="saleSDate" type="date" v-model="filters.sale_s_date" />
        </div>
        <div class="field">
          <label for="saleEDate">結束日期 (sale_e_date)</label>
          <input id="saleEDate" type="date" v-model="filters.sale_e_date" />
        </div>
        <div class="field">
          <label for="counterId">櫃位代號 (search_counterid)</label>
          <input id="counterId" type="text" v-model.trim="filters.search_counterid" placeholder="例如 C101" />
        </div>
        <div class="field">
          <label for="searchKey">關鍵字 (search_key)</label>
          <input id="searchKey" type="text" v-model.trim="filters.search_key" placeholder="合約/廠商/櫃位" />
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" :disabled="loading" @click="loadAll">
            {{ loading ? '查詢中...' : '全部重新查詢' }}
          </button>
        </div>
      </div>
    </section>

    <!-- 1. 產品排行 (getProductRank) -->
    <section class="panel">
      <div class="panel-head">
        <h2>產品排行 (POST /Catch/getProductRank)</h2>
        <button class="btn btn-primary" :disabled="loading" @click="loadProductRank">
          查詢產品排行
        </button>
      </div>
      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>品號 (tc_psb19)</th>
              <th>品名 (ima02)</th>
              <th>銷量 (tc_psb09)</th>
              <th>銷額 (tc_psb13)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="productRankRows.length === 0">
              <td colspan="4" class="empty-td">無產品排行資料</td>
            </tr>
            <tr v-for="(p, idx) in productRankRows" :key="`pr-${p.tc_psb19}-${idx}`">
              <td><span class="mono">{{ p.tc_psb19 }}</span></td>
              <td>{{ p.ima02 }}</td>
              <td>{{ p.tc_psb09 }}</td>
              <td>{{ p.tc_psb13 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 2. 會員清單 (getMemberList) -->
    <section class="panel">
      <div class="panel-head">
        <h2>會員清單 (POST /Catch/getMemberList)</h2>
        <button class="btn btn-primary" :disabled="loading" @click="loadMemberList">
          查詢會員清單
        </button>
      </div>
      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>卡號 (lpk01)</th>
              <th>姓名 (lpk04)</th>
              <th>生日 (lpk05)</th>
              <th>性別 (sex)</th>
              <th>年齡 (age)</th>
              <th>消費次數 (lpk01_cnt)</th>
              <th>消費金額 (tc_psb08)</th>
              <th>拒收DM (noDM)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="memberRows.length === 0">
              <td colspan="8" class="empty-td">無會員清單資料</td>
            </tr>
            <tr v-for="(m, idx) in memberRows" :key="`m-${m.lpk01}-${idx}`">
              <td><span class="mono">{{ m.lpk01 }}</span></td>
              <td>{{ m.lpk04 }}</td>
              <td>{{ m.lpk05 || '-' }}</td>
              <td>{{ m.sex || '-' }}</td>
              <td>{{ m.age ?? '-' }}</td>
              <td>{{ m.lpk01_cnt ?? 0 }}</td>
              <td>{{ m.tc_psb08 ?? 0 }}</td>
              <td>{{ m.noDM || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 3 & 4. 部門清單與櫃位清單 (getDeptList / getCounterList) -->
    <div class="two-col">
      <section class="panel">
        <div class="panel-head">
          <h2>部門清單 (getDeptList)</h2>
          <button class="btn btn-secondary" :disabled="loading" @click="loadDeptList">查詢</button>
        </div>
        <div class="table-wrap">
          <table class="tbl">
            <thead>
              <tr>
                <th>樓層 (lnt09)</th>
                <th>部門代號 (oba01)</th>
                <th>部門名稱 (oba02)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="deptRows.length === 0">
                <td colspan="3" class="empty-td">無部門資料</td>
              </tr>
              <tr v-for="(d, idx) in deptRows" :key="`d-${d.oba01}-${idx}`">
                <td>{{ d.lnt09 }}</td>
                <td><span class="mono">{{ d.oba01 }}</span></td>
                <td>{{ d.oba02 }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2>櫃位清單 (getCounterList)</h2>
          <button class="btn btn-secondary" :disabled="loading" @click="loadCounterList">查詢</button>
        </div>
        <div class="table-wrap">
          <table class="tbl">
            <thead>
              <tr>
                <th>樓層</th>
                <th>櫃號 (lnt06)</th>
                <th>櫃位名稱 (tqa02)</th>
                <th>合約起迄</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="counterRows.length === 0">
                <td colspan="4" class="empty-td">無櫃位資料</td>
              </tr>
              <tr v-for="(c, idx) in counterRows" :key="`c-${c.lnt06}-${idx}`">
                <td>{{ c.lnt09 }}</td>
                <td><span class="mono">{{ c.lnt06 }}</span></td>
                <td>{{ c.tqa02 }}</td>
                <td>{{ c.lnt21 }} ~ {{ c.lnt22 }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <!-- 5, 6, 7. 部門交易 / 會員購買 / 會員年齡層分析 -->
    <section class="panel">
      <div class="panel-head">
        <h2>部門交易資訊 (POST /Catch/getDeptTransaction)</h2>
        <button class="btn btn-primary" :disabled="loading" @click="loadDeptTransaction">
          查詢部門交易
        </button>
      </div>
      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>樓層 (lnt09)</th>
              <th>部門名稱 (oba02)</th>
              <th>預算 (lnt33)</th>
              <th>交易額1 (tc_psa08_1)</th>
              <th>交易額2 (tc_psa08_2)</th>
              <th>筆數1 (cnt1)</th>
              <th>筆數2 (cnt2)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="deptTxRows.length === 0">
              <td colspan="7" class="empty-td">無部門交易資料</td>
            </tr>
            <tr v-for="(tx, idx) in deptTxRows" :key="`tx-${tx.lnt09}-${idx}`">
              <td>{{ tx.lnt09 }}</td>
              <td>{{ tx.oba02 }}</td>
              <td>{{ tx.lnt33 }}</td>
              <td>{{ tx.tc_psa08_1 }}</td>
              <td>{{ tx.tc_psa08_2 }}</td>
              <td>{{ tx.tc_psa08_cnt1 }}</td>
              <td>{{ tx.tc_psa08_cnt2 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="two-col">
      <section class="panel">
        <div class="panel-head">
          <h2>會員購買記錄 (getMemberBuy)</h2>
          <button class="btn btn-secondary" :disabled="loading" @click="loadMemberBuy">查詢</button>
        </div>
        <div class="table-wrap">
          <table class="tbl">
            <thead>
              <tr>
                <th>部門</th>
                <th>消費額 (tc_psa08)</th>
                <th>客單均價 (m_avg_price)</th>
                <th>筆數 (tc_psa07)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="memberBuyRows.length === 0">
                <td colspan="4" class="empty-td">無會員購買記錄</td>
              </tr>
              <tr v-for="(mb, idx) in memberBuyRows" :key="`mb-${idx}`">
                <td>{{ mb.oba02 }}</td>
                <td>{{ mb.tc_psa08 }}</td>
                <td>{{ mb.m_avg_price }}</td>
                <td>{{ mb.tc_psa07 }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2>會員年齡層購買分析 (getMemberAgeBuy)</h2>
          <button class="btn btn-secondary" :disabled="loading" @click="loadMemberAgeBuy">查詢</button>
        </div>
        <div class="table-wrap">
          <table class="tbl">
            <thead>
              <tr>
                <th>年齡層 (age_level)</th>
                <th>消費額 (tc_psa08)</th>
                <th>客單均價</th>
                <th>筆數 (rec_cnt)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="memberAgeBuyRows.length === 0">
                <td colspan="4" class="empty-td">無年齡層分析資料</td>
              </tr>
              <tr v-for="(ab, idx) in memberAgeBuyRows" :key="`ab-${ab.age_level}-${idx}`">
                <td><span class="mono">{{ ab.age_level }}</span></td>
                <td>{{ ab.tc_psa08 }}</td>
                <td>{{ ab.m_avg_price }}</td>
                <td>{{ ab.rec_cnt }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <!-- 8, 9, 10, 11. 合約清單 / 零關鍵字明細 / 合約明細 / 依編號查合約 -->
    <section class="panel">
      <div class="panel-head">
        <h2>合約清單與查詢 (getContractList / get0KeyDetail / getContractDetail / getContractListByCNO)</h2>
        <div class="head-btns">
          <button class="btn btn-primary" :disabled="loading" @click="loadContractList">
            合約清單 (getContractList)
          </button>
          <button class="btn btn-info" :disabled="loading" @click="loadContractByCNO">
            依編號查合約 (getContractListByCNO)
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>合約單號 (lnt01)</th>
              <th>廠商代號 (lnt04)</th>
              <th>廠商名稱 (lne06)</th>
              <th>樓層</th>
              <th>櫃位</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="contractRows.length === 0">
              <td colspan="6" class="empty-td">無合約資料</td>
            </tr>
            <tr v-for="(ct, idx) in contractRows" :key="`ct-${ct.lnt01}-${idx}`">
              <td><span class="mono">{{ ct.lnt01 }}</span></td>
              <td>{{ ct.lnt04 }}</td>
              <td>{{ ct.lne06 }}</td>
              <td>{{ ct.lnt09 }}</td>
              <td>{{ ct.lnt06 }} - {{ ct.tqa02 }}</td>
              <td class="act-cell">
                <button
                  class="btn-xs btn-pri"
                  :disabled="loading"
                  @click="onSelectContract(ct.lnt01)"
                >
                  合約明細 (getContractDetail)
                </button>
                <button
                  class="btn-xs btn-sub"
                  :disabled="loading"
                  @click="onLoad0Key(ct.lnt01)"
                >
                  零關鍵字 (get0KeyDetail)
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="selectedContractDetail" class="detail-box mt-12">
        <h3>合約明細：{{ selectedContractDetail.lnt01 }}（{{ selectedContractDetail.lne06 }}）</h3>
        <div class="kv-grid">
          <div>狀態：<strong>{{ selectedContractDetail.contract_status || '-' }}</strong></div>
          <div>抽成比例：<strong>{{ selectedContractDetail.ta_lnt02 || '-' }}</strong></div>
          <div>管理費：<strong>{{ selectedContractDetail.management_fee ?? 0 }}</strong></div>
          <div>水費 / 電費：<strong>{{ selectedContractDetail.water_fee ?? 0 }} / {{ selectedContractDetail.electricity_fee ?? 0 }}</strong></div>
          <div>信用卡手續費：<strong>{{ selectedContractDetail.credit_card_fee ?? 0 }}%</strong></div>
          <div>週年慶贊助費：<strong>{{ selectedContractDetail.anniversary_sponsor_fee ?? 0 }}</strong></div>
        </div>
      </div>

      <div class="table-wrap mt-12">
        <table class="tbl">
          <thead>
            <tr>
              <th>單號 (tc_lnd01)</th>
              <th>項次 (tc_lnd02)</th>
              <th>代號 (tc_lnd03)</th>
              <th>說明 (tc_lnd04)</th>
              <th>生效日 (tc_lnd10)</th>
              <th>截止日 (tc_lnd11)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="zeroKeyRows.length === 0">
              <td colspan="6" class="empty-td">無零關鍵字明細</td>
            </tr>
            <tr v-for="(zk, idx) in zeroKeyRows" :key="`zk-${zk.tc_lnd01}-${idx}`">
              <td><span class="mono">{{ zk.tc_lnd01 }}</span></td>
              <td>{{ zk.tc_lnd02 }}</td>
              <td>{{ zk.tc_lnd03 }}</td>
              <td>{{ zk.tc_lnd04 }}</td>
              <td>{{ zk.tc_lnd10 }}</td>
              <td>{{ zk.tc_lnd11 }}</td>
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
  getProductRank,
  getMemberList,
  getDeptList,
  getCounterList,
  getDeptTransaction,
  getMemberBuy,
  getMemberAgeBuy,
  getContractList,
  get0KeyDetail,
  getContractDetail,
  getContractListByCNO,
} from '../api/catchApi.js';

const useMock = ref(getUseMock());
const loading = ref(false);
const banner = ref({ type: 'info', text: '' });

const filters = reactive({
  sale_s_date: '2026-12-01',
  sale_e_date: '2026-12-31',
  search_counterid: '',
  search_key: '',
});

const productRankRows = ref([]);
const memberRows = ref([]);
const deptRows = ref([]);
const counterRows = ref([]);
const deptTxRows = ref([]);
const memberBuyRows = ref([]);
const memberAgeBuyRows = ref([]);
const contractRows = ref([]);
const zeroKeyRows = ref([]);
const selectedContractDetail = ref(null);

function showBanner(type, text) {
  banner.value = { type, text };
}

async function loadProductRank() {
  const res = await getProductRank(
    {
      sale_s_date: filters.sale_s_date,
      sale_e_date: filters.sale_e_date,
      search_counterid: filters.search_counterid,
      search_count: 100,
    },
    { page: 1, rows: 10 }
  );
  if (res?.Success === 'Y') {
    productRankRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadMemberList() {
  const res = await getMemberList(
    {
      sale_s_date: filters.sale_s_date,
      sale_e_date: filters.sale_e_date,
      search_type: 'ALL',
      search_counterid: filters.search_counterid,
      search_city: '',
      exclude_city: '',
      isExclude: 'false',
      isInclude: 'true',
      search_count: 100,
    },
    { page: 1, rows: 10 }
  );
  if (res?.Success === 'Y') {
    memberRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadDeptList() {
  const res = await getDeptList({ sidx: 'oba01', sord: 'ASC' });
  if (res?.Success === 'Y') {
    deptRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadCounterList() {
  const res = await getCounterList({
    search_key: filters.search_key,
    sidx: 'lnt09',
    sord: 'ASC',
  });
  if (res?.Success === 'Y') {
    counterRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadDeptTransaction() {
  const res = await getDeptTransaction({
    sale_s_date: filters.sale_s_date,
    sale_e_date: filters.sale_e_date,
    sidx: 'tc_psa04',
    sord: 'ASC',
  });
  if (res?.Success === 'Y') {
    deptTxRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadMemberBuy() {
  const res = await getMemberBuy({
    sale_s_date: filters.sale_s_date,
    sale_e_date: filters.sale_e_date,
    sex_type: '',
    age_level: '',
    search_city: '',
    sidx: '',
    sord: '',
  });
  if (res?.Success === 'Y') {
    memberBuyRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadMemberAgeBuy() {
  const res = await getMemberAgeBuy({
    sale_s_date: filters.sale_s_date,
    sale_e_date: filters.sale_e_date,
    search_type: 'ALL',
    search_counterid: filters.search_counterid,
    sex_type: '',
    search_city: '',
    sidx: '',
    sord: '',
  });
  if (res?.Success === 'Y') {
    memberAgeBuyRows.value = Array.isArray(res.rows) ? res.rows : [];
  }
}

async function loadContractList() {
  const res = await getContractList(
    { search_key: filters.search_key, sord: 'desc' },
    { page: 1, rows: 10 }
  );
  if (res?.Success === 'Y') {
    contractRows.value = Array.isArray(res.rows) ? res.rows : [];
    const firstNo = contractRows.value[0]?.lnt01 || '';
    if (firstNo) {
      await Promise.all([
        onSelectContract(firstNo, true),
        onLoad0Key(firstNo, true),
      ]);
    }
  }
}

async function loadContractByCNO() {
  loading.value = true;
  try {
    const res = await getContractListByCNO({
      lnt04: filters.search_key,
      lnt06: filters.search_counterid,
      lnt09: '',
    });
    if (res?.Success === 'Y') {
      contractRows.value = Array.isArray(res.rows) ? res.rows : [];
      showBanner('success', `已依條件查詢合約（${contractRows.value.length} 筆）`);
    }
  } catch (err) {
    showBanner('error', err.message);
  } finally {
    loading.value = false;
  }
}

async function onSelectContract(lnt01, silent = false) {
  if (!lnt01) return;
  try {
    const res = await getContractDetail({ lnt01 });
    if (res?.Success === 'Y') {
      selectedContractDetail.value = res;
      if (!silent) showBanner('info', `已載入合約明細：${lnt01}`);
    }
  } catch (err) {
    if (!silent) showBanner('error', err.message);
  }
}

async function onLoad0Key(tcLnd01, silent = false) {
  if (!tcLnd01) return;
  try {
    const res = await get0KeyDetail({ tc_lnd01: tcLnd01 });
    if (res?.Success === 'Y') {
      zeroKeyRows.value = Array.isArray(res.rows) ? res.rows : [];
      if (!silent) showBanner('info', `已載入零關鍵字明細：${tcLnd01}`);
    }
  } catch (err) {
    if (!silent) showBanner('error', err.message);
  }
}

async function loadAll() {
  loading.value = true;
  banner.value.text = '';
  try {
    await Promise.all([
      loadProductRank(),
      loadMemberList(),
      loadDeptList(),
      loadCounterList(),
      loadDeptTransaction(),
      loadMemberBuy(),
      loadMemberAgeBuy(),
      loadContractList(),
    ]);
  } catch (err) {
    showBanner('error', err.message || '載入 Catch 資料失敗');
  } finally {
    loading.value = false;
  }
}

async function handleToggleMock(checked) {
  useMock.value = checked;
  setUseMock(checked);
  showBanner('info', checked ? '已切換為 MOCK 模式' : '已切換為 LIVE 模式');
  await loadAll();
}

onMounted(() => {
  loadAll();
});
</script>

<style scoped>
.catch-dashboard-view {
  padding: 20px;
  background: #f4f6f9;
  min-height: 100vh;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif;
}

.dash-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.dash-header h1 {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
}

.dash-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.mock-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  padding: 8px 14px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.mode-tag {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
}

.mode-tag.is-mock { background: #fef3c7; color: #92400e; }
.mode-tag.is-live { background: #dcfce7; color: #166534; }

.switch-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.switch-label input { display: none; }

.switch-track {
  position: relative;
  width: 38px;
  height: 20px;
  background: #cbd5e1;
  border-radius: 999px;
  transition: 0.2s;
}

.switch-track::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  transition: 0.2s;
}

.switch-label input:checked + .switch-track { background: #2563eb; }
.switch-label input:checked + .switch-track::after { transform: translateX(18px); }
.switch-text { font-size: 13px; font-weight: 600; }

.banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 600;
}

.banner.is-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
.banner.is-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.banner.is-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

.banner-x {
  background: none;
  border: none;
  cursor: pointer;
  color: inherit;
}

.panel {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.head-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  align-items: end;
}

.two-col {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.field input {
  height: 36px;
  padding: 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.btn-row {
  grid-column: 1 / -1;
  display: flex;
  gap: 8px;
}

.mt-12 { margin-top: 12px; }

.btn {
  height: 34px;
  padding: 0 12px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: #2563eb; color: #fff; }
.btn-info { background: #0284c7; color: #fff; }
.btn-secondary { background: #e5e7eb; color: #374151; }

.act-cell {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.btn-xs {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-pri { background: #2563eb; color: #fff; }
.btn-sub { background: #e5e7eb; color: #374151; }

.detail-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
}

.detail-box h3 {
  margin: 0 0 8px;
  font-size: 14px;
}

.kv-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 8px;
  font-size: 13px;
}

.table-wrap { overflow-x: auto; }

.tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.tbl th,
.tbl td {
  padding: 8px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  vertical-align: middle;
}

.tbl th {
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 4px;
}

.empty-td {
  text-align: center !important;
  padding: 20px !important;
  color: #6b7280;
}
</style>