import axios from 'axios';

const tsProcessClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/TSProcess',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

tsProcessClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      const msg = data.ErrorMessage || data.ResponseMessage || data.Message || '作業失敗';
      return Promise.reject(new Error(msg));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const tsProcessApi = {
  // 1. 發票補登集點
  // 同時帶入 invoice_no 與 invoiceNo 以相容 checkERP / checkDuplicate / appendPoint 的讀取邏輯
  appendPoint(body) {
    const invoiceVal = (body.invoice_no || body.invoiceNo || '').trim().toUpperCase();
    const payload = {
      ...body,
      invoice_no: invoiceVal,
      invoiceNo: invoiceVal,
      credit_card_no: (body.credit_card_no || '').trim(),
    };
    return tsProcessClient.post('/appendPoint', payload);
  },

  // 2. 電商交易紀錄分頁查詢
  // 查詢條件透過 JSON body 傳遞，page / rows / sidx / sord 透過 query params 傳遞
  getECLogByOrderNO(body, { page = 1, rows = 10, sidx = 'auth_date', sord = 'DESC' } = {}) {
    return tsProcessClient.post('/getECLogByOrderNO', body, {
      params: { page, rows, sidx, sord },
    });
  },

  // 3. 電商退款作業
  refundEC(body) {
    // body: { order_no, amt }
    return tsProcessClient.post('/refundEC', body);
  },
};