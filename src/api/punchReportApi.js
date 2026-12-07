import axios from 'axios';

const punchReportClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/PunchReport',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

punchReportClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || '打卡報表查詢失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const punchReportApi = {
  // 1. 休假出勤 / 應上班未打卡比對報表
  getOffPunch(body) {
    // body: { sale_s_date, sale_e_date, sidx, sord }
    return punchReportClient.post('/getOffPunch', body);
  },

  // 2. 打卡未成對（缺上班卡或下班卡）異常報表
  getUnpairPunch(body) {
    // body: { sale_s_date, sale_e_date, sidx, sord }
    return punchReportClient.post('/getUnpairPunch', body);
  },

  // 3. 超時加班報表（工時 > 13.5 小時）
  getOvertime(body) {
    // body: { sale_s_date, sale_e_date, sidx, sord }
    return punchReportClient.post('/getOvertime', body);
  },
};