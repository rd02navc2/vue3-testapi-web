import axios from 'axios';

function createClient(baseURL) {
  const client = axios.create({
    baseURL, 'http://192.168.5.70:8088/Surrounding/rest/pos2',
    timeout: 70000,
    headers: {
      Accept: 'application/json',
    },
  });

  client.interceptors.response.use(
    (response) => response.data,
    (error) => {
      const data = error?.response?.data;
      let message = error?.message || '網路請求異常';

      if (typeof data === 'string' && data.trim()) {
        try {
          const parsed = JSON.parse(data);
          message = parsed.message || parsed.error || data;
        } catch {
          message = data;
        }
      } else if (data && typeof data === 'object') {
        message = data.message || data.error || JSON.stringify(data);
      }

      return Promise.reject(new Error(message));
    }
  );

  return client;
}

const pos2Client = createClient('/Surrounding/rest/pos2');
const posClient = createClient('/Surrounding/rest/pos');

function clean(val) {
  return typeof val === 'string' ? val.trim() : val;
}

function getClient(version = 'pos2') {
  return version === 'pos' ? posClient : pos2Client;
}

export const pos2Api = {
  // LinePay (PurchasePos2ServiceImpl / PurchaseServiceImpl)
  linePayment({ orderId, center, counterID, productName, amt, oneTimeKey }, version = 'pos2') {
    return getClient(version).get('/LinePay/payment', {
      params: {
        orderId: clean(orderId),
        center: clean(center),
        counterID: clean(counterID),
        productName: clean(productName),
        amt: Number(amt ?? 0),
        oneTimeKey: clean(oneTimeKey),
      },
    });
  },
  linePaymentDetail(transactionId, version = 'pos2') {
    return getClient(version).get('/LinePay/detail', {
      params: { transactionId: clean(transactionId) },
    });
  },
  linePayRefund(orderId, version = 'pos2') {
    return getClient(version).get('/LinePay/refund', {
      params: { orderId: clean(orderId) },
    });
  },

  // PXPay (PurchasePos2ServiceImpl / PurchaseServiceImpl)
  pxpayPayment({ orderId, center, counterID, posID, posDateTime, productName, amt, oneTimeKey }, version = 'pos2') {
    return getClient(version).get('/PXPay/payment', {
      params: {
        orderId: clean(orderId),
        center: clean(center),
        counterID: clean(counterID),
        posID: clean(posID),
        posDateTime: clean(posDateTime),
        productName: clean(productName),
        amt: Number(amt ?? 0),
        oneTimeKey: clean(oneTimeKey),
      },
    });
  },
  pxpayQuery(orderId, version = 'pos2') {
    return getClient(version).get('/PXPay/query', {
      params: { orderId: clean(orderId) },
    });
  },
  pxpayRefund(
    { transactionId, orderId, center, posID, productName, amt, newOrderId, posDateTime },
    version = 'pos2'
  ) {
    return getClient(version).get('/PXPay/refund', {
      params: {
        transactionId: clean(transactionId),
        orderId: clean(orderId),
        center: clean(center),
        posID: clean(posID),
        productName: clean(productName),
        amt: Number(amt ?? 0),
        newOrderId: clean(newOrderId),
        posDateTime: clean(posDateTime),
      },
    });
  },

  // TaiwanPay (PurchasePos2ServiceImpl / PurchaseServiceImpl / TaiwanPayPosService)
  taiwanpayPayment({ orderId, posID, amt, oneTimeKey }, version = 'pos2') {
    return getClient(version).get('/TaiwanPay/payment', {
      params: {
        orderId: clean(orderId),
        posID: clean(posID),
        amt: Number(amt ?? 0),
        oneTimeKey: clean(oneTimeKey),
      },
    });
  },
  taiwanpayQuery(orderId, posID, version = 'pos2') {
    return getClient(version).get('/TaiwanPay/query', {
      params: {
        orderId: clean(orderId),
        posID: clean(posID) || undefined,
      },
    });
  },
  taiwanPayQueryStatus(orderID, version = 'pos2') {
    return getClient(version).get('/TaiwanPay/queryTransactionStatus', {
      params: { orderID: clean(orderID) },
    });
  },
  taiwanpayRefund(amt, orderId, version = 'pos2') {
    return getClient(version).get('/TaiwanPay/refund', {
      params: { amt: Number(amt ?? 0), orderId: clean(orderId) },
    });
  },

  // OnePay (PurchasePos2ServiceImpl / PurchaseServiceImpl)
  onepayPayment({ orderId, posID, posDateTime, amt, oneTimeKey }, version = 'pos2') {
    return getClient(version).get('/OnePay/payment', {
      params: {
        orderId: clean(orderId),
        posID: clean(posID),
        posDateTime: clean(posDateTime),
        amt: Number(amt ?? 0),
        oneTimeKey: clean(oneTimeKey),
      },
    });
  },
  onepayQuery({ orderId, posID, posDateTime, oneTimeKey, tradeType }, version = 'pos2') {
    return getClient(version).get('/OnePay/query', {
      params: {
        orderId: clean(orderId),
        posID: clean(posID),
        posDateTime: clean(posDateTime),
        oneTimeKey: clean(oneTimeKey),
        tradeType: clean(tradeType),
      },
    });
  },
  onepayRefund({ newOrderId, posID, posDateTime, amt, oneTimeKey, transNo }, version = 'pos2') {
    return getClient(version).get('/OnePay/refund', {
      params: {
        newOrderId: clean(newOrderId),
        posID: clean(posID),
        posDateTime: clean(posDateTime),
        amt: Number(amt ?? 0),
        oneTimeKey: clean(oneTimeKey),
        transNo: clean(transNo),
      },
    });
  },

  // PacePayPosService
  pacepayPayment(orderId, amount, version = 'pos2') {
    return getClient(version).get('/PacePay/payment', {
      params: { orderId: clean(orderId), amount: Number(amount ?? 0) },
    });
  },
  pacepayVerifyBarcode(transactionId, decryptedKey, version = 'pos2') {
    return getClient(version).post('/PacePay/verifyBarcode', {
      transactionId: clean(transactionId),
      decryptedKey: clean(decryptedKey),
    });
  },
  pacePayQuery(transactionId, version = 'pos2') {
    return getClient(version).get('/PacePay/query', {
      params: { transactionId: clean(transactionId) },
    });
  },
  pacePayRefund(transactionId, amount, version = 'pos2') {
    return getClient(version).get('/PacePay/refund', {
      params: { transactionId: clean(transactionId), amount: Number(amount ?? 0) },
    });
  },

  // ReadingSpacePosService
  readingSpacePurchase({ center, counterID, posID, cardNO, price }, version = 'pos2') {
    return getClient(version).get('/ReadingSpace/purchase', {
      params: {
        center: clean(center),
        counterID: clean(counterID),
        posID: clean(posID),
        cardNO: clean(cardNO),
        price: Number(price ?? 0),
      },
    });
  },
  readingSpaceEnter(center, cardNO, version = 'pos2') {
    return getClient(version).get(
      `/ReadingSpace/enter/${encodeURIComponent(clean(center))}/${encodeURIComponent(clean(cardNO))}`
    );
  },
  readingSpaceExit(center, cardNO, version = 'pos2') {
    return getClient(version).get(
      `/ReadingSpace/exit/${encodeURIComponent(clean(center))}/${encodeURIComponent(clean(cardNO))}`
    );
  },
  readingSpaceRefund(center, invoiceNO, cardNO, refundDate, version = 'pos2') {
    return getClient(version).get(
      `/ReadingSpace/refund/${encodeURIComponent(clean(center))}/${encodeURIComponent(
        clean(invoiceNO)
      )}/${encodeURIComponent(clean(cardNO))}/${encodeURIComponent(clean(refundDate))}`
    );
  },

  // CouponPosService & InvoicePosService
  getCouponByInvoiceNO(invoiceNo, version = 'pos2') {
    return getClient(version).get('/Coupon/getCouponByInvoiceNO', {
      params: { invoiceNo: clean(invoiceNo) },
    });
  },
  getCouponStatus(couponIdsStr, version = 'pos2') {
    return getClient(version).get('/Coupon/getCouponStatus', {
      params: { couponIdsStr: clean(couponIdsStr) },
    });
  },
  doCouponInvalid(center, couponID, version = 'pos2') {
    return getClient(version).post('/Coupon/doCouponInvalid', {
      center: clean(center),
      couponID: clean(couponID),
    });
  },
  doRecoveryInvoice(invoiceNO, cashierID, version = 'pos2') {
    return getClient(version).get('/Invoice/doRecoveryInvoice', {
      params: { invoiceNO: clean(invoiceNO), cashierID: clean(cashierID) },
    });
  },

  // PosDetailService
  getTDByInvoiceNO(center, invoiceNO, invoiceDate, version = 'pos2') {
    return getClient(version).get('/PosDetail/getTDByInvoiceNO', {
      params: {
        center: clean(center),
        invoiceNO: clean(invoiceNO),
        invoiceDate: clean(invoiceDate) || undefined,
      },
    });
  },
  getTDByCardNO(center, start, end, cardNo, version = 'pos2') {
    return getClient(version).get('/PosDetail/getTDByCardNO', {
      params: {
        center: clean(center),
        start: clean(start),
        end: clean(end),
        cardNo: clean(cardNo),
      },
    });
  },
  getTDByCreditCardNO(center, invoiceDateS, invoiceDateE, preCardNo, endCardNo, version = 'pos2') {
    return getClient(version).get('/PosDetail/getTDByCreditCardNO', {
      params: {
        center: clean(center),
        invoiceDateS: clean(invoiceDateS),
        invoiceDateE: clean(invoiceDateE),
        preCardNo: clean(preCardNo),
        endCardNo: clean(endCardNo),
      },
    });
  },

  // PrivilegeService
  privilegeSearch({ type, identity, brandCode, storeCode, sourceUuid, privilegeCode }, version = 'pos2') {
    return getClient(version).get('/Privilege/search', {
      params: {
        type: clean(type),
        identity: clean(identity),
        brandCode: clean(brandCode),
        storeCode: clean(storeCode),
        sourceUuid: clean(sourceUuid),
        privilegeCode: clean(privilegeCode),
      },
    });
  },
  privilegeTransactionCheck(convertedType, transactionId, version = 'pos2') {
    return getClient(version).get('/Privilege/transactionCheck', {
      params: {
        convertedType: clean(convertedType),
        transactionId: clean(transactionId),
      },
    });
  },
  privilegeAvailableList(brandCode, storeCode, type, identity, version = 'pos2') {
    return getClient(version).get('/Privilege/availableList', {
      params: {
        brandCode: clean(brandCode),
        storeCode: clean(storeCode),
        type: clean(type),
        identity: clean(identity),
      },
    });
  },
};