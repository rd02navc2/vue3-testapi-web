// src/api/biReportApi.js
import axios from 'axios';
import { createMockExcelUrl, mockBiReportHistory } from './mock/biReportMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_BI_REPORT_USE_MOCK';

export const biReportClient = axios.create({
  baseURL: import.meta.env.VITE_BI_REPORT_API_BASE || '/Revenue/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json, text/html; charset=UTF-8',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

biReportClient.interceptors.response.use(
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
 * 讀取 Mock 開關狀態（優先 localStorage，其次 VITE_USE_MOCK）
 */
export function getBiReportMockEnabled() {
  const saved = window.localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return String(import.meta.env.VITE_USE_MOCK || 'true').toLowerCase() === 'true';
}

/**
 * 切換並持久化 Mock 開關狀態
 */
export function setBiReportMockEnabled(enabled) {
  const flag = Boolean(enabled);
  window.localStorage.setItem(MOCK_STORAGE_KEY, String(flag));
  return flag;
}

function normalizeReportParams(params = {}) {
  const today = new Date().toISOString().slice(0, 10);
  return {
    sale_s_date: params.sale_s_date || today,
    sale_e_date: params.sale_e_date || params.sale_s_date || today,
    search_floor: params.search_floor || 'All',
    isContrast: String(params.isContrast ?? 'false'),
    cont_sale_s_date: params.cont_sale_s_date || '',
  };
}

function delay(ms = 350) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildMockExcelResponse(prefix, params, label) {
  const query = normalizeReportParams(params);
  const url = createMockExcelUrl(prefix, query.sale_s_date);
  return {
    Success: 'Y',
    Url: url,
    mock: true,
    label,
    params: query,
    summaryRows: [
      { floor: '1F', deptName: '化妝品部', dayBudget: 1250000, monthAccu: 18420000, yearAccu: 215600000 },
      { floor: '2F', deptName: '流行女裝', dayBudget: 860000, monthAccu: 11280000, yearAccu: 134900000 },
      { floor: 'B2', deptName: '超市餐飲', dayBudget: 940000, monthAccu: 14110000, yearAccu: 162300000 },
    ],
  };
}

/**
 * 1. GET /BIReport/genSaleAnalysisExcel
 */
export async function genSaleAnalysisExcel(params = {}, options = {}) {
  const useMock = options.useMock ?? getBiReportMockEnabled();
  const query = normalizeReportParams(params);

  if (useMock) {
    await delay(300);
    return buildMockExcelResponse('SaleAnalysis', query, '樓層部類業績分析');
  }

  const res = await biReportClient.get('/BIReport/genSaleAnalysisExcel', { params: query });
  return res.data;
}

/**
 * 2. GET /BIReport/genSaleRecordAnalysisExcel
 */
export async function genSaleRecordAnalysisExcel(params = {}, options = {}) {
  const useMock = options.useMock ?? getBiReportMockEnabled();
  const query = normalizeReportParams(params);

  if (useMock) {
    await delay(360);
    return buildMockExcelResponse('SaleRecordAnalysis', query, '交易筆單價分析');
  }

  const res = await biReportClient.get('/BIReport/genSaleRecordAnalysisExcel', { params: query });
  return res.data;
}

/**
 * 3. GET /BIReport/genGrossProfitExcel
 */
export async function genGrossProfitExcel(params = {}, options = {}) {
  const useMock = options.useMock ?? getBiReportMockEnabled();
  const query = normalizeReportParams(params);

  if (useMock) {
    await delay(320);
    return buildMockExcelResponse('GrossProfit', query, '毛利狀況分析');
  }

  const res = await biReportClient.get('/BIReport/genGrossProfitExcel', { params: query });
  return res.data;
}

/**
 * 4. GET /BIReport/genSaleCounterAnalysisExcel
 */
export async function genSaleCounterAnalysisExcel(params = {}, options = {}) {
  const useMock = options.useMock ?? getBiReportMockEnabled();
  const query = normalizeReportParams(params);

  if (useMock) {
    await delay(420);
    return buildMockExcelResponse('SaleCounterAnalysis', query, '各櫃業績分析');
  }

  const res = await biReportClient.get('/BIReport/genSaleCounterAnalysisExcel', { params: query });
  return res.data;
}

/**
 * 5. GET /BIReport/download
 * 依後端回傳之 Url (filename) 下載檔案；Mock 模式會產生可下載的假檔案 Blob
 */
export async function downloadBIReportExcel(filename, params = {}, options = {}) {
  if (!filename || !String(filename).trim()) {
    throw new Error('下載失敗：filename 不可為空');
  }

  const useMock = options.useMock ?? getBiReportMockEnabled();
  const query = normalizeReportParams(params);
  const cleanName = String(filename).split('/').pop() || 'BIReportMock.xlsx';

  if (useMock) {
    await delay(200);
    const content = [
      `BIReport Mock Export (${cleanName})`,
      `sale_s_date=${query.sale_s_date}`,
      `search_floor=${query.search_floor}`,
      `isContrast=${query.isContrast}`,
      '1F\t化妝品部\t1250000\t18420000',
      '2F\t流行女裝\t860000\t11280000',
    ].join('\n');
    const blob = new Blob(['\uFEFF' + content], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8',
    });
    return { blob, filename: cleanName, mock: true };
  }

  const res = await biReportClient.get('/BIReport/download', {
    params: {
      filename,
      ...query,
    },
    responseType: 'blob',
  });

  const disposition = res.headers?.['content-disposition'] || '';
  const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
  const resolvedName = match ? decodeURIComponent(match[1].replace(/"/g, '')) : cleanName;

  return {
    blob: res.data,
    filename: resolvedName,
    mock: false,
  };
}

export function triggerBrowserDownload(blob, filename) {
  const objectUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(objectUrl);
}

export const biReportApi = {
  getBiReportMockEnabled,
  setBiReportMockEnabled,
  genSaleAnalysisExcel,
  genSaleRecordAnalysisExcel,
  genGrossProfitExcel,
  genSaleCounterAnalysisExcel,
  downloadBIReportExcel,
  triggerBrowserDownload,
  mockBiReportHistory,
};

export default biReportApi;