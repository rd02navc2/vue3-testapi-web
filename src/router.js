import { createRouter, createWebHashHistory } from 'vue-router'

/** group 僅用於側邊選單分組標題 */
export const menus = [
  { path: '/', title: '首頁', component: () => import('./views/Home.vue') },
  { group: 'Report APP 舊頁面', path: '/app-report', title: 'app 報表測試頁面', component: () => import('./views/AppReport.vue') },
  { group: 'Report 資產作業 舊頁面', path: '/staff-asset', title: '個人資產設備盤點', component: () => import('./views/StaffAsset.vue') },
  { path: '/assset-inventory-admin', title: '資產盤點管理作業', component: () => import('./views/AssetInventoryAdmin.vue') },
  { path: '/assset-staff-confirm', title: '員工個人資產盤點確認', component: () => import('./views/StaffAssetConfirm.vue') },
  { path: '/it-request-page', title: '資訊需求單管理頁面', component: () => import('./views/ITRequestPage.vue') },
  { path: '/assset-scrapped-query', title: '已報廢資產查詢', component: () => import('./views/AssetScrappedQuery.vue') },
  { path: '/budget-workbench', title: '日預算編製、匯入與審核', component: () => import('./views/BudgetWorkbench.vue') },
  { path: '/budget-except-counter', title: '例外專櫃管理', component: () => import('./views/BudgetExceptCounter.vue') },
  { path: '/budget-param-config', title: '預算通知郵件參數設定', component: () => import('./views/BudgetParamConfig.vue') },
  { path: '/campaign-set-admin', title: '活動設定管理', component: () => import('./views/CampaignSetAdmin.vue') },
  { path: '/campaign-redeem-page', title: '活動兌換作業與紀錄查詢', component: () => import('./views/CampaignRedeemPage.vue') },
  { path: '/campaign-statistics', title: '活動兌換統計報表', component: () => import('./views/CampaignStatistics.vue') },
  { path: '/cardPointSet-admin', title: '卡片點數規則設定頁面', component: () => import('./views/CardPointSetAdmin.vue') },
  { path: '/catch-analytics', title: '商品、會員與消費分析', component: () => import('./views/CatchAnalyticsView.vue') },
  { path: '/catch-contract-dept', title: '部門、櫃位與合約查詢', component: () => import('./views/CatchContractDeptView.vue') },
  { path: '/coupon-manage', title: '票券管理與查詢頁面', component: () => import('./views/CouponManagePage.vue') },
  { path: '/door-control-unlimit', title: '門禁不受限名單管理', component: () => import('./views/DoorControlUnlimitPage.vue') },
  { path: '/employee-directory', title: '員工資料查詢與人事明細', component: () => import('./views/EmployeeDirectoryPage.vue') },
  { path: '/invoice-process', title: '發票與點數補登作業', component: () => import('./views/InvoiceProcessPage.vue') },
  // { path: '/it-request-page', title: '資訊需求單管理頁面', component: () => import('./views/ITRequestPage.vue') },
  { path: '/line-report-page', title: '交易筆數與客單價報表', component: () => import('./views/LineReportPage.vue') },
  { path: '/login-page', title: '登入與登出頁面', component: () => import('./views/LoginPage.vue') },
  { path: '/member-page', title: '會員與點數管理頁面', component: () => import('./views/MemberPage.vue') },
  { path: '/MKTRequest-page', title: '行銷需求申請、簽核與信箱設定', component: () => import('./views/MKTRequestPage.vue') },
  { path: '/parking-page', title: '停車折抵與月租車管理', component: () => import('./views/ParkingPage.vue') },
  { path: '/parking-report-page', title: '停車折抵報表與明細查詢', component: () => import('./views/ParkingReportPage.vue') },
  { path: '/pos-report-page', title: 'POS 交易報表與員工資料查詢', component: () => import('./views/PosReportPage.vue') },
  { path: '/punch-report-page', title: '打卡異常與加班報表', component: () => import('./views/PunchReportPage.vue') },
  { path: '/reading-space-page', title: '閱讀空間管理與報表', component: () => import('./views/ReadingSpacePage.vue') },
  { path: '/report-catch-page', title: '報表 Excel 匯出與下載', component: () => import('./views/ReportPage.vue') },
  { path: '/report-page', title: '報表產出與下載', component: () => import('./views/AssetScrappedQuery.vue') },
  { path: '/SBReport-page', title: '接駁車統計與搭乘會員', component: () => import('./views/SBReportPage.vue') },
  { path: '/TSProcess-page-query', title: '補登集點與電商交易', component: () => import('./views/TSProcessPage.vue') },
  //dc-
  { path: '/beyond-asset', title: '資訊設備換機歷史', component: () => import('./views/BeyondAsset.vue') },
  { path: '/beyond-asset-it', title: '弱電網路設備換機歷史', component: () => import('./views/BeyondAssetIT.vue') },


  //12-16
  { group: 'Report APP', path: '/app-report2', title: 'AppReport 報表系統', component: () => import('./views/AppCounterDashboard.vue') },
  { path: '/assetDashboard', title: 'Asset 資產盤點系統', component: () => import('./views/AssetDashboard.vue') },
  { path: '/budgetDashboard', title: 'Budget 預算管理系統', component: () => import('./views/BudgetDashboard.vue') },
  //12-17
  { path: '/campaignDashboard', title: 'Campaign 活動管理系統', component: () => import('./views/CampaignDashboard.vue') },
  { path: '/campaignDashboard', title: 'Campaign 活動管理系統', component: () => import('./views/CampaignDashboard.vue') },



  //01-
  { group: 'Revenue 收益分析', path: '/sale', title: '銷售綜合分析', page: 'sale' },
  { path: '/mail', title: '樓層／業務／部門日報', page: 'mail' },
  { path: '/Revenue - ', title: '櫃位銷售分析', page: 'counter' },
  { path: '/more', title: '記錄／毛利／年度分析', page: 'more' },
  { path: '/BIMailReportCentry', title: '影城派報報表產生', component: () => import('./views/BIMailReportCentryPage.vue') },
  { path: '/BIMailReportPage', title: '派報業績分析', component: () => import('./views/BIMailReportPage.vue') },
  { path: '/BIMailReportCentry', title: '影城派報報表產生', component: () => import('./views/BIMailReportCentryPage.vue') },
  { path: '/BIReportPage', title: '營業業績報表產生與下載', component: () => import('./views/BIReportPage.vue') },
  { group: 'Revenue 資料維護', path: '/check', title: '資料檢核', component: () => import('./views/DataCheck.vue') },
  { path: '/budget', title: '預算與業績維護', component: () => import('./views/Budget.vue') },
  { path: '/contrast', title: '對比日期設定', component: () => import('./views/Contrast.vue') },
  { path: '/mailset', title: '郵件設定', component: () => import('./views/MailSet.vue') },
  { path: '/BIRevenueAnalysisPage', title: 'BI 營收與同期對比分析', component: () => import('./views/BIRevenueAnalysisPage.vue') },
  { path: '/budgetManagementPage', title: '預算與業績異動管理', component: () => import('./views/BudgetManagementPage.vue') },
  
  //01-
  { group: 'Surrounding 周邊管理', path: '/surrounding', title: '點數作業與排除專櫃', component: () => import('./views/BonusPointPage.vue') },
  { path: '/hiefPayManagementPage', title: 'ChiefPay 贈獎與兌換', component: () => import('./views/HiefPayManagementPage.vue') },
  { path: '/cardTypePage', title: '會員卡別查詢', component: () => import('./views/CardTypePage.vue') },
  { path: '/counterManagementPage', title: '專櫃查詢與排除專櫃', component: () => import('./views/CounterManagementPage.vue') },
  { path: '/couponManagementPage', title: '優惠券狀態、紀錄與券別', component: () => import('./views/CouponManagementPage.vue') },
  { path: '/doorControlPage', title: '門禁刷卡進場模擬與查詢', component: () => import('./views/DoorControlPage.vue') },
  { path: '/vipRoomControlPage', title: 'VIP 室購買、進出與退費', component: () => import('./views/VipRoomControlPage.vue') },
  { path: '/ecInvoicePage', title: 'EC 發票字軌查詢', component: () => import('./views/EcInvoicePage.vue') },
  { path: '/ecMemberManagementPage', title: 'EC 會員與點數作業管理', component: () => import('./views/EcMemberManagementPage.vue') },
  { path: '/mfVerifyPage', title: '財政部載具與台新回拋驗證', component: () => import('./views/MfVerifyPage.vue') },
  { path: '/redeemRulePage', title: 'EC 折抵規則查詢', component: () => import('./views/RedeemRulePage.vue') },
  { path: '/erpManagementPage', title: 'ERP 點數、優惠券與發票', component: () => import('./views/ErpManagementPage.vue') },
  { path: '/exchangeSettingPage', title: '查詢點數兌換主檔（LPQ_FILE）與排除兌換明細子檔（lprFile LPR_FILE）', component: () => import('./views/ExchangeSettingPage.vue') },
  { path: '/invoiceManagementPage', title: '發票管理', component: () => import('./views/InvoiceManagementPage.vue') },
  { path: '/memberManagementPage', title: '會員管理', component: () => import('./views/MemberManagementPage.vue') },
  { path: '/posOperationsPage', title: 'POS 及 行動支付', component: () => import('./views/PosOperationsPage.vue') },
  { path: '/pos2OperationsPage', title: 'POS2 及 行動支付', component: () => import('./views/Pos2OperationsPage.vue') },
  { path: '/parkingOperationsPage', title: 'PSS 停車與會員', component: () => import('./views/ParkingOperationsPage.vue') },
  { path: '/sposOperationsPage', title: 'SPOS', component: () => import('./views/SposOperationsPage.vue') },
  { path: '/tsPaymentConsolePage', title: '訂位', component: () => import('./views/TsPaymentConsolePage.vue') },





  //12-15
  { group: 'Yahoo 第三方', path: '/yahoo', title: '高階會員報表', component: () => import('./views/BossMemberReportPage.vue') },
  { path: '/chickenSalePage', title: 'Chicken 銷售資料管理', component: () => import('./views/ChickenSalePage.vue') },
  { path: '/financeReportPage', title: 'Finance 財務管理', component: () => import('./views/FinanceReportPage.vue') }, 
  { path: '/keyinSalePage', title: 'Keyin 鍵入銷售資料管理', component: () => import('./views/KeyinSalePage.vue') },
  { path: '/mallCategoryPage', title: 'MallCategory 商城類別管理', component: () => import('./views/MallCategoryPage.vue') },
  { path: '/nameBasePage', title: 'NameBase 名字與身分資料管理', component: () => import('./views/NameBasePage.vue') },
  { path: '/orderPage', title: 'Order 訂單管理', component: () => import('./views/OrderPage.vue') },
  //12-21
  { path: '/POSUpgradePage', title: 'POS 系統版更管理', component: () => import('./views/POSUpgradePage.vue') },
  { path: '/productDashboard', title: 'Product 產品管理', component: () => import('./views/ProductDashboard.vue') },
  { path: '/productUploadDashboard', title: 'ProductUpload 產品上傳與價格管理', component: () => import('./views/ProductUploadDashboard.vue') },
  { path: '/yahooReportDashboard', title: 'Report 報表與檔案下載', component: () => import('./views/YahooReportDashboard.vue') },
  { path: '/returnManagementDashboard', title: 'Return 退貨管理', component: () => import('./views/ReturnManagementDashboard.vue') },
  { path: '/storeCategoryDashboard', title: 'StoreCategory 商店類別管理', component: () => import('./views/StoreCategoryDashboard.vue') },
  { path: '/storePaymentDashboard', title: 'StorePayment 商店付款方式管理', component: () => import('./views/StorePaymentDashboard.vue') },
  { path: '/storeShippingDashboard', title: ' StoreShipping 商店出貨與物流方式管理', component: () => import('./views/StoreShippingDashboard.vue') },
  { path: '/supplierDashboard', title: 'Supplier 供應商管理', component: () => import('./views/SupplierDashboard.vue') },
  { path: '/sushiSaleDashboard', title: 'Sushi 壽司銷售與上傳管理', component: () => import('./views/SushiSaleDashboard.vue') },
  { path: '/theaterSaleDashboard', title: 'Theater 影城銷售與上傳管理', component: () => import('./views/TheaterSaleDashboard.vue') },
  { path: '/uniqloSaleDashboard', title: ' Uniqlo 銷售與上傳管理', component: () => import('./views/UniqloSaleDashboard.vue') },
  { path: '/webSignDashboard', title: 'WebSign 網頁簽到管理', component: () => import('./views/WebSignDashboard.vue') },
  { path: '/beyond-asset', title: '資訊設備換機歷史', component: () => import('./views/BeyondAsset.vue') },
  { path: '/beyond-asset-it', title: '弱電網路設備換機歷史', component: () => import('./views/BeyondAssetIT.vue') }


]

/** 將 menus 轉為可供側邊欄收合的群組樹狀結構 */
export const menuGroups = menus.reduce((acc, item) => {
  if (item.group) {
    acc.push({
      group: item.group,
      collapsed: true, // 預設收起（若習慣用 open 欄位可改為 open: false）
      children: [item]
    })
  } else if (acc.length > 0 && acc[acc.length - 1].group) {
    acc[acc.length - 1].children.push(item)
  } else {
    acc.push(item)
  }
  return acc
}, [])

const analysis = () => import('./views/AnalysisView.vue')

export default createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/login', component: () => import('./views/Login.vue'), meta: { title: '登入', noLayout: true } },
    ...menus.map((m) => ({
      path: m.path,
      component: m.component || analysis,
      meta: { title: m.title, page: m.page }
    }))
  ]
})