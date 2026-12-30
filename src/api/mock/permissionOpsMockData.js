// src/api/mock/permissionOpsMockData.js

export const mockPermissionOpsSnapshot = [
  {
    id: 'PO_001',
    module: 'Budget',
    controller: 'CheckBudgetDoneController',
    method: 'GET',
    endpoint: '/Permission/rest/checkBudgetDone/checkBudgetDone',
    scheduleOrRule: '月底預算匯入櫃位檢核（BUDGET_DAY_HEADER / DETAIL）',
    status: 'READY',
    detail: '已載入預算檢核 Mock 快照'
  },
  {
    id: 'PO_002',
    module: 'Budget',
    controller: 'CheckBudgetDoneController',
    method: 'POST',
    endpoint: '/Permission/rest/checkBudgetDone/sync',
    scheduleOrRule: 'Schedule (PRMS / CheckBudgetDone) 排程檢核與同步',
    status: 'READY',
    detail: '預算排程同步 Mock 就緒'
  },
  {
    id: 'PO_003',
    module: 'Asset',
    controller: 'InformAssetController',
    method: 'GET',
    endpoint: '/Permission/rest/informAsset/informAsset',
    scheduleOrRule: 'ASSET_INVENTORY 未確認人員與主管信箱提醒',
    status: 'READY',
    detail: '資產盤點提醒 Mock 就緒'
  },
  {
    id: 'PO_004',
    module: 'Mail',
    controller: 'MailTaskController',
    method: 'GET',
    endpoint: '/Permission/rest/mailTask/checkMail',
    scheduleOrRule: 'schedule_email (status = 0) HTML 寄送與狀態更新',
    status: 'READY',
    detail: '郵件排程 Mock 就緒'
  },
  {
    id: 'PO_005',
    module: 'AD',
    controller: 'SyncADController',
    method: 'GET',
    endpoint: '/Permission/rest/syncAD/syncAD',
    scheduleOrRule: 'AD_USER_TEMP 批次寫入與 AD_USER 差異同步',
    status: 'READY',
    detail: 'AD 同步 Mock 就緒'
  },
  {
    id: 'PO_006',
    module: 'Broadcast',
    controller: 'BroadcastOffController',
    method: 'POST',
    endpoint: '/Permission/rest/broadcastOff/broadcastOff',
    scheduleOrRule: '館內廣播下班作業（BroadcastOffEntry）',
    status: 'READY',
    detail: '館內廣播 Mock 就緒'
  }
];