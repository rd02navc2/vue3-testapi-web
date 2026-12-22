// src/api/mock/punchReportMockData.js

export const mockOffPunchRows = [
  {
    date: '2026-12-20',
    code: 'E001',
    cnname: '王大明',
    begin_time: '2026-12-20 08:55:12',
    end_time: '2026-12-20 18:10:05',
    desc: '正常出勤'
  },
  {
    date: '2026-12-21',
    code: 'E002',
    cnname: '李美玲',
    begin_time: '',
    end_time: '',
    desc: '應上班未打卡'
  },
  {
    date: '2026-12-21',
    code: 'E003',
    cnname: '陳志豪',
    begin_time: '2026-12-21 10:02:00',
    end_time: '2026-12-21 17:30:40',
    desc: '休假出勤'
  }
];

export const mockUnpairPunchRows = [
  {
    date: '2026-12-20',
    code: 'E004',
    cnname: '林佳穎',
    desc: '打卡未成對',
    memo: '沒有打下班卡，上班時間：2026-12-20 09:01:22'
  },
  {
    date: '2026-12-22',
    code: 'E005',
    cnname: '張家瑋',
    desc: '打卡未成對',
    memo: '沒有打上班卡，下班時間：2026-12-22 18:05:11'
  }
];

export const mockOvertimeRows = [
  {
    date: '2026-12-19',
    code: 'E001',
    cnname: '王大明',
    begin_time: '2026-12-19 08:30:00',
    end_time: '2026-12-19 22:45:00',
    over_hour: 14.3
  },
  {
    date: '2026-12-21',
    code: 'E006',
    cnname: '黃淑芬',
    begin_time: '2026-12-21 08:00:00',
    end_time: '2026-12-21 21:50:00',
    over_hour: 13.8
  }
];