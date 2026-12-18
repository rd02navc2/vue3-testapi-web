import axios from 'axios';
import {
  mockProductRankRows,
  mockMemberListRows,
  mockDeptListRows,
  mockCounterListRows,
  mockDeptTransactionRows,
  mockMemberBuyRows,
  mockMemberAgeBuyRows,
  mockContractListRows,
  mock0KeyDetailRows,
  mockContractDetail,
} from './mock/catchMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_CATCH_DASHBOARD_USE_MOCK';

// 不幫你補 /rest，直接以 VITE_CATCH_API_BASE 或 /Catch 為基底
export const catchClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_CATCH_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

catchClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.Message ||
      error.response?.data?.Msg ||
      error.response?.data?.message ||
      error.message ||
      'Catch API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[catchClient] Session 驗證失敗或無權限:', status);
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

// 1. POST /Catch/getProductRank — 取得產品排行
export async function getProductRank(payload = {}, paging = {}) {
  const { page = 1, rows = 10 } = paging;
  if (getUseMock()) {
    await delay();
    const list = cloneData(mockProductRankRows);
    const totalRecords = list.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * rows;
    return {
      Success: 'Y',
      page: safePage,
      total: totalPages,
      records: totalRecords,
      rows: list.slice(start, start + rows),
    };
  }
  const res = await catchClient.post('Catch/getProductRank', payload, {
    params: { page, rows },
  });
  return res.data;
}

// 2. POST /Catch/getMemberList — 取得會員清單
export async function getMemberList(payload = {}, paging = {}) {
  const { page = 1, rows = 10 } = paging;
  if (getUseMock()) {
    await delay();
    const list = cloneData(mockMemberListRows);
    const totalRecords = list.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * rows;
    return {
      Success: 'Y',
      page: safePage,
      total: totalPages,
      records: totalRecords,
      rows: list.slice(start, start + rows),
    };
  }
  const res = await catchClient.post('Catch/getMemberList', payload, {
    params: { page, rows },
  });
  return res.data;
}

// 3. POST /Catch/getDeptList — 取得部門清單
export async function getDeptList(payload = {}) {
  const { sidx = 'oba01', sord = 'ASC' } = payload;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: cloneData(mockDeptListRows),
    };
  }
  const res = await catchClient.post('Catch/getDeptList', { sidx, sord });
  return res.data;
}

// 4. POST /Catch/getCounterList — 取得櫃位清單
export async function getCounterList(payload = {}) {
  const { search_key = '', sidx = 'lnt09', sord = 'ASC' } = payload;
  if (getUseMock()) {
    await delay();
    const filtered = search_key
      ? mockCounterListRows.filter(
          (r) =>
            String(r.lnt06 || '').includes(search_key) ||
            String(r.tqa02 || '').includes(search_key)
        )
      : mockCounterListRows;
    return {
      Success: 'Y',
      rows: cloneData(filtered),
    };
  }
  const res = await catchClient.post('Catch/getCounterList', {
    search_key,
    sidx,
    sord,
  });
  return res.data;
}

// 5. POST /Catch/getDeptTransaction — 取得部門交易資訊
export async function getDeptTransaction(payload = {}) {
  const {
    sale_s_date = '',
    sale_e_date = '',
    sidx = 'tc_psa04',
    sord = 'ASC',
  } = payload;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: cloneData(mockDeptTransactionRows),
    };
  }
  const res = await catchClient.post('Catch/getDeptTransaction', {
    sale_s_date,
    sale_e_date,
    sidx,
    sord,
  });
  return res.data;
}

// 6. POST /Catch/getMemberBuy — 取得會員購買記錄
export async function getMemberBuy(payload = {}) {
  const {
    sale_s_date = '',
    sale_e_date = '',
    sex_type = '',
    age_level = '',
    search_city = '',
    sidx = '',
    sord = '',
  } = payload;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: cloneData(mockMemberBuyRows),
    };
  }
  const res = await catchClient.post('Catch/getMemberBuy', {
    sale_s_date,
    sale_e_date,
    sex_type,
    age_level,
    search_city,
    sidx,
    sord,
  });
  return res.data;
}

// 7. POST /Catch/getMemberAgeBuy — 取得會員年齡層購買分析
export async function getMemberAgeBuy(payload = {}) {
  const {
    sale_s_date = '',
    sale_e_date = '',
    search_type = '',
    search_counterid = '',
    sex_type = '',
    search_city = '',
    sidx = '',
    sord = '',
  } = payload;
  if (getUseMock()) {
    await delay();
    const rows = cloneData(mockMemberAgeBuyRows);
    return {
      Success: 'Y',
      rows,
      list0: rows.map((r) => r.age_level),
      list1: rows.map((r) => r.tc_psa08),
    };
  }
  const res = await catchClient.post('Catch/getMemberAgeBuy', {
    sale_s_date,
    sale_e_date,
    search_type,
    search_counterid,
    sex_type,
    search_city,
    sidx,
    sord,
  });
  return res.data;
}

// 8. POST /Catch/getContractList — 取得合約清單
export async function getContractList(payload = {}, paging = {}) {
  const { page = 1, rows = 10 } = paging;
  if (getUseMock()) {
    await delay();
    const key = String(payload.search_key || '').trim().toUpperCase();
    const filtered = key
      ? mockContractListRows.filter(
          (r) =>
            String(r.lnt01 || '').toUpperCase().includes(key) ||
            String(r.lnt04 || '').toUpperCase().includes(key) ||
            String(r.lne06 || '').toUpperCase().includes(key)
        )
      : mockContractListRows;
    const list = cloneData(filtered);
    const totalRecords = list.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * rows;
    return {
      Success: 'Y',
      page: safePage,
      total: totalPages,
      records: totalRecords,
      rows: list.slice(start, start + rows),
    };
  }
  const res = await catchClient.post('Catch/getContractList', payload, {
    params: { page, rows },
  });
  return res.data;
}

// 9. POST /Catch/get0KeyDetail — 取得零關鍵字明細
export async function get0KeyDetail(payload = {}) {
  const { tc_lnd01 = '' } = payload;
  if (getUseMock()) {
    await delay();
    const filtered = tc_lnd01
      ? mock0KeyDetailRows.filter((r) => r.tc_lnd01 === tc_lnd01)
      : mock0KeyDetailRows;
    return {
      Success: 'Y',
      rows: cloneData(filtered.length ? filtered : mock0KeyDetailRows),
    };
  }
  const res = await catchClient.post('/get0KeyDetail', { tc_lnd01 });
  return res.data;
}

// 10. POST /Catch/getContractDetail — 取得合約明細資料
export async function getContractDetail(payload = {}) {
  const { lnt01 = '' } = payload;
  if (getUseMock()) {
    await delay();
    const found = mockContractListRows.find((r) => r.lnt01 === lnt01);
    return {
      Success: 'Y',
      ...cloneData(mockContractDetail),
      lnt01: lnt01 || mockContractDetail.lnt01,
      lnt04: found?.lnt04 || mockContractDetail.lnt04,
      lne06: found?.lne06 || mockContractDetail.lne06,
      lnt06: found?.lnt06 || mockContractDetail.lnt06,
      tqa02: found?.tqa02 || mockContractDetail.tqa02,
    };
  }
  const res = await catchClient.post('Catch/getContractDetail', { lnt01 });
  return res.data;
}

// 11. POST /Catch/getContractListByCNO — 依合約/廠商編號取得合約清單
export async function getContractListByCNO(payload = {}) {
  const { lnt04 = '', lnt06 = '', lnt09 = '' } = payload;
  if (getUseMock()) {
    await delay();
    const filtered = mockContractListRows.filter((r) => {
      if (lnt04 && r.lnt04 !== lnt04) return false;
      if (lnt06 && r.lnt06 !== lnt06) return false;
      if (lnt09 && r.lnt09 !== lnt09) return false;
      return true;
    });
    return {
      Success: 'Y',
      rows: cloneData(filtered.length ? filtered : mockContractListRows),
    };
  }
  const res = await catchClient.post('Catch/getContractListByCNO', {
    lnt04,
    lnt06,
    lnt09,
  });
  return res.data;
}