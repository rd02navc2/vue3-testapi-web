import axios from 'axios';
import {
  mockYahooStoreCategories,
  mockMomoStoreCategories,
} from './mock/storeCategoryMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_STORE_CATEGORY_USE_MOCK';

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
      '商店類別 API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[bossReportClient] 登入狀態失效或權限不足:', status);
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

function delay(ms = 240) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeCategoryRows(rows = []) {
  return rows.map((item) => {
    const levels = [item.mytype_name0, item.mytype_name1, item.mytype_name2, item.mytype_name3]
      .filter((v) => v !== undefined && v !== null && String(v).trim() !== '');
    return {
      ...item,
      mytype_no: item.mytype_no,
      mytype_name0: item.mytype_name0 || '',
      mytype_name1: item.mytype_name1 || '',
      mytype_name2: item.mytype_name2 || '',
      fullPath: levels.join(' > '),
      depth: levels.length,
    };
  });
}

/**
 * 1. 取得 Yahoo 商店類別 (StoreCategory/getStoreCategory)
 * 支援分頁 query 參數 page, rows, sidx, sord 與 body payload
 */
export async function fetchYahooStoreCategories(params = {}) {
  const { page = 1, rows = 10, sidx = '', sord = 'asc', ...body } = params;

  if (getUseMock()) {
    await delay(220);
    return {
      Success: 'Y',
      rows: normalizeCategoryRows(structuredClone(mockYahooStoreCategories)),
    };
  }

  const res = await bossReportClient.post('StoreCategory/getStoreCategory', body, {
    params: { page, rows, sidx, sord },
  });
  const data = res.data || {};
  return {
    ...data,
    rows: normalizeCategoryRows(Array.isArray(data.rows) ? data.rows : []),
  };
}

/**
 * 2. 取得 momo 商店類別 (StoreCategory/getMomoStoreCategory)
 */
export async function fetchMomoStoreCategories(body = {}) {
  if (getUseMock()) {
    await delay(240);
    return {
      Success: 'Y',
      rows: normalizeCategoryRows(structuredClone(mockMomoStoreCategories)),
    };
  }

  const res = await bossReportClient.post('StoreCategory/getMomoStoreCategory', body);
  const data = res.data || {};
  return {
    ...data,
    rows: normalizeCategoryRows(Array.isArray(data.rows) ? data.rows : []),
  };
}