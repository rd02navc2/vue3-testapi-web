// src/api/mock/permissionSyncMockData.js

export const mockPermissionSyncSnapshot = [
  {
    id: 'PS_001',
    group: 'SyncAppCounter',
    endpoint: '/syncAppCounter',
    dateRange: '即時全量',
    targetTables: 'TOPPROD.APP_COUNTER, TOPPROD.TS_COUNTER',
    status: 'SUCCESS',
    detail: '會員註冊統計資料同步完成 (Mock)'
  },
  {
    id: 'PS_002',
    group: 'SyncFtpTSMember',
    endpoint: '/syncFtpTSMember',
    dateRange: '本地 TS_*.txt / FTP',
    targetTables: 'LPK_FILE, LPJ_FILE',
    status: 'SUCCESS',
    detail: '台新聯名卡會員資料同步完成 (Mock)'
  },
  {
    id: 'PS_003',
    group: 'SyncMember',
    endpoint: '/syncMember',
    dateRange: '即時全量',
    targetTables: 'TOPPROD.LPK_FILE, TOPPROD.LPJ_FILE',
    status: 'SUCCESS',
    detail: '會員資料同步完成 (o1JdbcTemplate -> etlJdbcTemplate)'
  },
  {
    id: 'PS_004',
    group: 'SyncSBDFund',
    endpoint: '/syncSBDFund',
    dateRange: '上月 IMK + 基礎檔',
    targetTables: 'IMA_FILE, IMK_FILE, IMZ_FILE, OBA_FILE',
    status: 'SUCCESS',
    detail: 'SBD 基礎資料同步完成 (Mock)'
  },
  {
    id: 'PS_005',
    group: 'SyncSBDSale',
    endpoint: '/syncSBDSale',
    dateRange: '2026-12-30 ～ 2026-12-30',
    targetTables: 'TOPPROD.TC_PSB_FILE, TOPPROD.TC_PSA_FILE',
    status: 'SUCCESS',
    detail: 'SBD 銷售資料同步完成 (櫃位 70037)'
  },
  {
    id: 'PS_006',
    group: 'SyncTSPoint',
    endpoint: '/syncTSPoint',
    dateRange: '近 7 天 / 自訂區間',
    targetTables: 'TS_APPEND_POINT_LOG, LPJ_FILE, LSM_FILE',
    status: 'SUCCESS',
    detail: 'TS 點數補點作業完成 (Mock)'
  }
];