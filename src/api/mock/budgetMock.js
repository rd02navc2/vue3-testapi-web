export const mockBGParam = {
  Success: 'Y',
  BudgetApply: 'apply_user@beyondplaza.com.tw\nfinance_lead@beyondplaza.com.tw',
  BudgetApprove: 'approve_user@beyondplaza.com.tw\naudit@beyondplaza.com.tw',
};

export const mockBudgetHeaders = [
  {
    b_month: '202612',
    status: '匯入中',
    access_id: '01001504',
    access_date: '2026-12-01 09:00:00',
    approve_id: '',
    approve_date: '',
    reject_id: '',
    reject_date: '',
    reason: '',
  },
  {
    b_month: '202611',
    status: '已審核',
    access_id: '01001504',
    access_date: '2026-11-01 10:15:00',
    approve_id: '01000888',
    approve_date: '2026-11-02 14:20:00',
    reject_id: '',
    reject_date: '',
    reason: '',
  },
  {
    b_month: '202610',
    status: '已退回',
    access_id: '01001504',
    access_date: '2026-10-01 08:40:00',
    approve_id: '',
    approve_date: '',
    reject_id: '01000888',
    reject_date: '2026-10-02 11:05:00',
    reason: '1F 櫃位日預算分配有誤，請重新確認',
  },
];

function createDayMap(baseVal = 10000) {
  const days = {};
  for (let d = 1; d <= 31; d += 1) {
    const key = `b_${String(d).padStart(2, '0')}`;
    days[key] = baseVal + d * 100;
  }
  return days;
}

export const mockBudgetDetails = [
  {
    b_month: '202612',
    floor: '1F',
    dept_id: 'D01',
    dept_name: '營業一部',
    counter_id: 'C101',
    counter_name: '品牌櫃位 A',
    org_name: '永和店',
    ...createDayMap(12000),
  },
  {
    b_month: '202612',
    floor: '2F',
    dept_id: 'D02',
    dept_name: '營業二部',
    counter_id: 'C205',
    counter_name: '品牌櫃位 B',
    org_name: '永和店',
    ...createDayMap(8500),
  },
];

export const mockUploadedBudgetRows = [
  {
    b_month: '202612',
    floor: '3F',
    dept_id: 'D03',
    dept_name: '餐飲部',
    counter_id: 'C309',
    counter_name: '主題餐廳 C',
    org_name: '永和店',
    ...createDayMap(15000),
  },
];

export const mockExceptCounters = [
  {
    counter_id: 'C901',
    counter_name: '臨時特賣櫃位',
  },
  {
    counter_id: 'C902',
    counter_name: '快閃櫃位',
  },
];