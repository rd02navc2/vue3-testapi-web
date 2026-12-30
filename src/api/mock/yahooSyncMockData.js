// src/api/mock/yahooSyncMockData.js

export const mockYahooSyncSnapshot = [
  {
    id: 'YS_001',
    module: 'ProductPush',
    controller: 'SyncMain2YahooController',
    method: 'GET',
    endpoint: '/Permission/rest/syncMain2Yahoo/syncMain2Yahoo',
    summary: '讀取 SupplyChainDB.Product_Main 並透過 HmacSHA1 更新至 Yahoo',
    status: 'READY',
    detail: '商品推送 Mock 就緒'
  },
  {
    id: 'YS_002',
    module: 'ProductCompare',
    controller: 'CompYahooProductController',
    method: 'GET',
    endpoint: '/Permission/rest/compYahooProduct/compYahooProduct',
    summary: '比對 Yahoo 分類與商品主檔並寫入 SupplyChainDB.Product_Compare',
    status: 'READY',
    detail: '商品比對 Mock 就緒'
  },
  {
    id: 'YS_003',
    module: 'Basic',
    controller: 'SyncYahooBasicController',
    method: 'GET',
    endpoint: '/Permission/rest/syncYahooBasic/syncYahooBasic',
    summary: '同步 ReturnReasonList 與 ProductAbnormalReasonList',
    status: 'READY',
    detail: '基本資料 Mock 就緒'
  },
  {
    id: 'YS_004',
    module: 'NonPayment',
    controller: 'SyncYahooNonPaymentController',
    method: 'GET',
    endpoint: '/Permission/rest/syncYahooNonPayment/syncYahooNonPayment',
    summary: '查詢 QueryNonPayment 並同步至 Non_Payment',
    status: 'READY',
    detail: '未付款同步 Mock 就緒'
  },
  {
    id: 'YS_005',
    module: 'Order',
    controller: 'SyncYahooOrderController',
    method: 'GET',
    endpoint: '/Permission/rest/syncYahooOrder/syncYahooOrder',
    summary: '同步訂單主檔、收件人、日期狀態、產品明細與庫存',
    status: 'READY',
    detail: '訂單同步 Mock 就緒'
  },
  {
    id: 'YS_006',
    module: 'ProductPull',
    controller: 'SyncYahooProductController',
    method: 'GET',
    endpoint: '/Permission/rest/syncYahooProduct/syncYahooProduct',
    summary: '同步 Yahoo 商品主檔、分類、付款/運送方式與規格至本地',
    status: 'READY',
    detail: '商品拉取 Mock 就緒'
  },
  {
    id: 'YS_007',
    module: 'Return',
    controller: 'SyncYahooReturnController',
    method: 'GET',
    endpoint: '/Permission/rest/syncYahooReturn/syncYahooReturn',
    summary: '同步指定區間退貨主檔、異常明細與狀態',
    status: 'READY',
    detail: '退貨同步 Mock 就緒'
  },
  {
    id: 'YS_008',
    module: 'ReturnAb',
    controller: 'SyncYahooReturnAbController',
    method: 'GET',
    endpoint: '/Permission/rest/syncYahooReturnAb/syncYahooReturnAb',
    summary: '同步指定區間退貨異常清單與詳細資訊',
    status: 'READY',
    detail: '退貨異常同步 Mock 就緒'
  }
];