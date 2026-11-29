export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const getCookie = (n) => {
  const v = document.cookie.split('; ').find((r) => r.startsWith(n + '='))?.split('=')[1]
  return v ? decodeURIComponent(v) : ''
}
