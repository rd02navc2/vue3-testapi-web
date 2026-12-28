// src/api/mock/readingSpacePrivilegeMockData.js

export const mockReadingSpaceRecords = {
  '77081234561': {
    center: 'BY001',
    cardNO: '77081234561',
    userName: '王*明',
    price: 150,
    status: 'PURCHASED',
    inRoom: 'N',
    invoiceNO: '',
    refundDate: ''
  }
};

export const mockReadingSpacePos2Records = {
  '77081234561': {
    center: '001',
    cardNO: '77081234561',
    userName: '王*明',
    price: 150,
    status: 'PURCHASED',
    inRoom: 'N',
    invoiceNO: '',
    refundDate: ''
  }
};

export const mockPrivilegeItems = [
  {
    privilegeCode: 'PRIV_001',
    title: '比漾免費停車特權',
    redeemableTimes: 3
  },
  {
    privilegeCode: 'PRIV_002',
    title: '4步書房折抵特權',
    redeemableTimes: 2
  }
];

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

export const mockSubscriptStocks = [
  {
    counterNo: 'C001',
    center: 'BY001',
    posId: 'POS01',
    availableQuantity: 25
  },
  {
    counterNo: 'C002',
    center: 'BY001',
    posId: 'POS02',
    availableQuantity: 8
  }
];