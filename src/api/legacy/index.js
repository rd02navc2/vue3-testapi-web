import { EP } from './endpoints'
import { get, postJson, downloadUrl } from './http'

export const biApi = {
  saleAnalysis: (p) => get(EP.saleAnalysis, p),
  saleRecordAnalysis: (p) => get(EP.saleRecordAnalysis, p),
  grossProfit: (p) => get(EP.grossProfit, p),
  saleCounterAnalysis: (p) => get(EP.saleCounterAnalysis, p),
  annual: (p) => get(EP.annual, p)
}

export const checkApi = {
  sales: (p) => postJson(EP.checkSales, p),
  counter: (p) => postJson(EP.checkCounter, p)
}

export const mailApi = {
  floor: (p) => get(EP.mailFloor, p),
  sales: (p) => get(EP.mailSales, p),
  dept: (p) => get(EP.mailDept, p),
  centry: (p) => get(EP.mailCentry, p),
  setList: (p) => get(EP.mailSetList, p),
  setById: (set_id) => get(EP.mailSetById, { set_id }),
  setSave: (d) => postJson(EP.mailSetSave, d)
}

/** Excel 產生 API：回傳檔案下載路徑，再交給 BIReport/download */
export const excelApi = {
  mailFloor: (p) => get(EP.genMailFloorExcel, p),
  mailSales: (p) => get(EP.genMailSalesExcel, p),
  mailDept: (p) => get(EP.genMailDeptExcel, p),
  mailCentry: (p) => get(EP.genMailCentryExcel, p),
  sale: (p) => get(EP.genSaleExcel, p),
  saleRecord: (p) => get(EP.genSaleRecordExcel, p),
  grossProfit: (p) => get(EP.genGrossProfitExcel, p),
  saleCounter: (p) => get(EP.genSaleCounterExcel, p)
}

export const contrastApi = {
  all: () => get(EP.contrastAll),
  byYM: (p) => get(EP.contrastByYM, p),
  // 文件標示為 GET，資料陣列以 JSON 字串帶入 data 參數（若後端參數名不同請在此調整）
  save: (rows) => get(EP.contrastSave, { data: JSON.stringify(rows) })
}

export const budgetApi = {
  reach100: { list: (p) => get(EP.reach100List, p), add: (p) => get(EP.reach100Add, p), del: (p) => get(EP.reach100Del, p) },
  otherSale: { list: (p) => get(EP.otherSaleList, p), add: (p) => get(EP.otherSaleAdd, p), del: (p) => get(EP.otherSaleDel, p) },
  saleUpdate: { list: (p) => get(EP.saleUpdateList, p), add: (p) => get(EP.saleUpdateAdd, p), del: (p) => get(EP.saleUpdateDel, p) }
}

/** 從 Excel 產生結果中找出檔案路徑並開始下載 */
export function downloadFromResult(d) {
  const path = d?.FileName || d?.filename || d?.FilePath || d?.filePath || d?.Url || d?.url || d?.path || d?.file
  if (!path) throw new Error('後端未回傳檔案下載路徑')
  window.open(downloadUrl(path), '_self')
}
