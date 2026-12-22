import axios from 'axios';
import {
  mockMemberProfile,
  mockVipRoomMember,
  mockPdMember,
  mockCampaignMember,
  mockVipRows,
  mockLYVipDtlRows,
  mockTYVipDtlRows,
  mockPointTransferRows,
  mockBetPointLogRows,
} from './mock/memberMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_MEMBER_DASHBOARD_USE_MOCK';

export const memberClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_MEMBER_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

memberClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'Member API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[memberClient] Session 驗證失敗或無權限:', status);
    }

    const err = new Error(message);
    err.status = status;
    err.data = error.response?.data;
    return Promise.reject(err);
  }
);

function readStorage(key) {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage errors
  }
}

export function getUseMock() {
  const saved = readStorage(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK !== undefined) {
    return String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
  }
  return true;
}

export function setUseMock(enabled) {
  writeStorage(MOCK_STORAGE_KEY, String(Boolean(enabled)));
}

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneData(val) {
  return JSON.parse(JSON.stringify(val));
}

const mockStore = {
  vipRows: cloneData(mockVipRows),
  transfers: cloneData(mockPointTransferRows),
  betLogs: cloneData(mockBetPointLogRows),
};

// 1. POST /Member/getMemberData
export async function getMemberData(payload = {}) {
  if (getUseMock()) {
    await delay();
    return { ...cloneData(mockMemberProfile), user_id: payload.card_id || mockMemberProfile.user_id };
  }
  const res = await memberClient.post('Member/getMemberData', payload);
  return res.data;
}

// 2. POST /Member/getMemberData4VipRoom
export async function getMemberData4VipRoom(payload = {}) {
  if (getUseMock()) {
    await delay();
    return cloneData(mockVipRoomMember);
  }
  const res = await memberClient.post('Member/getMemberData4VipRoom', payload);
  return res.data;
}

// 3. POST /Member/getMemberData4PD
export async function getMemberData4PD(payload = {}) {
  if (getUseMock()) {
    await delay();
    return cloneData(mockPdMember);
  }
  const res = await memberClient.post('Member/getMemberData4PD', payload);
  return res.data;
}

// 4. POST /Member/getMember4Campaign
export async function getMember4Campaign(payload = {}) {
  if (getUseMock()) {
    await delay();
    return cloneData(mockCampaignMember);
  }
  const res = await memberClient.post('Member/getMember4Campaign', payload);
  return res.data;
}

// 5. POST /Member/getVipData
export async function getVipData(payload = {}, paging = {}) {
  const { page = 1, rows = 20, sidx = 'user_id', sord = 'asc' } = paging;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      page,
      total: 1,
      records: mockStore.vipRows.length,
      rows: cloneData(mockStore.vipRows),
    };
  }
  const res = await memberClient.post('Member/getVipData', payload, {
    params: { page, rows, sidx, sord },
  });
  return res.data;
}

// 6. POST /Member/getLYVipDtl
export async function getLYVipDtl(payload = {}, paging = {}) {
  const { page = 1, rows = 20, sidx = 'transaction_date', sord = 'desc' } = paging;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: cloneData(mockLYVipDtlRows),
    };
  }
  const res = await memberClient.post('Member/getLYVipDtl', payload, {
    params: { page, rows, sidx, sord },
  });
  return res.data;
}

// 7. POST /Member/getTYVipDtl
export async function getTYVipDtl(payload = {}, paging = {}) {
  const { page = 1, rows = 20, sidx = 'transaction_date', sord = 'desc' } = paging;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: cloneData(mockTYVipDtlRows),
    };
  }
  const res = await memberClient.post('Member/getTYVipDtl', payload, {
    params: { page, rows, sidx, sord },
  });
  return res.data;
}

// 8. POST /Member/updateStatus
export async function updateStatus(payload = {}) {
  if (getUseMock()) {
    await delay();
    const target = mockStore.vipRows.find((r) => r.user_id === payload.user_id);
    if (target) {
      target.vip = target.vip === 'Y' ? 'N' : 'Y';
    }
    return { Success: 'Y' };
  }
  const res = await memberClient.post('Member/updateStatus', payload);
  return res.data;
}

// 9. POST /Member/getPointTransfer
export async function getPointTransfer(payload = {}, paging = {}) {
  const { page = 1, rows = 10, sidx = 'access_date', sord = 'desc' } = paging;
  if (getUseMock()) {
    await delay();
    const totalRecords = mockStore.transfers.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const start = (page - 1) * rows;
    return {
      Success: 'Y',
      page,
      total: totalPages,
      records: totalRecords,
      rows: cloneData(mockStore.transfers.slice(start, start + rows)),
    };
  }
  const res = await memberClient.post('Member/getPointTransfer', payload, {
    params: { page, rows, sidx, sord },
  });
  return res.data;
}

// 10. POST /Member/transferPoint
export async function transferPoint(payload = {}) {
  if (getUseMock()) {
    await delay();
    mockStore.transfers.unshift({
      old_card_id: payload.old_card_id || '',
      old_mcard_id: payload.old_card_id || '',
      old_card_point1: 300,
      old_card_point2: 0,
      new_card_id: payload.new_card_id || '',
      new_mcard_id: payload.new_card_id || '',
      new_card_point1: 1000,
      new_card_point2: 1300,
      is_delete: payload.is_delete || 'N',
      is_main_card: payload.is_main_card || 'N',
      invoice_no: payload.invoice_no || '',
      promote_amt: 0,
      access_id: 'davidchung',
      access_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
    });
    return { Success: 'Y' };
  }
  const res = await memberClient.post('Member/transferPoint', payload);
  return res.data;
}

// 11. POST /Member/runBetPoint
export async function runBetPoint(payload = {}) {
  if (getUseMock()) {
    await delay();
    mockStore.betLogs.unshift({
      tc_psa01: payload.counter_no || 'C101',
      tc_psa04: payload.sale_s_date || '2026-12-21',
      tc_psa13: '770800001001',
      tc_psa40: payload.reach_price || 2000,
      user_name: '王小明',
      point_base: 100,
      point: Number(payload.bet || 1) * 20,
    });
    return { Success: 'Y' };
  }
  const res = await memberClient.post('Member/runBetPoint', payload);
  return res.data;
}

// 12. POST /Member/showBetPointLog
export async function showBetPointLog(payload = {}) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: cloneData(mockStore.betLogs),
    };
  }
  const res = await memberClient.post('Member/showBetPointLog', payload);
  return res.data;
}