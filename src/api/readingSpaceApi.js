// src/api/readingSpaceApi.js
import {
  mockUnlimitRows,
  mockMemberLookup,
  mockRsParam,
  mockRsTempCard,
  mockNowRows,
  mockStatisticsRows,
  mockRsMemberRows
} from './mock/readingSpaceMockData.js';

const MOCK_STORAGE_KEY = 'reading_space_use_mock';
const BASE_URL = '/Report/rest/ReadingSpace';

let stateUnlimitRows = mockUnlimitRows.map((item) => ({ ...item }));
let stateRsParam = { ...mockRsParam };
let stateRsTempCard = { ...mockRsTempCard };
let stateNowRows = mockNowRows.map((item) => ({ ...item }));

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setUseMock(flag) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(flag)));
}

function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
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
 * 1. POST /Report/rest/ReadingSpace/getUnlimitData
 */
export async function getUnlimitData(payload = {}) {
  if (getUseMock()) {
    await delay();
    const key = String(payload.sCardID || '').trim().toLowerCase();
    const rows = key
      ? stateUnlimitRows.filter(
          (r) =>
            r.user_id.toLowerCase().includes(key) ||
            r.user_name.toLowerCase().includes(key) ||
            (r.card_no || '').toLowerCase().includes(key)
        )
      : stateUnlimitRows;
    return { Success: 'Y', rows };
  }
  return postJson(`${BASE_URL}/getUnlimitData`, payload);
}

/**
 * 2. POST /Report/rest/ReadingSpace/getRSParam
 */
export async function getRSParam(payload = {}) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      member_limit: stateRsParam.member_limit,
      minus_point: stateRsParam.minus_point
    };
  }
  return postJson(`${BASE_URL}/getRSParam`, payload);
}

/**
 * 3. POST /Report/rest/ReadingSpace/saveRSParam
 * 後端以 request.getParameter 讀取 member_limit、minus_point，故同步放入 queryParams
 */
export async function saveRSParam(payload = {}) {
  if (getUseMock()) {
    await delay();
    stateRsParam = {
      member_limit: Number(payload.member_limit) || 0,
      minus_point: Number(payload.minus_point) || 0
    };
    return { Success: 'Y' };
  }
  return postJson(`${BASE_URL}/saveRSParam`, payload, {
    member_limit: payload.member_limit,
    minus_point: payload.minus_point
  });
}

/**
 * 4. POST /Report/rest/ReadingSpace/getRSTempCard
 */
export async function getRSTempCard(payload = {}) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      old_temp_card_from: stateRsTempCard.old_temp_card_from,
      old_temp_card_to: stateRsTempCard.old_temp_card_to
    };
  }
  return postJson(`${BASE_URL}/getRSTempCard`, payload);
}

/**
 * 5. POST /Report/rest/ReadingSpace/saveRSTempCard
 * 後端以 request.getParameter 讀取 new_temp_card_from、new_temp_card_to
 */
export async function saveRSTempCard(payload = {}) {
  if (getUseMock()) {
    await delay();
    const fromVal = Number(payload.new_temp_card_from) || 1;
    const toVal = Number(payload.new_temp_card_to) || fromVal;
    if (toVal < fromVal) {
      return { Success: 'N', ErrorMessage: '結束卡號不得小於起始卡號' };
    }
    stateRsTempCard = {
      old_temp_card_from: fromVal,
      old_temp_card_to: toVal
    };
    return { Success: 'Y' };
  }
  return postJson(`${BASE_URL}/saveRSTempCard`, payload, {
    new_temp_card_from: payload.new_temp_card_from,
    new_temp_card_to: payload.new_temp_card_to
  });
}

/**
 * 6. POST /Report/rest/ReadingSpace/insertUnlimitData
 */
export async function insertUnlimitData(payload = {}) {
  if (getUseMock()) {
    await delay();
    const cardId = String(payload.card_id || '').trim();
    if (!cardId) {
      return { Success: 'N', ErrorMessage: '請輸入卡號 card_id' };
    }
    const member = mockMemberLookup[cardId];
    if (!member) {
      return { Success: 'N', ErrorMessage: `會員主檔找不到 ${cardId} 的會員資料` };
    }
    const exists = stateUnlimitRows.some((r) => r.user_id === member.user_id);
    if (exists) {
      return { Success: 'N', ErrorMessage: `${cardId} ${member.user_name} 員工資料已存在` };
    }
    stateUnlimitRows.push({
      user_id: member.user_id,
      user_name: member.user_name,
      card_no: cardId
    });
    return { Success: 'Y', user_id: member.user_id };
  }
  return postJson(`${BASE_URL}/insertUnlimitData`, payload);
}

/**
 * 7. POST /Report/rest/ReadingSpace/deleteUnlimitData
 */
export async function deleteUnlimitData(payload = {}) {
  if (getUseMock()) {
    await delay();
    const targetId = String(payload.card_id || '').trim();
    stateUnlimitRows = stateUnlimitRows.filter(
      (r) => r.user_id !== targetId && r.card_no !== targetId
    );
    return { Success: 'Y', user_id: targetId };
  }
  return postJson(`${BASE_URL}/deleteUnlimitData`, payload);
}

/**
 * 8. POST /Report/rest/ReadingSpace/getNowData
 */
export async function getNowData(payload = {}) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: stateNowRows.map((item) => ({ ...item }))
    };
  }
  return postJson(`${BASE_URL}/getNowData`, payload);
}

/**
 * 9. POST /Report/rest/ReadingSpace/updateStatus
 */
export async function updateStatus(payload = {}) {
  if (getUseMock()) {
    await delay();
    const userId = String(payload.user_id || '').trim();
    const target = stateNowRows.find((r) => r.user_id === userId);
    if (!target) {
      return { Success: 'N', ErrorMessage: `找不到會員 ${userId} 的即時紀錄` };
    }
    const nowStr = formatNow();
    if (String(target.in_room).toUpperCase() === 'Y') {
      target.in_room = 'N';
      target.exit_date = nowStr;
      return {
        Success: 'Y',
        enter_date: target.enter_date || null,
        exit_date: nowStr
      };
    }
    target.in_room = 'Y';
    target.enter_date = nowStr;
    return {
      Success: 'Y',
      enter_date: nowStr,
      exit_date: target.exit_date || null
    };
  }
  return postJson(`${BASE_URL}/updateStatus`, payload);
}

/**
 * 10. POST /Report/rest/ReadingSpace/getStatistics
 */
export async function getStatistics(payload = {}, query = {}) {
  if (getUseMock()) {
    await delay();
    const fromDate = (payload.from_date || '').trim();
    const endDate = (payload.end_date || '').trim();
    let rows = mockStatisticsRows.filter((r) => {
      if (fromDate && r.transaction_date < fromDate) return false;
      if (endDate && r.transaction_date > endDate) return false;
      return true;
    });
    const sidx = query.sidx || 'transaction_date';
    const dir = String(query.sord || 'ASC').toUpperCase() === 'DESC' ? -1 : 1;
    rows = [...rows].sort((a, b) => (a[sidx] > b[sidx] ? dir : a[sidx] < b[sidx] ? -dir : 0));
    return { Success: 'Y', rows };
  }
  return postJson(`${BASE_URL}/getStatistics`, payload, {
    sidx: query.sidx,
    sord: query.sord
  });
}

/**
 * 11. POST /Report/rest/ReadingSpace/getRSMember
 */
export async function getRSMember(payload = {}, query = {}) {
  if (getUseMock()) {
    await delay();
    const cardId = String(payload.card_id || '').trim();
    if (cardId && !mockMemberLookup[cardId]) {
      return { Success: 'N', ErrorMessage: `找不到 ${cardId} 的會員資料` };
    }
    const searchCard = String(payload.search_card_id || '').trim().toLowerCase();
    let rows = mockRsMemberRows.filter((r) => {
      if (searchCard && !r.lpk01.toLowerCase().includes(searchCard) && !r.lpk04.toLowerCase().includes(searchCard)) {
        return false;
      }
      return true;
    });
    const sidx = query.sidx || 'rec_cnt';
    const dir = String(query.sord || 'DESC').toUpperCase() === 'ASC' ? 1 : -1;
    rows = [...rows].sort((a, b) => (a[sidx] > b[sidx] ? dir : a[sidx] < b[sidx] ? -dir : 0));
    return { Success: 'Y', rows };
  }
  return postJson(`${BASE_URL}/getRSMember`, payload, {
    page: query.page,
    rows: query.rows,
    sidx: query.sidx,
    sord: query.sord
  });
}