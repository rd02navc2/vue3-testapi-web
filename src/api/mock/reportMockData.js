// src/api/mock/reportMockData.js

export const mockUserFunctions = [
  {
    id: 1,
    pId: null,
    name: '出勤報表作業',
    title: '出勤報表作業',
    program_name: 'HR_REPORT',
    canRead: 'Y',
    canInsert: 'N',
    canSave: 'N',
    canDelete: 'N',
    canPrint: 'Y'
  },
  {
    id: 2,
    pId: null,
    name: '預算與資產盤點',
    title: '預算與資產盤點',
    program_name: 'ASSET_BUDGET',
    canRead: 'Y',
    canInsert: 'Y',
    canSave: 'Y',
    canDelete: 'N',
    canPrint: 'Y'
  }
];

export const mockBudgetRows = [
  {
    counter_id: 'C001',
    counter_name: '1F 化妝品專櫃',
    budget_amt: 120000,
    actual_amt: 115000
  },
  {
    counter_id: 'C002',
    counter_name: '3F 男裝區',
    budget_amt: 85000,
    actual_amt: 92000
  }
];

export const mockAssetRows = [
  {
    asset_no: 'A2026001',
    asset_name: 'POS 終端機',
    user_name: '林小美',
    dept_name: '營業部',
    status: '使用中'
  },
  {
    asset_no: 'A2026002',
    asset_name: '條碼掃描器',
    user_name: '陳建宏',
    dept_name: '店舖管理部',
    status: '盤點完成'
  }
];

export const mockStaffAssetRows = [
  {
    asset_no: 'PC000000137',
    asset_name: '開發用工作站',
    user_id: 'davidchung',
    dept_name: '數位研發部',
    status: '使用中'
  }
];

export const mockDownloadableFiles = [
  {
    label: 'HR/HR_OFF_PUNCH_202612221800.xlsx',
    filename: 'HR/HR_OFF_PUNCH_202612221800.xlsx'
  },
  {
    label: 'HR/HR_UNPAIR_202612221800.xlsx',
    filename: 'HR/HR_UNPAIR_202612221800.xlsx'
  },
  {
    label: 'HR/HR_OVERTIME_202612221800.xlsx',
    filename: 'HR/HR_OVERTIME_202612221800.xlsx'
  }
];