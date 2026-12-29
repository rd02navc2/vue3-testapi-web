// src/api/memberApi.js
import { mockCardIndex, mockMembers } from './mock/memberMockData.js';

const MOCK_STORAGE_KEY = 'member_dashboard_use_mock';
const APP_MEMBER_ROOT = '/Surrounding/rest/app/Member';
const POS2_MEMBER_ROOT = '/Surrounding/rest/pos2/Member';

let stateMembers = Object.fromEntries(
  Object.entries(mockMembers).map(([k, v]) => [
    k,
    {
      ...v,
      cards: v.cards.map((c) => ({ ...c })),
      pointHistory: v.pointHistory.map((h) => ({ ...h }))
    }
  ])
);

let stateCardIndex = Object.fromEntries(
  Object.entries(mockCardIndex).map(([k, v]) => [k, { ...v }])
);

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

function parseSafely(rawText, status) {
  if (!rawText) return {};
  try {
    return JSON.parse(rawText);
  } catch {
    return { rawText, status };
  }
}

async function requestApi(fullPath, options = {}) {
  const response = await fetch(fullPath, {
    method: options.method || 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(options.headers || {})
    }
  });

  const rawText = await response.text();
  const data = parseSafely(rawText, response.status);

  if (!response.ok) {
    const message = data.message || rawText || `HTTP ${response.status}`;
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

function findMemberByIdNo(idNo) {
  const target = String(idNo || '').trim();
  return Object.values(stateMembers).find((m) => m.idNo === target) || null;
}

function findMemberByCardId(cardId) {
  const target = String(cardId || '').trim();
  const idx = stateCardIndex[target];
  if (idx && stateMembers[idx.memberId]) {
    return stateMembers[idx.memberId];
  }
  return (
    Object.values(stateMembers).find((m) =>
      m.cards.some((c) => c.lpj03 === target)
    ) || null
  );
}

function toContactPayload(member) {
  return {
    lpk01: member.memberId,
    lpk03: member.idNo,
    lpk04: member.name,
    lpk18: member.mobile,
    email: member.email,
    addr: member.addr,
    totalLsm08: member.totalLsm08,
    vipLevel: member.vipLevel
  };
}

// ==================== App Member API (15 支) ====================

/**
 * 1. GET /Surrounding/rest/app/Member/isExistLPK/{sMemberID}
 */
export async function isExistLPK(memberId) {
  const id = encodeURIComponent(String(memberId || '').trim());
  if (getUseMock()) {
    await delay();
    const exists = Boolean(stateMembers[String(memberId || '').trim()]);
    return { ok: true, data: { code: '0', message: 'finished', exists } };
  }
  return requestApi(`${APP_MEMBER_ROOT}/isExistLPK/${id}`);
}

/**
 * 2. GET /Surrounding/rest/app/Member/addTempMember/{sCenter}/{sMemberID}
 */
export async function addTempMember(center, memberId) {
  const c = encodeURIComponent(String(center || '').trim());
  const id = encodeURIComponent(String(memberId || '').trim());
  if (getUseMock()) {
    await delay();
    const key = String(memberId || '').trim();
    if (!stateMembers[key]) {
      const cardId = `TMP_${key}`;
      stateMembers[key] = {
        memberId: key,
        idNo: '',
        name: '臨時會員',
        center: String(center || '').trim(),
        accountStatus: '000',
        mobile: '',
        email: '',
        addr: '',
        vipLevel: 0,
        totalLsm08: 0,
        mainCardId: cardId,
        points: 0,
        cards: [{ lpj01: key, lpj02: '000', lpj03: cardId, lpj12: 0 }],
        pointHistory: []
      };
    }
    return { ok: true, data: { code: '0', message: 'finished', memberId: key } };
  }
  return requestApi(`${APP_MEMBER_ROOT}/addTempMember/${c}/${id}`);
}

/**
 * 3. GET /Surrounding/rest/app/Member/addRSTempMember/{sCenter}/{sMemberID}
 */
export async function addRSTempMember(center, memberId) {
  const c = encodeURIComponent(String(center || '').trim());
  const id = encodeURIComponent(String(memberId || '').trim());
  if (getUseMock()) {
    await delay();
    const key = String(memberId || '').trim();
    if (stateMembers[key]) {
      return { ok: false, status: 400, code: '400', message: `${key} 已存在` };
    }
    const cardId = `RS_${key}`;
    stateMembers[key] = {
      memberId: key,
      idNo: '',
      name: 'RS臨時會員',
      center: String(center || '').trim(),
      accountStatus: '000',
      mobile: '',
      email: '',
      addr: '',
      vipLevel: 0,
      totalLsm08: 0,
      mainCardId: cardId,
      points: 0,
      cards: [{ lpj01: key, lpj02: '000', lpj03: cardId, lpj12: 0 }],
      pointHistory: []
    };
    return { ok: true, data: { code: '0', message: 'finished', memberId: key } };
  }
  return requestApi(`${APP_MEMBER_ROOT}/addRSTempMember/${c}/${id}`);
}

/**
 * 4. GET /Surrounding/rest/app/Member/updMemberContact/{sMemberID}
 */
export async function updMemberContact(memberId, contact = {}) {
  const id = encodeURIComponent(String(memberId || '').trim());
  if (getUseMock()) {
    await delay();
    const key = String(memberId || '').trim();
    const target = stateMembers[key];
    if (!target) {
      return { ok: false, status: 404, code: '404', message: `${key} 不存在` };
    }
    target.mobile = contact.mobile ?? target.mobile;
    target.email = contact.email ?? target.email;
    target.addr = contact.addr ?? target.addr;
    return { ok: true, data: { code: '0', message: 'finished', member: toContactPayload(target) } };
  }
  const qs = new URLSearchParams();
  if (contact.mobile) qs.set('mobile', contact.mobile);
  if (contact.email) qs.set('email', contact.email);
  if (contact.addr) qs.set('addr', contact.addr);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  return requestApi(`${APP_MEMBER_ROOT}/updMemberContact/${id}${query}`);
}

/**
 * 5. GET /Surrounding/rest/app/Member/getAllCardByMemberID/{sMemberID}
 */
export async function getAllCardByMemberID(memberId) {
  const id = encodeURIComponent(String(memberId || '').trim());
  if (getUseMock()) {
    await delay();
    const target = stateMembers[String(memberId || '').trim()];
    return { ok: true, data: { code: '0', message: 'finished', cards: target?.cards || [] } };
  }
  return requestApi(`${APP_MEMBER_ROOT}/getAllCardByMemberID/${id}`);
}

/**
 * 6. GET /Surrounding/rest/app/Member/getAllCardByID/{sID}
 */
export async function getAllCardByID(idNo) {
  const id = encodeURIComponent(String(idNo || '').trim());
  if (getUseMock()) {
    await delay();
    const target = findMemberByIdNo(idNo);
    return { ok: true, data: { code: '0', message: 'finished', cards: target?.cards || [] } };
  }
  return requestApi(`${APP_MEMBER_ROOT}/getAllCardByID/${id}`);
}

/**
 * 7. GET /Surrounding/rest/app/Member/getPointByMemberID/{sMemberID}
 */
export async function getPointByMemberID(memberId) {
  const id = encodeURIComponent(String(memberId || '').trim());
  if (getUseMock()) {
    await delay();
    const target = stateMembers[String(memberId || '').trim()];
    return {
      ok: true,
      data: {
        code: target ? '0' : '404',
        message: target ? 'finished' : 'not_found',
        memberId: String(memberId || '').trim(),
        points: target?.points ?? 0
      }
    };
  }
  return requestApi(`${APP_MEMBER_ROOT}/getPointByMemberID/${id}`);
}

/**
 * 8. GET /Surrounding/rest/app/Member/getPointByID/{sID}
 */
export async function getPointByID(idNo) {
  const id = encodeURIComponent(String(idNo || '').trim());
  if (getUseMock()) {
    await delay();
    const target = findMemberByIdNo(idNo);
    return {
      ok: true,
      data: {
        code: target ? '0' : '404',
        message: target ? 'finished' : 'not_found',
        idNo: String(idNo || '').trim(),
        points: target?.points ?? 0
      }
    };
  }
  return requestApi(`${APP_MEMBER_ROOT}/getPointByID/${id}`);
}

/**
 * 9. GET /Surrounding/rest/app/Member/doHouseHold/{sTempMemberID}/{sID}
 */
export async function doHouseHold(tempMemberId, idNo) {
  const tempId = encodeURIComponent(String(tempMemberId || '').trim());
  const id = encodeURIComponent(String(idNo || '').trim());
  if (getUseMock()) {
    await delay();
    const temp = stateMembers[String(tempMemberId || '').trim()];
    const formal = findMemberByIdNo(idNo);
    if (!temp || !formal) {
      return { ok: false, status: 400, code: '400', message: '歸戶檢核失敗：找不到臨時或正式會員' };
    }
    formal.points += temp.points;
    formal.cards = [...formal.cards, ...temp.cards];
    temp.accountStatus = 'MERGED';
    temp.points = 0;
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        formalMemberId: formal.memberId,
        points: formal.points
      }
    };
  }
  return requestApi(`${APP_MEMBER_ROOT}/doHouseHold/${tempId}/${id}`);
}

/**
 * 10. GET /Surrounding/rest/app/Member/doFormal/{sTempMemberID}
 */
export async function doFormal(tempMemberId) {
  const id = encodeURIComponent(String(tempMemberId || '').trim());
  if (getUseMock()) {
    await delay();
    const temp = stateMembers[String(tempMemberId || '').trim()];
    if (!temp) {
      return { ok: false, status: 404, code: '404', message: '臨時會員不存在' };
    }
    temp.accountStatus = '001';
    temp.name = '正式會員';
    return { ok: true, data: { code: '0', message: 'finished', memberId: temp.memberId } };
  }
  return requestApi(`${APP_MEMBER_ROOT}/doFormal/${id}`);
}

/**
 * 11. GET /Surrounding/rest/app/Member/getPointHistByMemberID/{sMemberID}
 */
export async function getPointHistByMemberID(memberId) {
  const id = encodeURIComponent(String(memberId || '').trim());
  if (getUseMock()) {
    await delay();
    const target = stateMembers[String(memberId || '').trim()];
    return {
      ok: true,
      data: { code: '0', message: 'finished', history: target?.pointHistory || [] }
    };
  }
  return requestApi(`${APP_MEMBER_ROOT}/getPointHistByMemberID/${id}`);
}

/**
 * 12. GET /Surrounding/rest/app/Member/getMemberContact/{sMemberID}
 */
export async function getMemberContact(memberId) {
  const id = encodeURIComponent(String(memberId || '').trim());
  if (getUseMock()) {
    await delay();
    const target = stateMembers[String(memberId || '').trim()];
    if (!target) {
      return { ok: false, status: 404, code: '404', message: '會員不存在' };
    }
    return { ok: true, data: { code: '0', message: 'finished', contact: toContactPayload(target) } };
  }
  return requestApi(`${APP_MEMBER_ROOT}/getMemberContact/${id}`);
}

/**
 * 13. GET /Surrounding/rest/app/Member/getMemberContactByID/{sID}
 */
export async function getMemberContactByID(idNo) {
  const id = encodeURIComponent(String(idNo || '').trim());
  if (getUseMock()) {
    await delay();
    const target = findMemberByIdNo(idNo);
    if (!target) {
      return { ok: false, status: 404, code: '404', message: '查無此身分證會員' };
    }
    return { ok: true, data: { code: '0', message: 'finished', contact: toContactPayload(target) } };
  }
  return requestApi(`${APP_MEMBER_ROOT}/getMemberContactByID/${id}`);
}

/**
 * 14. GET /Surrounding/rest/app/Member/getMemberContactByCardID/{sCardID}
 */
export async function getMemberContactByCardID(cardId) {
  const id = encodeURIComponent(String(cardId || '').trim());
  if (getUseMock()) {
    await delay();
    const target = findMemberByCardId(cardId);
    if (!target) {
      return { ok: false, status: 404, code: '404', message: '查無此卡號會員' };
    }
    return { ok: true, data: { code: '0', message: 'finished', contact: toContactPayload(target) } };
  }
  return requestApi(`${APP_MEMBER_ROOT}/getMemberContactByCardID/${id}`);
}

/**
 * 15. GET /Surrounding/rest/app/Member/getMainCard/{sCardID}
 */
export async function getMainCard(cardId) {
  const id = encodeURIComponent(String(cardId || '').trim());
  if (getUseMock()) {
    await delay();
    const target = findMemberByCardId(cardId);
    if (!target) {
      return { ok: false, status: 404, code: '404', message: '查無主卡資料' };
    }
    return {
      ok: true,
      data: { code: '0', message: 'finished', mainCardId: target.mainCardId, lpk01: target.memberId }
    };
  }
  return requestApi(`${APP_MEMBER_ROOT}/getMainCard/${id}`);
}

// ==================== POS2 MemberController API (1 支) ====================

/**
 * 16. GET /Surrounding/rest/pos2/Member/getMemberByCardID/{cardID}
 */
export async function pos2GetMemberByCardID(cardId) {
  const id = encodeURIComponent(String(cardId || '').trim());
  if (getUseMock()) {
    await delay();
    const hit = stateCardIndex[String(cardId || '').trim()];
    if (!hit) {
      return { ok: true, data: { code: '404', message: 'not_found', card_id: String(cardId || '').trim() } };
    }
    return { ok: true, data: { ...hit } };
  }
  return requestApi(`${POS2_MEMBER_ROOT}/getMemberByCardID/${id}`);
}

export function getMockMemberSnapshot() {
  return Object.values(stateMembers).map((m) => ({
    memberId: m.memberId,
    idNo: m.idNo || '-',
    name: m.name,
    accountStatus: m.accountStatus,
    points: m.points,
    mainCardId: m.mainCardId,
    mobile: m.mobile || '-'
  }));
}