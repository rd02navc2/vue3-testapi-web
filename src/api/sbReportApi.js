import axios from 'axios';

const sbReportClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/SBReport',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

sbReportClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || '查詢失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const sbReportApi = {
  // 1. 接駁車上下車統計分頁查詢
  // 查詢參數透過 JSON body 傳遞，page / rows / sidx / sord 透過 query params 傳遞
  getSBCounter(body, { page = 1, rows = 10, sidx = 'access_date', sord = 'ASC' } = {}) {
    return sbReportClient.post('/getSBCounter', body, {
      params: { page, rows, sidx, sord },
    });
  },

  // 2. 接駁車搭乘會員明細查詢（支援 card_id 透過 getUserIdByCID 轉查會員編號）
  getSBMember(body, { page = 1, rows = 10, sidx = '', sord = 'ASC' } = {}) {
    return sbReportClient.post('/getSBMember', body, {
      params: { page, rows, sidx, sord },
    });
  },
};