// src/api/mock/doorControlMockData.js

export const mockDoorControlRecords = {
  '8801': {
    code: '0',
    message: 'finished',
    user_name: '王小明 (員工通道)',
    channel: 'EMPLOYEE'
  },
  '7708123456': {
    code: '0',
    message: 'finished',
    user_name: '林美玲 (特權/在職會員)',
    channel: 'MEMBER'
  },
  '9999': {
    code: 'DC02',
    message: '查無人事資料',
    user_name: '',
    channel: 'EMPLOYEE'
  },
  '00000000': {
    code: 'DC01',
    message: '查無卡片資料',
    user_name: '',
    channel: 'MEMBER'
  }
};