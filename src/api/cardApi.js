import axios from 'axios';

const cardClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/app/Card',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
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

cardClient.interceptors.response.use(
  (response) => {
    const data = parseIfJson(response.data);
    if (data && typeof data === 'object' && !Array.isArray(data) && 'code' in data && String(data.code) !== '0') {
      return Promise.reject(
        new Error(data.message || `查詢卡別失敗 (code: ${data.code})`)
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

export const cardApi = {
  async getCardType() {
    const res = await cardClient.get('/getCardType');
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.rows)) return res.rows;
    return [];
  },
};

export default cardApi;