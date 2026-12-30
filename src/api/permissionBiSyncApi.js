// src/api/permissionBiSyncApi.js
import { mockBiSyncSnapshot } from './mock/permissionBiSyncMockData.js';

const MOCK_STORAGE_KEY = 'permission_bi_sync_use_mock';

const COUNTER_ROOT = '/Permission/rest/syncBICounter';
const DEPT_ROOT = '/Permission/rest/syncBIDept';
const FLOOR_ROOT = '/Permission/rest/syncBIFloor';
const SALES_ROOT = '/Permission/rest/syncBISales';

let stateSnapshot = mockBiSyncSnapshot.map((item) => ({ ...item }));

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

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      query.set(k, String(v).trim());
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

function updateSnapshot(group, endpoint, fromDate, endDate, targetTable, detail) {
  const range = fromDate && endDate ? `${fromDate} ～ ${endDate}` : (fromDate || endDate || '預設區間 (近15天)');
  const idx = stateSnapshot.findIndex(
    (item) => item.group === group && item.endpoint === endpoint
  );
  const nextRow = {
    id: `BIS_${Date.now().toString().slice(-6)}`,
    group,
    endpoint,
    dateRange: range,
    targetTable,
    status: 'SUCCESS',
    detail
  };
  if (idx >= 0) {
    stateSnapshot[idx] = nextRow;
  } else {
    stateSnapshot.unshift(nextRow);
  }
}

async function requestSync(url, params = {}) {
  const targetUrl = `${url}${buildQuery(params)}`;
  const response = await fetch(targetUrl, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json, text/plain, */*'
    }
  });

  const rawText = await response.text();
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      message: rawText || `HTTP ${response.status}`,
      raw: rawText
    };
  }

  return {
    ok: true,
    status: response.status,
    message: rawText || 'OK (200)',
    raw: rawText
  };
}

function validateRange(sFromDate, sEndDate) {
  const from = String(sFromDate || '').trim();
  const end = String(sEndDate || '').trim();
  if ((from && !end) || (!from && end)) {
    return {
      valid: false,
      message: '後端 doSync 僅在 sFromDate 與 sEndDate 同時提供時覆寫預設區間，請兩者皆填或皆留空'
    };
  }
  const datePattern = /^(\d{8}|\d{4}-\d{2}-\d{2})$/;
  if (from && !datePattern.test(from)) {
    return { valid: false, message: 'sFromDate 格式錯誤，請用 yyyy-MM-dd 或 yyyyMMdd' };
  }
  if (end && !datePattern.test(end)) {
    return { valid: false, message: 'sEndDate 格式錯誤，請用 yyyy-MM-dd 或 yyyyMMdd' };
  }
  return { valid: true, from, end };
}

// ==================== SyncBICounter (2 支) ====================

/** 1. GET /Permission/rest/syncBICounter/syncBICounter */
export async function syncBICounter(sFromDate = '', sEndDate = '') {
  const check = validateRange(sFromDate, sEndDate);
  if (getUseMock()) {
    await delay();
    if (!check.valid) return { ok: false, status: 400, message: check.message };
    updateSnapshot(
      'SyncBICounter',
      '/syncBICounter',
      check.from,
      check.end,
      'BI_DAY_COUNTER_REPORT',
      '日櫃位業績分析同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'BI 日櫃位業績分析同步完成 (Mock)' };
  }
  return requestSync(`${COUNTER_ROOT}/syncBICounter`, { sFromDate, sEndDate });
}

/** 2. GET /Permission/rest/syncBICounter/syncBICounterBackup */
export async function syncBICounterBackup(sFromDate = '', sEndDate = '') {
  const check = validateRange(sFromDate, sEndDate);
  if (getUseMock()) {
    await delay();
    if (!check.valid) return { ok: false, status: 400, message: check.message };
    updateSnapshot(
      'SyncBICounter',
      '/syncBICounterBackup',
      check.from,
      check.end,
      'BI_DAY_COUNTER_REPORT',
      '備份日櫃位業績分析同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'BI 備份日櫃位業績分析同步完成 (Mock)' };
  }
  return requestSync(`${COUNTER_ROOT}/syncBICounterBackup`, { sFromDate, sEndDate });
}

// ==================== SyncBIDept (2 支) ====================

/** 3. GET /Permission/rest/syncBIDept/syncBIDept */
export async function syncBIDept(sFromDate = '', sEndDate = '') {
  const check = validateRange(sFromDate, sEndDate);
  if (getUseMock()) {
    await delay();
    if (!check.valid) return { ok: false, status: 400, message: check.message };
    updateSnapshot(
      'SyncBIDept',
      '/syncBIDept',
      check.from,
      check.end,
      'BI_DAY_DEPT_REPORT',
      '日部類業績分析同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'BI 日部類業績分析同步完成 (Mock)' };
  }
  return requestSync(`${DEPT_ROOT}/syncBIDept`, { sFromDate, sEndDate });
}

/** 4. GET /Permission/rest/syncBIDept/syncBIDeptBackup */
export async function syncBIDeptBackup(sFromDate = '', sEndDate = '') {
  const check = validateRange(sFromDate, sEndDate);
  if (getUseMock()) {
    await delay();
    if (!check.valid) return { ok: false, status: 400, message: check.message };
    updateSnapshot(
      'SyncBIDept',
      '/syncBIDeptBackup',
      check.from,
      check.end,
      'BI_DAY_DEPT_REPORT',
      '備份日部類業績分析同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'BI 備份日部類業績分析同步完成 (Mock)' };
  }
  return requestSync(`${DEPT_ROOT}/syncBIDeptBackup`, { sFromDate, sEndDate });
}

// ==================== SyncBIFloor (2 支) ====================

/** 5. GET /Permission/rest/syncBIFloor/syncBIFloor */
export async function syncBIFloor(sFromDate = '', sEndDate = '') {
  const check = validateRange(sFromDate, sEndDate);
  if (getUseMock()) {
    await delay();
    if (!check.valid) return { ok: false, status: 400, message: check.message };
    updateSnapshot(
      'SyncBIFloor',
      '/syncBIFloor',
      check.from,
      check.end,
      'BI_DAY_FLOOR_REPORT',
      '日樓層業績分析同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'BI 日樓層業績分析同步完成 (Mock)' };
  }
  return requestSync(`${FLOOR_ROOT}/syncBIFloor`, { sFromDate, sEndDate });
}

/** 6. GET /Permission/rest/syncBIFloor/syncBIFloorBackup */
export async function syncBIFloorBackup(sFromDate = '', sEndDate = '') {
  const check = validateRange(sFromDate, sEndDate);
  if (getUseMock()) {
    await delay();
    if (!check.valid) return { ok: false, status: 400, message: check.message };
    updateSnapshot(
      'SyncBIFloor',
      '/syncBIFloorBackup',
      check.from,
      check.end,
      'BI_DAY_FLOOR_REPORT',
      '備份日樓層業績分析同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'BI 備份日樓層業績分析同步完成 (Mock)' };
  }
  return requestSync(`${FLOOR_ROOT}/syncBIFloorBackup`, { sFromDate, sEndDate });
}

// ==================== SyncBISales (2 支) ====================

/** 7. GET /Permission/rest/syncBISales/syncBISales */
export async function syncBISales(sFromDate = '', sEndDate = '') {
  const check = validateRange(sFromDate, sEndDate);
  if (getUseMock()) {
    await delay();
    if (!check.valid) return { ok: false, status: 400, message: check.message };
    updateSnapshot(
      'SyncBISales',
      '/syncBISales',
      check.from,
      check.end,
      'BI_DAY_SALES_REPORT',
      '日營業部門業績分析同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'BI 日營業部門業績分析同步完成 (Mock)' };
  }
  return requestSync(`${SALES_ROOT}/syncBISales`, { sFromDate, sEndDate });
}

/** 8. GET /Permission/rest/syncBISales/syncBISalesBackup */
export async function syncBISalesBackup(sFromDate = '', sEndDate = '') {
  const check = validateRange(sFromDate, sEndDate);
  if (getUseMock()) {
    await delay();
    if (!check.valid) return { ok: false, status: 400, message: check.message };
    updateSnapshot(
      'SyncBISales',
      '/syncBISalesBackup',
      check.from,
      check.end,
      'BI_DAY_SALES_REPORT',
      '備份日營業部門業績分析同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'BI 備份日營業部門業績分析同步完成 (Mock)' };
  }
  return requestSync(`${SALES_ROOT}/syncBISalesBackup`, { sFromDate, sEndDate });
}

export function getMockPermissionBiSyncSnapshot() {
  return stateSnapshot.map((item) => ({ ...item }));
}