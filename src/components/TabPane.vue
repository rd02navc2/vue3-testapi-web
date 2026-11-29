<template>
  <div class="pane"><component :is="comp" v-bind="attrs" /></div>
</template>

<script setup>
import { defineAsyncComponent, provide } from 'vue'
import { useRouter } from 'vue-router'

/**
 * 頁籤內容：以頁籤自己的路由解析元件，並 provide('tabRoute') 給 usePerm，
 * 因此切換頁籤時各頁狀態（查詢結果、已載入的資料）都會保留。
 */
const props = defineProps({ path: { type: String, required: true } })
const route = useRouter().resolve(props.path)
provide('tabRoute', route)

const raw = route.matched[0]?.components?.default
const comp = typeof raw === 'function' ? defineAsyncComponent(raw) : raw
const attrs = route.meta.page ? { page: route.meta.page } : {}
</script>

<style scoped>
.pane { height: 100%; overflow: auto; }
</style>
