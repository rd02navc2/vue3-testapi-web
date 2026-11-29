<template>
  <div>
    <el-tabs v-model="tab" type="card" @tab-change="onTab">
      <el-tab-pane v-for="t in TABS" :key="t.key" :label="t.label" :name="t.key" />
    </el-tabs>

    <div class="card">
      <div class="filters">
        <div v-for="f in cur.queryFields" :key="f.prop" class="f">
          <span>{{ f.label }}</span>
          <el-date-picker v-if="f.type === 'date'" v-model="query[f.prop]" type="date" value-format="YYYY-MM-DD" style="width: 170px" />
          <el-input v-else v-model="query[f.prop]" clearable style="width: 170px" />
        </div>
        <el-button type="primary" :loading="loading" @click="load">查詢</el-button>
      </div>
    </div>

    <div class="card">
      <ResultTable :rows="rows" :loading="loading">
        <el-table-column label="操作" width="90" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="danger" @click="del(row)">刪除</el-button>
          </template>
        </el-table-column>
      </ResultTable>
    </div>

    <div class="card">
      <h4 style="margin: 0 0 12px">{{ cur.addTitle }}</h4>
      <div class="filters">
        <div v-for="f in cur.addFields" :key="f.prop" class="f">
          <span>{{ f.label }}</span>
          <el-date-picker v-if="f.type === 'date'" v-model="form[f.prop]" type="date" value-format="YYYY-MM-DD" style="width: 170px" />
          <el-input v-else v-model="form[f.prop]" style="width: 170px" />
        </div>
        <el-button type="success" :loading="saving" @click="add">新增</el-button>
      </div>
      <div class="note">{{ cur.note }}</div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ResultTable from '@/components/ResultTable.vue'
import { budgetApi } from '@/api'


/**
 * 三個頁籤共用同一套 UI。
 * ⚠ 文件未列出各 API 的參數 / 欄位名稱，以下 prop 為依畫面推定，
 *   與後端不同時只需改這裡（prop = 送出的參數名；delKeys = 刪除時從該列取值帶入的欄位）。
 */
const TABS = [
  {
    key: 'reach100', label: '達標 100% 專櫃', api: budgetApi.reach100,
    queryFields: [
      { prop: 'counter_no', label: '專櫃代號' },
      { prop: 'start_date', label: '起日', type: 'date' },
      { prop: 'end_date', label: '迄日', type: 'date' }
    ],
    addTitle: '新增達標 100% 專櫃',
    addFields: [
      { prop: 'counter_no', label: '專櫃代號' },
      { prop: 'start_date', label: '起日', type: 'date' },
      { prop: 'end_date', label: '迄日', type: 'date' },
      { prop: 'gross_rate', label: '毛利率' },
      { prop: 'org_name', label: '組織名稱' },
      { prop: 'memo', label: '備註' }
    ],
    delKeys: ['counter_no', 'start_date', 'end_date'],
    note: '新增前會先檢核 ERP 合約檔是否有此專櫃與有效日期，查無資料會回傳錯誤。'
  },
  {
    key: 'otherSale', label: '其他銷售', api: budgetApi.otherSale,
    queryFields: [{ prop: 'sale_name', label: '銷售名稱' }, { prop: 'sale_date', label: '銷售日期', type: 'date' }],
    addTitle: '新增其他銷售',
    addFields: [
      { prop: 'sale_name', label: '銷售名稱' },
      { prop: 'sale_date', label: '銷售日期', type: 'date' },
      { prop: 'sale_amt', label: '銷售金額' },
      { prop: 'memo', label: '備註' }
    ],
    delKeys: ['seq_no'],
    note: '依序號刪除；新增成功會回傳產生的序號。'
  },
  {
    key: 'saleUpdate', label: '銷售更新', api: budgetApi.saleUpdate,
    queryFields: [
      { prop: 'counter_no', label: '專櫃代號' },
      { prop: 'start_date', label: '起日', type: 'date' },
      { prop: 'end_date', label: '迄日', type: 'date' }
    ],
    addTitle: '新增銷售更新',
    addFields: [
      { prop: 'counter_no', label: '專櫃代號' },
      { prop: 'sale_date', label: '銷售日期', type: 'date' },
      { prop: 'new_amt', label: '更新後金額' },
      { prop: 'new_gross', label: '新毛利' },
      { prop: 'memo', label: '備註' }
    ],
    delKeys: ['sale_date', 'counter_no'],
    note: '新增前會先檢核 ERP 合約檔專櫃資料；刪除依銷售日期與專櫃代號。'
  }
]

const tab = ref('reach100')
const cur = computed(() => TABS.find((t) => t.key === tab.value))
const query = reactive({})
const form = reactive({})
const rows = ref([])
const loading = ref(false)
const saving = ref(false)

function onTab() {
  Object.keys(query).forEach((k) => delete query[k])
  Object.keys(form).forEach((k) => delete form[k])
  rows.value = []
  load()
}

async function load() {
  loading.value = true
  try {
    rows.value = (await cur.value.api.list({ ...query })).rows || []
  } catch (e) {
    rows.value = []
    ElMessage.error(e.message || '資料讀取錯誤')
  } finally {
    loading.value = false
  }
}

async function add() {
  const missing = cur.value.addFields.find((f) => f.prop !== 'memo' && f.prop !== 'org_name' && !form[f.prop])
  if (missing) return ElMessage.warning(`請輸入${missing.label}`)
  saving.value = true
  try {
    await cur.value.api.add({ ...form })
    ElMessage.success('新增成功')
    await load()
  } catch (e) {
    ElMessage.error(e.message || '新增失敗')
  } finally {
    saving.value = false
  }
}

async function del(row) {
  if ((await ElMessageBox.confirm('確定要刪除這筆資料？', '確定視窗', { type: 'warning', confirmButtonText: '確定', cancelButtonText: '取消' }).catch(() => 'cancel')) === 'cancel') return
  const params = Object.fromEntries(cur.value.delKeys.map((k) => [k, row[k]]))
  try {
    await cur.value.api.del(params)
    ElMessage.success('已刪除')
    await load()
  } catch (e) {
    ElMessage.error(e.message || '刪除失敗')
  }
}

load()
</script>
