// src/api/mock/appMasterMockData.js

export const mockCardTypes = [
  { lpf01: 'A001', lpf02: '橘卡', lpfacti: 'Y' },
  { lpf01: 'A002', lpf02: '紅卡', lpfacti: 'Y' },
  { lpf01: 'V001', lpf02: 'VIP 卡', lpfacti: 'Y' }
];

export const mockCounters = [
  { lntplant: 'BY001', lnt06: 'C001', lnt09: '生活選物專櫃', lnt30: '1F' },
  { lntplant: 'BY001', lnt06: 'C002', lnt09: '香氛美妝專櫃', lnt30: '2F' },
  { lntplant: 'BY001', lnt06: 'C003', lnt09: '比漾影城', lnt30: '4F' }
];

export const mockDepts = [
  { lnt09: '數位研發部', oba01: 'D01', oba02: '資訊' },
  { lnt09: '營業部', oba01: 'D02', oba02: '樓面營運' },
  { lnt09: '行銷部', oba01: 'D03', oba02: '企劃' }
];

export const mockExcludeCounters = [
  { counterId: '00002', counterName: '排除測試專櫃', createUserId: 'davidchung' }
];

export const mockCouponStatuses = [
  { lqe01: 'CPN2026001', lqe17: '1', ta_lqe09: 'N', ta_lqe02: 200 },
  { lqe01: 'CPN2026002', lqe17: '4', ta_lqe09: 'Y', ta_lqe02: 500 }
];

export const mockCouponHistory = [
  {
    tc_psc01: 'C001',
    tc_psc02: 'POS01',
    tc_psc03: '00001234',
    tc_psc04: '2026-12-20',
    tc_psc07: 'CPN2026001',
    tc_psc08: 200
  }
];

export const mockCouponTypes = [
  { lpx01: 'GIFT01', lpx02: '滿千送百電子券', lpxacti: 'Y' },
  { lpx01: 'GIFT02', lpx02: '館內抵用券', lpxacti: 'Y' }
];

export const mockExchangeSettings = {
  A001: {
    lpq01: 'EX202601',
    lpq02: 'BY001',
    lpq03: 'A001',
    lprFile: [
      { lpr01: 'EX202601', lpr02: 100, lpr03: 10, lpracti: 'Y' },
      { lpr01: 'EX202601', lpr02: 500, lpr03: 60, lpracti: 'Y' }
    ]
  }
};

export const mockUserInvoices = [
  {
    tc_psa01: 'C001',
    tc_psa02: 'POS01',
    tc_psa03: '00001234',
    tc_psa04: '2026-12-25',
    tc_psa12: 1280,
    tc_psa16: 'AB',
    tc_psa17: '12345678',
    tc_psa31: '8888',
    tc_psa40: 1280
  }
];

export const mockInvoiceUsed = [
  {
    InvoiceNo: 'AB12345678',
    status: 'USED',
    point: 12,
    counterID: 'C001',
    usedDate: '2026-12-25'
  }
];