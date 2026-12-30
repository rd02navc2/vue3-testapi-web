// src/api/marketplaceSyncApi.js
import { mockMarketplaceSyncSnapshot } from './mock/marketplaceSyncMockData.js';

const MOCK_STORAGE_KEY = 'permission_marketplace_sync_use_mock';

const MOMO_ORDER_ROOT = '/Permission/rest/syncMomoOrder';
const MOMO_RETURN_ROOT = '/Permission/rest/syncMomoReturn';
const PCHOME_ORDER_ROOT = '/Permission/rest/syncPChomeOrder';
const PCHOME_RETURN_ROOT = '/Permission/rest/syncPChomeReturn';
const RAKUTEN_INV_ROOT = '/Permission/rest/syncRakutenInv';
const RAKUTEN_ORDER_ROOT = '/Permission/rest/syncRakutenOrder';
const RAKUTEN_RETURN_ROOT = '/Permission/rest/syncRakutenReturn';

let stateSnapshot = mockMarketplaceSyncSnapshot.map((item) => ({ ...item }));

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

function updateSnapshot(platform, group, endpoint, windowText, targetTables, detail) {
  const idx = stateSnapshot.findIndex(
    (item) => item.group === group && item.endpoint === endpoint
  );
  const nextRow = {
    id: `MS_${Date.now().toString().slice(-6)}`,
    platform,
    group,
    endpoint,
    window: windowText,
    targetTables,
    status: 'SUCCESS',
    detail
  };
  if (idx >= 0) {
    stateSnapshot[idx] = nextRow;
  } else {
    stateSnapshot.unshift(nextRow);
  }
}

async function requestSync(url) {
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
    message: rawText || 'OK (200)',
    raw: rawText
  };
}

// ==================== momo (2 支) ====================

/** 1. GET /Permission/rest/syncMomoOrder/syncMomoOrder */
export async function syncMomoOrder() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'momo',
      'SyncMomoOrder',
      '/syncMomoOrder',
      '近 2 天 / 未結案回補 15 天',
      'momo_Order_Master, momo_Order_Detail_*',
      'Momo 訂單資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'Momo 訂單資料同步完成 (Mock)' };
  }
  return requestSync(`${MOMO_ORDER_ROOT}/syncMomoOrder`);
}

/** 2. GET /Permission/rest/syncMomoReturn/syncMomoReturn */
export async function syncMomoReturn() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'momo',
      'SyncMomoReturn',
      '/syncMomoReturn',
      '近 2 天 / 物流回收中回補',
      'momo_Return_Detail',
      'Momo 退貨資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'Momo 退貨資料同步完成 (Mock)' };
  }
  return requestSync(`${MOMO_RETURN_ROOT}/syncMomoReturn`);
}

// ==================== PChome (2 支) ====================

/** 3. GET /Permission/rest/syncPChomeOrder/syncPChomeOrder */
export async function syncPChomeOrder() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'PChome',
      'SyncPChomeOrder',
      '/syncPChomeOrder',
      '近 2 天 / 未結案回補',
      'PChome_Order_Master, PChome_Order_Detail_*',
      'PChome 訂單資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'PChome 訂單資料同步完成 (Mock)' };
  }
  return requestSync(`${PCHOME_ORDER_ROOT}/syncPChomeOrder`);
}

/** 4. GET /Permission/rest/syncPChomeReturn/syncPChomeReturn */
export async function syncPChomeReturn() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'PChome',
      'SyncPChomeReturn',
      '/syncPChomeReturn',
      '近 2 天 / 未結案回補',
      'PChome_Return_Detail',
      'PChome 退貨資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: 'PChome 退貨資料同步完成 (Mock)' };
  }
  return requestSync(`${PCHOME_RETURN_ROOT}/syncPChomeReturn`);
}

// ==================== Rakuten (3 支) ====================

/** 5. GET /Permission/rest/syncRakutenInv/syncRakutenInv */
export async function syncRakutenInv() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'Rakuten',
      'SyncRakutenInv',
      '/syncRakutenInv',
      '即時庫存全量',
      'SupplyChainDB.Rakuten_Product_Main, Spec_Dimension_All',
      '樂天庫存資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: '樂天庫存資料同步完成 (Mock)' };
  }
  return requestSync(`${RAKUTEN_INV_ROOT}/syncRakutenInv`);
}

/** 6. GET /Permission/rest/syncRakutenOrder/syncRakutenOrder */
export async function syncRakutenOrder() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'Rakuten',
      'SyncRakutenOrder',
      '/syncRakutenOrder',
      '近 2 天 (UTC 轉換)',
      'Rakuten_Order_Master, Rakuten_Order_Detail_*',
      '樂天市場訂單資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: '樂天市場訂單資料同步完成 (Mock)' };
  }
  return requestSync(`${RAKUTEN_ORDER_ROOT}/syncRakutenOrder`);
}

/** 7. GET /Permission/rest/syncRakutenReturn/syncRakutenReturn */
export async function syncRakutenReturn() {
  if (getUseMock()) {
    await delay();
    updateSnapshot(
      'Rakuten',
      'SyncRakutenReturn',
      '/syncRakutenReturn',
      '5 種狀態列舉 + 未結案回補',
      'Rakuten_Return_Detail',
      '樂天市場退貨資料同步完成 (Mock)'
    );
    return { ok: true, status: 200, message: '樂天市場退貨資料同步完成 (Mock)' };
  }
  return requestSync(`${RAKUTEN_RETURN_ROOT}/syncRakutenReturn`);
}

export function getMockMarketplaceSyncSnapshot() {
  return stateSnapshot.map((item) => ({ ...item }));
}