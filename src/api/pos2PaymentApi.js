// src/api/pos2PaymentApi.js
// 合併版：LinePay / PXPay / PacePay / TaiwanPay / OnePay + POS2 Transaction / SPOS Transaction

const MOCK_STORAGE_KEY = 'pos2_payment_use_mock';
const POS2_ROOT = '/Surrounding/rest/pos2';
const SPOS_TX_ROOT = '/Surrounding/rest/spos/Transaction';

export const mockPaymentOrders = {
  ORD_LP_001: {
    channel: 'LinePay',
    orderId: 'ORD_LP_001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 1280,
    status: 'APPROVED',
    transactionId: 'LP_TX_20261228001',
    invoiceNo: '',
    transTime: '2026-12-28 16:00:00'
  },
  ORD_PX_001: {
    channel: 'PXPay',
    orderId: 'ORD_PX_001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 990,
    status: 'APPROVED',
    transactionId: 'PX_TX_20261228001',
    invoCarrier: '/ABC1234',
    invoiceNo: '',
    transTime: '2026-12-28 16:05:00'
  },
  ORD_PP_001: {
    channel: 'PacePay',
    orderId: 'ORD_PP_001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 650,
    status: 'approved',
    transactionId: 'PP_TX_20261228001',
    invoiceNo: '',
    transTime: '2026-12-28 16:10:00'
  },
  ORD_TW_001: {
    channel: 'TaiwanPay',
    orderId: 'ORD_TW_001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 500,
    status: 'APPROVED',
    transactionId: 'TW_TX_20261228001',
    invoiceNo: '',
    transTime: '2026-12-28 16:15:00'
  },
  ORD_OP_001: {
    channel: 'OnePay',
    orderId: 'ORD_OP_001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 880,
    status: 'APPROVED',
    transactionId: 'OP_TX_20261228001',
    invoiceNo: '',
    transTime: '2026-12-28 16:20:00'
  }
};

export const mockPos2ValidateRecords = {
  AB12345678: {
    code: '0',
    message: 'finished',
    invoiceNo: 'AB12345678',
    randomNo: '8888'
  }
};

export const mockPos2UploadPayload = [
  {
    tcPsaFile: {
      tcPsaPlant: 'BY001',
      tcPsa01: 'C001',
      tcPsa02: 'POS01',
      tcPsa03: '00001234',
      tcPsa04: '2026-12-28',
      tcPsa06: '01',
      tcPsa16: 'AB',
      tcPsa17: '12345678',
      tcPsa35: '/ABC1234'
    }
  }
];

export const mockSposUploadPayload = [
  {
    orderId: 'SPOS_20261228001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    invoiceNo: 'CD99887766',
    amount: 1280
  }
];

let stateOrders = Object.fromEntries(
  Object.entries(mockPaymentOrders).map(([k, v]) => [k, { ...v }])
);
let statePos2UploadedBatches = [];
let stateSposUploadedBatches = [];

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

// ==================== LinePay ====================

/**
 * 1. GET /Surrounding/rest/pos2/LinePay/purchase
 */
export async function linePayPurchase(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    counterID: String(params.counterID || '').trim(),
    productName: String(params.productName || '比漾商品').trim(),
    amt: String(Number(params.amt) || 0),
    oneTimeKey: String(params.oneTimeKey || '').trim(),
    orderID: String(params.orderID || '').trim()
  };
  if (getUseMock()) {
    await delay();
    stateOrders[payload.orderID] = {
      channel: 'LinePay',
      orderId: payload.orderID,
      center: payload.center,
      counterId: payload.counterID,
      amount: Number(payload.amt),
      status: 'APPROVED',
      transactionId: `LP_TX_${Date.now()}`,
      transTime: '2026-12-28 16:30:00'
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }
  const qs = new URLSearchParams(payload);
  return requestApi(`${POS2_ROOT}/LinePay/purchase?${qs.toString()}`);
}

/**
 * 2. GET /Surrounding/rest/pos2/LinePay/refund/{center}/{invoiceNO}/{orderID}
 */
export async function linePayRefund(center, invoiceNO, orderID) {
  const c = encodeURIComponent(String(center || '').trim());
  const inv = encodeURIComponent(String(invoiceNO || '').trim());
  const oid = encodeURIComponent(String(orderID || '').trim());
  if (getUseMock()) {
    await delay();
    const key = String(orderID || '').trim();
    if (stateOrders[key]) {
      stateOrders[key] = {
        ...stateOrders[key],
        status: 'REFUNDED',
        invoiceNo: String(invoiceNO || '').trim()
      };
    }
    return { ok: true, data: { code: '0', message: 'finished' } };
  }
  return requestApi(`${POS2_ROOT}/LinePay/refund/${c}/${inv}/${oid}`);
}

// ==================== PXPay ====================

/**
 * 3. GET /Surrounding/rest/pos2/PXPay/purchase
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
    const carrier = '/ABC1234';
    stateOrders[payload.orderID] = {
      channel: 'PXPay',
      orderId: payload.orderID,
      center: payload.center,
      counterId: payload.counterID,
      posId: payload.posID,
      amount: Number(payload.amt),
      status: 'APPROVED',
      transactionId: `PX_TX_${Date.now()}`,
      invoCarrier: carrier,
      transTime: payload.posDateTime
    };
    return { ok: true, data: { code: '0', message: 'finished', invo_carrier: carrier } };
  }
  const qs = new URLSearchParams(payload);
  return requestApi(`${POS2_ROOT}/PXPay/purchase?${qs.toString()}`);
}

/**
 * 4. GET /Surrounding/rest/pos2/PXPay/refund/{center}/{invoiceNo}/{orderId}/{newOrderId}/{posDateTime}
 */
export async function pxPayRefund(params = {}) {
  const c = encodeURIComponent(String(params.center || '').trim());
  const inv = encodeURIComponent(String(params.invoiceNo || '').trim());
  const oid = encodeURIComponent(String(params.orderId || '').trim());
  const noid = encodeURIComponent(String(params.newOrderId || '').trim());
  const dt = encodeURIComponent(String(params.posDateTime || '').trim());
  if (getUseMock()) {
    await delay();
    const key = String(params.orderId || '').trim();
    if (!stateOrders[key]) {
      return { ok: true, data: { code: '404', message: '找不到原始交易紀錄' } };
    }
    stateOrders[key] = {
      ...stateOrders[key],
      status: 'REFUNDED',
      invoiceNo: String(params.invoiceNo || '').trim()
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }
  return requestApi(`${POS2_ROOT}/PXPay/refund/${c}/${inv}/${oid}/${noid}/${dt}`);
}

// ==================== PacePay ====================

/**
 * 5. GET /Surrounding/rest/pos2/PacePay/purchase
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
    stateOrders[payload.orderId] = {
      channel: 'PacePay',
      orderId: payload.orderId,
      center: payload.center,
      counterId: payload.counterId,
      posId: payload.posId,
      amount: Number(payload.amount),
      status: 'approved',
      transactionId: `PP_TX_${Date.now()}`,
      transTime: payload.posDateTimeStr
    };
    return { ok: true, data: { code: '0', message: 'finished', status: 'approved' } };
  }
  const qs = new URLSearchParams(payload);
  return requestApi(`${POS2_ROOT}/PacePay/purchase?${qs.toString()}`);
}

/**
 * 6. GET /Surrounding/rest/pos2/PacePay/query/{center}/{orderId}
 */
export async function pacePayQuery(center, orderId) {
  const c = encodeURIComponent(String(center || '').trim());
  const oid = encodeURIComponent(String(orderId || '').trim());
  if (getUseMock()) {
    await delay();
    const hit = stateOrders[String(orderId || '').trim()];
    if (!hit) {
      return { ok: true, data: { code: '404', message: 'not_found', status: 'unknown' } };
    }
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        status: hit.status,
        creationDate: hit.transTime
      }
    };
  }
  return requestApi(`${POS2_ROOT}/PacePay/query/${c}/${oid}`);
}

/**
 * 7. GET /Surrounding/rest/pos2/PacePay/refund/{center}/{invoiceNo}/{orderId}/{posId}/{posDateTime}
 */
export async function pacePayRefund(params = {}) {
  const c = encodeURIComponent(String(params.center || '').trim());
  const inv = encodeURIComponent(String(params.invoiceNo || '').trim());
  const oid = encodeURIComponent(String(params.orderId || '').trim());
  const pid = encodeURIComponent(String(params.posId || '').trim());
  const dt = encodeURIComponent(String(params.posDateTime || '').trim());
  if (getUseMock()) {
    await delay();
    const key = String(params.orderId || '').trim();
    if (!stateOrders[key]) {
      return { ok: true, data: { code: '404', message: 'not_found' } };
    }
    stateOrders[key] = {
      ...stateOrders[key],
      status: 'refunded',
      invoiceNo: String(params.invoiceNo || '').trim()
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }
  return requestApi(`${POS2_ROOT}/PacePay/refund/${c}/${inv}/${oid}/${pid}/${dt}`);
}

// ==================== TaiwanPay ====================

/**
 * 8. GET /Surrounding/rest/pos2/TaiwanPay/purchase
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
    stateOrders[payload.orderID] = {
      channel: 'TaiwanPay',
      orderId: payload.orderID,
      center: payload.center,
      counterId: payload.counterID,
      posId: payload.posID,
      amount: Number(payload.amt),
      status: 'APPROVED',
      transactionId: `TW_TX_${Date.now()}`,
      transTime: payload.posDateTime
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }
  const qs = new URLSearchParams(payload);
  return requestApi(`${POS2_ROOT}/TaiwanPay/purchase?${qs.toString()}`);
}

/**
 * 9. GET /Surrounding/rest/pos2/TaiwanPay/refund/{center}/{invoiceNO}/{orderID}/{posID}/{posDateTime}
 */
export async function taiwanPayRefund(params = {}) {
  const c = encodeURIComponent(String(params.center || '').trim());
  const inv = encodeURIComponent(String(params.invoiceNO || '').trim());
  const oid = encodeURIComponent(String(params.orderID || '').trim());
  const pid = encodeURIComponent(String(params.posID || '').trim());
  const dt = encodeURIComponent(String(params.posDateTime || '').trim());
  if (getUseMock()) {
    await delay();
    const key = String(params.orderID || '').trim();
    if (stateOrders[key]) {
      stateOrders[key] = {
        ...stateOrders[key],
        status: 'REFUNDED',
        invoiceNo: String(params.invoiceNO || '').trim()
      };
    }
    return { ok: true, data: { code: '0', message: 'finished' } };
  }
  return requestApi(`${POS2_ROOT}/TaiwanPay/refund/${c}/${inv}/${oid}/${pid}/${dt}`);
}

/**
 * 10. GET /Surrounding/rest/pos2/TaiwanPay/query/{orderID}/{posID}
 */
export async function taiwanPayQuery(orderID, posID) {
  const oid = encodeURIComponent(String(orderID || '').trim());
  const pid = encodeURIComponent(String(posID || '').trim());
  if (getUseMock()) {
    await delay();
    const hit = stateOrders[String(orderID || '').trim()];
    return {
      ok: true,
      data: {
        code: '000000',
        message: '成功',
        transactionType: hit?.status || 'PAYMENT',
        transTime: hit?.transTime || '2026-12-28 16:15:00'
      }
    };
  }
  return requestApi(`${POS2_ROOT}/TaiwanPay/query/${oid}/${pid}`);
}

// ==================== OnePay ====================

/**
 * 11. GET /Surrounding/rest/pos2/OnePay/purchase
 */
export async function onePayPurchase(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    counterId: String(params.counterId || '').trim(),
    posId: String(params.posId || '').trim(),
    posDateTime: String(params.posDateTime || '').trim(),
    productName: String(params.productName || '比漾商品').trim(),
    amount: String(Number(params.amount) || 0),
    oneTimeKey: String(params.oneTimeKey || '').trim(),
    orderId: String(params.orderId || '').trim(),
    moPayType: String(params.moPayType || 'OnePay').trim()
  };
  if (getUseMock()) {
    await delay();
    stateOrders[payload.orderId] = {
      channel: 'OnePay',
      orderId: payload.orderId,
      center: payload.center,
      counterId: payload.counterId,
      posId: payload.posId,
      amount: Number(payload.amount),
      status: 'APPROVED',
      transactionId: `OP_TX_${Date.now()}`,
      transTime: payload.posDateTime
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }
  const qs = new URLSearchParams(payload);
  return requestApi(`${POS2_ROOT}/OnePay/purchase?${qs.toString()}`);
}

/**
 * 12. GET /Surrounding/rest/pos2/OnePay/refund/{center}/{invoiceNo}/{orderId}/{newOrderId}/{posId}/{posDateTime}
 */
export async function onePayRefund(params = {}) {
  const c = encodeURIComponent(String(params.center || '').trim());
  const inv = encodeURIComponent(String(params.invoiceNo || '').trim());
  const oid = encodeURIComponent(String(params.orderId || '').trim());
  const noid = encodeURIComponent(String(params.newOrderId || '').trim());
  const pid = encodeURIComponent(String(params.posId || '').trim());
  const dt = encodeURIComponent(String(params.posDateTime || '').trim());
  if (getUseMock()) {
    await delay();
    const key = String(params.orderId || '').trim();
    if (!stateOrders[key]) {
      return { ok: true, data: { code: '404', message: '訂單不存在' } };
    }
    stateOrders[key] = {
      ...stateOrders[key],
      status: 'REFUNDED',
      invoiceNo: String(params.invoiceNo || '').trim()
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }
  return requestApi(`${POS2_ROOT}/OnePay/refund/${c}/${inv}/${oid}/${noid}/${pid}/${dt}`);
}

/**
 * 13. GET /Surrounding/rest/pos2/OnePay/query
 */
export async function onePayQuery(params = {}) {
  const payload = {
    center: String(params.center || '').trim(),
    posID: String(params.posID || '').trim(),
    posDateTime: String(params.posDateTime || '').trim(),
    oneTimeKey: String(params.oneTimeKey || '').trim(),
    orderID: String(params.orderID || '').trim(),
    tradeType: String(params.tradeType || 'PAYMENT').trim()
  };
  if (getUseMock()) {
    await delay();
    const hit = stateOrders[payload.orderID];
    return {
      ok: true,
      data: {
        code: '0',
        message: '成功',
        transTime: hit?.transTime || '2026-12-28 16:20:00'
      }
    };
  }
  const qs = new URLSearchParams(payload);
  return requestApi(`${POS2_ROOT}/OnePay/query?${qs.toString()}`);
}

// ==================== POS2 Transaction ====================

/**
 * 14. GET /Surrounding/rest/pos2/Transaction/validate/{invoiceNo}/{randomNo}
 */
export async function pos2TransactionValidate(invoiceNo, randomNo) {
  const inv = encodeURIComponent(String(invoiceNo || '').trim());
  const rnd = encodeURIComponent(String(randomNo || '').trim());
  if (getUseMock()) {
    await delay();
    const hit = mockPos2ValidateRecords[String(invoiceNo || '').trim()];
    if (!hit) {
      return {
        ok: true,
        data: {
          code: '404',
          message: 'erp_not_found',
          invoiceNo: String(invoiceNo || '').trim(),
          randomNo: String(randomNo || '').trim()
        }
      };
    }
    return { ok: true, data: { ...hit, randomNo: String(randomNo || '').trim() } };
  }
  return requestApi(`${POS2_ROOT}/Transaction/validate/${inv}/${rnd}`);
}

/**
 * 15. POST /Surrounding/rest/pos2/Transaction/upload
 */
export async function pos2TransactionUpload(records = [], authorization = '') {
  const list = Array.isArray(records) ? records : [];
  const auth = String(authorization || '').trim();
  if (getUseMock()) {
    await delay();
    if (!auth) {
      return {
        ok: false,
        status: 417,
        code: '417',
        message: 'User not authenticated',
        raw: { code: '417', message: 'User not authenticated' }
      };
    }
    const entry = {
      channel: 'POS2',
      count: list.length,
      authMasked: auth.slice(0, 18) + (auth.length > 18 ? '...' : ''),
      records: list.map((r) => ({ ...r }))
    };
    statePos2UploadedBatches = [entry, ...statePos2UploadedBatches];
    return { ok: true, data: { code: '0', message: 'finished', count: list.length } };
  }
  const headers = { 'Content-Type': 'application/json;charset=utf-8' };
  if (auth) headers.Authorization = auth;
  return requestApi(`${POS2_ROOT}/Transaction/upload`, {
    method: 'POST',
    headers,
    body: JSON.stringify(list)
  });
}

// ==================== SPOS Transaction ====================

/**
 * 16. POST /Surrounding/rest/spos/Transaction/upload
 */
export async function sposTransactionUpload(records = [], authorization = '') {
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
    const entry = {
      channel: 'SPOS',
      count: list.length,
      authMasked: auth.slice(0, 18) + (auth.length > 18 ? '...' : ''),
      records: list.map((r) => ({ ...r }))
    };
    stateSposUploadedBatches = [entry, ...stateSposUploadedBatches];
    return {
      ok: true,
      data: { code: 'finished', message: 'finished_message', count: list.length }
    };
  }
  const headers = { 'Content-Type': 'application/json;charset=utf-8' };
  if (auth) headers.authorization = auth;
  return requestApi(`${SPOS_TX_ROOT}/upload`, {
    method: 'POST',
    headers,
    body: JSON.stringify(list)
  });
}

// ==================== Snapshot & Defaults ====================

export function getDefaultPos2UploadJson() {
  return JSON.stringify(mockPos2UploadPayload, null, 2);
}

export function getDefaultSposUploadJson() {
  return JSON.stringify(mockSposUploadPayload, null, 2);
}

export function getMockPaymentSnapshot() {
  return Object.values(stateOrders).map((o) => ({ ...o }));
}

export function getMockUploadSnapshot() {
  return {
    pos2Batches: statePos2UploadedBatches.map((b) => ({ ...b })),
    sposBatches: stateSposUploadedBatches.map((b) => ({ ...b }))
  };
}