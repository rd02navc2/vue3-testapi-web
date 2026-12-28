// src/api/mock/vipRoomControlMockData.js

export const mockVipRoomSessions = {
  '7708123456': {
    center: 'BY001',
    cardId: '7708123456',
    userId: 'M001001',
    userName: '林*玲',
    totalQty: 1,
    status: 'PURCHASED', // PURCHASED | ENTERED | EXITED | REFUNDED
    enterDate: null,
    exitDate: null,
    refundDate: null
  },
  '7708999999': {
    center: 'BY001',
    cardId: '7708999999',
    userId: 'M001002',
    userName: '陳*明',
    totalQty: 2,
    status: 'ENTERED',
    enterDate: '2026-12-25 10:15:00',
    exitDate: null,
    refundDate: null
  }
};