// src/api/productApi.js
import { mockProductList, mockProductDetailMap, createMockProduct } from './mock/productMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_PRODUCT_USE_MOCK';
const DEFAULT_USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const BASE_URL = (import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/').replace(/\/?$/, '/');

let localProducts = structuredClone(mockProductList);

/**
 * 取得目前 Mock 開關狀態（支援 ?mock=1 / ?mock=0 即時覆寫，其次讀 localStorage，最後回退 .env）
 */
export function getUseMock() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const queryMock = params.get('mock');
    if (queryMock === '1' || queryMock === 'true') return true;
    if (queryMock === '0' || queryMock === 'false') return false;

    const saved = window.localStorage.getItem(MOCK_STORAGE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  }
  return DEFAULT_USE_MOCK;
}

/**
 * 設定並持久化 Mock 開關狀態
 */
export function setUseMock(enabled) {
  const value = Boolean(enabled);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(MOCK_STORAGE_KEY, String(value));
  }
  return value;
}

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

function calcCommissionRate(salePrice, costPrice) {
  const sale = Number(salePrice || 0);
  const cost = Number(costPrice || 0);
  if (sale <= 0) return 0;
  return Math.round(Math.round(((sale - cost) / sale) * 10000) / 100);
}

export async function fetchProducts({ platform = 'momo', key = '', status_id = '', page = 1, rows = 10 } = {}) {
  if (getUseMock()) {
    await delay(220);
    const keyword = key.trim().toLowerCase();

    const filtered = localProducts.filter((item) => {
      const matchPlatform = !platform || item.platform === platform;
      const matchStatus = status_id === '' || item.status_id === status_id;
      const matchKey =
        !keyword ||
        String(item.ProductId || '').toLowerCase().includes(keyword) ||
        String(item.CustomizedMainProductId || '').toLowerCase().includes(keyword) ||
        String(item.ProductName || '').toLowerCase().includes(keyword) ||
        String(item.c_name || '').toLowerCase().includes(keyword);
      return matchPlatform && matchStatus && matchKey;
    });

    const records = filtered.length;
    const total = Math.max(1, Math.ceil(records / rows));
    const safePage = Math.min(Math.max(1, page), total);
    const start = (safePage - 1) * rows;
    const pageRows = filtered.slice(start, start + rows).map((item) => ({
      ...item,
      CommissionRate: calcCommissionRate(item.SalePrice, item.CostPrice),
    }));

    return {
      Success: 'Y',
      page: safePage,
      total,
      records,
      rows: pageRows,
    };
  }

  const params = new URLSearchParams({ page: String(page), rows: String(rows) });
  const res = await fetch(`${BASE_URL}Product/getProduct?${params.toString()}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ platform, key, status_id }),
  });
  return res.json();
}

export async function fetchProductDetail({ c_no, CustomizedMainProductId }) {
  if (getUseMock()) {
    await delay(180);
    const key = `${c_no}::${CustomizedMainProductId}`;
    return (
      mockProductDetailMap[key] || {
        Success: 'Y',
        c_no,
        CustomizedMainProductId,
        ProductName: 'Mock 商品明細',
        Yahoo: 'N',
        Rakuten: 'N',
        PChome: 'N',
        momo: 'Y',
        momo_MarketPrice: 1280,
        momo_SalePrice: 990,
        momo_CostPrice: 680,
        momo_status_id: '0',
        brief_desc: '比漾廣場精選商品',
        detail_desc: '<p>Mock 商品詳細介紹內容</p>',
        SpecDimensionAll: [],
        ActivityCost: [],
        StoreCategory: [],
        momo_StoreCategory: ['M001'],
      }
    );
  }

  const res = await fetch(`${BASE_URL}Product/getProductById`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ c_no, CustomizedMainProductId }),
  });
  return res.json();
}

export async function submitProductAction({ action, select_data }) {
  if (getUseMock()) {
    await delay(300);
    try {
      for (const sel of select_data) {
        const idx = localProducts.findIndex(
          (p) => p.c_no === sel.c_no && p.CustomizedMainProductId === sel.CustomizedMainProductId
        );
        if (idx === -1) continue;

        const target = localProducts[idx];
        if (action === 'ApproveOn') {
          if (target.status_id !== '0' && target.status_id !== '00') {
            return {
              Success: 'N',
              ErrorMessage: `${sel.CustomizedMainProductId} 本筆資料不在審核狀態，無法核准上架`,
            };
          }
          target.status_id = '1';
          target.status_name = '已上架';
          if (!target.ProductId) {
            target.ProductId = `${sel.platform.slice(0, 2).toUpperCase()}${Date.now().toString().slice(-6)}`;
          }
        } else if (action === 'Off') {
          target.status_id = '2';
          target.status_name = '已下架';
        } else if (action === 'ReOn') {
          target.status_id = '1';
          target.status_name = '已上架';
        } else if (action === 'Delete') {
          if (target.status_id === '1') {
            return {
              Success: 'N',
              ErrorMessage: `${sel.CustomizedMainProductId} 本筆資料還在上架的狀態，不允許刪除`,
            };
          }
          localProducts.splice(idx, 1);
        }
        if (localProducts[idx]) {
          localProducts[idx].access_date = new Date().toISOString().replace('T', ' ').slice(0, 19);
        }
      }
      return { Success: 'Y' };
    } catch (err) {
      return { Success: 'N', ErrorMessage: err.message };
    }
  }

  const res = await fetch(`${BASE_URL}Product/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ action, select_data }),
  });
  return res.json();
}

export async function saveNewProduct(payload) {
  if (getUseMock()) {
    await delay(260);
    const created = createMockProduct(payload);
    localProducts.unshift(created);
    return { Success: 'Y' };
  }

  const res = await fetch(`${BASE_URL}Product/saveProduct`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function uploadProductImage({ file, c_no = 'C001' }) {
  if (getUseMock()) {
    await delay(200);
    if (file.size > 1048576) {
      return { Success: 'N', ErrorMessage: `${file.name} 圖檔超過 1M，無法上傳` };
    }
    return {
      Success: 'Y',
      ImageURL: 'http://localhost:5173/mock-images',
      CNO: c_no,
      FileName: '20261214120000123.jpg',
    };
  }

  const formData = new FormData();
  formData.append('c_no', c_no);
  formData.append('file', file);

  const res = await fetch(`${BASE_URL}Product/uploadImage`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  return res.json();
}

export function resetMockProducts() {
  localProducts = structuredClone(mockProductList);
}