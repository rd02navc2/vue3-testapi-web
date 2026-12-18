import axios from 'axios';
import { mockEmployeeRows } from './mock/employeeMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_EMPLOYEE_DASHBOARD_USE_MOCK';

// 不幫你補 /rest，直接以 VITE_EMPLOYEE_API_BASE 或 /Employee 為基底
export const employeeClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_EMPLOYEE_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

employeeClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'Employee API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[employeeClient] Session 驗證失敗或無權限:', status);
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

// 1. POST /Employee/getEmployee — 取得員工清單
export async function getEmployee(payload = {}) {
  const {
    SearchID = '',
    sidx = '',
    sord = 'ASC',
  } = payload;

  if (getUseMock()) {
    await delay();
    const key = String(SearchID || '').trim().toLowerCase();
    const filtered = key
      ? mockEmployeeRows.filter(
          (emp) =>
            String(emp.employee_id || '').toLowerCase().includes(key) ||
            String(emp.code || '').toLowerCase().includes(key) ||
            String(emp.employee_name || '').toLowerCase().includes(key) ||
            String(emp.dept_name || '').toLowerCase().includes(key)
        )
      : mockEmployeeRows;

    const list = cloneData(filtered).map((emp) => ({
      employee_id: emp.employee_id,
      code: emp.code,
      employee_name: emp.employee_name,
      dept_name: emp.dept_name,
    }));

    return {
      Success: 'Y',
      rows: list,
    };
  }

  const res = await employeeClient.post('Employee/getEmployee', {
    SearchID,
    sidx,
    sord,
  });
  return res.data;
}

// 2. POST /Employee/getEmployeeByID — 依編號取得員工詳細資料
export async function getEmployeeByID(payload = {}) {
  const { employee_id = '' } = payload;

  if (getUseMock()) {
    await delay();
    const found =
      mockEmployeeRows.find((emp) => emp.employee_id === employee_id) ||
      mockEmployeeRows[0];

    return {
      Success: 'Y',
      code: found.code,
      employee_name: found.employee_name,
      title: found.title,
      dept_name: found.dept_name,
      job_date: found.job_date,
      birthday: found.birthday,
      mobile: found.mobile,
      email: found.email,
      address: found.address,
      school: found.school,
      major: found.major,
      degree: found.degree,
    };
  }

  const res = await employeeClient.post('Employee/getEmployeeByID', {
    employee_id,
  });
  return res.data;
}