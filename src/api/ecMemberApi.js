import axios from 'axios';

const ecMemberClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/ec/Member',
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

ecMemberClient.interceptors.response.use(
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
      if (codeStr !== '0' && codeStr !== '0000' && codeStr !== '200') {
        return Promise.reject(
          new Error(data.message || `EC 會員作業失敗 (code: ${data.code})`)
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

export const ecmemberApi22 = {
  getMemberById(id) {
    const safeId = encodeURIComponent(String(id ?? '').trim());
    return ecMemberClient.get(`/getMemberByID/${safeId}`);
  },
  getPointById(id) {
    const safeId = encodeURIComponent(String(id ?? '').trim());
    return ecMemberClient.get(`/getPointByID/${safeId}`);
  },
  async getPointHistById(id, startDate, endDate) {
    const safeId = encodeURIComponent(String(id ?? '').trim());
    const res = await ecMemberClient.get(`/getPointHistByID/${safeId}`, {
      params: { startDate, endDate },
    });
    return extractList(res);
  },
  addTempMember(payload) {
    return ecMemberClient.post('/addTempMember', payload);
  },
  updateMemberById(payload) {
    return ecMemberClient.post('/updMemberByID', payload);
  },
  processPoint(payload) {
    return ecMemberClient.post('/processPoint', payload);
  },
  doHouseHold(payload) {
    return ecMemberClient.post('/doHouseHold', payload);
  },
  doFormal(payload) {
    return ecMemberClient.post('/doFormal', payload);
  },
};

export default ecmemberApi22;