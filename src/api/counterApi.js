import axios from 'axios';

const counterClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/app/Counter',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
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

function extractList(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.rows)) return res.rows;
  return [];
}

counterClient.interceptors.response.use(
  (response) => {
    const data = parseIfJson(response.data);
    if (
      data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      'code' in data &&
      data.code !== null &&
      data.code !== undefined
    ) {
      const codeStr = String(data.code);
      // 支援常見成功代碼 '0'、'0000'、'200' 或未設定業務錯誤的物件
      const isErrorCode =
        (codeStr !== '0' && codeStr !== '0000' && codeStr !== '200') ||
        ('success' in data && data.success === false);
      if (isErrorCode) {
        return Promise.reject(
          new Error(data.message || `專櫃作業失敗 (code: ${data.code})`)
        );
      }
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

export const counterApi = {
  async getCounterByID(counterId) {
    const res = await counterClient.post('/getCounterByID', { counterId });
    return extractList(res);
  },
  getCounterByInvoice(invoiceNo, randomNo = 'uncheck') {
    const safeInv = encodeURIComponent(String(invoiceNo ?? '').trim());
    const safeRand = encodeURIComponent(String(randomNo ?? '').trim() || 'uncheck');
    return counterClient.get(`/getCounterByInvoice/${safeInv}/${safeRand}`);
  },
  async getCounterList() {
    const res = await counterClient.get('/getCounterList');
    return extractList(res);
  },
  async getDeptList() {
    const res = await counterClient.get('/getDeptList');
    return extractList(res);
  },
  async getAllCounter() {
    const res = await counterClient.get('/getAllCounter');
    return extractList(res);
  },
  async getExcludeCounterList() {
    const res = await counterClient.get('/excludeCounter/list');
    return extractList(res);
  },
  addExcludeCounter(payload) {
    return counterClient.post('/excludeCounter/add', payload);
  },
  removeExcludeCounter(payload) {
    return counterClient.post('/excludeCounter/remove', payload);
  },
};

export default counterApi;
