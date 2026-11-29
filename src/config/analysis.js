import { biApi, mailApi, excelApi } from '@/api'

/**
 * 分析類頁面設定
 *  mode:     single=單一銷售日期 / range=日期區間
 *  floor:    是否顯示樓層篩選
 *  contrast: 是否顯示「對比」開關與對比起日
 *  variants: 同頁可切換的分析維度（各自對應一支查詢 API 與一支 Excel API）
 */
export const FLOORS = ['ALL', 'B1', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F']

export const analysisPages = {
  sale: {
    title: '銷售綜合分析', mode: 'single', floor: true, contrast: false,
    variants: [{ key: 'sale', label: '銷售綜合', query: biApi.saleAnalysis, excel: excelApi.sale }],
    note: '壽司、UNIQLO 專櫃由上傳資料另行併入計算。'
  },
  //dc-
  sale2: {
    title: '銷售綜合分析2', mode: 'single', floor: true, contrast: false,
    variants: [{ key: 'sale', label: '銷售綜合', query: biApi.saleAnalysis, excel: excelApi.sale }],
    note: '壽司、UNIQLO 專櫃由上傳資料另行併入計算。'
  },
  mail: {
    title: '樓層／業務／部門日報', mode: 'single', floor: false, contrast: true, contrastLabel: '與去年同期對比',
    variants: [
      { key: 'floor', label: '樓層', query: mailApi.floor, excel: excelApi.mailFloor },
      { key: 'sales', label: '業務', query: mailApi.sales, excel: excelApi.mailSales },
      { key: 'dept', label: '部門', query: mailApi.dept, excel: excelApi.mailDept },
      { key: 'centry', label: '世紀奧櫃', query: mailApi.centry, excel: excelApi.mailCentry }
    ],
    note: '同一份資料可切換「樓層／業務／部門」三種分析維度，並可匯出成郵件派報用 Excel。'
  },
  counter: {
    title: '櫃位銷售分析', mode: 'range', floor: true, contrast: true, contrastLabel: '對比',
    variants: [{ key: 'counter', label: '櫃位', query: biApi.saleCounterAnalysis, excel: excelApi.saleCounter }],
    note: '資料範圍與毛利欄位會依登入者所屬群組（Administrators／UserAdmin／GrossfitAdmin）決定可檢視內容。'
  },
  more: {
    title: '銷售記錄／毛利／年度分析', mode: 'range', floor: true, contrast: true, contrastLabel: '對比',
    variants: [
      { key: 'record', label: '銷售記錄（來客／筆單價）', query: biApi.saleRecordAnalysis, excel: excelApi.saleRecord },
      { key: 'gross', label: '毛利分析', query: biApi.grossProfit, excel: excelApi.grossProfit },
      { key: 'annual', label: '年度報表', query: biApi.annual, excel: null }
    ],
    note: '對比開啟時需先於「對比日期設定」維護對應月份。'
  }
}
