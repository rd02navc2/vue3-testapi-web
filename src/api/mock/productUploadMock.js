export const mockUploadRows = [
  {
    ProductId: 'MM8890123',
    ProductName: '【比漾廣場】香氛擴香組 琥珀木質調 150ml',
    MarketPrice: 1680,
    SalePrice: 1290,
    CostPrice: 820,
    status_id: '1',
  },
  {
    ProductId: 'MM8890456',
    ProductName: '【比漾廣場】冬季針織圍巾 燕麥色',
    MarketPrice: 1180,
    SalePrice: 799,
    CostPrice: 490,
    status_id: '2',
  },
  {
    ProductId: 'PCH7721009-001',
    ProductName: '【比漾廣場】快充氮化鎵 65W 三孔充電器',
    MarketPrice: 1090,
    SalePrice: 780,
    CostPrice: 480,
    status_id: '1',
  },
];

export function buildMockExcelRows(fileName = 'change_price.xlsx') {
  return [
    {
      ProductId: 'MM8890123',
      ProductName: `[${fileName}] 香氛擴香組 琥珀木質調 150ml`,
      MarketPrice: 1680,
      SalePrice: 1180,
      CostPrice: 760,
    },
    {
      ProductId: 'MM8890789',
      ProductName: `[${fileName}] 不鏽鋼悶燒罐 750ml 曜石黑`,
      MarketPrice: 1450,
      SalePrice: 1050,
      CostPrice: 670,
    },
  ];
}