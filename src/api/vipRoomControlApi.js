// src/api/vipRoomControlApi.js
import { mockVipRoomSessions } from './mock/vipRoomControlMockData.js';

const MOCK_STORAGE_KEY = 'vip_room_control_use_mock';
const BASE_URL = '/Surrounding/rest/dc/VipRoomControl';

let stateSessions = Object.fromEntries(
  Object.entries(mockVipRoomSessions).map(([k, v]) => [k, { ...v }])
);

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

function nowText() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
    `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
  );
}

function maskName(name) {
  const clean = String(name || '').trim();
  if (!clean || clean === '臨時會員') return clean;
  if (clean.length >= 2) {
    return `${clean[0]}*${clean.slice(2)}`;
  }
  return clean;
}

function parseResponseSafely(rawText, url, status) {
  if (!rawText) return {};
  try {
    return JSON.parse(rawText);
  } catch {
    return { rawText, status };
  }
}

async function requestJson(url) {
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

/**
 * 1. GET /Surrounding/rest/dc/VipRoomControl/purchase
 * VIP室購買
 */
export async function purchase(params = {}) {
  const center = String(params.center || '').trim();
  const loginId = String(params.loginId || '').trim();
  const cardId = String(params.cardId || '').trim();
  const totalQty = Math.max(1, Number(params.totalQty) || 1);

  if (getUseMock()) {
    await delay();
    if (!center || !loginId || !cardId) {
      return { ok: false, code: '400', message: '請填寫館別、操作人員與卡號' };
    }
    const existing = stateSessions[cardId];
    if (existing && existing.refundDate === null && existing.status !== 'REFUNDED') {
      return {
        ok: true,
        data: {
          code: 'VIP_REPEAT',
          message: '今日已有未退款的 VIP 室紀錄，請勿重複購買',
          user_name: existing.userName
        }
      };
    }

    stateSessions[cardId] = {
      center,
      cardId,
      userId: existing?.userId || `M_${cardId}`,
      userName: existing?.userName || maskName('王大明'),
      totalQty,
      status: 'PURCHASED',
      enterDate: null,
      exitDate: null,
      refundDate: null
    };

    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        user_name: stateSessions[cardId].userName
      }
    };
  }

  const qs = new URLSearchParams({
    center,
    loginId,
    cardId,
    totalQty: String(totalQty)
  });
  return requestJson(`${BASE_URL}/purchase?${qs.toString()}`);
}

/**
 * 2. GET /Surrounding/rest/dc/VipRoomControl/enter/{center}/{cardId}
 * VIP室進場
 */
export async function enter(center, cardId) {
  const cleanCenter = String(center || '').trim();
  const cleanCardId = String(cardId || '').trim();

  if (getUseMock()) {
    await delay();
    const session = stateSessions[cleanCardId];
    if (!session || session.status === 'REFUNDED') {
      return {
        ok: true,
        data: {
          code: 'VIP_NO_PAY',
          message: '查無今日有效扣點/付費紀錄，無法進場',
          user_name: session?.userName || ''
        }
      };
    }
    session.status = 'ENTERED';
    session.enterDate = nowText();
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        user_name: session.userName
      }
    };
  }

  const url = `${BASE_URL}/enter/${encodeURIComponent(cleanCenter)}/${encodeURIComponent(cleanCardId)}`;
  return requestJson(url);
}

/**
 * 3. GET /Surrounding/rest/dc/VipRoomControl/exit/{center}/{cardId}
 * VIP室離場
 */
export async function exit(center, cardId) {
  const cleanCenter = String(center || '').trim();
  const cleanCardId = String(cardId || '').trim();

  if (getUseMock()) {
    await delay();
    const session = stateSessions[cleanCardId];
    if (session) {
      session.status = 'EXITED';
      session.exitDate = nowText();
    }
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        user_name: session?.userName || ''
      }
    };
  }

  const url = `${BASE_URL}/exit/${encodeURIComponent(cleanCenter)}/${encodeURIComponent(cleanCardId)}`;
  return requestJson(url);
}

/**
 * 4. GET /Surrounding/rest/dc/VipRoomControl/refund
 * VIP室退費
 */
export async function refund(params = {}) {
  const center = String(params.center || '').trim();
  const loginId = String(params.loginId || '').trim();
  const cardId = String(params.cardId || '').trim();

  if (getUseMock()) {
    await delay();
    const session = stateSessions[cardId];
    if (!session) {
      return {
        ok: true,
        data: {
          code: 'VIP_NO_PAY',
          message: '查無今日購買紀錄，無法退費'
        }
      };
    }
    if (session.enterDate !== null) {
      return {
        ok: true,
        data: {
          code: 'VIP_USED',
          message: '已開門進場，不允許退費'
        }
      };
    }
    if (session.refundDate !== null || session.status === 'REFUNDED') {
      return {
        ok: true,
        data: {
          code: 'VIP_REFUNDED',
          message: '此筆紀錄已完成退費，請勿重複處理'
        }
      };
    }

    session.status = 'REFUNDED';
    session.refundDate = nowText();
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        user_name: session.userName
      }
    };
  }

  const qs = new URLSearchParams({
    center,
    loginId,
    cardId
  });
  return requestJson(`${BASE_URL}/refund?${qs.toString()}`);
}

export function getMockSessionSnapshot() {
  return Object.values(stateSessions).map((s) => ({ ...s }));
}