// src/api/yahooSyncApi.js
import { mockYahooSyncSnapshot } from './mock/yahooSyncMockData.js';

const MOCK_STORAGE_KEY = 'yahoo_sync_dashboard_use_mock';

const SYNC_MAIN_2_YAHOO_ROOT = '/Permission/rest/syncMain2Yahoo';
const COMP_YAHOO_PRODUCT_ROOT = '/Permission/rest/compYahooProduct';
const SYNC_YAHOO_BASIC_ROOT = '/Permission/rest/syncYahooBasic';
const SYNC_YAHOO_NON_PAYMENT_ROOT = '/Permission/rest/syncYahooNonPayment';
const SYNC_YAHOO_ORDER_ROOT = '/Permission/rest/syncYahooOrder';
const SYNC_YAHOO_PRODUCT_ROOT = '/Permission/rest/syncYahooProduct';
const SYNC_YAHOO_RETURN_ROOT = '/Permission/rest/syncYahooReturn';
const SYNC_YAHOO_RETURN_AB_ROOT = '/Permission/rest/syncYahooReturnAb';

let snapshotState = mockYahooSyncSnapshot.map((item) => ({ ...item }));

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setUseMock(flag) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(flag)));
}

export function getYahooSyncSnapshot() {
  return snapshotState.map((item) => ({ ...item }));
}

function delay(ms = 240) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function updateSnapshot(controller, method, endpoint, status, detail) {
  const idx = snapshotState.findIndex(
    (item) => item.controller === controller && item.method === method && item.endpoint === endpoint
  );
  if (idx >= 0) {
    snapshotState[idx] = {
      ...snapshotState[idx],
      status,
      detail
    };
  }
}

async function requestGet(url) {
  const response = await fetch(url, {
    method: 'GET',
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
    message: rawText || `OK (${response.status})`,
    raw: rawText
  };
}

// ==================== 1. SyncMain2YahooController ====================

/** GET /Permission/rest/syncMain2Yahoo/syncMain2Yahoo */
export async function syncMain2Yahoo() {
  const endpoint = `${SYNC_MAIN_2_HOO_PATH()}`;
  if (getUseMock()) {
    await delay();
    const msg = '已讀取 Product_Main 並以 HmacSHA1 同步更新至 Yahoo (Mock)';
    updateSnapshot('SyncMain2YahooController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestGet(endpoint);
  updateSnapshot('SyncMain2YahooController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

function SYNC_MAIN_2_HOO_PATH() {
  return `${SYNC_MAIN_2_YAHOO_ROOT}/syncMain2Yahoo`;
}

// ==================== 2. CompYahooProductController ====================

/** GET /Permission/rest/compYahooProduct/compYahooProduct */
export async function compYahooProduct() {
  const endpoint = `${COMP_YAHOO_PRODUCT_ROOT}/compYahooProduct`;
  if (getUseMock()) {
    await delay();
    const msg = '已比對 Yahoo 分類與商品主檔並寫入 Product_Compare (Mock)';
    updateSnapshot('CompYahooProductController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestGet(endpoint);
  updateSnapshot('CompYahooProductController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

// ==================== 3. SyncYahooBasicController ====================

/** GET /Permission/rest/syncYahooBasic/syncYahooBasic */
export async function syncYahooBasic() {
  const endpoint = `${SYNC_YAHOO_BASIC_ROOT}/syncYahooBasic`;
  if (getUseMock()) {
    await delay();
    const msg = '已同步 ReturnReasonList 與 ProductAbnormalReasonList (Mock)';
    updateSnapshot('SyncYahooBasicController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestGet(endpoint);
  updateSnapshot('SyncYahooBasicController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

// ==================== 4. SyncYahooNonPaymentController ====================

/** GET /Permission/rest/syncYahooNonPayment/syncYahooNonPayment */
export async function syncYahooNonPayment() {
  const endpoint = `${SYNC_YAHOO_NON_PAYMENT_ROOT}/syncYahooNonPayment`;
  if (getUseMock()) {
    await delay();
    const msg = '已查詢 QueryNonPayment 並同步寫入 Non_Payment (Mock)';
    updateSnapshot('SyncYahooNonPaymentController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestGet(endpoint);
  updateSnapshot('SyncYahooNonPaymentController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

// ==================== 5. SyncYahooOrderController ====================

/** GET /Permission/rest/syncYahooOrder/syncYahooOrder */
export async function syncYahooOrder() {
  const endpoint = `${SYNC_YAHOO_ORDER_ROOT}/syncYahooOrder`;
  if (getUseMock()) {
    await delay();
    const msg = '已同步 Yahoo 訂單主檔、收件人、狀態明細與庫存 (Mock)';
    updateSnapshot('SyncYahooOrderController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestGet(endpoint);
  updateSnapshot('SyncYahooOrderController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

// ==================== 6. SyncYahooProductController ====================

/** GET /Permission/rest/syncYahooProduct/syncYahooProduct */
export async function syncYahooProduct() {
  const endpoint = `${SYNC_YAHOO_PRODUCT_ROOT}/syncYahooProduct`;
  if (getUseMock()) {
    await delay();
    const msg = '已同步 Yahoo 商品主檔、分類與規格資料至本地 (Mock)';
    updateSnapshot('SyncYahooProductController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestGet(endpoint);
  updateSnapshot('SyncYahooProductController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

// ==================== 7. SyncYahooReturnController ====================

/** GET /Permission/rest/syncYahooReturn/syncYahooReturn */
export async function syncYahooReturn() {
  const endpoint = `${SYNC_YAHOO_RETURN_ROOT}/syncYahooReturn`;
  if (getUseMock()) {
    await delay();
    const msg = '已同步指定區間 Yahoo 退貨主檔、異常明細與狀態 (Mock)';
    updateSnapshot('SyncYahooReturnController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestGet(endpoint);
  updateSnapshot('SyncYahooReturnController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

// ==================== 8. SyncYahooReturnAbController ====================

/** GET /Permission/rest/syncYahooReturnAb/syncYahooReturnAb */
export async function syncYahooReturnAb() {
  const endpoint = `${SYNC_YAHOO_RETURN_AB_ROOT}/syncYahooReturnAb`;
  if (getUseMock()) {
    await delay();
    const msg = '已同步指定區間 Yahoo 退貨異常清單與詳細資訊 (Mock)';
    updateSnapshot('SyncYahooReturnAbController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestGet(endpoint);
  updateSnapshot('SyncYahooReturnAbController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}