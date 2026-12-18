import axios from 'axios';
import { mockUnlimitItems } from './mock/doorControlMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_DOOR_CONTROL_DASHBOARD_USE_MOCK';

// 不幫你補 /rest，直接以 VITE_DOOR_CONTROL_API_BASE 或 /DoorControl 為基底
export const doorControlClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_DOOR_CONTROL_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

doorControlClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'DoorControl API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[doorControlClient] Session 驗證失敗或無權限:', status);
    }

    return Promise.reject(new Error(message));
  }
);

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK !== undefined) {
    return String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
  }
  return true;
}

export function setUseMock(enabled) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(enabled)));
}

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneData(val) {
  return JSON.parse(JSON.stringify(val));
}

// 1. POST /DoorControl/getUnlimitData — 取得門禁解禁資料清單
export async function getUnlimitData(payload = {}) {
  const { card_id = '' } = payload;
  if (getUseMock()) {
    await delay();
    const key = String(card_id || '').trim().toLowerCase();
    const filtered = key
      ? mockUnlimitItems.filter(
          (item) =>
            String(item.user_id || '').toLowerCase().includes(key) ||
            String(item.user_name || '').toLowerCase().includes(key)
        )
      : mockUnlimitItems;
    return {
      Success: 'Y',
      rows: cloneData(filtered),
    };
  }
  const res = await doorControlClient.post('DoorControl/getUnlimitData', { card_id });
  return res.data;
}

// 2. POST /DoorControl/insertUnlimitData — 新增門禁解禁資料
export async function insertUnlimitData(payload = {}) {
  const { card_id = '', user_name = '' } = payload;
  if (getUseMock()) {
    await delay();
    const trimmedId = String(card_id || '').trim();
    if (!trimmedId) {
      return {
        Success: 'N',
        ErrorMessage: '請輸入卡號 (card_id)',
      };
    }
    const exists = mockUnlimitItems.some(
      (item) => String(item.user_id) === trimmedId
    );
    if (exists) {
      return {
        Success: 'N',
        ErrorMessage: `${trimmedId} 員工資料已存在`,
      };
    }
    mockUnlimitItems.push({
      user_id: trimmedId,
      user_name: String(user_name || '').trim() || `解禁人員_${trimmedId}`,
    });
    return {
      Success: 'Y',
      user_id: trimmedId,
      Message: `[Mock] 已新增門禁解禁資料：${trimmedId}`,
    };
  }
  const res = await doorControlClient.post('DoorControl/insertUnlimitData', {
    card_id,
    user_name,
  });
  return res.data;
}

// 3. POST /DoorControl/deleteUnlimitData — 刪除門禁解禁資料
export async function deleteUnlimitData(payload = {}) {
  const { card_id = '' } = payload;
  if (getUseMock()) {
    await delay();
    const trimmedId = String(card_id || '').trim();
    const idx = mockUnlimitItems.findIndex(
      (item) => String(item.user_id) === trimmedId
    );
    if (idx < 0) {
      return {
        Success: 'N',
        ErrorMessage: `${trimmedId} 員工資料不存在`,
      };
    }
    mockUnlimitItems.splice(idx, 1);
    return {
      Success: 'Y',
      user_id: trimmedId,
      Message: `[Mock] 已刪除門禁解禁資料：${trimmedId}`,
    };
  }
  const res = await doorControlClient.post('DoorControl/deleteUnlimitData', { card_id });
  return res.data;
}