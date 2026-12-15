import axios from 'axios';

const nameBaseClient = axios.create({
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

nameBaseClient.interceptors.response.use(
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

function numOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
}

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYearStartIsoDate() {
  const now = new Date();
  return `${now.getFullYear()}-01-01`;
}

function normalizeMemberRow(item) {
  return {
    id: str(item?.id),
    scan_date: str(item?.scan_date).slice(0, 10),
    lpk01: str(item?.lpk01),
    lpk04: str(item?.lpk04),
    sex: str(item?.sex),
    age: numOrNull(item?.age),
    lpk15: str(item?.lpk15),
    lpk18: str(item?.lpk18),
  };
}

export const MOCK_BOSS_MEMBERS = [
  { id: '101', scan_date: '2026-12-08', lpk01: 'M202600101', lpk04: '林雅婷', sex: '女', age: 34, lpk15: '新北市永和區中正路120號', lpk18: 'VIP 會員／週年慶滿額' },
  { id: '102', scan_date: '2026-12-07', lpk01: 'M202600102', lpk04: '陳志豪', sex: '男', age: 41, lpk15: '台北市萬華區成都路88號', lpk18: '常客／家電偏好' },
  { id: '103', scan_date: '2026-12-06', lpk01: 'M202600103', lpk04: '黃詩涵', sex: '女', age: 29, lpk15: '新北市永和區竹林路55號', lpk18: '新註冊／美妝品類' },
  { id: '104', scan_date: '2026-12-05', lpk01: 'M202600104', lpk04: '張家瑋', sex: '男', age: 38, lpk15: '新北市中和區景平路210號', lpk18: '點數折抵活躍' },
  { id: '105', scan_date: '2026-12-04', lpk01: 'M202600105', lpk04: '吳佳蓉', sex: '女', age: 46, lpk15: '台北市萬華區桂林路64號', lpk18: '家庭採買客群' },
  { id: '106', scan_date: '2026-12-03', lpk01: 'M202600106', lpk04: '劉冠宇', sex: '男', age: 27, lpk15: '新北市板橋區文化路1段150號', lpk18: '3C 配件回購' },
  { id: '107', scan_date: '2026-12-02', lpk01: 'M202600107', lpk04: '蔡宜臻', sex: '女', age: 52, lpk15: '新北市永和區永和路2段190號', lpk18: '銀髮友善服務' },
  { id: '108', scan_date: '2026-12-01', lpk01: 'M202600108', lpk04: '許哲維', sex: '男', age: 35, lpk15: '台北市大安區信義路4段72號', lpk18: '企業團購聯絡人' },
  { id: '109', scan_date: '2026-11-28', lpk01: 'M202600109', lpk04: '鄭佩君', sex: '女', age: 31, lpk15: '新北市新店區北新路2段105號', lpk18: '檔期促銷參與' },
  { id: '110', scan_date: '2026-11-25', lpk01: 'M202600110', lpk04: '謝承恩', sex: '男', age: 44, lpk15: '台北市萬華區和平西路3段42號', lpk18: '美食生鮮常客' },
  { id: '111', scan_date: '2026-11-20', lpk01: 'M202600111', lpk04: '郭怡君', sex: '女', age: 39, lpk15: '新北市永和區福和路98號', lpk18: '會員資料已驗證' },
  { id: '112', scan_date: '2026-11-15', lpk01: 'M202600112', lpk04: '洪子傑', sex: '男', age: 33, lpk15: '新北市三重區重新路2段60號', lpk18: 'App 推播開啟' },
];

function sortMockMembers(list, sidx, sord) {
  const dir = str(sord, 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const field = str(sidx, 'scan_date') || 'scan_date';

  return [...list].sort((a, b) => {
    const va = a?.[field];
    const vb = b?.[field];
    if (field === 'age') {
      const na = va === null || va === undefined ? -Infinity : Number(va);
      const nb = vb === null || vb === undefined ? -Infinity : Number(vb);
      return (na - nb) * dir;
    }
    return String(va ?? '').localeCompare(String(vb ?? ''), 'zh-Hant') * dir;
  });
}

export const nameBaseApi = {
  /**
   * 查詢會員名單 (/NameBase/getBossMember)
   */
  async getBossMember({
    page = 1,
    rows = 10,
    sidx = 'scan_date',
    sord = 'desc',
    from_date = '',
    end_date = '',
    search_user_id = '',
    search_address = '',
    useMock = false,
  } = {}) {
    const fromDate = str(from_date).slice(0, 10);
    const endDate = str(end_date).slice(0, 10);
    const userIdKw = str(search_user_id).toLowerCase();
    const addrKw = str(search_address).toLowerCase();

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));

      const filtered = MOCK_BOSS_MEMBERS.filter((item) => {
        if (fromDate && item.scan_date < fromDate) return false;
        if (endDate && item.scan_date > endDate) return false;
        if (userIdKw && !String(item.lpk01 || '').toLowerCase().includes(userIdKw)) {
          return false;
        }
        if (addrKw && !String(item.lpk15 || '').toLowerCase().includes(addrKw)) {
          return false;
        }
        return true;
      });

      const sorted = sortMockMembers(filtered, sidx, sord);
      const pageNum = Math.max(1, Number(page) || 1);
      const pageSize = Math.max(1, Number(rows) || 10);
      const start = (pageNum - 1) * pageSize;

      return {
        page: pageNum,
        records: sorted.length,
        total: Math.max(1, Math.ceil(sorted.length / pageSize)),
        rows: sorted.slice(start, start + pageSize).map(normalizeMemberRow),
      };
    }

    const params = {
      page: Number(page) || 1,
      rows: Number(rows) || 10,
      sidx: str(sidx, 'scan_date'),
      sord: str(sord, 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc',
      from_date: fromDate,
      end_date: endDate,
      search_user_id: str(search_user_id),
      search_address: str(search_address),
    };

    const raw = await nameBaseClient.get('/NameBase/getBossMember', { params });

    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '查詢會員名單失敗');
    }

    const list = Array.isArray(raw?.rows) ? raw.rows.map(normalizeMemberRow) : [];
    return {
      ...raw,
      page: Number(raw?.page ?? params.page),
      rows: list,
      records: Number(raw?.records ?? list.length),
      total: Math.max(Number(raw?.total ?? 1), 1),
    };
  },
};