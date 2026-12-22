// src/api/mock/readingSpaceMockData.js

export const mockUnlimitRows = [
  { user_id: 'U001', user_name: '王大明', card_no: 'C001' },
  { user_id: 'U002', user_name: '林小美', card_no: 'C002' }
];

export const mockMemberLookup = {
  C001: { user_id: 'U001', user_name: '王大明' },
  C002: { user_id: 'U002', user_name: '林小美' },
  C003: { user_id: 'U003', user_name: '陳建宏' },
  C004: { user_id: 'U004', user_name: '張雅婷' }
};

export const mockRsParam = {
  member_limit: 120,
  minus_point: 5
};

export const mockRsTempCard = {
  old_temp_card_from: 1,
  old_temp_card_to: 50
};

export const mockNowRows = [
  {
    transaction_time: '2026-12-22 09:10:00',
    user_id: 'U001',
    user_name: '王大明',
    card_no: 'C001',
    enter_date: '2026-12-22 09:10:05',
    exit_date: '',
    refund_date: '',
    invoice_no: 'AB12345678',
    vip: 'Y',
    in_room: 'Y'
  },
  {
    transaction_time: '2026-12-22 10:30:00',
    user_id: 'U003',
    user_name: '陳建宏',
    card_no: 'C003',
    enter_date: '2026-12-22 10:30:12',
    exit_date: '2026-12-22 14:20:00',
    refund_date: '',
    invoice_no: 'AB87654321',
    vip: 'N',
    in_room: 'N'
  }
];

export const mockStatisticsRows = [
  {
    transaction_date: '2026-12-20',
    points: 180,
    points_count: 36,
    price: 4500,
    price_count: 30,
    one_day_count: 12,
    vip_count: 9
  },
  {
    transaction_date: '2026-12-21',
    points: 210,
    points_count: 42,
    price: 5200,
    price_count: 35,
    one_day_count: 15,
    vip_count: 11
  },
  {
    transaction_date: '2026-12-22',
    points: 145,
    points_count: 29,
    price: 3800,
    price_count: 25,
    one_day_count: 8,
    vip_count: 7
  }
];

export const mockRsMemberRows = [
  {
    lpk01: 'U001',
    lpk04: '王大明',
    lpk15: '0912-345-678',
    lpk18: 'u001@beyondplaza.com.tw',
    rec_cnt: 18,
    sex: '男',
    age: 34
  },
  {
    lpk01: 'U003',
    lpk04: '陳建宏',
    lpk15: '0922-111-222',
    lpk18: 'u003@beyondplaza.com.tw',
    rec_cnt: 11,
    sex: '男',
    age: 29
  }
];