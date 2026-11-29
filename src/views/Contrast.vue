<template>
  <div>
    <div class="card">
      <div class="filters">
        <div class="f">
          <span>報表年月</span>
          <el-date-picker v-model="ym" type="month" value-format="YYYY-MM" :clearable="false" style="width: 150px" />
        </div>
        <el-button type="primary" :loading="loading" @click="load">查詢</el-button>
        <span class="spacer" />
        <el-button type="success" :loading="saving" :disabled="!rows.length" @click="save">儲存對比日期</el-button>
      </div>
    </div>
    <div class="card">
      <el-table v-loading="loading" :data="rows" border stripe empty-text="無資料" max-height="600">
        <el-table-column label="報表日期" prop="report_date" min-width="120" />
        <el-table-column label="星期" min-width="80">
          <template #default="{ row }">{{ row.report_week || weekOf(row.report_date) }}</template>
        </el-table-column>
        <el-table-column label="對比日期（可修改）" min-width="190">
          <template #default="{ row }">
            <el-date-picker v-model="row.contrast_date" type="date" value-format="YYYY-MM-DD" :clearable="false" style="width: 160px" />
          </template>
        </el-table-column>
        <el-table-column label="對比星期" min-width="90">
          <template #default="{ row }">{{ weekOf(row.contrast_date) }}</template>
        </el-table-column>
        <el-table-column label="存取人員" prop="upd_user" min-width="100" />
        <el-table-column label="存取時間" prop="upd_time" min-width="160" />
      </el-table>
      <div class="note">對比日期用來決定各分析報表「去年同期」要取哪一天，例如週六對週六，國定假日可手動調整。</div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { contrastApi } from '@/api'
import { weekOf, pick } from '@/utils/format'

const d = new Date()
const ym = ref(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
const rows = ref([])
const loading = ref(false)
const saving = ref(false)

// ⚠ 後端欄位名稱以多種候選名稱容錯，並統一成 report_date / contrast_date / upd_user / upd_time
const normalize = (r) => ({
  ...r,
  report_date: pick(r, ['report_date', 'sale_date', 'reportDate', 'REPORT_DATE']),
  contrast_date: pick(r, ['contrast_date', 'cont_date', 'contrastDate', 'CONTRAST_DATE']),
  upd_user: pick(r, ['upd_user', 'update_user', 'access_user', 'upd_id', 'user_id']),
  upd_time: pick(r, ['upd_time', 'update_time', 'access_time', 'upd_date'])
})

async function load() {
  loading.value = true
  try {
    const res = await contrastApi.byYM({ ym: ym.value })
    rows.value = (res.rows || []).map(normalize)
  } catch (e) {
    rows.value = []
    ElMessage.error(e.message || '資料讀取錯誤')
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  try {
    await contrastApi.save(rows.value.map((r) => ({ report_date: r.report_date, contrast_date: r.contrast_date })))
    ElMessage.success('對比日期已儲存')
    await load()
  } catch (e) {
    ElMessage.error(e.message || '儲存失敗')
  } finally {
    saving.value = false
  }
}
onMounted(load)
</script>
