// src/api/hiefPayApi.js
import {
  mockWalletList,
  mockPointList,
  mockPrizeList,
  mockCouponList
} from './mock/hiefPayMockData.js';

const MOCK_STORAGE_KEY = 'hiefpay_use_mock';
const BASE_URL = '/Surrounding/rest/hiefpay';

let stateWallets = mockWalletList.map((row) => ({ ...row }));
let statePrizes = mockPrizeList.map((row) => ({ ...row }));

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

function parseResponseSafely(rawText, url, status) {
  if (!rawText) return {};
  try {
    return JSON.parse(rawText);
  } catch {
    return { rawText, status };
  }
}

async function postJson(endpoint, bodyPayload = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json; charset=UTF-8'
    },
    body: JSON.stringify(bodyPayload)
  });

  const rawText = await response.text();
  const data = parseResponseSafely(rawText, url, response.status);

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

/**
 * 1. POST /Surrounding/rest/hiefpay/getWallet
 * 錢包查詢
 */
export async function getWallet(payload = {}) {
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: stateWallets.map((row) => ({ ...row }))
    };
  }
  return postJson('/getWallet', payload);
}

/**
 * 2. POST /Surrounding/rest/hiefpay/purchase
 * ChiefPay 購買
 */
export async function purchase(payload = {}) {
  const body = {
    cardNo: String(payload.cardNo || '').trim(),
    creditCard: String(payload.creditCard || '').trim(),
    deviceId: String(payload.deviceId || '').trim(),
    counterId: String(payload.counterId || '').trim(),
    invoiceAmt: Number(payload.invoiceAmt) || 0,
    promoteAmt: Number(payload.promoteAmt) || 0,
    creditAmt: Number(payload.creditAmt) || 0,
    invoiceSN: String(payload.invoiceSN || '').trim(),
    invoiceNO: String(payload.invoiceNO || '').trim()
  };

  if (getUseMock()) {
    await delay();
    if (!body.cardNo) {
      return { ok: false, code: '400', message: '請輸入會員卡號 (cardNo)' };
    }
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        invoiceNO: body.invoiceNO || 'MOCK-INV-001'
      }
    };
  }
  return postJson('/purchase', body);
}

/**
 * 3. POST /Surrounding/rest/hiefpay/redeemable
 * 可兌換獎項查詢
 */
export async function redeemable(payload = {}) {
  const body = {
    cardNo: String(payload.cardNo || '').trim(),
    deviceId: String(payload.deviceId || '').trim()
  };

  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        pointList: mockPointList.map((p) => ({ ...p })),
        prizeList: statePrizes.map((p) => ({ ...p }))
      }
    };
  }
  return postJson('/redeemable', body);
}

/**
 * 4. POST /Surrounding/rest/hiefpay/redeem
 * 獎項兌換
 */
export async function redeem(payload = {}) {
  const body = {
    cardNo: String(payload.cardNo || '').trim(),
    deviceId: String(payload.deviceId || '').trim(),
    prizeList: Array.isArray(payload.prizeList) ? payload.prizeList : []
  };

  if (getUseMock()) {
    await delay();
    if (!body.cardNo || body.prizeList.length === 0) {
      return { ok: false, code: '400', message: '請輸入卡號並至少選擇一項兌換獎項' };
    }
    const issuedCoupons = body.prizeList.map((item, idx) => ({
      couponNo: `MOCK-CPN-${Date.now()}-${idx + 1}`,
      startDate: '2026-12-24',
      endDate: '2027-01-31',
      value: Number(item.price) || 100
    }));
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        couponList: issuedCoupons.length ? issuedCoupons : mockCouponList.map((c) => ({ ...c })),
        prizeList: body.prizeList.map((p) => ({ ...p }))
      }
    };
  }
  return postJson('/redeem', body);
}

/**
 * 5. POST /Surrounding/rest/hiefpay/refund
 * 兌換退回
 */
export async function refund(payload = {}) {
  const body = {
    cardNo: String(payload.cardNo || '').trim(),
    creditCard: String(payload.creditCard || '').trim(),
    deviceId: String(payload.deviceId || '').trim(),
    invoiceNO: String(payload.invoiceNO || '').trim(),
    prizeList: Array.isArray(payload.prizeList) ? payload.prizeList : []
  };

  if (getUseMock()) {
    await delay();
    if (!body.invoiceNO) {
      return { ok: false, code: '400', message: '請輸入發票號碼 (invoiceNO)' };
    }
    return {
      ok: true,
      data: {
        invoiceNo: body.invoiceNO,
        code: '0',
        message: 'finished'
      }
    };
  }
  return postJson('/refund', body);
}

/**
 * 6. POST /Surrounding/rest/hiefpay/checkInvoiceNO
 * 發票號碼驗證
 */
export async function checkInvoiceNO(payload = {}) {
  const body = {
    cardNo: String(payload.cardNo || '').trim(),
    deviceId: String(payload.deviceId || '').trim(),
    invoiceNO: String(payload.invoiceNO || '').trim()
  };

  if (getUseMock()) {
    await delay();
    if (!body.invoiceNO) {
      return { ok: false, code: '400', message: '請輸入發票號碼 (invoiceNO)' };
    }
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        pointList: mockPointList.map((p) => ({ ...p })),
        prizeList: statePrizes.slice(0, 1).map((p) => ({ ...p }))
      }
    };
  }
  return postJson('/checkInvoiceNO', body);
}