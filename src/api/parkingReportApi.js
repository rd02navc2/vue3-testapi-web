// src/api/parkingReportApi.js
import {
  mockParkingDiscounts,
  mockParkingDiscountDetails
} from './mock/parkingReportMockData.js';

const MOCK_STORAGE_KEY = 'parking_report_use_mock';
const BASE_URL = '/Report/rest/ParkingReport';

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setUseMock(flag) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(flag)));
}

function delay(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

async function postJson(url, bodyPayload, queryParams = {}) {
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
    body: JSON.stringify(bodyPayload || {})
  });

  const rawText = await response.text();
  const data = parseJsonSafely(rawText, fullUrl, response.status);
  if (!response.ok && data.Success === undefined) {
    return {
      Success: 'N',
      ErrorMessage: data.ErrorMessage || `HTTP ${response.status}`
    };
  }
  return data;
}

/**
 * 1. POST /Report/rest/ParkingReport/getParkingDiscount
 * 取得停車折抵彙總報表（時數統計與車輛數）
 */
export async function getParkingDiscount(payload = {}, query = {}) {
  if (getUseMock()) {
    await delay();
    const { fromDate = '', endDate = '' } = payload;
    const { sidx = 'access_date', sord = 'ASC' } = query;

    let rows = mockParkingDiscounts.filter((row) => {
      if (fromDate && row.access_date < fromDate) return false;
      if (endDate && row.access_date > endDate) return false;
      return true;
    });

    const dir = String(sord).toUpperCase() === 'DESC' ? -1 : 1;
    rows = [...rows].sort((a, b) => {
      const av = a[sidx] ?? '';
      const bv = b[sidx] ?? '';
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });

    return {
      Success: 'Y',
      rows
    };
  }

  return postJson(`${BASE_URL}/getParkingDiscount`, payload, {
    sidx: query.sidx,
    sord: query.sord
  });
}

/**
 * 2. POST /Report/rest/ParkingReport/getParkingDiscountQry
 * 查詢停車折抵明細報表（支援 card_id、car_no、日期區間、onlyKLM 與分頁排序）
 */
export async function getParkingDiscountQry(payload = {}, query = {}) {
  const page = Number(query.page) || 1;
  const rowsPerPage = Number(query.rows) || 10;
  const sidx = query.sidx || 'car_no';
  const sord = query.sord || 'ASC';

  if (getUseMock()) {
    await delay();
    const cardId = (payload.card_id || '').trim();
    const carNo = (payload.car_no || '').trim().toLowerCase();
    const fromDate = (payload.fromDate || '').trim();
    const endDate = (payload.endDate || '').trim();
    const onlyKLM = String(payload.onlyKLM || 'false') === 'true';

    if (cardId === 'NOT_FOUND') {
      return {
        Success: 'N',
        ErrorMessage: `找不到 ${cardId} 的會員資料`
      };
    }

    let filtered = mockParkingDiscountDetails.filter((item) => {
      if (cardId && item.card_id !== cardId) return false;
      if (carNo && !item.car_no.toLowerCase().includes(carNo)) return false;
      if (onlyKLM && !item.is_klm) return false;
      if (fromDate && item.enter_date.slice(0, 10) < fromDate) return false;
      if (endDate && item.enter_date.slice(0, 10) > endDate) return false;
      return true;
    });

    const dir = String(sord).toUpperCase() === 'DESC' ? -1 : 1;
    filtered = [...filtered].sort((a, b) => {
      const av = a[sidx] ?? '';
      const bv = b[sidx] ?? '';
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });

    const records = filtered.length;
    const total = rowsPerPage > 0 ? Math.ceil(records / rowsPerPage) : 0;
    const start = (page - 1) * rowsPerPage;
    const pagedRows = filtered.slice(start, start + rowsPerPage);

    return {
      page,
      total,
      records,
      Success: 'Y',
      rows: pagedRows
    };
  }

  return postJson(`${BASE_URL}/getParkingDiscountQry`, payload, {
    page,
    rows: rowsPerPage,
    sidx,
    sord
  });
}