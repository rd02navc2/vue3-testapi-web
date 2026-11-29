import axios from 'axios'
import { ElMessage } from 'element-plus'

/** Report 後端專用 axios（與 Revenue 的 http.js 分開）：沿用原專案行為，直接回傳 res.data，由頁面判斷 Success */
export const REPORT_BASE = import.meta.env.VITE_REPORT_API_BASE || '/Report'

const http = axios.create({ baseURL: REPORT_BASE, withCredentials: true, timeout: 120000 })

http.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err.response?.status
    if (status === 401 || status === 403) {
      ElMessage.error('登入已逾時，請重新登入')
      if (!location.hash.includes('/login')) location.hash = '#/login'
    }
    return Promise.reject(err)
  }
)

/** application/x-www-form-urlencoded */
export function postForm(url, data = {}, config = {}) {
  const p = new URLSearchParams()
  Object.entries(data).forEach(([k, v]) => p.append(k, v ?? ''))
  return http.post(url, p, config)
}

/** 檔案下載網址（原 Report/download） */
export const downloadUrl = (filename) => `${REPORT_BASE}/rest/Report/download?filename=${encodeURIComponent(filename)}`

export default http
