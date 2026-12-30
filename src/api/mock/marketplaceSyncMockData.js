// src/api/mock/marketplaceSyncMockData.js

export const mockMarketplaceSyncSnapshot = [
  {
    id: 'MS_001',
    platform: 'momo',
    group: 'SyncMomoOrder',
    endpoint: '/syncMomoOrder',
    window: '近 2 天 / 未結案回補 15 天',
    targetTables: 'momo_Order_Master, momo_Order_Detail_*',
    status: 'SUCCESS',
    detail: 'Momo 訂單資料同步完成 (Mock)'
  },
  {
    id: 'MS_002',
    platform: 'momo',
    group: 'SyncMomoReturn',
    endpoint: '/syncMomoReturn',
    window: '近 2 天 / 物流回收中回補',
    targetTables: 'momo_Return_Detail',
    status: 'SUCCESS',
    detail: 'Momo 退貨資料同步完成 (Mock)'
  },
  {
    id: 'MS_003',
    platform: 'PChome',
    group: 'SyncPChomeOrder',
    endpoint: '/syncPChomeOrder',
    window: '近 2 天 / 未結案回補',
    targetTables: 'PChome_Order_Master, PChome_Order_Detail_*',
    status: 'SUCCESS',
    detail: 'PChome 訂單資料同步完成 (Mock)'
  },
  {
    id: 'MS_004',
    platform: 'PChome',
    group: 'SyncPChomeReturn',
    endpoint: '/syncPChomeReturn',
    window: '近 2 天 / 未結案回補',
    targetTables: 'PChome_Return_Detail',
    status: 'SUCCESS',
    detail: 'PChome 退貨資料同步完成 (Mock)'
  },
  {
    id: 'MS_005',
    platform: 'Rakuten',
    group: 'SyncRakutenInv',
    endpoint: '/syncRakutenInv',
    window: '即時庫存全量',
    targetTables: 'SupplyChainDB.Rakuten_Product_Main, Spec_Dimension_All',
    status: 'SUCCESS',
    detail: '樂天庫存資料同步完成 (Mock)'
  },
  {
    id: 'MS_006',
    platform: 'Rakuten',
    group: 'SyncRakutenOrder',
    endpoint: '/syncRakutenOrder',
    window: '近 2 天 (UTC 轉換)',
    targetTables: 'Rakuten_Order_Master, Rakuten_Order_Detail_*',
    status: 'SUCCESS',
    detail: '樂天市場訂單資料同步完成 (Mock)'
  },
  {
    id: 'MS_007',
    platform: 'Rakuten',
    group: 'SyncRakutenReturn',
    endpoint: '/syncRakutenReturn',
    window: '5 種狀態列舉 + 未結案回補',
    targetTables: 'Rakuten_Return_Detail',
    status: 'SUCCESS',
    detail: '樂天市場退貨資料同步完成 (Mock)'
  }
];