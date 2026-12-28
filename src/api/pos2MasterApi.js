// src/api/pos2MasterApi.js
import {
  mockCouponStatuses,
  mockCouponTypes,
  mockCounters,
  mockMembers,
  mockPosDevices,
  mockProductChanges,
  mockProducts,
  mockRedeemRules,
  mockSposMembers,
  mockSposPaymentTypes,
  mockSposProducts
} from './mock/pos2MasterMockData.js';

const MOCK_STORAGE_KEY = 'pos2_master_use_mock';
const ROOT = '/Surrounding/rest/pos2';
const SPOS_ROOT = '/Surrounding/rest/spos';

let stateProducts = Object.fromEntries(
  Object.entries(mockProducts).map(([k, v]) => [k, { ...v }])
);
let stateCouponStatuses = mockCouponStatuses.map((item) => ({ ...item }));
let stateMembers = Object.fromEntries(
  Object.entries(mockMembers).map(([k, v]) => [k, { ...v }])
);
let stateSposMembers = Object.fromEntries(
  Object.entries(mockSposMembers).map(([k, v]) => [k, { ...v }])
);
let stateSposProducts = Object.fromEntries(
  Object.entries(mockSposProducts).map(([k, v]) => [k, { ...v }])
);
let stateSposUploads = [];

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

// ==================== Product (POS2) ====================

/**
 * 1. GET /Surrounding/rest/pos2/Product/getProductByPNO/{pNO}
 */
export async function pos2GetProductByPNO(pNO) {
  const code = String(pNO || '').trim();
  if (getUseMock()) {
    await delay();
    const hit = stateProducts[code];
    if (!hit) {
      return { ok: true, data: { code: '404', message: 'not_found', p_no: code } };
    }
    return { ok: true, data: { ...hit } };
  }
  return requestApi(`${ROOT}/Product/getProductByPNO/${encodeURIComponent(code)}`);
}

/**
 * 2. GET /Surrounding/rest/pos2/Product/getProductByDate
 */
export async function pos2GetProductByDate(fromDate, toDate) {
  const qs = new URLSearchParams({
    fromDate: String(fromDate || '').trim(),
    toDate: String(toDate || '').trim()
  });
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockProductChanges.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Product/getProductByDate?${qs.toString()}`);
}

// ==================== Action (POS2) ====================

/**
 * 3. GET /Surrounding/rest/pos2/Action/checkBarcode
 */
export async function pos2CheckBarcode(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    counterId: String(params.counterId || '').trim(),
    posId: String(params.posId || '').trim(),
    barcode: String(params.barcode || '').trim()
  };
  if (getUseMock()) {
    await delay();
    const bc = payload.barcode.toUpperCase();
    let sActionType = 'member_card';
    let sMoPayType = '';
    if (bc.startsWith('2F')) {
      sActionType = 'invoice_carrier';
    } else if (bc.startsWith('31') || bc.startsWith('32')) {
      sActionType = 'mobile_payment';
      sMoPayType = 'LinePay';
    }
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        sActionType,
        sMoPayType
      }
    };
  }
  const qs = new URLSearchParams(payload);
  return requestApi(`${ROOT}/Action/checkBarcode?${qs.toString()}`);
}

/**
 * 4. GET /Surrounding/rest/pos2/Action/loginAD
 */
export async function pos2LoginAD(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    userId: String(params.userId || '').trim(),
    password: String(params.password || '').trim()
  };
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        code: payload.userId ? '0' : '401',
        message: payload.userId ? 'finished' : '帳號為空'
      }
    };
  }
  const qs = new URLSearchParams(payload);
  return requestApi(`${ROOT}/Action/loginAD?${qs.toString()}`);
}

// ==================== Counter (POS2) ====================

/**
 * 5. GET /Surrounding/rest/pos2/Counter/getAllCounter
 */
export async function pos2GetAllCounter() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockCounters.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Counter/getAllCounter`);
}

/**
 * 6. GET /Surrounding/rest/pos2/Counter/getPOSData
 */
export async function pos2GetPOSData() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockPosDevices.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Counter/getPOSData`);
}

// ==================== Coupon (POS2) ====================

/**
 * 7. POST /Surrounding/rest/pos2/Coupon/getCouponStatus2
 */
export async function pos2GetCouponStatus2(couponId) {
  const id = String(couponId || '').trim();
  if (getUseMock()) {
    await delay();
    const list = id
      ? stateCouponStatuses.filter((c) => id.split(',').map((s) => s.trim()).includes(c.lqe01))
      : stateCouponStatuses;
    return { ok: true, data: list.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Coupon/getCouponStatus2`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify({ couponId: id })
  });
}

/**
 * 8. POST /Surrounding/rest/pos2/Coupon/doCouponInvalid2
 */
export async function pos2DoCouponInvalid2(params = {}) {
  const center = String(params.center || '').trim();
  const couponId = String(params.couponId || '').trim();
  if (getUseMock()) {
    await delay();
    stateCouponStatuses = stateCouponStatuses.map((c) =>
      c.lqe01 === couponId ? { ...c, lqe17: '4', ta_lqe09: 'Y' } : c
    );
    return { ok: true, data: { code: '0', message: 'finished' } };
  }
  const qs = new URLSearchParams({ center, couponId });
  return requestApi(`${ROOT}/Coupon/doCouponInvalid2?${qs.toString()}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify({ center, couponId })
  });
}

/**
 * 9. GET /Surrounding/rest/pos2/Coupon/getCouponByInvoiceNO/{center}/{invoiceNo}
 */
export async function pos2GetCouponByInvoiceNO(center, invoiceNo) {
  const c = encodeURIComponent(String(center || '').trim());
  const inv = encodeURIComponent(String(invoiceNo || '').trim());
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: [
        {
          couponNo: 'CPN2026001',
          price: 200,
          isUsed: 'N',
          isApp: 'Y'
        }
      ]
    };
  }
  return requestApi(`${ROOT}/Coupon/getCouponByInvoiceNO/${c}/${inv}`);
}

/**
 * 10. GET /Surrounding/rest/pos2/Coupon/getCouponType
 */
export async function pos2GetCouponType() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockCouponTypes.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Coupon/getCouponType`);
}

// ==================== Invoice (POS2) ====================

/**
 * 11. GET /Surrounding/rest/pos2/Invoice/doRecoveryInvoice/{invoiceNO}/{cashierID}
 */
export async function pos2DoRecoveryInvoice(invoiceNO, cashierID) {
  const inv = encodeURIComponent(String(invoiceNO || '').trim());
  const cashier = encodeURIComponent(String(cashierID || '').trim());
  if (getUseMock()) {
    await delay();
    return { ok: true, data: { code: '0', message: 'finished' } };
  }
  return requestApi(`${ROOT}/Invoice/doRecoveryInvoice/${inv}/${cashier}`);
}

// ==================== Member (POS2) ====================

/**
 * 12. GET /Surrounding/rest/pos2/Member/getMemberByCardID/{cardID}
 */
export async function pos2GetMemberByCardID(cardID) {
  const card = String(cardID || '').trim();
  if (getUseMock()) {
    await delay();
    const hit = stateMembers[card];
    if (!hit) {
      return { ok: true, data: { code: '404', message: 'not_found', card_id: card } };
    }
    return { ok: true, data: { ...hit } };
  }
  return requestApi(`${ROOT}/Member/getMemberByCardID/${encodeURIComponent(card)}`);
}

// ==================== Redeem (POS2) ====================

/**
 * 13. POST /Surrounding/rest/pos2/Redeem/getRule
 */
export async function pos2GetRedeemRule(params = {}) {
  const center = String(params.center || '').trim();
  const cardType = String(params.cardType || '').trim();
  if (getUseMock()) {
    await delay();
    const matched = mockRedeemRules.filter(
      (r) =>
        (!center || r.tc_lrj01 === center) &&
        (!cardType || r.tc_lrj02 === cardType)
    );
    const rule = matched.length > 0 ? matched[matched.length - 1] : {};
    return { ok: true, data: { ...rule } };
  }
  return requestApi(`${ROOT}/Redeem/getRule`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify({ center, cardType })
  });
}

// ==================== SPOS (特殊 POS) ====================

/**
 * 14. GET /Surrounding/rest/spos/Member/getMemberByCardID/{sCardID}
 */
export async function sposGetMemberByCardID(sCardID) {
  const card = String(sCardID || '').trim();
  if (getUseMock()) {
    await delay();
    const hit = stateSposMembers[card];
    if (!hit) {
      return { ok: true, data: { code: 'not_found', message: 'not_found_message', card_id: card } };
    }
    return { ok: true, data: { ...hit } };
  }
  return requestApi(`${SPOS_ROOT}/Member/getMemberByCardID/${encodeURIComponent(card)}`);
}

/**
 * 15. POST /Surrounding/rest/spos/Transaction/upload
 */
export async function sposUploadTransaction(records = [], authorization = '') {
  const list = Array.isArray(records) ? records : [];
  const auth = String(authorization || '').trim();
  if (getUseMock()) {
    await delay();
    if (!auth.toLowerCase().startsWith('bearer ')) {
      return {
        ok: false,
        status: 401,
        code: '401',
        message: 'User not authenticated',
        raw: { code: '401', message: 'User not authenticated' }
      };
    }
    stateSposUploads = [...list, ...stateSposUploads];
    return {
      ok: true,
      data: { code: 'finished', message: 'finished_message', count: list.length }
    };
  }
  const headers = { 'Content-Type': 'application/json;charset=utf-8' };
  if (auth) headers.authorization = auth;
  return requestApi(`${SPOS_ROOT}/Transaction/upload`, {
    method: 'POST',
    headers,
    body: JSON.stringify(list)
  });
}

/**
 * 16. GET /Surrounding/rest/spos/Payment/getPaymentType
 */
export async function sposGetPaymentType() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockSposPaymentTypes.map((r) => ({ ...r })) };
  }
  return requestApi(`${SPOS_ROOT}/Payment/getPaymentType`);
}

/**
 * 17. GET /Surrounding/rest/spos/Product/getProductByPNO/{pNO}
 */
export async function sposGetProductByPNO(pNO) {
  const code = String(pNO || '').trim();
  if (getUseMock()) {
    await delay();
    const hit = stateSposProducts[code];
    if (!hit) {
      return { ok: true, data: { code: 'not_found', message: 'not_found_message', p_no: code } };
    }
    return { ok: true, data: { ...hit } };
  }
  return requestApi(`${SPOS_ROOT}/Product/getProductByPNO/${encodeURIComponent(code)}`);
}

export function getMockMasterSnapshot() {
  return {
    products: Object.values(stateProducts).map((p) => ({ ...p })),
    coupons: stateCouponStatuses.map((c) => ({ ...c })),
    members: Object.values(stateMembers).map((m) => ({ ...m })),
    redeemRules: mockRedeemRules.map((r) => ({ ...r })),
    sposMembers: Object.values(stateSposMembers).map((m) => ({ ...m })),
    sposUploads: stateSposUploads.map((u) => ({ ...u }))
  };
}