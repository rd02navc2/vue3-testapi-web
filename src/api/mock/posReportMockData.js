// src/api/mock/posReportMockData.js

export const mockPosRows = [
  {
    trade_date: '2026-12-22',
    trade_time: '10:15:30',
    card_no: 'M20260001',
    user_name: '林小美',
    counter_name: '1F 化妝品專櫃',
    invoice_no: 'AB12345678',
    amt: 3280,
    access_id: 'davidchung',
    access_date: '2026-12-22 10:16:02'
  },
  {
    trade_date: '2026-12-22',
    trade_time: '14:42:10',
    card_no: 'M20260002',
    user_name: '陳建宏',
    counter_name: '3F 男裝區',
    invoice_no: 'AB87654321',
    amt: 5600,
    access_id: 'POS-03',
    access_date: '2026-12-22 14:42:45'
  },
  {
    trade_date: '2026-12-22',
    trade_time: '16:05:19',
    card_no: 'M20260005',
    user_name: '張雅婷',
    counter_name: 'B1 美食街',
    invoice_no: 'CD11223344',
    amt: 890,
    access_id: 'APP-SYNC',
    access_date: '2026-12-22 16:06:00'
  }
];

export const mockEmployees = {
  E001: {
    code: 'E001',
    employee_name: '王大明',
    title: '資深工程師',
    dept_name: '數位研發部',
    job_date: '2021-03-15',
    birthday: '1990-07-12',
    mobile: '0912-345-678',
    email: 'E001@beyondplaza.com.tw',
    address: '新北市中和區中山路二段',
    school: '國立臺灣科技大學',
    major: '資訊工程系',
    degree: '碩士'
  },
  E002: {
    code: 'E002',
    employee_name: '李美玲',
    title: '主任',
    dept_name: '財務部-顧客服務組',
    job_date: '2019-08-01',
    birthday: '1988-11-24',
    mobile: '0922-987-654',
    email: 'E002@beyondplaza.com.tw',
    address: '臺北市萬華區',
    school: '淡江大學',
    major: '會計學系',
    degree: '學士'
  }
};