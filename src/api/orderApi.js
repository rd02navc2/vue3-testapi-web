import axios from 'axios';

const orderClient = axios.create({
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

orderClient.interceptors.response.use(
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

function extractList(raw) {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.rows)) return raw.rows;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.list)) return raw.list;
  if (Array.isArray(raw?.orders)) return raw.orders;
  return [];
}

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthStartIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

function normalizeOrderRow(item, fallbackPlatform = 'Yahoo') {
  return {
    id: str(item?.id ?? item?.order_id ?? item?.transaction_id),
    platform: str(item?.platform) || fallbackPlatform,
    c_no: str(item?.c_no),
    c_name: str(item?.c_name),
    transaction_id: str(item?.transaction_id ?? item?.transactionId),
    order_id: str(item?.order_id ?? item?.orderId),
    order_date: str(item?.order_date ?? item?.orderDate).slice(0, 10),
    order_status: str(item?.order_status ?? item?.orderStatus),
    OrderStatusDesc: str(item?.OrderStatusDesc ?? item?.orderStatusDesc),
    TransferDate: str(item?.TransferDate ?? item?.transferDate),
    ProductId: str(item?.ProductId ?? item?.productId),
    CustomizedProductId: str(
      item?.CustomizedProductId ?? item?.customizedProductId
    ),
    ProductName: str(item?.ProductName ?? item?.productName),
    Amount: Math.trunc(num(item?.Amount ?? item?.amount, 0)),
    Subtotal: Math.trunc(num(item?.Subtotal ?? item?.subtotal, 0)),
    CostPrice: Math.trunc(num(item?.CostPrice ?? item?.costPrice, 0)),
    EntryAccountDate: str(
      item?.EntryAccountDate ?? item?.entryAccountDate
    ).slice(0, 10),
    BuyerName: str(item?.BuyerName ?? item?.buyerName),
    pay_type: str(item?.pay_type ?? item?.payType),
  };
}

export const MOCK_ORDERS = [
  {
    id: 'ORD-001',
    platform: 'Yahoo',
    transaction_id: 'TX20261209001',
    order_id: 'YH261209001',
    order_status: 'SHIPPED (2)',
    TransferDate: '2026-12-09 09:15:00',
    ProductId: 'P-YH-1001',
    CustomizedProductId: 'MC-101',
    ProductName: '無線降噪藍牙耳機 Pro',
    Amount: 2,
    Subtotal: 6400,
    CostPrice: 4200,
    EntryAccountDate: '2026-12-10',
    BuyerName: '林雅婷',
    BuyerPhone: '02-29201111',
    pay_type: '信用卡一次付清',
    TransactionRemark: '請於上班時段配送',
    ReceiverName: '林雅婷',
    ReceiverPhone: '02-29201111',
    ReceiverMobile: '0912-345-678',
    ReceiverAddress: '新北市永和區中正路120號5樓',
    Spec: '曜石黑',
    OrderShippingId: 'SHP26120901',
  },
  {
    id: 'ORD-002',
    platform: 'Yahoo',
    transaction_id: 'TX20261208002',
    order_id: 'YH261208002',
    order_status: 'NEW (0)',
    TransferDate: '2026-12-08 16:40:00',
    ProductId: 'P-YH-2004',
    CustomizedProductId: 'MC-205',
    ProductName: '多功能氣炸烤箱 12L',
    Amount: 1,
    Subtotal: 3890,
    CostPrice: 2550,
    EntryAccountDate: '',
    BuyerName: '陳志豪',
    BuyerPhone: '02-23082222',
    pay_type: 'ATM 轉帳',
    TransactionRemark: '',
    ReceiverName: '陳志豪',
    ReceiverPhone: '02-23082222',
    ReceiverMobile: '0922-111-333',
    ReceiverAddress: '台北市萬華區成都路88號',
    Spec: '霧面白',
    OrderShippingId: '',
  },
  {
    id: 'ORD-003',
    platform: 'Rakuten',
    transaction_id: 'TX20261207003',
    order_id: 'RK261207003',
    order_status: 'SHIPPED (2)',
    TransferDate: '2026-12-07 11:20:00',
    ProductId: 'P-RK-3009',
    CustomizedProductId: 'MC-309',
    ProductName: '北海道生乳捲禮盒',
    Amount: 3,
    Subtotal: 2370,
    CostPrice: 1560,
    EntryAccountDate: '2026-12-08',
    BuyerName: '黃詩涵',
    BuyerPhone: '02-89213333',
    pay_type: '樂天點數＋信用卡',
    TransactionRemark: '冷藏配送',
    ReceiverName: '黃詩涵',
    ReceiverPhone: '02-89213333',
    ReceiverMobile: '0933-444-555',
    ReceiverAddress: '新北市永和區竹林路55號',
    Spec: '原味 6入',
    OrderShippingId: 'SHP26120709',
  },
  {
    id: 'ORD-004',
    platform: 'PChome',
    transaction_id: 'TX20261206004',
    order_id: 'PC261206004',
    order_status: 'CANCEL (1)',
    TransferDate: '2026-12-06 14:05:00',
    ProductId: 'P-PC-4012',
    CustomizedProductId: 'MC-412',
    ProductName: '不鏽鋼真空保溫壺 1.5L',
    Amount: 1,
    Subtotal: 1280,
    CostPrice: 820,
    EntryAccountDate: '',
    BuyerName: '張家瑋',
    BuyerPhone: '02-22404444',
    pay_type: '貨到付款',
    TransactionRemark: '買家取消訂單',
    ReceiverName: '張家瑋',
    ReceiverPhone: '02-22404444',
    ReceiverMobile: '0955-666-777',
    ReceiverAddress: '新北市中和區景平路210號',
    Spec: '不鏽鋼原色',
    OrderShippingId: '',
  },
];

export const MOCK_NON_PAYMENTS = [
  {
    id: 'NP-001',
    c_no: 'BP01',
    c_name: '永和店',
    transaction_id: 'TX20261208002',
    order_id: 'YH261208002',
    order_date: '2026-12-08',
    BuyerName: '陳志豪',
    pay_type: 'ATM 轉帳',
    OrderStatusDesc: '待付款（ATM 逾期提醒）',
    ProductId: 'P-YH-2004',
    ProductName: '多功能氣炸烤箱 12L',
    Amount: 1,
    Subtotal: 3890,
    CostPrice: 2550,
  },
  {
    id: 'NP-002',
    c_no: 'BP01',
    c_name: '永和店',
    transaction_id: 'TX20261205011',
    order_id: 'PC261205011',
    order_date: '2026-12-05',
    BuyerName: '吳佳蓉',
    pay_type: '超商代碼繳費',
    OrderStatusDesc: '未入帳',
    ProductId: 'P-PC-5018',
    ProductName: '智慧除濕機 10L',
    Amount: 1,
    Subtotal: 7980,
    CostPrice: 5400,
  },
];

export const MOCK_RAKUTEN_NON_PAYMENTS = [
  {
    id: 'RNP-001',
    c_no: 'RK01',
    c_name: '樂天旗艦',
    transaction_id: 'TX20261207015',
    order_id: 'RK261207015',
    order_date: '2026-12-07',
    BuyerName: '劉冠宇',
    pay_type: '銀行轉帳',
    OrderStatusDesc: '樂天未付款',
    ProductId: 'P-RK-6002',
    ProductName: '機械式鍵盤 茶軸',
    Amount: 2,
    Subtotal: 5180,
    CostPrice: 3300,
  },
];

export const orderApi = {
  /**
   * 查詢各平台訂單 (/Order/getOrder)
   */
  async getOrder({
    platform = 'Yahoo',
    sale_s_date = '',
    sale_e_date = '',
    status_id = '',
    search_orderid = '',
    search_mcproductid = '',
    useMock = false,
  } = {}) {
    const plat = str(platform, 'Yahoo');
    const sDate = str(sale_s_date).slice(0, 10);
    const eDate = str(sale_e_date).slice(0, 10);
    const status = str(status_id);
    const ordKw = str(search_orderid).toLowerCase();
    const prodKw = str(search_mcproductid).toLowerCase();

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      return MOCK_ORDERS.filter((item) => {
        if (plat && item.platform.toLowerCase() !== plat.toLowerCase()) return false;
        if (sDate && item.TransferDate.slice(0, 10) < sDate) return false;
        if (eDate && item.TransferDate.slice(0, 10) > eDate) return false;
        if (status && !item.order_status.includes(`(${status})`)) return false;
        if (ordKw && !item.order_id.toLowerCase().includes(ordKw)) return false;
        if (prodKw && !item.CustomizedProductId.toLowerCase().includes(prodKw)) return false;
        return true;
      }).map((item) => normalizeOrderRow(item, plat));
    }

    const params = {
      platform: plat,
      sale_s_date: sDate,
      sale_e_date: eDate,
      status_id: status,
      search_orderid: str(search_orderid),
      search_mcproductid: str(search_mcproductid),
    };

    const raw = await orderClient.get('/Order/getOrder', { params });
    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '查詢訂單失敗');
    }
    return extractList(raw).map((item) => normalizeOrderRow(item, plat));
  },

  /**
   * 查詢未付款訂單 (/Order/getNonPayment)
   */
  async getNonPayment({
    sale_s_date = '',
    sale_e_date = '',
    sKey = '',
    useMock = false,
  } = {}) {
    const sDate = str(sale_s_date).slice(0, 10);
    const eDate = str(sale_e_date).slice(0, 10);
    const kw = str(sKey).toLowerCase();

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      return MOCK_NON_PAYMENTS.filter((item) => {
        if (sDate && item.order_date < sDate) return false;
        if (eDate && item.order_date > eDate) return false;
        if (
          kw &&
          !item.ProductId.toLowerCase().includes(kw) &&
          !item.ProductName.toLowerCase().includes(kw)
        ) {
          return false;
        }
        return true;
      }).map((item) => normalizeOrderRow(item, 'NonPay'));
    }

    const params = {
      sale_s_date: sDate,
      sale_e_date: eDate,
      sKey: str(sKey),
    };

    const raw = await orderClient.get('/Order/getNonPayment', { params });
    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '查詢未付款訂單失敗');
    }
    return extractList(raw).map((item) => normalizeOrderRow(item, 'NonPay'));
  },

  /**
   * 查詢樂天未付款訂單 (/Order/getRakutenNonPayment)
   */
  async getRakutenNonPayment({
    sale_s_date = '',
    sale_e_date = '',
    sKey = '',
    useMock = false,
  } = {}) {
    const sDate = str(sale_s_date).slice(0, 10);
    const eDate = str(sale_e_date).slice(0, 10);
    const kw = str(sKey).toLowerCase();

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      return MOCK_RAKUTEN_NON_PAYMENTS.filter((item) => {
        if (sDate && item.order_date < sDate) return false;
        if (eDate && item.order_date > eDate) return false;
        if (
          kw &&
          !item.ProductId.toLowerCase().includes(kw) &&
          !item.ProductName.toLowerCase().includes(kw)
        ) {
          return false;
        }
        return true;
      }).map((item) => normalizeOrderRow(item, 'Rakuten'));
    }

    const params = {
      sale_s_date: sDate,
      sale_e_date: eDate,
      sKey: str(sKey),
    };

    const raw = await orderClient.get('/Order/getRakutenNonPayment', { params });
    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '查詢樂天未付款訂單失敗');
    }
    return extractList(raw).map((item) => normalizeOrderRow(item, 'Rakuten'));
  },

  /**
   * 查詢單筆訂單明細 (/Order/getOrderDetail)
   */
  async getOrderDetail({
    platform = 'Yahoo',
    transaction_id = '',
    order_id = '',
    useMock = false,
  } = {}) {
    const plat = str(platform, 'Yahoo');
    const txId = str(transaction_id);
    const ordId = str(order_id);

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      const matched =
        MOCK_ORDERS.find(
          (o) =>
            (ordId && o.order_id === ordId) ||
            (txId && o.transaction_id === txId)
        ) || MOCK_ORDERS[0];

      return {
        buyer: {
          BuyerName: matched.BuyerName,
          BuyerPhone: matched.BuyerPhone,
          pay_type: matched.pay_type,
          TransactionRemark: matched.TransactionRemark,
        },
        receiver: {
          ReceiverName: matched.ReceiverName,
          ReceiverPhone: matched.ReceiverPhone,
          ReceiverMobile: matched.ReceiverMobile,
          ReceiverAddress: matched.ReceiverAddress,
        },
        products: [
          {
            id: `${matched.id}-P1`,
            ProductId: matched.ProductId,
            CustomizedProductId: matched.CustomizedProductId,
            ProductName: matched.ProductName,
            Spec: matched.Spec,
            Amount: matched.Amount,
            Subtotal: matched.Subtotal,
            CostPrice: matched.CostPrice,
            OrderShippingId: matched.OrderShippingId,
          },
        ],
      };
    }

    const params = {
      platform: plat,
      transaction_id: txId,
      order_id: ordId,
    };

    const raw = await orderClient.get('/Order/getOrderDetail', { params });
    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '查詢訂單明細失敗');
    }

    const head = raw?.order || raw?.data || raw || {};
    const rawProducts = Array.isArray(raw?.products)
      ? raw.products
      : Array.isArray(head?.products)
      ? head.products
      : Array.isArray(raw?.rows)
      ? raw.rows
      : [];

    return {
      buyer: {
        BuyerName: str(head?.BuyerName ?? head?.buyerName),
        BuyerPhone: str(head?.BuyerPhone ?? head?.buyerPhone),
        pay_type: str(head?.pay_type ?? head?.payType),
        TransactionRemark: str(
          head?.TransactionRemark ?? head?.transactionRemark
        ),
      },
      receiver: {
        ReceiverName: str(head?.ReceiverName ?? head?.receiverName),
        ReceiverPhone: str(head?.ReceiverPhone ?? head?.receiverPhone),
        ReceiverMobile: str(head?.ReceiverMobile ?? head?.receiverMobile),
        ReceiverAddress: str(head?.ReceiverAddress ?? head?.receiverAddress),
      },
      products: rawProducts.map((p, idx) => ({
        id: str(p?.id) || `PROD-${idx}`,
        ProductId: str(p?.ProductId ?? p?.productId),
        CustomizedProductId: str(
          p?.CustomizedProductId ?? p?.customizedProductId
        ),
        ProductName: str(p?.ProductName ?? p?.productName),
        Spec: str(p?.Spec ?? p?.spec),
        Amount: Math.trunc(num(p?.Amount ?? p?.amount, 0)),
        Subtotal: Math.trunc(num(p?.Subtotal ?? p?.subtotal, 0)),
        CostPrice: Math.trunc(num(p?.CostPrice ?? p?.costPrice, 0)),
        OrderShippingId: str(p?.OrderShippingId ?? p?.orderShippingId),
      })),
    };
  },
};