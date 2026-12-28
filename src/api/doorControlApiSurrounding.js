// src/api/doorControlApi.js
import { mockDoorControlRecords } from './mock/doorControlMockData.js';

const MOCK_STORAGE_KEY = 'door_control_use_mock';
const BASE_URL = '/Surrounding/rest/dc/DoorControl';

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
  if (!rawText) return {};
  try {
    return JSON.parse(rawText);
  } catch {
    return { rawText, status };
  }
}

/**
 * 1. GET /Surrounding/rest/dc/DoorControl/enter/{center}/{cardNO}
 * 門禁刷卡驗證
 */
export async function enter(center, cardNO) {
  const cleanCenter = String(center || '').trim();
  const cleanCardNO = String(cardNO || '').trim();

  if (getUseMock()) {
    await delay();
    if (!cleanCenter || !cleanCardNO) {
      return {
        ok: false,
        code: '400',
        message: '請輸入館別 (center) 與卡號 (cardNO)'
      };
    }

    if (mockDoorControlRecords[cleanCardNO]) {
      const record = mockDoorControlRecords[cleanCardNO];
      return {
        ok: true,
        data: {
          code: record.code,
          message: record.message,
          user_name: record.user_name,
          center: cleanCenter,
          cardNO: cleanCardNO,
          channel: record.channel
        }
      };
    }

    const isEmployeeChannel =
      cleanCardNO.length === 4 && cleanCardNO !== '5291' && cleanCardNO !== '1106';

    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        user_name: isEmployeeChannel ? `Mock員工_${cleanCardNO}` : `Mock會員_${cleanCardNO}`,
        center: cleanCenter,
        cardNO: cleanCardNO,
        channel: isEmployeeChannel ? 'EMPLOYEE' : 'MEMBER'
      }
    };
  }

  const url = `${BASE_URL}/enter/${encodeURIComponent(cleanCenter)}/${encodeURIComponent(cleanCardNO)}`;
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
    data
  };
}