// src/api/ecApi.js
import {
  mockEcInvoices,
  mockEcMembers,
  mockRedeemRule,
  mockVerifyLpHistory
} from './mock/ecMockData.js';

const MOCK_STORAGE_KEY = 'ec_dashboard_use_mock';
const EC_ROOT = '/Surrounding/rest/ec';

let stateInvoices = mockEcInvoices.map((i) => ({ ...i }));
let stateMembers = Object.fromEntries(
  Object.entries(mockEcMembers).map(([k, v]) => [
    k,
    { ...v, pointHistory: v.pointHistory.map((h) => ({ ...h })) }
  ])
);
let stateRedeemRule = { ...mockRedeemRule };
let stateVerifyLpHistory = mockVerifyLpHistory.map((v) => ({ ...v }));

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setUseMock(flag) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(flag)));
}

function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseSafely(rawText, status) {
  if (!rawText) return {};
  try {
    return JSON.parse(rawText);
  } catch {
    return { rawText, status };
  }
}

async function requestApi(fullPath, options = {}) {
  const response = await fetch(fullPath, {
    method: options.method || 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(options.headers || {})
    },
    body: options.body
  });

  const rawText = await response.text();
  const data = parseSafely(rawText, response.status);

  if (!response.ok) {
    let message = data.message || rawText || `HTTP ${response.status}`;
    if (typeof data.message === 'string' && data.message.trim().startsWith('{')) {
      try {
        const inner = JSON.parse(data.message);
        message = inner.message || message;
      } catch {}
    }
    return {
      ok: false,
      status: response.status,
      code: data.code || String(response.status),
      message,
      raw: data
    };
  }

  return {
    ok: true,
    status: response.status,
    data
  };
}

// ==================== Invoice (1 支) ====================

/**
 * 1. POST /Surrounding/rest/ec/getInvoiceNO
 */
export async function getInvoiceNO(payload = {}) {
  const body = {
    center: String(payload.center || '').trim(),
    posId: String(payload.posId || '').trim(),
    month: String(payload.month || '').trim()
  };

  if (getUseMock()) {
    await delay();
    const hit = stateInvoices.find((i) => i.oom02 === body.month) || stateInvoices[0];
    return { ok: true, data: { ...hit } };
  }

  return requestApi(`${EC_ROOT}/getInvoiceNO`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

// ==================== Member (8 支) ====================

/**
 * 2. GET /Surrounding/rest/ec/Member/getMemberByID/{sID}
 */
export async function getMemberByID(id) {
  const key = String(id || '').trim();
  if (getUseMock()) {
    await delay();
    const hit = stateMembers[key];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無會員 ${key}` };
    }
    return { ok: true, data: { ...hit } };
  }
  return requestApi(`${EC_ROOT}/Member/getMemberByID/${encodeURIComponent(key)}`);
}

/**
 * 3. POST /Surrounding/rest/ec/Member/addTempMember
 */
export async function addTempMember(payload = {}) {
  const body = {
    center: String(payload.center || '').trim(),
    cardNo: String(payload.cardNo || '').trim(),
    userName: String(payload.userName || '電商臨時會員').trim()
  };

  if (getUseMock()) {
    await delay();
    const key = body.cardNo || `TEMP_${Date.now()}`;
    stateMembers[key] = {
      id: key,
      lpk01: key,
      lpk03: key,
      lpk04: body.userName,
      lpk18: '',
      email: '',
      addr: '',
      center: body.center,
      cardNo: body.cardNo,
      status: '000',
      lpj01: key,
      lpj02: '000',
      lpj03: body.cardNo,
      lpj12: 0,
      pointHistory: []
    };
    return { ok: true, data: { code: '0', message: 'finished', id: key } };
  }

  return requestApi(`${EC_ROOT}/Member/addTempMember`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

/**
 * 4. POST /Surrounding/rest/ec/Member/updMemberByID
 */
export async function updMemberByID(payload = {}) {
  const body = {
    id: String(payload.id || '').trim(),
    userName: String(payload.userName || '').trim(),
    mobile: String(payload.mobile || '').trim(),
    email: String(payload.email || '').trim(),
    addr: String(payload.addr || '').trim()
  };

  if (getUseMock()) {
    await delay();
    const hit = stateMembers[body.id];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無會員 ${body.id}` };
    }
    hit.lpk04 = body.userName || hit.lpk04;
    hit.lpk18 = body.mobile || hit.lpk18;
    hit.email = body.email || hit.email;
    hit.addr = body.addr || hit.addr;
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  return requestApi(`${EC_ROOT}/Member/updMemberByID`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

/**
 * 5. GET /Surrounding/rest/ec/Member/getPointByID/{sID}
 */
export async function getPointByID(id) {
  const key = String(id || '').trim();
  if (getUseMock()) {
    await delay();
    const hit = stateMembers[key];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無點數 ${key}` };
    }
    return {
      ok: true,
      data: {
        lpj01: hit.lpj01,
        lpj02: hit.lpj02,
        lpj03: hit.lpj03,
        lpj12: hit.lpj12
      }
    };
  }
  return requestApi(`${EC_ROOT}/Member/getPointByID/${encodeURIComponent(key)}`);
}

/**
 * 6. GET /Surrounding/rest/ec/Member/getPointHistByID/{sID}?startDate=...&endDate=...
 */
export async function getPointHistByID(id, startDate = '', endDate = '') {
  const key = String(id || '').trim();
  if (getUseMock()) {
    await delay();
    const hit = stateMembers[key];
    return { ok: true, data: hit ? hit.pointHistory : [] };
  }
  const qs = new URLSearchParams({
    startDate: String(startDate || '').trim(),
    endDate: String(endDate || '').trim()
  });
  return requestApi(
    `${EC_ROOT}/Member/getPointHistByID/${encodeURIComponent(key)}?${qs.toString()}`
  );
}

/**
 * 7. POST /Surrounding/rest/ec/Member/processPoint
 */
export async function processPoint(payload = {}) {
  const body = {
    id: String(payload.id || '').trim(),
    points: Number(payload.points ?? 0),
    action: String(payload.action || 'REDEEM').trim(),
    remark: String(payload.remark || '電商點數異動').trim()
  };

  if (getUseMock()) {
    await delay();
    const hit = stateMembers[body.id];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無會員 ${body.id}` };
    }
    hit.lpj12 = Number(hit.lpj12 || 0) + body.points;
    hit.pointHistory.unshift({
      date: '2026-12-29',
      type: body.action,
      points: body.points,
      remark: body.remark
    });
    return { ok: true, data: { code: '0', message: 'finished', balance: hit.lpj12 } };
  }

  return requestApi(`${EC_ROOT}/Member/processPoint`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

/**
 * 8. POST /Surrounding/rest/ec/Member/doHouseHold
 */
export async function doHouseHold(payload = {}) {
  const body = {
    cardNo: String(payload.cardNo || '').trim(),
    id: String(payload.id || '').trim()
  };

  if (getUseMock()) {
    await delay();
    const temp = stateMembers[body.cardNo];
    const formal = stateMembers[body.id];
    if (!temp || !formal) {
      return { ok: false, status: 400, code: '400', message: '歸戶失敗：找不到臨時或正式會員' };
    }
    formal.lpj12 = Number(formal.lpj12 || 0) + Number(temp.lpj12 || 0);
    temp.lpj12 = 0;
    temp.status = 'MERGED';
    return {
      ok: true,
      data: { lpj01: formal.lpj01, lpj02: formal.lpj02, lpj03: formal.lpj03, lpj12: formal.lpj12 }
    };
  }

  return requestApi(`${EC_ROOT}/Member/doHouseHold`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

/**
 * 9. POST /Surrounding/rest/ec/Member/doFormal
 */
export async function doFormal(payload = {}) {
  const body = {
    cardNo: String(payload.cardNo || '').trim(),
    userName: String(payload.userName || '').trim(),
    id: String(payload.id || '').trim()
  };

  if (getUseMock()) {
    await delay();
    const temp = stateMembers[body.cardNo];
    if (!temp) {
      return { ok: false, status: 404, code: '404', message: `查無臨時會員 ${body.cardNo}` };
    }
    temp.status = '001';
    temp.lpj02 = '001';
    temp.lpk04 = body.userName || temp.lpk04;
    if (body.id && body.id !== body.cardNo) {
      stateMembers[body.id] = { ...temp, id: body.id, lpk03: body.id };
    }
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  return requestApi(`${EC_ROOT}/Member/doFormal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

// ==================== Redeem (1 支) ====================

/**
 * 10. GET /Surrounding/rest/ec/Redeem/getRule
 */
export async function getRedeemRule() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: { ...stateRedeemRule } };
  }
  return requestApi(`${EC_ROOT}/Redeem/getRule`);
}

// ==================== MinistryFinance (1 支) ====================

/**
 * 11. POST /Surrounding/rest/ec/MF/verifyLP
 */
export async function verifyLP(payload = {}) {
  const body = {
    sMid: String(payload.sMid || '').trim(),
    retCode: String(payload.retCode || '00').trim(),
    txType: String(payload.txType || 'PAYMENT').trim(),
    orderNo: String(payload.orderNo || '').trim(),
    retMsg: String(payload.retMsg || 'Success').trim(),
    authIdResp: String(payload.authIdResp || '').trim(),
    carrierId2: String(payload.carrierId2 || '').trim()
  };

  if (getUseMock()) {
    await delay();
    const record = {
      orderNo: body.orderNo,
      retCode: body.retCode,
      retMsg: body.retMsg,
      verified: body.retCode === '00'
    };
    stateVerifyLpHistory = [record, ...stateVerifyLpHistory];
    return {
      ok: true,
      data: { code: body.retCode === '00' ? '0' : '400', message: body.retMsg, ...record }
    };
  }

  return requestApi(`${EC_ROOT}/MF/verifyLP`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

export function getMockEcSnapshot() {
  return {
    members: Object.values(stateMembers).map((m) => ({
      id: m.id,
      name: m.lpk04,
      status: m.status,
      points: m.lpj12,
      mobile: m.lpk18 || '-'
    })),
    redeemRule: { ...stateRedeemRule },
    verifyLpHistory: stateVerifyLpHistory.map((v) => ({ ...v }))
  };
}