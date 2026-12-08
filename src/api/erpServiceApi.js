import axios from 'axios';

const ERP_BASE_ROOT = 'http://192.168.5.70:8088/Surrounding/rest/erp';

function createErpClient(subPath) {
  const client = axios.create({
    baseURL: `${ERP_BASE_ROOT}${subPath}`,
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      Accept: 'application/json',
    },
  });

  client.interceptors.response.use(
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
            new Error(data.message || `ERP 作業失敗 (code: ${data.code})`)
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

  return client;
}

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

const bonusClient = createErpClient('/Bonus');
const couponClient = createErpClient('/Coupon');
const invoiceClient = createErpClient('/Invoice');

export const erpServiceApi = {
  // --- Bonus (/Surrounding/rest/erp/Bonus) ---
  usePoint(payload) {
    return bonusClient.post('/usePoint', payload);
  },
  processPoint(payload) {
    return bonusClient.post('/processPoint', payload);
  },
  exchangeCoupon(payload) {
    return bonusClient.post('/exchangeCoupon', payload);
  },

  // --- Coupon (/Surrounding/rest/erp/Coupon) ---
  connectTest(couponNO) {
    const safeCouponNo = encodeURIComponent(String(couponNO ?? '').trim());
    return couponClient.get(`/connectTest/${safeCouponNo}`);
  },
  checkCoupon(payload) {
    return couponClient.post('/checkCoupon', payload);
  },
  useCoupon(payload) {
    return couponClient.post('/useCoupon', payload);
  },
  getChangeCoupon(payload) {
    return couponClient.post('/getChangeCoupon', payload);
  },
  getSaleCoupon(payload) {
    return couponClient.post('/getSaleCoupon', payload);
  },

  // --- Invoice (/Surrounding/rest/erp/Invoice) ---
  getInvoiceNO(payload) {
    return invoiceClient.post('/getInvoiceNO', payload);
  },
};

export default erpServiceApi;