// src/api/mobilePayApi.js
import { mockMobilePayOrders } from './mock/mobilePayMockData.js';

const MOCK_STORAGE_KEY = 'mobile_pay_use_mock';
const ROOT = '/Surrounding/rest/pos';

let stateOrders = Object.fromEntries(
  Object.entries(mockMobilePayOrders).map(([k, v]) => [k, { ...v }])
);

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

function parseResponseSafely(rawText, url, status) {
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
  const data = parseResponseSafely(rawText, fullPath, response.status);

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

function upsertOrder(channel, orderId, patch) {
  const prev = stateOrders[orderId] || {
    channel,
    orderId,
    center: 'BY001',
    counterId: '',
    posId: '',
    amount: 0,
    status: 'INIT',
    transactionId: `TX_${orderId}`,
    refundId: null
  };
  stateOrders[orderId] = { ...prev, ...patch, updatedAt: nowStamp() };
  return stateOrders[orderId];
}

// ==================== LinePay ====================

/**
 * 1. GET /Surrounding/rest/pos/LinePay/purchase
 */
export async function linePayPurchase(params = {}) {
  const center = String(params.center || '').trim();
  const counterID = String(params.counterID || '').trim();
  const productName = String(params.productName || '比漾商品').trim();
  const amt = Number(params.amt) || 0;
  const oneTimeKey = String(params.oneTimeKey || '').trim();
  const orderID = String(params.orderID || '').trim();

  if (getUseMock()) {
    await delay();
    upsertOrder('LinePay', orderID, { center, counterId: counterID, amount: amt, status: 'PAID' });
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  const qs = new URLSearchParams({
    center,
    counterID,
    productName,
    amt: String(amt),
    oneTimeKey,
    orderID
  });
  return requestJson(`${ROOT}/LinePay/purchase?${qs.toString()}`);
}

/**
 * 2. GET /Surrounding/rest/pos/LinePay/refund/{center}/{invoiceNO}/{orderID}
 */
export async function linePayRefund(center, invoiceNO, orderID) {
  const c = encodeURIComponent(String(center || '').trim());
  const inv = encodeURIComponent(String(invoiceNO || '').trim());
  const oid = encodeURIComponent(String(orderID || '').trim());

  if (getUseMock()) {
    await delay();
    upsertOrder('LinePay', String(orderID || '').trim(), {
      status: 'REFUNDED',
      refundId: `LP_RF_${Date.now()}`
    });
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  return requestJson(`${ROOT}/LinePay/refund/${c}/${inv}/${oid}`);
}

// ==================== OnePay ====================

/**
 * 3. GET /Surrounding/rest/pos/OnePay/purchase
 */
export async function onePayPurchase(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    counterID: String(params.counterID || '').trim(),
    posID: String(params.posID || '').trim(),
    posDateTime: String(params.posDateTime || '').trim(),
    productName: String(params.productName || '比漾商品').trim(),
    amt: String(Number(params.amt) || 0),
    oneTimeKey: String(params.oneTimeKey || '').trim(),
    orderID: String(params.orderID || '').trim(),
    moPayType: String(params.moPayType || 'LinePay').trim()
  };

  if (getUseMock()) {
    await delay();
    upsertOrder('OnePay', payload.orderID, {
      center: payload.center,
      counterId: payload.counterID,
      posId: payload.posID,
      amount: Number(payload.amt),
      status: 'PAID'
    });
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  const qs = new URLSearchParams(payload);
  return requestJson(`${ROOT}/OnePay/purchase?${qs.toString()}`);
}

/**
 * 4. GET /Surrounding/rest/pos/OnePay/refund/{center}/{invoiceNo}/{orderId}/{newOrderId}/{posId}/{posDateTime}
 */
export async function onePayRefund(center, invoiceNo, orderId, newOrderId, posId, posDateTime) {
  if (getUseMock()) {
    await delay();
    upsertOrder('OnePay', String(orderId || '').trim(), {
      status: 'REFUNDED',
      refundId: newOrderId
    });
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  const path =
    `${ROOT}/OnePay/refund/` +
    `${encodeURIComponent(center)}/${encodeURIComponent(invoiceNo)}/` +
    `${encodeURIComponent(orderId)}/${encodeURIComponent(newOrderId)}/` +
    `${encodeURIComponent(posId)}/${encodeURIComponent(posDateTime)}`;
  return requestJson(path);
}

/**
 * 5. GET /Surrounding/rest/pos/OnePay/query
 */
export async function onePayQuery(params = {}) {
  const qs = new URLSearchParams({
    center: String(params.center || '').trim(),
    posID: String(params.posID || '').trim(),
    posDateTime: String(params.posDateTime || '').trim(),
    oneTimeKey: String(params.oneTimeKey || '').trim(),
    orderID: String(params.orderID || '').trim(),
    tradeType: String(params.tradeType || 'SALE').trim()
  });

  if (getUseMock()) {
    await delay();
    const row = stateOrders[String(params.orderID || '').trim()];
    return {
      ok: true,
      data: {
        code: row ? '0' : '404',
        message: row ? row.status : '查無交易紀錄',
        transTime: nowStamp()
      }
    };
  }

  return requestJson(`${ROOT}/OnePay/query?${qs.toString()}`);
}

// ==================== PacePay ====================

/**
 * 6. GET /Surrounding/rest/pos/PacePay/purchase
 */
export async function pacePayPurchase(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    counterId: String(params.counterId || '').trim(),
    posId: String(params.posId || '').trim(),
    posDateTimeStr: String(params.posDateTimeStr || '').trim(),
    productName: String(params.productName || '比漾商品').trim(),
    amount: String(Number(params.amount) || 0),
    oneTimeKey: String(params.oneTimeKey || '').trim(),
    orderId: String(params.orderId || '').trim()
  };

  if (getUseMock()) {
    await delay();
    upsertOrder('PacePay', payload.orderId, {
      center: payload.center,
      counterId: payload.counterId,
      posId: payload.posId,
      amount: Number(payload.amount),
      status: 'APPROVED'
    });
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        status: 'approved',
        transactionId: `PP_TX_${Date.now()}`
      }
    };
  }

  const qs = new URLSearchParams(payload);
  return requestJson(`${ROOT}/PacePay/purchase?${qs.toString()}`);
}

/**
 * 7. GET /Surrounding/rest/pos/PacePay/query/{center}/{orderId}
 */
export async function pacePayQuery(center, orderId) {
  if (getUseMock()) {
    await delay();
    const row = stateOrders[String(orderId || '').trim()];
    return {
      ok: true,
      data: {
        code: row ? '0' : '404',
        message: row ? 'finished' : '查無交易紀錄',
        status: row ? row.status : 'NOT_FOUND',
        creationDate: nowStamp()
      }
    };
  }

  return requestJson(
    `${ROOT}/PacePay/query/${encodeURIComponent(center)}/${encodeURIComponent(orderId)}`
  );
}

/**
 * 8. GET /Surrounding/rest/pos/PacePay/refund/{center}/{invoiceNo}/{orderId}/{posId}/{posDateTime}
 */
export async function pacePayRefund(center, invoiceNo, orderId, posId, posDateTime) {
  if (getUseMock()) {
    await delay();
    upsertOrder('PacePay', String(orderId || '').trim(), {
      status: 'REFUNDED',
      refundId: `PP_RF_${Date.now()}`
    });
    return { ok: true, data: { code: '0', message: 'finished', status: 'refunded' } };
  }

  const path =
    `${ROOT}/PacePay/refund/` +
    `${encodeURIComponent(center)}/${encodeURIComponent(invoiceNo)}/` +
    `${encodeURIComponent(orderId)}/${encodeURIComponent(posId)}/${encodeURIComponent(posDateTime)}`;
  return requestJson(path);
}

// ==================== PXPay ====================

/**
 * 9. GET /Surrounding/rest/pos/PXPay/purchase
 */
export async function pxPayPurchase(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    counterID: String(params.counterID || '').trim(),
    posID: String(params.posID || '').trim(),
    posDateTime: String(params.posDateTime || '').trim(),
    productName: String(params.productName || '比漾商品').trim(),
    amt: String(Number(params.amt) || 0),
    oneTimeKey: String(params.oneTimeKey || '').trim(),
    orderID: String(params.orderID || '').trim()
  };

  if (getUseMock()) {
    await delay();
    upsertOrder('PXPay', payload.orderID, {
      center: payload.center,
      counterId: payload.counterID,
      posId: payload.posID,
      amount: Number(payload.amt),
      status: 'PAID'
    });
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        invo_carrier: '/MOCK1234'
      }
    };
  }

  const qs = new URLSearchParams(payload);
  return requestJson(`${ROOT}/PXPay/purchase?${qs.toString()}`);
}

/**
 * 10. GET /Surrounding/rest/pos/PXPay/refund/{center}/{invoiceNo}/{orderId}/{newOrderId}/{posDateTime}
 */
export async function pxPayRefund(center, invoiceNo, orderId, newOrderId, posDateTime) {
  if (getUseMock()) {
    await delay();
    upsertOrder('PXPay', String(orderId || '').trim(), {
      status: 'REFUNDED',
      refundId: newOrderId
    });
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  const path =
    `${ROOT}/PXPay/refund/` +
    `${encodeURIComponent(center)}/${encodeURIComponent(invoiceNo)}/` +
    `${encodeURIComponent(orderId)}/${encodeURIComponent(newOrderId)}/${encodeURIComponent(posDateTime)}`;
  return requestJson(path);
}

export function getMockOrderSnapshot() {
  return Object.values(stateOrders).map((o) => ({ ...o }));
}

// ==================== TaiwanPay ====================

/**
 * 11. GET /Surrounding/rest/pos/TaiwanPay/purchase
 */
export async function taiwanPayPurchase(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    counterID: String(params.counterID || '').trim(),
    posID: String(params.posID || '').trim(),
    posDateTime: String(params.posDateTime || '').trim(),
    productName: String(params.productName || '比漾商品').trim(),
    amt: String(Number(params.amt) || 0),
    oneTimeKey: String(params.oneTimeKey || '').trim(),
    orderID: String(params.orderID || '').trim()
  };

  if (getUseMock()) {
    await delay();
    upsertOrder('TaiwanPay', payload.orderID, {
      center: payload.center,
      counterId: payload.counterID,
      posId: payload.posID,
      amount: Number(payload.amt),
      status: 'PAYMENT'
    });
    return {
      ok: true,
      data: { code: '0', message: 'finished' }
    };
  }

  const qs = new URLSearchParams(payload);
  return requestJson(`${ROOT}/TaiwanPay/purchase?${qs.toString()}`);
}

/**
 * 12. GET /Surrounding/rest/pos/TaiwanPay/refund/{center}/{invoiceNO}/{orderID}/{posID}/{posDateTime}
 */
export async function taiwanPayRefund(center, invoiceNO, orderID, posID, posDateTime) {
  if (getUseMock()) {
    await delay();
    upsertOrder('TaiwanPay', String(orderID || '').trim(), {
      status: 'REFUNDED',
      refundId: `TW_RF_${Date.now()}`
    });
    return {
      ok: true,
      data: { code: '0', message: 'finished' }
    };
  }

  const path =
    `${ROOT}/TaiwanPay/refund/` +
    `${encodeURIComponent(center)}/${encodeURIComponent(invoiceNO)}/` +
    `${encodeURIComponent(orderID)}/${encodeURIComponent(posID)}/` +
    `${encodeURIComponent(posDateTime)}`;
  return requestJson(path);
}

/**
 * 13. GET /Surrounding/rest/pos/TaiwanPay/query/{orderID}/{posID}
 */
export async function taiwanPayQuery(orderID, posID) {
  const oid = String(orderID || '').trim();
  const pid = String(posID || '').trim();

  if (getUseMock()) {
    await delay();
    const row = stateOrders[oid];
    return {
      ok: true,
      data: {
        code: row ? '000000' : '404',
        message: row ? '成功' : '查無交易紀錄',
        transactionType: row ? row.status : 'NOT_FOUND',
        transTime: nowStamp()
      }
    };
  }

  return requestJson(
    `${ROOT}/TaiwanPay/query/${encodeURIComponent(oid)}/${encodeURIComponent(pid)}`
  );
}