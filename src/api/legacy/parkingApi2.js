import axios from 'axios';

const parkingClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/Parking',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

parkingClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    // 注意 getDiscExec 成功時可能回傳 Success: "Y" 或不限期月租 Success: "R"
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || '停車作業失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const parkingApi2 = {
  // 1. 月租車管理
  getRentCar(body = {}) {
    return parkingClient.post('/getRentCar', body);
  },

  saveRentCar(payload) {
    // payload: { carNo, userName, isUnlimitedDate, startDate, endDate }
    return parkingClient.post('/saveRentCar', payload);
  },

  delRentCar(carNo) {
    return parkingClient.post('/delRentCar', { carNo });
  },

  // 2. 停車折抵規則設定
  getDiscSet(body = {}, paging = { page: 1, rows: 50, sidx: '', sord: 'asc' }) {
    return parkingClient.post('/getDiscSet', body, { params: paging });
  },

  getDiscSetByID(discId) {
    return parkingClient.post('/getDiscSetByID', { disc_id: discId });
  },

  saveDiscSet(payload) {
    // payload: { status: 'I' | 'U', disc_id, disc_name, disc_desc, disc_hour, is_active, is_unlimited_hour, hour_max, sort_order }
    return parkingClient.post('/saveDiscSet', payload);
  },

  // 3. 停車試算與折抵執行
  getDiscExec(body) {
    // body: { card_id, car_no }
    return parkingClient.post('/getDiscExec', body);
  },

  updateDiscExec(payload) {
    // payload: { is_checkd: 'Y' | 'N', p_no, user_id, card_id, car_no, disc_id, update_value }
    return parkingClient.post('/updateDiscExec', payload);
  },

  // 4. 依車牌查詢歷史折抵紀錄
  getHistByCarNO(body) {
    // body: { car_no, page, rows, sidx, sord }
    return parkingClient.post('/getHistByCarNO', body);
  },
};