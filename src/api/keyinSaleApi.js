import axios from 'axios';

const keyinSaleClient = axios.create({
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

keyinSaleClient.interceptors.response.use(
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

const WEEK_NAMES = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

function deriveWeek(saleDateStr) {
  const clean = str(saleDateStr).slice(0, 10);
  if (!clean) return '';
  const dt = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '';
  return WEEK_NAMES[dt.getDay()];
}

function nowTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeRow(item) {
  const saleDate = str(item?.sale_date).slice(0, 10);
  return {
    platform: str(item?.platform),
    sale_date: saleDate,
    week: str(item?.week) || deriveWeek(saleDate),
    budget_number: Math.trunc(num(item?.budget_number, 0)),
    income: Math.trunc(num(item?.income, 0)),
    cust_number: Math.trunc(num(item?.cust_number, 0)),
    create_date: str(item?.create_date),
    update_date: str(item?.update_date),
  };
}

export const MOCK_KEYIN_SALE_ROWS = [
  { platform: 'Yahoo', sale_date: '2026-12-09', week: '週三', budget_number: 150000, income: 162400, cust_number: 245, create_date: '2026-12-09 18:10:00', update_date: '2026-12-09 21:30:00' },
  { platform: 'Yahoo', sale_date: '2026-12-08', week: '週二', budget_number: 135000, income: 128900, cust_number: 198, create_date: '2026-12-08 18:05:00', update_date: '2026-12-08 21:15:00' },
  { platform: 'Yahoo', sale_date: '2026-12-07', week: '週一', budget_number: 130000, income: 141200, cust_number: 214, create_date: '2026-12-07 18:00:00', update_date: '2026-12-07 21:10:00' },
  { platform: 'Yahoo', sale_date: '2026-12-06', week: '週日', budget_number: 210000, income: 228500, cust_number: 342, create_date: '2026-12-06 18:20:00', update_date: '2026-12-06 22:00:00' },
  { platform: 'Yahoo', sale_date: '2026-12-05', week: '週六', budget_number: 220000, income: 215800, cust_number: 329, create_date: '2026-12-05 18:25:00', update_date: '2026-12-05 22:05:00' },
  { platform: 'Yahoo', sale_date: '2026-12-04', week: '週五', budget_number: 165000, income: 178300, cust_number: 268, create_date: '2026-12-04 18:12:00', update_date: '2026-12-04 21:40:00' },
  { platform: 'Rakuten', sale_date: '2026-12-09', week: '週三', budget_number: 95000, income: 103200, cust_number: 156, create_date: '2026-12-09 19:00:00', update_date: '2026-12-09 21:20:00' },
  { platform: 'Rakuten', sale_date: '2026-12-08', week: '週二', budget_number: 90000, income: 86500, cust_number: 132, create_date: '2026-12-08 19:00:00', update_date: '2026-12-08 21:10:00' },
  { platform: 'PChome', sale_date: '2026-12-09', week: '週三', budget_number: 110000, income: 119600, cust_number: 174, create_date: '2026-12-09 19:15:00', update_date: '2026-12-09 21:25:00' },
  { platform: 'momo', sale_date: '2026-12-09', week: '週三', budget_number: 180000, income: 194500, cust_number: 289, create_date: '2026-12-09 19:30:00', update_date: '2026-12-09 21:45:00' },
];

let mockStore = [...MOCK_KEYIN_SALE_ROWS];

function sortMockRows(list, sidx, sord) {
  const dir = str(sord, 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const fieldMap = {
    now_date: 'sale_date',
    sale_date: 'sale_date',
    budget_number: 'budget_number',
    income: 'income',
    cust_number: 'cust_number',
  };
  const key = fieldMap[str(sidx, 'now_date')] || 'sale_date';

  return [...list].sort((a, b) => {
    const va = a[key];
    const vb = b[key];
    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * dir;
    }
    return String(va || '').localeCompare(String(vb || '')) * dir;
  });
}

export const keyinSaleApi = {
  /**
   * 查詢各平台營業額、預算數與來客數 (getSaleData)
   */
  async getSaleData({
    platform = 'Yahoo',
    page = 1,
    rows = 10,
    sidx = 'now_date',
    sord = 'desc',
    useMock = false,
  } = {}) {
    const plat = str(platform, 'Yahoo');

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      const filtered = mockStore.filter(
        (item) => item.platform.toLowerCase() === plat.toLowerCase()
      );
      const sorted = sortMockRows(filtered, sidx, sord);
      const pageNum = Math.max(1, Number(page) || 1);
      const pageSize = Math.max(1, Number(rows) || 10);
      const start = (pageNum - 1) * pageSize;

      return {
        Success: 'Y',
        page: pageNum,
        records: sorted.length,
        total: Math.max(1, Math.ceil(sorted.length / pageSize)),
        rows: sorted.slice(start, start + pageSize).map(normalizeRow),
      };
    }

    const params = {
      platform: plat,
      page: Number(page) || 1,
      rows: Number(rows) || 10,
      sidx: str(sidx, 'now_date'),
      sord: str(sord, 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc',
    };

    const raw = await keyinSaleClient.get('/Keyin/getSaleData', { params });
    const list = Array.isArray(raw?.rows) ? raw.rows.map(normalizeRow) : [];

    return {
      ...raw,
      Success: raw?.Success ?? 'Y',
      rows: list,
    };
  },

  /**
   * 新增／同日同平台覆寫儲存營業額 (saveSaleData)
   */
  async saveSaleData({
    platform = 'Yahoo',
    sale_date,
    budget_number = 0,
    income = 0,
    cust_number = 0,
    useMock = false,
  } = {}) {
    const plat = str(platform, 'Yahoo');
    const cleanDate = str(sale_date).slice(0, 10);
    const cleanBudget = Math.trunc(num(budget_number, 0));
    const cleanIncome = Math.trunc(num(income, 0));
    const cleanCust = Math.trunc(num(cust_number, 0));

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      const ts = nowTimestamp();
      const idx = mockStore.findIndex(
        (item) =>
          item.platform.toLowerCase() === plat.toLowerCase() &&
          item.sale_date === cleanDate
      );

      if (idx >= 0) {
        mockStore[idx] = {
          ...mockStore[idx],
          platform: plat,
          sale_date: cleanDate,
          week: deriveWeek(cleanDate),
          budget_number: cleanBudget,
          income: cleanIncome,
          cust_number: cleanCust,
          update_date: ts,
        };
      } else {
        mockStore.unshift({
          platform: plat,
          sale_date: cleanDate,
          week: deriveWeek(cleanDate),
          budget_number: cleanBudget,
          income: cleanIncome,
          cust_number: cleanCust,
          create_date: ts,
          update_date: ts,
        });
      }

      return { Success: 'Y', platform: plat, sale_date: cleanDate };
    }

    const payload = {
      platform: plat,
      sale_date: cleanDate,
      budget_number: cleanBudget,
      income: cleanIncome,
      cust_number: cleanCust,
    };

    const raw = await keyinSaleClient.post('/Keyin/saveSaleData', payload);
    return {
      ...raw,
      Success: raw?.Success ?? 'Y',
    };
  },
};