// src/api/mock/mobilePayMockData.js

export const mockMobilePayOrders = {
  LP20261225001: {
    channel: 'LinePay',
    orderId: 'LP20261225001',
    center: 'BY001',
    counterId: 'C001',
    posId: 'POS01',
    amount: 580,
    status: 'PAID',
    transactionId: 'LP_TX_001',
    refundId: null
  },
  OP20261225001: {
    channel: 'OnePay',
    orderId: 'OP20261225001',
    center: 'BY001',
    counterId: 'C002',
    posId: 'POS02',
    amount: 920,
    status: 'PAID',
    transactionId: 'OP_TX_001',
    refundId: null
  },
  PP20261225001: {
    channel: 'PacePay',
    orderId: 'PP20261225001',
    center: 'BY001',
    counterId: 'C003',
    posId: 'POS03',
    amount: 1250,
    status: 'APPROVED',
    transactionId: 'PP_TX_001',
    refundId: null
  },
  PX20261225001: {
    channel: 'PXPay',
    orderId: 'PX20261225001',
    center: 'BY001',
    counterId: 'C004',
    posId: 'POS04',
    amount: 460,
    status: 'PAID',
    transactionId: 'PX_TX_001',
    refundId: null
  },
  TW20261225001: {
    channel: 'TaiwanPay',
    orderId: 'TW20261225001',
    center: 'BY001',
    counterId: 'C005',
    posId: 'POS05',
    amount: 780,
    status: 'PAYMENT',
    transactionId: 'TW_TX_001',
    refundId: null
  }
};