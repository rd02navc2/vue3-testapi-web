// src/api/webSignApiReport.js
import { mockSignRows } from './mock/webSignMockData.js';

const MOCK_STORAGE_KEY = 'web_sign_use_mock';
const BASE_URL = '/Report/rest/WebSign';

let stateSignRows = mockSignRows.map((row) => ({ ...row }));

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

function formatNow() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
    `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
  );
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
      ErrorMessage: data.ErrorMessage || `HTTP ${response.status}`
    };
  }
  return data;
}

/**
 * 1. POST /Report/rest/WebSign/getSignData?page=...&rows=...
 * 取得簽到資料
 */
export async function getSignData(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const rowsPerPage = Math.max(1, Number(query.rows) || 10);

  if (getUseMock()) {
    await delay();
    const totalCount = stateSignRows.length;
    const totalPage = Math.max(1, Math.ceil(totalCount / rowsPerPage));
    const start = (page - 1) * rowsPerPage;
    const rows = stateSignRows.slice(start, start + rowsPerPage).map((r) => ({ ...r }));

    return {
      Success: 'Y',
      page,
      total: totalPage,
      records: totalCount,
      rows
    };
  }

  return postJson(`${BASE_URL}/getSignData`, {}, { page, rows: rowsPerPage });
}

/**
 * 2. POST /Report/rest/WebSign/sign
 * 執行線上簽到退（search_duty: "2" 上班 / "3" 下班）
 */
export async function sign(payload = {}) {
  const duty = String(payload.search_duty || '').trim();

  if (getUseMock()) {
    await delay();
    if (duty !== '2' && duty !== '3') {
      return {
        Success: 'N',
        ErrorMessage: '請選擇有效的簽到退類別 (search_duty: 2 或 3)'
      };
    }

    stateSignRows.unshift({
      LogTime: formatNow(),
      WSName: duty === '2' ? '上班' : '下班',
      LogIP: '127.0.0.1 (Mock)',
      LoginId: payload.loginId || 'davidchung'
    });

    return { Success: 'Y' };
  }

  return postJson(`${BASE_URL}/sign`, { search_duty: duty });
}