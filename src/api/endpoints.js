/**
 * Revenue API 路徑（相對於 VITE_API_BASE，預設 /Revenue/rest）
 * 來源：Revenue API Word 文件（35 支 / 8 模組）
 */
export const EP = {
  // 1. BI 銷售與毛利分析
  saleAnalysis: '/BI/getSaleAnalysis',
  saleRecordAnalysis: '/BI/getSaleRecordAnalysis',
  grossProfit: '/BI/getGrossProfit',
  saleCounterAnalysis: '/BI/getSaleCounterAnalysis',
  annual: '/BI/getAnnual',

  // 2. BICheck 資料檢核（POST）
  checkSales: '/BICheck/checkSales',
  checkCounter: '/BICheck/checkCounter',

  // 3. BIMail 郵件報表分析與設定
  mailFloor: '/BIMail/getMailFloorAnalysis',
  mailSales: '/BIMail/getMailSalesAnalysis',
  mailDept: '/BIMail/getMailDeptAnalysis',
  mailSetList: '/BIMail/getMailSet',
  mailSetById: '/BIMail/getMailSetByID',
  mailSetSave: '/BIMail/saveMailSet', // POST JSON

  // 4. BIMailCentry 世紀奧櫃
  mailCentry: '/BIMailCentry/getMailCentryAnalysis',

  // 5. BIMailReport 郵件報表 Excel
  genMailFloorExcel: '/BIMailReport/genMailFloorAnalysisExcel',
  genMailSalesExcel: '/BIMailReport/genMailSalesAnalysisExcel',
  genMailDeptExcel: '/BIMailReport/genMailDeptAnalysisExcel',
  genMailCentryExcel: '/BIMailReport/genBIMailReportCentry',

  // 6. BIReport 報表 Excel 與下載
  genSaleExcel: '/BIReport/genSaleAnalysisExcel',
  genSaleRecordExcel: '/BIReport/genSaleRecordAnalysisExcel',
  genGrossProfitExcel: '/BIReport/genGrossProfitExcel',
  genSaleCounterExcel: '/BIReport/genSaleCounterAnalysisExcel',
  download: '/BIReport/download',

  // 7. BISet 對比日期
  contrastAll: '/BISet/getAllContrast',
  contrastByYM: '/BISet/getContrastByYM',
  contrastSave: '/BISet/saveContrast',

  // 8. Budget 預算與業績維護
  reach100List: '/Budget/getReach100Counter',
  reach100Add: '/Budget/addReach100Counter',
  reach100Del: '/Budget/delReach100Counter',
  otherSaleList: '/Budget/getAllOtherSale',
  otherSaleAdd: '/Budget/addOtherSale',
  otherSaleDel: '/Budget/delOtherSale',
  saleUpdateList: '/Budget/getSaleUpdate',
  saleUpdateAdd: '/Budget/addSaleUpdate',
  saleUpdateDel: '/Budget/delSaleUpdate'
}
