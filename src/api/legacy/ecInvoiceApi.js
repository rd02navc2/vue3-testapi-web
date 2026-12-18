import axios from 'axios';

const ecInvoiceClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/ec',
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

ecInvoiceClient.interceptors.response.use(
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
      // 支援 '0' 與 '0000' 作為成功代碼，其餘非成功代碼拋出業務錯誤訊息
      if (codeStr !== '0' && codeStr !== '0000') {
        return Promise.reject(
          new Error(data.message || `取得發票號碼失敗 (code: ${data.code})`)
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

export const ecInvoiceApi = {
  getInvoiceNO({ center, posId, month }) {
    return ecInvoiceClient.post('/getInvoiceNO', {
      center: String(center ?? '').trim(),
      posId: String(posId ?? '').trim(),
      month: String(month ?? '').trim(),
    });
  },
};

export default ecInvoiceApi;