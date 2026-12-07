import axios from 'axios';

const budgetClient = axios.create({
  baseURL: 'http://192.168.5.70:8092/Revenue/rest/Budget',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

budgetClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && typeof data === 'object' && 'Success' in data && data.Success !== 'Y') {
      return Promise.reject(
        new Error(data.ErrorMessage || data.Message || '請求失敗')
      );
    }
    return data;
  },
  (error) => Promise.reject(error)
);

function toRowArray(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.rows)) return res.rows;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

export const budgetApi = {
  /**
   * 查詢預算達成率 100% 專櫃設定
   * @param {{ sale_s_date?: string, sale_e_date?: string, counter_id?: string }} params
   */
  async getReach100Counter(params = {}) {
    const payload = {
      sale_s_date: params.sale_s_date ?? '',
      sale_e_date: params.sale_e_date ?? '',
      counter_id: params.counter_id ?? '',
    };
    const res = await budgetClient.post('/getReach100Counter', payload);
    return toRowArray(res);
  },

  /**
   * 新增 / 更新預算達成率 100% 專櫃設定
   */
  addReach100Counter(payload) {
    return budgetClient.post('/addReach100Counter', payload);
  },

  /**
   * 刪除預算達成率 100% 專櫃設定
   */
  delReach100Counter(payload) {
    return budgetClient.post('/delReach100Counter', payload);
  },
};

export default budgetApi;