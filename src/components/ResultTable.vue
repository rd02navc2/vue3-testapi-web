<template>
  <el-table
    v-loading="loading"
    :data="rows"
    border
    stripe
    :show-summary="hasTotals"
    :summary-method="summary"
    empty-text="無資料"
    max-height="560"
  >
    <el-table-column
      v-for="c in cols"
      :key="c"
      :prop="c"
      :label="labels[c] || c"
      :align="numeric[c] ? 'right' : 'left'"
      min-width="110"
      show-overflow-tooltip
    >
      <template #default="{ row }">
        <span :class="cls(c, row[c])">{{ fmtCell(c, row[c]) }}</span>
      </template>
    </el-table-column>
    <slot />
  </el-table>
</template>

<script setup>
import { computed } from 'vue'
import { fmtCell, isGrowth } from '@/utils/format'

const props = defineProps({
  rows: { type: Array, default: () => [] },
  totals: { type: Object, default: () => ({}) }, // 後端 Tot_ 開頭合計欄位
  loading: Boolean,
  columns: { type: Array, default: null }, // 指定欄位順序；未指定則依第一筆資料自動產生
  labels: { type: Object, default: () => ({}) },
  hide: { type: Array, default: () => [] }
})

const cols = computed(() => {
  const base = props.columns || Object.keys(props.rows[0] || {})
  return base.filter((k) => !props.hide.includes(k) && !/^Tot_/.test(k))
})
const numeric = computed(() => {
  const r = props.rows[0] || {}
  return Object.fromEntries(cols.value.map((k) => [k, r[k] !== '' && r[k] != null && !Number.isNaN(Number(r[k]))]))
})
const totalKeys = computed(() => Object.keys(props.totals || {}).filter((k) => /^Tot_/.test(k)))
const hasTotals = computed(() => totalKeys.value.length > 0 && props.rows.length > 0)

const cls = (k, v) => (isGrowth(k) && v !== '' && v != null && !Number.isNaN(Number(v)) ? (Number(v) >= 0 ? 'pos' : 'neg') : '')

function summary({ columns }) {
  return columns.map((col, i) => {
    if (i === 0) return '合計'
    const tv = props.totals['Tot_' + col.property]
    return tv === undefined ? '' : fmtCell(col.property, tv)
  })
}
</script>
