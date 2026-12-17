import axios from 'axios';
import { mockWebSignRows } from './mock/webSignMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_WEB_SIGN_USE_MOCK';

export const webSignClient = axios.create({
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

webSignClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      '簽到/簽退 API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[webSignClient] Session 驗證失敗或無權限:', status);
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

function formatDateTime(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatMonth(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/**
 * 1. 取得簽到/簽退資料 (WebSign/getSignData)
 * @param {{ search_cno?: string, sale_s_date?: string }} payload
 */
export async function fetchSignData(payload = {}) {
  const searchCno = String(payload.search_cno || '').trim();
  const saleSDate = String(payload.sale_s_date || '').trim();

  if (getUseMock()) {
    await delay(220);
    const filtered = mockWebSignRows.filter((row) => {
      if (searchCno && String(row.Company || '').toLowerCase() !== searchCno.toLowerCase()) {
        return false;
      }
      if (saleSDate && String(row.sale_s_date || '') !== saleSDate) {
        return false;
      }
      return true;
    });
    return {
      Success: 'Y',
      rows: structuredClone(filtered),
    };
  }

  const res = await webSignClient.post('WebSign/getSignData', {
    search_cno: searchCno,
    sale_s_date: saleSDate,
  });
  return res.data;
}

/**
 * 2. 執行簽到 / 簽退 (WebSign/sign)
 * search_duty: '2' (簽到) | '3' (簽退)
 * @param {{ search_duty: '2' | '3', ServiceEndTime: string, access_id?: string, access_name?: string }} payload
 */
export async function executeSignAction(payload) {
  const duty = String(payload.search_duty || '2');
  const serviceEndTime = String(payload.ServiceEndTime || '18:00').trim();
  const accessId = String(payload.access_id || 'IT001').trim();
  const accessName = String(payload.access_name || 'David Chung').trim();

  if (getUseMock()) {
    await delay(260);
    const now = new Date();
    const nowStr = formatDateTime(now);
    const todayPrefix = nowStr.slice(0, 10);

    const existingIdx = mockWebSignRows.findIndex(
      (r) =>
        r.access_id === accessId &&
        String(r.SignInTime || '').startsWith(todayPrefix)
    );

    if (duty === '2') {
      if (existingIdx === -1) {
        mockWebSignRows.unshift({
          Company: 'beyondplaza',
          CompanyName: '比漾廣場股份有限公司',
          SignInTime: nowStr,
          SignOutTime: '',
          TotHours: 0,
          TotMinutes: 0,
          access_id: accessId,
          access_name: accessName,
          ServiceEndTime: serviceEndTime,
          sale_s_date: formatMonth(now),
        });
      }
    } else if (duty === '3') {
      if (existingIdx !== -1) {
        const target = mockWebSignRows[existingIdx];
        const signInDt = target.SignInTime
          ? new Date(target.SignInTime.replace(' ', 'T'))
          : now;
        const diffMins = Math.max(0, Math.floor((now.getTime() - signInDt.getTime()) / 60000));
        mockWebSignRows[existingIdx] = {
          ...target,
          SignOutTime: nowStr,
          TotHours: Math.floor(diffMins / 60),
          TotMinutes: diffMins % 60,
        };
      }
    }

    return {
      Success: 'Y',
    };
  }

  const res = await webSignClient.post('WebSign/sign', {
    search_duty: duty,
    ServiceEndTime: serviceEndTime,
  });
  return res.data;
}