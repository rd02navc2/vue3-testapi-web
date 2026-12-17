import axios from 'axios';
import {
  mockBGParam,
  mockBudgetHeaders,
  mockBudgetDetails,
  mockUploadedBudgetRows,
  mockExceptCounters,
} from './mock/budgetMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_BUDGET_DASHBOARD_USE_MOCK';

export const budgetClient = axios.create({
  baseURL: import.meta.env?.VITE_REPORT_API_BASE || '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

budgetClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'Budget API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[budgetClient] Session 驗證失敗或無權限:', status);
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

// 1. GET /Budget/getBGParam — 取得預算參數設定
export async function getBGParam() {
  if (getUseMock()) {
    await delay();
    return cloneData(mockBGParam);
  }
  const res = await budgetClient.get('Budget/getBGParam');
  return res.data;
}

// 2. POST /Budget/saveBGParam — 儲存預算參數設定
export async function saveBGParam(payload = {}) {
  const { budget_apply = '', budget_approve_cc = '' } = payload;
  if (getUseMock()) {
    await delay();
    mockBGParam.BudgetApply = budget_apply;
    mockBGParam.BudgetApprove = budget_approve_cc;
    return { Success: 'Y', Message: '[Mock] 預算參數設定已儲存' };
  }
  const res = await budgetClient.post('Budget/saveBGParam', {
    budget_apply,
    budget_approve_cc,
  });
  return res.data;
}

// 3. GET /Budget/getBudgetHeader — 取得預算表頭清單
export async function getBudgetHeader() {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: cloneData(mockBudgetHeaders),
    };
  }
  const res = await budgetClient.get('Budget/getBudgetHeader');
  return res.data;
}

// 4. POST /Budget/getBudgetDetail — 取得預算明細資料
export async function getBudgetDetail(payload = {}) {
  const { b_month = '', sidx = '', sord = '' } = payload;
  if (getUseMock()) {
    await delay();
    const filtered = b_month
      ? mockBudgetDetails.filter((r) => r.b_month === b_month)
      : mockBudgetDetails;
    const cloned = cloneData(filtered);
    return {
      Success: 'Y',
      total: cloned.length,
      rows: cloned,
    };
  }
  const res = await budgetClient.post('Budget/getBudgetDetail', {
    b_month,
    sidx,
    sord,
  });
  return res.data;
}

// 5. POST /Budget/uploadExcel — 上傳預算 Excel 檔案
export async function uploadExcel(file, bMonth = '') {
  if (getUseMock()) {
    await delay();
    const rows = cloneData(mockUploadedBudgetRows).map((r) => ({
      ...r,
      b_month: bMonth || r.b_month,
    }));
    return {
      Success: 'Y',
      FileName: file?.name || 'budget_import.xlsx',
      total: rows.length,
      rows,
    };
  }
  const formData = new FormData();
  formData.append('file', file);
  formData.append('b_month', bMonth);
  const res = await budgetClient.post('Budget/uploadExcel', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

// 6. POST /Budget/save — 儲存預算資料
export async function saveBudgetData(payload = {}) {
  const { b_month = '', budget_data = [] } = payload;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 已儲存 ${b_month} 預算資料（${budget_data.length} 筆）`,
    };
  }
  const res = await budgetClient.post('Budget/save', {
    b_month,
    budget_data,
  });
  return res.data;
}

// 7. POST /Budget/updateFloor — 更新預算樓層資訊
export async function updateFloor(payload = {}) {
  const { b_month = '' } = payload;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 已更新 ${b_month} 預算樓層資訊`,
    };
  }
  const res = await budgetClient.post('Budget/updateFloor', { b_month });
  return res.data;
}

// 8. POST /Budget/submit — 提交或審核預算
export async function submitBudget(payload = {}) {
  const { b_month = '', action = 'Yes', returnReason = '' } = payload;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] ${b_month} 預算審核動作（${action}）已完成`,
    };
  }
  const res = await budgetClient.post('Budget/submit', {
    b_month,
    action,
    returnReason,
  });
  return res.data;
}

// 9. POST /Budget/delete — 刪除單筆預算資料
export async function deleteBudgetDetail(payload = {}) {
  const { b_month = '', dept_id = '', counter_id = '' } = payload;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 已刪除 ${b_month} / ${dept_id} / ${counter_id} 預算資料`,
    };
  }
  const res = await budgetClient.post('Budget/delete', {
    b_month,
    dept_id,
    counter_id,
  });
  return res.data;
}

// 10. POST /Budget/delete0 — 刪除全部預算為零的資料
export async function deleteZeroBudget(payload = {}) {
  const { b_month = '' } = payload;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] 已清除 ${b_month} 預算為 0 的資料`,
    };
  }
  const res = await budgetClient.post('Budget/delete0', { b_month });
  return res.data;
}

// 11. POST /Budget/getExceptCounter — 取得例外專櫃清單
export async function getExceptCounter(payload = {}) {
  const { counter_id = '' } = payload;
  if (getUseMock()) {
    await delay();
    const list = counter_id
      ? mockExceptCounters.filter((item) => item.counter_id === counter_id)
      : mockExceptCounters;
    return {
      Success: 'Y',
      rows: cloneData(list),
    };
  }
  const res = await budgetClient.post('Budget/getExceptCounter', { counter_id });
  return res.data;
}

// 12. POST /Budget/addExceptCounter — 新增例外專櫃
export async function addExceptCounter(payload = {}) {
  const { counter_id = '' } = payload;
  if (getUseMock()) {
    await delay();
    if (!mockExceptCounters.some((item) => item.counter_id === counter_id)) {
      mockExceptCounters.push({
        counter_id,
        counter_name: `例外櫃位 ${counter_id}`,
      });
    }
    return {
      Success: 'Y',
      counter_id,
      Message: `[Mock] 已新增例外專櫃 ${counter_id}`,
    };
  }
  const res = await budgetClient.post('Budget/addExceptCounter', { counter_id });
  return res.data;
}

// 13. POST /Budget/delExceptCounter — 刪除例外專櫃
export async function delExceptCounter(payload = {}) {
  const { counter_id = '' } = payload;
  if (getUseMock()) {
    await delay();
    const idx = mockExceptCounters.findIndex((item) => item.counter_id === counter_id);
    if (idx >= 0) mockExceptCounters.splice(idx, 1);
    return {
      Success: 'Y',
      counter_id,
      Message: `[Mock] 已刪除例外專櫃 ${counter_id}`,
    };
  }
  const res = await budgetClient.post('Budget/delExceptCounter', { counter_id });
  return res.data;
}

// 14. POST /Budget/isCompletion — 檢查預算完成狀態
export async function isCompletion(payload = {}) {
  const { b_month = '' } = payload;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] ${b_month} 預算完成狀態檢查通過`,
    };
  }
  const res = await budgetClient.post('Budget/isCompletion', { b_month });
  return res.data;
}

// 15. POST /Budget/reCalc — 重新計算預算
export async function reCalc(payload = {}) {
  const { b_month = '' } = payload;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      Message: `[Mock] ${b_month} 預算已重新計算完成`,
    };
  }
  const res = await budgetClient.post('Budget/reCalc', { b_month });
  return res.data;
}