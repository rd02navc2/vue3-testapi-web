import axios from 'axios';

const financeClient = axios.create({
  // baseURL: 'http://192.168.5.70:8093/Yahoo/rest/Finance',
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

financeClient.interceptors.response.use(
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

function normalizeRow(item) {
  return {
    transaction_id: str(item?.transaction_id),
    order_id: str(item?.order_id),
    return_id: str(item?.return_id),
    TransferDate: str(item?.TransferDate),
    ProductId: str(item?.ProductId),
    CustomizedProductId: str(item?.CustomizedProductId),
    ProductName: str(item?.ProductName),
    Spec: str(item?.Spec),
    Amount: num(item?.Amount, 0),
    OrderShippingDate: str(item?.OrderShippingDate),
    BuyerConfirmDate: str(item?.BuyerConfirmDate),
    EntryAccountDate: str(item?.EntryAccountDate),
    ReturnCreateDate: str(item?.ReturnCreateDate),
    ReturnDebitDate: str(item?.ReturnDebitDate),
    order_status: str(item?.order_status),
    CostPrice: num(item?.CostPrice, 0),
    ShippingFee: num(item?.ShippingFee, 0),
  };
}

export const MOCK_FINANCE_ROWS = [
  {
    platform: 'Yahoo',
    c_no: 'C001',
    transaction_id: 'TX20261201001',
    order_id: 'ORD20261201001',
    return_id: 'RET20261201001',
    TransferDate: '2026-12-05',
    ProductId: 'YH-1001',
    CustomizedProductId: 'CUST-A01',
    ProductName: '氣炸鍋 6.5L 智能版',
    Spec: '曜石黑',
    Amount: 18,
    OrderShippingDate: '2026-12-02',
    BuyerConfirmDate: '2026-12-04',
    EntryAccountDate: '2026-12-05',
    ReturnCreateDate: '2026-12-06',
    ReturnDebitDate: '2026-12-08',
    order_status: '已完成',
    CostPrice: 39600,
    ShippingFee: 1800,
  },
  {
    platform: 'Yahoo',
    c_no: 'C001',
    transaction_id: 'TX20261202002',
    order_id: 'ORD20261202002',
    return_id: '',
    TransferDate: '2026-12-06',
    ProductId: 'YH-1002',
    CustomizedProductId: '',
    ProductName: '無線吸塵器 Pro',
    Spec: '珍珠白',
    Amount: 12,
    OrderShippingDate: '2026-12-03',
    BuyerConfirmDate: '2026-12-05',
    EntryAccountDate: '2026-12-06',
    ReturnCreateDate: '',
    ReturnDebitDate: '',
    order_status: '已完成',
    CostPrice: 54000,
    ShippingFee: 1200,
  },
  {
    platform: 'Rakuten',
    c_no: 'C002',
    transaction_id: 'RK20261203003',
    order_id: 'ORD20261203003',
    return_id: 'RET20261203003',
    TransferDate: '2026-12-07',
    ProductId: 'RK-2001',
    CustomizedProductId: 'CUST-B02',
    ProductName: '全自動義式咖啡機',
    Spec: '不鏽鋼銀',
    Amount: 8,
    OrderShippingDate: '2026-12-04',
    BuyerConfirmDate: '2026-12-06',
    EntryAccountDate: '2026-12-07',
    ReturnCreateDate: '2026-12-07',
    ReturnDebitDate: '2026-12-09',
    order_status: '已退貨',
    CostPrice: 68000,
    ShippingFee: 960,
  },
  {
    platform: 'PChome',
    c_no: 'C001',
    transaction_id: 'PC20261204004',
    order_id: 'ORD20261204004',
    return_id: 'RET20261204004',
    TransferDate: '2026-12-08',
    ProductId: 'PC-3001',
    CustomizedProductId: '',
    ProductName: '空氣清淨機 H13 濾網組',
    Spec: '標準裝',
    Amount: 25,
    OrderShippingDate: '2026-12-05',
    BuyerConfirmDate: '2026-12-07',
    EntryAccountDate: '2026-12-08',
    ReturnCreateDate: '2026-12-08',
    ReturnDebitDate: '2026-12-09',
    order_status: '已完成',
    CostPrice: 27500,
    ShippingFee: 1500,
  },
  {
    platform: 'momo',
    c_no: 'C003',
    transaction_id: 'MM20261205005',
    order_id: 'ORD20261205005',
    return_id: '',
    TransferDate: '2026-12-09',
    ProductId: 'MM-4001',
    CustomizedProductId: 'CUST-C01',
    ProductName: '不沾炒鍋 32cm 鈦合金',
    Spec: '深海藍',
    Amount: 15,
    OrderShippingDate: '2026-12-06',
    BuyerConfirmDate: '2026-12-08',
    EntryAccountDate: '2026-12-09',
    ReturnCreateDate: '',
    ReturnDebitDate: '',
    order_status: '已完成',
    CostPrice: 22500,
    ShippingFee: 0,
  },
];

function getMockResponse(mode, { platform, search_cno = '' }) {
  const platKey = str(platform, 'Yahoo').toLowerCase();
  const cnoKey = str(search_cno).toLowerCase();

  let list = MOCK_FINANCE_ROWS.filter((r) => {
    const matchPlat = r.platform.toLowerCase() === platKey;
    const matchCno = !cnoKey || r.c_no.toLowerCase().includes(cnoKey);
    if (mode === 'return' || mode === 'returnFee') {
      return matchPlat && matchCno && Boolean(r.return_id);
    }
    return matchPlat && matchCno;
  });

  if (list.length === 0) {
    list = MOCK_FINANCE_ROWS.filter((r) => !cnoKey || r.c_no.toLowerCase().includes(cnoKey));
  }

  return {
    Success: 'Y',
    rows: list.map(normalizeRow),
  };
}

async function queryEndpoint(path, mode, { platform, sale_s_date, search_cno = '', useMock = false } = {}) {
  if (useMock) {
    await new Promise((r) => setTimeout(r, 150));
    return getMockResponse(mode, { platform, sale_s_date, search_cno });
  }

  const payload = {
    platform: str(platform, 'Yahoo'),
    sale_s_date: str(sale_s_date),
    search_cno: str(search_cno),
  };

  const raw = await financeClient.post(path, payload);
  const list = Array.isArray(raw?.rows) ? raw.rows.map(normalizeRow) : [];

  return {
    ...raw,
    Success: raw?.Success ?? 'Y',
    rows: list,
  };
}

export const financeApi = {
  /**
   * 查詢電商訂單對帳資料 (getOrder)
   */
  async getOrder(params = {}) {
    return queryEndpoint('/Finance/getOrder', 'order', params);
  },

  /**
   * 查詢電商運費對帳資料 (getShippingFee)
   */
  async getShippingFee(params = {}) {
    return queryEndpoint('/Finance/getShippingFee', 'shippingFee', params);
  },

  /**
   * 查詢電商退貨對帳資料 (getReturn)
   */
  async getReturn(params = {}) {
    return queryEndpoint('/Finance/getReturn', 'return', params);
  },

  /**
   * 查詢電商退貨手續費對帳資料 (getReturnFee)
   */
  async getReturnFee(params = {}) {
    return queryEndpoint('/Finance/getReturnFee', 'returnFee', params);
  },
};