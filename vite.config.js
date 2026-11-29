import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [vue()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 5173,
      // 開發時由 Vite 代理到後端，避免 CORS；Session Cookie 走同源
      proxy: {
        '/Revenue': { target: env.VITE_PROXY_TARGET || 'http://192.168.5.70:8092', changeOrigin: true },
        // 原報表管理系統（個人資產盤點、換機歷史儀表板）
        '/Report': { target: env.VITE_REPORT_PROXY_TARGET || 'http://192.168.5.70:8085', changeOrigin: true }
      }
    }
  }
})
