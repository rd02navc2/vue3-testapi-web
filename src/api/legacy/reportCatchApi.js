import axios from 'axios';

const reportCatchClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/ReportCatch',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

reportCatchClient.interceptors.response.use(
  (response) => {
    if (response.config && response.config.responseType === 'blob') {
      return response;
    }
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || '報表匯出失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const reportCatchApi = {
  // 1. 自營商品資料排行 Excel
  genProductRankExcel(body) {
    // body: { sale_s_date, sale_e_date, counter_id, search_counterid, count }
    return reportCatchClient.post('/genProductRankExcel', body);
  },

  // 2. 會員名單 Excel
  genMemberListExcel(body) {
    // body: { sale_s_date, sale_e_date, search_type, search_counterid, search_city, exclude_city, isExclude, isInclude, search_exclude }
    return reportCatchClient.post('/genMemberListExcel', body);
  },

  // 3. 部類銷售 Excel
  genDeptTransactionExcel(body) {
    // body: { sale_s_date, sale_e_date, sidx, sord }
    return reportCatchClient.post('/genDeptTransactionExcel', body);
  },

  // 4. 部類消費 Excel
  genMemberBuyExcel(body) {
    // body: { sale_s_date, sale_e_date, sex_type, age_level, search_city, sidx, sord }
    return reportCatchClient.post('/genMemberBuyExcel', body);
  },

  // 5. 年齡層消費 Excel
  genMemberAgeBuyExcel(body) {
    // body: { sale_s_date, sale_e_date, search_type, search_counterid, sex_type, search_city, sidx, sord }
    return reportCatchClient.post('/genMemberAgeBuyExcel', body);
  },

  // 6. 下載已產出檔案 (後端以 request.getParameter("filename") 讀取)
  downloadFile(filename) {
    return reportCatchClient.post(
      '/download',
      {},
      {
        params: { filename },
        responseType: 'blob',
      }
    );
  },
};