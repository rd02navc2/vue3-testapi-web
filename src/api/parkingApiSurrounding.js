// src/api/parkingApi.js
import {
  mockParkingCars,
  mockParkingInvoices,
  mockParkingSpace
} from './mock/parkingMockData.js';

const MOCK_STORAGE_KEY = 'parking_dashboard_use_mock';
const INVOICE_PARKING_ROOT = '/Surrounding/rest/pss/InvoiceParking';
const PARKING_ROOT = '/Surrounding/rest/pss/Parking';

let stateSpace = { ...mockParkingSpace };
let stateCars = Object.fromEntries(
  Object.entries(mockParkingCars).map(([k, v]) => [
    k,
    { ...v, discount: v.discount.map((d) => ({ ...d })) }
  ])
);
let stateInvoices = mockParkingInvoices.map((i) => ({ ...i }));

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
    },
    body: options.body
  });

  const rawText = await response.text();
  const data = parseSafely(rawText, response.status);

  if (!response.ok) {
    let message = data.message || rawText || `HTTP ${response.status}`;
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

// ==================== 停車 API (6 支) ====================

/**
 * 1. POST /Surrounding/rest/pss/InvoiceParking/appendInvoice4Parking
 */
export async function appendInvoice4Parking(payload = {}) {
  const body = {
    invoiceDate: String(payload.invoiceDate || '').trim(),
    invoiceNo: String(payload.invoiceNo || '').trim(),
    randomNo: String(payload.randomNo || '').trim(),
    invoiceTime: String(payload.invoiceTime || '').trim(),
    center: String(payload.center || '').trim(),
    channel: String(payload.channel || 'POS').trim(),
    tranXType: Number(payload.tranXType ?? 0),
    counterId: String(payload.counterId || '').trim(),
    cardNo: String(payload.cardNo || '').trim(),
    carNo: String(payload.carNo || '').trim(),
    promoteAmt: Number(payload.promoteAmt ?? 0)
  };

  if (getUseMock()) {
    await delay();
    if (!body.invoiceNo || !body.carNo) {
      return { ok: false, status: 400, code: '400', message: '發票號碼與車牌為必填' };
    }
    stateInvoices = [body, ...stateInvoices];
    return {
      ok: true,
      data: { code: '0', message: '停車發票補登寫入成功', yn: 'Y' }
    };
  }

  return requestApi(`${INVOICE_PARKING_ROOT}/appendInvoice4Parking`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

/**
 * 2. GET /Surrounding/rest/pss/Parking/checkCarNO?carNo=...
 */
export async function checkCarNO(carNo) {
  const plate = String(carNo || '').trim();
  if (getUseMock()) {
    await delay();
    const exists = Boolean(stateCars[plate]);
    return {
      ok: true,
      data: {
        code: exists ? '0' : '404',
        message: exists ? 'finished' : `${plate} 車牌查無紀錄`,
        yn: exists ? 'Y' : 'N',
        carNo: plate
      }
    };
  }
  const qs = new URLSearchParams({ carNo: plate });
  return requestApi(`${PARKING_ROOT}/checkCarNO?${qs.toString()}`);
}

/**
 * 3. GET /Surrounding/rest/pss/Parking/getRemainSpace
 */
export async function getRemainSpace() {
  if (getUseMock()) {
    await delay();
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        yn: 'Y',
        car: stateSpace.car,
        motor: stateSpace.motor
      }
    };
  }
  return requestApi(`${PARKING_ROOT}/getRemainSpace`);
}

/**
 * 4. POST /Surrounding/rest/pss/Parking/getDiscount
 */
export async function getDiscount(payload = {}) {
  const body = {
    center: String(payload.center || '').trim(),
    cardNo: String(payload.cardNo || '').trim(),
    carNo: String(payload.carNo || '').trim(),
    promoteAmt: Number(payload.promoteAmt ?? 0)
  };

  if (getUseMock()) {
    await delay();
    const hit = stateCars[body.carNo];
    if (!hit) {
      return {
        ok: true,
        data: {
          code: '404',
          message: `查無車牌 ${body.carNo} 折抵資料`,
          carNo: body.carNo,
          cardNo: body.cardNo,
          isRent: 'N',
          pNo: -1,
          discount: []
        }
      };
    }
    return {
      ok: true,
      data: {
        code: '0',
        message: 'finished',
        userNo: hit.userNo,
        cardNo: body.cardNo || hit.cardNo,
        carNo: hit.carNo,
        isRent: hit.isRent,
        pNo: hit.pNo,
        discount: hit.discount.map((d) => ({ ...d }))
      }
    };
  }

  return requestApi(`${PARKING_ROOT}/getDiscount`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

/**
 * 5. POST /Surrounding/rest/pss/Parking/sync
 */
export async function syncParking(payload = {}) {
  const body = {
    center: String(payload.center || '').trim(),
    userId: String(payload.userId || '').trim(),
    cardNo: String(payload.cardNo || '').trim(),
    carNo: String(payload.carNo || '').trim(),
    enterDt: String(payload.enterDt || '').trim(),
    exitDt: String(payload.exitDt || '').trim(),
    parkingHour: Number(payload.parkingHour ?? 0),
    parkingFee: Number(payload.parkingFee ?? 0),
    discFee: Number(payload.discFee ?? 0),
    payAmt: Number(payload.payAmt ?? 0),
    paidAmt: Number(payload.paidAmt ?? 0),
    totDiscHour: Number(payload.totDiscHour ?? 0),
    realDiscHour: Number(payload.realDiscHour ?? 0),
    otherDiscFee: Number(payload.otherDiscFee ?? 0),
    otherDiscHour: Number(payload.otherDiscHour ?? 0),
    pNo: Number(payload.pNo ?? -1),
    discount: Array.isArray(payload.discount) ? payload.discount : []
  };

  if (getUseMock()) {
    await delay();
    const current = stateCars[body.carNo] || {
      carNo: body.carNo,
      cardNo: body.cardNo,
      center: body.center,
      userId: body.userId,
      userNo: body.userId,
      userName: '同步車輛',
      isRent: 'N',
      discount: []
    };
    stateCars[body.carNo] = {
      ...current,
      ...body,
      discount: body.discount.map((d) => ({ ...d, isUsed: d.modify === 'Y' ? 'Y' : d.isUsed }))
    };
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  return requestApi(`${PARKING_ROOT}/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

/**
 * 6. POST /Surrounding/rest/pss/Parking/delCardNO
 */
export async function delCardNO(payload = {}) {
  const body = {
    center: String(payload.center || '').trim(),
    cardNo: String(payload.cardNo || '').trim(),
    pNo: Number(payload.pNo ?? 0)
  };

  if (getUseMock()) {
    await delay();
    Object.values(stateCars).forEach((car) => {
      if (car.cardNo === body.cardNo && car.pNo === body.pNo) {
        car.discount = car.discount.filter((d) => d.pNo !== body.pNo);
      }
    });
    return { ok: true, data: { code: '0', message: 'finished' } };
  }

  return requestApi(`${PARKING_ROOT}/delCardNO`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(body)
  });
}

export function getDefaultSyncJson() {
  return JSON.stringify(mockParkingCars['ABC-1234'], null, 2);
}

export function getMockParkingSnapshot() {
  return {
    space: { ...stateSpace },
    cars: Object.values(stateCars).map((c) => ({ ...c })),
    invoices: stateInvoices.map((i) => ({ ...i }))
  };
}