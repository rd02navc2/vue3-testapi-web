import axios from 'axios';

const doorControlClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/DoorControl',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

doorControlClient.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && res.Success === 'N') {
      return Promise.reject(new Error(res.ErrorMessage || res.Message || '操作失敗'));
    }
    return res;
  },
  (error) => Promise.reject(error)
);

export const doorControlApi = {
  // 1. 取得門禁不受限名單 (支援選填 card_id 過濾)
  getUnlimitData(params = { card_id: '' }) {
    return doorControlClient.post('/getUnlimitData', params);
  },

  // 2. 新增門禁不受限名單 (傳入 card_id 讓後端查詢會員主檔並寫入)
  insertUnlimitData(cardId) {
    return doorControlClient.post('/insertUnlimitData', { card_id: cardId });
  },

  // 3. 移除門禁不受限名單 (傳入 card_id 讓後端查詢會員主檔並刪除)
  deleteUnlimitData(cardId) {
    return doorControlClient.post('/deleteUnlimitData', { card_id: cardId });
  },
};