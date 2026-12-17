import axios from 'axios';
import { mockUniqloSaleRows } from './mock/uniqloSaleMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_UNIQLO_SALE_USE_MOCK';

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
      'UNIQLO 銷售 API 請求發生未知錯誤';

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

const WEEK_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

function getWeekChinese(dateStr) {
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '';
  return WEEK_NAMES[dt.getDay()] || '';
}

function formatNowStr() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}.0`;
}

function sortRows(rows, sidx, sord) {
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
 * 1. 取得 UNIQLO 銷售資料 (Uniqlo/getSaleData)
 */
export async function fetchUniqloSaleData(options = {}) {
  const {
    page = 1,
    rows = 10,
    sidx = 'sale_date',
    sord = 'asc',
    body = {},
  } = options;

  if (getUseMock()) {
    await delay(220);
    const sorted = sortRows(mockUniqloSaleRows, sidx, sord);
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

  const res = await bossReportClient.post('Uniqlo/getSaleData', body, {
    params: { page, rows, sidx, sord },
  });
  return res.data;
}

/**
 * 2. 新增或更新 UNIQLO 銷售資料 (Uniqlo/saveSaleData)
 * @param {{ sale_date: string, cust_number: number, fmb_income: number }} payload
 */
export async function saveUniqloSaleData(payload) {
  if (getUseMock()) {
    await delay(260);
    const saleDate = String(payload.sale_date || '').trim();
    const custNumber = Number(payload.cust_number ?? 0);
    const fmbIncome = Number(payload.fmb_income ?? 0);
    const nowStr = formatNowStr();

    const idx = mockUniqloSaleRows.findIndex((r) => r.sale_date === saleDate);
    if (idx !== -1) {
      mockUniqloSaleRows[idx] = {
        ...mockUniqloSaleRows[idx],
        cust_number: custNumber,
        fmb_income: fmbIncome,
        update_date: nowStr,
      };
    } else {
      mockUniqloSaleRows.push({
        sale_date: saleDate,
        week: getWeekChinese(saleDate),
        cust_number: custNumber,
        fmb_income: fmbIncome,
        create_date: nowStr,
        update_date: '',
      });
    }

    return {
      Success: 'Y',
    };
  }

  const res = await bossReportClient.post('Uniqlo/saveSaleData', {
    sale_date: payload.sale_date,
    cust_number: Number(payload.cust_number),
    fmb_income: Number(payload.fmb_income),
  });
  return res.data;
}