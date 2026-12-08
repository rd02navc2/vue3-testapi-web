import axios from 'axios';

const couponClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/app/Coupon',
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

couponClient.interceptors.response.use(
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
      const isErrorCode =
        (codeStr !== '0' && codeStr !== '0000' && codeStr !== '200') ||
        ('success' in data && data.success === false);
      if (isErrorCode) {
        return Promise.reject(
          new Error(data.message || `優惠券查詢失敗 (code: ${data.code})`)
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

export const couponApi = {
  async getCouponStatus(couponID) {
    const res = await couponClient.get('/getCouponStatus', {
      params: { couponID },
    });
    return extractList(res);
  },
  async getCouponStatus2(couponID) {
    const res = await couponClient.post('/getCouponStatus2', { couponID });
    return extractList(res);
  },
  async getCouponHistByMemberID(memberID, startDate, endDate) {
    const safeMemberId = encodeURIComponent(String(memberID ?? '').trim());
    const res = await couponClient.get(`/getCouponHistByMemberID/${safeMemberId}`, {
      params: { startDate, endDate },
    });
    return extractList(res);
  },
  async getCouponType() {
    const res = await couponClient.get('/getCouponType');
    return extractList(res);
  },
};

export default couponApi;