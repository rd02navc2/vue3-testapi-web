<template>
  <div class="auth-page">
    <div class="auth-card">
      <header class="auth-header">
        <h2>報表管理系統登入</h2>
        <p class="sub">請輸入您的帳號與密碼以建立登入工作階段</p>
      </header>

      <div v-if="feedback.msg" :class="['alert', feedback.ok ? 'alert-ok' : 'alert-err']">
        {{ feedback.msg }}
      </div>

      <!-- 目前登入/Cookie 狀態摘要 -->
      <div class="session-box">
        <div class="session-row">
          <span class="label">目前狀態</span>
          <span :class="['status-pill', currentUser ? 'online' : 'offline']">
            {{ currentUser ? '已登入' : '尚未登入' }}
          </span>
        </div>
        <div class="session-row">
          <span class="label">Cookie 帳號</span>
          <strong class="val">{{ currentUser || '無' }}</strong>
        </div>
        <button
          v-if="currentUser"
          type="button"
          class="btn btn-ghost btn-full"
          :disabled="loading"
          @click="handleLogout"
        >
          登出系統 (logout)
        </button>
      </div>

      <form class="form-stack" @submit.prevent="handleLogin">
        <div class="field">
          <label>登入端點模式</label>
          <select v-model="endpoint">
            <option value="/Report/api/login">正式登入 (/Report/api/login)</option>
            <option value="/Report/api/login_TEST">測試登入 (/Report/api/login_TEST)</option>
          </select>
        </div>

        <div class="field">
          <label>使用者帳號 (userid) *</label>
          <input
            v-model.trim="form.userid"
            type="text"
            required
            autocomplete="username"
            placeholder="請輸入帳號"
          />
        </div>

        <div class="field">
          <label>密碼 (password) *</label>
          <input
            v-model="form.password"
            type="password"
            required
            autocomplete="current-password"
            placeholder="請輸入密碼"
          />
        </div>

        <label class="checkbox-row">
          <input v-model="form.auto" type="checkbox" true-value="Y" false-value="" />
          <span>記住登入狀態 (auto)</span>
        </label>

        <button type="submit" class="btn btn-primary btn-full" :disabled="loading">
          {{ loading ? '驗證中...' : '登入系統' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { authApi } from '@/api/authApi';

const emit = defineEmits(['login-success', 'logout-success']);

const loading = ref(false);
const endpoint = ref('/Report/api/login');
const currentUser = ref('');
const feedback = reactive({ ok: true, msg: '' });

const form = reactive({
  process: 'login',
  userid: '',
  password: '',
  auto: '',
});

function readCookie(name) {
  const match = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : '';
}

onMounted(() => {
  const savedUser = readCookie('COOKIE_LOGIN_USERNAME');
  if (savedUser) {
    currentUser.value = savedUser;
    form.userid = savedUser;
  }
});

function setFeedback(ok, msg) {
  feedback.ok = ok;
  feedback.msg = msg;
}

async function handleLogin() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const res = await authApi.login(
      {
        process: form.process,
        userid: form.userid,
        password: form.password,
        auto: form.auto,
      },
      endpoint.value
    );

    if (res && res.Success === 'Y') {
      const cookieUser = readCookie('COOKIE_LOGIN_USERNAME') || form.userid;
      currentUser.value = cookieUser;
      form.password = '';
      setFeedback(true, res.message || '登入成功');
      emit('login-success', { userid: cookieUser, response: res });
    } else {
      setFeedback(false, (res && res.LoginMsg) || '帳號或密碼錯誤，請重新確認');
    }
  } catch (err) {
    setFeedback(false, err.message || '登入請求失敗');
  } finally {
    loading.value = false;
  }
}

async function handleLogout() {
  loading.value = true;
  setFeedback(true, '');
  try {
    const res = await authApi.logout();
    currentUser.value = '';
    setFeedback(true, '已成功登出');
    emit('logout-success', res);
  } catch (err) {
    setFeedback(false, err.message || '登出請求失敗');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: #f4f6f9;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.auth-card {
  width: 100%;
  max-width: 420px;
  background: #fff;
  border-radius: 10px;
  padding: 26px 28px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.auth-header h2 {
  margin: 0;
  font-size: 20px;
}
.sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.alert {
  padding: 10px 12px;
  border-radius: 6px;
  font-size: 13px;
}
.alert-ok {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}
.alert-err {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.session-box {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
}
.session-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.session-row .label {
  color: #6b7280;
}
.status-pill {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}
.status-pill.online {
  background: #dcfce7;
  color: #166534;
}
.status-pill.offline {
  background: #f3f4f6;
  color: #4b5563;
}
.form-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input,
.field select {
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 9px 11px;
  font-size: 14px;
}
.checkbox-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #374151;
  cursor: pointer;
}
.btn {
  border: none;
  border-radius: 6px;
  padding: 10px 16px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-full {
  width: 100%;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-ghost {
  background: #e5e7eb;
  color: #1f2937;
  padding: 7px 12px;
  font-size: 13px;
}
</style>