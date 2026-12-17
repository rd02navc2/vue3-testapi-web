import axios from 'axios';
import { mockSupplierList } from './mock/supplierMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_SUPPLIER_USE_MOCK';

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
      '供應商 API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[bossReportClient] Session 驗證失敗或無權限:', status);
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

function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sortSuppliers(list, sidx = 'c_no', sord = 'ASC') {
  const dir = String(sord || 'ASC').toUpperCase() === 'DESC' ? -1 : 1;
  return [...list].sort((a, b) => {
    const va = a[sidx] ?? '';
    const vb = b[sidx] ?? '';
    return String(va).localeCompare(String(vb), 'zh-Hant') * dir;
  });
}

/**
 * 1. 取得供應商列表 (Supplier/getSupplier)
 */
export async function fetchSuppliers(params = {}) {
  const { SearchID = '', sidx = 'c_no', sord = 'ASC', page = 1, rows = 20 } = params;

  if (getUseMock()) {
    await delay(220);
    const kw = String(SearchID || '').trim().toLowerCase();
    const filtered = kw
      ? mockSupplierList.filter(
          (item) =>
            String(item.c_no || '').toLowerCase().includes(kw) ||
            String(item.c_name || '').toLowerCase().includes(kw)
        )
      : mockSupplierList;
    return {
      Success: 'Y',
      rows: sortSuppliers(structuredClone(filtered), sidx, sord),
    };
  }

  const res = await bossReportClient.post(
    'Supplier/getSupplier',
    { SearchID, sidx, sord },
    { params: { page, rows, sidx, sord } }
  );
  return res.data;
}

/**
 * 2. 依 ID 取得供應商明細 (Supplier/getSupplierByID2)
 */
export async function fetchSupplierById(cNo) {
  if (getUseMock()) {
    await delay(180);
    const found = mockSupplierList.find((item) => item.c_no === cNo);
    if (!found) {
      return {
        Success: 'N',
        ErrorMessage: `找不到此供應商代號: ${cNo}`,
      };
    }
    return {
      Success: 'Y',
      ...structuredClone(found),
    };
  }

  const res = await bossReportClient.post('Supplier/getSupplierByID2', { c_no: cNo });
  return res.data;
}

/**
 * 3. 新增或更新供應商資料 (Supplier/saveSupplier)
 * status: 'I' (新增) | 'U' (更新)
 */
export async function saveSupplier(payload) {
  if (getUseMock()) {
    await delay(260);
    const mode = payload.status || 'I';
    const idx = mockSupplierList.findIndex((item) => item.c_no === payload.c_no);

    if (mode === 'U' || idx !== -1) {
      const targetIdx = idx !== -1 ? idx : 0;
      mockSupplierList[targetIdx] = {
        ...mockSupplierList[targetIdx],
        c_no: payload.c_no,
        c_name: payload.c_name,
        c_tel1: payload.c_tel1 || '',
        c_tel2: payload.c_tel2 || '',
        c_address: payload.c_address || '',
        c_email: payload.c_email || '',
      };
    } else {
      mockSupplierList.unshift({
        c_no: payload.c_no,
        c_name: payload.c_name,
        c_tel1: payload.c_tel1 || '',
        c_tel2: payload.c_tel2 || '',
        c_address: payload.c_address || '',
        c_email: payload.c_email || '',
      });
    }

    return {
      Success: 'Y',
    };
  }

  const res = await bossReportClient.post('Supplier/saveSupplier', payload);
  return res.data;
}

/**
 * 4. 刪除供應商資料 (Supplier/deleteSupplier)
 */
export async function deleteSupplier(cNo) {
  if (getUseMock()) {
    await delay(220);
    const idx = mockSupplierList.findIndex((item) => item.c_no === cNo);
    if (idx !== -1) {
      mockSupplierList.splice(idx, 1);
    }
    return {
      Success: 'Y',
    };
  }

  const res = await bossReportClient.post('Supplier/deleteSupplier', { c_no: cNo });
  return res.data;
}