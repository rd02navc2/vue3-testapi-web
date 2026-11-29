<template>
  <div class="page fill">
    <h3 style="margin: 0 0 10px">APP 報表測試頁面</h3>

    <!-- 查詢條件列 -->
    <el-form :inline="true" :model="query" class="query-bar" @submit.prevent="handleSearch">
      <el-form-item label="銷售起日">
        <el-date-picker
          v-model="query.sale_s_date"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="選擇開始日期"
          clearable
          style="width: 155px"
        />
      </el-form-item>
      <el-form-item label="銷售迄日">
        <el-date-picker
          v-model="query.sale_e_date"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="選擇結束日期"
          clearable
          style="width: 155px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :icon="Search" :loading="loading" @click="handleSearch">查詢</el-button>
        <el-button :icon="Refresh" @click="handleReset">重設</el-button>
      </el-form-item>
    </el-form>

    <!-- 資料表格 -->
    <div class="grid">
      <el-table v-loading="loading" :data="rows" border stripe height="100%">
        <el-table-column type="index" label="#" width="55" :index="indexMethod" />
        <el-table-column prop="lpj04" label="日期 (LPJ04)" min-width="130" sortable />
        <el-table-column prop="counter_all" label="總櫃位數" min-width="110" align="right" />
        <el-table-column prop="counter_000" label="000 櫃位數" min-width="120" align="right" />
        <el-table-column prop="counter_app" label="APP 櫃位數" min-width="120" align="right" />
        <el-table-column prop="counter_beyond" label="Beyond 櫃位數" min-width="140" align="right" />
        <el-table-column prop="counter_non_beyond" label="非 Beyond 櫃位數" min-width="150" align="right" />
      </el-table>
    </div>

    <!-- 分頁列 -->
    <div class="foot">
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.rows"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.records"
        layout="total, sizes, prev, pager, next, jumper"
        background
        @size-change="handleSizeChange"
        @current-change="handlePageChange"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessageBox } from 'element-plus'
import { Search, Refresh } from '@element-plus/icons-vue'
import http from '@/api/reportHttp'

function formatDate(d = new Date()) {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

const today = formatDate()

const query = reactive({
  sale_s_date: today,
  sale_e_date: today
})

const pagination = reactive({
  page: 1,
  rows: 10,
  records: 0
})

const rows = ref([])
const loading = ref(false)

function indexMethod(idx) {
  return (pagination.page - 1) * pagination.rows + idx + 1
}

async function load() {
  loading.value = true
  try {
    // 若專案的 http 實例已有 baseURL（例如 '/Report'），請視情況調整為 '/rest/AppReport/getAppCounter'
    const res = await http.post('/rest/AppReport/getAppCounter', {
      sale_s_date: query.sale_s_date || '',
      sale_e_date: query.sale_e_date || ''
    }, {
      params: {
        page: pagination.page,
        rows: pagination.rows
      }
    })

    const data = res?.data ?? res
    if (data && data.Success === 'N') {
      ElMessageBox.alert(data.message || '查詢失敗', '警告視窗', {
        type: 'warning',
        confirmButtonText: '確定'
      })
      rows.value = []
      pagination.records = 0
      return
    }

    rows.value = Array.isArray(data?.rows) ? data.rows : []
    pagination.records = Number(data?.records ?? 0)
  } catch {
    ElMessageBox.alert('資料處理錯誤', '錯誤視窗', {
      type: 'error',
      confirmButtonText: '確定'
    })
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.page = 1
  load()
}

function handleReset() {
  query.sale_s_date = today
  query.sale_e_date = today
  pagination.page = 1
  load()
}

function handlePageChange(newPage) {
  pagination.page = newPage
  load()
}

function handleSizeChange(newSize) {
  pagination.rows = newSize
  pagination.page = 1
  load()
}

onMounted(load)
</script>

<style scoped>
.fill {
  height: 100%;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.query-bar {
  margin-bottom: 8px;
}

.grid {
  flex: 1;
  min-height: 0;
}

.foot {
  padding-top: 10px;
  display: flex;
  justify-content: flex-end;
}
</style>