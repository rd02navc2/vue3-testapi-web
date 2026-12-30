// src/api/mock/permissionMailMockData.js

export const mockSyncHistory = [
  {
    id: 'PRM_001',
    group: 'Bi4Sales',
    endpoint: '/bi4Sales',
    fromDate: '2026-12-29',
    status: 'SUCCESS',
    detail: 'success (SalesRevenue.png / ReportType D)'
  },
  {
    id: 'PRM_002',
    group: 'BiMailBy001',
    endpoint: '/biMailBy001Pre',
    fromDate: '2026-12-30',
    status: 'SUCCESS',
    detail: 'Pre sync completed successfully. (Revenue.png / ReportType A)'
  },
  {
    id: 'PRM_003',
    group: 'BiMailBy001',
    endpoint: '/biMailBy001Real',
    fromDate: '2026-12-29',
    status: 'SUCCESS',
    detail: 'Real sync completed successfully. (RealRevenue_Floor.png, RealRevenue_Dept.png / ReportType B)'
  },
  {
    id: 'PRM_004',
    group: 'BiMailBy001',
    endpoint: '/biMailBy001Backup',
    fromDate: '2026-12-29',
    status: 'SUCCESS',
    detail: 'Backup sync completed successfully. (backup_mail_by001)'
  },
  {
    id: 'PRM_005',
    group: 'CentryMailBy',
    endpoint: '/CentryMailByPre',
    fromDate: '2026-12-30',
    status: 'SUCCESS',
    detail: '影城預先派報排程觸發完成 (pre_Centry_mailby)'
  },
  {
    id: 'PRM_006',
    group: 'CentryMailBy',
    endpoint: '/CentryMailBy',
    fromDate: '2026-12-29',
    status: 'SUCCESS',
    detail: '影城派報完成 (RealCentryRevenue.png / ReportType C)'
  }
];