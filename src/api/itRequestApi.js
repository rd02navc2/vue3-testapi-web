import axios from 'axios';

const itRequestClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/ITRequest',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

itRequestClient.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && res.Success === 'N') {
      return Promise.reject(new Error(res.ErrorMessage || res.Message || '作業失敗'));
    }
    return res;
  },
  (error) => Promise.reject(error)
);

export const itRequestApi = {
  // 1. 查詢需求單清單
  getITRequest(body = { sKey: '', status: 'ALL', sSidx: 'request_no' }, paging = { page: 1, rows: 20 }) {
    return itRequestClient.post('/getITRequest', body, { params: paging });
  },

  // 2. 取得單一需求單明細與簽核/通知設定
  getITRequestByNo(requestNo) {
    return itRequestClient.post(
      '/getITRequestByNo',
      { request_no: requestNo },
      { params: { request_no: requestNo } }
    );
  },

  // 3. 依登入帳號取得申請人與主管資訊
  getEmployeeByLoginID() {
    return itRequestClient.post('/getEmployeeByLoginID', {});
  },

  // 4. 新增或退回後重新送出需求單
  saveITRequest(payload) {
    return itRequestClient.post('/saveITRequest', payload);
  },

  // 5. 簽核通過 / 推進流程
  doApprove(payload) {
    return itRequestClient.post('/doApprove', payload);
  },

  // 6. 退回需求單
  doReturn(payload) {
    return itRequestClient.post('/doReturn', payload);
  },

  // 7. 儲存 IT 處理備註與附件
  saveITMemo(payload) {
    return itRequestClient.post('/saveITMemo', payload);
  },

  // 8. 上傳附件 (申請端 uploadImage / IT 端 uploadImage1)
  uploadImage(file, endpoint = '/uploadImage') {
    const formData = new FormData();
    formData.append('file', file);
    return itRequestClient.post(endpoint, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  // 9. 查詢與儲存 IT 通知信箱設定
  getITMail() {
    return itRequestClient.post('/getITMail', {});
  },

  saveITMail(payload) {
    return itRequestClient.post('/saveITMail', payload);
  },

  // 10. 統計資料查詢 (支援年月或起訖日期)
  getStatistic(params = {}) {
    return itRequestClient.post('/getStatistic', null, { params });
  },
};