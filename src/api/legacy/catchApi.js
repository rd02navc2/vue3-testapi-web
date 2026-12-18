import axios from 'axios';

const catchClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/Catch',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

catchClient.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && res.Success === 'N') {
      return Promise.reject(new Error(res.ErrorMessage || res.Msg || res.Message || '查詢失敗'));
    }
    return res;
  },
  (error) => Promise.reject(error)
);

export const catchApi = {
  // 1. 商品排行 (分頁)
  getProductRank({ page = 1, rows = 10, sale_s_date, sale_e_date, search_counterid = '', search_count = 100 }) {
    return catchClient.post(
      '/getProductRank',
      { sale_s_date, sale_e_date, search_counterid, search_count },
      { params: { page, rows } }
    );
  },

  // 2. 會員清單 (分頁)
  getMemberList({ page = 1, rows = 10, payload }) {
    return catchClient.post('/getMemberList', payload, {
      params: { page, rows },
    });
  },

  // 3. 部門清單
  getDeptList(params = { sidx: 'oba01', sord: 'ASC' }) {
    return catchClient.post('/getDeptList', params);
  },

  // 4. 櫃位清單
  getCounterList(params = { search_key: '', sidx: 'lnt09', sord: 'ASC' }) {
    return catchClient.post('/getCounterList', params);
  },

  // 5. 部門交易彙總
  getDeptTransaction(params) {
    return catchClient.post('/getDeptTransaction', params);
  },

  // 6. 會員消費統計
  getMemberBuy(params) {
    return catchClient.post('/getMemberBuy', params);
  },

  // 7. 會員年齡層消費統計 (含 list0, list1)
  getMemberAgeBuy(params) {
    return catchClient.post('/getMemberAgeBuy', params);
  },

  // 8. 合約清單 (分頁)
  getContractList({ page = 1, rows = 10, search_key = '', sord = 'desc' }) {
    return catchClient.post(
      '/getContractList',
      { search_key, sord },
      { params: { page, rows } }
    );
  },

  // 9. 零鍵明細 (/get0KeyDetail)
  get0KeyDetail(tcLnd01) {
    return catchClient.post('/get0KeyDetail', { tc_lnd01: tcLnd01 });
  },

  // 10. 合約明細
  getContractDetail(lnt01) {
    return catchClient.post('/getContractDetail', { lnt01 });
  },

  // 11. 依櫃位/部門/廠商查合約清單
  getContractListByCNO(params) {
    // params: { lnt04, lnt06, lnt09 }
    return catchClient.post('/getContractListByCNO', params);
  },
};