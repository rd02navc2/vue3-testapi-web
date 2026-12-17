<script setup>
import { ref, computed, onMounted } from 'vue';
import {
  getUploadUseMock,
  setUploadUseMock,
  getInitialMockChangeList,
  resetMockChangeList,
  uploadPriceExcel,
  submitPriceChange,
} from '../api/productUploadApi.js';

const useMock = ref(getUploadUseMock());
const channel = ref('standard'); // 'standard' -> changePrice | 'pchome' -> changePrice_PChome
const companyNo = ref('C001');
const selectedFile = ref(null);
const fileInputRef = ref(null);
const uploading = ref(false);
const submitting = ref(false);
const feedback = ref({ type: '', text: '' });

const priceRows = ref([]);
const draftRow = ref({
  ProductId: '',
  ProductName: '',
  MarketPrice: 1000,
  SalePrice: 800,
  CostPrice: 500,
});

function setMessage(type, text) {
  feedback.value = { type, text };
}

function calcMargin(row) {
  const sale = Number(row.SalePrice || 0);
  const cost = Number(row.CostPrice || 0);
  if (sale <= 0) return 0;
  return Math.round(((sale - cost) / sale) * 100);
}

const summary = computed(() => {
  const count = priceRows.value.length;
  const avgSale =
    count > 0
      ? Math.round(priceRows.value.reduce((sum, r) => sum + Number(r.SalePrice || 0), 0) / count)
      : 0;
  const avgMargin =
    count > 0
      ? Math.round(priceRows.value.reduce((sum, r) => sum + calcMargin(r), 0) / count)
      : 0;
  const pendingReview = priceRows.value.filter((r) => r.status_id === '00').length;
  return { count, avgSale, avgMargin, pendingReview };
});

function loadInitialRows() {
  priceRows.value = getInitialMockChangeList();
}

async function handleToggleMock() {
  useMock.value = setUploadUseMock(!useMock.value);
  setMessage(
    'success',
    useMock.value
      ? '已切換為 Mock 模式（Excel 解析與變價皆走本地假資料）'
      : '已切換為真實 API 模式（走 VITE_YAHOO_API_BASE + ProductUpload）'
  );
  if (useMock.value) {
    loadInitialRows();
  }
}

function handleFileChange(e) {
  const file = e.target.files?.[0] || null;
  selectedFile.value = file;
}

async function handleExcelUpload() {
  if (!selectedFile.value) {
    setMessage('error', '請先選擇 Excel 檔案');
    return;
  }

  uploading.value = true;
  try {
    const res = await uploadPriceExcel({
      file: selectedFile.value,
      c_no: companyNo.value,
    });
    if (res.Success === 'Y') {
      const imported = (res.rows || []).map((r) => ({
        ...r,
        status_id: '待送出',
      }));
      priceRows.value = [...imported, ...priceRows.value];
      setMessage('success', `已解析 ${res.FileName || selectedFile.value.name}（共 ${imported.length} 筆）`);
      selectedFile.value = null;
      if (fileInputRef.value) fileInputRef.value.value = '';
    } else {
      setMessage('error', res.ErrorMessage || 'Excel 上傳失敗');
    }
  } catch (err) {
    setMessage('error', err.message || 'Excel 上傳發生例外');
  } finally {
    uploading.value = false;
  }
}

function handleAddManualRow() {
  if (!draftRow.value.ProductId.trim()) {
    setMessage('error', '請輸入 ProductId');
    return;
  }
  priceRows.value.unshift({
    ProductId: draftRow.value.ProductId.trim(),
    ProductName: draftRow.value.ProductName.trim() || '手動新增變價項目',
    MarketPrice: Number(draftRow.value.MarketPrice || 0),
    SalePrice: Number(draftRow.value.SalePrice || 0),
    CostPrice: Number(draftRow.value.CostPrice || 0),
    status_id: '待送出',
  });
  draftRow.value.ProductId = '';
  draftRow.value.ProductName = '';
}

function handleRemoveRow(index) {
  priceRows.value.splice(index, 1);
}

async function handleSubmitChangePrice() {
  if (priceRows.value.length === 0) {
    setMessage('error', '目前沒有可送出的變價資料');
    return;
  }

  submitting.value = true;
  try {
    const payload = priceRows.value.map((r) => ({
      ProductId: r.ProductId,
      MarketPrice: Number(r.MarketPrice),
      SalePrice: Number(r.SalePrice),
      CostPrice: Number(r.CostPrice),
    }));

    const res = await submitPriceChange({
      channel: channel.value,
      change_price: payload,
    });

    if (res.Success === 'Y') {
      priceRows.value = priceRows.value.map((r) => ({
        ...r,
        status_id: '00',
      }));
      setMessage(
        'success',
        `已成功送出 ${payload.length} 筆變價（${
          channel.value === 'pchome' ? 'changePrice_PChome' : 'changePrice'
        }，狀態更新為 00）`
      );
    } else {
      setMessage('error', res.ErrorMessage || '變價送出失敗');
    }
  } catch (err) {
    setMessage('error', err.message || '變價送出發生例外');
  } finally {
    submitting.value = false;
  }
}

function handleResetMock() {
  priceRows.value = resetMockChangeList();
  setMessage('success', '已重設變價 Mock 資料');
}

onMounted(() => {
  if (useMock.value) {
    loadInitialRows();
  }
});
</script>

<template>
  <div class="upload-dashboard">
    <header class="header">
      <div>
        <h1>批次變價與 Excel 上傳 Dashboard</h1>
        <p class="sub">對應 `/Yahoo/rest/ProductUpload`（`uploadExcel`、`changePrice`、`changePrice_PChome`）</p>
      </div>
      <div class="header-actions">
        <label class="mock-switch">
          <input type="checkbox" :checked="useMock" @change="handleToggleMock" />
          <span>{{ useMock ? 'Mock 模式：ON' : 'Mock 模式：OFF（真實 API）' }}</span>
        </label>
        <button v-if="useMock" class="btn btn-ghost" @click="handleResetMock">重設 Mock</button>
      </div>
    </header>

    <div v-if="feedback.text" :class="['alert', `alert-${feedback.type}`]">
      {{ feedback.text }}
    </div>

    <section class="stats">
      <div class="stat-card">
        <span>待處理筆數</span>
        <strong>{{ summary.count }}</strong>
      </div>
      <div class="stat-card">
        <span>平均網路價</span>
        <strong>${{ summary.avgSale }}</strong>
      </div>
      <div class="stat-card">
        <span>平均毛利率</span>
        <strong>{{ summary.avgMargin }}%</strong>
      </div>
      <div class="stat-card">
        <span>狀態 00 筆數</span>
        <strong class="accent">{{ summary.pendingReview }}</strong>
      </div>
    </section>

    <section class="panel">
      <h3>1. Excel 批次匯入（uploadExcel）</h3>
      <div class="row-flex">
        <label class="inline-field">
          廠商編號 (c_no)
          <input v-model="companyNo" type="text" class="w-28" />
        </label>
        <input ref="fileInputRef" type="file" accept=".xlsx,.xls,.csv" @change="handleFileChange" />
        <button class="btn btn-secondary" :disabled="uploading" @click="handleExcelUpload">
          {{ uploading ? '上傳解析中...' : '上傳並匯入清單' }}
        </button>
      </div>
    </section>

    <section class="panel">
      <h3>2. 手動新增變價項目</h3>
      <div class="row-flex">
        <input v-model="draftRow.ProductId" type="text" placeholder="ProductId（例如 MM8890123）" />
        <input v-model="draftRow.ProductName" type="text" placeholder="商品名稱（選填）" class="grow" />
        <input v-model.number="draftRow.MarketPrice" type="number" placeholder="市價" class="w-28" />
        <input v-model.number="draftRow.SalePrice" type="number" placeholder="網路價" class="w-28" />
        <input v-model.number="draftRow.CostPrice" type="number" placeholder="成本價" class="w-28" />
        <button class="btn btn-ghost" @click="handleAddManualRow">+ 加入清單</button>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h3>3. 變價清單確認與送出</h3>
        <div class="row-flex">
          <select v-model="channel">
            <option value="standard">一般平台變價 (changePrice)</option>
            <option value="pchome">PChome 變價並自動下架 (changePrice_PChome)</option>
          </select>
          <button class="btn btn-primary" :disabled="submitting" @click="handleSubmitChangePrice">
            {{ submitting ? '送出中...' : '確認送出變價' }}
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ProductId</th>
              <th>商品名稱</th>
              <th>狀態</th>
              <th>MarketPrice（市價）</th>
              <th>SalePrice（網路價）</th>
              <th>CostPrice（成本）</th>
              <th>毛利率</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="priceRows.length === 0">
              <td colspan="8" class="center">目前無變價資料，請上傳 Excel 或手動新增</td>
            </tr>
            <tr v-for="(row, idx) in priceRows" :key="`${row.ProductId}-${idx}`">
              <td><code>{{ row.ProductId }}</code></td>
              <td>{{ row.ProductName || '-' }}</td>
              <td>
                <span :class="['pill', { 'pill-00': row.status_id === '00' }]">
                  {{ row.status_id || '待送出' }}
                </span>
              </td>
              <td><input v-model.number="row.MarketPrice" type="number" class="num-input" /></td>
              <td><input v-model.number="row.SalePrice" type="number" class="num-input" /></td>
              <td><input v-model.number="row.CostPrice" type="number" class="num-input" /></td>
              <td class="num">{{ calcMargin(row) }}%</td>
              <td>
                <button class="btn-del" @click="handleRemoveRow(idx)">移除</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.upload-dashboard {
  max-width: 1280px;
  margin: 0 auto;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1f2937;
}
.header, .panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.header { margin-bottom: 16px; }
.sub { margin: 4px 0 0; color: #6b7280; font-size: 13px; }
.header-actions, .row-flex {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.inline-field { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; }
.mock-switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  background: #f9fafb;
  font-size: 13px;
  cursor: pointer;
}
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 14px;
}
.alert-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.alert-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.stat-card {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px 14px;
}
.stat-card span { display: block; font-size: 12px; color: #6b7280; }
.stat-card strong { display: block; font-size: 20px; margin-top: 4px; }
.stat-card strong.accent { color: #2563eb; }
.panel {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 14px 16px;
  margin-bottom: 14px;
  background: #fff;
}
.panel h3 { margin: 0 0 10px; font-size: 15px; }
.panel-head h3 { margin: 0; }
input, select {
  padding: 6px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
}
.w-28 { width: 112px; }
.grow { flex: 1; min-width: 180px; }
.num-input { width: 96px; text-align: right; }
.table-wrap { overflow-x: auto; margin-top: 10px; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: left; white-space: nowrap; }
th { background: #f9fafb; font-weight: 600; }
td.num { text-align: right; }
td.center { text-align: center; padding: 20px; }
.pill { padding: 2px 8px; border-radius: 999px; background: #e5e7eb; font-size: 12px; }
.pill-00 { background: #dbeafe; color: #1d4ed8; }
.btn {
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
  font-size: 13px;
}
.btn-primary { background: #2563eb; color: #fff; }
.btn-secondary { background: #4b5563; color: #fff; }
.btn-ghost { background: #fff; color: #374151; border-color: #d1d5db; }
.btn-del { background: none; border: none; color: #dc2626; cursor: pointer; text-decoration: underline; }
</style>