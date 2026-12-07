import axios from 'axios';


export const API_BASE = import.meta.env.VITE_API_BASE || '/Revenue/rest'

const http2 = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // 後端以 HttpSession 取得登入者
  timeout: 120000
})


export const VITE_API_BASE_REPORT_ASSET = import.meta.env.VITE_API_BASE_REPORT_ASSET || 'http://192.168.5.70:8085/Report/rest/Asset'

const apiClient2 = axios.create({
  baseURL: VITE_API_BASE_REPORT_ASSET,
  withCredentials: true, // 後端以 HttpSession 取得登入者
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
  timeout: 120000
})


const apiClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/Asset',
  withCredentials: true, // 確保帶上 JSESSIONID 與 COOKIE_LOGIN_USERNAME
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

// 統一處理後端自定義 Success === 'Y' / 'N' 邏輯
apiClient.interceptors.response.use(
  (response) => {
    // 若為 getAssetType 回傳 HTML 字串，直接放行
    if (typeof response.data === 'string') {
      return response.data;
    }
    const res = response.data;
    if (res && res.Success === 'N') {
      return Promise.reject(new Error(res.ErrorMessage || res.Message || '操作失敗'));
    }
    return res;
  },
  (error) => Promise.reject(error)
);

export const assetApi = {
  // 1. 取得盤點日期清單 (後端 Controller 為 @PostMapping)
  getInventoryDate() {
    return apiClient.post('/getInventoryDate', {});
  },

  // 2. 取得資產盤點明細
  getAssetInventory(params) {
    // params: { inventory_date, sidx, sord }
    return apiClient.post('/getAssetInventory', params);
  },

  // 3. 取得資產類別選單 (解析後端回傳的 <select> HTML)
  async getAssetTypeOptions() {
    const htmlStr = await apiClient.get('/getAssetType');
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlStr, 'text/html');
    const options = Array.from(doc.querySelectorAll('option'));
    return options
      .filter((opt) => opt.value && opt.value !== 'choice')
      .map((opt) => ({
        value: opt.value,
        label: opt.textContent.trim(),
      }));
  },

  // 4. 上傳資產 Excel 檔案
  uploadExcel(file) {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post('/uploadExcel', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  // 5. 儲存匯入資產資料
  saveImport(assetInventoryData) {
    return apiClient.post('/saveImport', {
      asset_inventory_data: assetInventoryData,
    });
  },

  // 6. 儲存/更新資產盤點資料
  saveAsset(inventoryDate, assetInventoryData) {
    return apiClient.post('/saveAsset', {
      inventory_date: inventoryDate,
      asset_inventory_data: assetInventoryData,
    });
  },

  // 7. 刪除全部資產盤點資料
  deleteAll(inventoryDate) {
    return apiClient.post('/deleteAll', { inventory_date: inventoryDate });
  },

  // 8. 刪除單筆資產資料
  deleteAsset(inventoryDate, selfNo) {
    return apiClient.post('/delete', {
      inventory_date: inventoryDate,
      self_no: selfNo,
    });
  },

  // 9. 資產報廢
  scrapAsset(inventoryDate, selfNo) {
    return apiClient.post('/scrapped', {
      inventory_date: inventoryDate,
      self_no: selfNo,
    });
  },

  // 10. 發起新資產盤點
  newAsset() {
    return apiClient.post('/newAsset', {});
  },

  // 11. 取得員工個人資產
  getStaffAsset(params = { sidx: 'self_no', sord: 'ASC' }) {
    return apiClient.post('/getStaffAsset', params);
  },

  // 12. 取得已報廢資產
  getAssetScrapped(params) {
    // params: { sale_s_date, sale_e_date, self_no, sidx, sord }
    return apiClient.post('/getAssetScrapped', params);
  },

  // 13. 提交個人資產盤點確認
  submitStaffAsset() {
    return apiClient.post('/submit', {});
  },

  // 14. 發送未盤點人員提醒通知
  informUnconfirmed() {
    return apiClient.post('/inform', {});
  },
};