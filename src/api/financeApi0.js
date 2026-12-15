import axios from 'axios';

const financeClient = axios.create({
  baseURL: 'http://192.168.5.70:8093/Yahoo/rest/Finance',
  timeout: 70000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

financeClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const data = error?.response?.data;
    let message = error?.message || '網路請求異常';

    if (typeof data === 'string' && data.trim()) {
      try {
        const parsed = JSON.parse(data);
        message = parsed.ErrorMessage || parsed.errorMessage || parsed.message || parsed.error || data;
      } catch {
        message = data;
      }
    } else if (data && typeof data === 'object') {
      message = data.ErrorMessage || data.errorMessage || data.message || data.error || JSON.stringify(data);
    }

    return Promise.reject(new Error(message));
  }
);

function buildPayload({ platform = 'Yahoo', sale_s_date = '', search_cno = '' } = {}) {
  return {
    platform: String(platform || '').trim(),
    sale_s_date: String(sale_s_date || '').trim(),
    search_cno: String(search_cno || '').trim(),
  };
}

export const financeApi = {
  getOrder(params = {}) {
    return financeClient.post('/getOrder', buildPayload(params));
  },
  getShippingFee(params = {}) {
    return financeClient.post('/getShippingFee', buildPayload(params));
  },
  getReturn(params = {}) {
    return financeClient.post('/getReturn', buildPayload(params));
  },
  getReturnFee(params = {}) {
    return financeClient.post('/getReturnFee', buildPayload(params));
  },
};
