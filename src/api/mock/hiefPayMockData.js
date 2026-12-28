// src/api/mock/hiefPayMockData.js

export const mockWalletList = [
  {
    walletCode: 'W001',
    walletName: '台新點數錢包',
    balance: 1250
  },
  {
    walletCode: 'W002',
    walletName: '百貨電子券錢包',
    balance: 600
  }
];

export const mockPointList = [
  {
    pointCode: 'P001',
    point: 1250
  }
];

export const mockPrizeList = [
  {
    activityCode: 'ACT2026A',
    activityName: '歲末滿額贈獎',
    prizeType: 'COUPON',
    prizeCode: 'PRZ100',
    prizeName: '100 元電子抵用券',
    pointCode: 'P001',
    needPoint: 100,
    redeemableQty: 2,
    price: 100,
    couponNo: ''
  },
  {
    activityCode: 'ACT2026B',
    activityName: '會員點數兌換',
    prizeType: 'GIFT',
    prizeCode: 'PRZ300',
    prizeName: '品牌保溫杯',
    pointCode: 'P001',
    needPoint: 300,
    redeemableQty: 1,
    price: 590,
    couponNo: ''
  }
];

export const mockCouponList = [
  {
    couponNo: 'CPN20261224001',
    startDate: '2026-12-24',
    endDate: '2027-01-31',
    value: 100
  }
];