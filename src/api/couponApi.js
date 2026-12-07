import axios from 'axios';

const couponClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/Coupon',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

couponClient.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && res.Success === 'N') {
      return Promise.reject(new Error(res.ErrorMessage || res.Message || '操作失敗'));
    }
    return res;
  },
  (error) => Promise.reject(error)
);

export const couponApi = {
  // 1. 查詢票券現況 (isHist: 'N') 或 票券異動歷程 (isHist: 'Y')
  getCoupon({ page = 1, rows = 10, coupon_from = '', coupon_end = '', isHist = 'N' }) {
    return couponClient.post(
      '/getCoupon',
      { coupon_from, coupon_end, isHist },
      { params: { page, rows } }
    );
  },

  // 2. 批次更新票券區間有效日期 (sale_s_date ~ sale_e_date)
  updateCouponDate(payload) {
    // payload: { coupon_from, coupon_end, sale_s_date, sale_e_date }
    return couponClient.post('/updateCouponDate', payload);
  },

  // 3. 查詢領券 / 交易紀錄 Log
  getCouponLog({
    page = 1,
    rows = 10,
    system_type = '全部',
    sale_s_date = '',
    sale_e_date = '',
    sidx = 'access_date',
    sord = 'ASC',
  }) {
    return couponClient.post(
      '/getCouponLog',
      { system_type, sale_s_date, sale_e_date, sidx, sord },
      { params: { page, rows } }
    );
  },
};