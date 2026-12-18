export const mockProductRankRows = [
  {
    tc_psb19: 'P10001',
    ima02: '極致保濕精華液 50ml',
    tc_psb09: 185,
    tc_psb13: 277500,
  },
  {
    tc_psb19: 'P10002',
    ima02: '輕量防風外套',
    tc_psb09: 124,
    tc_psb13: 248000,
  },
];

export const mockMemberListRows = [
  {
    lpk01: 'M2026001',
    lpk04: '王小明',
    lpk05: '1990-05-12',
    lpk15: '0912-345-678',
    lpk18: '新北市永和區中正路 100 號',
    lpk01_cnt: 8,
    tc_psb08: 36800,
    sex: '男',
    age: 36,
    noDM: 'N',
  },
  {
    lpk01: 'M2026002',
    lpk04: '林美玲',
    lpk05: '1994-11-23',
    lpk15: '0928-765-432',
    lpk18: '新北市中和區景平路 200 號',
    lpk01_cnt: 12,
    tc_psb08: 54200,
    sex: '女',
    age: 32,
    noDM: 'Y',
  },
];

export const mockDeptListRows = [
  { lnt09: '1F', oba01: 'D01', oba02: '流行服飾部' },
  { lnt09: '2F', oba01: 'D02', oba02: '美妝保養部' },
];

export const mockCounterListRows = [
  {
    lnt09: '1F',
    oba01: 'D01',
    oba02: '流行服飾部',
    lnt06: 'C101',
    tqa02: '雅緻服飾專櫃',
    lnt21: '2026-01-01',
    lnt22: '2026-12-31',
  },
  {
    lnt09: '2F',
    oba01: 'D02',
    oba02: '美妝保養部',
    lnt06: 'C205',
    tqa02: '晶透肌研專櫃',
    lnt21: '2026-03-01',
    lnt22: '2026-12-31',
  },
];

export const mockDeptTransactionRows = [
  {
    lnt09: '1F',
    lnt33: '1250000',
    oba02: '流行服飾部',
    tc_psa08_1: 980000,
    tc_psa08_2: 270000,
    tc_psa08_cnt1: 620,
    tc_psa08_cnt2: 210,
  },
  {
    lnt09: '2F',
    lnt33: '1640000',
    oba02: '美妝保養部',
    tc_psa08_1: 1290000,
    tc_psa08_2: 350000,
    tc_psa08_cnt1: 840,
    tc_psa08_cnt2: 295,
  },
];

export const mockMemberBuyRows = [
  {
    lnt09: '1F',
    lnt33: '1250000',
    oba02: '流行服飾部',
    tc_psa08: 485000,
    m_avg_price: 2425,
    tc_psa07: 200,
    tc_psa39: 1850,
  },
  {
    lnt09: '2F',
    lnt33: '1640000',
    oba02: '美妝保養部',
    tc_psa08: 720000,
    m_avg_price: 2880,
    tc_psa07: 250,
    tc_psa39: 2100,
  },
];

export const mockMemberAgeBuyRows = [
  {
    age_level: '20-29歲',
    tc_psa08: 310000,
    m_avg_price: 1937.5,
    tc_psa07: 160,
    tc_psa39: 1500,
    rec_cnt: 160,
  },
  {
    age_level: '30-39歲',
    tc_psa08: 580000,
    m_avg_price: 2900,
    tc_psa07: 200,
    tc_psa39: 2200,
    rec_cnt: 200,
  },
];

export const mockContractListRows = [
  {
    lnt01: 'CNT-2026-001',
    lnt04: 'V001',
    lne06: '比漾實業股份有限公司',
    lnt09: '1F',
    oba01: 'D01',
    oba02: '流行服飾部',
    lnt06: 'C101',
    tqa02: '雅緻服飾專櫃',
    lnt21: '2026-01-01',
    lnt22: '2026-12-31',
  },
  {
    lnt01: 'CNT-2026-002',
    lnt04: 'V002',
    lne06: '永和生活百貨有限公司',
    lnt09: '2F',
    oba01: 'D02',
    oba02: '美妝保養部',
    lnt06: 'C205',
    tqa02: '晶透肌研專櫃',
    lnt21: '2026-02-01',
    lnt22: '2026-12-31',
  },
];

export const mock0KeyDetailRows = [
  {
    tc_lnd01: 'CNT-2026-001',
    tc_lnd02: '01',
    tc_lnd03: '0KEY-A',
    tc_lnd04: '零業績抽成條款',
    tc_lnd07: 'Y',
    tc_lnd10: '2026-01-01',
    tc_lnd11: '2026-12-31',
    tc_lnd12: '0',
  },
];

export const mockContractDetail = {
  lnt01: 'CNT-2026-001',
  lnt09: '1F',
  lnt06: 'C101',
  tqa02: '雅緻服飾專櫃',
  lnt04: 'V001',
  lne06: '比漾實業股份有限公司',
  lnt21: '2026-01-01',
  lnt22: '2026-12-31',
  contract_status: '生效中',
  ta_lnt02: '18%',
  lnu04: '月結',
  ta_lnt12: '50000',
  lnt29: '否',
  credit_card_fee: 1.8,
  credit_card_installment_fee: 2.5,
  third_party_payment_fee: 1.5,
  ad_sponsor_fee: 5000,
  sf_sponsor_fee: 2000,
  md_sponsor_fee: 1500,
  my_sponsor_fee: 1000,
  fd_sponsor_fee: 1200,
  sd_sponsor_fee: 1800,
  anniversary_sponsor_fee: 8000,
  pos_rent_fee: 3000,
  packaging_fee: 1200,
  dispatch_fee: 800,
  tableware_consumption_fee: 0,
  drainage_pipe_clear_fee: 600,
  disinfection_clean_fee: 900,
  management_fee: 12000,
  ac_fee: 4500,
  gas_fee: 0,
  water_fee: 1100,
  electricity_fee: 6800,
  mis_fee: 1500,
  performance_fee: 0,
};