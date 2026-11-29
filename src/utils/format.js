export const pad = (n) => String(n).padStart(2, '0')
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return ymd(d) }
/** 去年同日（對比日預設值） */
export const lastYear = (s) => { const [y, m, d] = s.split('-'); return `${Number(y) - 1}-${m}-${d}` }
export const WEEK = ['週日', '週一', '週二', '週三', '週四', '週五', '週六']
export const weekOf = (s) => (s ? WEEK[new Date(s + 'T00:00:00').getDay()] : '')

const PCT_RE = /growth|rate|reach|ratio|percent/i
export const isPct = (key) => PCT_RE.test(key)
export const isGrowth = (key) => /growth/i.test(key)

/** 依欄位名稱格式化：百分比欄位 2 位小數 + %，其餘數字加千分位 */
export function fmtCell(key, v) {
  if (v === null || v === undefined || v === '') return ''
  const n = Number(v)
  if (Number.isNaN(n) || typeof v === 'boolean') return String(v)
  if (isPct(key)) return (isGrowth(key) && n > 0 ? '+' : '') + n.toFixed(2) + '%'
  return Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

export const pick = (row, keys) => { for (const k of keys) if (row?.[k] != null) return row[k]; return '' }
