import axios from 'axios';
import {
  mockYahooCategoryList,
  mockMomoCategoryList,
} from './mock/yahooMomoCategoryMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_YAHOO_MOMO_CATEGORY_USE_MOCK';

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
      '商店類別查詢發生錯誤';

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

function enrichRows(rows = []) {
  return rows.map((row) => {
    const levels = [row.mytype_name0, row.mytype_name1, row.mytype_name2, row.mytype_name3]
      .filter((val) => val !== undefined && val !== null && String(val).trim() !== '');
    return {
      ...row,
      mytype_no: row.mytype_no,
      mytype_name0: row.mytype_name0 || '',
      mytype_name1: row.mytype_name1 || '',
      mytype_name2: row.mytype_name2 || '',
      fullPath: levels.join(' > '),
      levelCount: levels.length,
    };
  });
}

function sortRows(rows, sidx, sord) {
  if (!sidx) return rows;
  const dir = String(sord || 'asc').toLowerCase() === 'desc' ? -1 : 1;
  return [...rows].sort((a, b) => {
    const va = a[sidx] ?? '';
    const vb = b[sidx] ?? '';
    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * dir;
    }
    return String(va).localeCompare(String(vb), 'zh-Hant') * dir;
  });
}

/**
 * 查詢 Yahoo 商店類別 (StoreCategory/getStoreCategory)
 */
export async function getYahooStoreCategory(options = {}) {
  const {
    page = 1,
    rows = 10,
    sidx = 'mytype_no',
    sord = 'asc',
    body = {},
  } = options;

  if (getUseMock()) {
    await delay(220);
    const sorted = sortRows(mockYahooCategoryList, sidx, sord);
    return {
      Success: 'Y',
      rows: enrichRows(structuredClone(sorted)),
    };
  }

  const res = await bossReportClient.post('StoreCategory/getStoreCategory', body, {
    params: { page, rows, sidx, sord },
  });
  const data = res.data || {};
  return {
    ...data,
    rows: enrichRows(Array.isArray(data.rows) ? data.rows : []),
  };
}

/**
 * 查詢 momo 商店類別 (StoreCategory/getMomoStoreCategory)
 */
export async function getMomoStoreCategory(options = {}) {
  const {
    sidx = 'mytype_no',
    sord = 'asc',
    body = {},
  } = options;

  if (getUseMock()) {
    await delay(240);
    const sorted = sortRows(mockMomoCategoryList, sidx, sord);
    return {
      Success: 'Y',
      rows: enrichRows(structuredClone(sorted)),
    };
  }

  const res = await bossReportClient.post('StoreCategory/getMomoStoreCategory', body);
  const data = res.data || {};
  const enriched = enrichRows(Array.isArray(data.rows) ? data.rows : []);
  return {
    ...data,
    rows: sortRows(enriched, sidx, sord),
  };
}