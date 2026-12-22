// src/api/posReportApi.js
import { mockPosRows, mockEmployees } from './mock/posReportMockData.js';

const MOCK_STORAGE_KEY = 'pos_report_use_mock';
const BASE_URL = '/Report/rest/PosReport';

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
 * 1. POST /Report/rest/PosReport/getPosData
 * 取得 POS 交易與補登點數資料
 */
export async function getPosData(payload = {}, query = {}) {
  if (getUseMock()) {
    await delay();
    const fromDate = (payload.fromDate || '').trim();
    const counterId = (payload.counter_id || '').trim().toLowerCase();
    const amt = Number(payload.amt) || 0;
    const sidx = query.sidx || 'trade_time';
    const sord = String(query.sord || 'ASC').toUpperCase();

    let rows = mockPosRows.filter((row) => {
      if (fromDate && row.trade_date !== fromDate) return false;
      if (
        counterId &&
        !row.counter_name.toLowerCase().includes(counterId)
      ) {
        return false;
      }
      if (amt > 0 && Number(row.amt) < amt) return false;
      return true;
    });

    const dir = sord === 'DESC' ? -1 : 1;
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

  return postJson(`${BASE_URL}/getPosData`, payload, {
    page: query.page,
    rows: query.rows,
    sidx: query.sidx,
    sord: query.sord
  });
}

/**
 * 2. POST /Report/rest/PosReport/getEmployeeByID
 * 依員工編號查詢員工資料
 */
export async function getEmployeeByID(payload = {}) {
  const employeeId = String(payload.employee_id || '').trim();

  if (getUseMock()) {
    await delay();
    const found = mockEmployees[employeeId];
    if (!found) {
      return {
        Success: 'Y',
        code: employeeId,
        employee_name: '',
        title: '',
        dept_name: '',
        job_date: '',
        birthday: '',
        mobile: '',
        email: '',
        address: '',
        school: '',
        major: '',
        degree: ''
      };
    }
    return {
      Success: 'Y',
      ...found
    };
  }

  return postJson(`${BASE_URL}/getEmployeeByID`, {
    employee_id: employeeId
  });
}