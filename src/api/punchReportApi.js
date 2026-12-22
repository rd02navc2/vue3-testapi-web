// src/api/punchReportApi.js
import {
  mockOffPunchRows,
  mockUnpairPunchRows,
  mockOvertimeRows
} from './mock/punchReportMockData.js';

const MOCK_STORAGE_KEY = 'punch_report_use_mock';
const BASE_URL = '/Report/rest/PunchReport';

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

async function postJson(url, bodyPayload = {}) {
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8'
    },
    body: JSON.stringify(bodyPayload)
  });

  const rawText = await response.text();
  const data = parseJsonSafely(rawText, url, response.status);
  if (!response.ok && data.Success === undefined) {
    return {
      Success: 'N',
      ErrorMessage: data.ErrorMessage || `HTTP ${response.status}`
    };
  }
  return data;
}

function filterByDateRange(list, payload = {}) {
  const startDate = (payload.sale_s_date || '').trim();
  const endDate = (payload.sale_e_date || '').trim();

  return list.filter((row) => {
    if (startDate && row.date < startDate) return false;
    if (endDate && row.date > endDate) return false;
    return true;
  });
}

/**
 * 1. POST /Report/rest/PunchReport/getOffPunch
 * 取得下班打卡異常 / 排班比對紀錄
 */
export async function getOffPunch(payload = {}) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: filterByDateRange(mockOffPunchRows, payload)
    };
  }

  return postJson(`${BASE_URL}/getOffPunch`, {
    sale_s_date: payload.sale_s_date || '',
    sale_e_date: payload.sale_e_date || '',
    sidx: payload.sidx || 'date',
    sord: payload.sord || 'ASC'
  });
}

/**
 * 2. POST /Report/rest/PunchReport/getUnpairPunch
 * 取得未配對打卡紀錄（缺上班卡或缺下班卡）
 */
export async function getUnpairPunch(payload = {}) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: filterByDateRange(mockUnpairPunchRows, payload)
    };
  }

  return postJson(`${BASE_URL}/getUnpairPunch`, {
    sale_s_date: payload.sale_s_date || '',
    sale_e_date: payload.sale_e_date || '',
    sidx: payload.sidx || 'date',
    sord: payload.sord || 'ASC'
  });
}

/**
 * 3. POST /Report/rest/PunchReport/getOvertime
 * 取得加班紀錄（工時超過 13.5 小時）
 */
export async function getOvertime(payload = {}) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: filterByDateRange(mockOvertimeRows, payload)
    };
  }

  return postJson(`${BASE_URL}/getOvertime`, {
    sale_s_date: payload.sale_s_date || '',
    sale_e_date: payload.sale_e_date || '',
    sidx: payload.sidx || 'date',
    sord: payload.sord || 'ASC'
  });
}