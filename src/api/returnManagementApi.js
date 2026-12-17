// src/api/returnManagementApi.js
import { mockReturnRecords, mockReturnAbRecords } from './mock/returnManagementMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_RETURN_USE_MOCK';
const DEFAULT_USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const BASE_URL = (import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/').replace(/\/?$/, '/');

let localReturns = structuredClone(mockReturnRecords);
let localReturnAbs = structuredClone(mockReturnAbRecords);

export function getReturnUseMock() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const queryMock = params.get('mock');
    if (queryMock === '1' || queryMock === 'true') return true;
    if (queryMock === '0' || queryMock === 'false') return false;

    const saved = window.localStorage.getItem(MOCK_STORAGE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  }
  return DEFAULT_USE_MOCK;
}

export function setReturnUseMock(enabled) {
  const value = Boolean(enabled);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(MOCK_STORAGE_KEY, String(value));
  }
  return value;
}

export function resetReturnMockData() {
  localReturns = structuredClone(mockReturnRecords);
  localReturnAbs = structuredClone(mockReturnAbRecords);
}

const delay = (ms = 240) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 查詢退貨明細 (對應 ReturnController.getReturn -> /Yahoo/rest/Return/getReturn)
 */
export async function fetchReturnList({
  platform = 'Yahoo',
  sale_s_date = '2026-12-01',
  sale_e_date = '2026-12-31',
  search_orderid = '',
} = {}) {
  if (getReturnUseMock()) {
    await delay(220);
    const filtered = localReturns.filter((row) => {
      if (platform && platform !== 'ALL' && row.platform !== platform) return false;
      if (sale_s_date && row.ReturnCreateDate < sale_s_date) return false;
      if (sale_e_date && row.ReturnCreateDate > sale_e_date) return false;
      if (search_orderid) {
        const kw = search_orderid.toLowerCase();
        const matchOrder = String(row.order_id || '').toLowerCase().includes(kw);
        const matchTx = String(row.transaction_id || '').toLowerCase().includes(kw);
        const matchReturn = String(row.return_id || '').toLowerCase().includes(kw);
        if (!matchOrder && !matchTx && !matchReturn) return false;
      }
      return true;
    });
    return { Success: 'Y', rows: structuredClone(filtered) };
  }

  const res = await fetch(`${BASE_URL}Return/getReturn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ platform, sale_s_date, sale_e_date, search_orderid }),
  });
  return res.json();
}

/**
 * 查詢退貨異常明細 (對應 ReturnController.getReturnAb -> /Yahoo/rest/Return/getReturnAb)
 */
export async function fetchReturnAbList({
  sale_s_date = '2026-12-01',
  sale_e_date = '2026-12-31',
} = {}) {
  if (getReturnUseMock()) {
    await delay(220);
    const filtered = localReturnAbs.filter((row) => {
      if (sale_s_date && row.ReturnCreateDate < sale_s_date) return false;
      if (sale_e_date && row.ReturnCreateDate > sale_e_date) return false;
      return true;
    });
    return { Success: 'Y', rows: structuredClone(filtered) };
  }

  const res = await fetch(`${BASE_URL}Return/getReturnAb`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ sale_s_date, sale_e_date }),
  });
  return res.json();
}

/**
 * 批次核准 / 駁回退貨 (對應 ReturnController.submit -> /Yahoo/rest/Return/submit)
 * payload: { action: 'Yes' | 'No', returnReason: string, select_data: [{ return_id, transaction_id }] }
 */
export async function submitReturnAction({ action = 'Yes', returnReason = '', select_data = [] }) {
  if (!Array.isArray(select_data) || select_data.length === 0) {
    return { Success: 'N', ErrorMessage: '請至少勾選一筆退貨紀錄' };
  }

  if (action.toLowerCase() === 'no' && !returnReason.trim()) {
    return { Success: 'N', ErrorMessage: '駁回退貨（No）時請填寫駁回原因（returnReason）' };
  }

  if (getReturnUseMock()) {
    await delay(260);
    const idSet = new Set(select_data.map((d) => d.return_id));
    const statusLabel = action.toLowerCase() === 'yes' ? '已核准 (Yes)' : `已駁回 (${returnReason.trim()})`;
    localReturns = localReturns.map((row) => {
      if (!idSet.has(row.return_id)) return row;
      return {
        ...row,
        ReturnStatus: statusLabel,
        ReturnStatusDesc: statusLabel,
      };
    });
    return { Success: 'Y' };
  }

  const res = await fetch(`${BASE_URL}Return/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ action, returnReason, select_data }),
  });
  return res.json();
}