// src/api/mock/erpMockData.js

export const mockInvoiceData = {
  oom02: '202612',
  oom07a: 'AB',
  oom071a: '10000001',
  oom081a: '10000050',
  oom07b: 'AC',
  oom071b: '20000001',
  oom081b: '20000050',
  code: '00',
  message: 'finished'
};

export const mockCoupons = {
  CPN20261229001: {
    couponNO: 'CPN20261229001',
    status: 'VALID',
    coupon: '滿1000折100電子券',
    saleno: 'SALE20261229001',
    lqe01: 'LQE01_MOCK',
    lqe20: 'LQE20_MOCK',
    lqe21: 'LQE21_MOCK',
    lqe01_b: 'CPN20261229001',
    lqe01_e: 'CPN20261229005',
    rxe04: 'RXE04_MOCK',
    rxe05: 'RXE05_MOCK',
    lrz02: 'LRZ02_MOCK',
    used: false
  }
};

export const mockBonusAccounts = {
  CARD20261229001: {
    cardNO: 'CARD20261229001',
    center: 'BY001',
    points: 1200,
    lpj03: 'LPJ03_MOCK',
    ta_lpj01: 1200,
    ta_lpj02: 120,
    ta_lpj03: 1080,
    Ins_Integral: 120
  }
};

export const mockCouponLogs = [
  {
    center: 'BY001',
    sale_no: 'SALE20261229001',
    trade_type: 'SALE',
    client_system: 'POS',
    card_no: 'CARD20261229001',
    pieces: 5,
    coupon_from: 'CPN20261229001',
    coupon_to: 'CPN20261229005'
  }
];