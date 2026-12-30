// src/api/permissionMailApi.js
import { mockSyncHistory } from './mock/permissionMailMockData.js';

const MOCK_STORAGE_KEY = 'permission_mail_use_mock';

const BI4SALES_ROOT = '/Permisssion/rest/bi4Sales';
const BIMAIL_ROOT = '/Permisssion/rest/biMailBy001';
const CENTRY_ROOT = '/Permission/rest/centryMailBy';

let stateHistory = mockSyncHistory.map((item) => ({ ...item }));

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

function pushHistory(entry) {
  stateHistory.unshift({
    id: `PRM_${Date.now().toString().slice(-6)}`,
    ...entry
  });
}

async function requestSync(url, method = 'GET', params = {}) {
  const targetUrl = `${url}${buildQuery(params)}`;
  const response = await fetch(targetUrl, {
    method,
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

// ==================== Bi4Sales (1 支) ====================

/** 1. GET /Permisssion/rest/bi4Sales/bi4Sales */
export async function syncBi4Sales(sFromDate = '') {
  const dateStr = String(sFromDate || '').trim();
  if (getUseMock()) {
    await delay();
    if (dateStr && !/^(\d{8}|\d{4}-\d{2}-\d{2})$/.test(dateStr)) {
      return { ok: false, status: 400, message: 'invalid sFromDate, expected yyyy-MM-dd' };
    }
    const effectiveDate = dateStr || '2026-12-30';
    pushHistory({
      group: 'Bi4Sales',
      endpoint: '/bi4Sales',
      fromDate: effectiveDate,
      status: 'SUCCESS',
      detail: `success (${effectiveDate})`
    });
    return { ok: true, status: 200, message: 'success' };
  }
  return requestSync(`${BI4SALES_ROOT}/bi4Sales`, 'GET', { sFromDate: dateStr });
}

// ==================== BiMailBy001 (3 支) ====================

/** 2. GET /Permisssion/rest/biMailBy001/biMailBy001Pre */
export async function syncBiMailBy001Pre(sFromDate = '') {
  const dateStr = String(sFromDate || '').trim();
  if (getUseMock()) {
    await delay();
    const effectiveDate = dateStr || '2026-12-30';
    pushHistory({
      group: 'BiMailBy001',
      endpoint: '/biMailBy001Pre',
      fromDate: effectiveDate,
      status: 'SUCCESS',
      detail: `Pre sync completed successfully. (${effectiveDate})`
    });
    return { ok: true, status: 200, message: 'Pre sync completed successfully.' };
  }
  return requestSync(`${BIMAIL_ROOT}/biMailBy001Pre`, 'GET', { sFromDate: dateStr });
}

/** 3. GET /Permisssion/rest/biMailBy001/biMailBy001Real */
export async function syncBiMailBy001Real(sFromDate = '') {
  const dateStr = String(sFromDate || '').trim();
  if (getUseMock()) {
    await delay();
    const effectiveDate = dateStr || '2026-12-29';
    pushHistory({
      group: 'BiMailBy001',
      endpoint: '/biMailBy001Real',
      fromDate: effectiveDate,
      status: 'SUCCESS',
      detail: `Real sync completed successfully. (${effectiveDate})`
    });
    return { ok: true, status: 200, message: 'Real sync completed successfully.' };
  }
  return requestSync(`${BIMAIL_ROOT}/biMailBy001Real`, 'GET', { sFromDate: dateStr });
}

/** 4. GET /Permisssion/rest/biMailBy001/biMailBy001Backup */
export async function syncBiMailBy001Backup(sFromDate = '') {
  const dateStr = String(sFromDate || '').trim();
  if (getUseMock()) {
    await delay();
    const effectiveDate = dateStr || '2026-12-29';
    pushHistory({
      group: 'BiMailBy001',
      endpoint: '/biMailBy001Backup',
      fromDate: effectiveDate,
      status: 'SUCCESS',
      detail: `Backup sync completed successfully. (${effectiveDate})`
    });
    return { ok: true, status: 200, message: 'Backup sync completed successfully.' };
  }
  return requestSync(`${BIMAIL_ROOT}/biMailBy001Backup`, 'GET', { sFromDate: dateStr });
}

// ==================== CentryMailBy (2 支) ====================

/** 5. POST /Permission/rest/centryMailBy/CentryMailByPre */
export async function syncCentryMailByPre(sFromDate = '') {
  const dateStr = String(sFromDate || '').trim();
  if (getUseMock()) {
    await delay();
    const effectiveDate = dateStr || '2026-12-30';
    pushHistory({
      group: 'CentryMailBy',
      endpoint: '/CentryMailByPre',
      fromDate: effectiveDate,
      status: 'SUCCESS',
      detail: `CentryMailByPre triggered (${effectiveDate})`
    });
    return { ok: true, status: 200, message: 'CentryMailByPre triggered (Mock)' };
  }
  return requestSync(`${CENTRY_ROOT}/CentryMailByPre`, 'POST', { sFromDate: dateStr });
}

/** 6. POST /Permission/rest/centryMailBy/CentryMailBy */
export async function syncCentryMailByReal(sFromDate = '') {
  const dateStr = String(sFromDate || '').trim();
  if (getUseMock()) {
    await delay();
    const effectiveDate = dateStr || '2026-12-29';
    pushHistory({
      group: 'CentryMailBy',
      endpoint: '/CentryMailBy',
      fromDate: effectiveDate,
      status: 'SUCCESS',
      detail: `CentryMailBy triggered (${effectiveDate})`
    });
    return { ok: true, status: 200, message: 'CentryMailBy triggered (Mock)' };
  }
  return requestSync(`${CENTRY_ROOT}/CentryMailBy`, 'POST', { sFromDate: dateStr });
}

export function getMockPermissionSyncSnapshot() {
  return stateHistory.map((item) => ({ ...item }));
}