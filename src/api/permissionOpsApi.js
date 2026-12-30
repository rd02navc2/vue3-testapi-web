// src/api/permissionOpsApi.js
import { mockPermissionOpsSnapshot } from './mock/permissionOpsMockData.js';

const MOCK_STORAGE_KEY = 'permission_ops_dashboard_use_mock';

const CHECK_BUDGET_ROOT = '/Permission/rest/checkBudgetDone';
const INFORM_ASSET_ROOT = '/Permission/rest/informAsset';
const MAIL_TASK_ROOT = '/Permission/rest/mailTask';
const SYNC_AD_ROOT = '/Permission/rest/syncAD';
const BROADCAST_OFF_ROOT = '/Permission/rest/broadcastOff';

let snapshotState = mockPermissionOpsSnapshot.map((item) => ({ ...item }));

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setUseMock(flag) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(flag)));
}

export function getPermissionOpsSnapshot() {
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

async function requestApi(url, method = 'GET') {
  const response = await fetch(url, {
    method,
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

// ==================== CheckBudgetDoneController (2 支) ====================

/** 1. GET /Permission/rest/checkBudgetDone/checkBudgetDone */
export async function checkBudgetDone() {
  const endpoint = `${CHECK_BUDGET_ROOT}/checkBudgetDone`;
  if (getUseMock()) {
    await delay();
    const msg = '月底預算匯入櫃位檢核完成，已寫入 schedule_email (Mock)';
    updateSnapshot('CheckBudgetDoneController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestApi(endpoint, 'GET');
  updateSnapshot('CheckBudgetDoneController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

/** 2. POST /Permission/rest/checkBudgetDone/sync */
export async function syncBudgetSchedule() {
  const endpoint = `${CHECK_BUDGET_ROOT}/sync`;
  if (getUseMock()) {
    await delay();
    const msg = '預算排程狀態與月底天數條件檢核完成 (Mock)';
    updateSnapshot('CheckBudgetDoneController', 'POST', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestApi(endpoint, 'POST');
  updateSnapshot('CheckBudgetDoneController', 'POST', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

// ==================== InformAssetController (1 支) ====================

/** 3. GET /Permission/rest/informAsset/informAsset */
export async function informAsset() {
  const endpoint = `${INFORM_ASSET_ROOT}/informAsset`;
  if (getUseMock()) {
    await delay();
    const msg = '資產盤點未確認人員與主管信箱彙整完成，已建立提醒信件 (Mock)';
    updateSnapshot('InformAssetController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestApi(endpoint, 'GET');
  updateSnapshot('InformAssetController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

// ==================== MailTaskController (1 支) ====================

/** 4. GET /Permission/rest/mailTask/checkMail */
export async function checkMail() {
  const endpoint = `${MAIL_TASK_ROOT}/checkMail`;
  if (getUseMock()) {
    await delay();
    const msg = '已掃描 status=0 待發送郵件並更新狀態為 1 (Mock)';
    updateSnapshot('MailTaskController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestApi(endpoint, 'GET');
  updateSnapshot('MailTaskController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

// ==================== SyncADController (1 支) ====================

/** 5. GET /Permission/rest/syncAD/syncAD */
export async function syncAD() {
  const endpoint = `${SYNC_AD_ROOT}/syncAD`;
  if (getUseMock()) {
    await delay();
    const msg = 'AD 使用者清單同步至 AD_USER_TEMP 與 AD_USER 完成 (Mock)';
    updateSnapshot('SyncADController', 'GET', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestApi(endpoint, 'GET');
  updateSnapshot('SyncADController', 'GET', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}

// ==================== BroadcastOffController (1 支) ====================

/** 6. POST /Permission/rest/broadcastOff/broadcastOff */
export async function broadcastOff() {
  const endpoint = `${BROADCAST_OFF_ROOT}/broadcastOff`;
  if (getUseMock()) {
    await delay();
    const msg = '館內廣播（BroadcastOff）作業執行完成 (Mock)';
    updateSnapshot('BroadcastOffController', 'POST', endpoint, 'SUCCESS', msg);
    return { ok: true, status: 200, message: msg };
  }
  const res = await requestApi(endpoint, 'POST');
  updateSnapshot('BroadcastOffController', 'POST', endpoint, res.ok ? 'SUCCESS' : 'ERROR', res.message);
  return res;
}