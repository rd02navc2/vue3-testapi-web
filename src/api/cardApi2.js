import axios from 'axios';

const cardClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/Card',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

cardClient.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && res.Success === 'N') {
      return Promise.reject(new Error(res.ErrorMessage || res.Message || '操作失敗'));
    }
    return res;
  },
  (error) => Promise.reject(error)
);

export const cardApi2 = {
  // 1. 取得卡片點數設定清單 (支援排序參數 sidx, sord)
  getCard(params = { sidx: 'sort_order', sord: 'ASC' }) {
    return cardClient.post('/getCard', params, {
      params: { sidx: params.sidx, sord: params.sord },
    });
  },

  // 2. 依 card_id 與 sno 取得單筆卡片設定明細
  getCardByID(cardId, sno) {
    return cardClient.post('/getCardByID', {
      card_id: cardId,
      sno,
    });
  },

  // 3. 新增 ('I') 或更新 ('U') 卡片點數設定
  saveCard(payload) {
    return cardClient.post('/saveCard', payload);
  },
};