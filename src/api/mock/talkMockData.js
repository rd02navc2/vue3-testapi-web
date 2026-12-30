// src/api/mock/talkMockData.js

export const mockTalkHistory = [
  {
    id: 'TLK_001',
    type: 'AI',
    summary: '查詢今日營收與 POS 連線狀態',
    status: 'SUCCESS',
    detail: 'Mock AI 回覆：今日永和與影城營收報表已產出，系統運作正常。',
    time: '2026-12-30 10:00:00'
  },
  {
    id: 'TLK_002',
    type: 'LINE',
    summary: '推播測試訊息',
    status: 'SUCCESS',
    detail: 'Mock LINE Push 200 OK',
    time: '2026-12-30 10:15:00'
  },
  {
    id: 'TLK_003',
    type: 'REVENUE_IMAGE',
    summary: 'B / 2026-12-29 / revenue_20261229.png',
    status: 'SUCCESS',
    detail: '永和營業報表推播完成',
    time: '2026-12-30 10:30:00'
  }
];

export const reportTypeTitles = {
  A: '永和營業報表預派',
  B: '永和營業報表',
  C: '影城營業報表',
  D: '每日打烊業績快報'
};