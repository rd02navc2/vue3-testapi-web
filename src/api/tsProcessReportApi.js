// src/api/tsProcessReportApi.js
import {
  mockEcLogs,
  mockTsCounterRows,
  mockTsAppendRows,
  mockTsAppendQryRows
} from './mock/tsProcessReportMockData.js';

const MOCK_STORAGE_KEY = 'ts_process_report_use_mock';
const PROCESS_BASE_URL = '/Report/rest/TSProcess';
const REPORT_BASE_URL = '/Report/rest/TSReport';

let stateEcLogs = mockEcLogs.map((item) => ({ ...item }));

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setUseMock(flag) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(flag)));
}

function delay(ms = 240) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function timestampTag() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}`;
}

function parseJsonSafely(rawText, url, status) {
  if (!rawText) return {};
  try {
    return JSON.parse(rawText);
  } catch {
    throw new Error(
      `非 JSON 回應 (HTTP ${status}) @ ${url}：${rawText.slice(0, 200)}`
    );
  }
}

async function postJson(url, bodyPayload = {}, queryParams = {}) {
  const search = new URLSearchParams();
  Object.entries(queryParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, String(value));
    }
  });

  const fullUrl = search.toString() ? `${url}?${search.toString()}` : url;
  const response = await fetch(fullUrl, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8'
    },
    body: JSON.stringify(bodyPayload)
  });

  const rawText = await response.text();
  const data = parseJsonSafely(rawText, fullUrl, response.status);
  if (!response.ok && data.Success === undefined) {
    return {
      Success: 'N',
      ResponseMessage: data.ResponseMessage || `HTTP ${response.status}`,
      ErrorMessage: data.ErrorMessage || `HTTP ${response.status}`
    };
  }
  return data;
}

/**
 * 1. POST /Report/rest/TSProcess/appendPoint
 * 補點處理
 */
export async function appendPoint(payload = {}) {
  if (getUseMock()) {
    await delay();
    const invoiceNo = String(payload.invoice_no || payload.invoiceNo || '').trim().toUpperCase();
    if (!invoiceNo) {
      return { Success: 'N', ResponseMessage: '請輸入發票號碼' };
    }
    const amt = Number(payload.amt) || 1200;
    const point = Math.floor(amt / 100);
    return {
      Success: 'Y',
      ResponseMessage: '0000 補點完成',
      name: '王大明',
      point_base: 100,
      invoice_date: `${payload.sale_s_date || '2026-12-22'} 10:15:00`,
      counter_name: '1F 化妝品專櫃',
      amt,
      point,
      pre_point: 500,
      last_point: 500 + point,
      total_point: 1200 + point
    };
  }

  return postJson(`${PROCESS_BASE_URL}/appendPoint`, {
    invoice_no: payload.invoice_no || '',
    invoiceNo: payload.invoice_no || '',
    credit_card_no: payload.credit_card_no || '',
    amt: payload.amt
  });
}

/**
 * 2. POST /Report/rest/TSProcess/getECLogByOrderNO
 * 依訂單號碼查詢電商紀錄
 */
export async function getECLogByOrderNO(payload = {}, query = {}) {
  if (getUseMock()) {
    await delay();
    const key = String(payload.sOrderNO || '').trim().toLowerCase();
    const rows = key
      ? stateEcLogs.filter(
          (r) =>
            r.order_no.toLowerCase().includes(key) ||
            r.ec_order_no.toLowerCase().includes(key)
        )
      : stateEcLogs;

    return {
      Success: 'Y',
      page: query.page || 1,
      total: 1,
      records: rows.length,
      rows
    };
  }

  return postJson(
    `${PROCESS_BASE_URL}/getECLogByOrderNO`,
    {
      sFromDate: payload.sFromDate || '',
      sEndDate: payload.sEndDate || '',
      sOrderNO: payload.sOrderNO || ''
    },
    {
      page: query.page || 1,
      rows: query.rows || 10,
      sidx: query.sidx || 'auth_date',
      sord: query.sord || 'DESC'
    }
  );
}

/**
 * 3. POST /Report/rest/TSProcess/refundEC
 * 電商退款處理
 */
export async function refundEC(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || '').trim();
    const amt = Number(payload.amt) || 0;
    if (!orderNo || amt <= 0) {
      return { Success: 'N', ErrorMessage: '請輸入有效訂單號碼與退款金額' };
    }
    const target = stateEcLogs.find((r) => r.order_no === orderNo);
    if (target) {
      target.amt_refund = amt;
      target.refund_date = '2026-12-22 18:30:00';
      target.ret_msg = '0000 退款成功';
    }
    return { Success: 'Y', code: '0000' };
  }

  return postJson(`${PROCESS_BASE_URL}/refundEC`, {
    order_no: payload.order_no || '',
    amt: Number(payload.amt) || 0
  });
}

/**
 * 4. POST /Report/rest/TSReport/genTSECLogExcel
 * 產生台新電商記錄 Excel 報表
 */
export async function genTSECLogExcel(payload = {}) {
  if (getUseMock()) {
    await delay();
    const fileName = `TS_EC_LOG_${timestampTag()}.xlsx`;
    return {
      Success: 'Y',
      Url: `C:/Users/davidchung/Documents/開發用/assets/download/TS/${fileName}`,
      relativePath: `TS/${fileName}`
    };
  }

  return postJson(`${REPORT_BASE_URL}/genTSECLogExcel`, payload);
}

/**
 * 5. POST /Report/rest/TSReport/getTSCounter
 * 取得台新櫃位統計資料
 */
export async function getTSCounter(payload = {}, query = {}) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      records: mockTsCounterRows.length,
      rows: mockTsCounterRows.map((x) => ({ ...x }))
    };
  }

  return postJson(`${REPORT_BASE_URL}/getTSCounter`, payload, query);
}

/**
 * 6. POST /Report/rest/TSReport/getTSAppend
 * 取得台新補點紀錄資料
 */
export async function getTSAppend(payload = {}, query = {}) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      records: mockTsAppendRows.length,
      rows: mockTsAppendRows.map((x) => ({ ...x }))
    };
  }

  return postJson(`${REPORT_BASE_URL}/getTSAppend`, payload, query);
}

/**
 * 7. POST /Report/rest/TSReport/getTSAppendQry
 * 取得台新補點明細查詢
 */
export async function getTSAppendQry(payload = {}, query = {}) {
  if (getUseMock()) {
    await delay();
    const key = String(payload.card_id || payload.user_id || '').trim().toLowerCase();
    const rows = key
      ? mockTsAppendQryRows.filter(
          (r) =>
            r.user_id.toLowerCase().includes(key) ||
            r.invoice_no.toLowerCase().includes(key)
        )
      : mockTsAppendQryRows;

    return {
      Success: 'Y',
      records: rows.length,
      rows
    };
  }

  return postJson(`${REPORT_BASE_URL}/getTSAppendQry`, payload, query);
}