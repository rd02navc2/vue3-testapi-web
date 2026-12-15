import axios from 'axios';

const bossReportClient = axios.create({
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

bossReportClient.interceptors.response.use(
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

export const MOCK_BOSS_MEMBER_ROWS = [
  { scan_date: '2026-12-09', lpk01: 'VIP00101', lpk04: '王大明', lpk15: '新北市永和區中正路120號', lpk18: 'A01', sex: 'M', age: 42 },
  { scan_date: '2026-12-09', lpk01: 'VIP00102', lpk04: '林雅婷', lpk15: '台北市大安區信義路四段88號', lpk18: 'A02', sex: 'F', age: 34 },
  { scan_date: '2026-12-09', lpk01: 'VIP00103', lpk04: '陳志豪', lpk15: '新北市板橋區文化路一段210號', lpk18: 'B01', sex: 'M', age: 51 },
  { scan_date: '2026-12-08', lpk01: 'VIP00104', lpk04: '張淑芬', lpk15: '台北市中山區南京東路二段55號', lpk18: 'A01', sex: 'F', age: 29 },
  { scan_date: '2026-12-08', lpk01: 'VIP00105', lpk04: '李建國', lpk15: '新北市中和區景平路300號', lpk18: 'C03', sex: 'M', age: 61 },
  { scan_date: '2026-12-08', lpk01: 'VIP00106', lpk04: '吳佳蓉', lpk15: '台北市信義區忠孝東路五段15號', lpk18: 'A02', sex: 'F', age: 38 },
  { scan_date: '2026-12-07', lpk01: 'VIP00107', lpk04: '黃俊傑', lpk15: '新北市永和區永和路二段77號', lpk18: 'B02', sex: 'M', age: 24 },
  { scan_date: '2026-12-07', lpk01: 'VIP00108', lpk04: '蔡佩珊', lpk15: '台北市松山區民生東路三段101號', lpk18: 'A01', sex: 'F', age: 47 },
  { scan_date: '2026-12-06', lpk01: 'VIP00109', lpk04: '劉家豪', lpk15: '新北市新店區北新路二段180號', lpk18: 'C01', sex: 'M', age: 33 },
  { scan_date: '2026-12-06', lpk01: 'VIP00110', lpk04: '許惠君', lpk15: '台北市中正區羅斯福路三段66號', lpk18: 'A03', sex: 'F', age: 54 },
  { scan_date: '2026-12-05', lpk01: 'VIP00111', lpk04: '鄭宇軒', lpk15: '新北市三重區重新路四段92號', lpk18: 'B01', sex: 'M', age: 28 },
  { scan_date: '2026-12-05', lpk01: 'VIP00112', lpk04: '謝宜臻', lpk15: '台北市內湖區內湖路一段240號', lpk18: 'A02', sex: 'F', age: 36 },
  { scan_date: '2026-12-04', lpk01: 'VIP00101', lpk04: '王大明', lpk15: '新北市永和區中正路120號', lpk18: 'A01', sex: 'M', age: 42 },
  { scan_date: '2026-12-04', lpk01: 'VIP00113', lpk04: '郭明哲', lpk15: '新北市永和區福和路150號', lpk18: 'C02', sex: 'M', age: 58 },
  { scan_date: '2026-12-03', lpk01: 'VIP00114', lpk04: '洪詩涵', lpk15: '台北市文山區興隆路二段44號', lpk18: 'A01', sex: 'F', age: 23 },
  { scan_date: '2026-12-03', lpk01: 'VIP00115', lpk04: '曾冠宇', lpk15: '新北市中和區連城路260號', lpk18: 'B02', sex: '', age: '' },
  { scan_date: '2026-12-02', lpk01: 'VIP00116', lpk04: '邱怡婷', lpk15: '台北市大安區敦化南路一段190號', lpk18: 'A03', sex: 'F', age: 44 },
  { scan_date: '2026-12-01', lpk01: 'VIP00117', lpk04: '賴柏翰', lpk15: '新北市板橋區縣民大道二段80號', lpk18: 'C01', sex: 'M', age: 39 },
];

function getMockResponse({
  page = 1,
  rows = 10,
  sidx = 'scan_date',
  sord = 'desc',
  from_date = '',
  end_date = '',
  search_user_id = '',
  search_address = '',
}) {
  const userKey = str(search_user_id).toLowerCase();
  const addrKey = str(search_address).toLowerCase();
  const fromKey = str(from_date);
  const endKey = str(end_date);

  let filtered = [...MOCK_BOSS_MEMBER_ROWS];

  if (fromKey) {
    filtered = filtered.filter((r) => String(r.scan_date).slice(0, 10) >= fromKey);
  }
  if (endKey) {
    filtered = filtered.filter((r) => String(r.scan_date).slice(0, 10) <= endKey);
  }
  if (userKey) {
    filtered = filtered.filter(
      (r) =>
        String(r.lpk01).toLowerCase().includes(userKey) ||
        String(r.lpk04).toLowerCase().includes(userKey)
    );
  }
  if (addrKey) {
    filtered = filtered.filter((r) => String(r.lpk15).toLowerCase().includes(addrKey));
  }

  const order = str(sord, 'desc').toLowerCase() === 'asc' ? 1 : -1;
  filtered.sort((a, b) => {
    if (sidx === 'age') {
      const na = Number(a.age) || 0;
      const nb = Number(b.age) || 0;
      return (na - nb) * order;
    }
    return String(a[sidx] ?? '').localeCompare(String(b[sidx] ?? ''), 'zh-Hant', {
      numeric: true,
    }) * order;
  });

  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.max(1, Number(rows) || 10);
  const start = (pageNum - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  return {
    Success: 'Y',
    page: pageNum,
    records: filtered.length,
    total: Math.max(1, Math.ceil(filtered.length / pageSize)),
    rows: paged,
  };
}

export const bossReportApi = {
  /**
   * 查詢高階會員紀錄 (BOSS_MEMBER_LOG)
   * 預設端點：/Yahoo/rest/BossReport/getBossMember
   */
  async getBossMember({
    page = 1,
    rows = 10,
    sidx = 'scan_date',
    sord = 'desc',
    from_date = '2026-01-01',
    end_date = '2026-12-31',
    search_user_id = '',
    search_address = '',
    method = 'POST',
    useMock = false,
  } = {}) {
    if (useMock) {
      await new Promise((resolve) => setTimeout(resolve, 180));
      return getMockResponse({
        page,
        rows,
        sidx,
        sord,
        from_date,
        end_date,
        search_user_id,
        search_address,
      });
    }

    const params = {
      page: Number(page) || 1,
      rows: Number(rows) || 10,
      sidx: str(sidx, 'scan_date'),
      sord: str(sord, 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc',
    };

    const payload = {
      from_date: str(from_date, '2026-01-01'),
      end_date: str(end_date, '2026-12-31'),
      search_user_id: str(search_user_id),
      search_address: str(search_address),
    };

    const reqMethod = str(method, 'POST').toUpperCase();

    const raw =
      reqMethod === 'GET'
        ? await bossReportClient.request({
            method: 'GET',
            url: '/BossReport/getBossMember',
            params,
            data: payload,
          })
        : await bossReportClient.post('/BossReport/getBossMember', payload, { params });

    const list = Array.isArray(raw?.rows) ? raw.rows : [];
    const normalizedRows = list.map((item) => ({
      scan_date: str(item?.scan_date),
      lpk01: str(item?.lpk01),
      lpk04: str(item?.lpk04),
      lpk15: str(item?.lpk15),
      lpk18: str(item?.lpk18),
      sex: str(item?.sex),
      age:
        item?.age === null || item?.age === undefined || item?.age === ''
          ? ''
          : Number(item.age),
    }));

    return {
      ...raw,
      Success: raw?.Success ?? 'Y',
      rows: normalizedRows,
    };
  },
};