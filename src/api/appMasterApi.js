// src/api/appMasterApi.js
import {
  mockCardTypes,
  mockCounters,
  mockCouponHistory,
  mockCouponStatuses,
  mockCouponTypes,
  mockDepts,
  mockExchangeSettings,
  mockExcludeCounters,
  mockInvoiceUsed,
  mockUserInvoices
} from './mock/appMasterMockData.js';

const MOCK_STORAGE_KEY = 'app_master_use_mock';
const ROOT = '/Surrounding/rest/app';

let stateExcludeCounters = mockExcludeCounters.map((item) => ({ ...item }));
let stateCouponStatuses = mockCouponStatuses.map((item) => ({ ...item }));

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

// ==================== Card ====================

/**
 * 1. GET /Surrounding/rest/app/Card/getCardType
 */
export async function appGetCardType() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockCardTypes.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Card/getCardType`);
}

// ==================== Counter ====================

/**
 * 2. GET /Surrounding/rest/app/Counter/getAllCounter
 */
export async function appGetAllCounter() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockCounters.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Counter/getAllCounter`);
}

/**
 * 3. GET /Surrounding/rest/app/Counter/getDeptList
 */
export async function appGetDeptList() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockDepts.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Counter/getDeptList`);
}

/**
 * 4. GET /Surrounding/rest/app/Counter/getCounterList
 */
export async function appGetCounterList() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockCounters.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Counter/getCounterList`);
}

/**
 * 5. GET /Surrounding/rest/app/Counter/getCounterByInvoice/{invoiceNo}/{randomNo}
 */
export async function appGetCounterByInvoice(invoiceNo, randomNo) {
  const inv = encodeURIComponent(String(invoiceNo || '').trim());
  const rnd = encodeURIComponent(String(randomNo || '').trim());
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: { ...mockCounters[0], invoiceNo: String(invoiceNo || '').trim() }
    };
  }
  return requestApi(`${ROOT}/Counter/getCounterByInvoice/${inv}/${rnd}`);
}

/**
 * 6. POST /Surrounding/rest/app/Counter/getCounterByID
 */
export async function appGetCounterByID(counterId) {
  const id = String(counterId || '').trim();
  if (getUseMock()) {
    await delay();
    const ids = id.split(',').map((s) => s.trim()).filter(Boolean);
    const list =
      ids.length === 0
        ? mockCounters
        : mockCounters.filter((c) => ids.includes(c.lnt06));
    return { ok: true, data: list.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Counter/getCounterByID`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify({ counterId: id })
  });
}

/**
 * 7. POST /Surrounding/rest/app/Counter/excludeCounter/add
 */
export async function appAddExcludeCounter(payload = {}) {
  const body = {
    counterId: String(payload.counterId || '').trim(),
    counterName: String(payload.counterName || '').trim(),
    createUserId: String(payload.createUserId || 'davidchung').trim()
  };
  if (getUseMock()) {
    await delay();
    if (!body.counterId) {
      return { ok: true, data: { code: '400', message: '專櫃代碼 (counterId) 不能為空' } };
    }
    stateExcludeCounters = [
      ...stateExcludeCounters.filter((c) => c.counterId !== body.counterId),
      body
    ];
    return { ok: true, data: { code: '0', message: 'success', data: null } };
  }
  return requestApi(`${ROOT}/Counter/excludeCounter/add`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

/**
 * 8. POST /Surrounding/rest/app/Counter/excludeCounter/remove
 */
export async function appRemoveExcludeCounter(counterId) {
  const id = String(counterId || '').trim();
  if (getUseMock()) {
    await delay();
    if (!id) {
      return { ok: true, data: { code: '400', message: '專櫃代碼 (counterId) 不能為空' } };
    }
    stateExcludeCounters = stateExcludeCounters.filter((c) => c.counterId !== id);
    return { ok: true, data: { code: '0', message: 'success', data: null } };
  }
  return requestApi(`${ROOT}/Counter/excludeCounter/remove`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify({ counterId: id })
  });
}

/**
 * 9. GET /Surrounding/rest/app/Counter/excludeCounter/list
 */
export async function appGetExcludeCounterList() {
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        code: '0',
        message: 'success',
        data: stateExcludeCounters.map((r) => ({ ...r }))
      }
    };
  }
  return requestApi(`${ROOT}/Counter/excludeCounter/list`);
}

// ==================== Coupon ====================

/**
 * 10. GET /Surrounding/rest/app/Coupon/getCouponStatus?couponID=...
 */
export async function appGetCouponStatus(couponID) {
  const id = String(couponID || '').trim();
  if (getUseMock()) {
    await delay();
    const ids = id.split(',').map((s) => s.trim()).filter(Boolean);
    const list =
      ids.length === 0
        ? stateCouponStatuses
        : stateCouponStatuses.filter((c) => ids.includes(c.lqe01));
    return { ok: true, data: list.map((r) => ({ ...r })) };
  }
  const qs = new URLSearchParams({ couponID: id });
  return requestApi(`${ROOT}/Coupon/getCouponStatus?${qs.toString()}`);
}

/**
 * 11. POST /Surrounding/rest/app/Coupon/getCouponStatus2
 */
export async function appGetCouponStatus2(couponID) {
  const id = String(couponID || '').trim();
  if (getUseMock()) {
    await delay();
    const ids = id.split(',').map((s) => s.trim()).filter(Boolean);
    const list =
      ids.length === 0
        ? stateCouponStatuses
        : stateCouponStatuses.filter((c) => ids.includes(c.lqe01));
    return { ok: true, data: list.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Coupon/getCouponStatus2`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify({ couponID: id })
  });
}

/**
 * 12. GET /Surrounding/rest/app/Coupon/getCouponHistByMemberID/{memberID}?startDate=&endDate=
 */
export async function appGetCouponHistByMemberID(memberID, startDate, endDate) {
  const mid = encodeURIComponent(String(memberID || '').trim());
  const qs = new URLSearchParams({
    startDate: String(startDate || '').trim(),
    endDate: String(endDate || '').trim()
  });
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockCouponHistory.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Coupon/getCouponHistByMemberID/${mid}?${qs.toString()}`);
}

/**
 * 13. GET /Surrounding/rest/app/Coupon/getCouponType
 */
export async function appGetCouponType() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockCouponTypes.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Coupon/getCouponType`);
}

// ==================== Exchange ====================

/**
 * 14. GET /Surrounding/rest/app/Exchange/getExchangeSetting/{cardType}?plant=...
 */
export async function appGetExchangeSetting(cardType, plant) {
  const ct = String(cardType || '').trim();
  const qs = new URLSearchParams({ plant: String(plant || '').trim() });
  if (getUseMock()) {
    await delay();
    const hit = mockExchangeSettings[ct] || mockExchangeSettings.A001;
    return { ok: true, data: { ...hit } };
  }
  return requestApi(
    `${ROOT}/Exchange/getExchangeSetting/${encodeURIComponent(ct)}?${qs.toString()}`
  );
}

// ==================== Invoice ====================

/**
 * 15. GET /Surrounding/rest/app/Invoice/getUserInvoice/{memberID}/{date}
 */
export async function appGetUserInvoice(memberID, date) {
  const mid = encodeURIComponent(String(memberID || '').trim());
  const dt = encodeURIComponent(String(date || '').trim());
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockUserInvoices.map((r) => ({ ...r })) };
  }
  return requestApi(`${ROOT}/Invoice/getUserInvoice/${mid}/${dt}`);
}

/**
 * 16. GET /Surrounding/rest/app/Invoice/validate/{invoiceNo}/{randomNo}
 */
export async function appValidateInvoice(invoiceNo, randomNo) {
  const inv = encodeURIComponent(String(invoiceNo || '').trim());
  const rnd = encodeURIComponent(String(randomNo || '').trim());
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        invoiceNo: String(invoiceNo || '').trim(),
        randomNo: String(randomNo || '').trim()
      }
    };
  }
  return requestApi(`${ROOT}/Invoice/validate/${inv}/${rnd}`);
}

/**
 * 17. GET /Surrounding/rest/app/Invoice/appendInvoice/{memberID}?cardID=&invoiceNo=&randomNo=
 */
export async function appAppendInvoice(memberID, params = {}) {
  const mid = encodeURIComponent(String(memberID || '').trim());
  const qs = new URLSearchParams({
    cardID: String(params.cardID || '').trim(),
    invoiceNo: String(params.invoiceNo || '').trim(),
    randomNo: String(params.randomNo || '').trim()
  });
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        card_id: String(params.cardID || '').trim(),
        counterID: 'C001',
        counterName: '生活選物專櫃',
        amount: 1280,
        point: 12,
        totalPoint: 1532
      }
    };
  }
  return requestApi(`${ROOT}/Invoice/appendInvoice/${mid}?${qs.toString()}`);
}

/**
 * 18. GET /Surrounding/rest/app/Invoice/TheaterAppend/{memberID}
 */
export async function appTheaterAppend(memberID, params = {}) {
  const mid = encodeURIComponent(String(memberID || '').trim());
  const qs = new URLSearchParams({
    cardID: String(params.cardID || '').trim(),
    invoiceNo: String(params.invoiceNo || '').trim(),
    totalPrice: String(params.totalPrice || '').trim(),
    invoiceDate: String(params.invoiceDate || '').trim(),
    pointType: String(params.pointType || '').trim()
  });
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        code: 'finished',
        message: '交易成功',
        card_id: String(params.cardID || '').trim(),
        amount: Number(params.totalPrice) || 0,
        point: 6
      }
    };
  }
  return requestApi(`${ROOT}/Invoice/TheaterAppend/${mid}?${qs.toString()}`);
}

/**
 * 19. GET /Surrounding/rest/app/Invoice/getInvoiceUsed?invoiceNo=...
 */
export async function appGetInvoiceUsed(invoiceNo) {
  const inv = String(invoiceNo || '').trim();
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockInvoiceUsed.map((r) => ({ ...r })) };
  }
  const qs = new URLSearchParams({ invoiceNo: inv });
  return requestApi(`${ROOT}/Invoice/getInvoiceUsed?${qs.toString()}`);
}

/**
 * 20. GET /Surrounding/rest/app/Invoice/AppendReturn/{memberID}
 */
export async function appAppendReturn(memberID, params = {}) {
  const mid = encodeURIComponent(String(memberID || '').trim());
  const qs = new URLSearchParams({
    invoiceNo: String(params.invoiceNo || '').trim(),
    totalPrice: String(params.totalPrice || '').trim(),
    invoiceDate: String(params.invoiceDate || '').trim(),
    point: String(Number(params.point) || 0)
  });
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        name: '王*明',
        amount: Number(params.totalPrice) || 0,
        point: -(Number(params.point) || 0),
        totalPoint: 1520
      }
    };
  }
  return requestApi(`${ROOT}/Invoice/AppendReturn/${mid}?${qs.toString()}`);
}