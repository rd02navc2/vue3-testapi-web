export const mockCampaignSets = [
  {
    sno: 'CMP-2026-01',
    campaign_name: '年末滿千送百兌換活動',
    is_active: 'Y',
    w_1: 'Y',
    w_2: 'Y',
    w_3: 'Y',
    w_4: 'Y',
    w_5: 'Y',
    w_6: 'Y',
    w_7: 'Y',
    is_unlimited_unit_today: 'N',
    today_unit_max: 2,
    is_unlimited_unit: 'N',
    month_unit_max: 10,
    access_id: '01001504',
    access_date: '2026-12-01 09:00:00',
  },
  {
    sno: 'CMP-2026-02',
    campaign_name: '卡友週三點數加倍兌換',
    is_active: 'Y',
    w_1: 'N',
    w_2: 'N',
    w_3: 'Y',
    w_4: 'N',
    w_5: 'N',
    w_6: 'N',
    w_7: 'N',
    is_unlimited_unit_today: 'N',
    today_unit_max: 1,
    is_unlimited_unit: 'N',
    month_unit_max: 4,
    access_id: '01001504',
    access_date: '2026-12-05 14:30:00',
  },
];

export const mockCampaignRedeemRows = [
  {
    transaction_date: '2026-12-16 11:20:05',
    sno: 'CMP-2026-01',
    campaign_name: '年末滿千送百兌換活動',
    unit: 1,
    access_id: '01001504',
    user_id: 'M00123',
  },
  {
    transaction_date: '2026-12-16 15:42:18',
    sno: 'CMP-2026-02',
    campaign_name: '卡友週三點數加倍兌換',
    unit: 1,
    access_id: '01001504',
    user_id: 'M00456',
  },
];

export const mockCampaignStatistics = [
  {
    sno: 'CMP-2026-01',
    campaign_name: '年末滿千送百兌換活動',
    redeem_count: 18,
    redeem_sum: 26,
  },
  {
    sno: 'CMP-2026-02',
    campaign_name: '卡友週三點數加倍兌換',
    redeem_count: 9,
    redeem_sum: 12,
  },
];