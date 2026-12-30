// src/api/mock/permissionBiSyncMockData.js

export const mockBiSyncSnapshot = [
  {
    id: 'BIS_001',
    group: 'SyncBICounter',
    endpoint: '/syncBICounter',
    dateRange: '2026-12-15 ～ 2026-12-30',
    targetTable: 'BI_DAY_COUNTER_REPORT',
    status: 'SUCCESS',
    detail: '日櫃位業績分析同步完成 (1F~5F, B1, B2)'
  },
  {
    id: 'BIS_002',
    group: 'SyncBICounter',
    endpoint: '/syncBICounterBackup',
    dateRange: '2026-12-15 ～ 2026-12-30',
    targetTable: 'BI_DAY_COUNTER_REPORT',
    status: 'SUCCESS',
    detail: '備份日櫃位業績分析同步完成'
  },
  {
    id: 'BIS_003',
    group: 'SyncBIDept',
    endpoint: '/syncBIDept',
    dateRange: '2026-12-15 ～ 2026-12-30',
    targetTable: 'BI_DAY_DEPT_REPORT',
    status: 'SUCCESS',
    detail: '日部類業績分析同步完成'
  },
  {
    id: 'BIS_004',
    group: 'SyncBIDept',
    endpoint: '/syncBIDeptBackup',
    dateRange: '2026-12-15 ～ 2026-12-30',
    targetTable: 'BI_DAY_DEPT_REPORT',
    status: 'SUCCESS',
    detail: '備份日部類業績分析同步完成'
  },
  {
    id: 'BIS_005',
    group: 'SyncBIFloor',
    endpoint: '/syncBIFloor',
    dateRange: '2026-12-15 ～ 2026-12-30',
    targetTable: 'BI_DAY_FLOOR_REPORT',
    status: 'SUCCESS',
    detail: '日樓層業績分析同步完成'
  },
  {
    id: 'BIS_006',
    group: 'SyncBIFloor',
    endpoint: '/syncBIFloorBackup',
    dateRange: '2026-12-15 ～ 2026-12-30',
    targetTable: 'BI_DAY_FLOOR_REPORT',
    status: 'SUCCESS',
    detail: '備份日樓層業績分析同步完成'
  },
  {
    id: 'BIS_007',
    group: 'SyncBISales',
    endpoint: '/syncBISales',
    dateRange: '2026-12-15 ～ 2026-12-30',
    targetTable: 'BI_DAY_SALES_REPORT',
    status: 'SUCCESS',
    detail: '日營業部門業績分析同步完成 (BI_COUNTER_SALES)'
  },
  {
    id: 'BIS_008',
    group: 'SyncBISales',
    endpoint: '/syncBISalesBackup',
    dateRange: '2026-12-15 ～ 2026-12-30',
    targetTable: 'BI_DAY_SALES_REPORT',
    status: 'SUCCESS',
    detail: '備份日營業部門業績分析同步完成'
  }
];