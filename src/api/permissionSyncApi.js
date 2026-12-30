// src/api/permissionSyncApi.js
import { mockPermissionSyncSnapshot } from './mock/permissionSyncMockData.js';

const MOCK_STORAGE_KEY = 'permission_sync_use_mock';

const APP_COUNTER_ROOT = '/Permission/rest/syncAppCounter';
const FTP_TS_MEMBER_ROOT = '/Permission/rest/syncFtpTSMember';
const MEMBER_ROOT = '/Permission/rest/syncMember';
const SBD_FUND_ROOT = '/Permission/rest/syncSBDFund';
const SBD_SALE_ROOT = '/Permission/rest/syncSBDSale';
const TS_POINT_ROOT = '/Permission/rest/syncTSPoint';

let stateSnapshot = mockPermissionSyncSnapshot.map((item) => ({ ...item }));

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

function validateDateRange(sStartDate, sEndDate) {
  const start = String(sStartDate || '').trim();
  const end = String(sEndDate || '').trim();
  if ((start && !end) || (!start && end)) {
    return {
      valid: false,
      message: 'sStartDate 與 sEndDate 需同時提供或同時留空（後端僅在兩者皆非 null 時覆寫預設區間）'
    };
  }
  const datePattern = /^(\d{8}|\d{4}-\d{2}-\d{2})$/;
  if (start && !datePattern.test(start)) {
    return { valid: false, message: 'sStartDate 格式錯誤，請用 yyyy-MM-dd 或 yyyyMMdd' };
  }
  if (end && !datePattern.test(end)) {
    return { valid: false, message: 'sEndDate 格式錯誤，請用 yyyy-MM-dd 或 yyyyMMdd' };
  }
  return { valid: true, start, end };
}

function updateSnapshot(group, endpoint, dateRange, targetTables, detail) {
  const idx = stateSnapshot.findIndex(
    (item) => item.group === group && item.endpoint === endpoint
  );
  const nextRow = {
    id: `PS_${Date.now().toString().slice(-6)}`,
    group,
    endpoint,
    dateRange,
    targetTables,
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

// ==================== 1. SyncAppCounter ====================

/** GET /Permission/rest/syncAppCounter/syncAppCounter */
export async function syncAppCounter() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'SyncAppCounter',
      '/syncAppCounter',
      '即時全量',
      'TOPPROD.APP_COUNTER, TOPPROD.TS_COUNTER',
      '會員註冊統計資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: '會員註冊統計資料同步完成 (Mock)' };
  }
  return requestSync(`${APP_COUNTER_ROOT}/syncAppCounter`);
}

// ==================== 2. SyncFtpTSMember ====================

/** GET /Permission/rest/syncFtpTSMember/syncFtpTSMember */
export async function syncFtpTSMember() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'SyncFtpTSMember',
      '/syncFtpTSMember',
      '本地 TS_*.txt / FTP',
      'LPK_FILE, LPJ_FILE',
      '台新聯名卡會員資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: '台新聯名卡會員資料同步完成 (Mock)' };
  }
  return requestSync(`${FTP_TS_MEMBER_ROOT}/syncFtpTSMember`);
}

// ==================== 3. SyncMember ====================

/** GET /Permission/rest/syncMember/syncMember */
export async function syncMember() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'SyncMember',
      '/syncMember',
      '即時全量',
      'TOPPROD.LPK_FILE, TOPPROD.LPJ_FILE',
      '會員資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: '會員資料同步完成 (Mock)' };
  }
  return requestSync(`${MEMBER_ROOT}/syncMember`);
}

// ==================== 4. SyncSBDFund ====================

/** GET /Permission/rest/syncSBDFund/syncSBDFund */
export async function syncSBDFund() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'SyncSBDFund',
      '/syncSBDFund',
      '上月 IMK + 基礎檔',
      'IMA_FILE, IMK_FILE, IMZ_FILE, OBA_FILE',
      'SBD 基礎資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'SBD 基礎資料同步完成 (Mock)' };
  }
  return requestSync(`${SBD_FUND_ROOT}/syncSBDFund`);
}

// ==================== 5. SyncSBDSale ====================

/** GET /Permission/rest/syncSBDSale/syncSBDSale */
export async function syncSBDSale(sStartDate = '', sEndDate = '') {
  const check = validateDateRange(sStartDate, sEndDate);
  if (getUseMock()) {
    await delay();
    if (!check.valid) return { ok: false, status: 400, message: check.message };
    const range = check.start && check.end ? `${check.start} ～ ${check.end}` : '當日 (預設)';
    updateSnapshot(
      'SyncSBDSale',
      '/syncSBDSale',
      range,
      'TOPPROD.TC_PSB_FILE, TOPPROD.TC_PSA_FILE',
      'SBD 銷售資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'SBD 銷售資料同步完成 (Mock)' };
  }
  return requestSync(`${SBD_SALE_ROOT}/syncSBDSale`, { sStartDate, sEndDate });
}

// ==================== 6. SyncTSPoint ====================

/** GET /Permission/rest/syncTSPoint/syncTSPoint */
export async function syncTSPoint(sStartDate = '', sEndDate = '') {
  const check = validateDateRange(sStartDate, sEndDate);
  if (getUseMock()) {
    await delay();
    if (!check.valid) return { ok: false, status: 400, message: check.message };
    const range = check.start && check.end ? `${check.start} ～ ${check.end}` : '近 7 天 / 卡片設定區間';
    updateSnapshot(
      'SyncTSPoint',
      '/syncTSPoint',
      range,
      'TS_APPEND_POINT_LOG, LPJ_FILE, LSM_FILE',
      'TS 點數補點作業完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'TS 點數補點作業完成 (Mock)' };
  }
  return requestSync(`${TS_POINT_ROOT}/syncTSPoint`, { sStartDate, sEndDate });
}

export function getMockPermissionSyncSnapshot() {
  return stateSnapshot.map((item) => ({ ...item }));
}