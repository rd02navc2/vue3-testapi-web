import axios from 'axios';

const biMailReportCentryClient = axios.create({
  baseURL: 'http://192.168.5.70:8092/Revenue/rest/BIMailReportCentry',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

biMailReportCentryClient.interceptors.response.use(
  (response) => {
    // 控制器回傳 text/html; charset=UTF-8 的 JSON 字串
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (!data || data.Success !== 'Y') {
      return Promise.reject(
        new Error(data?.ErrorMessage || data?.Message || '產生影城派報報表失敗')
      );
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const biMailReportCentryApi = {
  // 產生影城派報分析 Excel (genBIMailReportCentry)
  // payload: { sale_s_date, search_floor, isContrast, cont_sale_s_date }
  genBIMailReportCentry(payload) {
    return biMailReportCentryClient.post('/genBIMailReportCentry', payload);
  },
};