// src/api/mock/ecMockData.js

export const mockEcInvoices = [
  {
    code: '0',
    message: 'finished',
    oom02: '202612',
    oom07a: 'AB10000001',
    oom071a: 'AB10000050',
    oom081a: '50',
    oom07b: 'AB10000051',
    oom071b: 'AB10000100',
    oom081b: '50'
  }
];

export const mockEcMembers = {
  A123456789: {
    id: 'A123456789',
    lpk01: 'EC_M001',
    lpk03: 'A123456789',
    lpk04: '王小明',
    lpk18: '0912345678',
    email: 'ming@example.com',
    addr: '新北市永和區中正路 100 號',
    center: 'BY001',
    cardNo: 'EC00000001',
    status: '001',
    lpj01: 'EC_M001',
    lpj02: '001',
    lpj03: 'EC00000001',
    lpj12: 2400,
    pointHistory: [
      { date: '2026-11-10', type: 'EARN', points: 500, remark: '官網訂單累積' },
      { date: '2026-12-05', type: 'REDEEM', points: -100, remark: '點數折抵' }
    ]
  },
  TEMP_EC_01: {
    id: 'TEMP_EC_01',
    lpk01: 'EC_T001',
    lpk03: 'TEMP_EC_01',
    lpk04: '電商臨時會員',
    lpk18: '0988111222',
    email: '',
    addr: '',
    center: 'BY001',
    cardNo: 'EC_TMP_001',
    status: '000',
    lpj01: 'EC_T001',
    lpj02: '000',
    lpj03: 'EC_TMP_001',
    lpj12: 150,
    pointHistory: [
      { date: '2026-12-20', type: 'EARN', points: 150, remark: '註冊贈點' }
    ]
  }
};

export const mockRedeemRule = {
  ruleId: 'EC_RULE_2026',
  ruleName: '電商點數兌換規則',
  pointPerDollar: 1,
  minRedeemPoints: 100,
  maxRedeemRatio: 0.5,
  updatedAt: '2026-12-29'
};

export const mockVerifyLpHistory = [
  {
    orderNo: 'EC20261229001',
    retCode: '00',
    retMsg: 'Success',
    verified: true
  }
];