// src/api/mock/pos2PaymentMockData.js

export const mockPaymentOrders = {
  ORD_LP_001: {
    channel: 'LinePay',
    orderId: 'ORD_LP_001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 1280,
    status: 'APPROVED',
    transactionId: 'LP_TX_20261228001',
    invoiceNo: '',
    transTime: '2026-12-28 16:00:00'
  },
  ORD_PX_001: {
    channel: 'PXPay',
    orderId: 'ORD_PX_001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 990,
    status: 'APPROVED',
    transactionId: 'PX_TX_20261228001',
    invoCarrier: '/ABC1234',
    invoiceNo: '',
    transTime: '2026-12-28 16:05:00'
  },
  ORD_PP_001: {
    channel: 'PacePay',
    orderId: 'ORD_PP_001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 650,
    status: 'approved',
    transactionId: 'PP_TX_20261228001',
    invoiceNo: '',
    transTime: '2026-12-28 16:10:00'
  },
  ORD_TW_001: {
    channel: 'TaiwanPay',
    orderId: 'ORD_TW_001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 500,
    status: 'APPROVED',
    transactionId: 'TW_TX_20261228001',
    invoiceNo: '',
    transTime: '2026-12-28 16:15:00'
  },
  ORD_OP_001: {
    channel: 'OnePay',
    orderId: 'ORD_OP_001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 880,
    status: 'APPROVED',
    transactionId: 'OP_TX_20261228001',
    invoiceNo: '',
    transTime: '2026-12-28 16:20:00'
  }
};

export const mockPos2ValidateRecords = {
  AB12345678: {
    code: '0',
    message: 'finished',
    invoiceNo: 'AB12345678',
    randomNo: '8888'
  }
};

export const mockPos2UploadPayload = [
  {
    tcPsaFile: {
      tcPsaPlant: 'BY001',
      tcPsa01: 'C001',
      tcPsa02: 'POS01',
      tcPsa03: '00001234',
      tcPsa04: '2026-12-28',
      tcPsa06: '01',
      tcPsa16: 'AB',
      tcPsa17: '12345678',
      tcPsa35: '/ABC1234'
    }
  }
];

export const mockSposUploadPayload = [
  {
    orderId: 'SPOS_20261228001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    invoiceNo: 'CD99887766',
    amount: 1280
  }
];