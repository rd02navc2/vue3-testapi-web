import axios from 'axios';
import { mockInvoiceProcessResults } from './mock/invoiceProcessMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_INVOICE_PROCESS_DASHBOARD_USE_MOCK';

// 不幫你補 /rest，直接以 VITE_INVOICE_PROCESS_API_BASE 或 /InvoiceProcess 為基底
export const invoiceProcessClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_INVOICE_PROCESS_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

invoiceProcessClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.return_message ||
      error.response?.data?.message ||
      error.message ||
      'InvoiceProcess API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[invoiceProcessClient] Session 驗證失敗或無權限:', status);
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

function nowText() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

export function getInitialMockHistory() {
  return JSON.parse(JSON.stringify(mockInvoiceProcessResults));
}

// 1. POST /InvoiceProcess/appendInvoice4Parking — 停車發票補登
export async function appendInvoice4Parking(payload = {}) {
  const {
    sChannel = 'WEB',
    invoice_no = '',
    car_no = '',
  } = payload;

  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      code: '0000',
      operator: 'MOCK_USER',
      op_time: nowText(),
      return_message: `[Mock] 停車發票補登完成（${sChannel} / ${String(invoice_no).toUpperCase()} / ${String(car_no).toUpperCase()}）`,
    };
  }

  const res = await invoiceProcessClient.post('InvoiceProcess/appendInvoice4Parking', {
    sChannel,
    invoice_no,
    car_no,
  });
  return res.data;
}

// 2. POST /InvoiceProcess/appendReturn — 發票銷退補登
export async function appendReturn(payload = {}) {
  const {
    card_id = '',
    invoice_no = '',
    total_price = '0',
    invoice_date = '',
  } = payload;

  if (getUseMock()) {
    await delay();
    const amt = Number(total_price) || 0;
    const point = Math.floor(amt / 100);
    return {
      Success: 'Y',
      code: '0000',
      name: '王小明',
      point_base: 100,
      invoice_date: invoice_date || '2026-12-18',
      amt,
      point,
      counter_id: '',
      counter_name: '',
      pre_point: 500,
      last_point: 500 - point,
      total_point: 500 - point,
      operator: 'MOCK_USER',
      op_time: nowText(),
    };
  }

  const res = await invoiceProcessClient.post('InvoiceProcess/appendReturn', {
    card_id,
    invoice_no,
    total_price,
    invoice_date,
  });
  return res.data;
}

// 3. POST /InvoiceProcess/appendInvoice — 一般發票補登
export async function appendInvoice(payload = {}) {
  const {
    card_id = '',
    invoice_no = '',
  } = payload;

  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      code: '0000',
      ErrorMessage: '發票補登已完成',
      name: '王小明',
      point_base: 100,
      invoice_date: '2026-12-18 17:30:00',
      amt: 3600,
      point: 36,
      counter_id: 'C101',
      counter_name: '雅緻服飾專櫃',
      pre_point: 500,
      last_point: 536,
      total_point: 536,
      operator: 'MOCK_USER',
      op_time: nowText(),
    };
  }

  const res = await invoiceProcessClient.post('InvoiceProcess/appendInvoice', {
    card_id,
    invoice_no,
  });
  return res.data;
}

// 4. POST /InvoiceProcess/appendInvoicePrize — 發票贈獎補登
export async function appendInvoicePrize(payload = {}) {
  const {
    card_id = '',
    invoice_no = '',
  } = payload;

  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      code: '1',
      ResponseMessage: '1 贈獎補登成功',
      invoice_date: '2026-12-18 16:20:00',
      amt: 2500,
      counter_id: 'C205',
      counter_name: '晶透肌研專櫃',
      operator: 'MOCK_USER',
      op_time: nowText(),
    };
  }

  const res = await invoiceProcessClient.post('InvoiceProcess/appendInvoicePrize', {
    card_id,
    invoice_no,
  });
  return res.data;
}

// 5. POST /InvoiceProcess/TheaterAppend — 影城發票補登
export async function theaterAppend(payload = {}) {
  const {
    card_id = '',
    invoice_no = '',
    invoice_date = '',
    total_price = '0',
    point_type = '1',
  } = payload;

  if (getUseMock()) {
    await delay();
    const amt = Number(total_price) || 0;
    const point = Math.floor(amt / 100);
    return {
      Success: 'Y',
      code: '0000',
      name: '王小明',
      point_base: 100,
      invoice_date: `${invoice_date || '2026-12-18'} 15:10:00`,
      amt,
      point,
      counter_id: 'T001',
      counter_name: '比漾影城',
      pre_point: 536,
      last_point: 536 + point,
      total_point: 536 + point,
      operator: 'MOCK_USER',
      op_time: nowText(),
    };
  }

  const res = await invoiceProcessClient.post('InvoiceProcess/TheaterAppend', {
    card_id,
    invoice_no,
    invoice_date,
    total_price,
    point_type,
  });
  return res.data;
}