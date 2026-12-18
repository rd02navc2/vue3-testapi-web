import axios from 'axios';

const mktClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/MKTRequest',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

mktClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || '行銷需求作業失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const mktRequestApi = {
  // 1. 取得目前登入員工與部門主管資訊
  getEmployeeByLoginID(body = {}) {
    return mktClient.post('/getEmployeeByLoginID', body);
  },

  // 2. 新增行銷需求單（status 預設 "1"，select_item 須為 "A" / "B" / "C"）
  saveMKTRequest(payload) {
    return mktClient.post('/saveMKTRequest', payload);
  },

  // 3. 查詢行銷需求單列表
  getMKTRequest(body = { sKey: '', status: '' }, paging = { page: 1, rows: 15, sidx: '', sord: 'desc' }) {
    return mktClient.post('/getMKTRequest', body, { params: paging });
  },

  // 4. 查詢單筆行銷需求單完整明細與簽核流程資訊
  getMKTRequestByNo(requestNo) {
    return mktClient.post('/getMKTRequestByNo', { request_no: requestNo });
  },

  // 5. 執行簽核通過（關卡 1 -> 2 -> 4 -> 5 -> 6）
  doApprove(payload) {
    return mktClient.post('/doApprove', payload);
  },

  // 6. 執行退回（關卡 1->7, 2->8/9, 4->A, 5->B）
  doReturn(payload) {
    return mktClient.post('/doReturn', payload);
  },

  // 7. 查詢與儲存各簽核角色通知信箱（換行分隔，後端轉為分號 ;）
  getMKTMail(body = {}) {
    return mktClient.post('/getMKTMail', body);
  },

  saveMKTMail(payload) {
    return mktClient.post('/saveMKTMail', payload);
  },

  // 8. 上傳圖片/附件（uploadImage / uploadImage1）
  uploadImage(file, fieldName = 'file', endpoint = '/uploadImage') {
    const formData = new FormData();
    formData.append(fieldName, file);
    return mktClient
      .post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => (typeof res === 'string' ? JSON.parse(res) : res));
  },
};