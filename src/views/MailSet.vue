<template>
  <el-row :gutter="16">
    <el-col :xs="24" :lg="12">
      <div class="card">
        <div class="filters">
          <div class="f">
            <span>關鍵字</span>
            <el-input v-model="keyword" clearable style="width: 200px" @keyup.enter="load" />
          </div>
          <el-button type="primary" :loading="loading" @click="load">查詢</el-button>
          <el-button @click="newOne">新增</el-button>
        </div>
        <el-table v-loading="loading" :data="rows" border highlight-current-row style="margin-top: 12px" empty-text="無資料" @row-click="pickRow">
          <el-table-column prop="set_id" label="設定代號" min-width="140" />
          <el-table-column prop="set_name" label="設定名稱" min-width="200" />
        </el-table>
        <el-pagination
          v-model:current-page="page" v-model:page-size="size" class="pager" background small
          layout="total, prev, pager, next" :total="total" @current-change="load"
        />
      </div>
    </el-col>

    <el-col :xs="24" :lg="12">
      <div class="card">
        <h4 style="margin: 0 0 12px">編輯郵件設定</h4>
        <el-form label-position="top">
          <el-form-item label="設定代號"><el-input v-model="form.set_id" :disabled="isEdit" /></el-form-item>
          <el-form-item label="設定名稱"><el-input v-model="form.set_name" /></el-form-item>
          <el-form-item label="收件人（每行一個）"><el-input v-model="form.mail_to" type="textarea" :rows="4" /></el-form-item>
          <el-form-item label="副本（每行一個）"><el-input v-model="form.mail_cc" type="textarea" :rows="3" /></el-form-item>
        </el-form>
        <el-button type="success" :loading="saving" @click="save">儲存</el-button>
        <el-button @click="newOne">取消</el-button>
        <div v-if="form.upd_date" class="note">最後異動：{{ form.upd_user }} {{ form.upd_date }}</div>
        <div class="note">儲存時以分號 ; 串接多個信箱；異動人員取自登入者。</div>
      </div>
    </el-col>
  </el-row>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { mailApi } from '@/api'
import { pick } from '@/utils/format'

const keyword = ref('')
const rows = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(20)
const loading = ref(false)
const saving = ref(false)
const isEdit = ref(false)
const blank = () => ({ set_id: '', set_name: '', mail_to: '', mail_cc: '', upd_date: '', upd_user: '' })
const form = reactive(blank())

const newOne = () => { Object.assign(form, blank()); isEdit.value = false }

async function load() {
  loading.value = true
  try {
    // 文件：page、rows 與 JSON 查詢條件；關鍵字以 search_key 帶入（參數名請依後端調整）
    const d = await mailApi.setList({ page: page.value, rows: size.value, search_key: keyword.value })
    rows.value = d.rows || []
    total.value = d.records ?? rows.value.length
  } catch (e) {
    rows.value = []
    ElMessage.error(e.message || '資料讀取錯誤')
  } finally {
    loading.value = false
  }
}

async function pickRow(row) {
  try {
    const d = await mailApi.setById(row.set_id)
    const r = d.rows?.[0] ?? d.data ?? d // 容錯：明細可能在 rows 或最外層
    Object.assign(form, blank(), {
      set_id: pick(r, ['set_id']) || row.set_id,
      set_name: pick(r, ['set_name']),
      mail_to: pick(r, ['mail_to']), // 後端已將 ; 轉為 \n
      mail_cc: pick(r, ['mail_cc']),
      upd_date: pick(r, ['upd_date', 'update_date', 'modify_date']),
      upd_user: pick(r, ['upd_user', 'update_user', 'modify_user', 'modify_id'])
    })
    isEdit.value = true
  } catch (e) {
    ElMessage.error(e.message || '資料讀取錯誤')
  }
}

const joinMails = (s) => String(s || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).join(';')

async function save() {
  if (!form.set_id) return ElMessage.warning('請輸入設定代號')
  if (!form.set_name) return ElMessage.warning('請輸入設定名稱')
  saving.value = true
  try {
    await mailApi.setSave({ set_id: form.set_id, set_name: form.set_name, mail_to: joinMails(form.mail_to), mail_cc: joinMails(form.mail_cc) })
    ElMessage.success('儲存成功')
    await load()
    isEdit.value = true
  } catch (e) {
    ElMessage.error(e.message || '儲存失敗')
  } finally {
    saving.value = false
  }
}
onMounted(load)
</script>

<style scoped>
.pager { margin-top: 10px; justify-content: flex-end; }
</style>
