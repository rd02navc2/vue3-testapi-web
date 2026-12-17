import axios from 'axios';
import {
  mockYahooStoreShippings,
  mockRakutenStoreShippings,
  mockMomoStoreShippings,
} from './mock/storeShippingMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_STORE_SHIPPING_USE_MOCK';

export const bossReportClient = axios.create({
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

bossReportClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      '商店配送方式 API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[bossReportClient] Session 驗證失敗或無權限:', status);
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

function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeShippingRows(rows = [], platform = 'Yahoo') {
  return rows.map((item) => ({
    ...item,
    platform,
    Id: item.Id,
    Name: item.Name || '',
    UserDefaultOn: item.UserDefaultOn ?? '-',
    FeeType: item.FeeType ?? '-',
    Desc: item.Desc ?? '-',
  }));
}

/**
 * 1. 取得 Yahoo 商店配送方式 (StoreShipping/getStoreShipping)
 */
export async function fetchYahooStoreShippings(body = {}) {
  if (getUseMock()) {
    await delay(220);
    return {
      Success: 'Y',
      rows: normalizeShippingRows(structuredClone(mockYahooStoreShippings), 'Yahoo'),
    };
  }

  const res = await bossReportClient.post('StoreShipping/getStoreShipping', body);
  const data = res.data || {};
  return {
    ...data,
    rows: normalizeShippingRows(Array.isArray(data.rows) ? data.rows : [], 'Yahoo'),
  };
}

/**
 * 2. 取得樂天商店配送方式 (StoreShipping/getRakutenStoreShipping)
 */
export async function fetchRakutenStoreShippings(body = {}) {
  if (getUseMock()) {
    await delay(200);
    return {
      Success: 'Y',
      rows: normalizeShippingRows(structuredClone(mockRakutenStoreShippings), 'Rakuten'),
    };
  }

  const res = await bossReportClient.post('StoreShipping/getRakutenStoreShipping', body);
  const data = res.data || {};
  return {
    ...data,
    rows: normalizeShippingRows(Array.isArray(data.rows) ? data.rows : [], 'Rakuten'),
  };
}

/**
 * 3. 取得 momo 商店配送方式 (StoreShipping/getMomoStoreShipping)
 */
export async function fetchMomoStoreShippings(body = {}) {
  if (getUseMock()) {
    await delay(240);
    return {
      Success: 'Y',
      rows: normalizeShippingRows(structuredClone(mockMomoStoreShippings), 'momo'),
    };
  }

  const res = await bossReportClient.post('StoreShipping/getMomoStoreShipping', body);
  const data = res.data || {};
  return {
    ...data,
    rows: normalizeShippingRows(Array.isArray(data.rows) ? data.rows : [], 'momo'),
  };
}