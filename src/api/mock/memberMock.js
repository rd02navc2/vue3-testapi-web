export const mockMemberProfile = {
  Success: 'Y',
  name: '王小明',
  user_id: 'M20260001',
  birthday: '1990-05-12',
  point_base: 100,
  pre_point: 120,
  last_point: 80,
  total_point: 2450,
};

export const mockVipRoomMember = {
  Success: 'Y',
  name: '王小明',
  user_id: 'M20260001',
  birthday: '1990-05-12',
  sex: '男',
  mobile: '0912345678',
  address: '台北市萬華區中華路一段',
  rec_cnt: 2,
  tot_rec_cnt: 14,
  isVip: 'Y',
};

export const mockPdMember = {
  Success: 'Y',
  name: '王小明',
  user_id: 'M20260001',
  birthday: '1990-05-12',
  sex: '男',
  mobile: '0912345678',
  address: '台北市萬華區中華路一段',
  isVip: 'Y',
  isBlackCard: 'N',
};

export const mockCampaignMember = {
  Success: 'Y',
  name: '王小明',
  user_id: 'M20260001',
  birthday: '1990-05-12',
  sex: '男',
  mobile: '0912345678',
  address: '台北市萬華區中華路一段',
  rec_cnt: 1,
  tot_rec_cnt: 3,
  isVip: 'Y',
  vip_level: 'VIP',
  card_level: '橘卡',
};

export const mockVipRows = [
  {
    user_id: 'M20260001',
    user_name: '王小明',
    sex: '男',
    age: 36,
    address: '台北市萬華區',
    vip: 'Y',
    last_year_amt: 182000,
    last_year_cnt: 24,
    this_year_amt: 215000,
    this_year_cnt: 29,
  },
  {
    user_id: 'M20260002',
    user_name: '林雅婷',
    sex: '女',
    age: 41,
    address: '新北市板橋區',
    vip: 'Y',
    last_year_amt: 310000,
    last_year_cnt: 38,
    this_year_amt: 289000,
    this_year_cnt: 33,
  },
];

export const mockLYVipDtlRows = [
  {
    transaction_date: '2025-11-18',
    counter_no: 'C101',
    counter_name: '雅緻服飾專櫃',
    receipt_no: 'AB12345678',
    amount: 12800,
  },
  {
    transaction_date: '2025-12-09',
    counter_no: 'C205',
    counter_name: '晶透肌研專櫃',
    receipt_no: 'AB87654321',
    amount: 8600,
  },
];

export const mockTYVipDtlRows = [
  {
    transaction_date: '2026-08-22',
    counter_no: 'C101',
    counter_name: '雅緻服飾專櫃',
    receipt_no: 'CD11223344',
    amount: 15400,
  },
  {
    transaction_date: '2026-12-12',
    counter_no: 'C309',
    counter_name: '饗食餐飲櫃',
    receipt_no: 'CD99887766',
    amount: 6200,
  },
];

export const mockPointTransferRows = [
  {
    old_card_id: '770800001001',
    old_mcard_id: '770800001001',
    old_card_point1: 500,
    old_card_point2: 0,
    new_card_id: '770800002001',
    new_mcard_id: '770800002001',
    new_card_point1: 1200,
    new_card_point2: 1700,
    is_delete: 'N',
    is_main_card: 'Y',
    invoice_no: 'EF55667788',
    promote_amt: 3000,
    access_id: 'davidchung',
    access_date: '2026-12-20 14:20:00',
  },
];

export const mockBetPointLogRows = [
  {
    tc_psa01: 'C101',
    tc_psa04: '2026-12-21',
    tc_psa13: '770800002001',
    tc_psa40: 5200,
    user_name: '王小明',
    point_base: 100,
    point: 52,
  },
];