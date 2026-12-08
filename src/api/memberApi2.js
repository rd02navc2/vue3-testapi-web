import axios from 'axios';

const memberClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/Member',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

memberClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || '作業失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const memberApi22 = {
  // 1. 會員基本與點數查詢
  getMemberData(body) {
    // body: { card_id }
    return memberClient.post('/getMemberData', body);
  },

  // 2. 貴賓室會員與當月預約次數查詢
  getMemberData4VipRoom(body) {
    // body: { card_id }
    return memberClient.post('/getMemberData4VipRoom', body);
  },

  // 3. 停車折抵會員查詢（含黑卡判斷）
  getMemberData4PD(body) {
    // body: { card_id }
    return memberClient.post('/getMemberData4PD', body);
  },

  // 4. 活動兌換會員與兌換次數查詢
  getMember4Campaign(body) {
    // body: { card_id, sno }
    return memberClient.post('/getMember4Campaign', body);
  },

  // 5. VIP 會員名單與年度消費統計
  getVipData(body = {}, paging = { page: 1, rows: 20, sidx: '', sord: 'asc' }) {
    return memberClient.post('/getVipData', body, { params: paging });
  },

  // 6. 去年 / 今年 VIP 消費明細
  getLYVipDtl(body, paging = { page: 1, rows: 50, sidx: '', sord: 'asc' }) {
    // body: { user_id }
    return memberClient.post('/getLYVipDtl', body, { params: paging });
  },

  getTYVipDtl(body, paging = { page: 1, rows: 50, sidx: '', sord: 'asc' }) {
    // body: { user_id }
    return memberClient.post('/getTYVipDtl', body, { params: paging });
  },

  // 7. 切換會員 VIP 狀態 (62 <-> 61)
  updateStatus(userId) {
    return memberClient.post('/updateStatus', { user_id: userId });
  },

  // 8. 點數移轉紀錄查詢與執行轉點
  getPointTransfer(body = { sKey: '' }, paging = { page: 1, rows: 20, sidx: 'access_date', sord: 'desc' }) {
    return memberClient.post('/getPointTransfer', body, { params: paging });
  },

  transferPoint(payload) {
    return memberClient.post('/transferPoint', payload);
  },

  // 9. 加碼點數執行與今日未顯示明細查詢
  runBetPoint(payload) {
    return memberClient.post('/runBetPoint', payload);
  },

  showBetPointLog(body = {}) {
    return memberClient.post('/showBetPointLog', body);
  },
};