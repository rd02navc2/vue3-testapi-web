import axios from 'axios';

const revenueClient = axios.create({
  baseURL: 'http://192.168.5.70:8092/Revenue/rest',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

revenueClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && typeof data === 'object' && 'Success' in data && data.Success !== 'Y') {
      return Promise.reject(
        new Error(data.ErrorMessage || data.Message || '查詢或儲存失敗')
      );
    }
    return data;
  },
  (error) => Promise.reject(error)
);

function normalizeRows(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.rows)) return res.rows;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

export const biRevenueAnalysisApi = {
  // 對比日管理 (BISetController)
  async getAllContrast(params = {}) {
    const res = await revenueClient.post('/BISet/getAllContrast', params);
    return normalizeRows(res);
  },
  async getContrastByYM(ym) {
    const res = await revenueClient.post('/BISet/getContrastByYM', { ym, report_ym: ym });
    return normalizeRows(res);
  },
  saveContrast(rows, extra = {}) {
    return revenueClient.post('/BISet/saveContrast', {
      _data: rows,
      ...extra,
    });
  },

  // BI 營收 / 毛利 / 專櫃 / 年度分析 (BIService 對應端點)
  async getSaleRecordAnalysis(params) {
    const res = await revenueClient.post('/BI/getSaleRecordAnalysis', params);
    return normalizeRows(res);
  },
  async getGrossProfit(params) {
    const res = await revenueClient.post('/BI/getGrossProfit', params);
    return normalizeRows(res);
  },
  async getSaleCounterAnalysis(params) {
    const res = await revenueClient.post('/BI/getSaleCounterAnalysis', params);
    return normalizeRows(res);
  },
  async getAnnual(params) {
    const res = await revenueClient.post('/BI/getAnnual', params);
    return normalizeRows(res);
  },
  async getLYAnnual(params) {
    const res = await revenueClient.post('/BI/getLYAnnual', params);
    return res?.data && typeof res.data === 'object' && !Array.isArray(res.data)
      ? res.data
      : res || {};
  },

  // 特約專櫃 SUSHI / UNIQLO 分析
  async getSushiSaleData(params) {
    const res = await revenueClient.post('/Sushi/getSaleData', params);
    return res?.data ?? res ?? {};
  },
  async getSushiContSaleData(params) {
    const res = await revenueClient.post('/Sushi/getContSaleData', params);
    return res?.data ?? res ?? {};
  },
  async getUniqloSaleData(params) {
    const res = await revenueClient.post('/Uniqlo/getSaleData', params);
    return res?.data ?? res ?? {};
  },
  async getUniqloContSaleData(params) {
    const res = await revenueClient.post('/Uniqlo/getContSaleData', params);
    return res?.data ?? res ?? {};
  },
};