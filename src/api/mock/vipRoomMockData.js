// src/api/mock/vipRoomMockData.js

export const mockUnlimitRows = [
  {
    user_id: 'M001001',
    user_name: '林志明'
  },
  {
    user_id: 'M001002',
    user_name: '陳美玲'
  }
];

export const mockBookingRows = [
  {
    transaction_date: '2026-12-20',
    transaction_time: '14:10:05',
    enter_date: '2026-12-20 14:15:00',
    exit_date: '2026-12-20 15:40:00',
    refund_date: null,
    total_qty: 2,
    access_id: 'test_user'
  },
  {
    transaction_date: '2026-12-21',
    transaction_time: '10:30:00',
    enter_date: '2026-12-21 10:35:00',
    exit_date: null,
    refund_date: '2026-12-21 11:00:00',
    total_qty: 1,
    access_id: 'davidchung'
  }
];

export const mockVipMembers = [
  {
    lpk01: 'M001001',
    lpk04: '林志明',
    lpk15: '台北市萬華區',
    lpk18: 'VIP-A',
    rec_cnt: 5,
    sex: '男',
    age: 42,
    total_qty: 9
  },
  {
    lpk01: 'M001002',
    lpk04: '陳美玲',
    lpk15: '新北市板橋區',
    lpk18: 'VIP-B',
    rec_cnt: 3,
    sex: '女',
    age: 35,
    total_qty: 4
  }
];