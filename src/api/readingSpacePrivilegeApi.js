// src/api/readingSpacePrivilegeApi.js
import {
  mockPrivilegeItems,
  mockReadingSpacePos2Records,
  mockReadingSpaceRecords,
  mockSubscriptStocks
} from './mock/readingSpacePrivilegeMockData.js';

const MOCK_STORAGE_KEY = 'rs_privilege_use_mock';
const BASE_ROOT = '/Surrounding/rest/pos';
const BASE_ROOT_POS2 = '/Surrounding/rest/pos2';

let stateRecords = Object.fromEntries(
  Object.entries(mockReadingSpaceRecords).map(([k, v]) => [k, { ...v }])
);

let statePos2Records = Object.fromEntries(
  Object.entries(mockReadingSpacePos2Records).map(([k, v]) => [k, { ...v }])
);

let statePrivileges = mockPrivilegeItems.map((item) => ({ ...item }));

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

function nowStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
    `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
  );
}

function parseResponseSafely(rawText, status) {
  if (!rawText) return {};
  try {
    return JSON.parse(rawText);
  } catch {
    return { rawText, status };
  }
}

async function requestJson(fullPath) {
  const response = await fetch(fullPath, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json'
    }
  });

  const rawText = await response.text();
  const data = parseResponseSafely(rawText, response.status);

  if (!response.ok) {
    let message = data.message || data.ErrorMessage || rawText || `HTTP ${response.status}`;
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

function maskName(name = '王小明') {
  const s = String(name).trim();
  if (s.length >= 2 && s !== '臨時會員') {
    return `${s[0]}*${s.slice(2)}`;
  }
  return s;
}

// ==================== ReadingSpace (POS) ====================

/**
 * 1. GET /Surrounding/rest/pos/ReadingSpace/purchase
 */
export async function readingSpacePurchase(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    counterID: String(params.counterID || '').trim(),
    posID: String(params.posID || '').trim(),
    cardNO: String(params.cardNO || '').trim(),
    price: String(Number(params.price) || 0)
  };

  if (getUseMock()) {
    await delay();
    const prev = stateRecords[payload.cardNO] || {
      cardNO: payload.cardNO,
      userName: maskName('王小明'),
      inRoom: 'N'
    };
    stateRecords[payload.cardNO] = {
      ...prev,
      center: payload.center,
      price: Number(payload.price),
      status: 'PURCHASED',
      refundDate: ''
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  const qs = new URLSearchParams(payload);
  return requestJson(`${BASE_ROOT}/ReadingSpace/purchase?${qs.toString()}`);
}

/**
 * 2. GET /Surrounding/rest/pos/ReadingSpace/enter/{center}/{cardNO}
 */
export async function readingSpaceEnter(center, cardNO) {
  const c = String(center || '').trim();
  const card = String(cardNO || '').trim();

  if (getUseMock()) {
    await delay();
    const prev = stateRecords[card] || {
      center: c,
      cardNO: card,
      userName: maskName('王小明'),
      price: 0,
      status: 'VIP_ENTER'
    };
    stateRecords[card] = { ...prev, center: c, inRoom: 'Y', status: 'IN_ROOM' };
    return {
      ok: true,
      data: { code: '0', message: 'finished', user_name: prev.userName }
    };
  }

  return requestJson(
    `${BASE_ROOT}/ReadingSpace/enter/${encodeURIComponent(c)}/${encodeURIComponent(card)}`
  );
}

/**
 * 3. GET /Surrounding/rest/pos/ReadingSpace/exit/{center}/{cardNO}
 */
export async function readingSpaceExit(center, cardNO) {
  const c = String(center || '').trim();
  const card = String(cardNO || '').trim();

  if (getUseMock()) {
    await delay();
    const prev = stateRecords[card] || {
      center: c,
      cardNO: card,
      userName: maskName('王小明'),
      price: 0
    };
    stateRecords[card] = { ...prev, center: c, inRoom: 'N', status: 'EXITED' };
    return {
      ok: true,
      data: { code: '0', message: 'finished', user_name: prev.userName }
    };
  }

  return requestJson(
    `${BASE_ROOT}/ReadingSpace/exit/${encodeURIComponent(c)}/${encodeURIComponent(card)}`
  );
}

/**
 * 4. GET /Surrounding/rest/pos/ReadingSpace/refund/{center}/{invoiceNO}/{cardNO}/{refundDate}
 */
export async function readingSpaceRefund(center, invoiceNO, cardNO, refundDate) {
  const c = String(center || '').trim();
  const inv = String(invoiceNO || '').trim();
  const card = String(cardNO || '').trim();
  const dateStr = String(refundDate || '').trim();

  if (getUseMock()) {
    await delay();
    const prev = stateRecords[card] || {
      center: c,
      cardNO: card,
      userName: maskName('王小明'),
      price: 0
    };
    stateRecords[card] = {
      ...prev,
      center: c,
      invoiceNO: inv,
      refundDate: nowStamp(),
      inRoom: 'N',
      status: 'REFUNDED'
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  const path =
    `${BASE_ROOT}/ReadingSpace/refund/` +
    `${encodeURIComponent(c)}/${encodeURIComponent(inv)}/` +
    `${encodeURIComponent(card)}/${encodeURIComponent(dateStr)}`;
  return requestJson(path);
}

/**
 * 5. GET /Surrounding/rest/pos/ReadingSpace/connectTest
 */
export async function readingSpaceConnectTest() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  return requestJson(`${BASE_ROOT}/ReadingSpace/connectTest`);
}

// ==================== ReadingSpace (POS2) ====================

/**
 * 6. GET /Surrounding/rest/pos2/ReadingSpace/purchase
 */
export async function readingSpacePos2Purchase(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    counterID: String(params.counterID || '').trim(),
    posID: String(params.posID || '').trim(),
    cardNO: String(params.cardNO || '').trim(),
    price: String(Number(params.price) || 0)
  };

  if (getUseMock()) {
    await delay();
    const prev = statePos2Records[payload.cardNO] || {
      cardNO: payload.cardNO,
      userName: maskName('王小明'),
      inRoom: 'N'
    };
    statePos2Records[payload.cardNO] = {
      ...prev,
      center: payload.center,
      price: Number(payload.price),
      status: 'PURCHASED',
      refundDate: ''
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  const qs = new URLSearchParams(payload);
  return requestJson(`${BASE_ROOT_POS2}/ReadingSpace/purchase?${qs.toString()}`);
}

/**
 * 7. GET /Surrounding/rest/pos2/ReadingSpace/enter/{center}/{cardNO}
 */
export async function readingSpacePos2Enter(center, cardNO) {
  const c = String(center || '').trim();
  const card = String(cardNO || '').trim();

  if (getUseMock()) {
    await delay();
    const prev = statePos2Records[card] || {
      center: c,
      cardNO: card,
      userName: maskName('王小明'),
      price: 0,
      status: 'VIP_ENTER'
    };
    statePos2Records[card] = { ...prev, center: c, inRoom: 'Y', status: 'IN_ROOM' };
    return {
      ok: true,
      data: { code: '0', message: 'finished', user_name: prev.userName }
    };
  }

  return requestJson(
    `${BASE_ROOT_POS2}/ReadingSpace/enter/${encodeURIComponent(c)}/${encodeURIComponent(card)}`
  );
}

/**
 * 8. GET /Surrounding/rest/pos2/ReadingSpace/exit/{center}/{cardNO}
 */
export async function readingSpacePos2Exit(center, cardNO) {
  const c = String(center || '').trim();
  const card = String(cardNO || '').trim();

  if (getUseMock()) {
    await delay();
    const prev = statePos2Records[card] || {
      center: c,
      cardNO: card,
      userName: maskName('王小明'),
      price: 0
    };
    statePos2Records[card] = { ...prev, center: c, inRoom: 'N', status: 'EXITED' };
    return {
      ok: true,
      data: { code: '0', message: 'finished', user_name: prev.userName }
    };
  }

  return requestJson(
    `${BASE_ROOT_POS2}/ReadingSpace/exit/${encodeURIComponent(c)}/${encodeURIComponent(card)}`
  );
}

/**
 * 9. GET /Surrounding/rest/pos2/ReadingSpace/refund/{center}/{invoiceNO}/{cardNO}/{refundDate}
 * 後端會過濾非數字字元（例如 "C001" 轉為 "001"）
 */
export async function readingSpacePos2Refund(center, invoiceNO, cardNO, refundDate) {
  const c = String(center || '').trim();
  const numericCenter = c.replace(/[^0-9]/g, '') || c;
  const inv = String(invoiceNO || '').trim();
  const card = String(cardNO || '').trim();
  const dateStr = String(refundDate || '').trim();

  if (getUseMock()) {
    await delay();
    const prev = statePos2Records[card] || {
      center: numericCenter,
      cardNO: card,
      userName: maskName('王小明'),
      price: 0
    };
    statePos2Records[card] = {
      ...prev,
      center: numericCenter,
      invoiceNO: inv,
      refundDate: nowStamp(),
      inRoom: 'N',
      status: 'REFUNDED'
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  const path =
    `${BASE_ROOT_POS2}/ReadingSpace/refund/` +
    `${encodeURIComponent(c)}/${encodeURIComponent(inv)}/` +
    `${encodeURIComponent(card)}/${encodeURIComponent(dateStr)}`;
  return requestJson(path);
}

/**
 * 10. GET /Surrounding/rest/pos2/ReadingSpace/connectTest
 */
export async function readingSpacePos2ConnectTest() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  return requestJson(`${BASE_ROOT_POS2}/ReadingSpace/connectTest`);
}

// ==================== Privilege (POS) ====================

/**
 * 11. GET /Surrounding/rest/pos/Privilege/search
 */
export async function privilegeSearch(params = {}) {
  const payload = {
    brandCode: String(params.brandCode || '').trim(),
    storeCode: String(params.storeCode || '').trim(),
    sourceUuid: String(params.sourceUuid || '').trim(),
    type: String(params.type || 'cardno').trim(),
    identity: String(params.identity || '').trim(),
    privilegeCode: String(params.privilegeCode || '').trim()
  };

  if (getUseMock()) {
    await delay();
    const hit =
      statePrivileges.find((p) => p.privilegeCode === payload.privilegeCode) ||
      statePrivileges[0];
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        car: hit ? `${hit.title}: 餘${hit.redeemableTimes}次` : '無可用特權'
      }
    };
  }

  const qs = new URLSearchParams(payload);
  return requestJson(`${BASE_ROOT}/Privilege/search?${qs.toString()}`);
}

/**
 * 12. GET /Surrounding/rest/pos/Privilege/redeem
 */
export async function privilegeRedeem(params = {}) {
  const qty = Number(params.quantity) || 1;
  const payload = {
    type: String(params.type || 'cardno').trim(),
    identity: String(params.identity || '').trim(),
    transactionId: String(params.transactionId || '').trim(),
    transactionType: String(params.transactionType || 'normal').trim(),
    brandCode: String(params.brandCode || '').trim(),
    storeCode: String(params.storeCode || '').trim(),
    sourceUuid: String(params.sourceUuid || '').trim(),
    privilegeCode: String(params.privilegeCode || '').trim(),
    quantity: String(qty)
  };

  if (getUseMock()) {
    await delay();
    const delta = payload.transactionType === 'cancel' ? qty : -qty;
    statePrivileges = statePrivileges.map((item) =>
      item.privilegeCode === payload.privilegeCode
        ? { ...item, redeemableTimes: Math.max(0, item.redeemableTimes + delta) }
        : item
    );
    return {
      ok: true,
      data: {
        rcrm: { RC: 'C01', RM: '成功' },
        transaction_id: payload.transactionId || `TX_${Date.now()}`
      }
    };
  }

  const qs = new URLSearchParams(payload);
  return requestJson(`${BASE_ROOT}/Privilege/redeem?${qs.toString()}`);
}

/**
 * 13. GET /Surrounding/rest/pos/Privilege/transaction_check
 */
export async function privilegeTransactionCheck(params = {}) {
  const payload = {
    brandCode: String(params.brandCode || '').trim(),
    type: String(params.type || 'tid').trim(),
    transactionId: String(params.transactionId || '').trim()
  };

  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        user_id: 'BY001',
        card_id: payload.transactionId || 'TX_MOCK_001',
        card_type: 'normal',
        identity: '77081234561',
        iAmt: 1
      }
    };
  }

  const qs = new URLSearchParams(payload);
  return requestJson(`${BASE_ROOT}/Privilege/transaction_check?${qs.toString()}`);
}

/**
 * 14. GET /Surrounding/rest/pos/Privilege/available_list
 */
export async function privilegeAvailableList(params = {}) {
  const payload = {
    brandCode: String(params.brandCode || '').trim(),
    storeCode: String(params.storeCode || '').trim(),
    type: String(params.type || 'cardno').trim(),
    identity: String(params.identity || '').trim()
  };

  if (getUseMock()) {
    await delay();
    const text = statePrivileges
      .map((p) => `${p.title}: 餘${p.redeemableTimes}次`)
      .join(', ');
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        upload_message: text
      }
    };
  }

  const qs = new URLSearchParams(payload);
  return requestJson(`${BASE_ROOT}/Privilege/available_list?${qs.toString()}`);
}

export function getMockReadingSpaceSnapshot() {
  return Object.values(stateRecords).map((r) => ({ ...r }));
}

export function getMockReadingSpacePos2Snapshot() {
  return Object.values(statePos2Records).map((r) => ({ ...r }));
}

// ==================== Subscript (POS2) ====================

/**
 * 15. GET /Surrounding/rest/pos2/Subscript/search
 */
export async function pos2SubscriptSearch(params = {}) {
  const payload = {
    counterNo: String(params.counterNo || '').trim(),
    center: String(params.center || '').trim(),
    posId: String(params.posId || '').trim(),
    quantity: String(Number(params.quantity) || 0)
  };
  if (getUseMock()) {
    await delay();
    const reqQty = Number(payload.quantity) || 0;
    const hit =
      mockSubscriptStocks.find(
        (s) => s.counterNo === payload.counterNo && s.center === payload.center
      ) || mockSubscriptStocks[0];
    const sufficient = hit ? hit.availableQuantity >= reqQty : false;
    return {
      ok: true,
      data: {
        code: sufficient ? '0' : '1',
        message: sufficient ? 'finished' : 'insufficient_stock',
        counterNo: payload.counterNo,
        center: payload.center,
        posId: payload.posId,
        requestedQuantity: reqQty,
        availableQuantity: hit ? hit.availableQuantity : 0
      }
    };
  }
  const qs = new URLSearchParams(payload);
  return requestJson(`${BASE_ROOT_POS2}/Subscript/search?${qs.toString()}`);
}