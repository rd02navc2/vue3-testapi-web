import axios from 'axios';

const exchangeClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/app/Exchange',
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

exchangeClient.interceptors.response.use(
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
          new Error(data.message || `查詢點數兌換設定失敗 (code: ${data.code})`)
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

export const exchangeApi = {
  getExchangeSetting(cardType, plant) {
    const safeCardType = encodeURIComponent(String(cardType ?? '').trim());
    return exchangeClient.get(`/getExchangeSetting/${safeCardType}`, {
      params: {
        plant: String(plant ?? '').trim(),
      },
    });
  },
};

export default exchangeApi;