import axios from 'axios';

const biSetClient = axios.create({
  baseURL: 'http://192.168.5.70:8092/Revenue/rest/BISet',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

biSetClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (!data || data.Success !== 'Y') {
      return Promise.reject(
        new Error(data?.ErrorMessage || data?.Message || '操作失敗')
      );
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const biSetApi = {
  // 1. 取得對比年月清單
  getAllContrast(params = {}) {
    return biSetClient.post('/getAllContrast', params);
  },

  // 2. 依年月查詢對比日明細
  getContrastByYM(ym) {
    return biSetClient.post('/getContrastByYM', { ym });
  },

  // 3. 批次儲存對比日設定
  saveContrast(dataList) {
    return biSetClient.post('/saveContrast', { _data: dataList });
  },
};