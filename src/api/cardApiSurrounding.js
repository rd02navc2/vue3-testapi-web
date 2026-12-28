// src/api/cardApi.js
import { mockCardTypes } from './mock/cardTypeMockData.js';

const MOCK_STORAGE_KEY = 'card_type_use_mock';
const BASE_URL = '/Surrounding/rest/app/Card';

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

function parseResponseSafely(rawText, url, status) {
  if (!rawText) return [];
  try {
    return JSON.parse(rawText);
  } catch {
    return { rawText, status };
  }
}

/**
 * 1. GET /Surrounding/rest/app/Card/getCardType
 * 取得有效卡別清單 (CardTypeProjection: lph01, lph02)
 */
export async function getCardType() {
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: mockCardTypes.map((row) => ({ ...row }))
    };
  }

  const url = `${BASE_URL}/getCardType`;
  const response = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json'
    }
  });

  const rawText = await response.text();
  const data = parseResponseSafely(rawText, url, response.status);

  if (!response.ok) {
    let message = data.message || data.ErrorMessage || rawText || `HTTP ${response.status}`;
    if (typeof data.message === 'string' && data.message.trim().startsWith('{')) {
      try {
        const inner = JSON.parse(data.message);
        message = inner.message || message;
      } catch {}
    }
    return {
      ok: false,
      status: response.status,
      code: data.code || String(response.status),
      message,
      raw: data
    };
  }

  return {
    ok: true,
    status: response.status,
    data: Array.isArray(data) ? data : []
  };
}