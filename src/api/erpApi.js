// src/api/erpApi.js
import {
  mockBonusAccounts,
  mockCouponLogs,
  mockCoupons,
  mockInvoiceData
} from './mock/erpMockData.js';

const MOCK_STORAGE_KEY = 'erp_dashboard_use_mock';
const ERP_ROOT = '/Surrounding/rest/erp';

let stateInvoice = { ...mockInvoiceData };
let stateCoupons = Object.fromEntries(
  Object.entries(mockCoupons).map(([k, v]) => [k, { ...v }])
);
let stateBonus = Object.fromEntries(
  Object.entries(mockBonusAccounts).map(([k, v]) => [k, { ...v }])
);
let stateCouponLogs = mockCouponLogs.map((item) => ({ ...item }));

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

function postJson(subPath, payload) {
  return requestApi(`${ERP_ROOT}${subPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(payload ?? {})
  });
}

// ==================== Invoice (1 支) ====================

/** 1. POST /Surrounding/rest/erp/Invoice/getInvoiceNO */
export async function erpGetInvoiceNO(payload = {}) {
  if (getUseMock()) {
    await delay();
    stateInvoice = {
      ...stateInvoice,
      oom02: String(payload.sMonth || stateInvoice.oom02)
    };
    return { ok: true, data: { ...stateInvoice } };
  }
  return postJson('/Invoice/getInvoiceNO', payload);
}

// ==================== Coupon (5 支) ====================

/** 2. GET /Surrounding/rest/erp/Coupon/connectTest/{couponNO} */
export async function erpConnectTest(couponNO) {
  const code = String(couponNO || '').trim();
  if (getUseMock()) {
    await delay();
    if (!code) {
      return { ok: false, status: 417, code: '417', message: '券號不可為空' };
    }
    return { ok: true, data: { code: '00', message: 'finished', couponNO: code } };
  }
  return requestApi(`/Surrounding/rest/erp/Coupon/connectTest/${encodeURIComponent(code)}`);
}

/** 3. POST /Surrounding/rest/erp/Coupon/checkCoupon */
export async function erpCheckCoupon(payload = {}) {
  if (getUseMock()) {
    await delay();
    const couponNo = String(payload.lCouponNO || '').trim();
    const hit = stateCoupons[couponNo];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無贈品券 ${couponNo}` };
    }
    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        status: hit.used ? 'USED' : hit.status,
        coupon: hit.coupon
      }
    };
  }
  return postJson('/Coupon/checkCoupon', payload);
}

/** 4. POST /Surrounding/rest/erp/Coupon/useCoupon */
export async function erpUseCoupon(payload = {}) {
  if (getUseMock()) {
    await delay();
    const couponNo = String(payload.lCouponNO || '').trim();
    const hit = stateCoupons[couponNo];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無贈品券 ${couponNo}` };
    }
    hit.used = true;
    hit.status = 'USED';
    return { ok: true, data: { code: '00', message: 'finished' } };
  }
  return postJson('/Coupon/useCoupon', payload);
}

/** 5. POST /Surrounding/rest/erp/Coupon/getChangeCoupon */
export async function erpGetChangeCoupon(payload = {}) {
  if (getUseMock()) {
    await delay();
    const oldNo = String(payload.sCouponNO || '').trim();
    const newNo = `${oldNo || 'CPN'}_CHG_${Date.now().toString().slice(-4)}`;
    const record = {
      couponNO: newNo,
      status: 'VALID',
      coupon: `換券完成 (${oldNo || '原券'})`,
      saleno: payload.sSaleNO || `SALE_${Date.now()}`,
      lqe01: newNo,
      lqe20: String(payload.iAmt ?? 0),
      lqe21: payload.sType || 'CHG',
      lqe01_b: newNo,
      lqe01_e: newNo,
      rxe04: 'RXE04_CHG',
      rxe05: 'RXE05_CHG',
      lrz02: 'LRZ02_CHG',
      used: false
    };
    stateCoupons[newNo] = record;
    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        saleno: record.saleno,
        lqe01: record.lqe01,
        lqe20: record.lqe20,
        lqe21: record.lqe21
      }
    };
  }
  return postJson('/Coupon/getChangeCoupon', payload);
}

/** 6. POST /Surrounding/rest/erp/Coupon/getSaleCoupon */
export async function erpGetSaleCoupon(payload = {}) {
  if (getUseMock()) {
    await delay();
    if (!payload.sClientSystem || !payload.sCardNO) {
      return { ok: false, status: 417, code: '417', message: '前置系統或會員卡號必須有值' };
    }
    const pieces = Math.max(1, Number(payload.iPieces ?? 1));
    const seq = Date.now().toString().slice(-5);
    const fromNo = `${payload.sHeadCode || 'CPN'}${seq}01`;
    const toNo = `${payload.sHeadCode || 'CPN'}${seq}${String(pieces).padStart(2, '0')}`;
    const saleNo = payload.sSaleNO || `SALE_${seq}`;

    stateCoupons[fromNo] = {
      couponNO: fromNo,
      status: 'VALID',
      coupon: `${payload.sHeadCode || '贈品券'} (${fromNo} ~ ${toNo})`,
      saleno: saleNo,
      lqe01: fromNo,
      lqe20: '0',
      lqe21: 'SALE',
      lqe01_b: fromNo,
      lqe01_e: toNo,
      rxe04: 'RXE04_SALE',
      rxe05: 'RXE05_SALE',
      lrz02: 'LRZ02_SALE',
      used: false
    };

    stateCouponLogs.unshift({
      center: payload.sCenter || 'BY001',
      sale_no: saleNo,
      trade_type: payload.sTradeType || 'SALE',
      client_system: payload.sClientSystem,
      card_no: payload.sCardNO,
      pieces,
      coupon_from: fromNo,
      coupon_to: toNo
    });

    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        saleno: saleNo,
        lqe01_b: fromNo,
        lqe01_e: toNo
      }
    };
  }
  return postJson('/Coupon/getSaleCoupon', payload);
}

// ==================== Bonus (3 支) ====================

/** 7. POST /Surrounding/rest/erp/Bonus/usePoint */
export async function erpUsePoint(payload = {}) {
  if (getUseMock()) {
    await delay();
    const cardNo = String(payload.sCardNO || '').trim();
    const pts = Number(payload.iPoint ?? 0);
    if (!cardNo || Number.isNaN(pts)) {
      return { ok: false, status: 417, code: '417', message: '會員卡號與點數不可為空' };
    }
    const acct = stateBonus[cardNo] || {
      cardNO: cardNo,
      center: payload.sCenter || 'BY001',
      points: 1000,
      lpj03: 'LPJ03_MOCK',
      ta_lpj01: 1000,
      ta_lpj02: 0,
      ta_lpj03: 1000,
      Ins_Integral: 0
    };
    acct.points = Math.max(0, acct.points - Math.abs(pts));
    acct.ta_lpj03 = acct.points;
    stateBonus[cardNo] = acct;
    return { ok: true, data: { code: '00', message: 'finished' } };
  }
  return postJson('/Bonus/usePoint', payload);
}

/** 8. POST /Surrounding/rest/erp/Bonus/processPoint */
export async function erpProcessPoint(payload = {}) {
  if (getUseMock()) {
    await delay();
    const cardNo = String(payload.sCardNO || 'CARD20261229001').trim();
    const pts = Number(payload.iPoint ?? 0);
    const amt = Number(payload.iAmt ?? 0);
    const acct = stateBonus[cardNo] || {
      cardNO: cardNo,
      center: payload.sCenter || 'BY001',
      points: 1000,
      lpj03: 'LPJ03_MOCK',
      ta_lpj01: 1000,
      ta_lpj02: 0,
      ta_lpj03: 1000,
      Ins_Integral: 0
    };
    const earned = Math.floor(amt / 100);
    acct.points = Math.max(0, acct.points - Math.abs(pts) + earned);
    acct.ta_lpj01 = acct.points;
    acct.ta_lpj02 = earned;
    acct.ta_lpj03 = acct.points;
    acct.Ins_Integral = earned;
    stateBonus[cardNo] = acct;

    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        lpj03: acct.lpj03,
        ta_lpj01: acct.ta_lpj01,
        ta_lpj02: acct.ta_lpj02,
        ta_lpj03: acct.ta_lpj03,
        Ins_Integral: acct.Ins_Integral
      }
    };
  }
  return postJson('/Bonus/processPoint', payload);
}

/** 9. POST /Surrounding/rest/erp/Bonus/exchangeCoupon */
export async function erpExchangeCoupon(payload = {}) {
  if (getUseMock()) {
    await delay();
    const cardNo = String(payload.sCardNO || 'CARD20261229001').trim();
    const pts = Math.abs(Number(payload.iPoint ?? 0));
    const acct = stateBonus[cardNo];
    if (acct) {
      acct.points = Math.max(0, acct.points - pts);
      acct.ta_lpj03 = acct.points;
    }
    const newCouponNo = payload.sCouponNO || `EXG_${Date.now().toString().slice(-5)}`;
    stateCoupons[newCouponNo] = {
      couponNO: newCouponNo,
      status: 'VALID',
      coupon: `點數兌換券 (${payload.sCaseItem || '贈品'})`,
      saleno: payload.sCaseNO || 'CASE_EXG',
      lqe01: newCouponNo,
      lqe20: String(payload.iQty ?? 1),
      lqe21: 'EXG',
      lqe01_b: newCouponNo,
      lqe01_e: newCouponNo,
      rxe04: 'RXE04_EXG',
      rxe05: 'RXE05_EXG',
      lrz02: 'LRZ02_EXG',
      used: false
    };
    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        lqe20: String(payload.iQty ?? 1),
        lqe21: 'EXG',
        rxe04: 'RXE04_EXG',
        rxe05: 'RXE05_EXG',
        lrz02: 'LRZ02_EXG'
      }
    };
  }
  return postJson('/Bonus/exchangeCoupon', payload);
}

export function getMockErpSnapshot() {
  return {
    invoice: { ...stateInvoice },
    coupons: Object.values(stateCoupons).map((c) => ({ ...c })),
    bonusAccounts: Object.values(stateBonus).map((b) => ({ ...b })),
    couponLogs: stateCouponLogs.map((l) => ({ ...l }))
  };
}