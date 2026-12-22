// src/api/mock/parkingReportMockData.js

export const mockParkingDiscounts = [
  {
    access_date: '2026-12-20',
    sale_hour: 420,
    hour_direct: 85,
    birthday_coupon: 18,
    cathay_card: 112,
    centuryasia: 24,
    member_card: 96,
    ts_common: 64,
    ts_holiday: 31,
    vip: 45,
    vip_common: 28,
    vip_holiday: 17,
    black_card: 12,
    car_cnt: 618
  },
  {
    access_date: '2026-12-21',
    sale_hour: 510,
    hour_direct: 102,
    birthday_coupon: 22,
    cathay_card: 148,
    centuryasia: 30,
    member_card: 118,
    ts_common: 52,
    ts_holiday: 78,
    vip: 54,
    vip_common: 19,
    vip_holiday: 35,
    black_card: 16,
    car_cnt: 745
  },
  {
    access_date: '2026-12-22',
    sale_hour: 365,
    hour_direct: 74,
    birthday_coupon: 15,
    cathay_card: 98,
    centuryasia: 19,
    member_card: 84,
    ts_common: 59,
    ts_holiday: 0,
    vip: 39,
    vip_common: 39,
    vip_holiday: 0,
    black_card: 9,
    car_cnt: 530
  }
];

export const mockParkingDiscountDetails = [
  {
    car_no: 'ABC-1234',
    enter_date: '2026-12-22 09:10:05',
    exit_date: '2026-12-22 12:25:18',
    card_id: 'M20260001',
    disc_id: 'D01',
    disc_name: '消費折抵時數',
    disc_hour: 3,
    is_used: 'Y',
    booking_date: '2026-12-22 08:40:00',
    booking_id: 'BK-9001',
    access_date: '2026-12-22 12:20:00',
    access_id: 'davidchung',
    is_klm: false
  },
  {
    car_no: 'DEF-5678',
    enter_date: '2026-12-22 10:05:12',
    exit_date: '2026-12-22 14:00:00',
    card_id: 'M20260002',
    disc_id: 'D02',
    disc_name: '國泰聯名卡折抵',
    disc_hour: 4,
    is_used: 'Y',
    booking_date: '',
    booking_id: '',
    access_date: '2026-12-22 13:55:10',
    access_id: 'POS-03',
    is_klm: true
  },
  {
    car_no: 'GHI-9012',
    enter_date: '2026-12-21 13:15:40',
    exit_date: '2026-12-21 16:45:00',
    card_id: 'M20260001',
    disc_id: 'D03',
    disc_name: 'VIP 尊榮折抵',
    disc_hour: 4,
    is_used: 'Y',
    booking_date: '2026-12-21 12:30:00',
    booking_id: 'BK-8842',
    access_date: '2026-12-21 16:40:22',
    access_id: 'admin',
    is_klm: false
  },
  {
    car_no: 'JKL-3456',
    enter_date: '2026-12-21 18:00:00',
    exit_date: '',
    card_id: 'M20260005',
    disc_id: 'D04',
    disc_name: '生日禮券折抵',
    disc_hour: 2,
    is_used: 'N',
    booking_date: '',
    booking_id: '',
    access_date: '2026-12-21 18:05:00',
    access_id: 'APP-SYNC',
    is_klm: true
  }
];