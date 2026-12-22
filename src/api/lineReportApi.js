import axios from 'axios';
import { mockLineReportRows } from './mock/lineReportMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_LINE_REPORT_DASHBOARD_USE_MOCK';

export const lineReportClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_LINE_REPORT_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

lineReportClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'LineReport API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[lineReportClient] Session 驗證失敗或無權限:', status);
    }

    const err = new Error(message);
    err.status = status;
    err.data = error.response?.data;
    return Promise.reject(err);
  }
);

function readStorage(key) {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage errors
  }
}

export function getUseMock() {
  const saved = readStorage(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK !== undefined) {
    return String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
  }
  return true;
}

export function setUseMock(enabled) {
  writeStorage(MOCK_STORAGE_KEY, String(Boolean(enabled)));
}

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneData(val) {
  return JSON.parse(JSON.stringify(val));
}

function sortRows(rows, sidx, sord) {
  const field = sidx || 'access_date';
  const dir = String(sord || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = a[field];
    const vb = b[field];
    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * dir;
    }
    return String(va || '').localeCompare(String(vb || '')) * dir;
  });
}

// 1. POST /LineReport/getLineCounter — 取得 LINE 報表統計資料
export async function getLineCounter(payload = {}, paging = {}) {
  const { sFromDate = '', sEndDate = '' } = payload;
  const {
    page = 1,
    rows = 10,
    sidx = 'access_date',
    sord = 'desc',
  } = paging;

  if (getUseMock()) {
    await delay();
    const filtered = mockLineReportRows.filter((item) => {
      const matchFrom = !sFromDate || item.access_date >= sFromDate;
      const matchEnd = !sEndDate || item.access_date <= sEndDate;
      return matchFrom && matchEnd;
    });
    const sorted = sortRows(filtered, sidx, sord);
    const totalRecords = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const startIdx = (safePage - 1) * rows;

    return {
      Success: 'Y',
      page: safePage,
      total: totalPages,
      records: totalRecords,
      rows: cloneData(sorted.slice(startIdx, startIdx + rows)),
    };
  }

  const res = await lineReportClient.post(
    'LineReport/getLineCounter',
    { sFromDate, sEndDate },
    {
      params: { page, rows, sidx, sord },
    }
  );
  return res.data;
}