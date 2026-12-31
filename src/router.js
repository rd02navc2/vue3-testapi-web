import { createRouter, createWebHashHistory } from 'vue-router'

/** group 僅用於側邊選單分組標題 */
export const menus = [
  { path: '/', title: '首頁', component: () => import('./views/Home.vue') },
  //dc-
  // { path: '/beyond-asset', title: '資訊設備換機歷史', component: () => import('./views/BeyondAsset.vue') },
  // { path: '/beyond-asset-it', title: '弱電網路設備換機歷史', component: () => import('./views/BeyondAssetIT.vue') },
  { group: 'Surrounding', path: '/surrounding', title: '門禁系統', component: () => import('./views/DoorControlDashboardSurrounding.vue') },
  { path: '/vipRoomControlDashboard', title: '門禁系統 - VIP室 ', component: () => import('./views/VipRoomControlDashboard.vue') },
  { path: '/posDashboard', title: 'POS 查詢與發票', component: () => import('./views/PosDashboard.vue') },
  { path: '/mobilePayDashboard', title: 'POS 行動支付', component: () => import('./views/MobilePayDashboard.vue') },
  { path: '/readingSpacePrivilegeDashboard', title: 'POS / POS2 讀書空間與 POS 權益', component: () => import('./views/ReadingSpacePrivilegeDashboard.vue') },
  { path: '/pos2MasterDashboard', title: 'POS2／SPOS 基礎資料', component: () => import('./views/Pos2MasterDashboard.vue') },
  { path: '/pos2PaymentDashboard', title: 'POS2／SPOS 交易與行動支付', component: () => import('./views/Pos2PaymentDashboard.vue') },
  { path: '/appMasterDashboard', title: 'APP 基礎資料與贈品券', component: () => import('./views/AppMasterDashboard.vue') },
  { path: '/memberDashboardSurrounding', title: 'APP 會員', component: () => import('./views/MemberDashboardSurrounding.vue') },
  { path: '/bonusPointDashboard', title: 'Bonus 紅利 ', component: () => import('./views/BonusPointDashboard.vue') },
  { path: '/hiefPayDashboard', title: 'HiefPay / ChiefPay ', component: () => import('./views/HiefPayDashboard.vue') },
  { path: '/parkingDashboardSurrounding', title: '停車折抵（pss）', component: () => import('./views/ParkingDashboardSurrounding.vue') },
  { path: '/ecDashboard', title: '電商會員（ec）', component: () => import('./views/EcDashboard.vue') },
  { path: '/tsDashboard', title: '台新金流（OOA／PayPlus／TSPG／NCCC）', component: () => import('./views/TsDashboard.vue') },
  { path: '/erpDashboard', title: 'ERP 介接與訊息推播', component: () => import('./views/ErpDashboard.vue') },
  { path: '/talkDashboard', title: 'Talk 對話系統', component: () => import('./views/TalkDashboard.vue') },
  //12-30
  { group: 'Permission', path: '/Permission', title: 'BI 業績快報與派報 Bi4Sales／BiMailBy001／CentryMailBy', component: () => import('./views/PermissionMailDashboard.vue') },
  { path: '/permissionBiSyncDashboard', title: 'BI 日業績分析彙整 SyncBICounter／SyncBIDept／SyncBIFloor／SyncBISales', component: () => import('./views/PermissionBiSyncDashboard.vue') },
  { path: '/permissionSyncDashboard', title: '會員與基礎資料同步 SyncMember／SyncFtpTSMember／SyncAppCounter／SyncSBD／SyncTSPoint', component: () => import('./views/PermissionSyncDashboard.vue') },
  { path: '/yahooSyncDashboard', title: ' Yahoo 購物中心同步 SyncMain2Yahoo／CompYahooProduct／SyncYahoo*', component: () => import('./views/YahooSyncDashboard.vue') },
  { path: '/marketplaceSyncDashboard', title: 'Momo／PChome／樂天同步 SyncMomo*／SyncPChome*／SyncRakuten*', component: () => import('./views/MarketplaceSyncDashboard.vue') },
  { path: '/permissionOpsDashboard', title: '內部通知與系統作業 CheckBudgetDone／InformAsset／MailTask／SyncAD／BroadcastOff', component: () => import('./views/PermissionOpsDashboard.vue') },
  //12-30
  { group: 'Revenue', path: '/Revenue', title: 'BI 銷售與毛利分析系統', component: () => import('./views/BiDashboard.vue') },
  { path: '/biCheckDashboard', title: 'BICheck 銷售與櫃位資料檢核系統', component: () => import('./views/BiCheckDashboard.vue') },
  { path: '/biMailDashboard', title: 'BIMail / BIMailCentry / BIMailReport 郵件系統', component: () => import('./views/BiMailDashboard.vue') },
  //12-31
  { path: '/biReportDashboard', title: 'BIReport 報表 Excel 匯出與下載系統', component: () => import('./views/BIReportDashboard.vue') },
  { path: '/biSetDashboard', title: 'BISet 業務對比日期設定系統', component: () => import('./views/BISetDashboard.vue') },
  { path: '/budgetDashboardRevenue', title: 'Budget 預算與業績維護系統', component: () => import('./views/BudgetDashboardRevenue.vue') },






  //12-16
  { group: 'Report APP', path: '/app-report2', title: 'AppReport 報表系統', component: () => import('./views/AppCounterDashboard.vue') },
  { path: '/assetDashboard', title: 'Asset 資產盤點系統', component: () => import('./views/AssetDashboard.vue') },
  { path: '/budgetDashboard', title: 'Budget 預算管理系統', component: () => import('./views/BudgetDashboard.vue') },
  { path: '/campaignDashboard', title: 'Campaign 活動管理系統', component: () => import('./views/CampaignDashboard.vue') },
  { path: '/cardDashboard', title: 'Card 卡片點數設定系統', component: () => import('./views/CardDashboard.vue') },
  { path: '/catchDashboard', title: 'Catch 資訊擷取與查詢系統', component: () => import('./views/CatchDashboard.vue') },
  { path: '/couponDashboard', title: 'Coupon 優惠券管理系統', component: () => import('./views/CouponDashboard.vue') },
  { path: '/doorControlDashboard', title: 'DoorControl 門禁管制系統', component: () => import('./views/DoorControlDashboard.vue') },
  { path: '/employeeDashboard', title: 'Employee 員工資料管理系統', component: () => import('./views/EmployeeDashboard.vue') },
  { path: '/invoiceProcessDashboard', title: 'InvoiceProcess 發票處理系統', component: () => import('./views/InvoiceProcessDashboard.vue') },
  { path: '/invoiceReportDashboard', title: 'InvoiceReport 發票報表系統', component: () => import('./views/InvoiceReportDashboard.vue') },
  { path: '/iTRequestDashboard', title: 'ITRequest 資訊需求系統', component: () => import('./views/ITRequestDashboard.vue') },
  { path: '/lineReportDashboard', title: 'LineReport Line 報表系統', component: () => import('./views/LineReportDashboard.vue') },
  { path: '/memberDashboard.vue', title: 'Member 會員管理系統', component: () => import('./views/MemberDashboard.vue') },
  { path: '/mKTRequestDashboard', title: 'MKTRequest 行銷需求管理系統', component: () => import('./views/MKTRequestDashboard.vue') },
  { path: '/parkingDashboard', title: 'Parking 停車管理系統', component: () => import('./views/ParkingDashboard.vue') },
  { path: '/parkingReportDashboard', title: 'ParkingReport 停車報表管理系統', component: () => import('./views/ParkingReportDashboard.vue') },
  { path: '/posReportDashboard', title: 'PosReport POS 報表管理系統', component: () => import('./views/PosReportDashboard.vue') },
  { path: '/punchReportDashboard', title: 'PunchReport 打卡報表管理系統', component: () => import('./views/PunchReportDashboard.vue') },
  { path: '/readingSpaceDashboard', title: 'ReadingSpace 閱讀空間管理系統', component: () => import('./views/ReadingSpaceDashboard.vue') },
  { path: '/reportDashboard', title: 'Report 報表與檔案下載管理系統', component: () => import('./views/ReportDashboard.vue') },
  { path: '/reportCatchDashboard', title: 'ReportCatch 擷取報表管理系統', component: () => import('./views/ReportCatchDashboard.vue') },
  { path: '/tSProcessReportDashboard.vue', title: 'TSProcess / Report 處理程序與電商管理系統', component: () => import('./views/TSProcessReportDashboard.vue') },
  { path: '/VipRoomDashboard', title: 'VipRoom 貴賓室管理系統', component: () => import('./views/VipRoomDashboard.vue') },
  { path: '/webSignDashboardReport', title: 'WebSign 線上簽到退管理系統', component: () => import('./views/WebSignDashboardReport.vue') },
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
  { path: '/shippingDashboard', title: 'Shipping 出貨與物流管理', component: () => import('./views/ShippingDashboard.vue') },
  //12-30
  { path: '/storeCategoryDashboard', title: 'StoreCategory 商店類別管理', component: () => import('./views/StoreCategoryDashboard.vue') },
  { path: '/storePaymentDashboard', title: 'StorePayment 商店付款方式管理', component: () => import('./views/StorePaymentDashboard.vue') },
  { path: '/storeShippingDashboard', title: ' StoreShipping 商店出貨與物流方式管理', component: () => import('./views/StoreShippingDashboard.vue') },
  { path: '/supplierDashboard', title: 'Supplier 供應商管理', component: () => import('./views/SupplierDashboard.vue') },
  { path: '/sushiSaleDashboard', title: 'Sushi 壽司銷售與上傳管理', component: () => import('./views/SushiSaleDashboard.vue') },
  { path: '/theaterSaleDashboard', title: 'Theater 影城銷售與上傳管理', component: () => import('./views/TheaterSaleDashboard.vue') },
  { path: '/uniqloSaleDashboard', title: ' Uniqlo 銷售與上傳管理', component: () => import('./views/UniqloSaleDashboard.vue') },
  { path: '/webSignDashboard', title: 'WebSign 網頁簽到管理', component: () => import('./views/WebSignDashboard.vue') },
  { path: '/beyond-asset', title: '資訊設備換機歷史', component: () => import('./views/BeyondAsset.vue') },
  { path: '/beyond-asset-it', title: '弱電網路設備換機歷史', component: () => import('./views/BeyondAssetIT.vue') },







  { path: '/campaignDashboard', title: 'Campaign 活動管理系統', component: () => import('./views/CampaignDashboard.vue') }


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