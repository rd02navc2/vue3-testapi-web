// src/api/mock/tsProcessReportMockData.js

export const mockEcLogs = [
  {
    order_no: 'ORD20261222001',
    ec_order_no: 'EC90012345',
    type_desc: '授權交易',
    card_no: '4563****1234',
    amt: 2800,
    amt_refund: '',
    auth_date: '2026-12-22 10:15:00',
    auth_cancel_date: '',
    refund_date: '',
    ret_msg: '0000 交易成功'
  },
  {
    order_no: 'ORD20261222002',
    ec_order_no: 'EC90012346',
    type_desc: '請款',
    card_no: '5300****8899',
    amt: 1500,
    amt_refund: 1500,
    auth_date: '2026-12-21 14:20:00',
    auth_cancel_date: '',
    refund_date: '2026-12-22 09:30:00',
    ret_msg: '0000 已退款'
  }
];

export const mockTsCounterRows = [
  {
    counter_id: 'C001',
    counter_name: '1F 化妝品專櫃',
    sale_amt: 128000,
    tx_count: 42
  },
  {
    counter_id: 'C002',
    counter_name: '2F 精品區',
    sale_amt: 96500,
    tx_count: 19
  }
];

export const mockTsAppendRows = [
  {
    access_date: '2026-12-22',
    counter_id: 'C001',
    counter_name: '1F 化妝品專櫃',
    append_count: 14,
    append_point: 280
  },
  {
    access_date: '2026-12-21',
    counter_id: 'C002',
    counter_name: '2F 精品區',
    append_count: 8,
    append_point: 160
  }
];

export const mockTsAppendQryRows = [
  {
    invoice_no: 'AB12345678',
    user_id: 'U001',
    user_name: '王大明',
    tc_psa04: '2026-12-22',
    point: 28,
    access_date: '2026-12-22 11:05:10',
    access_id: 'test_user'
  },
  {
    invoice_no: 'AB87654321',
    user_id: 'U002',
    user_name: '林小美',
    tc_psa04: '2026-12-21',
    point: 16,
    access_date: '2026-12-21 16:40:00',
    access_id: 'test_user'
  }
];