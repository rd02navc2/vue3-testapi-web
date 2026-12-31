// src/api/mock/biCheckMock.js
export const EXCLUDED_COUNTER_KEYS = new Set([
  '4F322770065',
  '4F280142801',
  'B2321470066',
]);

export const mockBiCheckData = {
  checkSales: {
    Success: 'Y',
    rows: [
      {
        tc_psa04: '2026-12-30',
        tc_psa05: 'POS-1F-01',
        lnt09: '1F',
        lnt33: '1101',
        oba02: '化妝品區',
        tc_psa01: '10001',
        tqa02: '專櫃A',
        invoice_no: 'AB12345678',
        tc_psa09a: 185400,
      },
      {
        tc_psa04: '2026-12-30',
        tc_psa05: 'POS-2F-03',
        lnt09: '2F',
        lnt33: '2201',
        oba02: '女裝區',
        tc_psa01: '20015',
        tqa02: '專櫃B',
        invoice_no: 'AB12345679',
        tc_psa09a: 94200,
      },
      {
        tc_psa04: '2026-12-30',
        tc_psa05: 'POS-4F-02',
        lnt09: '4F',
        lnt33: '4101',
        oba02: '居家生活',
        tc_psa01: '40008',
        tqa02: '專櫃C',
        invoice_no: '',
        tc_psa09a: 53800,
      },
    ],
  },

  checkCounter: {
    Success: 'Y',
    rows: [
      {
        tc_psa04: '2026-12-01',
        tc_psa05: 'POS-4F-09',
        lnt09: '4F',
        lnt33: '4102',
        oba02: '居家生活',
        tc_psa01: '40099',
        tqa02: '無預算有銷售櫃位',
        invoice_no: 'CD99887766',
        tc_psa09a: 128500,
        check_type: 'NO_BUDGET_HAS_SALES',
      },
      {
        lnt09: '4F',
        lnt33: '4105',
        oba02: '居家生活',
        tc_psa01: '40120',
        tqa02: '有預算無銷售櫃位',
        invoice_no: '',
        tc_psa09a: 450000,
        check_type: 'HAS_BUDGET_NO_SALES',
      },
    ],
  },
};