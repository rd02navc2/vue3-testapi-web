import { mockUploadRows, buildMockExcelRows } from './mock/productUploadMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_PRODUCT_USE_MOCK';
const DEFAULT_USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const BASE_URL = (import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/').replace(/\/?$/, '/');

let localChangeQueue = structuredClone(mockUploadRows);

export function getUploadUseMock() {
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

export function setUploadUseMock(enabled) {
  const value = Boolean(enabled);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(MOCK_STORAGE_KEY, String(value));
  }
  return value;
}

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

export function getInitialMockChangeList() {
  return structuredClone(localChangeQueue);
}

export function resetMockChangeList() {
  localChangeQueue = structuredClone(mockUploadRows);
  return structuredClone(localChangeQueue);
}

/**
 * 對應 ProductUploadController.uploadExcel
 * 回傳 { Success: 'Y'|'N', FileName, total, rows: [...] }
 */
export async function uploadPriceExcel({ file, c_no = 'C001' }) {
  if (!file) {
    return { Success: 'N', ErrorMessage: '請選擇要上傳的 Excel 檔案' };
  }

  if (getUploadUseMock()) {
    await delay(280);
    const rows = buildMockExcelRows(file.name);
    return {
      Success: 'Y',
      FileName: file.name,
      c_no,
      total: rows.length,
      rows,
    };
  }

  const formData = new FormData();
  formData.append('c_no', c_no);
  formData.append('file', file);

  const res = await fetch(`${BASE_URL}ProductUpload/uploadExcel`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  return res.json();
}

/**
 * 對應 ProductUploadController.changePrice / changePrice_PChome
 * payload: { channel: 'standard' | 'pchome', change_price: [{ ProductId, MarketPrice, SalePrice, CostPrice }] }
 */
export async function submitPriceChange({ channel = 'standard', change_price = [] }) {
  if (!Array.isArray(change_price) || change_price.length === 0) {
    return { Success: 'N', ErrorMessage: '請至少提供一筆變價資料' };
  }

  if (getUploadUseMock()) {
    await delay(300);
    for (const item of change_price) {
      if (!item.ProductId || String(item.ProductId).trim() === '') {
        return { Success: 'N', ErrorMessage: 'ProductId 不得為空' };
      }
      const market = Number(item.MarketPrice);
      const sale = Number(item.SalePrice);
      const cost = Number(item.CostPrice);
      if ([market, sale, cost].some((n) => Number.isNaN(n) || n < 0)) {
        return { Success: 'N', ErrorMessage: `${item.ProductId} 價格欄位必須為有效非負數字` };
      }

      const idx = localChangeQueue.findIndex((r) => r.ProductId === item.ProductId);
      const updatedRow = {
        ProductId: item.ProductId,
        ProductName: idx >= 0 ? localChangeQueue[idx].ProductName : `商品 ${item.ProductId}`,
        MarketPrice: market,
        SalePrice: sale,
        CostPrice: cost,
        status_id: '00',
      };
      if (idx >= 0) {
        localChangeQueue[idx] = updatedRow;
      } else {
        localChangeQueue.unshift(updatedRow);
      }
    }
    return { Success: 'Y' };
  }

  const endpoint = channel === 'pchome' ? 'ProductUpload/changePrice_PChome' : 'ProductUpload/changePrice';
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ change_price }),
  });
  return res.json();
}