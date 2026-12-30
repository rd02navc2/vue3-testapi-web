// src/api/mock/tsMockData.js

export const mockOoaOrders = {
  OOA20261229001: {
    order_no: 'OOA20261229001',
    new_order_no: 'OOA20261229001R1',
    payment_type: 'LINEPAY',
    amt: 1200,
    refund_amt: 1200,
    card_no: '',
    case_id: 'CASE_OOA_001',
    trade_no: 'TRD_OOA_001',
    statusCode: '00',
    statusMessage: 'finished',
    paymentStatus: 'PAID',
    paymentDateTime: '2026-12-29 10:00:00',
    refundStatus: '',
    refundDateTime: '',
    webUrl: 'https://mock.example.com/ooa/web',
    androidUrl: 'https://mock.example.com/ooa/android',
    iosUrl: 'https://mock.example.com/ooa/ios'
  }
};

export const mockPpCards = [
  {
    orderNo: 'PP20261229001',
    memberId: 'M001',
    cardToken: 'TOK_PP_001',
    bankNo: '822',
    cardName: '台新 VISA',
    cardNumber: '4563-****-****-1234',
    cardStatus: 'ACTIVE',
    cardType: '04',
    barcode: '988012290001',
    expDate: '20261231',
    hppUrl: 'https://mock.example.com/pp/3d'
  }
];

export const mockPgOrders = {
  PG20261229001: {
    order_no: 'PG20261229001',
    ec_order_no: 'EC20261229001',
    pay_type: '1',
    card_type: '0',
    amt: 2500,
    order_desc: '訂位金流授權',
    card_no: '4563****1234',
    install_period: 0,
    use_redeem: '0',
    retCode: '00',
    retMsg: 'Success',
    orderStatus: '02',
    orderStatusDesc: '已授權',
    authType: '0',
    purchaseDate: '20261229',
    txAmt: '250000',
    settleAmt: '250000',
    settleDate: '',
    refundTransAmt: '0',
    refundDate: '',
    hppUrl: 'https://mock.example.com/pg/hpp',
    statusCode: '00',
    statusMessage: 'finished'
  }
};

export const mockNcccBatch = {
  code: '00',
  message: 'SUCCESS',
  mid: 'MID_NCCC_001',
  send_date: '20261229',
  serial_no: '000001',
  total_cnt: 2,
  amt_sign: '+',
  amt: 3700,
  upload_message: 'Mock NCCC 批次上傳成功',
  download_message: 'Mock NCCC 批次下載成功',
  detail: [
    {
      order_no: 'PG20261229001',
      price: 2500,
      order_type: '02',
      approve_code: 'A12345',
      order_date: '20261229',
      payment_date: '20261229',
      response_code: '000',
      response_message: 'Approved'
    }
  ]
};