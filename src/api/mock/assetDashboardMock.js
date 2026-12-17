export const mockInventoryDates = [
  {
    inventory_date: '2026-12-01',
    generate_type: '發起盤點',
    close_date: '',
    remark: '發起資產盤點',
  },
  {
    inventory_date: '2026-06-15',
    generate_type: '匯入',
    close_date: '2026-06-20 17:30:00',
    remark: '年中資產盤點結案',
  },
];

export const mockSqlSchema = [
  {
    tableName: 'export_batch',
    rowCount: 2,
    columns: [
      { columnName: 'id', columnType: 'bigint', columnComment: '批次編號' },
      { columnName: 'file_name', columnType: 'varchar(255)', columnComment: '匯出檔名' },
      { columnName: 'exported_at', columnType: 'datetime', columnComment: '匯出時間' },
    ],
  },
  {
    tableName: 'export_terminal',
    rowCount: 2,
    columns: [
      { columnName: 'terminal_id', columnType: 'varchar(64)', columnComment: '機台代號' },
      { columnName: 'category', columnType: 'varchar(64)', columnComment: '刷卡機類別' },
      { columnName: 'counter_no', columnType: 'varchar(64)', columnComment: '櫃位代號' },
    ],
  },
  {
    tableName: 'export_event',
    rowCount: 2,
    columns: [
      { columnName: 'id', columnType: 'bigint', columnComment: '事件編號' },
      { columnName: 'terminal_id', columnType: 'varchar(64)', columnComment: '機台代號' },
      { columnName: 'remark', columnType: 'varchar(255)', columnComment: '異動說明' },
    ],
  },
];

export const mockSqlQueryResponse = {
  columns: ['terminal_id', 'category', 'counter_no', 'merchant_code'],
  rows: [
    ['TERM-01', '台新刷卡機', 'C101', 'MER-8801'],
    ['TERM-02', '聯合刷卡機', 'C205', 'MER-9912'],
  ],
  rowCount: 2,
  truncated: false,
  maxRows: 1000,
  elapsedMs: 18,
};

export const mockTerminalDataset = {
  meta: {
    batchId: 108,
    fileName: 'terminal_batch_202612.xlsx',
    exportedAt: '2026-12-16 09:00:00',
    filterDesc: '全館櫃位與機台批次比對',
    terminalCount: 2,
    eventCount: 2,
    totalEvents: 2,
  },
  summary: {
    totalTerminals: 2,
    totalCategories: 2,
    totalEvents: 2,
    period: ['2026-12-01', '2026-12-16'],
    lastSyncTime: '2026-12-16 09:00:00',
  },
  categories: ['台新刷卡機', '聯合刷卡機'],
  terminals: [
    {
      terminalId: 'TERM-01',
      category: '台新刷卡機',
      groupKey: 'YH-1F',
      assetDescription: '永和 1F 收銀台刷卡機',
      counterNo: 'C101',
      machineNo: 'M01',
      merchantCode: 'MER-8801',
      assetStatus: '正常使用',
      warehouseStock: false,
      sourceFile: 'pos_202612.csv',
      lastCommitTime: '2026-12-15 18:20:00',
      changeCount: 3,
      lastChangeDate: '2026-12-15',
      extraFields: {},
    },
    {
      terminalId: 'TERM-02',
      category: '聯合刷卡機',
      groupKey: 'YH-B2',
      assetDescription: '永和 B2 停車場繳費機',
      counterNo: 'C205',
      machineNo: 'M02',
      merchantCode: 'MER-9912',
      assetStatus: '待確認',
      warehouseStock: true,
      sourceFile: 'pos_202612.csv',
      lastCommitTime: '2026-12-14 11:10:00',
      changeCount: 1,
      lastChangeDate: '2026-12-14',
      extraFields: {},
    },
  ],
  events: [
    {
      id: 1,
      groupKey: 'YH-1F',
      category: '台新刷卡機',
      terminalId: 'TERM-01',
      eventDate: '2026-12-15',
      remark: '更新特店代號參數',
      operator: 'davidchung',
      changes: ['merchantCode: MER-8800 -> MER-8801'],
      commitTime: '2026-12-15 18:20:00',
    },
    {
      id: 2,
      groupKey: 'YH-B2',
      category: '聯合刷卡機',
      terminalId: 'TERM-02',
      eventDate: '2026-12-14',
      remark: '移機至 B2 備品區',
      operator: 'davidchung',
      changes: ['warehouseStock: false -> true'],
      commitTime: '2026-12-14 11:10:00',
    },
  ],
};

export const mockExportResponse = {
  batchId: 109,
  fileName: 'terminal_batch_20261216.xlsx',
  exportedAt: '2026-12-16 11:00:00',
  terminalCount: 2,
  eventCount: 2,
  diff: {
    baseBatchId: 108,
    added: [],
    removed: [],
    changed: [
      {
        terminalId: 'TERM-01',
        fields: ['merchantCode'],
      },
    ],
  },
};

export const mockAssetInventoryRows = [
  {
    inventory_date: '2026-12-01',
    self_no: 'AST-2026-001',
    model_no: 'NB-DELL-5440',
    type: 'NB 筆記型電腦',
    prod_desc: 'Latitude 5440 i5 / 16G / 512G',
    owner_id: '01001504',
    owner_name: '鍾昌興',
    title: '工程師',
    dept_name: '資訊部',
    confirm_id: '01001504',
    confirm_date: '2026-12-02 10:15:00',
    maintain_hist: '2026-08-10 更換電源供應器',
    memo_hist: '5F 辦公區',
  },
  {
    inventory_date: '2026-12-01',
    self_no: 'AST-2026-002',
    model_no: 'POS-CT-800',
    type: 'POS 刷卡終端機',
    prod_desc: '櫃位刷卡機主機',
    owner_id: '01002108',
    owner_name: '林美玲',
    title: '組長',
    dept_name: '營運部',
    confirm_id: '',
    confirm_date: '',
    maintain_hist: '',
    memo_hist: 'B1 櫃位區',
  },
];

export const mockAssetTypeHtml = `<select><option value='choice'>- 請選擇 -</option><option value='NB'>NB 筆記型電腦</option><option value='POS'>POS 刷卡終端機</option><option value='MON'>MON 螢幕</option></select>`;

export const mockUploadExcelResponse = {
  Success: 'Y',
  FileName: 'asset_import_202612.xlsx',
  total: 1,
  rows: [
    {
      self_no: 'AST-2026-099',
      model_no: 'NB-HP-840',
      type: 'NB',
      prod_desc: 'EliteBook 840 G10',
      owner_id: '01001504',
      owner_name: '鍾昌興',
      title: '工程師',
      dept_name: '資訊部',
      maintain_hist: '',
      memo_hist: '5F 資訊室',
    },
  ],
};

export const mockStaffAssetResponse = {
  Success: 'Y',
  AssetStatus: 'Y',
  rows: [
    {
      inventory_date: '2026-12-01',
      self_no: 'AST-2026-001',
      model_no: 'NB-DELL-5440',
      type: 'NB 筆記型電腦',
      prod_desc: 'Latitude 5440 i5 / 16G / 512G',
      owner_id: '01001504',
      owner_name: '鍾昌興',
      title: '工程師',
      dept_name: '資訊部',
      memo_hist: '5F 辦公區',
      confirm_id: '01001504',
      confirm_date: '2026-12-02 10:15:00',
    },
  ],
};

export const mockAssetScrappedRows = [
  {
    self_no: 'AST-2024-010',
    model_no: 'PC-LEN-M70',
    type: 'PC 桌上型電腦',
    prod_desc: 'ThinkCentre M70',
    owner_id: '01001504',
    owner_name: '鍾昌興',
    title: '工程師',
    dept_name: '資訊部',
    scrapped_id: '01001504',
    scrapped_date: '2026-11-20 16:00:00',
    maintain_hist: '主機板老化',
    memo_hist: '已報廢回收',
  },
];

export const mockGenOffPunchExcelResponse = {
  Success: 'Y',
  FileName: 'HR_OFF_PUNCH_202612161100.xlsx',
  Url: '/download/HR/HR_OFF_PUNCH_202612161100.xlsx',
};