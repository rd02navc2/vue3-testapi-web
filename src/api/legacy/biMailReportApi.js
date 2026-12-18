import axios from 'axios';

const biMailReportClient = axios.create({
  baseURL: 'http://192.168.5.70:8092/Revenue/rest/BIMailReport',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

biMailReportClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (!data || data.Success !== 'Y') {
      return Promise.reject(
        new Error(data?.ErrorMessage || data?.Message || '產生派報報表失敗')
      );
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const biMailReportApi = {
  // 1. 派報-樓層業績分析
  genMailFloorAnalysisExcel(payload) {
    return biMailReportClient.post('/genMailFloorAnalysisExcel', payload);
  },

  // 2. 派報-營業部門業績分析
  genMailSalesAnalysisExcel(payload) {
    return biMailReportClient.post('/genMailSalesAnalysisExcel', payload);
  },

  // 3. 派報-部類業績分析
  genMailDeptAnalysisExcel(payload) {
    return biMailReportClient.post('/genMailDeptAnalysisExcel', payload);
  },
};