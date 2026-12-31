// src/api/biCheckApi.js
import axios from 'axios';
import { EXCLUDED_COUNTER_KEYS, mockBiCheckData } from './mock/biCheckMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_BI_CHECK_USE_MOCK';

export const biCheckClient = axios.create({
  baseURL: import.meta.env.VITE_BI_CHECK_API_BASE || '/Revenue/rest/BICheck/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json, text/html; charset=UTF-8',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

biCheckClient.interceptors.response.use(
  (response) => {
    const data = response.data;
    if (typeof data === 'string') {
      try {
        response.data = JSON.parse(data);
      } catch {
        return Promise.reject(new Error('BICheck 回傳非合法 JSON 格式'));
      }
    }
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      error.response?.data?.ErrorMessage ||
      error.message ||
      'BICheck API 請求失敗';
    if (status === 401 || status === 403) {
      console.warn('[biCheckClient] 權限或 Session 驗證失敗:', status);
    }
    return Promise.reject(new Error(message));
  }
);

export function getBiCheckUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK !== undefined) {
    return String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
  }
  return true;
}

export function setBiCheckUseMock(enabled) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(enabled)));
}

function delay(ms = 200) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clonePayload(key) {
  const src = mockBiCheckData[key];
  return typeof structuredClone === 'function'
    ? structuredClone(src)
    : JSON.parse(JSON.stringify(src));
}

/**
 * POST /Revenue/rest/BICheck/checkSales
 * @param {{ sale_s_date: string, search_floor?: string, isContrast?: string | boolean }} params
 */
export async function checkSales(params = {}) {
  const payload = {
    sale_s_date: params.sale_s_date || '',
    search_floor: params.search_floor || '',
    isContrast: String(params.isContrast ?? 'false'),
  };

  if (getBiCheckUseMock()) {
    await delay(180);
    const mock = clonePayload('checkSales');
    const rows = payload.search_floor && payload.search_floor !== 'All'
      ? mock.rows.filter((r) => r.lnt09 === payload.search_floor)
      : mock.rows;
    return { ...mock, rows };
  }

  const res = await biCheckClient.post('checkSales', payload);
  return res.data || { Success: 'N', rows: [] };
}

/**
 * POST /Revenue/rest/BICheck/checkCounter
 * @param {{ sale_s_date: string, sale_e_date: string, search_floor: string, isContrast?: string | boolean }} params
 */
export async function checkCounter(params = {}) {
  const payload = {
    sale_s_date: params.sale_s_date || '',
    sale_e_date: params.sale_e_date || '',
    search_floor: params.search_floor || '4F',
    isContrast: String(params.isContrast ?? 'false'),
  };

  if (getBiCheckUseMock()) {
    await delay(220);
    const mock = clonePayload('checkCounter');
    const rows = mock.rows.filter((r) => {
      const key = `${r.lnt09 || ''}${r.lnt33 || ''}${r.tc_psa01 || ''}`;
      if (EXCLUDED_COUNTER_KEYS.has(key)) return false;
      if (payload.search_floor && payload.search_floor !== 'All') {
        return r.lnt09 === payload.search_floor;
      }
      return true;
    });
    return { ...mock, rows };
  }

  const res = await biCheckClient.post('checkCounter', payload);
  return res.data || { Success: 'N', rows: [] };
}

export const biCheckApi = {
  client: biCheckClient,
  getUseMock: getBiCheckUseMock,
  setUseMock: setBiCheckUseMock,
  checkSales,
  checkCounter,
};