import axios from 'axios';
import {
  mockEmployeeProfile,
  mockMKTRequestRows,
  mockMKTRequestDetailMap,
  mockMKTMailConfig,
} from './mock/mktRequestMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_MKT_REQUEST_DASHBOARD_USE_MOCK';

export const mktRequestClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_MKT_REQUEST_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

mktRequestClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.Message ||
      error.response?.data?.message ||
      error.message ||
      'MKTRequest API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[mktRequestClient] Session 驗證失敗或無權限:', status);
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
  employee: cloneData(mockEmployeeProfile),
  requests: cloneData(mockMKTRequestRows),
  details: cloneData(mockMKTRequestDetailMap),
  mailConfig: cloneData(mockMKTMailConfig),
};

// 1. POST /MKTRequest/getEmployeeByLoginID
export async function getEmployeeByLoginID(payload = {}) {
  if (getUseMock()) {
    await delay();
    return cloneData(mockStore.employee);
  }
  const res = await mktRequestClient.post('MKTRequest/getEmployeeByLoginID', payload);
  return res.data;
}

// 2. POST /MKTRequest/saveMKTRequest
export async function saveMKTRequest(payload = {}) {
  if (getUseMock()) {
    await delay();
    const requestNo = `20261221${String(mockStore.requests.length + 1).padStart(7, '0')}`;
    const newRow = {
      status: '1',
      status_name: '主管簽核中',
      request_no: requestNo,
      request_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
      apply_id: payload.apply_id || mockStore.employee.apply_id,
      apply_name: payload.apply_name || mockStore.employee.apply_name,
      apply_dept: payload.apply_dept || mockStore.employee.dept_name,
      apply_dept_manager1: payload.apply_dept_manager1 || mockStore.employee.apply_dept_manager1,
      apply_dept_manager1_email:
        payload.apply_dept_manager1_email || mockStore.employee.apply_dept_manager1_email,
      apply_dept_manager2: payload.apply_dept_manager2 || mockStore.employee.apply_dept_manager2,
      apply_dept_manager2_email:
        payload.apply_dept_manager2_email || mockStore.employee.apply_dept_manager2_email,
      promote_activity: payload.promote_activity || '',
      is_design: payload.is_design || 'N',
      is_attachment: payload.a00_file || payload.a01_file ? 'Y' : 'N',
      approve_vp_manager_date: null,
    };
    mockStore.requests.unshift(newRow);
    mockStore.details[requestNo] = {
      Success: 'Y',
      ...cloneData(payload),
      request_no: requestNo,
      status: '1',
      status_name: '主管簽核中',
    };
    return { Success: 'Y', request_no: requestNo };
  }
  const res = await mktRequestClient.post('MKTRequest/saveMKTRequest', payload);
  return res.data;
}

// 3. POST /MKTRequest/getMKTRequest
export async function getMKTRequest(payload = {}, paging = {}) {
  const { page = 1, rows = 10, sidx = 'request_no', sord = 'desc' } = paging;
  if (getUseMock()) {
    await delay();
    const sKey = String(payload.sKey || '').trim().toLowerCase();
    const statusFilter = String(payload.status || '').trim();
    const filtered = mockStore.requests.filter((item) => {
      const matchKey =
        !sKey ||
        String(item.request_no || '').toLowerCase().includes(sKey) ||
        String(item.promote_activity || '').toLowerCase().includes(sKey);
      const matchStatus = !statusFilter || item.status === statusFilter;
      return matchKey && matchStatus;
    });
    const totalRecords = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const start = (page - 1) * rows;
    return {
      Success: 'Y',
      page,
      total: totalPages,
      records: totalRecords,
      rows: cloneData(filtered.slice(start, start + rows)),
    };
  }
  const res = await mktRequestClient.post('MKTRequest/getMKTRequest', payload, {
    params: { page, rows, sidx, sord },
  });
  return res.data;
}

// 4. POST /MKTRequest/getMKTRequestByNo
export async function getMKTRequestByNo(payload = {}) {
  if (getUseMock()) {
    await delay();
    const reqNo = payload.request_no;
    const found = mockStore.details[reqNo];
    if (!found) {
      return { Success: 'N', Message: `查無此單號資料: ${reqNo}` };
    }
    return cloneData(found);
  }
  const res = await mktRequestClient.post('MKTRequest/getMKTRequestByNo', payload);
  return res.data;
}

// 5. POST /MKTRequest/doApprove
export async function doApprove(payload = {}) {
  if (getUseMock()) {
    await delay();
    const reqNo = payload.request_no;
    const row = mockStore.requests.find((r) => r.request_no === reqNo);
    if (row) {
      row.status = '6';
      row.status_name = '簽核已完成';
    }
    if (mockStore.details[reqNo]) {
      mockStore.details[reqNo].status = '6';
      mockStore.details[reqNo].status_name = '簽核已完成';
    }
    return { Success: 'Y' };
  }
  const res = await mktRequestClient.post('MKTRequest/doApprove', payload);
  return res.data;
}

// 6. POST /MKTRequest/doReturn
export async function doReturn(payload = {}) {
  if (getUseMock()) {
    await delay();
    const reqNo = payload.request_no;
    const row = mockStore.requests.find((r) => r.request_no === reqNo);
    if (row) {
      row.status = '7';
      row.status_name = '主管退回';
    }
    if (mockStore.details[reqNo]) {
      mockStore.details[reqNo].status = '7';
      mockStore.details[reqNo].status_name = '主管退回';
      mockStore.details[reqNo].reject_reason = payload.returnReason || '';
    }
    return { Success: 'Y' };
  }
  const res = await mktRequestClient.post('MKTRequest/doReturn', payload);
  return res.data;
}

// 7. POST /MKTRequest/getMKTMail
export async function getMKTMail(payload = {}) {
  if (getUseMock()) {
    await delay();
    return cloneData(mockStore.mailConfig);
  }
  const res = await mktRequestClient.post('MKTRequest/getMKTMail', payload);
  return res.data;
}

// 8. POST /MKTRequest/saveMKTMail
export async function saveMKTMail(payload = {}) {
  if (getUseMock()) {
    await delay();
    mockStore.mailConfig = {
      Success: 'Y',
      mkt_plan_a_email: payload.mkt_plan_a_email || '',
      mkt_plan_b_email: payload.mkt_plan_b_email || '',
      mkt_plan_c_email: payload.mkt_plan_c_email || '',
      mkt_design_email: payload.mkt_design_email || '',
      mkt_manager_email: payload.mkt_manager_email || '',
      vp_email: payload.vp_email || '',
    };
    return { Success: 'Y' };
  }
  const res = await mktRequestClient.post('MKTRequest/saveMKTMail', payload);
  return res.data;
}

// 9. POST /MKTRequest/uploadImage
export async function uploadImage(file) {
  if (getUseMock()) {
    await delay();
    const ext = file?.name?.includes('.') ? file.name.split('.').pop() : 'png';
    return {
      Success: 'Y',
      FileDir: '/UploadContent/ITRequestTemp',
      FileName: `mock_main_${Date.now()}.${ext}`,
    };
  }
  const formData = new FormData();
  formData.append('file', file);
  const res = await mktRequestClient.post('MKTRequest/uploadImage', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

// 10. POST /MKTRequest/uploadImage1
export async function uploadImage1(file) {
  if (getUseMock()) {
    await delay();
    const ext = file?.name?.includes('.') ? file.name.split('.').pop() : 'png';
    return {
      Success: 'Y',
      FileDir: '/UploadContent/ITRequestTemp',
      FileName: `mock_sub_${Date.now()}.${ext}`,
    };
  }
  const formData = new FormData();
  formData.append('file', file);
  const res = await mktRequestClient.post('MKTRequest/uploadImage1', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}