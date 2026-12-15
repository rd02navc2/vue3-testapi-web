import axios from 'axios';

const keyinSaleClient = axios.create({
  baseURL: 'http://192.168.5.70:8093/Yahoo/rest/Keyin',
  timeout: 70000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

keyinSaleClient.interceptors.response.use(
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

function str(val, fallback = '') {
  if (val === null || val === undefined) return fallback;
  return String(val).trim();
}

function num(val, fallback = 0) {
  if (val === null || val === undefined || val === '') return fallback;
  const parsed = Number(val);
  return Number.isNaN(parsed) ? fallback : parsed;
}

export function getTodayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const keyinSaleApi = {
  getSaleData({
    page = 1,
    rows = 10,
    sidx = 'now_date',
    sord = 'desc',
    platform = 'Yahoo',
    method = 'POST',
  } = {}) {
    const params = {
      page: Number(page) || 1,
      rows: Number(rows) || 10,
      sidx: str(sidx, 'now_date'),
      sord: str(sord, 'desc') || 'asc',
    };

    const payload = {
      platform: str(platform, 'Yahoo'),
      sidx: params.sidx,
      sord: params.sord,
    };

    if (method === 'GET') {
      return keyinSaleClient.request({
        method: 'GET',
        url: '/getSaleData',
        params,
        data: payload,
      });
    }

    return keyinSaleClient.post('/getSaleData', payload, { params });
  },

  saveSaleData({
    platform = 'Yahoo',
    sale_date = getTodayIsoDate(),
    budget_number = 0,
    income = 0,
    cust_number = 0,
  } = {}) {
    const payload = {
      platform: str(platform, 'Yahoo'),
      sale_date: str(sale_date),
      budget_number: Math.trunc(num(budget_number, 0)),
      income: Math.trunc(num(income, 0)),
      cust_number: Math.trunc(num(cust_number, 0)),
    };

    return keyinSaleClient.post('/saveSaleData', payload);
  },
};