import { inject } from 'vue'
import { useRoute } from 'vue-router'

/**
 * 權限旗標取自選單帶入的 query（canRead / canInsert / canSave / canDelete / canPrint = 'Y'）。
 * 頁籤中的頁面透過 provide('tabRoute') 取得「自己那一頁」的路由，而不是目前作用中的頁籤。
 * 網址沒有帶旗標時（例如直接開發測試）預設全部允許。
 */
export function usePerm() {
  const r = inject('tabRoute', null) || useRoute()
  const q = r.query || {}
  const has = (k) => (q[k] === undefined ? true : q[k] === 'Y')
  return {
    canRead: () => has('canRead'), canInsert: () => has('canInsert'), canSave: () => has('canSave'),
    canDelete: () => has('canDelete'), canPrint: () => has('canPrint')
  }
}
