import axios from 'axios';
import {
  mockShippingSuppliers,
  mockShippingOrders,
  mockPickList,
} from './mock/shippingMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_SHIPPING_USE_MOCK';

export const bossReportClient = axios.create({
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

bossReportClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[bossReportClient] 登入狀態失效或權限不足:', status);
    }

    return Promise.reject(new Error(message));
  }
);

// 取得目前是否啟用 Mock（優先讀 localStorage，其次讀 .env，預設 true）
export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK !== undefined) {
    return String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
  }
  return true;
}

// 設定 Mock 開關狀態
export function setUseMock(enabled) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(enabled)));
}

function delay(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 解析後端回傳的 <select><option value="...">...</option></select> HTML 字串
function parseSupplierSelectHtml(htmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, 'text/html');
  const options = Array.from(doc.querySelectorAll('option'));
  return options
    .map((opt) => ({
      value: opt.getAttribute('value') || '',
      label: (opt.textContent || '').trim(),
    }))
    .filter((item) => item.value && item.value !== 'choice');
}

/**
 * 1. 取得物流商清單 (Shipping/getShippingSupplier)
 * @param {string} platform - 'Yahoo' | 'Rakuten' | 'PChome' | 'momo'
 */
export async function fetchShippingSuppliers(platform) {
  if (getUseMock()) {
    await delay(180);
    const list = mockShippingSuppliers[platform] || mockShippingSuppliers.default;
    return list.map((item) => ({
      value: item.code,
      label: `${item.code} ${item.name}`,
    }));
  }

  const res = await bossReportClient.post(
    'Shipping/getShippingSupplier',
    { platform },
    { responseType: 'text' }
  );
  const htmlText = typeof res.data === 'string' ? res.data : String(res.data || '');
  return parseSupplierSelectHtml(htmlText);
}

/**
 * 2. 查詢出貨訂單清單 (Shipping/getShipping)
 * @param {{ platform: string, sale_s_date: string, sale_e_date: string }} params
 */
export async function fetchShippingOrders(params) {
  if (getUseMock()) {
    await delay(280);
    const filtered = mockShippingOrders.filter((row) => {
      if (!params.platform || params.platform === 'ALL') return true;
      return row.platform === params.platform;
    });
    return {
      Success: 'Y',
      rows: structuredClone(filtered),
    };
  }

  const res = await bossReportClient.post('Shipping/getShipping', params);
  return res.data;
}

/**
 * 3. 批次確認出貨 (Shipping/confirm)
 * @param {Array<Object>} selectData
 */
export async function confirmShippingBatch(selectData) {
  if (getUseMock()) {
    await delay(350);
    const confirmedIds = new Set(
      selectData.map((item) => `${item.transaction_id}__${item.order_id}`)
    );
    for (let i = mockShippingOrders.length - 1; i >= 0; i--) {
      const key = `${mockShippingOrders[i].transaction_id}__${mockShippingOrders[i].order_id}`;
      if (confirmedIds.has(key)) {
        mockShippingOrders.splice(i, 1);
      }
    }
    return {
      Success: 'Y',
      confirmedCount: selectData.length,
    };
  }

  const res = await bossReportClient.post('Shipping/confirm', { select_data: selectData });
  return res.data;
}

/**
 * 4. 查詢撿貨清單 (Shipping/getShipping4Pick)
 * @param {{ sale_s_date: string, sale_e_date: string }} params
 */
export async function fetchShippingPickList(params) {
  if (getUseMock()) {
    await delay(260);
    return {
      Success: 'Y',
      rows: structuredClone(mockPickList),
    };
  }

  const res = await bossReportClient.post('Shipping/getShipping4Pick', params);
  return res.data;
}