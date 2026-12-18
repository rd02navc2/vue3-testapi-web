import axios from 'axios';

const bonusClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/bonus/Point',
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

bonusClient.interceptors.response.use(
  (response) => {
    const data = parseIfJson(response.data);
    if (data && typeof data === 'object' && 'code' in data && String(data.code) !== '0') {
      return Promise.reject(
        new Error(data.message || `作業失敗 (code: ${data.code})`)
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

export const bonusPointApi = {
  test() {
    return bonusClient.get('/test');
  },
  usePoint(payload) {
    return bonusClient.post('/usePoint', payload);
  },
  addPoint(payload) {
    return bonusClient.post('/addPoint', payload);
  },
  async getExcludeCounterList() {
    const res = await bonusClient.get('/excludeCounter/list');
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.rows)) return res.rows;
    return [];
  },
  addExcludeCounter(payload) {
    return bonusClient.post('/excludeCounter/add', payload);
  },
  removeExcludeCounter(payload) {
    return bonusClient.post('/excludeCounter/remove', payload);
  },
};

export default bonusPointApi;