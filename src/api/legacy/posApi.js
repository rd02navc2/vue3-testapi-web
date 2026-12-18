import axios from 'axios';

const posClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/pos',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

function parseIfJson(raw) {
  if (typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return raw;
    }
  }
  return raw;
}

posClient.interceptors.response.use(
  (response) => {
    const data = parseIfJson(response.data);
    if (
      data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      'code' in data &&
      data.code !== null &&
      data.code !== undefined
    ) {
      const codeStr = String(data.code);
      if (
        codeStr !== '0' &&
        codeStr !== '0000' &&
        codeStr !== '000000' &&
        codeStr !== '200' &&
        codeStr.toLowerCase() !== 'finished'
      ) {
        return Promise.reject(
          new Error(data.message || `POS 作業失敗 (code: ${data.code})`)
        );
      }
    }
    return data;
  },
  (error) => {
    const parsedErr = parseIfJson(error?.response?.data);
    const rawMsg =
      (parsedErr && typeof parsedErr === 'object' && (parsedErr.message || parsedErr.ErrorMessage)) ||
      (typeof parsedErr === 'string' && parsedErr) ||
      error.message;
    return Promise.reject(new Error(typeof rawMsg === 'string' ? rawMsg : '請求失敗'));
  }
);

function trimStr(val) {
  return String(val ?? '').trim();
}

export const posApi = {
  // Detail
  getDetailByInvoiceNO(center, invoiceDate, invoiceNo) {
    return posClient.get(
      `/Detail/getDetailByInvoiceNO/${encodeURIComponent(trimStr(center))}/${encodeURIComponent(trimStr(invoiceDate))}/${encodeURIComponent(trimStr(invoiceNo))}`
    );
  },

  getDetailByCreditCardNO(center, invoiceDateS, invoiceDateE, preCardNo, endCardNo) {
    return posClient.get(
      `/Detail/getDetailByCreditCardNO/${encodeURIComponent(trimStr(center))}/${encodeURIComponent(trimStr(invoiceDateS))}/${encodeURIComponent(trimStr(invoiceDateE))}/${encodeURIComponent(trimStr(preCardNo))}/${encodeURIComponent(trimStr(endCardNo))}`
    );
  },

  getDetailByCardNO(center, invoiceDateS, invoiceDateE, cardNo) {
    return posClient.get(
      `/Detail/getDetailByCardNO/${encodeURIComponent(trimStr(center))}/${encodeURIComponent(trimStr(invoiceDateS))}/${encodeURIComponent(trimStr(invoiceDateE))}/${encodeURIComponent(trimStr(cardNo))}`
    );
  },

  // Privilege
  searchPrivilege(params) {
    return posClient.get('/Privilege/search', {
      params: {
        brandCode: trimStr(params?.brandCode),
        storeCode: trimStr(params?.storeCode),
        sourceUuid: trimStr(params?.sourceUuid),
        type: trimStr(params?.type),
        identity: trimStr(params?.identity),
        privilegeCode: trimStr(params?.privilegeCode),
      },
    });
  },

  redeemPrivilege(params) {
    return posClient.get('/Privilege/redeem', {
      params: {
        type: trimStr(params?.type),
        identity: trimStr(params?.identity),
        transactionId: trimStr(params?.transactionId),
        transactionType: trimStr(params?.transactionType),
        brandCode: trimStr(params?.brandCode),
        storeCode: trimStr(params?.storeCode),
        sourceUuid: trimStr(params?.sourceUuid),
        privilegeCode: trimStr(params?.privilegeCode),
        quantity: Number(params?.quantity ?? 1),
      },
    });
  },

  checkPrivilegeTransaction(params) {
    return posClient.get('/Privilege/transaction_check', {
      params: {
        brandCode: trimStr(params?.brandCode),
        type: trimStr(params?.type),
        transactionId: trimStr(params?.transactionId),
      },
    });
  },

  getAvailablePrivileges(params) {
    return posClient.get('/Privilege/available_list', {
      params: {
        brandCode: trimStr(params?.brandCode),
        storeCode: trimStr(params?.storeCode),
        type: trimStr(params?.type),
        identity: trimStr(params?.identity),
      },
    });
  },

  // PXPay
  pxpayPurchase(params) {
    return posClient.get('/PXPay/purchase', {
      params: {
        center: trimStr(params?.center),
        counterID: trimStr(params?.counterID),
        posID: trimStr(params?.posID),
        posDateTime: trimStr(params?.posDateTime),
        productName: trimStr(params?.productName),
        amt: Number(params?.amt ?? 0),
        oneTimeKey: trimStr(params?.oneTimeKey),
        orderID: trimStr(params?.orderID),
      },
    });
  },

  pxpayRefund(center, invoiceNo, orderId, newOrderId, posDateTime) {
    return posClient.get(
      `/PXPay/refund/${encodeURIComponent(trimStr(center))}/${encodeURIComponent(trimStr(invoiceNo))}/${encodeURIComponent(trimStr(orderId))}/${encodeURIComponent(trimStr(newOrderId))}/${encodeURIComponent(trimStr(posDateTime))}`
    );
  },

  // ReadingSpace
  readingSpacePurchase(params) {
    return posClient.get('/ReadingSpace/purchase', {
      params: {
        center: trimStr(params?.center),
        counterID: trimStr(params?.counterID),
        posID: trimStr(params?.posID),
        cardNO: trimStr(params?.cardNO),
        price: Number(params?.price ?? 0),
      },
    });
  },

  readingSpaceEnter(center, cardNO) {
    return posClient.get(
      `/ReadingSpace/enter/${encodeURIComponent(trimStr(center))}/${encodeURIComponent(trimStr(cardNO))}`
    );
  },

  readingSpaceExit(center, cardNO) {
    return posClient.get(
      `/ReadingSpace/exit/${encodeURIComponent(trimStr(center))}/${encodeURIComponent(trimStr(cardNO))}`
    );
  },

  readingSpaceRefund(center, invoiceNO, cardNO, refundDate) {
    return posClient.get(
      `/ReadingSpace/refund/${encodeURIComponent(trimStr(center))}/${encodeURIComponent(trimStr(invoiceNO))}/${encodeURIComponent(trimStr(cardNO))}/${encodeURIComponent(trimStr(refundDate))}`
    );
  },

  readingSpaceConnectTest() {
    return posClient.get('/ReadingSpace/connectTest');
  },

  // Action
  checkBarcode(params) {
    return posClient.get('/Action/checkBarcode', {
      params: {
        center: trimStr(params?.center),
        counterID: trimStr(params?.counterID),
        posID: trimStr(params?.posID),
        barcode: trimStr(params?.barcode),
      },
    });
  },

  // Coupon
  getCouponByInvoiceNO(invoiceNO) {
    return posClient.get(
      `/Coupon/getCouponByInvoiceNO/${encodeURIComponent(trimStr(invoiceNO))}`
    );
  },

  doCouponInvalid(center, couponID) {
    return posClient.get(`/Coupon/doCouponInvalid/${encodeURIComponent(trimStr(center))}`, {
      params: {
        couponID: trimStr(couponID),
      },
    });
  },

  // Invoice POS
  doRecoveryInvoice(invoiceNO, cashierID) {
    return posClient.get(
      `/Invoice/doRecoveryInvoice/${encodeURIComponent(trimStr(invoiceNO))}/${encodeURIComponent(trimStr(cashierID))}`
    );
  },

  // LinePay POS
  linePayPurchase(params) {
    return posClient.get('/LinePay/purchase', {
      params: {
        center: trimStr(params?.center),
        counterID: trimStr(params?.counterID),
        productName: trimStr(params?.productName),
        amt: Number(params?.amt ?? 0),
        oneTimeKey: trimStr(params?.oneTimeKey),
        orderID: trimStr(params?.orderID),
      },
    });
  },

  linePayRefund(center, invoiceNO, orderID) {
    return posClient.get(
      `/LinePay/refund/${encodeURIComponent(trimStr(center))}/${encodeURIComponent(trimStr(invoiceNO))}/${encodeURIComponent(trimStr(orderID))}`
    );
  },

  // OnePay POS
  onePayPurchase(params) {
    return posClient.get('/OnePay/purchase', {
      params: {
        center: trimStr(params?.center),
        counterID: trimStr(params?.counterID),
        posID: trimStr(params?.posID),
        posDateTime: trimStr(params?.posDateTime),
        productName: trimStr(params?.productName),
        amt: Number(params?.amt ?? 0),
        oneTimeKey: trimStr(params?.oneTimeKey),
        orderID: trimStr(params?.orderID),
        moPayType: trimStr(params?.moPayType),
      },
    });
  },

  onePayRefund(center, invoiceNo, orderId, newOrderId, posId, posDateTime) {
    return posClient.get(
      `/OnePay/refund/${encodeURIComponent(trimStr(center))}/${encodeURIComponent(trimStr(invoiceNo))}/${encodeURIComponent(trimStr(orderId))}/${encodeURIComponent(trimStr(newOrderId))}/${encodeURIComponent(trimStr(posId))}/${encodeURIComponent(trimStr(posDateTime))}`
    );
  },

  onePayQuery(params) {
    return posClient.get('/OnePay/query', {
      params: {
        center: trimStr(params?.center),
        posID: trimStr(params?.posID),
        posDateTime: trimStr(params?.posDateTime),
        oneTimeKey: trimStr(params?.oneTimeKey),
        orderID: trimStr(params?.orderID),
        tradeType: trimStr(params?.tradeType),
      },
    });
  },

  // TaiwanPay POS
  taiwanPayPurchase(params) {
    return posClient.get('/TaiwanPay/purchase', {
      params: {
        center: trimStr(params?.center),
        counterID: trimStr(params?.counterID),
        posID: trimStr(params?.posID),
        posDateTime: trimStr(params?.posDateTime),
        productName: trimStr(params?.productName),
        amt: Number(params?.amt ?? 0),
        oneTimeKey: trimStr(params?.oneTimeKey),
        orderID: trimStr(params?.orderID),
      },
    });
  },

  taiwanPayRefund(center, invoiceNO, orderID, posID, posDateTime) {
    return posClient.get(
      `/TaiwanPay/refund/${encodeURIComponent(trimStr(center))}/${encodeURIComponent(trimStr(invoiceNO))}/${encodeURIComponent(trimStr(orderID))}/${encodeURIComponent(trimStr(posID))}/${encodeURIComponent(trimStr(posDateTime))}`
    );
  },

  taiwanPayQuery(orderID, posID) {
    return posClient.get(
      `/TaiwanPay/query/${encodeURIComponent(trimStr(orderID))}/${encodeURIComponent(trimStr(posID))}`
    );
  },
};

export default posApi;
