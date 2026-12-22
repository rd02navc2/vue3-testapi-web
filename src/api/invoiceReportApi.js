import axios from 'axios';
import {
  mockParkingLogRows,
  mockInvoiceAppendRows,
  mockInvAppByUidRows,
} from './mock/invoiceReportMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_INVOICE_REPORT_DASHBOARD_USE_MOCK';

// 不幫你補 /rest，直接以 VITE_INVOICE_REPORT_API_BASE 或 /InvoiceReport 為基底
export const invoiceReportClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_INVOICE_REPORT_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

invoiceReportClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'InvoiceReport API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[invoiceReportClient] Session 驗證失敗或無權限:', status);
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

function paginateRows(list, page = 1, rows = 10) {
  const safeRows = Math.max(1, Number(rows) || 10);
  const totalRecords = list.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / safeRows));
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (safePage - 1) * safeRows;
  return {
    Success: 'Y',
    page: safePage,
    total: totalPages,
    records: totalRecords,
    rows: list.slice(start, start + safeRows),
  };
}

// 1. POST /InvoiceReport/getParkingLog — 取得停車記錄
export async function getParkingLog(payload = {}, paging = {}) {
  const { page = 1, rows = 10, sidx = 'access_date', sord = 'DESC' } = paging;
  const { car_no = '' } = payload;

  if (getUseMock()) {
    await delay();
    const key = String(car_no || '').trim().toLowerCase();
    const filtered = key
      ? mockParkingLogRows.filter(
          (r) =>
            String(r.p_no || '').toLowerCase().includes(key) ||
            String(r.invoice_no || '').toLowerCase().includes(key) ||
            String(r.counter_id || '').toLowerCase().includes(key)
        )
      : mockParkingLogRows;
    return paginateRows(cloneData(filtered), page, rows);
  }

  const res = await invoiceReportClient.post(
    'InvoiceReport/getParkingLog',
    { car_no },
    { params: { page, rows, sidx, sord } }
  );
  return res.data;
}

// 2. POST /InvoiceReport/getInvoiceAppendQry — 取得發票補登查詢
export async function getInvoiceAppendQry(payload = {}, paging = {}) {
  const { page = 1, rows = 10, sidx = 'access_date', sord = 'asc' } = paging;
  const {
    point_type = '',
    from_date = '',
    end_date = '',
  } = payload;

  if (getUseMock()) {
    await delay();
    const list = cloneData(mockInvoiceAppendRows);
    return paginateRows(list, page, rows);
  }

  const res = await invoiceReportClient.post(
    'InvoiceReport/getInvoiceAppendQry',
    { point_type, from_date, end_date },
    { params: { page, rows, sidx, sord } }
  );
  return res.data;
}

// 3. POST /InvoiceReport/getInvAppQryByUID — 依使用者編號取得發票補登查詢
export async function getInvAppQryByUID(payload = {}, paging = {}) {
  const { page = 1, rows = 10, sidx = 'access_date', sord = 'asc' } = paging;
  const { user_id = '' } = payload;

  if (getUseMock()) {
    await delay();
    const key = String(user_id || '').trim().toLowerCase();
    const filtered = key
      ? mockInvAppByUidRows.filter((r) =>
          String(r.access_id || '').toLowerCase().includes(key)
        )
      : mockInvAppByUidRows;
    return paginateRows(cloneData(filtered.length ? filtered : mockInvAppByUidRows), page, rows);
  }

  const res = await invoiceReportClient.post(
    'InvoiceReport/getInvAppQryByUID',
    { user_id },
    { params: { page, rows, sidx, sord } }
  );
  return res.data;
}