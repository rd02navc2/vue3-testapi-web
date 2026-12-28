// src/api/counterApi.js
import {
  mockAllCounters,
  mockCounterList,
  mockDeptList,
  mockExcludeCounterList
} from './mock/counterMockData.js';

const MOCK_STORAGE_KEY = 'counter_use_mock';
const BASE_URL = '/Surrounding/rest/app/Counter';

let stateAllCounters = mockAllCounters.map((row) => ({ ...row }));
let stateExcludeCounters = mockExcludeCounterList.map((row) => ({ ...row }));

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
  if (!rawText) return null;
  try {
    return JSON.parse(rawText);
  } catch {
    return { rawText, status };
  }
}

async function requestJson(path, options = {}) {
  const url = `${BASE_URL}${path}`;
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
  const data = parseResponseSafely(rawText, url, response.status);

  if (!response.ok) {
    let message = data?.message || data?.ErrorMessage || rawText || `HTTP ${response.status}`;
    if (typeof data?.message === 'string' && data.message.trim().startsWith('{')) {
      try {
        const inner = JSON.parse(data.message);
        message = inner.message || message;
      } catch {}
    }
    return {
      ok: false,
      status: response.status,
      code: data?.code || String(response.status),
      message,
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
 * 1. POST /Surrounding/rest/app/Counter/getCounterByID
 * 依專櫃 ID（支援逗號分隔）查詢專櫃清單
 */
export async function getCounterByID(payload = {}) {
  const counterId = String(payload.counterId || '').trim();

  if (getUseMock()) {
    await delay();
    if (!counterId) {
      return { ok: true, data: [] };
    }
    const ids = counterId.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    const rows = stateAllCounters.filter((row) =>
      ids.includes(String(row.lnt06 || '').toLowerCase())
    );
    return { ok: true, data: rows.map((row) => ({ ...row })) };
  }

  return requestJson('/getCounterByID', {
    method: 'POST',
    body: JSON.stringify({ counterId })
  });
}

/**
 * 2. GET /Surrounding/rest/app/Counter/getCounterByInvoice/{invoiceNo}/{randomNo}
 * 依發票號碼與隨機碼查詢專櫃
 */
export async function getCounterByInvoice(invoiceNo, randomNo) {
  const inv = encodeURIComponent(String(invoiceNo || '').trim());
  const rnd = encodeURIComponent(String(randomNo || '').trim());

  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        lnt06: 'C001',
        lnt09: `香氛專櫃 (發票 ${decodeURIComponent(inv)})`
      }
    };
  }

  return requestJson(`/getCounterByInvoice/${inv}/${rnd}`, {
    method: 'GET'
  });
}

/**
 * 3. GET /Surrounding/rest/app/Counter/getCounterList
 * 查詢專櫃清單
 */
export async function getCounterList() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockCounterList.map((row) => ({ ...row })) };
  }

  return requestJson('/getCounterList', { method: 'GET' });
}

/**
 * 4. GET /Surrounding/rest/app/Counter/getDeptList
 * 查詢部門清單
 */
export async function getDeptList() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: mockDeptList.map((row) => ({ ...row })) };
  }

  return requestJson('/getDeptList', { method: 'GET' });
}

/**
 * 5. GET /Surrounding/rest/app/Counter/getAllCounter
 * 查詢全部專櫃
 */
export async function getAllCounter() {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: stateAllCounters.map((row) => ({ ...row })) };
  }

  return requestJson('/getAllCounter', { method: 'GET' });
}

/**
 * 6. POST /Surrounding/rest/app/Counter/excludeCounter/add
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
      return { ok: true, data: { code: '400', message: '專櫃代碼 (counterId) 不能為空', data: null } };
    }
    const idx = stateExcludeCounters.findIndex((r) => r.counterId === body.counterId);
    if (idx >= 0) {
      stateExcludeCounters[idx] = { ...body };
    } else {
      stateExcludeCounters.unshift({ ...body });
    }
    if (!stateAllCounters.some((r) => r.lnt06 === body.counterId)) {
      stateAllCounters.push({
        lntplant: 'BY001',
        lnt06: body.counterId,
        lnt09: body.counterName || body.counterId,
        lnt30: 'D99'
      });
    }
    return { ok: true, data: { code: '0', message: 'success', data: null } };
  }

  return requestJson('/excludeCounter/add', {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

/**
 * 7. POST /Surrounding/rest/app/Counter/excludeCounter/remove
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
      return { ok: true, data: { code: '400', message: '專櫃代碼 (counterId) 不能為空', data: null } };
    }
    stateExcludeCounters = stateExcludeCounters.filter((r) => r.counterId !== body.counterId);
    return { ok: true, data: { code: '0', message: 'success', data: null } };
  }

  return requestJson('/excludeCounter/remove', {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

/**
 * 8. GET /Surrounding/rest/app/Counter/excludeCounter/list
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

  return requestJson('/excludeCounter/list', { method: 'GET' });
}