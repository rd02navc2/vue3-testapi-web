import axios from 'axios';

const sposClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/spos',
  timeout: 70000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

sposClient.interceptors.response.use(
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

function clean(val) {
  return typeof val === 'string' ? val.trim() : val;
}

export const sposApi = {
  // MemberController: GET /Surrounding/rest/spos/Member/getMemberByCardID
  getMemberByCardID(cardID) {
    return sposClient.get('/Member/getMemberByCardID', {
      params: { cardID: clean(cardID) },
    });
  },

  // PaymentController: GET /Surrounding/rest/spos/Payment/getPaymentType
  getPaymentType() {
    return sposClient.get('/Payment/getPaymentType');
  },

  // ProductController: GET /Surrounding/rest/spos/Product/getProductByPNO/{pNO}
  getProductByPNO(pNO) {
    return sposClient.get(`/Product/getProductByPNO/${encodeURIComponent(clean(pNO))}`);
  },

  // TransactionController: POST /Surrounding/rest/spos/Transaction/upload
  uploadTransactions(transactions, authorization) {
    const headers = {};
    if (authorization && clean(authorization)) {
      const raw = clean(authorization);
      headers.authorization = raw.toLowerCase().startsWith('bearer ') ? raw : `Bearer ${raw}`;
    }

    return sposClient.post('/Transaction/upload', transactions, { headers });
  },
};
