import axios from 'axios';
import {
  mockCouponCurrentRows,
  mockCouponHistRows,
  mockCouponLogRows,
} from './mock/couponMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_COUPON_DASHBOARD_USE_MOCK';

// 不幫你補 /rest，直接以 VITE_COUPON_API_BASE 或 /Coupon 為基底
export const couponClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_COUPON_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

couponClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'Coupon API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[couponClient] Session 驗證失敗或無權限:', status);
    }

    return Promise.reject(new Error(message));
  }
);

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK !== undefined) {
    return String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
  }
  return true;
}

export function setUseMock(enabled) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(enabled)));
}

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneData(val) {
  return JSON.parse(JSON.stringify(val));
}

// 1. POST /Coupon/getCoupon — 取得優惠券清單或異動歷程 (isHist: 'N' | 'Y')
export async function getCoupon(payload = {}, paging = {}) {
  const { page = 1, rows = 10 } = paging;
  const {
    coupon_from = '',
    coupon_end = '',
    isHist = 'N',
  } = payload;

  if (getUseMock()) {
    await delay();
    const source = isHist === 'Y' ? mockCouponHistRows : mockCouponCurrentRows;
    const filtered = source.filter((r) => {
      if (coupon_from && String(r.coupon_no) < coupon_from) return false;
      if (coupon_end && String(r.coupon_no) > coupon_end) return false;
      return true;
    });
    const list = cloneData(filtered.length ? filtered : source);
    const totalRecords = list.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * rows;
    return {
      Success: 'Y',
      page: safePage,
      total: totalPages,
      records: totalRecords,
      rows: list.slice(start, start + rows),
    };
  }

  const res = await couponClient.post(
    'Coupon/getCoupon',
    { coupon_from, coupon_end, isHist },
    { params: { page, rows } }
  );
  return res.data;
}

// 2. POST /Coupon/updateCouponDate — 更新優惠券起迄日期
export async function updateCouponDate(payload = {}) {
  const {
    coupon_from = '',
    coupon_end = '',
    sale_s_date = '',
    sale_e_date = '',
  } = payload;

  if (getUseMock()) {
    await delay();
    mockCouponCurrentRows.forEach((row) => {
      if (
        (!coupon_from || row.coupon_no >= coupon_from) &&
        (!coupon_end || row.coupon_no <= coupon_end)
      ) {
        if (sale_s_date) row.active_date = sale_s_date;
        if (sale_e_date) row.end_date = sale_e_date;
      }
    });
    mockCouponHistRows.unshift({
      coupon_no: coupon_from || 'CPN000000001',
      coupon_status: '1 出售',
      release_date: '2026-12-01',
      sale_date: '2026-12-02',
      active_date: '2026-12-01',
      end_date: '2026-12-31',
      new_active_date: sale_s_date,
      new_end_date: sale_e_date,
      used_date: '',
      used_counter: '',
      used_posid: '',
      access_id: 'MOCK_USER',
      access_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
    });
    return {
      Success: 'Y',
      Message: `[Mock] 已更新優惠券日期（${coupon_from} ～ ${coupon_end}）`,
    };
  }

  const res = await couponClient.post('Coupon/updateCouponDate', {
    coupon_from,
    coupon_end,
    sale_s_date,
    sale_e_date,
  });
  return res.data;
}

// 3. POST /Coupon/getCouponLog — 取得優惠券異動日誌
export async function getCouponLog(payload = {}, paging = {}) {
  const { page = 1, rows = 10 } = paging;
  const {
    system_type = '全部',
    sale_s_date = '',
    sale_e_date = '',
    sidx = 'access_date',
    sord = 'ASC',
  } = payload;

  if (getUseMock()) {
    await delay();
    const list = cloneData(mockCouponLogRows);
    const totalRecords = list.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * rows;
    return {
      Success: 'Y',
      page: safePage,
      total: totalPages,
      records: totalRecords,
      rows: list.slice(start, start + rows),
    };
  }

  const res = await couponClient.post(
    'Coupon/getCouponLog',
    { system_type, sale_s_date, sale_e_date, sidx, sord },
    { params: { page, rows } }
  );
  return res.data;
}