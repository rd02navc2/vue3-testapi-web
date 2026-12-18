import axios from 'axios';

const readingSpaceClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/ReadingSpace',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

readingSpaceClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || '閱讀空間作業失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const readingSpaceApi = {
  // 1. 即時進出場紀錄
  getNowData(body = {}) {
    return readingSpaceClient.post('/getNowData', body);
  },

  // 2. 切換會員進出場狀態 (user_id)
  updateStatus(userId) {
    return readingSpaceClient.post('/updateStatus', { user_id: userId });
  },

  // 3. 查詢免限名單 (sCardID)
  getUnlimitData(sCardID = '') {
    return readingSpaceClient.post('/getUnlimitData', { sCardID });
  },

  // 4. 新增免限名單 (card_id)
  insertUnlimitData(cardId) {
    return readingSpaceClient.post('/insertUnlimitData', { card_id: cardId });
  },

  // 5. 刪除免限名單 (card_id)
  deleteUnlimitData(cardId) {
    return readingSpaceClient.post('/deleteUnlimitData', { card_id: cardId });
  },

  // 6. 查詢人數上限與扣點參數
  getRSParam(body = {}) {
    return readingSpaceClient.post('/getRSParam', body);
  },

  // 7. 儲存人數上限與扣點參數 (後端以 request.getParameter 讀取)
  saveRSParam({ member_limit, minus_point }) {
    const params = new URLSearchParams();
    params.append('member_limit', String(member_limit));
    params.append('minus_point', String(minus_point));
    return readingSpaceClient.post('/saveRSParam', {}, { params });
  },

  // 8. 查詢暫存卡號區間
  getRSTempCard(body = {}) {
    return readingSpaceClient.post('/getRSTempCard', body);
  },

  // 9. 儲存暫存卡號區間並建立臨時會員 (後端以 request.getParameter 讀取)
  saveRSTempCard({ new_temp_card_from, new_temp_card_to }) {
    const params = new URLSearchParams();
    params.append('new_temp_card_from', String(new_temp_card_from));
    params.append('new_temp_card_to', String(new_temp_card_to));
    return readingSpaceClient.post('/saveRSTempCard', {}, { params });
  },

  // 10. 閱讀空間統計報表 (from_date, end_date)
  getStatistics(body, paging = {}) {
    return readingSpaceClient.post('/getStatistics', body, { params: paging });
  },

  // 11. 閱讀空間會員使用明細 (from_date, end_date, search_card_id, card_id)
  getRSMember(body, paging = { page: 1, rows: 20, sidx: 'rec_cnt', sord: 'desc' }) {
    return readingSpaceClient.post('/getRSMember', body, { params: paging });
  },
};