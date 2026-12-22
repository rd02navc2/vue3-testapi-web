// src/api/vipRoomApi.js
import {
  mockUnlimitRows,
  mockBookingRows,
  mockVipMembers
} from './mock/vipRoomMockData.js';

const MOCK_STORAGE_KEY = 'vip_room_use_mock';
const BASE_URL = '/Report/rest/VipRoom';

let stateUnlimitRows = mockUnlimitRows.map((row) => ({ ...row }));
let stateBookingRows = mockBookingRows.map((row) => ({ ...row }));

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
 * 1. POST /Report/rest/VipRoom/getUnlimitData
 * 取得無限期資料
 */
export async function getUnlimitData(payload = {}) {
  const body = {
    sCardID: String(payload.sCardID || '').trim()
  };

  if (getUseMock()) {
    await delay();
    const key = body.sCardID.toLowerCase();
    const rows = stateUnlimitRows.filter((row) => {
      if (!key) return true;
      return (
        row.user_id.toLowerCase().includes(key) ||
        row.user_name.toLowerCase().includes(key)
      );
    });
    return { Success: 'Y', rows };
  }

  return postJson(`${BASE_URL}/getUnlimitData`, body);
}

/**
 * 2. POST /Report/rest/VipRoom/insertUnlimitData
 * 新增無限期資料
 */
export async function insertUnlimitData(payload = {}) {
  const body = {
    card_id: String(payload.card_id || '').trim()
  };

  if (getUseMock()) {
    await delay();
    if (!body.card_id) {
      return { Success: 'N', ErrorMessage: '請輸入會員卡號 (card_id)' };
    }
    const exists = stateUnlimitRows.some((r) => r.user_id === body.card_id);
    if (exists) {
      return { Success: 'N', ErrorMessage: `${body.card_id} 員工資料已存在` };
    }
    stateUnlimitRows.unshift({
      user_id: body.card_id,
      user_name: `Mock 會員 (${body.card_id})`
    });
    return { Success: 'Y', user_id: body.card_id };
  }

  return postJson(`${BASE_URL}/insertUnlimitData`, body);
}

/**
 * 3. POST /Report/rest/VipRoom/deleteUnlimitData
 * 刪除無限期資料
 */
export async function deleteUnlimitData(payload = {}) {
  const body = {
    card_id: String(payload.card_id || '').trim()
  };

  if (getUseMock()) {
    await delay();
    if (!body.card_id) {
      return { Success: 'N', ErrorMessage: '請輸入要刪除的卡號 (card_id)' };
    }
    stateUnlimitRows = stateUnlimitRows.filter((r) => r.user_id !== body.card_id);
    return { Success: 'Y', user_id: body.card_id };
  }

  return postJson(`${BASE_URL}/deleteUnlimitData`, body);
}

/**
 * 4. POST /Report/rest/VipRoom/getBookingByUID?page=&rows=&sidx=&sord=
 * 依使用者編號查詢預約紀錄
 */
export async function getBookingByUID(payload = {}, query = {}) {
  const body = {
    user_id: String(payload.user_id || '').trim()
  };

  const page = Number(query.page) || 1;
  const rowsPerPage = Number(query.rows) || 10;

  if (getUseMock()) {
    await delay();
    const records = stateBookingRows.length;
    const total = Math.max(1, Math.ceil(records / rowsPerPage));
    const start = (page - 1) * rowsPerPage;
    const rows = stateBookingRows.slice(start, start + rowsPerPage);
    return {
      Success: 'Y',
      page,
      total,
      records,
      rows
    };
  }

  return postJson(`${BASE_URL}/getBookingByUID`, body, {
    page,
    rows: rowsPerPage,
    sidx: query.sidx || 'transaction_date',
    sord: query.sord || 'DESC'
  });
}

/**
 * 5. POST /Report/rest/VipRoom/booking
 * 貴賓室預約（購買）
 */
export async function booking(payload = {}) {
  const body = {
    card_id: String(payload.card_id || '').trim(),
    total_qty: Number(payload.total_qty) || 1
  };

  if (getUseMock()) {
    await delay();
    if (!body.card_id) {
      return { Success: 'N', ErrorMessage: '請輸入會員卡號 (card_id)' };
    }
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const timeStr = now.toTimeString().slice(0, 8);
    stateBookingRows.unshift({
      transaction_date: dateStr,
      transaction_time: timeStr,
      enter_date: `${dateStr} ${timeStr}`,
      exit_date: null,
      refund_date: null,
      total_qty: body.total_qty,
      access_id: 'test_user'
    });
    return { Success: 'Y', operator: 'test_user' };
  }

  return postJson(`${BASE_URL}/booking`, body);
}

/**
 * 6. POST /Report/rest/VipRoom/cancelbooking
 * 取消貴賓室預約（退款）
 */
export async function cancelbooking(payload = {}) {
  const body = {
    card_id: String(payload.card_id || '').trim()
  };

  if (getUseMock()) {
    await delay();
    if (!body.card_id) {
      return { Success: 'N', ErrorMessage: '請輸入會員卡號 (card_id)' };
    }
    if (stateBookingRows.length > 0) {
      stateBookingRows[0].refund_date = new Date()
        .toISOString()
        .replace('T', ' ')
        .slice(0, 19);
    }
    return { Success: 'Y', operator: 'test_user' };
  }

  return postJson(`${BASE_URL}/cancelbooking`, body);
}

/**
 * 7. POST /Report/rest/VipRoom/getVipMember?page=&rows=&sidx=&sord=
 * 取得貴賓會員資料
 */
export async function getVipMember(payload = {}, query = {}) {
  const body = {
    card_id: String(payload.card_id || '').trim(),
    fromDate: payload.fromDate || '',
    endDate: payload.endDate || '',
    searchCardId: String(payload.searchCardId || '').trim()
  };

  if (getUseMock()) {
    await delay();
    const key = (body.card_id || body.searchCardId).toLowerCase();
    const rows = mockVipMembers.filter((row) => {
      if (!key) return true;
      return (
        row.lpk01.toLowerCase().includes(key) ||
        row.lpk04.toLowerCase().includes(key)
      );
    });
    return { Success: 'Y', rows };
  }

  return postJson(`${BASE_URL}/getVipMember`, body, {
    page: query.page || 1,
    rows: query.rows || 10,
    sidx: query.sidx || 'lpk01',
    sord: query.sord || 'ASC'
  });
}