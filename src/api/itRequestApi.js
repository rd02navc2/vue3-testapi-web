import axios from 'axios';
import {
  mockStatisticRow,
  mockEmployeeProfile,
  mockITRequestList,
  mockITMailConfig,
} from './mock/itRequestMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_IT_REQUEST_DASHBOARD_USE_MOCK';

export const itRequestClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_IT_REQUEST_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

itRequestClient.interceptors.request.use((config) => {
  if (typeof FormData !== 'undefined' && config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type'];
  }
  return config;
});

itRequestClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'ITRequest API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[itRequestClient] Session 驗證失敗或無權限:', status);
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
  requests: cloneData(mockITRequestList),
  mailConfig: cloneData(mockITMailConfig),
};

function resolveStatusName(status) {
  const map = {
    '1': '主管確認中',
    '2': '審核1',
    '3': '審核2',
    '4': '審核完成',
    '5': '執行中',
    '6': '已結案',
    '7': '主管退回',
    '8': 'IT退回',
    '9': 'IT退回',
    A: '維護備註',
  };
  return map[status] || status || '';
}

// 1. POST /ITRequest/getStatistic0 — 取得統計資訊 (分頁版本)
export async function getStatistic0(payload = {}, paging = {}) {
  const { page = 1, rows = 10 } = paging;
  const { sale_s_date = '', sale_e_date = '' } = payload;

  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      page,
      total: 1,
      records: 1,
      rows: [cloneData(mockStatisticRow)],
    };
  }

  const params = new URLSearchParams({
    page: String(page),
    rows: String(rows),
    sale_s_date: String(sale_s_date),
    sale_e_date: String(sale_e_date),
  });

  const res = await itRequestClient.post('ITRequest/getStatistic0', params, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
  });
  return res.data;
}

// 2. POST /ITRequest/getStatistic — 取得統計資訊
export async function getStatistic(params = {}) {
  const { sale_s_date = '', sale_e_date = '' } = params;

  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      page: 1,
      total: 1,
      records: 1,
      rows: [cloneData(mockStatisticRow)],
    };
  }

  const res = await itRequestClient.post('ITRequest/getStatistic', null, {
    params: { sale_s_date, sale_e_date },
  });
  return res.data;
}

// 3. POST /ITRequest/getEmployeeByLoginID — 依登入編號取得員工資訊
export async function getEmployeeByLoginID(payload = {}) {
  if (getUseMock()) {
    await delay();
    return cloneData(mockEmployeeProfile);
  }

  const res = await itRequestClient.post('ITRequest/getEmployeeByLoginID', payload);
  return res.data;
}

// 4. POST /ITRequest/saveITRequest — 儲存資訊需求單
export async function saveITRequest(payload = {}) {
  if (getUseMock()) {
    await delay();
    const requestNo = payload.request_no || `20261221${String(Date.now()).slice(-7)}`;
    const existingIdx = mockStore.requests.findIndex((r) => r.request_no === requestNo);
    const record = {
      request_no: requestNo,
      request_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
      apply_id: payload.apply_id || 'davidchung',
      apply_name: payload.apply_name || '鍾大衛',
      apply_dept: payload.apply_dept || '數位研發部',
      status: '1',
      status_name: '主管確認中',
      request_brief: payload.request_brief || '',
      request_detail: payload.request_detail || '',
      it_memo: '',
      is_pos: payload.is_pos || 'N',
      counter_no: payload.counter_no || '',
      counter_name: payload.counter_name || '',
      expect_date: payload.expect_date || '',
      is_attachment: payload.a00_file || payload.a01_file ? 'Y' : 'N',
      it_attachment: 'N',
      complete_it_date: null,
      a00_file: payload.a00_file || '',
      a01_file: payload.a01_file || '',
      a02_file: '',
      a03_file: '',
      apply_dept_manager1: payload.apply_dept_manager1 || '',
      apply_dept_manager1_id: payload.apply_dept_manager1_id || '',
      apply_dept_manager1_email: payload.apply_dept_manager1_email || '',
      apply_dept_manager2: payload.apply_dept_manager2 || '',
      apply_dept_manager2_id: payload.apply_dept_manager2_id || '',
      apply_dept_manager2_email: payload.apply_dept_manager2_email || '',
    };

    if (existingIdx >= 0) {
      mockStore.requests[existingIdx] = { ...mockStore.requests[existingIdx], ...record };
    } else {
      mockStore.requests.unshift(record);
    }

    return { Success: 'Y', request_no: requestNo };
  }

  const res = await itRequestClient.post('ITRequest/saveITRequest', payload);
  return res.data;
}

// 5. POST /ITRequest/getITRequest — 取得資訊需求單清單
export async function getITRequest(payload = {}, paging = {}) {
  const { page = 1, rows = 100 } = paging;
  const { sKey = '', status = 'ALL', sSidx = 'request_no' } = payload;

  if (getUseMock()) {
    await delay();
    const key = String(sKey || '').trim().toLowerCase();
    const filtered = mockStore.requests.filter((r) => {
      const matchStatus = !status || status === 'ALL' || r.status === status;
      const matchKey =
        !key ||
        String(r.request_no || '').toLowerCase().includes(key) ||
        String(r.request_brief || '').toLowerCase().includes(key) ||
        String(r.apply_name || '').toLowerCase().includes(key);
      return matchStatus && matchKey;
    });
    return {
      Success: 'Y',
      page,
      total: Math.max(1, Math.ceil(filtered.length / rows)),
      records: filtered.length,
      rows: cloneData(filtered.slice((page - 1) * rows, page * rows)),
    };
  }

  const res = await itRequestClient.post(
    'ITRequest/getITRequest',
    { sKey, status, sSidx },
    { params: { page, rows } }
  );
  return res.data;
}

// 6. POST /ITRequest/getITRequestByNo — 依單號取得資訊需求單明細
export async function getITRequestByNo(payload = {}) {
  const { request_no = '' } = payload;

  if (getUseMock()) {
    await delay();
    const found =
      mockStore.requests.find((r) => r.request_no === request_no) || mockStore.requests[0];
    return {
      Success: 'Y',
      login_id: 'davidchung',
      isIT: 'Y',
      FileDir: '/upload/ITRequest',
      approve_it_manager1_id: ['itmgr1'],
      approve_it_manager2_id: ['itmgr2'],
      receive_it_id: ['davidchung', 'ithelp'],
      ...cloneData(found),
    };
  }

  const res = await itRequestClient.post('ITRequest/getITRequestByNo', { request_no });
  return res.data;
}

// 7. POST /ITRequest/doReturn — 駁回資訊需求單
export async function doReturn(payload = {}) {
  if (getUseMock()) {
    await delay();
    const target = mockStore.requests.find((r) => r.request_no === payload.request_no);
    if (target) {
      target.status = payload.status === '1' ? '7' : '8';
      target.status_name = resolveStatusName(target.status);
    }
    return { Success: 'Y' };
  }

  const res = await itRequestClient.post('ITRequest/doReturn', payload);
  return res.data;
}

// 8. POST /ITRequest/doApprove — 核准資訊需求單
export async function doApprove(payload = {}) {
  if (getUseMock()) {
    await delay();
    const target = mockStore.requests.find((r) => r.request_no === payload.request_no);
    if (target) {
      const nextMap = { '1': '2', '2': '3', '3': '4', '4': '5', '5': '6' };
      target.status = nextMap[payload.status] || '6';
      target.status_name = resolveStatusName(target.status);
      if (payload.it_memo) target.it_memo = payload.it_memo;
    }
    return { Success: 'Y' };
  }

  const res = await itRequestClient.post('ITRequest/doApprove', payload);
  return res.data;
}

// 9. POST /ITRequest/saveITMemo — 儲存資訊備註
export async function saveITMemo(payload = {}) {
  if (getUseMock()) {
    await delay();
    const target = mockStore.requests.find((r) => r.request_no === payload.request_no);
    if (target) {
      target.it_memo = payload.it_memo || '';
      target.a02_file = payload.a02_file || '';
      target.a03_file = payload.a03_file || '';
      target.it_attachment = target.a02_file || target.a03_file ? 'Y' : 'N';
    }
    return { Success: 'Y' };
  }

  const res = await itRequestClient.post('ITRequest/saveITMemo', payload);
  return res.data;
}

// 10. POST /ITRequest/getITMail — 取得資訊郵件設定
export async function getITMail(payload = {}) {
  if (getUseMock()) {
    await delay();
    return cloneData(mockStore.mailConfig);
  }

  const res = await itRequestClient.post('ITRequest/getITMail', payload);
  return res.data;
}

// 11. POST /ITRequest/saveITMail — 儲存資訊郵件設定
export async function saveITMail(payload = {}) {
  if (getUseMock()) {
    await delay();
    mockStore.mailConfig = {
      Success: 'Y',
      itconfirm1: payload.itconfirm1 || '',
      itconfirm2: payload.itconfirm2 || '',
      itreceive: payload.itreceive || '',
    };
    return { Success: 'Y' };
  }

  const res = await itRequestClient.post('ITRequest/saveITMail', payload);
  return res.data;
}

// 12. POST /ITRequest/uploadImage — 上傳檔案 (主檔)
export async function uploadImage(file) {
  if (getUseMock()) {
    await delay();
    const ext = file?.name?.includes('.') ? file.name.split('.').pop() : 'png';
    return {
      Success: 'Y',
      FileDir: '/upload/ITRequestTemp',
      FileName: `MOCK_MAIN_${Date.now()}.${ext}`,
      RemoteResult: '{"Success":"Y"}',
    };
  }

  const formData = new FormData();
  formData.append('file', file);
  const res = await itRequestClient.post('ITRequest/uploadImage', formData);
  return res.data;
}

// 13. POST /ITRequest/uploadImage1 — 上傳檔案 (副檔)
export async function uploadImage1(file) {
  if (getUseMock()) {
    await delay();
    const ext = file?.name?.includes('.') ? file.name.split('.').pop() : 'png';
    return {
      Success: 'Y',
      FileDir: '/upload/ITRequestTemp',
      FileName: `MOCK_SUB_${Date.now()}.${ext}`,
      RemoteResult: '{"Success":"Y"}',
    };
  }

  const formData = new FormData();
  formData.append('file', file);
  const res = await itRequestClient.post('ITRequest/uploadImage1', formData);
  return res.data;
}