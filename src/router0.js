import { createRouter, createWebHashHistory } from 'vue-router'

/** group 僅用於側邊選單分組標題 */
export const menus = [
  { path: '/', title: '首頁', component: () => import('./views/Home.vue') },
  { group: '收益分析', path: '/sale', title: '銷售綜合分析', page: 'sale' },
  { path: '/sale2', title: '銷售綜合分析2', page: 'sale2' },
  { path: '/mail', title: '樓層／業務／部門日報', page: 'mail' },
  { path: '/counter', title: '櫃位銷售分析', page: 'counter' },
  { path: '/more', title: '記錄／毛利／年度分析', page: 'more' },
  { group: '資料維護', path: '/check', title: '資料檢核', component: () => import('./views/DataCheck.vue') },
  { path: '/budget', title: '預算與業績維護', component: () => import('./views/Budget.vue') },
  { path: '/contrast', title: '對比日期設定', component: () => import('./views/Contrast.vue') },
  { path: '/mailset', title: '郵件設定', component: () => import('./views/MailSet.vue') },
  { group: '資產作業', path: '/staff-asset', title: '個人資產設備盤點', component: () => import('./views/StaffAsset.vue') },
  { path: '/beyond-asset', title: '資訊設備換機歷史', component: () => import('./views/BeyondAsset.vue') },
  { group: 'APP', path: '/app-report', title: 'app 報表測試頁面', component: () => import('./views/AppReport.vue') },
  { path: '/beyond-asset', title: '資訊設備換機歷史', component: () => import('./views/BeyondAsset.vue') }

]

const analysis = () => import('./views/AnalysisView.vue')

export default createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/login', component: () => import('./views/Login.vue'), meta: { title: '登入', noLayout: true } },
    ...menus.map((m) => ({ path: m.path, component: m.component || analysis, meta: { title: m.title, page: m.page } }))
  ]
})
