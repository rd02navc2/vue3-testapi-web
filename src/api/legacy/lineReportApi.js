import axios from 'axios';

const lineReportClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/LineReport',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

lineReportClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || '報表查詢失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const lineReportApi = {
  // 查詢交易筆數、POS 金額與客單價統計
  getLineCounter(
    body = { sFromDate: '', sEndDate: '' },
    paging = { page: 1, rows: 20, sidx: 'access_date', sord: 'desc' }
  ) {
    return lineReportClient.post('/getLineCounter', body, { params: paging });
  },
};