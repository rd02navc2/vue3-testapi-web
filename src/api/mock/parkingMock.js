export const mockRentCarRows = [
  {
    car_no: 'ABC-1234',
    user_name: '王大明',
    is_unlimited_date: 'N',
    sale_s_date: '2026-01-01',
    sale_e_date: '2026-12-31',
    access_id: 'davidchung',
    access_date: '2026-12-01 09:00:00',
  },
  {
    car_no: 'XYZ-8888',
    user_name: '陳小美',
    is_unlimited_date: 'Y',
    sale_s_date: '',
    sale_e_date: '',
    access_id: 'admin',
    access_date: '2026-12-05 14:30:00',
  },
];

export const mockDiscSetRows = [
  {
    disc_id: 'D01',
    disc_name: '消費滿千折 1 小時',
    disc_desc: '當日憑發票折抵 1 小時',
    disc_hour: 1,
    is_active: 'Y',
    is_unlimited_hour: 'N',
    hour_max: '4',
    sort_order: 1,
    access_date: '2026-12-01 10:00:00',
    access_id: 'davidchung',
  },
  {
    disc_id: 'D02',
    disc_name: 'VIP 專屬折抵 3 小時',
    disc_desc: 'VIP 會員折抵 3 小時',
    disc_hour: 3,
    is_active: 'Y',
    is_unlimited_hour: 'N',
    hour_max: '6',
    sort_order: 2,
    access_date: '2026-12-02 11:20:00',
    access_id: 'davidchung',
  },
];

export const mockDiscExecResult = {
  Success: 'Y',
  enter_date: '2026-12-21 13:10:00',
  exit_date: '2026-12-21 16:45:00',
  parking_time_hour: 3,
  parking_time_minute: 35,
  parking_hour: 4,
  parking_fee: 160,
  disc_fee: 80,
  parking_pay: 80,
  paid_amt: 0,
  tot_disc_hour: 2,
  real_disc_hour: 2,
  other_disc_hour: 0,
  other_disc_fee: 0,
  operator: 'davidchung',
  rows: JSON.stringify([
    {
      disc_id: 'D01',
      disc_name: '消費滿千折 1 小時',
      disc_hour: 1,
      is_checked: 'Y',
    },
  ]),
};

export const mockParkingHistRows = [
  {
    car_no: 'ABC-1234',
    enter_date: '2026-12-20 12:00:00',
    exit_date: '2026-12-20 15:10:00',
    card_id: '770800001001',
    disc_id: 'D01',
    disc_name: '消費滿千折 1 小時',
    disc_hour: 1,
    is_used: 'Y',
    booking_date: '2026-12-20 14:50:00',
    booking_id: 'davidchung',
    access_date: '2026-12-20 14:55:00',
    access_id: 'davidchung',
  },
];