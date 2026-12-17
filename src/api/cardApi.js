import axios from 'axios';
import { mockCardItems } from './mock/cardMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_CARD_DASHBOARD_USE_MOCK';

// 不幫你補 /rest，直接以 VITE_CARD_API_BASE 或 /Card 為基底
export const cardClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_CARD_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

cardClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'Card API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[cardClient] Session 驗證失敗或無權限:', status);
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

// 1. POST /Card/getCard — 取得卡片點數設定清單
export async function getCard(payload = {}, params = {}) {
  const { sidx = 'sort_order', sord = 'ASC' } = { ...payload, ...params };
  if (getUseMock()) {
    await delay();
    const dir = String(sord).toUpperCase() === 'DESC' ? -1 : 1;
    const sorted = cloneData(mockCardItems).sort((a, b) => {
      const av = a[sidx] ?? '';
      const bv = b[sidx] ?? '';
      if (typeof av === 'number' && typeof bv === 'number') {
        return (av - bv) * dir;
      }
      return String(av).localeCompare(String(bv)) * dir;
    });
    return {
      Success: 'Y',
      rows: sorted.map((item) => ({
        card_id: item.card_id,
        sno: item.sno,
        card_name: item.card_name,
      })),
    };
  }
  const res = await cardClient.post(
    'Card/getCard',
    { sidx, sord },
    { params: { sidx, sord } }
  );
  return res.data;
}

// 2. POST /Card/getCardByID — 依卡片代號與序號取得卡片點數設定詳情
export async function getCardByID(payload = {}) {
  const { card_id = '', sno = '' } = payload;
  if (getUseMock()) {
    await delay();
    const found =
      mockCardItems.find((item) => item.card_id === card_id && item.sno === sno) ||
      mockCardItems.find((item) => item.card_id === card_id || item.sno === sno) ||
      mockCardItems[0] ||
      {};
    return {
      Success: 'Y',
      ...cloneData(found),
    };
  }
  const res = await cardClient.post('Card/getCardByID', {
    card_id,
    sno,
  });
  return res.data;
}

// 3. POST /Card/saveCard — 儲存或更新卡片點數設定
export async function saveCard(payload = {}) {
  if (getUseMock()) {
    await delay();
    const idx = mockCardItems.findIndex(
      (item) => item.card_id === payload.card_id && item.sno === payload.sno
    );
    const normalized = {
      ...payload,
      access_id: 'MOCK_USER',
      access_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
    };
    if (idx >= 0) {
      mockCardItems[idx] = { ...mockCardItems[idx], ...normalized };
    } else {
      mockCardItems.push(normalized);
    }
    return {
      Success: 'Y',
      Message: `[Mock] 卡片點數設定（${payload.card_id} / ${payload.sno}）已儲存`,
    };
  }
  const res = await cardClient.post('Card/saveCard', payload);
  return res.data;
}