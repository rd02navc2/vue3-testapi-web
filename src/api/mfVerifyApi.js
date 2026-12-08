import axios from 'axios';

const mfClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/ec/MF',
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

mfClient.interceptors.response.use(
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
          new Error(data.message || `驗證作業失敗 (code: ${data.code})`)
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

export const mfVerifyApi = {
  verifyLP(payload) {
    return mfClient.post('/verifyLP', {
      sMid: String(payload?.sMid ?? '').trim(),
      retCode: String(payload?.retCode ?? '').trim(),
      txType: String(payload?.txType ?? '').trim(),
      orderNo: String(payload?.orderNo ?? '').trim(),
      retMsg: String(payload?.retMsg ?? '').trim(),
      authIdResp: String(payload?.authIdResp ?? '').trim(),
      carrierId2: String(payload?.carrierId2 ?? '').trim(),
    });
  },
};

export default mfVerifyApi;