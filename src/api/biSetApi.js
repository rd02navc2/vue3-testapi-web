// src/api/biSetApi.js
import axios from 'axios';
import {
  buildMockAllContrastResponse,
  buildMockContrastByYMResponse,
  buildMockSaveContrastResponse,
} from './mock/biSetMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_BI_SET_USE_MOCK';

export const biSetClient = axios.create({
  baseURL: import.meta.env.VITE_BI_SET_API_BASE || '/Revenue/rest',
  timeout: 30000,
  withCredentials: true,
  headers: {
    Accept: 'application/json, text/html; charset=UTF-8',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

// 後端回傳 text/html 但內容為 JSON 字串時，統一安全解析
biSetClient.interceptors.response.use(
  (response) => {
    const data = response.data;
    if (typeof data === 'string') {
      try {
        return { ...response, data: JSON.parse(data) };
      } catch (_) {
        return response;
      }
    }
    return response;
  },
  (error) => Promise.reject(error)
);

/**
 * 讀取 Mock 開關（優先 localStorage，其次 VITE_USE_MOCK）
 */
export function getBiSetMockEnabled() {
  const saved = window.localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return String(import.meta.env.VITE_USE_MOCK || 'true').toLowerCase() === 'true';
}

/**
 * 設定並持久化 Mock 開關
 */
export function setBiSetMockEnabled(enabled) {
  const flag = Boolean(enabled);
  window.localStorage.setItem(MOCK_STORAGE_KEY, String(flag));
  return flag;
}

function delay(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 1. GET /BISet/getAllContrast
 * 取得所有同期比對年月清單
 */
export async function getAllContrast(params = {}, options = {}) {
  const useMock = options.useMock ?? getBiSetMockEnabled();
  if (useMock) {
    await delay(220);
    return buildMockAllContrastResponse();
  }

  const res = await biSetClient.get('/BISet/getAllContrast', { params });
  return res.data;
}

/**
 * 2. GET /BISet/getContrastByYM
 * 依 ym 查詢每日同期比對設定
 */
export async function getContrastByYM(ym, params = {}, options = {}) {
  const targetYM = String(ym || params.ym || params.report_ym || '').trim();
  if (!targetYM) {
    return { Success: 'N', ErrorMessage: '缺少必要參數 ym', rows: [] };
  }

  const useMock = options.useMock ?? getBiSetMockEnabled();
  if (useMock) {
    await delay(260);
    return buildMockContrastByYMResponse(targetYM);
  }

  const res = await biSetClient.get('/BISet/getContrastByYM', {
    params: {
      ym: targetYM,
      report_ym: targetYM,
      ...params,
    },
  });
  return res.data;
}

/**
 * 3. GET /BISet/saveContrast
 * 批次儲存同期比對設定（對應後端 RequestJsonUtil 解析 _data）
 */
export async function saveContrast(dataRows = [], extraParams = {}, options = {}) {
  const rows = Array.isArray(dataRows) ? dataRows : [];
  const useMock = options.useMock ?? getBiSetMockEnabled();

  if (useMock) {
    await delay(300);
    return buildMockSaveContrastResponse(rows, extraParams.loginId || 'mock_user');
  }

  const res = await biSetClient.get('/BISet/saveContrast', {
    params: {
      ...extraParams,
      _data: JSON.stringify(rows),
    },
  });
  return res.data;
}

export const biSetApi = {
  getBiSetMockEnabled,
  setBiSetMockEnabled,
  getAllContrast,
  getContrastByYM,
  saveContrast,
};

export default biSetApi;