<template>
  <router-view v-if="route.meta.noLayout" />
  <div v-else class="shell">
    <aside class="side">
      <div class="brand">API測試用</div>
      <template v-for="m in menus" :key="m.path">
        <div v-if="m.group" class="group">{{ m.group }}</div>
        <router-link :to="m.path" class="item" active-class="on">{{ m.title }}</router-link>
      </template>
    </aside>

    <main class="main">
      <div class="topbar">
        <div class="tabs">
          <div v-for="t in tabs" :key="t.path" class="tab" :class="{ on: t.path === route.path }" @click="go(t)">
            <span>{{ t.title }}</span>
            <span v-if="tabs.length > 1" class="x" title="關閉" @click.stop="close(t)">×</span>
          </div>
        </div>
        <div class="user">登入者：{{ user }}</div>
      </div>
      <div class="panes">
        <!-- 每個已開啟的頁籤各自保留狀態，以 v-show 切換 -->
        <TabPane v-for="t in tabs" :key="t.path" v-show="t.path === route.path" :path="t.fullPath" />
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { menus } from './router'
import { getCookie } from './utils'
import TabPane from './components/TabPane.vue'

const route = useRoute()
const router = useRouter()
const user = getCookie('COOKIE_LOGIN_USERNAME') || '—'
const tabs = ref([])

watch(
  () => route.fullPath,
  () => {
    if (route.meta.noLayout || !route.matched.length) return
    if (!tabs.value.some((t) => t.path === route.path)) {
      tabs.value.push({ path: route.path, fullPath: route.fullPath, title: route.meta.title })
    }
  },
  { immediate: true }
)

const go = (t) => router.push(t.fullPath)
function close(t) {
  const i = tabs.value.findIndex((x) => x.path === t.path)
  tabs.value.splice(i, 1)
  if (t.path === route.path) go(tabs.value[i - 1] || tabs.value[i] || { fullPath: '/' })
}
</script>

<style scoped>
.shell { display: flex; height: 100%; }
.side { width: 230px; background: var(--c-primary-dark); color: #d7e6e1; flex-shrink: 0; overflow-y: auto; }
.brand { padding: 22px 20px; font-size: 18px; font-weight: 700; color: #fff; border-bottom: 1px solid rgba(255, 255, 255, .12); }
.group { padding: 14px 22px 6px; font-size: 12px; color: #8fb3a8; letter-spacing: 1px; }
.item { display: block; padding: 12px 22px; color: #d7e6e1; text-decoration: none; border-left: 4px solid transparent; }
.item:hover { background: rgba(255, 255, 255, .06); }
.item.on { background: #1f7a66; color: #fff; border-left-color: #f0a73a; }
.main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.topbar { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; background: #fff; border-bottom: 1px solid #dde3ea; padding: 8px 16px 0; }
.tabs { display: flex; gap: 4px; overflow-x: auto; }
.tab { display: flex; align-items: center; gap: 8px; padding: 8px 14px; font-size: 13px; cursor: pointer; white-space: nowrap; border: 1px solid transparent; border-bottom: none; border-radius: 6px 6px 0 0; color: #556; }
.tab:hover { background: #f3f6f9; }
.tab.on { background: var(--c-bg); border-color: #dde3ea; color: var(--c-primary); font-weight: 600; }
.x { font-size: 15px; line-height: 1; color: #99a; }
.x:hover { color: #c9372c; }
.user { color: #667; font-size: 13px; padding-bottom: 8px; white-space: nowrap; }
.panes { flex: 1; min-height: 0; padding: 16px 20px; overflow: hidden; }
@media (max-width: 900px) { .side { width: 160px; } .kpis { grid-template-columns: 1fr 1fr; } }
</style>
