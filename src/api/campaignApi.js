import axios from 'axios';
import {
  mockCampaignSets,
  mockCampaignRedeemRows,
  mockCampaignStatistics,
} from './mock/campaignMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_CAMPAIGN_DASHBOARD_USE_MOCK';

// 不幫你補 /rest，直接以 VITE_CAMPAIGN_API_BASE 或 /Campaign 為基底
export const campaignClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_CAMPAIGN_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

campaignClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'Campaign API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[campaignClient] Session 驗證失敗或無權限:', status);
    }

    return Promise.reject(new Error(message));
  }
);

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_MOCK !== undefined) {
    return String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
  }
  return true;
}

export function setUseMock(enabled) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(enabled)));
}

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneData(val) {
  return JSON.parse(JSON.stringify(val));
}

// 1. GET /Campaign/getCampaignSet — 取得活動設定清單
export async function getCampaignSet(params = {}) {
  const { page = 1, rows = 10, sidx = '', sord = '' } = params;
  if (getUseMock()) {
    await delay();
    const list = cloneData(mockCampaignSets);
    const totalRecords = list.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * rows;
    return {
      Success: 'Y',
      page: safePage,
      total: totalPages,
      records: totalRecords,
      rows: list.slice(start, start + rows),
    };
  }
  const res = await campaignClient.get('Campaign/getCampaignSet', {
    params: { page, rows, sidx, sord },
  });
  return res.data;
}

// 2. GET /Campaign/getCampaignSetBySN — 依編號取得活動設定
export async function getCampaignSetBySN(sno = '') {
  if (getUseMock()) {
    await delay();
    const found = mockCampaignSets.find((item) => item.sno === sno) || mockCampaignSets[0] || {};
    return {
      Success: 'Y',
      ...cloneData(found),
    };
  }
  const res = await campaignClient.get('Campaign/getCampaignSetBySN', {
    params: { sno },
  });
  return res.data;
}

// 3. POST /Campaign/saveCampaignSet — 儲存活動設定
export async function saveCampaignSet(payload = {}) {
  if (getUseMock()) {
    await delay();
    const idx = mockCampaignSets.findIndex((item) => item.sno === payload.sno);
    const normalized = {
      ...payload,
      access_id: 'MOCK_USER',
      access_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
    };
    if (idx >= 0) {
      mockCampaignSets[idx] = { ...mockCampaignSets[idx], ...normalized };
    } else {
      mockCampaignSets.unshift(normalized);
    }
    return {
      Success: 'Y',
      Message: `[Mock] 活動設定 ${payload.sno} 已儲存`,
    };
  }
  const res = await campaignClient.post('Campaign/saveCampaignSet', payload);
  return res.data;
}

// 4. GET /Campaign/getCampaignSetCombo — 取得活動設定下拉選單
export async function getCampaignSetCombo() {
  if (getUseMock()) {
    await delay();
    const activeOptions = mockCampaignSets
      .filter((item) => item.is_active === 'Y')
      .map((item) => ({
        value: item.sno,
        text: item.campaign_name,
      }));
    return [
      { value: '', text: '- 請選擇 -' },
      ...activeOptions,
    ];
  }
  const res = await campaignClient.get('Campaign/getCampaignSetCombo');
  return res.data;
}

// 5. POST /Campaign/getCampaign — 取得活動兌換記錄
export async function getCampaign(payload = {}, paging = {}) {
  const { page = 1, rows = 10 } = paging;
  const { user_id = '', sno = '' } = payload;
  if (getUseMock()) {
    await delay();
    const filtered = mockCampaignRedeemRows.filter((r) => {
      if (user_id && !String(r.user_id || '').includes(user_id)) return false;
      if (sno && String(r.sno || '') !== sno) return false;
      return true;
    });
    const list = cloneData(filtered);
    const totalRecords = list.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * rows;
    return {
      Success: 'Y',
      page: safePage,
      total: totalPages,
      records: totalRecords,
      rows: list.slice(start, start + rows),
    };
  }
  const res = await campaignClient.post(
    'Campaign/getCampaign',
    { user_id, sno },
    { params: { page, rows } }
  );
  return res.data;
}

// 6. POST /Campaign/saveCampaign — 儲存活動兌換記錄
export async function saveCampaign(payload = {}) {
  const {
    card_id = '',
    user_id = '',
    name = '',
    sno = '',
    unit = 1,
    center = '',
    vip_level = '',
    card_level = '',
  } = payload;
  if (getUseMock()) {
    await delay();
    const camp = mockCampaignSets.find((c) => c.sno === sno);
    mockCampaignRedeemRows.unshift({
      transaction_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
      sno,
      campaign_name: camp?.campaign_name || sno,
      unit: Number(unit) || 1,
      access_id: 'MOCK_USER',
      user_id: user_id || card_id,
    });
    return {
      Success: 'Y',
      Message: `[Mock] 已儲存活動兌換記錄（${sno}，份數 ${unit}）`,
    };
  }
  const res = await campaignClient.post('Campaign/saveCampaign', {
    card_id,
    user_id,
    name,
    sno,
    unit: Number(unit) || 0,
    center,
    vip_level,
    card_level,
  });
  return res.data;
}

// 7. POST /Campaign/getStatistics — 取得活動統計資料
export async function getStatistics(payload = {}) {
  const { sale_s_date = '', sale_e_date = '', sno = '' } = payload;
  if (getUseMock()) {
    await delay();
    const filtered = sno
      ? mockCampaignStatistics.filter((item) => item.sno === sno)
      : mockCampaignStatistics;
    const rows = cloneData(filtered);
    return {
      Success: 'Y',
      rows,
      list0: rows.map((r) => r.campaign_name),
      list1: rows.map((r) => r.redeem_count),
      list2: rows.map((r) => r.redeem_sum),
    };
  }
  const res = await campaignClient.post('Campaign/getStatistics', {
    sale_s_date,
    sale_e_date,
    sno,
  });
  return res.data;
}