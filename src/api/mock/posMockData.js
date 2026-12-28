// src/api/mock/posMockData.js

export const mockPosDetailList = [
  {
    trancation: {
      salDate: '20261225',
      storeNo: 'BY001',
      posNo: 'POS01',
      trnNo: 'T0001',
      vipNo: '77081234561',
      totSales: 1200,
      invAmt: 1000,
      promotAmt: 1000,
      salTime: '113000',
      salType: '1',
      tentNo: 'C001',
      seqNo: 'SEQ001',
      invNo: 'AB12345678'
    },
    production: [
      {
        itemNo: 'ITEM001',
        qty: 1,
        salDate: '20261225',
        salPrice: 1200,
        grdAmt: 1200
      }
    ],
    creditCard: {
      memo3: '431195****1234',
      payAmt: 1200,
      installmentPeriod: 0
    }
  }
];

export const mockCouponPosList = [
  {
    couponNO: 'CPN20261225001',
    price: 100,
    isUsed: 'N',
    isAPP: 'Y'
  },
  {
    couponNO: 'CPN20261225002',
    price: 200,
    isUsed: 'Y',
    isAPP: 'N'
  }
];

export function encodeHexUtf8(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function decodeHexUtf8(hex) {
  const clean = String(hex || '').trim();
  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
    return '';
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return new TextDecoder().decode(bytes);
}