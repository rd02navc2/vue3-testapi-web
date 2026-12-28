// src/api/mock/pos2MasterMockData.js

export const mockProducts = {
  P001: {
    code: '0',
    message: 'finished',
    p_no: 'P001',
    p_name: '比漾嚴選保溫瓶',
    counter_no: 'C001',
    type_no: 'T01',
    access_date: '2026-12-20',
    is_tax: 'Y',
    price1: 1280,
    price2: 990
  },
  P002: {
    code: '0',
    message: 'finished',
    p_no: 'P002',
    p_name: '香氛擴香組',
    counter_no: 'C002',
    type_no: 'T02',
    access_date: '2026-12-22',
    is_tax: 'Y',
    price1: 880,
    price2: 750
  }
};

export const mockProductChanges = [
  {
    ima01: 'P001',
    ima02: '比漾嚴選保溫瓶',
    ta_ima01: 'C001',
    ima131: 'T01',
    imadate: '2026-12-20',
    ima15: 'Y',
    ima127: 1280,
    ima128: 990
  },
  {
    ima01: 'P002',
    ima02: '香氛擴香組',
    ta_ima01: 'C002',
    ima131: 'T02',
    imadate: '2026-12-22',
    ima15: 'Y',
    ima127: 880,
    ima128: 750
  }
];

export const mockCounters = [
  { lnt01: 'C001', lnt02: '生活選物專櫃', lntplant: 'BY001' },
  { lnt01: 'C002', lnt02: '香氛美妝專櫃', lntplant: 'BY001' }
];

export const mockPosDevices = [
  { ryc01: 'BY001', ryc02: 'POS01', ryc03: 'C001', rycacti: 'Y' },
  { ryc01: 'BY001', ryc02: 'POS02', ryc03: 'C002', rycacti: 'Y' }
];

export const mockCouponStatuses = [
  {
    lqe01: 'CPN2026001',
    lqe17: '1',
    ta_lqe09: 'N',
    ta_lqe02: 200
  },
  {
    lqe01: 'CPN2026002',
    lqe17: '4',
    ta_lqe09: 'Y',
    ta_lqe02: 500
  }
];

export const mockCouponTypes = [
  { lpx01: 'GIFT01', lpx02: '滿千送百電子券', lpxacti: 'Y' },
  { lpx01: 'GIFT02', lpx02: '館內抵用券', lpxacti: 'Y' }
];

export const mockMembers = {
  '77081234561': {
    code: '0',
    message: 'finished',
    user_id: 'M001',
    user_name: '王*明',
    identity: 'A123456789',
    card_id: '77081234561',
    mobile: '0912345678',
    total_point: 1520,
    base_bet: 30,
    pre_point: 100,
    this_point: 50,
    card_vip: 'VIP',
    card_type: '橘卡'
  }
};

export const mockRedeemRules = [
  {
    tc_lrj01: 'BY001',
    tc_lrj02: 'A001',
    tc_lrj03: 100,
    tc_lrj04: 10,
    tc_lrjacti: 'Y'
  },
  {
    tc_lrj01: 'BY001',
    tc_lrj02: 'A002',
    tc_lrj03: 50,
    tc_lrj04: 5,
    tc_lrjacti: 'Y'
  }
];

export const mockSposMembers = {
  '77081234561': {
    code: 'finished',
    message: 'finished_message',
    card_id: '77081234561',
    lpk04: '王*明',
    lpk18: '0912345678'
  },
  '0912345678': {
    code: 'finished',
    message: 'finished_message',
    card_id: '0912345678',
    lpk04: '林*美',
    lpk18: '0912345678'
  }
};

export const mockSposPaymentTypes = [
  { ryd01: 'CASH', ryd02: '現金', rydacti: 'Y' },
  { ryd01: 'CARD', ryd02: '信用卡', rydacti: 'Y' },
  { ryd01: 'LPAY', ryd02: 'LINE Pay', rydacti: 'Y' }
];

export const mockSposProducts = {
  SP001: {
    code: 'finished',
    message: 'finished_message',
    p_no: 'SP001',
    p_name: '特殊 POS 商品 A',
    price: 1200
  },
  SP002: {
    code: 'finished',
    message: 'finished_message',
    p_no: 'SP002',
    p_name: '特殊 POS 商品 B',
    price: 680
  }
};