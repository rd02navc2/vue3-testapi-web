import { createRouter, createWebHashHistory } from 'vue-router'

/** group 僅用於側邊選單分組標題 */
export const menus = [
  { path: '/', title: '首頁', component: () => import('./views/Home.vue') },
  { group: 'Report - APP', path: '/app-report', title: 'app 報表測試頁面', component: () => import('./views/AppReport.vue') },
  { group: 'Report - 資產作業', path: '/staff-asset', title: '個人資產設備盤點', component: () => import('./views/StaffAsset.vue') },
  { path: '/beyond-asset', title: '資訊設備換機歷史', component: () => import('./views/BeyondAsset.vue') },
  { group: 'Revenue - 收益分析', path: '/sale', title: '銷售綜合分析', page: 'sale' },
  { path: '/Revenue - mail', title: '樓層／業務／部門日報', page: 'mail' },
  { path: '/Revenue - ', title: '櫃位銷售分析', page: 'counter' },
  { path: '/Revenue - more', title: '記錄／毛利／年度分析', page: 'more' },
  { group: 'Revenue - 資料維護', path: '/check', title: '資料檢核', component: () => import('./views/DataCheck.vue') },
  { path: '/Revenue - budget', title: '預算與業績維護', component: () => import('./views/Budget.vue') },
  { path: '/Revenue - contrast', title: '對比日期設定', component: () => import('./views/Contrast.vue') },
  { path: '/Revenue - mailset', title: '郵件設定', component: () => import('./views/MailSet.vue') }
  
  
]

/** 將 menus 轉為可供側邊欄收合的群組樹狀結構 */
export const menuGroups = menus.reduce((acc, item) => {
  if (item.group) {
    acc.push({
      group: item.group,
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