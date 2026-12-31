// src/api/biApi.js
import axios from 'axios';
import { mockBiData } from './mock/biMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_BI_USE_MOCK';

export const biClient = axios.create({
  baseURL: import.meta.env.VITE_BI_API_BASE || '/Revenue/rest/BI/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

biClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'BI API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[biClient] Session 驗證失敗或無權限:', status);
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

// 相容先前 BiDashboard.vue 的開關函式名稱
export const isMockEnabled = getUseMock;
export const setMockEnabled = setUseMock;

function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneMock(key) {
  const payload = mockBiData[key];
  if (!payload) {
    throw new Error(`Mock 資料缺少鍵值: ${key}`);
  }
  return typeof structuredClone === 'function'
    ? structuredClone(payload)
    : JSON.parse(JSON.stringify(payload));
}

function filterByFloor(rows = [], searchFloor = 'All') {
  if (!searchFloor || searchFloor === 'All') return rows;
  return rows.filter((r) => !r.lnt09 || r.lnt09 === searchFloor || r.oba02 === '小計');
}

function normalizePayload(data = {}, filterFloor = false, searchFloor = 'All') {
  const rows = Array.isArray(data.rows) ? data.rows : [];
  return {
    ...data,
    rows: filterFloor ? filterByFloor(rows, searchFloor) : rows,
  };
}

// 1. POST /Revenue/rest/BI/getUserFunction
export async function getUserFunction(params = {}) {
  if (getUseMock()) {
    await delay(140);
    return cloneMock('getUserFunction');
  }

  console.log('[biApi] LIVE POST getUserFunction baseURL:', biClient.defaults.baseURL);
  const res = await biClient.post('getUserFunction', params);
  return res.data || {};
}

// 2. GET /Revenue/rest/BI/getSaleAnalysis
export async function getSaleAnalysis(params = {}) {
  if (getUseMock()) {
    await delay(200);
    return normalizePayload(cloneMock('getSaleAnalysis'), true, params.search_floor);
  }

  console.log('[biApi] LIVE GET getSaleAnalysis baseURL:', biClient.defaults.baseURL);
  const res = await biClient.get('getSaleAnalysis', { params });
  return normalizePayload(res.data || {}, false);
}

// 3. GET /Revenue/rest/BI/getSaleRecordAnalysis
export async function getSaleRecordAnalysis(params = {}) {
  if (getUseMock()) {
    await delay(200);
    return normalizePayload(cloneMock('getSaleRecordAnalysis'), true, params.search_floor);
  }

  console.log('[biApi] LIVE GET getSaleRecordAnalysis baseURL:', biClient.defaults.baseURL);
  const res = await biClient.get('getSaleRecordAnalysis', { params });
  return normalizePayload(res.data || {}, false);
}

// 4. GET /Revenue/rest/BI/getGrossProfit
export async function getGrossProfit(params = {}) {
  if (getUseMock()) {
    await delay(200);
    return normalizePayload(cloneMock('getGrossProfit'), true, params.search_floor);
  }

  console.log('[biApi] LIVE GET getGrossProfit baseURL:', biClient.defaults.baseURL);
  const res = await biClient.get('getGrossProfit', { params });
  return normalizePayload(res.data || {}, false);
}

// 5. GET /Revenue/rest/BI/getSaleCounterAnalysis
export async function getSaleCounterAnalysis(params = {}) {
  if (getUseMock()) {
    await delay(220);
    return normalizePayload(cloneMock('getSaleCounterAnalysis'), true, params.search_floor);
  }

  console.log('[biApi] LIVE GET getSaleCounterAnalysis baseURL:', biClient.defaults.baseURL);
  const res = await biClient.get('getSaleCounterAnalysis', { params });
  return normalizePayload(res.data || {}, false);
}

// 6. GET /Revenue/rest/BI/getAnnual
export async function getAnnual(params = {}) {
  if (getUseMock()) {
    await delay(200);
    return cloneMock('getAnnual');
  }

  console.log('[biApi] LIVE GET getAnnual baseURL:', biClient.defaults.baseURL);
  const res = await biClient.get('getAnnual', { params });
  return res.data || {};
}

export const biApi = {
  client: biClient,
  getUseMock,
  setUseMock,
  isMockEnabled,
  setMockEnabled,
  getUserFunction,
  getSaleAnalysis,
  getSaleRecordAnalysis,
  getGrossProfit,
  getSaleCounterAnalysis,
  getAnnual,
};