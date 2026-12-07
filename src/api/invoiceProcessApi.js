import axios from 'axios';

const invoiceClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/InvoiceProcess',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

invoiceClient.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && res.Success === 'N') {
      return Promise.reject(
        new Error(res.ErrorMessage || res.return_message || res.Message || '作業失敗')
      );
    }
    return res;
  },
  (error) => Promise.reject(error)
);

export const invoiceProcessApi = {
  // 1. 一般發票點數補登
  appendInvoice(payload) {
    // { card_id, invoice_no }
    return invoiceClient.post('/appendInvoice', payload);
  },

  // 2. 發票補登退回 / 沖正
  appendReturn(payload) {
    // { card_id, invoice_no, total_price, invoice_date }
    return invoiceClient.post('/appendReturn', payload);
  },

  // 3. 停車折抵發票補登
  appendInvoice4Parking(payload) {
    // { sChannel, invoice_no, car_no }
    return invoiceClient.post('/appendInvoice4Parking', payload);
  },

  // 4. 發票抽獎 / App 收據登錄
  appendInvoicePrize(payload) {
    // { card_id, invoice_no }
    return invoiceClient.post('/appendInvoicePrize', payload);
  },

  // 5. 影城發票補登
  theaterAppend(payload) {
    // { card_id, invoice_no, total_price, invoice_date, point_type }
    return invoiceClient.post('/TheaterAppend', payload);
  },
};