import axios from 'axios';

const reportClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/Report',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

reportClient.interceptors.response.use(
  (response) => {
    if (response.config && response.config.responseType === 'blob') {
      return response;
    }
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || '報表作業失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const reportApi = {
  // 1. 取得登入者可用功能樹
  getUserFunction(body = {}) {
    return reportClient.post('/getUserFunction', body);
  },

  // 2. HR 休假出勤 / 未打卡 Excel
  genOffPunchExcel(body) {
    // body: { sale_s_date, sale_e_date, sidx, sord }
    return reportClient.post('/genOffPunchExcel', body);
  },

  // 3. HR 上下班刷卡不成對 Excel
  genUnpairExcel(body) {
    // body: { sale_s_date, sale_e_date, sidx, sord }
    return reportClient.post('/genUnpairExcel', body);
  },

  // 4. HR 加班異常 Excel (> 13.5 小時)
  genOvertimeExcel(body) {
    // body: { sale_s_date, sale_e_date, sidx, sord }
    return reportClient.post('/genOvertimeExcel', body);
  },

  // 5. 預算報表 Excel (select_data, b_month)
  genBudgetExcel(body) {
    return reportClient.post('/genBudgetExcel', body);
  },

  // 6. 資產盤點報表 Excel (select_data, inventory_date)
  genAssetExcel(body) {
    return reportClient.post('/genAssetExcel', body);
  },

  // 7. 個人資產設備報表 Excel - JSON Body (select_data)
  genStaffAssetExcelJson(body) {
    return reportClient.post('/genStaffAssetExcelJson', body);
  },

  // 8. 個人資產設備報表 Excel - 表單/字串相容 (select_data)
  genStaffAssetExcel(selectData) {
    const params = new URLSearchParams();
    params.append(
      'select_data',
      typeof selectData === 'string' ? selectData : JSON.stringify(selectData)
    );
    return reportClient.post('/genStaffAssetExcel', params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      },
    });
  },

  // 9. 下載已產出檔案 (GET /download?filename=...)
  downloadFile(filename) {
    return reportClient.get('/download', {
      params: { filename },
      responseType: 'blob',
    });
  },
};