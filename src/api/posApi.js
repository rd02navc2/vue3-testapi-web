// src/api/posApi.js
import {
  decodeHexUtf8,
  mockCouponPosList,
  mockPosDetailList
} from './mock/posMockData.js';

export { encodeHexUtf8 } from './mock/posMockData.js';

const MOCK_STORAGE_KEY = 'pos_dashboard_use_mock';
const BASE_ROOT = '/Surrounding/rest/pos';

let stateDetails = mockPosDetailList.map((row) => ({
  ...row,
  trancation: { ...row.trancation },
  production: (row.production || []).map((p) => ({ ...p })),
  creditCard: row.creditCard ? { ...row.creditCard } : null
}));

let stateCoupons = mockCouponPosList.map((row) => ({ ...row }));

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
  if (!rawText) return null;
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
  const data = parseResponseSafely(rawText, fullPath, response.status);

  if (!response.ok) {
    let message = data?.message || data?.ErrorMessage || rawText || `HTTP ${response.status}`;
    if (typeof data?.message === 'string' && data.message.trim().startsWith('{')) {
      try {
        const inner = JSON.parse(data.message);
        message = inner.message || message;
      } catch {}
    }
    return {
      ok: false,
      status: response.status,
      code: data?.code || String(response.status),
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
 * 1. GET /Surrounding/rest/pos/Action/checkBarcode
 * 條碼驗證
 */
export async function checkBarcode(params = {}) {
  const center = String(params.center || '').trim();
  const counterID = String(params.counterID || '').trim();
  const posID = String(params.posID || '').trim();
  const barcode = String(params.barcode || '').trim();

  if (getUseMock()) {
    await delay();
    const decrypted = decodeHexUtf8(barcode);
    if (!decrypted) {
      return {
        ok: true,
        data: {
          code: 'POS_BARCODE_ERR',
          message: '條碼 Hex 解碼失敗或為空',
          sActionType: '',
          sMoPayType: ''
        }
      };
    }

    let sActionType = '';
    let sMoPayType = '';

    if (decrypted.length === 8 && decrypted.startsWith('/')) {
      sActionType = 'invoice_carrier';
    } else if (
      decrypted.length === 11 &&
      ['7708', 'APP', 'TS', 'EC'].some((p) => decrypted.startsWith(p))
    ) {
      sActionType = 'member_card';
    } else if (
      decrypted.length === 18 &&
      ['31', '32', '33', '34', '35', '36', '37', '38', '39'].some((p) => decrypted.startsWith(p))
    ) {
      sActionType = 'mobile_payment';
      sMoPayType = 'LinePay';
    } else if (decrypted.length === 18 && decrypted.startsWith('PI')) {
      sActionType = 'mobile_payment';
      sMoPayType = 'PiPay';
    } else if (decrypted.length === 18 && decrypted.startsWith('P')) {
      sActionType = 'mobile_payment';
      sMoPayType = 'PXPay';
    } else if (
      (decrypted.length === 22 && (decrypted.startsWith('95') || decrypted.startsWith('96'))) ||
      (decrypted.length === 144 && decrypted.startsWith('YWhPCKAAAAFylQABwVwyNTQx'))
    ) {
      sActionType = 'mobile_payment';
      sMoPayType = 'TaiwanPay';
    } else if (decrypted.length === 20 && decrypted.startsWith('99')) {
      sActionType = 'mobile_payment';
      sMoPayType = 'EasyPay';
    } else if (decrypted.length === 18 && decrypted.startsWith('22')) {
      sActionType = 'mobile_payment';
      sMoPayType = 'JkosPay';
    } else if (decrypted.length === 18 && decrypted.startsWith('TS')) {
      sActionType = 'mobile_payment';
      sMoPayType = 'TSPay';
    } else {
      return {
        ok: true,
        data: {
          code: 'POS_BARCODE_ERR',
          message: `無法辨識的條碼內容: ${decrypted}`,
          sActionType: '',
          sMoPayType: ''
        }
      };
    }

    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        decrypted,
        sActionType,
        sMoPayType
      }
    };
  }

  const qs = new URLSearchParams({ center, counterID, posID, barcode });
  return requestJson(`${BASE_ROOT}/Action/checkBarcode?${qs.toString()}`);
}

/**
 * 2. GET /Surrounding/rest/pos/Coupon/getCouponByInvoiceNO/{invoiceNO}
 * 贈品券查詢
 */
export async function getCouponByInvoiceNO(invoiceNO) {
  const cleanInv = String(invoiceNO || '').trim();

  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: stateCoupons.map((c) => ({ ...c }))
    };
  }

  return requestJson(`${BASE_ROOT}/Coupon/getCouponByInvoiceNO/${encodeURIComponent(cleanInv)}`);
}

/**
 * 3. GET /Surrounding/rest/pos/Coupon/doCouponInvalid/{center}?couponID=...
 * 贈品券失效
 */
export async function doCouponInvalid(center, couponID) {
  const cleanCenter = String(center || '').trim();
  const cleanCouponID = String(couponID || '').trim();

  if (getUseMock()) {
    await delay();
    if (!cleanCouponID) {
      return { ok: false, code: '400', message: '優惠券 ID 不能為空' };
    }
    const targets = cleanCouponID.split(',').map((s) => s.trim()).filter(Boolean);
    stateCoupons = stateCoupons.map((c) =>
      targets.includes(c.couponNO) ? { ...c, isUsed: 'Y' } : c
    );
    return {
      ok: true,
      data: { code: '0', message: 'finished' }
    };
  }

  const qs = new URLSearchParams({ couponID: cleanCouponID });
  return requestJson(
    `${BASE_ROOT}/Coupon/doCouponInvalid/${encodeURIComponent(cleanCenter)}?${qs.toString()}`
  );
}

/**
 * 4. GET /Surrounding/rest/pos/Invoice/doRecoveryInvoice/{invoiceNO}/{cashierID}
 * 發票還原
 */
export async function doRecoveryInvoice(invoiceNO, cashierID) {
  const cleanInv = String(invoiceNO || '').trim();
  const cleanCashier = String(cashierID || '').trim();

  if (getUseMock()) {
    await delay();
    if (!cleanInv || !cleanCashier) {
      return { ok: false, code: '400', message: '請輸入發票號碼與收銀員代號' };
    }
    return {
      ok: true,
      data: { code: '0000', message: 'SUCCESS' }
    };
  }

  return requestJson(
    `${BASE_ROOT}/Invoice/doRecoveryInvoice/${encodeURIComponent(cleanInv)}/${encodeURIComponent(cleanCashier)}`
  );
}

/**
 * 5. GET /Surrounding/rest/pos/Detail/getDetailByInvoiceNO/{center}/{invoiceDate}/{invoiceNo}
 * 發票查詢
 */
export async function getDetailByInvoiceNO(center, invoiceDate, invoiceNo) {
  if (getUseMock()) {
    await delay();
    const rows = stateDetails.filter(
      (d) => !invoiceNo || d.trancation?.invNo === String(invoiceNo).trim()
    );
    return { ok: true, data: rows.length ? rows : stateDetails };
  }

  const path = `${BASE_ROOT}/Detail/getDetailByInvoiceNO/${encodeURIComponent(center)}/${encodeURIComponent(invoiceDate)}/${encodeURIComponent(invoiceNo)}`;
  return requestJson(path);
}

/**
 * 6. GET /Surrounding/rest/pos/Detail/getDetailByCreditCardNO/{center}/{invoiceDateS}/{invoiceDateE}/{preCardNo}/{endCardNo}
 * 信用卡查詢
 */
export async function getDetailByCreditCardNO(
  center,
  invoiceDateS,
  invoiceDateE,
  preCardNo,
  endCardNo
) {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: stateDetails };
  }

  const path = `${BASE_ROOT}/Detail/getDetailByCreditCardNO/${encodeURIComponent(center)}/${encodeURIComponent(invoiceDateS)}/${encodeURIComponent(invoiceDateE)}/${encodeURIComponent(preCardNo)}/${encodeURIComponent(endCardNo)}`;
  return requestJson(path);
}

/**
 * 7. GET /Surrounding/rest/pos/Detail/getDetailByCardNO/{center}/{invoiceDateS}/{invoiceDateE}/{cardNo}
 * 會員卡查詢
 */
export async function getDetailByCardNO(center, invoiceDateS, invoiceDateE, cardNo) {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: stateDetails };
  }

  const path = `${BASE_ROOT}/Detail/getDetailByCardNO/${encodeURIComponent(center)}/${encodeURIComponent(invoiceDateS)}/${encodeURIComponent(invoiceDateE)}/${encodeURIComponent(cardNo)}`;
  return requestJson(path);
}