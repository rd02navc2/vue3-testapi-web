// src/api/mock/counterMockData.js

export const mockAllCounters = [
  {
    lntplant: 'BY001',
    lnt06: 'C001',
    lnt09: '香氛專櫃',
    lnt30: 'D01'
  },
  {
    lntplant: 'BY001',
    lnt06: 'C002',
    lnt09: '精品皮件',
    lnt30: 'D02'
  },
  {
    lntplant: 'BY001',
    lnt06: '00002',
    lnt09: '排除測試櫃位',
    lnt30: 'D99'
  }
];

export const mockDeptList = [
  { lnt09: 'D01 - 化妝品部' },
  { lnt09: 'D02 - 流行服飾部' },
  { lnt09: 'D99 - 特賣企劃部' }
];

export const mockCounterList = [
  { lnt06: 'C001', lnt09: '香氛專櫃' },
  { lnt06: 'C002', lnt09: '精品皮件' }
];

export const mockExcludeCounterList = [
  {
    counterId: '00002',
    counterName: '排除測試櫃位',
    createUserId: 'davidchung'
  }
];