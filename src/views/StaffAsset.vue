<template>
  <div class="page fill">
    <h3 style="margin: 0 0 8px">個人資產設備盤點</h3>
    <el-alert :title="tip" :type="confirmed ? 'warning' : 'info'" show-icon :closable="false" style="margin-bottom: 10px" />

    <div class="grid">
      <el-table v-loading="loading" :data="rows" border stripe height="100%">
        <el-table-column type="index" label="#" width="50" />
        <el-table-column prop="self_no" label="資產編號" width="110" />
        <el-table-column prop="model_no" label="序號" width="130" />
        <el-table-column prop="type" label="資產類型" width="120" />
        <el-table-column prop="prod_desc" label="資產描述" min-width="180" show-overflow-tooltip />
        <el-table-column prop="owner_id" label="保管人工號" width="110" />
        <el-table-column prop="owner_name" label="保管人姓名" width="110" />
        <el-table-column prop="title" label="職稱" width="90" />
        <el-table-column prop="dept_name" label="部門" width="110" />
        <el-table-column prop="memo_hist" label="備註" min-width="180" show-overflow-tooltip />
        <el-table-column prop="confirm_id" label="確認人代碼" width="100" />
        <el-table-column prop="confirm_date" label="確認日期" width="160" />
      </el-table>
    </div>

    <div class="toolbar foot">
      <el-button v-if="perm.canSave()" type="primary" :icon="Check" :disabled="confirmed" @click="submit">確認資產</el-button>
      <el-button :icon="Refresh" @click="load">重新整理</el-button>
      <el-button v-if="perm.canPrint()" :icon="Download" @click="exportExcel">匯出報表</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessageBox, ElLoading } from 'element-plus'
import { Check, Refresh, Download } from '@element-plus/icons-vue'
import { assetApi } from '@/api/report'
import { downloadUrl } from '@/api/reportHttp'
import { usePerm } from '@/utils/perm'
import { esc } from '@/utils'

const perm = usePerm()
const rows = ref([])
const loading = ref(false)
const confirmed = ref(false) // AssetStatus === 'Y' 表示目前不需盤點確認
const tip = computed(() =>
  confirmed.value
    ? '目前不需進行資產盤點確認'
    : '請注意，目前正在進行資產盤點，下列清單若屬於您所保管的資產，請執行 [確認資產]，否則請通知資訊部做資產調整。'
)

async function load() {
  loading.value = true
  try {
    const d = await assetApi.list()
    rows.value = d.rows || []
    confirmed.value = d.AssetStatus === 'Y'
  } catch {
    ElMessageBox.alert('資料處理錯誤', '錯誤視窗', { type: 'error', confirmButtonText: '確定' })
  } finally {
    loading.value = false
  }
}

async function withBlock(text, fn) {
  const l = ElLoading.service({ lock: true, text, background: 'rgba(0,0,0,.5)' })
  try { return await fn() } finally { l.close() }
}

async function submit() {
  if ((await ElMessageBox.confirm('確定要進行資產確認？', '確定視窗', { confirmButtonText: '確定', cancelButtonText: '取消' }).catch(() => 'cancel')) === 'cancel') return
  try {
    const d = await withBlock('資產確認中，請勿關閉視窗', () => assetApi.submit())
    if (d.Success === 'Y') { await ElMessageBox.alert('資產確認已完成', '訊息視窗', { type: 'info', confirmButtonText: '確定' }); load() }
    else ElMessageBox.alert(`資產確認失敗<br>${esc(d.ErrorMessage)}`, '警告視窗', { type: 'warning', dangerouslyUseHTMLString: true, confirmButtonText: '確定' })
  } catch {
    ElMessageBox.alert('資料處理錯誤', '錯誤視窗', { type: 'error', confirmButtonText: '確定' })
  }
}

async function exportExcel() {
  if ((await ElMessageBox.confirm('確定要匯出報表資料？', '確定視窗', { confirmButtonText: '確定', cancelButtonText: '取消' }).catch(() => 'cancel')) === 'cancel') return
  try {
    const d = await withBlock('下載報表檔，請勿關閉視窗', () => assetApi.excel(rows.value))
    if (d.Success === 'Y') window.open(downloadUrl(d.Url), '_self')
    else ElMessageBox.alert(d.ErrorMessage, '錯誤視窗', { type: 'error', confirmButtonText: '確定' })
  } catch {
    ElMessageBox.alert('資料處理錯誤', '錯誤視窗', { type: 'error', confirmButtonText: '確定' })
  }
}

onMounted(load)
</script>

<style scoped>
.fill { height: 100%; display: flex; flex-direction: column; box-sizing: border-box; }
.grid { flex: 1; min-height: 0; }
.foot { padding-top: 10px; }
</style>
