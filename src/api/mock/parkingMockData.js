// src/api/mock/parkingMockData.js

export const mockParkingSpace = {
  car: '128',
  motor: '245'
};

export const mockParkingCars = {
  'ABC-1234': {
    carNo: 'ABC-1234',
    cardNo: '770800000001',
    center: 'BY001',
    userId: 'M001',
    userNo: 'M001',
    userName: '王*明',
    isRent: 'N',
    pNo: 101,
    enterDt: '2026-12-29 09:30:00',
    exitDt: '2026-12-29 12:15:00',
    parkingHour: 3,
    parkingFee: 150,
    discFee: 100,
    payAmt: 50,
    paidAmt: 50,
    totDiscHour: 2,
    realDiscHour: 2,
    otherDiscFee: 0,
    otherDiscHour: 0,
    discount: [
      {
        pNo: 101,
        bookingDate: '2026-12-29 09:30:00',
        discId: 'member_card',
        discName: '會員卡折抵',
        discHour: 1,
        modify: 'Y',
        isUsed: 'N'
      },
      {
        pNo: 101,
        bookingDate: '2026-12-29 09:30:00',
        discId: 'sale_hour',
        discName: '消費折抵',
        discHour: 1,
        modify: 'Y',
        isUsed: 'N'
      }
    ]
  }
};

export const mockParkingInvoices = [
  {
    invoiceDate: '2026-12-29',
    invoiceNo: 'AB12345678',
    randomNo: '8888',
    invoiceTime: '10:15:00',
    center: 'BY001',
    channel: 'POS',
    tranXType: 0,
    counterId: 'C001',
    cardNo: '770800000001',
    carNo: 'ABC-1234',
    promoteAmt: 1200
  }
];