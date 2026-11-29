<template>
  <div class="wrap">
    <el-card class="card" shadow="hover">
      <template #header>
        <div class="head">
          <img :src="logoUrl" alt="" onerror="this.style.display='none'" />
          <span>報表管理系統</span>
        </div>
      </template>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="60px" @submit.prevent="submit">
        <el-form-item label="帳號" prop="userid">
          <el-input v-model="form.userid" autofocus />
        </el-form-item>
        <el-form-item label="密碼" prop="password">
          <el-input v-model="form.password" type="password" show-password @keyup.enter="submit" />
        </el-form-item>
        <div class="tip">請使用與網域相同之帳號與密碼</div>
        <div class="btns">
          <el-button type="primary" :loading="loading" @click="submit">登入</el-button>
          <el-button @click="formRef.resetFields()">清除</el-button>
        </div>
      </el-form>
    </el-card>
    <p class="copy">比漾廣場版權所有 Copyright © 2017 Beyond Plaza Corporation Limited. All Rights Reserved.</p>
  </div>
</template>

<script setup>
const logoUrl = import.meta.env.BASE_URL + 'image/logo2.jpg'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { authApi } from '@/api/report'
import { getCookie } from '@/utils'

const router = useRouter()
const formRef = ref()
const loading = ref(false)
// 只預填帳號；原系統會把「密碼」也存進 Cookie 預填，存在安全風險，新版不再沿用
const form = reactive({ userid: getCookie('COOKIE_LOGIN_USERNAME'), password: '' })
const rules = {
  userid: [{ required: true, message: '請輸入帳號', trigger: 'blur' }],
  password: [{ required: true, message: '請輸入密碼', trigger: 'blur' }]
}

async function submit() {
  if (!(await formRef.value.validate().catch(() => false))) return
  loading.value = true
  try {
    const d = await authApi.login(form.userid, form.password)
    if (d?.Success === 'Y') router.replace('/')
    else ElMessageBox.alert(d?.LoginMsg || '登入失敗', '警告視窗', { type: 'warning', confirmButtonText: '確定' })
  } catch (e) {
    ElMessageBox.alert(String(e.response?.data || e.message), '錯誤視窗', { type: 'error', confirmButtonText: '確定' })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.wrap { min-height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; background: linear-gradient(135deg, #9699e0, #acaedb); }
.card { width: 380px; }
.head { display: flex; align-items: center; gap: 10px; font-size: 18px; font-weight: 600; }
.head img { height: 36px; }
.tip { color: indigo; font-size: 12px; text-align: center; margin-bottom: 12px; }
.btns { text-align: center; }
.copy { margin-top: 24px; color: #fff; font-size: 12px; }
</style>
