// src/api/reportCatchApi.js
import { mockGeneratedHistory } from './mock/reportCatchMockData.js';

const MOCK_STORAGE_KEY = 'report_catch_use_mock';
const BASE_URL = '/Report/rest/ReportCatch';
const DEFAULT_ROOT = 'C:/Users/davidchung/Documents/開發用/assets/download';

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setUseMock(flag) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(flag)));
}

function delay(ms = 240) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function timestampTag() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}`;
}

function parseJsonSafely(rawText, url, status) {
  if (!rawText) return {};
  try {
    return JSON.parse(rawText);
  } catch {
    throw new Error(
      `非 JSON 回應 (HTTP ${status}) @ ${url}：${rawText.slice(0, 200)}`
    );
  }
}

async function postJson(url, bodyPayload = {}) {
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8'
    },
    body: JSON.stringify(bodyPayload)
  });

  const rawText = await response.text();
  const data = parseJsonSafely(rawText, url, response.status);
  if (!response.ok && data.Success === undefined) {
    return {
      Success: 'N',
      ErrorMessage: data.ErrorMessage || `HTTP ${response.status}`
    };
  }
  return data;
}

function buildMockExcelResponse(prefix, payload) {
  const fileName = `${prefix}_${timestampTag()}.xlsx`;
  const fullPath = `${DEFAULT_ROOT}/Catch/${fileName}`;
  return {
    Success: 'Y',
    Url: fullPath,
    relativePath: `Catch/${fileName}`,
    filterUsed: payload
  };
}

/**
 * 1. POST /Report/rest/ReportCatch/genProductRankExcel
 * 產生自營商品排行 Excel 報表
 */
export async function genProductRankExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    return buildMockExcelResponse('ProductRank', payload);
  }
  return postJson(`${BASE_URL}/genProductRankExcel`, {
    sale_s_date: payload.sale_s_date || '',
    sale_e_date: payload.sale_e_date || '',
    counter_id: payload.counter_id || '',
    count: Number(payload.count) || 100
  });
}

/**
 * 2. POST /Report/rest/ReportCatch/genMemberListExcel
 * 產生會員名單 Excel 報表
 */
export async function genMemberListExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    return buildMockExcelResponse('MemberList', payload);
  }
  return postJson(`${BASE_URL}/genMemberListExcel`, {
    isExclude: payload.isExclude || 'false',
    search_exclude: Array.isArray(payload.search_exclude) ? payload.search_exclude : []
  });
}

/**
 * 3. POST /Report/rest/ReportCatch/genDeptTransactionExcel
 * 產生部類銷售 Excel 報表
 */
export async function genDeptTransactionExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    return buildMockExcelResponse('DeptTransaction', payload);
  }
  return postJson(`${BASE_URL}/genDeptTransactionExcel`, {
    sale_s_date: payload.sale_s_date || '',
    sale_e_date: payload.sale_e_date || '',
    sidx: payload.sidx || 'tc_psa04',
    sord: payload.sord || 'ASC'
  });
}

/**
 * 4. POST /Report/rest/ReportCatch/genMemberBuyExcel
 * 產生部類消費 Excel 報表
 */
export async function genMemberBuyExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    return buildMockExcelResponse('MemberBuy', payload);
  }
  return postJson(`${BASE_URL}/genMemberBuyExcel`, {
    sale_s_date: payload.sale_s_date || '',
    sale_e_date: payload.sale_e_date || '',
    sex_type: payload.sex_type || '',
    age_level: payload.age_level || '',
    search_city: payload.search_city || '',
    sidx: payload.sidx || '',
    sord: payload.sord || ''
  });
}

/**
 * 5. POST /Report/rest/ReportCatch/genMemberAgeBuyExcel
 * 產生年齡層消費 Excel 報表
 */
export async function genMemberAgeBuyExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    return buildMockExcelResponse('MemberAgeBuy', payload);
  }
  return postJson(`${BASE_URL}/genMemberAgeBuyExcel`, {
    sale_s_date: payload.sale_s_date || '',
    sale_e_date: payload.sale_e_date || '',
    search_type: payload.search_type || '',
    search_counterid: payload.search_counterid || '',
    sex_type: payload.sex_type || '',
    search_city: payload.search_city || '',
    sidx: payload.sidx || '',
    sord: payload.sord || ''
  });
}

/**
 * 6. POST /Report/rest/ReportCatch/download?filename=...
 * Controller 實際為 @PostMapping("/download") 並以 request.getParameter("filename") 讀取
 */
export async function downloadReportCatchFile(filename) {
  const cleanName = String(filename || '').trim();
  if (!cleanName) {
    return { ok: false, error: '請輸入或選擇檔案路徑 (filename)' };
  }

  if (getUseMock()) {
    await delay();
    const content = `Mock ReportCatch File: ${cleanName}\nGenerated at: ${new Date().toISOString()}\n`;
    const blob = new Blob([content], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = cleanName.split('/').pop().split('\\').pop() || 'report.xlsx';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return { ok: true, filename: cleanName, mock: true };
  }

  const downloadUrl = `${BASE_URL}/download?filename=${encodeURIComponent(cleanName)}`;
  const response = await fetch(downloadUrl, {
    method: 'POST',
    credentials: 'include'
  });

  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || contentType.includes('application/json')) {
    const rawText = await response.text();
    let errMsg = rawText || `下載失敗 (HTTP ${response.status})`;
    try {
      const parsed = JSON.parse(rawText);
      errMsg = parsed.ErrorMessage || errMsg;
    } catch {}
    return { ok: false, error: errMsg };
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = cleanName.split('/').pop().split('\\').pop() || 'report.xlsx';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return { ok: true, filename: cleanName, mock: false };
}

export { mockGeneratedHistory };