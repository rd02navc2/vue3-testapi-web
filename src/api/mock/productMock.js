// src/mock/productMock.js

export const mockProductList = [
  {
    platform: 'momo',
    status_id: '0',
    status_name: '待審核',
    c_no: 'C001',
    c_name: '比漾嚴選供應商 A',
    CustomizedMainProductId: 'C001-M2026001',
    ProductId: '',
    ProductName: '【比漾廣場】日系極簡保溫瓶 500ml 霧面黑',
    MarketPrice: 1280,
    SalePrice: 990,
    CostPrice: 650,
    Stock: '45',
    CommissionRate: 34,
    access_id: 'davidchung',
    access_date: '2026-12-14 09:30:00',
  },
  {
    platform: 'momo',
    status_id: '1',
    status_name: '已上架',
    c_no: 'C001',
    c_name: '比漾嚴選供應商 A',
    CustomizedMainProductId: 'C001-M2026002',
    ProductId: 'MM8890123',
    ProductName: '【比漾廣場】香氛擴香組 琥珀木質調 150ml',
    MarketPrice: 1680,
    SalePrice: 1380,
    CostPrice: 880,
    Stock: '120',
    CommissionRate: 36,
    access_id: 'admin',
    access_date: '2026-12-13 16:15:20',
  },
  {
    platform: 'momo',
    status_id: '2',
    status_name: '已下架',
    c_no: 'C002',
    c_name: '永和生活館 B',
    CustomizedMainProductId: 'C002-M2026003',
    ProductId: 'MM8890456',
    ProductName: '【比漾廣場】冬季針織圍巾 燕麥色',
    MarketPrice: 1180,
    SalePrice: 890,
    CostPrice: 540,
    Stock: '0',
    CommissionRate: 39,
    access_id: 'davidchung',
    access_date: '2026-12-11 11:05:40',
  },
  {
    platform: 'Yahoo',
    status_id: '0',
    status_name: '待審核',
    c_no: 'C001',
    c_name: '比漾嚴選供應商 A',
    CustomizedMainProductId: 'C001-Y2026010',
    ProductId: '',
    ProductName: '【比漾廣場】智慧折疊收納箱 30L 三入組',
    MarketPrice: 1590,
    SalePrice: 1190,
    CostPrice: 760,
    Stock: '80',
    CommissionRate: 36,
    access_id: 'davidchung',
    access_date: '2026-12-14 10:12:00',
  },
  {
    platform: 'Rakuten',
    status_id: '1',
    status_name: '已上架',
    c_no: 'C001',
    c_name: '比漾嚴選供應商 A',
    CustomizedMainProductId: 'C001-R2026021',
    ProductId: 'RK554011',
    ProductName: '【比漾廣場】手沖咖啡玻璃壺組 600ml',
    MarketPrice: 980,
    SalePrice: 780,
    CostPrice: 490,
    Stock: '64',
    CommissionRate: 37,
    access_id: 'admin',
    access_date: '2026-12-12 14:22:10',
  },
  {
    platform: 'PChome',
    status_id: '0',
    status_name: '待審核',
    c_no: 'C002',
    c_name: '永和生活館 B',
    CustomizedMainProductId: 'C002-P2026033',
    ProductId: '',
    ProductName: '【比漾廣場】快充氮化鎵 65W 三孔充電器',
    MarketPrice: 1090,
    SalePrice: 850,
    CostPrice: 520,
    Stock: '95',
    CommissionRate: 39,
    access_id: 'davidchung',
    access_date: '2026-12-14 08:45:00',
  },
];

export const mockProductDetailMap = {
  'C001::C001-M2026001': {
    Success: 'Y',
    c_no: 'C001',
    CustomizedMainProductId: 'C001-M2026001',
    ProductName: '日系極簡保溫瓶 500ml 霧面黑',
    Yahoo: 'N',
    Rakuten: 'N',
    PChome: 'N',
    momo: 'Y',
    ProductId: '',
    momo_MarketPrice: 1280,
    momo_SalePrice: 990,
    momo_CostPrice: 650,
    momo_status_id: '0',
    brief_desc: '長效保溫保冷，輕量隨行好攜帶',
    detail_desc: '<p>316 不鏽鋼內膽，霧面防指紋塗層，適合日常通勤與戶外使用。</p>',
    SpecDimensionAll: [
      {
        MallSpecId: 'S01',
        SpecDimension: '霧面黑',
        self_p_no: 'SKU-BLK-500',
        ean_p_no: '4710000000011',
        inv_qty: '45',
        safty_qty: '10',
      },
    ],
    ActivityCost: [],
    StoreCategory: [],
    momo_StoreCategory: ['CAT_MOMO_01'],
  },
};

export function createMockProduct(payload) {
  const cNo = payload.c_no || 'C001';
  const rawMainId = payload.CustomizedMainProductId || `NEW${Date.now().toString().slice(-4)}`;
  const fullMainId = rawMainId.startsWith(`${cNo}-`) ? rawMainId : `${cNo}-${rawMainId}`;
  const platform =
    payload.momo === 'Y'
      ? 'momo'
      : payload.Yahoo === 'Y'
        ? 'Yahoo'
        : payload.Rakuten === 'Y'
          ? 'Rakuten'
          : 'PChome';

  const marketPrice = Number(payload.momo_MarketPrice || payload.MarketPrice || 1000);
  const salePrice = Number(payload.momo_SalePrice || payload.SalePrice || 800);
  const costPrice = Number(payload.momo_CostPrice || payload.CostPrice || 500);

  return {
    platform,
    status_id: '0',
    status_name: '待審核',
    c_no: cNo,
    c_name: cNo === 'C001' ? '比漾嚴選供應商 A' : '永和生活館 B',
    CustomizedMainProductId: fullMainId,
    ProductId: '',
    ProductName: payload.ProductName || '未命名 Mock 商品',
    MarketPrice: marketPrice,
    SalePrice: salePrice,
    CostPrice: costPrice,
    Stock: String(payload.inv_qty || '30'),
    CommissionRate: salePrice > 0 ? Math.round(((salePrice - costPrice) / salePrice) * 100) : 0,
    access_id: 'davidchung',
    access_date: new Date().toISOString().replace('T', ' ').slice(0, 19),
  };
}