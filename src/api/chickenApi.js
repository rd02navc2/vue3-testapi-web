import axios from 'axios';

const chickenClient = axios.create({
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

chickenClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const data = error?.response?.data;
    let message = error?.message || '網路請求異常';

    if (typeof data === 'string' && data.trim()) {
      try {
        const parsed = JSON.parse(data);
        const code = parsed.ErrorCode || parsed.errorCode;
        const msg =
          parsed.ErrorMessage ||
          parsed.errorMessage ||
          parsed.message ||
          parsed.error ||
          data;
        message = code ? `[${code}] ${msg}` : msg;
      } catch {
        message = data;
      }
    } else if (data && typeof data === 'object') {
      const code = data.ErrorCode || data.errorCode;
      const msg =
        data.ErrorMessage ||
        data.errorMessage ||
        data.message ||
        data.error ||
        JSON.stringify(data);
      message = code ? `[${code}] ${msg}` : msg;
    }

    return Promise.reject(new Error(message));
  }
);

function str(val, fallback = '') {
  if (val === null || val === undefined) return fallback;
  return String(val).trim();
}

function num(val, fallback = 0) {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isNaN(n) ? fallback : n;
}

const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

function resolveWeekday(isoDate) {
  const parts = str(isoDate).split('-');
  if (parts.length !== 3) return '';
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return '';
  return `週${WEEKDAY_NAMES[d.getDay()]}`;
}

function nowStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function normalizeSaleRow(item) {
  const saleDate = str(item?.sale_date ?? item?.SALE_DATE).slice(0, 10);
  return {
    sale_date: saleDate,
    week: str(item?.week ?? item?.WEEK) || resolveWeekday(saleDate),
    cust_number: Math.trunc(num(item?.cust_number ?? item?.CUST_NUMBER, 0)),
    fmb_income: Math.trunc(num(item?.fmb_income ?? item?.FMB_INCOME, 0)),
    create_date: str(item?.create_date ?? item?.CREATE_DATE),
    update_date: str(item?.update_date ?? item?.UPDATE_DATE),
  };
}

let mockSaleStore = [
  { sale_date: '2026-12-03', week: '週四', cust_number: 185, fmb_income: 54200, create_date: '2026-12-03 22:10:00', update_date: '2026-12-03 22:10:00' },
  { sale_date: '2026-12-04', week: '週五', cust_number: 242, fmb_income: 73850, create_date: '2026-12-04 22:25:00', update_date: '2026-12-04 22:25:00' },
  { sale_date: '2026-12-05', week: '週六', cust_number: 368, fmb_income: 112400, create_date: '2026-12-05 22:40:00', update_date: '2026-12-05 22:40:00' },
  { sale_date: '2026-12-06', week: '週日', cust_number: 341, fmb_income: 103900, create_date: '2026-12-06 22:30:00', update_date: '2026-12-06 22:30:00' },
  { sale_date: '2026-12-07', week: '週一', cust_number: 164, fmb_income: 48600, create_date: '2026-12-07 22:05:00', update_date: '2026-12-07 22:05:00' },
  { sale_date: '2026-12-08', week: '週二', cust_number: 179, fmb_income: 52300, create_date: '2026-12-08 22:12:00', update_date: '2026-12-08 22:12:00' },
  { sale_date: '2026-12-09', week: '週三', cust_number: 196, fmb_income: 58750, create_date: '2026-12-09 22:15:00', update_date: '2026-12-09 22:15:00' },
  { sale_date: '2026-12-10', week: '週四', cust_number: 215, fmb_income: 64800, create_date: '2026-12-10 22:18:00', update_date: '2026-12-10 22:18:00' },
  { sale_date: '2026-12-11', week: '週五', cust_number: 278, fmb_income: 84500, create_date: '2026-12-11 22:35:00', update_date: '2026-12-11 22:35:00' },
  { sale_date: '2026-12-12', week: '週六', cust_number: 392, fmb_income: 121600, create_date: '2026-12-12 22:45:00', update_date: '2026-12-12 22:45:00' },
  { sale_date: '2026-12-13', week: '週日', cust_number: 356, fmb_income: 108200, create_date: '2026-12-13 22:32:00', update_date: '2026-12-13 22:32:00' },
];

export const chickenApi = {
  /**
   * 查詢每日銷售與來客數紀錄 (/Chicken/getSaleData)
   */
  async getSaleData({
    page = 1,
    rows = 10,
    sidx = 'now_date',
    sord = 'desc',
    useMock = false,
  } = {}) {
    const pageNum = Math.max(1, Number(page) || 1);
    const pageSize = Math.max(1, Number(rows) || 10);
    const dir = str(sord, 'desc').toLowerCase() === 'asc' ? 1 : -1;

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      const sorted = [...mockSaleStore].sort(
        (a, b) => str(a.sale_date).localeCompare(str(b.sale_date), 'en') * dir
      );
      const start = (pageNum - 1) * pageSize;
      const pageRows = sorted.slice(start, start + pageSize).map(normalizeSaleRow);

      return {
        Success: 'Y',
        page: pageNum,
        records: sorted.length,
        total: Math.max(1, Math.ceil(sorted.length / pageSize)),
        rows: pageRows,
      };
    }

    const params = {
      page: pageNum,
      rows: pageSize,
      sidx: str(sidx, 'now_date'),
      sord: dir === 1 ? 'asc' : 'desc',
    };

    const raw = await chickenClient.get('/Chicken/getSaleData', { params });
    const list = Array.isArray(raw?.rows)
      ? raw.rows.map(normalizeSaleRow)
      : Array.isArray(raw)
      ? raw.map(normalizeSaleRow)
      : [];

    const hasExplicitFail =
      raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y';

    return {
      Success: hasExplicitFail ? 'N' : 'Y',
      ErrorMessage: raw?.ErrorMessage || raw?.errorMessage || '',
      page: Number(raw?.page ?? pageNum),
      records: Number(raw?.records ?? list.length),
      total: Math.max(Number(raw?.total ?? 1), 1),
      rows: list,
    };
  },

  /**
   * 新增／更新每日銷售與來客數資料 (/Chicken/saveSaleData)
   */
  async saveSaleData(
    { sale_date = '', cust_number = 0, fmb_income = 0 } = {},
    { useMock = false } = {}
  ) {
    const saleDate = str(sale_date).slice(0, 10);
    const custNumber = Math.trunc(num(cust_number, 0));
    const fmbIncome = Math.trunc(num(fmb_income, 0));

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      const stamp = nowStamp();
      const idx = mockSaleStore.findIndex((item) => item.sale_date === saleDate);
      if (idx >= 0) {
        mockSaleStore[idx] = {
          ...mockSaleStore[idx],
          week: resolveWeekday(saleDate) || mockSaleStore[idx].week,
          cust_number: custNumber,
          fmb_income: fmbIncome,
          update_date: stamp,
        };
      } else {
        mockSaleStore.push({
          sale_date: saleDate,
          week: resolveWeekday(saleDate),
          cust_number: custNumber,
          fmb_income: fmbIncome,
          create_date: stamp,
          update_date: stamp,
        });
      }

      return {
        Success: 'Y',
        sale_date: saleDate,
      };
    }

    const raw = await chickenClient.post('/Chicken/saveSaleData', {
      sale_date: saleDate,
      cust_number: custNumber,
      fmb_income: fmbIncome,
    });

    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      return {
        Success: 'N',
        ErrorMessage: raw.ErrorMessage || raw.errorMessage || '儲存銷售資料失敗',
      };
    }

    return {
      Success: 'Y',
      ...raw,
    };
  },
};