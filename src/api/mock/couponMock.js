export const mockCouponCurrentRows = [
  {
    coupon_no: 'CPN000000001',
    coupon_status: '1 出售',
    release_date: '2026-12-01',
    sale_date: '2026-12-02',
    active_date: '2026-12-01',
    end_date: '2026-12-31',
    used_date: '',
    used_counter: '',
    used_posid: '',
  },
  {
    coupon_no: 'CPN000000002',
    coupon_status: '4 核銷',
    release_date: '2026-12-01',
    sale_date: '2026-12-03',
    active_date: '2026-12-01',
    end_date: '2026-12-31',
    used_date: '2026-12-10',
    used_counter: 'C101 雅緻服飾專櫃',
    used_posid: 'POS-01',
  },
];

export const mockCouponHistRows = [
  {
    coupon_no: 'CPN000000001',
    coupon_status: '1 出售',
    release_date: '2026-12-01',
    sale_date: '2026-12-02',
    active_date: '2026-12-01',
    end_date: '2026-12-31',
    new_active_date: '2026-12-01',
    new_end_date: '2027-01-15',
    used_date: '',
    used_counter: '',
    used_posid: '',
    access_id: '01001504',
    access_date: '2026-12-15 10:20:00',
  },
];

export const mockCouponLogRows = [
  {
    access_date: '2026-12-16 09:15:30',
    sale_no: 'S20261216001',
    trade_type: '1 交易',
    client_system: 'POS',
    card_no: 'M2026001',
    coupon_from: 'CPN000000001',
    coupon_to: 'CPN000000005',
    pieces: 5,
  },
  {
    access_date: '2026-12-16 14:05:12',
    sale_no: 'S20261216002',
    trade_type: '2 銷退',
    client_system: 'WEB',
    card_no: 'M2026002',
    coupon_from: 'CPN000000002',
    coupon_to: 'CPN000000002',
    pieces: 1,
  },
];