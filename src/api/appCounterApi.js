import axios from 'axios';
import { mockAppCounterRows } from './mock/appCounterMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_APP_COUNTER_USE_MOCK';

export const appCounterClient = axios.create({
  baseURL: import.meta.env.VITE_REPORT_API_BASE || '/Report/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

appCounterClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      '簽到/簽退 API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[appCounterClient] Session 驗證失敗或無權限:', status);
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

function normalizeRows(rows = []) {
  return rows.map((r) => ({
    lpj04: r.lpj04 ?? '',
    counter_all: Number(r.counter_all ?? 0),
    counter_000: Number(r.counter_000 ?? 0),
    counter_app: Number(r.counter_app ?? 0),
    counter_beyond: Number(r.counter_beyond ?? 0),
    counter_non_beyond: Number(r.counter_non_beyond ?? 0),
  }));
}

function sortRows(rows, sidx = 'lpj04', sord = 'asc') {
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
 * 取得 APP 櫃位統計資料 (AppReport/getAppCounter)
 */
export async function fetchAppCounter(options = {}) {
  const {
    page = 1,
    rows = 10,
    sidx = 'lpj04',
    sord = 'asc',
    sale_s_date = '',
    sale_e_date = '',
  } = options;

  if (getUseMock()) {
    await delay(220);
    const all = normalizeRows(mockAppCounterRows).filter((item) => {
      if (sale_s_date && item.lpj04 && item.lpj04 < sale_s_date) return false;
      if (sale_e_date && item.lpj04 && item.lpj04 > sale_e_date) return false;
      return true;
    });

    const sorted = sortRows(all, sidx, sord);
    const totalRecords = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * rows;
    const pagedRows = sorted.slice(start, start + rows);

    return {
      page: safePage,
      total: totalPages,
      records: totalRecords,
      Success: 'Y',
      rows: structuredClone(pagedRows),
    };
  }

  console.log('[appCounterApi] LIVE request baseURL:', appCounterClient.defaults.baseURL);

  const res = await appCounterClient.post(
    'AppReport/getAppCounter',
    {
      sale_s_date,
      sale_e_date,
    },
    {
      params: { page, rows, sidx, sord },
    }
  );

  const data = res.data || {};
  return {
    ...data,
    rows: normalizeRows(Array.isArray(data.rows) ? data.rows : []),
  };
}