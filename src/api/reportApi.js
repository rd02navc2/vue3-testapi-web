// src/api/reportApi.js
import {
  mockUserFunctions,
  mockBudgetRows,
  mockAssetRows,
  mockStaffAssetRows,
  mockDownloadableFiles
} from './mock/reportMockData.js';

const MOCK_STORAGE_KEY = 'report_dashboard_use_mock';
const BASE_URL = '/Report/rest/Report';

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
  if (!response.ok && data.Success === undefined && data.UserFunction === undefined) {
    return {
      Success: 'N',
      ErrorMessage: data.ErrorMessage || `HTTP ${response.status}`
    };
  }
  return data;
}

/**
 * 0. POST /Report/rest/Report/getUserFunction
 * 取得登入者授權功能樹
 */
export async function getUserFunction() {
  if (getUseMock()) {
    await delay();
    return { UserFunction: mockUserFunctions.map((x) => ({ ...x })) };
  }
  return postJson(`${BASE_URL}/getUserFunction`, {});
}

/**
 * 1. POST /Report/rest/Report/genOffPunchExcel
 * 產生出勤異常 Excel 報表
 */
export async function genOffPunchExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    const fileName = `HR_OFF_PUNCH_${timestampTag()}.xlsx`;
    return {
      Success: 'Y',
      Url: `C:/Users/davidchung/Documents/開發用/assets/download/HR/${fileName}`,
      relativePath: `HR/${fileName}`,
      filterUsed: payload
    };
  }
  return postJson(`${BASE_URL}/genOffPunchExcel`, payload);
}

/**
 * 2. POST /Report/rest/Report/genUnpairExcel
 * 產生上下班刷卡不成對 Excel 報表
 */
export async function genUnpairExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    const fileName = `HR_UNPAIR_${timestampTag()}.xlsx`;
    return {
      Success: 'Y',
      Url: `C:/Users/davidchung/Documents/開發用/assets/download/HR/${fileName}`,
      relativePath: `HR/${fileName}`
    };
  }
  return postJson(`${BASE_URL}/genUnpairExcel`, payload);
}

/**
 * 3. POST /Report/rest/Report/genOvertimeExcel
 * 產生加班異常 Excel 報表
 */
export async function genOvertimeExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    const fileName = `HR_OVERTIME_${timestampTag()}.xlsx`;
    return {
      Success: 'Y',
      Url: `C:/Users/davidchung/Documents/開發用/assets/download/HR/${fileName}`,
      relativePath: `HR/${fileName}`
    };
  }
  return postJson(`${BASE_URL}/genOvertimeExcel`, payload);
}

/**
 * 4. POST /Report/rest/Report/genBudgetExcel
 * 產生預算 Excel 報表
 */
export async function genBudgetExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    const fileName = `Budget_Day_${timestampTag()}.xlsx`;
    return {
      Success: 'Y',
      Url: `C:/Users/davidchung/Documents/開發用/assets/download/Budget/${fileName}`,
      relativePath: `Budget/${fileName}`
    };
  }
  return postJson(`${BASE_URL}/genBudgetExcel`, {
    b_month: payload.b_month || '',
    select_data: payload.select_data || mockBudgetRows
  });
}

/**
 * 5. POST /Report/rest/Report/genAssetExcel
 * 產生資產盤點 Excel 報表
 */
export async function genAssetExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    const fileName = `Asset_${timestampTag()}.xlsx`;
    return {
      Success: 'Y',
      Url: `C:/Users/davidchung/Documents/開發用/assets/download/Asset/${fileName}`,
      relativePath: `Asset/${fileName}`
    };
  }
  return postJson(`${BASE_URL}/genAssetExcel`, {
    inventory_date: payload.inventory_date || '',
    select_data: payload.select_data || mockAssetRows
  });
}

/**
 * 6. POST /Report/rest/Report/genStaffAssetExcel
 * 產生個人資產設備 Excel 報表
 */
export async function genStaffAssetExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    const fileName = `StaffAsset_${timestampTag()}.xlsx`;
    return {
      Success: 'Y',
      Url: `StaffAsset/${fileName}`,
      relativePath: `StaffAsset/${fileName}`
    };
  }
  return postJson(`${BASE_URL}/genStaffAssetExcel`, {
    select_data: payload.select_data || mockStaffAssetRows
  });
}

/**
 * 6-b. POST /Report/rest/Report/genStaffAssetExcelJson
 * Controller 內的 JSON 版本一對一補齊
 */
export async function genStaffAssetExcelJson(payload = {}) {
  if (getUseMock()) {
    await delay();
    const fileName = `StaffAsset_${timestampTag()}.xlsx`;
    return {
      Success: 'Y',
      Url: `C:/Users/davidchung/Documents/開發用/assets/download/StaffAsset/${fileName}`,
      relativePath: `StaffAsset/${fileName}`
    };
  }
  return postJson(`${BASE_URL}/genStaffAssetExcelJson`, {
    select_data: payload.select_data || mockStaffAssetRows
  });
}

/**
 * 7. GET /Report/rest/Report/download?filename=...
 * 下載已產生的報表檔案
 */
export async function downloadReportFile(filename) {
  const cleanName = String(filename || '').trim();
  if (!cleanName) {
    return { ok: false, error: '請輸入或選擇檔案名稱 (filename)' };
  }

  if (getUseMock()) {
    await delay();
    const content = `Mock Report File: ${cleanName}\nGenerated at: ${new Date().toISOString()}\n`;
    const blob = new Blob([content], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = cleanName.split('/').pop() || 'report.xlsx';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return { ok: true, filename: cleanName, mock: true };
  }

  const downloadUrl = `${BASE_URL}/download?filename=${encodeURIComponent(cleanName)}`;
  const response = await fetch(downloadUrl, {
    method: 'GET',
    credentials: 'include'
  });

  if (!response.ok) {
    const errText = await response.text();
    return {
      ok: false,
      error: errText || `下載失敗 (HTTP ${response.status})`
    };
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = cleanName.split('/').pop() || 'report.xlsx';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return { ok: true, filename: cleanName, mock: false };
}

export {
  mockBudgetRows,
  mockAssetRows,
  mockStaffAssetRows,
  mockDownloadableFiles
};