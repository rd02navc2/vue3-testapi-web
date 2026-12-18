import axios from 'axios';

const hiefPayClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/hiefpay',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

function parseIfJson(raw) {
  if (typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return raw;
    }
  }
  return raw;
}

hiefPayClient.interceptors.response.use(
  (response) => {
    const data = parseIfJson(response.data);
    if (data && typeof data === 'object' && !Array.isArray(data) && 'code' in data && String(data.code) !== '0') {
      return Promise.reject(
        new Error(data.message || `ChiefPay 作業失敗 (code: ${data.code})`)
      );
    }
    return data;
  },
  (error) => {
    const parsedErr = parseIfJson(error?.response?.data);
    const rawMsg =
      (parsedErr && typeof parsedErr === 'object' && (parsedErr.message || parsedErr.ErrorMessage)) ||
      (typeof parsedErr === 'string' && parsedErr) ||
      error.message;
    return Promise.reject(new Error(typeof rawMsg === 'string' ? rawMsg : '請求失敗'));
  }
);

export const hiefPayApi = {
  async getWallet(payload = {}) {
    const res = await hiefPayClient.post('/getWallet', payload);
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.rows)) return res.rows;
    return [];
  },
  purchase(payload) {
    return hiefPayClient.post('/purchase', payload);
  },
  redeemable(payload) {
    return hiefPayClient.post('/redeemable', payload);
  },
  redeem(payload) {
    return hiefPayClient.post('/redeem', payload);
  },
  refund(payload) {
    return hiefPayClient.post('/refund', payload);
  },
  checkInvoiceNO(payload) {
    return hiefPayClient.post('/checkInvoiceNO', payload);
  },
};

export default hiefPayApi;