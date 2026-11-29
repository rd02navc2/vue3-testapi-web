import axios from 'axios'

export const API_BASE = import.meta.env.VITE_API_BASE || '/Revenue/rest'

const http = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // 後端以 HttpSession 取得登入者
  timeout: 120000
})

// 文件規範：Success === 'N' 表示失敗，並附 ErrorMessage
http.interceptors.response.use(
  (res) => {
    const d = res.data
    if (d && typeof d === 'object' && d.Success === 'N') {
      return Promise.reject(new Error(d.ErrorMessage || '處理失敗'))
    }
    return d
  },
  (err) => {
    const d = err.response?.data
    err.message = (d && (d.ErrorMessage || d.message)) || err.message
    return Promise.reject(err)
  }
)

/** 移除空值，避免送出空字串參數 */
const clean = (o = {}) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null))

export const get = (url, params) => http.get(url, { params: clean(params) })
export const postJson = (url, data = {}) => http.post(url, data)

/** 報表下載網址（BIReport/download?filename=完整路徑） */
export const downloadUrl = (filename) =>
  `${API_BASE}/BIReport/download?filename=${encodeURIComponent(filename)}`

export default http
