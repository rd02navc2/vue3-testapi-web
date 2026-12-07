import axios from 'axios';

const authClient = axios.create({
  baseURL: 'http://192.168.5.70:8085',
  withCredentials: true,
});

function toFormUrlEncoded(payload = {}) {
  const params = new URLSearchParams();
  Object.entries(payload).forEach(([key, val]) => {
    if (val !== undefined && val !== null) {
      params.append(key, String(val));
    }
  });
  return params;
}

export const authApi = {
  // 登入（預設 /Report/api/login，亦可切換 /Report/api/login_TEST 或 /Report/api/login_OFF）
  login({ process = 'login', userid = '', password = '', auto = '' }, endpoint = '/Report/api/login') {
    const formData = toFormUrlEncoded({ process, userid, password, auto });
    return authClient
      .post(endpoint, formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      })
      .then((res) => res.data);
  },

  // 登出
  logout() {
    return authClient.post('/Report/api/logout').then((res) => res.data);
  },
};