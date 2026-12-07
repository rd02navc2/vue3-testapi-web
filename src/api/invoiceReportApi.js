import axios from 'axios';

const invoiceReportClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/InvoiceReport',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

invoiceReportClient.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && res.Success === 'N') {
      return Promise.reject(new Error(res.ErrorMessage || res.Message || '報表查詢失敗'));
    }
    return res;
  },
  (error) => Promise.reject(error)
);

export const invoiceReportApi = {
  // 1. 查詢當日車號停車發票紀錄
  getParkingLog(body, paging = { page: 1, rows: 20, sidx: 'access_date', sord: 'desc' }) {
    // body: { car_no }
    return invoiceReportClient.post('/getParkingLog', body, { params: paging });
  },

  // 2. 分頁查詢發票補登紀錄
  getInvoiceAppendQry(body, paging = { page: 1, rows: 10, sidx: 'access_date', sord: 'asc' }) {
    // body: { point_type, from_date, end_date, sidx, sord }
    return invoiceReportClient.post('/getInvoiceAppendQry', body, { params: paging });
  },

  // 3. 依使用者/會員編號 (user_id) 分頁查詢發票補登紀錄
  getInvAppQryByUID(body, paging = { page: 1, rows: 10, sidx: 'access_date', sord: 'desc' }) {
    // body: { user_id }
    return invoiceReportClient.post('/getInvAppQryByUID', body, { params: paging });
  },
};