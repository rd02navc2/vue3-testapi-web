import axios from 'axios';
import {
  mockRentCarRows,
  mockDiscSetRows,
  mockDiscExecResult,
  mockParkingHistRows,
} from './mock/parkingMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_PARKING_DASHBOARD_USE_MOCK';

export const parkingClient = axios.create({
  baseURL:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_PARKING_API_BASE) ||
    '/Report/rest',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

parkingClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      'Parking API 請求發生未知錯誤';

    if (status === 401 || status === 403) {
      console.warn('[parkingClient] Session 驗證失敗或無權限:', status);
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
  rentCars: cloneData(mockRentCarRows),
  discSets: cloneData(mockDiscSetRows),
  history: cloneData(mockParkingHistRows),
};

// 1. POST /Parking/delRentCar
export async function delRentCar(payload = {}) {
  if (getUseMock()) {
    await delay();
    const targetCar = String(payload.carNo || payload.car_no || '').toUpperCase();
    mockStore.rentCars = mockStore.rentCars.filter(
      (r) => String(r.car_no).toUpperCase() !== targetCar
    );
    return { Success: 'Y' };
  }
  const res = await parkingClient.post('Parking/delRentCar', payload);
  return res.data;
}

// 2. POST /Parking/saveRentCar
export async function saveRentCar(payload = {}) {
  if (getUseMock()) {
    await delay();
    const carNo = String(payload.carNo || payload.car_no || '').toUpperCase();
    const idx = mockStore.rentCars.findIndex((r) => String(r.car_no).toUpperCase() === carNo);
    const entry = {
      car_no: carNo,
      user_name: payload.userName || payload.user_name || '',
      is_unlimited_date: payload.isUnlimitedDate ? 'Y' : 'N',
      sale_s_date: payload.startDate || '',
      sale_e_date: payload.endDate || '',
      access_id: 'davidchung',
      access_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
    };
    if (idx >= 0) {
      mockStore.rentCars[idx] = entry;
    } else {
      mockStore.rentCars.unshift(entry);
    }
    return { Success: 'Y' };
  }
  const res = await parkingClient.post('Parking/saveRentCar', payload);
  return res.data;
}

// 3. POST /Parking/getRentCar
export async function getRentCar(payload = {}) {
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: cloneData(mockStore.rentCars),
    };
  }
  const res = await parkingClient.post('Parking/getRentCar', payload);
  return res.data;
}

// 4. POST /Parking/getDiscSet
export async function getDiscSet(payload = {}, paging = {}) {
  const { page = 1, rows = 20, sidx = 'sort_order', sord = 'asc' } = paging;
  if (getUseMock()) {
    await delay();
    return {
      Success: 'Y',
      rows: mockStore.discSets.map((item) => ({
        disc_id: item.disc_id,
        disc_name: item.disc_name,
      })),
    };
  }
  const res = await parkingClient.post('Parking/getDiscSet', payload, {
    params: { page, rows, sidx, sord },
  });
  return res.data;
}

// 5. POST /Parking/getDiscSetByID
export async function getDiscSetByID(payload = {}) {
  if (getUseMock()) {
    await delay();
    const found = mockStore.discSets.find((d) => d.disc_id === payload.disc_id);
    if (!found) {
      return { Success: 'N', ErrorMessage: `查無折抵設定: ${payload.disc_id}` };
    }
    return { Success: 'Y', ...cloneData(found) };
  }
  const res = await parkingClient.post('Parking/getDiscSetByID', payload);
  return res.data;
}

// 6. POST /Parking/getDiscExec
export async function getDiscExec(payload = {}) {
  if (getUseMock()) {
    await delay();
    return cloneData(mockDiscExecResult);
  }
  const res = await parkingClient.post('Parking/getDiscExec', payload);
  return res.data;
}

// 7. POST /Parking/saveDiscSet
export async function saveDiscSet(payload = {}) {
  if (getUseMock()) {
    await delay();
    const idx = mockStore.discSets.findIndex((d) => d.disc_id === payload.disc_id);
    const entry = {
      disc_id: payload.disc_id,
      disc_name: payload.disc_name || '',
      disc_desc: payload.disc_desc || '',
      disc_hour: Number(payload.disc_hour || 0),
      is_active: payload.is_active ? 'Y' : 'N',
      is_unlimited_hour: payload.is_unlimited_hour ? 'Y' : 'N',
      hour_max: String(payload.hour_max ?? ''),
      sort_order: Number(payload.sort_order || 0),
      access_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
      access_id: 'davidchung',
    };
    if (idx >= 0) {
      mockStore.discSets[idx] = entry;
    } else {
      mockStore.discSets.push(entry);
    }
    return { Success: 'Y', operator: 'davidchung' };
  }
  const res = await parkingClient.post('Parking/saveDiscSet', payload);
  return res.data;
}

// 8. POST /Parking/updateDiscExec
export async function updateDiscExec(payload = {}) {
  if (getUseMock()) {
    await delay();
    const updated = cloneData(mockDiscExecResult);
    updated.parking_pay = payload.is_checkd === 'N' ? 160 : 80;
    updated.operator = 'davidchung';
    return updated;
  }
  const res = await parkingClient.post('Parking/updateDiscExec', payload);
  return res.data;
}

// 9. POST /Parking/getHistByCarNO
export async function getHistByCarNO(payload = {}) {
  const { car_no = '', page = 1, rows = 10, sidx = 'access_date', sord = 'desc' } = payload;
  if (getUseMock()) {
    await delay();
    const filtered = mockStore.history.filter(
      (item) => !car_no || String(item.car_no).toUpperCase().includes(String(car_no).toUpperCase())
    );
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
  const res = await parkingClient.post('Parking/getHistByCarNO', {
    car_no,
    page,
    rows,
    sidx,
    sord,
  });
  return res.data;
}