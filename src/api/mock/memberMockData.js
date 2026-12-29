// src/api/mock/memberMockData.js

export const mockMembers = {
  M001: {
    memberId: 'M001',
    idNo: 'A123456789',
    name: '王小明',
    center: 'BY001',
    accountStatus: '001',
    mobile: '0912345678',
    email: 'ming@example.com',
    addr: '新北市永和區中正路 100 號',
    vipLevel: 1,
    totalLsm08: 3200,
    mainCardId: '770800000001',
    points: 1580,
    cards: [
      { lpj01: 'M001', lpj02: '001', lpj03: '770800000001', lpj12: 1580 }
    ],
    pointHistory: [
      { date: '2026-11-15', desc: '專櫃消費累積', points: 280 },
      { date: '2026-12-01', desc: '點數折抵', points: -100 }
    ]
  },
  TEMP_001: {
    memberId: 'TEMP_001',
    idNo: '',
    name: '臨時會員',
    center: 'BY001',
    accountStatus: '000',
    mobile: '0988000111',
    email: '',
    addr: '',
    vipLevel: 0,
    totalLsm08: 0,
    mainCardId: 'APP000000001',
    points: 120,
    cards: [
      { lpj01: 'TEMP_001', lpj02: '000', lpj03: 'APP000000001', lpj12: 120 }
    ],
    pointHistory: [
      { date: '2026-12-20', desc: '入會贈點', points: 120 }
    ]
  }
};

export const mockCardIndex = {
  '770800000001': {
    memberId: 'M001',
    code: '0',
    message: 'finished',
    user_id: 'M001',
    user_name: '王*明',
    identity: 'A123456789',
    card_id: '770800000001',
    mobile: '0912345678',
    total_point: 1580,
    base_bet: 100,
    pre_point: 1300,
    this_point: 280,
    card_vip: 'VIP',
    card_type: '橘卡'
  },
  APP000000001: {
    memberId: 'TEMP_001',
    code: '0',
    message: 'finished',
    user_id: 'TEMP_001',
    user_name: '臨*會員',
    identity: '',
    card_id: 'APP000000001',
    mobile: '0988000111',
    total_point: 120,
    base_bet: 100,
    pre_point: 0,
    this_point: 120,
    card_vip: '',
    card_type: '兒童卡'
  }
};