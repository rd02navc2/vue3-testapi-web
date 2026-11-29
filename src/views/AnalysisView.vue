<template>
  <div>
    <div class="card">
      <div v-if="cfg.variants.length > 1" style="margin-bottom: 12px">
        <el-radio-group v-model="variantKey" @change="rows = []">
          <el-radio-button v-for="v in cfg.variants" :key="v.key" :value="v.key">{{ v.label }}</el-radio-button>
        </el-radio-group>
      </div>

      <div class="filters">
        <div class="f">
          <span>{{ cfg.mode === 'range' ? '起日' : '銷售日期' }}</span>
          <el-date-picker v-model="q.sale_s_date" type="date" value-format="YYYY-MM-DD" :clearable="false" style="width: 170px" />
        </div>
        <div v-if="cfg.mode === 'range'" class="f">
          <span>迄日</span>
          <el-date-picker v-model="q.sale_e_date" type="date" value-format="YYYY-MM-DD" :clearable="false" style="width: 170px" />
        </div>
        <div v-if="cfg.floor" class="f">
          <span>樓層</span>
          <el-select v-model="q.search_floor" filterable allow-create style="width: 130px">
            <el-option v-for="f in FLOORS" :key="f" :label="f" :value="f" />
          </el-select>
        </div>
        <div v-if="cfg.contrast" class="f">
          <span>{{ cfg.contrastLabel }}</span>
          <el-switch v-model="q.isContrast" style="height: 32px" />
        </div>
        <div v-if="cfg.contrast && q.isContrast" class="f">
          <span>{{ cfg.mode === 'range' ? '對比起日' : '對比日期' }}</span>
          <el-date-picker v-model="q.cont_sale_s_date" type="date" value-format="YYYY-MM-DD" style="width: 170px" />
        </div>
        <el-button type="primary" :loading="loading" @click="search">查詢</el-button>
        <span class="spacer" />
        <el-button v-if="variant.excel" type="success" :loading="exporting" @click="exportExcel">匯出 Excel</el-button>
      </div>
    </div>

    <div v-if="kpis.length" class="kpis">
      <div v-for="k in kpis" :key="k.key" class="kpi">
        <div class="t">{{ k.label }}</div>
        <div class="v" :class="k.cls">{{ k.text }}</div>
      </div>
    </div>

    <div class="card">
      <ResultTable :rows="rows" :totals="totals" :loading="loading" />
      <div class="note">{{ cfg.note }}</div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import ResultTable from '@/components/ResultTable.vue'
import { analysisPages, FLOORS } from '@/config/analysis'
import { downloadFromResult } from '@/api'
import { yesterday, lastYear, fmtCell, isGrowth } from '@/utils/format'

const props = defineProps({ page: { type: String, required: true } }) // sale | sale2 | mail | counter | more
const cfg = computed(() => analysisPages[props.page])
const variantKey = ref('')
const variant = computed(() => cfg.value.variants.find((v) => v.key === variantKey.value) || cfg.value.variants[0])

const q = reactive({ sale_s_date: '', sale_e_date: '', search_floor: 'ALL', isContrast: false, cont_sale_s_date: '' })
const rows = ref([])
const totals = ref({})
const loading = ref(false)
const exporting = ref(false)

function reset() {
  variantKey.value = cfg.value.variants[0].key
  const d = yesterday()
  Object.assign(q, { sale_s_date: d, sale_e_date: d, search_floor: 'ALL', isContrast: false, cont_sale_s_date: lastYear(d) })
  rows.value = []
  totals.value = {}
}
watch(() => props.page, reset, { immediate: true })

// 起日變動時，同步預設對比起日（去年同日）；單日模式迄日跟隨起日
watch(() => q.sale_s_date, (v) => {
  if (!v) return
  q.cont_sale_s_date = lastYear(v)
  if (cfg.value.mode === 'single' || q.sale_e_date < v) q.sale_e_date = v
})

function params() {
  const p = { sale_s_date: q.sale_s_date, sale_e_date: cfg.value.mode === 'range' ? q.sale_e_date : q.sale_s_date }
  if (cfg.value.floor) p.search_floor = q.search_floor
  if (cfg.value.contrast) {
    p.isContrast = String(q.isContrast)
    if (q.isContrast) p.cont_sale_s_date = q.cont_sale_s_date
  }
  return p
}

async function search() {
  if (!q.sale_s_date) return ElMessage.warning('請選擇日期')
  if (cfg.value.contrast && q.isContrast && !q.cont_sale_s_date) return ElMessage.warning('對比時需輸入對比起日')
  loading.value = true
  try {
    const d = await variant.value.query(params())
    rows.value = d.rows || []
    totals.value = d
  } catch (e) {
    rows.value = []
    totals.value = {}
    ElMessage.error(e.message || '資料讀取錯誤')
  } finally {
    loading.value = false
  }
}

async function exportExcel() {
  exporting.value = true
  try {
    downloadFromResult(await variant.value.excel(params()))
  } catch (e) {
    ElMessage.error(e.message || '匯出失敗')
  } finally {
    exporting.value = false
  }
}

// 摘要卡：取前 4 個 Tot_ 合計欄位
const kpis = computed(() =>
  Object.keys(totals.value || {})
    .filter((k) => /^Tot_/.test(k))
    .slice(0, 4)
    .map((k) => {
      const key = k.replace(/^Tot_/, '')
      const v = totals.value[k]
      return { key: k, label: key, text: fmtCell(key, v), cls: isGrowth(key) ? (Number(v) >= 0 ? 'pos' : 'neg') : '' }
    })
)
</script>
