import axios from 'axios';

const employeeClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/Employee',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

employeeClient.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && res.Success === 'N') {
      return Promise.reject(new Error(res.ErrorMessage || res.Message || '查詢失敗'));
    }
    return res;
  },
  (error) => Promise.reject(error)
);

export const employeeApi = {
  // 1. 查詢員工清單 (支援關鍵字 SearchID 與排序 sidx / sord)
  getEmployee(params = { SearchID: '', sidx: 'code', sord: 'ASC' }) {
    return employeeClient.post('/getEmployee', params);
  },

  // 2. 依 employee_id 取得單一員工完整人事明細
  getEmployeeByID(employeeId) {
    return employeeClient.post('/getEmployeeByID', {
      employee_id: employeeId,
    });
  },
};