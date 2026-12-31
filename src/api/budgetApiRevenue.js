// src/api/budgetApi.js
import axios from 'axios';
import {
  buildMockAddOtherSale,
  buildMockAddReach100Counter,
  buildMockAddSaleUpdate,
  buildMockDelOtherSale,
  buildMockDelReach100Counter,
  buildMockDelSaleUpdate,
  buildMockGetAllOtherSale,
  buildMockGetReach100Counter,
  buildMockGetSaleUpdate,
} from './mock/budgetMockRevenue.js';

const MOCK_STORAGE_KEY = 'BEYOND_BUDGET_USE_MOCK';

export const budgetClient = axios.create({
  baseURL: import.meta.env.VITE_BUDGET_API_BASE || '/Revenue/rest',
  timeout: 30000,
  withCredentials: true,
  headers: {
    Accept: 'application/json, text/html; charset=UTF-8',
  },
});

budgetClient.interceptors.response.use(
  (response) => {
    const data = response.data;
    if (typeof data === 'string') {
      try {
        return { ...response, data: JSON.parse(data) };
      } catch (_) {
        return response;
      }
    }
    return response;
  },
  (error) => Promise.reject(error)
);

export function getBudgetMockEnabled() {
  const saved = window.localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return String(import.meta.env.VITE_USE_MOCK || 'true').toLowerCase() === 'true';
}

export function setBudgetMockEnabled(enabled) {
  const flag = Boolean(enabled);
  window.localStorage.setItem(MOCK_STORAGE_KEY, String(flag));
  return flag;
}

function delay(ms = 240) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 1. GET /Budget/getReach100Counter
export async function getReach100Counter(params = {}, options = {}) {
  const useMock = options.useMock ?? getBudgetMockEnabled();
  if (useMock) {
    await delay(220);
    return buildMockGetReach100Counter(params);
  }
  const res = await budgetClient.get('/Budget/getReach100Counter', { params });
  return res.data;
}

// 2. GET /Budget/addReach100Counter
export async function addReach100Counter(params = {}, options = {}) {
  const useMock = options.useMock ?? getBudgetMockEnabled();
  if (useMock) {
    await delay(260);
    return buildMockAddReach100Counter(params);
  }
  const res = await budgetClient.get('/Budget/addReach100Counter', { params });
  return res.data;
}

// 3. GET /Budget/delReach100Counter
export async function delReach100Counter(params = {}, options = {}) {
  const useMock = options.useMock ?? getBudgetMockEnabled();
  if (useMock) {
    await delay(220);
    return buildMockDelReach100Counter(params);
  }
  const res = await budgetClient.get('/Budget/delReach100Counter', { params });
  return res.data;
}

// 4. GET /Budget/getAllOtherSale
export async function getAllOtherSale(params = {}, options = {}) {
  const useMock = options.useMock ?? getBudgetMockEnabled();
  if (useMock) {
    await delay(220);
    return buildMockGetAllOtherSale(params);
  }
  const res = await budgetClient.get('/Budget/getAllOtherSale', { params });
  return res.data;
}

// 5. GET /Budget/addOtherSale
export async function addOtherSale(params = {}, options = {}) {
  const useMock = options.useMock ?? getBudgetMockEnabled();
  if (useMock) {
    await delay(260);
    return buildMockAddOtherSale(params);
  }
  const res = await budgetClient.get('/Budget/addOtherSale', { params });
  return res.data;
}

// 6. GET /Budget/delOtherSale
export async function delOtherSale(params = {}, options = {}) {
  const useMock = options.useMock ?? getBudgetMockEnabled();
  if (useMock) {
    await delay(220);
    return buildMockDelOtherSale(params);
  }
  const res = await budgetClient.get('/Budget/delOtherSale', { params });
  return res.data;
}

// 7. GET /Budget/getSaleUpdate
export async function getSaleUpdate(params = {}, options = {}) {
  const useMock = options.useMock ?? getBudgetMockEnabled();
  if (useMock) {
    await delay(220);
    return buildMockGetSaleUpdate(params);
  }
  const res = await budgetClient.get('/Budget/getSaleUpdate', { params });
  return res.data;
}

// 8. GET /Budget/addSaleUpdate
export async function addSaleUpdate(params = {}, options = {}) {
  const useMock = options.useMock ?? getBudgetMockEnabled();
  if (useMock) {
    await delay(260);
    return buildMockAddSaleUpdate(params);
  }
  const res = await budgetClient.get('/Budget/addSaleUpdate', { params });
  return res.data;
}

// 9. GET /Budget/delSaleUpdate
export async function delSaleUpdate(params = {}, options = {}) {
  const useMock = options.useMock ?? getBudgetMockEnabled();
  if (useMock) {
    await delay(220);
    return buildMockDelSaleUpdate(params);
  }
  const res = await budgetClient.get('/Budget/delSaleUpdate', { params });
  return res.data;
}

export const budgetApi = {
  getBudgetMockEnabled,
  setBudgetMockEnabled,
  getReach100Counter,
  addReach100Counter,
  delReach100Counter,
  getAllOtherSale,
  addOtherSale,
  delOtherSale,
  getSaleUpdate,
  addSaleUpdate,
  delSaleUpdate,
};

export default budgetApi;