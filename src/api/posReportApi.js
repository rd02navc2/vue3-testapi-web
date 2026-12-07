import axios from 'axios';

const posReportClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/PosReport',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

posReportClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || 'POS 報表查詢失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const posReportApi = {
  // 1. 查詢 POS 交易與補登點數資料
  getPosData(body, paging = { page: 1, rows: 10, sidx: '', sord: 'asc' }) {
    // body: { fromDate, counter_id, amt, sidx, sord }
    return posReportClient.post('/getPosData', body, { params: paging });
  },

  // 2. 依員工編號查詢員工資料
  getEmployeeByID(employeeId) {
    // body: { employee_id }
    return posReportClient.post('/getEmployeeByID', { employee_id: employeeId });
  },
};