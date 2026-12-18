import { createRouter, createWebHashHistory } from 'vue-router'

/** group 僅用於側邊選單分組標題 */
export const menus = [
  { path: '/', title: '首頁', component: () => import('./views/Home.vue') },
  //dc-
  // { path: '/beyond-asset', title: '資訊設備換機歷史', component: () => import('./views/BeyondAsset.vue') },
  // { path: '/beyond-asset-it', title: '弱電網路設備換機歷史', component: () => import('./views/BeyondAssetIT.vue') },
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
  { path: '/beyond-asset-it', title: '弱電網路設備換機歷史', component: () => import('./views/BeyondAssetIT.vue') },

  //dc-

  //12-16
  { group: 'Report APP', path: '/app-report2', title: 'AppReport 報表系統', component: () => import('./views/AppCounterDashboard.vue') },
  { path: '/assetDashboard', title: 'Asset 資產盤點系統', component: () => import('./views/AssetDashboard.vue') },
  { path: '/budgetDashboard', title: 'Budget 預算管理系統', component: () => import('./views/BudgetDashboard.vue') },
  //12-17
  { path: '/campaignDashboard', title: 'Campaign 活動管理系統', component: () => import('./views/CampaignDashboard.vue') },
  { path: '/cardDashboard', title: 'Card 卡片點數設定系統', component: () => import('./views/CardDashboard.vue') },
  { path: '/catchDashboard', title: 'Catch 資訊擷取與查詢系統', component: () => import('./views/CatchDashboard.vue') },
  { path: '/couponDashboard', title: 'Coupon 優惠券管理系統', component: () => import('./views/CouponDashboard.vue') },
  { path: '/doorControlDashboard', title: 'DoorControl 門禁管制系統', component: () => import('./views/DoorControlDashboard.vue') },
  { path: '/employeeDashboard', title: 'Employee 員工資料管理系統', component: () => import('./views/EmployeeDashboard.vue') },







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