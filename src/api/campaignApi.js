import axios from 'axios';

const campaignClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/Campaign',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

campaignClient.interceptors.response.use(
  (response) => {
    const res = response.data;
    // getCampaignSetCombo 直接回傳陣列 [{ value, text }, ...]
    if (Array.isArray(res)) {
      return res;
    }
    if (res && res.Success === 'N') {
      return Promise.reject(new Error(res.ErrorMessage || res.Message || '操作失敗'));
    }
    return res;
  },
  (error) => Promise.reject(error)
);

export const campaignApi = {
  // 1. 取得活動設定清單 (分頁)
  getCampaignSet(params = { page: 1, rows: 10, sidx: 'sno', sord: 'ASC' }) {
    return campaignClient.get('/getCampaignSet', { params });
  },

  // 2. 依序號取得單筆活動設定
  getCampaignSetBySN(sno) {
    return campaignClient.get('/getCampaignSetBySN', { params: { sno } });
  },

  // 3. 新增或更新活動設定 (status: 'I' 新增 | 'U' 修改)
  saveCampaignSet(payload) {
    return campaignClient.post('/saveCampaignSet', payload);
  },

  // 4. 取得今日開放活動下拉選單
  getCampaignSetCombo() {
    return campaignClient.get('/getCampaignSetCombo');
  },

  // 5. 取得活動兌換紀錄 (分頁參數透過 QueryString，查詢條件透過 JSON Body)
  getCampaignRecords({ page = 1, rows = 10, user_id = '', sno = '' }) {
    return campaignClient.post(
      '/getCampaign',
      { user_id, sno },
      { params: { page, rows } }
    );
  },

  // 6. 執行活動兌換登錄
  saveCampaignRedeem(payload) {
    // payload: { sno, unit, user_id, name, card_id, center, vip_level, card_level }
    return campaignClient.post('/saveCampaign', payload);
  },

  // 7. 取得活動統計資料
  getStatistics(params) {
    // params: { sale_s_date, sale_e_date, sno }
    return campaignClient.post('/getStatistics', params);
  },
};