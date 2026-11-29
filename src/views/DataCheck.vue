<template>
  <div>
    <div class="card">
      <el-radio-group v-model="tab" style="margin-bottom: 12px" @change="rows = []">
        <el-radio-button value="sales">銷售資料檢核</el-radio-button>
        <el-radio-button value="counter">櫃位資料檢核</el-radio-button>
      </el-radio-group>
      <div class="filters">
        <div class="f">
          <span>{{ tab === 'sales' ? '銷售起日' : '起日' }}</span>
          <el-date-picker v-model="q.sale_s_date" type="date" value-format="YYYY-MM-DD" :clearable="false" style="width: 170px" />
        </div>
        <template v-if="tab === 'counter'">
          <div class="f">
            <span>迄日</span>
            <el-date-picker v-model="q.sale_e_date" type="date" value-format="YYYY-MM-DD" :clearable="false" style="width: 170px" />
          </div>
          <div class="f">
            <span>樓層</span>
            <el-select v-model="q.search_floor" filterable allow-create style="width: 130px">
              <el-option v-for="f in FLOORS" :key="f" :label="f" :value="f" />
            </el-select>
          </div>
        </template>
        <el-button type="primary" :loading="loading" @click="run">執行檢核</el-button>
      </div>
    </div>
    <div class="card">
      <ResultTable :rows="rows" :loading="loading" />
      <div class="note">檢核銷售檔／發票號碼與櫃位／預算資料是否一致；有異常請至「預算與業績維護」補正後重新檢核。</div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import ResultTable from '@/components/ResultTable.vue'
import { checkApi } from '@/api'
import { FLOORS } from '@/config/analysis'
import { yesterday } from '@/utils/format'

const tab = ref('sales')
const d = yesterday()
const q = reactive({ sale_s_date: d, sale_e_date: d, search_floor: 'ALL' })
const rows = ref([])
const loading = ref(false)

async function run() {
  loading.value = true
  try {
    const res = tab.value === 'sales'
      ? await checkApi.sales({ sale_s_date: q.sale_s_date })
      : await checkApi.counter({ ...q })
    rows.value = res.rows || []
    if (!rows.value.length) ElMessage.success('檢核完成，無異常資料')
  } catch (e) {
    rows.value = []
    ElMessage.error(e.message || '檢核失敗')
  } finally {
    loading.value = false
  }
}
</script>
