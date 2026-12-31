// src/api/biMailApi.js
import axios from 'axios';
import { mockBiMailData } from './mock/biMailMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_BI_MAIL_USE_MOCK';

export const biMailClient = axios.create({
  baseURL: import.meta.env.VITE_BI_MAIL_API_BASE || '/Revenue/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json, text/html; charset=UTF-8',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

biMailClient.interceptors.response.use(
  (response) => {
    const data = response.data;
    if (typeof data === 'string') {
      try {
        response.data = JSON.parse(data);
      } catch {
        return Promise.reject(new Error('BI Mail 回傳非合法 JSON 格式'));
      }
    }
    return response;
  },
  (error) => {
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'BI Mail API 請求失敗';
    return Promise.reject(new Error(message));
  }
);

export function getBiMailUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK !== undefined) {
    return String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
  }
  return true;
}

export function setBiMailUseMock(enabled) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(enabled)));
}

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneMock(key) {
  const src = mockBiMailData[key];
  return typeof structuredClone === 'function'
    ? structuredClone(src)
    : JSON.parse(JSON.stringify(src));
}

function buildParams(params = {}) {
  return {
    sale_s_date: params.sale_s_date || '',
    cont_sale_s_date: params.cont_sale_s_date || params.sale_s_date || '',
    search_floor: params.search_floor || '',
    isContrast: String(params.isContrast ?? 'false'),
  };
}

function buildMockExcelUrl(prefix) {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const hm = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  return `/download/BIMailReport/${prefix}${ymd}${hm}.xlsx`;
}

// 1. GET /BIMail/getMailFloorAnalysis
export async function getMailFloorAnalysis(params = {}) {
  const query = buildParams(params);
  if (getBiMailUseMock()) {
    await delay(160);
    const data = cloneMock('floorAnalysis');
    if (query.search_floor && query.search_floor !== 'All') {
      data.rows = data.rows.filter((r) => r.lnt09 === query.search_floor);
    }
    return data;
  }
  const res = await biMailClient.get('/BIMail/getMailFloorAnalysis', { params: query });
  return res.data;
}

// 2. GET /BIMail/getMailSalesAnalysis
export async function getMailSalesAnalysis(params = {}) {
  const query = buildParams(params);
  if (getBiMailUseMock()) {
    await delay(180);
    return cloneMock('salesAnalysis');
  }
  const res = await biMailClient.get('/BIMail/getMailSalesAnalysis', { params: query });
  return res.data;
}

// 3. GET /BIMail/getMailDeptAnalysis
export async function getMailDeptAnalysis(params = {}) {
  const query = buildParams(params);
  if (getBiMailUseMock()) {
    await delay(200);
    const data = cloneMock('deptAnalysis');
    if (query.search_floor && query.search_floor !== 'All') {
      data.rows = data.rows.filter((r) => r.lnt09 === query.search_floor);
    }
    return data;
  }
  const res = await biMailClient.get('/BIMail/getMailDeptAnalysis', { params: query });
  return res.data;
}

// 4. GET /BIMailCentry/getMailCentryAnalysis
export async function getMailCentryAnalysis(params = {}) {
  const query = buildParams(params);
  if (getBiMailUseMock()) {
    await delay(180);
    return cloneMock('centryAnalysis');
  }
  const res = await biMailClient.get('/BIMailCentry/getMailCentryAnalysis', { params: query });
  return res.data;
}

// 5. GET /BIMailReport/genMailFloorAnalysisExcel
export async function genMailFloorAnalysisExcel(params = {}) {
  const query = buildParams(params);
  if (getBiMailUseMock()) {
    await delay(220);
    return { Success: 'Y', Url: buildMockExcelUrl('MailFloorAnalysis') };
  }
  const res = await biMailClient.get('/BIMailReport/genMailFloorAnalysisExcel', { params: query });
  return res.data;
}

// 6. GET /BIMailReport/genMailSalesAnalysisExcel
export async function genMailSalesAnalysisExcel(params = {}) {
  const query = buildParams(params);
  if (getBiMailUseMock()) {
    await delay(220);
    return { Success: 'Y', Url: buildMockExcelUrl('MailSalesAnalysis') };
  }
  const res = await biMailClient.get('/BIMailReport/genMailSalesAnalysisExcel', { params: query });
  return res.data;
}

// 7. GET /BIMailReport/genMailDeptAnalysisExcel
export async function genMailDeptAnalysisExcel(params = {}) {
  const query = buildParams(params);
  if (getBiMailUseMock()) {
    await delay(220);
    return { Success: 'Y', Url: buildMockExcelUrl('MailDeptAnalysis') };
  }
  const res = await biMailClient.get('/BIMailReport/genMailDeptAnalysisExcel', { params: query });
  return res.data;
}

// 8. GET /BIMailReport/genBIMailReportCentry
export async function genBIMailReportCentry(params = {}) {
  const query = buildParams(params);
  if (getBiMailUseMock()) {
    await delay(240);
    return { Success: 'Y', Url: buildMockExcelUrl('MailCentryAnalysis') };
  }
  const res = await biMailClient.get('/BIMailReport/genBIMailReportCentry', { params: query });
  return res.data;
}

export const biMailApi = {
  client: biMailClient,
  getUseMock: getBiMailUseMock,
  setUseMock: setBiMailUseMock,
  getMailFloorAnalysis,
  getMailSalesAnalysis,
  getMailDeptAnalysis,
  getMailCentryAnalysis,
  genMailFloorAnalysisExcel,
  genMailSalesAnalysisExcel,
  genMailDeptAnalysisExcel,
  genBIMailReportCentry,
};