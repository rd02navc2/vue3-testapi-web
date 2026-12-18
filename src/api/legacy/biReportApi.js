import axios from 'axios';

const BASE_URL = 'http://192.168.5.70:8092/Revenue/rest/BIReport';

const biReportClient = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

biReportClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (!data || data.Success !== 'Y') {
      return Promise.reject(
        new Error(data?.ErrorMessage || data?.Message || '產生報表失敗')
      );
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const biReportApi = {
  // 1. 樓層部類業績分析
  genSaleAnalysisExcel(payload) {
    return biReportClient.post('/genSaleAnalysisExcel', payload);
  },

  // 2. 交易筆單價分析
  genSaleRecordAnalysisExcel(payload) {
    return biReportClient.post('/genSaleRecordAnalysisExcel', payload);
  },

  // 3. 毛利狀況分析
  genGrossProfitExcel(payload) {
    return biReportClient.post('/genGrossProfitExcel', payload);
  },

  // 4. 各櫃業績分析
  genSaleCounterAnalysisExcel(payload) {
    return biReportClient.post('/genSaleCounterAnalysisExcel', payload);
  },

  // 5. 串流下載報表檔案 (/download?filename=...)
  async downloadExcel(filePath) {
    const res = await axios.get(`${BASE_URL}/download`, {
      params: { filename: filePath },
      responseType: 'blob',
      withCredentials: true,
    });

    const extractedName =
      filePath.split(/[/\\]/).pop() || `BIReport_${Date.now()}.xlsx`;
    const blob = new Blob([res.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = extractedName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },
};