// src/api/bonusPointApi.js
import { mockExcludeCounters } from './mock/bonusPointMockData.js';

const MOCK_STORAGE_KEY = 'bonus_point_use_mock';
const BASE_URL = '/Surrounding/rest/bonus/Point';

let stateExcludeCounters = mockExcludeCounters.map((row) => ({ ...row }));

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

function parseResponseSafely(rawText, url, status, contentType = '') {
  if (!rawText) return {};
  if (contentType.includes('text/plain') && !rawText.trim().startsWith('{')) {
    return { rawText };
  }
  try {
    return JSON.parse(rawText);
  } catch {
    return { rawText, status };
  }
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json; charset=UTF-8' } : {}),
      ...(options.headers || {})
    },
    ...options
  });

  const rawText = await response.text();
  const contentType = response.headers.get('content-type') || '';
  const data = parseResponseSafely(rawText, url, response.status, contentType);

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      code: data.code || String(response.status),
      message: data.message || data.ErrorMessage || rawText || `HTTP ${response.status}`,
      raw: data
    };
  }

  return {
    ok: true,
    status: response.status,
    data
  };
}

/**
 * 1. POST /Surrounding/rest/bonus/Point/usePoint
 * 點數使用
 */
export async function usePoint(payload = {}) {
  const body = {
    center: String(payload.center || '').trim(),
    counterId: String(payload.counterId || '').trim(),
    cardNo: String(payload.cardNo || '').trim(),
    point: Number(payload.point) || 0,
    invoiceB: String(payload.invoiceB || '').trim(),
    invoiceE: String(payload.invoiceE || '').trim()
  };

  if (getUseMock()) {
    await delay();
    if (!body.cardNo || body.point <= 0) {
      return {
        ok: false,
        code: '400',
        message: '請輸入有效會員卡號與扣點點數'
      };
    }
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        cardNo: body.cardNo,
        usedPoint: body.point
      }
    };
  }

  return requestJson(`${BASE_URL}/usePoint`, {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

/**
 * 2. POST /Surrounding/rest/bonus/Point/addPoint
 * 點數加值
 */
export async function addPoint(payload = {}) {
  const body = {
    center: String(payload.center || '').trim(),
    counterId: String(payload.counterId || '').trim(),
    cardNo: String(payload.cardNo || '').trim(),
    point: Number(payload.point) || 0
  };

  if (getUseMock()) {
    await delay();
    if (!body.cardNo || body.point <= 0) {
      return {
        ok: false,
        code: '400',
        message: '請輸入有效會員卡號與加值點數'
      };
    }
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        cardNo: body.cardNo,
        addedPoint: body.point
      }
    };
  }

  return requestJson(`${BASE_URL}/addPoint`, {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

/**
 * 3. GET /Surrounding/rest/bonus/Point/excludeCounter/list
 * 查詢排除專櫃清單
 */
export async function getExcludeCounterList() {
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        code: '0',
        message: 'success',
        data: stateExcludeCounters.map((row) => ({ ...row }))
      }
    };
  }

  return requestJson(`${BASE_URL}/excludeCounter/list`, {
    method: 'GET'
  });
}

/**
 * 4. POST /Surrounding/rest/bonus/Point/excludeCounter/add
 * 新增排除專櫃
 */
export async function addExcludeCounter(payload = {}) {
  const body = {
    counterId: String(payload.counterId || '').trim(),
    counterName: String(payload.counterName || '').trim(),
    createUserId: String(payload.createUserId || 'davidchung').trim()
  };

  if (getUseMock()) {
    await delay();
    if (!body.counterId) {
      return {
        ok: true,
        data: { code: '9999', message: '專櫃代碼不得為空', data: null }
      };
    }
    const idx = stateExcludeCounters.findIndex((r) => r.counterId === body.counterId);
    if (idx >= 0) {
      stateExcludeCounters[idx] = { ...body };
    } else {
      stateExcludeCounters.unshift({ ...body });
    }
    return {
      ok: true,
      data: { code: '0', message: 'success', data: '新增成功' }
    };
  }

  return requestJson(`${BASE_URL}/excludeCounter/add`, {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

/**
 * 5. POST /Surrounding/rest/bonus/Point/excludeCounter/remove
 * 移除排除專櫃
 */
export async function removeExcludeCounter(payload = {}) {
  const body = {
    counterId: String(payload.counterId || '').trim(),
    counterName: String(payload.counterName || '').trim()
  };

  if (getUseMock()) {
    await delay();
    if (!body.counterId) {
      return {
        ok: true,
        data: { code: '9999', message: '專櫃代碼不得為空', data: null }
      };
    }
    stateExcludeCounters = stateExcludeCounters.filter((r) => r.counterId !== body.counterId);
    return {
      ok: true,
      data: { code: '0', message: 'success', data: '移除成功' }
    };
  }

  return requestJson(`${BASE_URL}/excludeCounter/remove`, {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

/**
 * 6. GET /Surrounding/rest/bonus/Point/test
 * 測試介面
 */
export async function testBonusEndpoint() {
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: { text: 'Mock: Spring Boot 3 & Java 21 重構成功！' }
    };
  }

  const res = await requestJson(`${BASE_URL}/test`, { method: 'GET' });
  if (res.ok && typeof res.data?.rawText === 'string') {
    return { ok: true, data: { text: res.data.rawText } };
  }
  return res;
}