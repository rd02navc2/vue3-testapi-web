import axios from 'axios';

const tsClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/ts',
  timeout: 70000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

tsClient.interceptors.response.use(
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

export const tsPaymentApi = {
  // === PayPlus (/Surrounding/rest/ts/PP) ===
  ppConnectTest() {
    return tsClient.get('/PP/connectTest');
  },
  getPaymentBarcode(payload) {
    return tsClient.post('/PP/getPaymentBarcode', payload);
  },
  getCreditCardStatus(payload) {
    return tsClient.post('/PP/getCreditCardStatus', payload);
  },
  deleteCreditCardAuth(payload) {
    return tsClient.post('/PP/deleteCreditCardAuth', payload);
  },
  getCreditCardList(payload) {
    return tsClient.post('/PP/getCreditCardList', payload);
  },
  getCardPage(payload) {
    return tsClient.post('/PP/getCardPage', payload);
  },
  get3DResult(rawJsonOrObj) {
    const body = typeof rawJsonOrObj === 'string' ? rawJsonOrObj : JSON.stringify(rawJsonOrObj);
    return tsClient.post('/PP/get3DResult', body);
  },
  get3DPage(payload) {
    return tsClient.post('/PP/get3DPage', payload);
  },

  // === TSPG & NCCC (/Surrounding/rest/ts/PG) ===
  pgConnectTest() {
    return tsClient.get('/PG/connectTest');
  },
  tsAuth(payload) {
    return tsClient.post('/PG/auth', payload);
  },
  tsAuthCancel(payload) {
    return tsClient.post('/PG/authCancel', payload);
  },
  tsRefund(payload) {
    return tsClient.post('/PG/refund', payload);
  },
  tsRefundCancel(payload) {
    return tsClient.post('/PG/refundCancel', payload);
  },
  tsQuery(payload) {
    return tsClient.post('/PG/query', payload);
  },
  pgGetStatus(payload) {
    return tsClient.post('/PG/getStatus', payload);
  },
  ncccAuth(payload) {
    return tsClient.post('/PG/ncccauth', payload);
  },
  ncccAuthCancel(payload) {
    return tsClient.post('/PG/ncccauthCancel', payload);
  },
  ncccUpload(payload) {
    return tsClient.post('/PG/ncccupload', payload);
  },
  ncccDownload() {
    return tsClient.post('/PG/ncccdownload', {});
  },

  // === OneOnAir (/Surrounding/rest/ts/OOA) ===
  ooaGetPaymentUrl(payload) {
    return tsClient.post('/OOA/getPaymentUrl', payload);
  },
  ooaRefund(payload) {
    return tsClient.post('/OOA/refund', payload);
  },
  ooaQuery(payload) {
    return tsClient.post('/OOA/query', payload);
  },
  ooaGetStatus(payload) {
    return tsClient.post('/OOA/getStatus', payload);
  },
  ooaRobot(mode, rawJsonOrObj) {
    const validModes = ['AIRobot', 'ITRobot', 'echo'];
    const endpoint = validModes.includes(mode) ? mode : 'echo';
    const body = typeof rawJsonOrObj === 'string' ? rawJsonOrObj : JSON.stringify(rawJsonOrObj);
    return tsClient.post(`/OOA/${endpoint}`, body);
  },
};
