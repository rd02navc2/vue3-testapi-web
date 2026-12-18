import axios from 'axios';

const parkingReportClient = axios.create({
  baseURL: 'http://192.168.5.70:8085/Report/rest/ParkingReport',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

parkingReportClient.interceptors.response.use(
  (response) => {
    const data =
      typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    if (data && data.Success === 'N') {
      return Promise.reject(new Error(data.ErrorMessage || data.Message || '停車報表查詢失敗'));
    }
    return data;
  },
  (error) => Promise.reject(error)
);

export const parkingReportApi = {
  // 1. 停車折抵統計報表
  getParkingDiscount(body, paging = { page: 1, rows: 50, sidx: 'access_date', sord: 'asc' }) {
    // body: { fromDate, endDate, counterId }
    return parkingReportClient.post('/getParkingDiscount', body, { params: paging });
  },

  // 2. 停車折抵明細查詢（支援分頁與排序）
  getParkingDiscountQry(body, paging = { page: 1, rows: 10, sidx: 'car_no', sord: 'asc' }) {
    // body: { car_no, card_id, fromDate, endDate, onlyKLM, sidx, sord }
    return parkingReportClient.post('/getParkingDiscountQry', body, { params: paging });
  },
};