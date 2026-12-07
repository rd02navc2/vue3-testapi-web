<template>
  <div class="beyond-asset">
    <header class="top">
      <div class="title-block">
        <div class="title-row">
          <span class="brand-mark">比漾</span>
          <h1>資訊設備換機歷史儀表板</h1>
        </div>
        <span class="sub">
          資料期間 {{ dataset.summary.dateRange[0] || '—' }} ~ {{ dataset.summary.dateRange[1] || '—' }}
           最後同步：{{ dataset.summary.lastCommitDate || '—' }}
           資料來源：<b>{{ dataSourceLabel }}</b>
        </span>
        <label class="auto-load no-print">
          <input type="checkbox" v-model="autoLoadDb"> 開啟頁面時自動載入資料庫最新資料
        </label>
      </div>
      <div class="actions no-print">
        <label class="btn ghost" for="gitLogFileInput">匯入 Git Log</label>
        <input
          id="gitLogFileInput"
          ref="fileInput"
          type="file"
          class="visually-hidden"
          accept=".txt,.log,.diff,text/plain"
          @change="onFileUpload"
        >
        <button class="btn ghost" :disabled="loadingDb" @click="loadFromDb()">
          {{ loadingDb ? '載入中…' : '從資料庫載入' }}
        </button>
        <button class="btn ghost" @click="downloadDatasetJSON">下載資料 (JSON)</button>
        <button class="btn primary" :disabled="exporting" @click="downloadExcel">
          {{ exporting ? '匯出中…' : '匯出 Excel 報表' }}
        </button>
      </div>
    </header>

    <div v-if="importStatus" class="import-toast no-print" :class="importStatus.type">
      <span>{{ importStatus.message }}</span>
      <button class="btn small" @click="importStatus = null">關閉</button>
    </div>

    <div v-if="exportDiff" class="diff-panel no-print">
      <div class="diff-head">
        <div>
          <b>與上一次匯出的機台差異</b>
          <span class="diff-sub">
            基準：上一次匯出（批次 #{{ exportDiff.baseBatchId }}，{{ exportDiff.baseExportedAt }}）
            <template v-if="exportDiff.baseDeleted">；該批次已在本次匯出時清除</template>
          </span>
        </div>
        <button class="btn small" @click="exportDiff = null">關閉</button>
      </div>

      <div v-if="exportDiff.duplicateKeys.length" class="diff-block dup">
        <div class="diff-title">
          本次資料有重複的機台（{{ exportDiff.duplicateKeys.length }} 台）：同一台出現多列，會讓機台筆數變多，但不是新機台
        </div>
        <div class="diff-chips">
          <span v-for="k in diffRows(exportDiff.duplicateKeys)" :key="k">{{ k }}</span>
        </div>
        <div v-if="diffMore(exportDiff.duplicateKeys)" class="diff-note">
          {{ diffMore(exportDiff.duplicateKeys) }}
        </div>
      </div>

      <div v-if="exportDiff.added.length" class="diff-block add">
        <div class="diff-title">新增機台（{{ exportDiff.added.length }} 台）：上一次匯出沒有、這次才出現</div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>分類</th><th>機號</th><th>型號描述</th><th>目前櫃號</th>
                <th>目前機號</th><th>目前狀態/櫃位</th><th>倉庫庫存</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="t in diffRows(exportDiff.added)" :key="t.groupKey">
                <td>{{ t.category }}</td>
                <td class="mono">{{ t.terminalId }}</td>
                <td>{{ t.assetDescription }}</td>
                <td>{{ t.counterNo }}</td>
                <td>{{ t.machineNo }}</td>
                <td>{{ t.assetStatus }}</td>
                <td>{{ t.warehouseStock ? '是' : '否' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="diffMore(exportDiff.added)" class="diff-note">{{ diffMore(exportDiff.added) }}</div>
      </div>

      <div v-if="exportDiff.removed.length" class="diff-block del">
        <div class="diff-title">消失的機台（{{ exportDiff.removed.length }} 台）：上一次匯出有、這次沒有</div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>分類</th><th>機號</th><th>型號描述</th>
                <th>目前櫃號</th><th>目前機號</th><th>目前狀態/櫃位</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="t in diffRows(exportDiff.removed)" :key="t.groupKey">
                <td>{{ t.category }}</td>
                <td class="mono">{{ t.terminalId }}</td>
                <td>{{ t.assetDescription }}</td>
                <td>{{ t.counterNo }}</td>
                <td>{{ t.machineNo }}</td>
                <td>{{ t.assetStatus }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="diffMore(exportDiff.removed)" class="diff-note">{{ diffMore(exportDiff.removed) }}</div>
      </div>

      <div v-if="exportDiff.changed.length" class="diff-block chg">
        <div class="diff-title">欄位有異動的機台（{{ exportDiff.changed.length }} 台）</div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr><th>分類</th><th>機號</th><th>異動內容（舊 → 新）</th></tr>
            </thead>
            <tbody>
              <tr v-for="c in diffRows(exportDiff.changed)" :key="c.groupKey">
                <td>{{ c.category }}</td>
                <td class="mono">{{ c.terminalId }}</td>
                <td class="diff-change">
                  <div v-for="f in c.fields" :key="f.field">
                    {{ f.field }}：<span class="old">{{ f.oldValue || '(空)' }}</span> → <span class="new">{{ f.newValue || '(空)' }}</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="diffMore(exportDiff.changed)" class="diff-note">{{ diffMore(exportDiff.changed) }}</div>
      </div>
    </div>

    <div v-if="importCheck" class="diff-panel no-print">
      <div class="diff-head">
        <div>
          <b>匯入資料檢查</b>
          <span class="diff-sub">匯入前 {{ importCheck.prevCount }} 台 → 匯入後 {{ importCheck.curCount }} 台</span>
        </div>
        <button class="btn small" @click="importCheck = null">關閉</button>
      </div>

      <div v-if="importCheck.anomalies.length" class="diff-block dup">
        <div class="diff-title">
          匯入後新出現的機號格式異常（{{ importCheck.anomalies.length }} 台）：機號與同分類多數的格式不同，疑似打錯，會讓機台多算一台
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr><th>分類</th><th>機號</th><th>問題</th><th>疑似應為</th><th>狀態</th><th>檔案路徑</th></tr>
            </thead>
            <tbody>
              <tr v-for="a in diffRows(importCheck.anomalies)" :key="a.groupKey">
                <td>{{ a.category }}</td>
                <td class="mono"><b>{{ a.terminalId }}</b></td>
                <td>{{ a.issues.join('；') }}</td>
                <td>
                  <div v-for="sg in a.suggestions" :key="sg.id">
                    <span class="mono">{{ sg.id }}</span>
                    <span class="diff-sub">{{ sg.exists ? '（已存在，可能是重複建檔）' : '（目前沒有此機號）' }}</span>
                  </div>
                  <span v-if="!a.suggestions.length">—</span>
                </td>
                <td>{{ a.warehouseStock ? '倉庫庫存' : (a.assetStatus || '—') }}</td>
                <td class="mono" style="font-size:11.5px;">terminals/{{ a.terminalId }}.json</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-if="importCheck.added.length" class="diff-block add">
        <div class="diff-title">新增機台（{{ importCheck.added.length }} 台）：匯入前沒有、匯入後才出現</div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>分類</th><th>機號</th><th>型號描述</th><th>狀態</th></tr></thead>
            <tbody>
              <tr v-for="t in diffRows(importCheck.added)" :key="t.groupKey || t.terminalId">
                <td>{{ t.category }}</td>
                <td class="mono">{{ t.terminalId }}</td>
                <td>{{ t.assetDescription || '—' }}</td>
                <td>{{ t.warehouseStock ? '倉庫庫存' : (t.assetStatus || '—') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="diffMore(importCheck.added)" class="diff-note">{{ diffMore(importCheck.added) }}</div>
      </div>

      <div v-if="importCheck.removed.length" class="diff-block del">
        <div class="diff-title">消失的機台（{{ importCheck.removed.length }} 台）：匯入前有、匯入後沒有</div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>分類</th><th>機號</th><th>型號描述</th><th>狀態</th></tr></thead>
            <tbody>
              <tr v-for="t in diffRows(importCheck.removed)" :key="t.groupKey || t.terminalId">
                <td>{{ t.category }}</td>
                <td class="mono">{{ t.terminalId }}</td>
                <td>{{ t.assetDescription || '—' }}</td>
                <td>{{ t.warehouseStock ? '倉庫庫存' : (t.assetStatus || '—') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="diffMore(importCheck.removed)" class="diff-note">{{ diffMore(importCheck.removed) }}</div>
      </div>
    </div>

    <nav class="tabs no-print">
      <button :class="{ active: tab === 'dashboard' }" @click="tab = 'dashboard'">儀表板</button>
      <button :class="{ active: tab === 'groups' }" @click="tab = 'groups'">分類機台清單</button>
      <button :class="{ active: tab === 'events' }" @click="tab = 'events'">換機事件明細</button>
      <button :class="{ active: tab === 'forecast' }" @click="tab = 'forecast'">換機建議與故障預測</button>
      <button :class="{ active: tab === 'audit' }" @click="tab = 'audit'">查核比對／防盜稽核</button>
      <button :class="{ active: tab === 'fixlist' }" @click="tab = 'fixlist'">
        分類修正清單
        <span v-if="fixTabCount" class="tab-badge">{{ fixTabCount }}</span>
      </button>
      <button :class="{ active: tab === 'gitexport' }" @click="tab = 'gitexport'">最新 Git Log 匯出</button>
      <button :class="{ active: tab === 'report' }" @click="tab = 'report'">列印報表</button>
      <button :class="{ active: tab === 'sql' }" @click="tab = 'sql'">SQL 查詢</button>
    </nav>

    <main>
      <!-- ============ DASHBOARD ============ -->
      <template v-if="tab === 'dashboard'">
        <div class="kpi-row">
          <div class="kpi">
            <div class="label">機台總數</div>
            <div class="value">{{ dataset.summary.totalTerminals }}</div>
          </div>
          <div class="kpi">
            <div class="label">設備分類數</div>
            <div class="value">{{ dataset.summary.totalCategories }}</div>
          </div>
          <div class="kpi">
            <div class="label">累計換機 / 異動事件</div>
            <div class="value">{{ dataset.summary.totalEvents }}</div>
          </div>
          <div class="kpi">
            <div class="label">目前篩選事件數</div>
            <div class="value" style="color:var(--accent)">{{ filteredEvents.length }}</div>
          </div>
          <div class="kpi">
            <div class="label">在庫存機台</div>
            <div class="value" style="color:var(--ink-soft)">{{ stockStats.inStock }}</div>
          </div>
          <div class="kpi">
            <div class="label">無櫃位（公用）機台</div>
            <div class="value" style="color:#b9793a">{{ stockStats.noCounter }}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>歷史換機趨勢圖</h2>
              <div class="desc">依分類統計每期換機 / 異動事件數量</div>
            </div>
            <div class="filters" style="margin:0;">
              <select v-model="granularity">
                <option value="day">依日</option>
                <option value="week">依週</option>
                <option value="month">依月</option>
              </select>
              <select v-model="chartType">
                <option value="bar">堆疊長條圖</option>
                <option value="line">趨勢折線圖</option>
              </select>
            </div>
          </div>
          <div class="chip-group" style="margin-bottom:14px;">
            <span class="chip" :class="{ active: selectedCategories.length === 0 }" @click="selectedCategories = []">
              全部分類
            </span>
            <span
              v-for="c in dataset.categories"
              :key="c"
              class="chip"
              :class="{ active: selectedCategories.includes(c) }"
              :style="selectedCategories.includes(c) ? { borderColor: catColor(c), color: catColor(c), background: catColor(c) + '1a' } : {}"
              @click="toggleCategory(c)"
            >
              <span class="dot" :style="{ background: catColor(c) }"></span>{{ c }}
            </span>
          </div>
          <div class="chart-wrap">
            <canvas ref="trendCanvas"></canvas>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>庫存與櫃位狀態統計</h2>
              <div class="desc">依分類統計目前使用中（有櫃位）、無櫃位（公用）、在庫存的機台數量</div>
            </div>
          </div>
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>分類</th>
                  <th>使用中（有櫃位）</th>
                  <th>無櫃位（公用）</th>
                  <th>在庫存</th>
                  <th>機台總數</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in stockBreakdown" :key="row.category">
                  <td><span class="tag" :style="tagStyle(row.category)">{{ row.category }}</span></td>
                  <td class="mono">{{ row.assigned }}</td>
                  <td class="mono" style="color:#b9793a">{{ row.noCounter }}</td>
                  <td class="mono" style="color:var(--ink-soft)">{{ row.inStock }}</td>
                  <td class="mono">{{ row.total }}</td>
                </tr>
                <tr>
                  <td><b>總計</b></td>
                  <td class="mono"><b>{{ stockStats.assigned }}</b></td>
                  <td class="mono" style="color:#b9793a"><b>{{ stockStats.noCounter }}</b></td>
                  <td class="mono" style="color:var(--ink-soft)"><b>{{ stockStats.inStock }}</b></td>
                  <td class="mono"><b>{{ dataset.summary.totalTerminals }}</b></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="standard-note">無櫃位（公用）：機台未在庫存，但目前未綁定特定櫃號，屬於公用／彈性調度機台。</div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>各分類換機次數排行</h2>
              <div class="desc">分類 × 機台，依累計換機次數排序（僅顯示曾發生異動之機台）</div>
            </div>
          </div>
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>分類_機號</th>
                  <th>分類</th>
                  <th>換機次數</th>
                  <th>最近換機日期</th>
                  <th>目前狀態 / 櫃位</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="t in topChangedTerminals" :key="t.groupKey">
                  <td class="mono">{{ t.groupKey }}</td>
                  <td><span class="tag" :style="tagStyle(t.category)">{{ t.category }}</span></td>
                  <td><span class="badge-count">{{ t.changeCount }}</span></td>
                  <td class="mono">{{ t.lastChangeDate || '—' }}</td>
                  <td>{{ t.assetStatus || '—' }}</td>
                </tr>
                <tr v-if="topChangedTerminals.length === 0">
                  <td colspan="5" class="empty-row">目前篩選條件下沒有換機紀錄</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <!-- ============ GROUPS ============ -->
      <template v-if="tab === 'groups'">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>分類機台清單</h2>
              <div class="desc">每組以「分類_機號」表示，例如 聯合刷卡機_23611260。點選可展開歷史異動紀錄。</div>
            </div>
          </div>
          <div class="filters">
            <input type="text" v-model="groupSearch" placeholder="搜尋機號 / 分類 / 商戶 / 狀態">
            <select v-model="groupCategoryFilter">
              <option value="">全部分類</option>
              <option v-for="c in dataset.categories" :key="c" :value="c">{{ c }}</option>
            </select>
            <select v-model="groupOnlyChanged">
              <option value="all">全部機台</option>
              <option value="changed">僅顯示曾換機</option>
            </select>
          </div>

          <div v-for="cat in visibleCategoriesForGroups" :key="cat" class="group-cat-block">
            <div class="group-cat-title">
              <span class="dot" :style="{ background: catColor(cat), width: '10px', height: '10px', borderRadius: '50%', display: 'inline-block' }"></span>
              {{ cat }} <span style="color:var(--ink-faint); font-weight:600; font-size:12.5px;">({{ groupedTerminals[cat].length }} 台)</span>
            </div>
            <div class="group-item" v-for="t in groupedTerminals[cat]" :key="t.groupKey">
              <div class="group-item-head" @click="toggleExpand(t.groupKey)">
                <div>
                  <span class="chev" :class="{ open: expanded.has(t.groupKey) }">▶</span>
                  <span class="name">&nbsp;{{ t.groupKey }}</span>
                </div>
                <div class="meta">
                  <span>{{ t.assetStatus || '—' }}</span>
                  <span v-if="t.warehouseStock" class="tag" style="background:#ece8f7; color:var(--ink-faint);">倉庫庫存</span>
                  <span v-for="m in remarkKeywordMatches(t)" :key="'kw-' + m.keyword" class="remark-flag" :title="m.remarks.join('；')">⚠ {{ m.keyword }}</span>
                  <span v-if="replacementExclusionLabel(t)" class="tag" style="background:#fdeee8; color:#b85c6b;" :title="'不列入換機計算：' + replacementExclusionLabel(t)">🚫 {{ replacementExclusionLabel(t) }}（不列入換機計算）</span>
                  <span class="badge-count" :class="{ zero: t.changeCount === 0 }">{{ t.changeCount }} 次換機</span>
                </div>
              </div>
              <div class="group-item-body" v-if="expanded.has(t.groupKey)">
                <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:8px; margin-bottom:14px; font-size:12.5px;">
                  <div><span style="color:var(--ink-faint)">型號描述：</span>{{ t.assetDescription || '—' }}</div>
                  <div><span style="color:var(--ink-faint)">目前櫃號：</span><span class="mono">{{ t.counterNo || '—' }}</span></div>
                  <div><span style="color:var(--ink-faint)">目前機號：</span><span class="mono">{{ t.machineNo || '—' }}</span></div>
                  <div><span style="color:var(--ink-faint)">商戶代碼：</span><span class="mono">{{ t.merchantCode || '—' }}</span></div>
                  <div><span style="color:var(--ink-faint)">來源檔案：</span>{{ t.sourceFile || '—' }}</div>
                  <div><span style="color:var(--ink-faint)">最後同步：</span><span class="mono">{{ t.lastCommitDate || '—' }}</span></div>
                  <div v-for="(val, key) in t.extraFields" :key="'x-' + key" style="border-left:2px solid var(--accent-soft); padding-left:6px;">
                    <span style="color:var(--ink-faint)">{{ key }}：</span>
                    <span class="mono">{{ val == null || val === '' ? '—' : val }}</span>
                  </div>
                </div>
                <div v-if="eventsByTerminal[t.terminalId] && eventsByTerminal[t.terminalId].length" class="timeline">
                  <div class="timeline-item" v-for="ev in eventsByTerminal[t.terminalId]" :key="ev.id">
                    <span class="timeline-date">{{ ev.date }}</span>
                    <span class="timeline-remark" v-if="ev.remark">{{ ev.remark }}</span>
                    <div style="margin-top:4px;">
                      <div class="diff-line" v-for="(c, i) in ev.changes" :key="i">
                        <span class="f">{{ c.label }}：</span>
                        <span class="old">{{ c.oldValue || '(空)' }}</span>
                        <span class="arrow">→</span>
                        <span class="new">{{ c.newValue || '(空)' }}</span>
                      </div>
                      <div v-if="ev.changes.length === 0" style="font-size:12px; color:var(--ink-faint);">（無欄位異動細節）</div>
                    </div>
                  </div>
                </div>
                <div v-else style="font-size:12.5px; color:var(--ink-faint);">此機台尚無換機紀錄。</div>
              </div>
            </div>
          </div>
          <div v-if="visibleCategoriesForGroups.length === 0" class="empty-row">找不到符合條件的機台</div>
        </div>
      </template>

      <!-- ============ EVENTS ============ -->
      <template v-if="tab === 'events'">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>換機事件明細</h2>
              <div class="desc">所有偵測到的欄位異動事件，依日期排序</div>
            </div>
          </div>
          <div class="filters">
            <input type="text" v-model="eventSearch" placeholder="搜尋機號 / 分類 / 備註">
            <select v-model="eventCategoryFilter">
              <option value="">全部分類</option>
              <option v-for="c in dataset.categories" :key="c" :value="c">{{ c }}</option>
            </select>
            <label style="font-size:12.5px; color:var(--ink-soft); display:flex; align-items:center; gap:6px;">
              起：<input type="date" v-model="eventDateFrom">
            </label>
            <label style="font-size:12.5px; color:var(--ink-soft); display:flex; align-items:center; gap:6px;">
              迄：<input type="date" v-model="eventDateTo">
            </label>
            <button class="btn small" @click="clearEventFilters">清除篩選</button>
          </div>
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th @click="sortEv('date')">日期</th>
                  <th @click="sortEv('category')">分類</th>
                  <th @click="sortEv('groupKey')">分類_機號</th>
                  <th @click="sortEv('remark')">備註</th>
                  <th>欄位異動</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="ev in sortedFilteredEvents" :key="ev.id">
                  <td class="mono">{{ ev.date }}</td>
                  <td><span class="tag" :style="tagStyle(ev.category)">{{ ev.category }}</span></td>
                  <td class="mono">{{ ev.groupKey }}</td>
                  <td>{{ ev.remark || '—' }}</td>
                  <td>
                    <div v-if="ev.changes.length">
                      <div class="diff-line" v-for="(c, i) in ev.changes" :key="i">
                        <span class="f">{{ c.label }}：</span>
                        <span class="old">{{ c.oldValue || '(空)' }}</span>
                        <span class="arrow">→</span>
                        <span class="new">{{ c.newValue || '(空)' }}</span>
                      </div>
                    </div>
                    <span v-else style="color:var(--ink-faint); font-size:12px;">—</span>
                  </td>
                </tr>
                <tr v-if="sortedFilteredEvents.length === 0">
                  <td colspan="5" class="empty-row">沒有符合條件的事件</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <!-- ============ FORECAST ============ -->
      <template v-if="tab === 'forecast'">
        <div class="kpi-row">
          <div class="kpi">
            <div class="label">納入預測機台數</div>
            <div class="value">{{ filteredForecastBase.length }}</div>
          </div>
          <div class="kpi">
            <div class="label">優先序①．外部強制通知</div>
            <div class="value" style="color:#b8616e">{{ forecastPriorityCounts[1] || 0 }}</div>
          </div>
          <div class="kpi">
            <div class="label">優先序②．長期未換(逾100天)</div>
            <div class="value" style="color:#b9793a">{{ forecastPriorityCounts[2] || 0 }}</div>
          </div>
          <div class="kpi">
            <div class="label">已超期／建議優先更換</div>
            <div class="value" style="color:#b8616e">{{ forecastRiskCounts.overdue }}</div>
          </div>
          <div class="kpi">
            <div class="label">30 天內即將到期</div>
            <div class="value" style="color:#b9793a">{{ forecastRiskCounts.soon }}</div>
          </div>
          <div class="kpi">
            <div class="label">需安排週數（依產能分配）</div>
            <div class="value">{{ weeklyGroups.length }}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>優先序①．外部強制通知機台</h2>
              <div class="desc">收到 NCCC、合作銀行或維護廠商之主動維護／更換通知時，於此登錄終端機號；系統將強制把該機台排入當月更換計畫首位，不受一般週期限制</div>
            </div>
          </div>
          <div class="filters">
            <input type="text" v-model="forcedInput" placeholder="輸入終端機號，可用逗號、空白或換行分隔多筆" style="min-width:320px;">
            <input type="text" v-model="forcedNote" placeholder="備註（例如：NCCC 通知編號）" style="min-width:200px;">
            <button class="btn primary small" @click="addForcedTerminals">加入強制優先清單</button>
          </div>
          <div class="table-scroll" v-if="forcedPriorityList.length">
            <table>
              <thead><tr><th>終端機號</th><th>備註</th><th>登錄日期</th><th></th></tr></thead>
              <tbody>
                <tr v-for="f in forcedPriorityList" :key="f.terminalId">
                  <td class="mono">{{ f.terminalId }}</td>
                  <td>{{ f.note || '—' }}</td>
                  <td class="mono">{{ f.addedAt }}</td>
                  <td><button class="btn small" @click="removeForcedTerminal(f.terminalId)">移除</button></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else style="font-size:12.5px; color:var(--ink-faint);">目前沒有登錄任何外部強制通知機台</div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>優先序③④．分類／全站平均換機週期標準</h2>
              <div class="desc">依歷史換機事件的間隔天數（已排除小於30天之異常更換與測試/臨調機台），計算各分類的「平均換機週期」；樣本數 N ≥ 5 時採用分類平均，否則退回採用全站平均</div>
            </div>
          </div>
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>分類</th>
                  <th>機台總數</th>
                  <th>有效換機紀錄樣本數</th>
                  <th>平均換機週期（天）</th>
                  <th>樣本是否充足（≥5）</th>
                  <th>標準來源</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in categoryStandardTable" :key="row.category">
                  <td><span class="tag" :style="tagStyle(row.category)">{{ row.category }}</span></td>
                  <td class="mono">{{ row.totalTerminals }}</td>
                  <td class="mono">{{ row.sampleCount }}</td>
                  <td class="mono">{{ row.avgDays ?? Math.round(globalAvgInterval) }}</td>
                  <td class="mono">{{ row.sufficient ? '是' : '否' }}</td>
                  <td class="source-tag">{{ row.sufficient ? '依分類歷史平均' : '樣本不足，暫採全站平均' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="standard-note">
            參考基準日（今日）：<span class="mono">{{ referenceDate }}</span> 全站平均換機週期：<span class="mono">{{ Math.round(globalAvgInterval) }}</span> 天（樣本門檻 N ≥ 5；已排除小於 30 天之突發異常更換紀錄與測試/臨調機台）。<br>
            換機排程依序套用四項優先次序：①外部強制通知 → ②過去 100 天內無更換紀錄 → ③同分類平均週期（樣本 ≥5）→ ④全站平均週期。
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>週別換機建議明細</h2>
              <div class="desc">依優先序（①外部強制 → ②長期未換 → ③分類平均 → ④全站平均）與預測日期排序，並依「每週更換頻率」與「每月換機上限」平均分配至各週；每週明細每頁最多顯示 100 台</div>
            </div>
            <div class="filters" style="margin:0; gap:14px;">
              <label style="font-size:12.5px; color:var(--ink-soft); display:flex; align-items:center; gap:6px;">
                每週更換頻率：
                <input type="number" min="1" step="1" v-model.number="weeklyCapacity" style="width:80px; border:1px solid var(--border); border-radius:8px; padding:6px 8px; font-family:var(--mono);">
                台
              </label>
              <label style="font-size:12.5px; color:var(--ink-soft); display:flex; align-items:center; gap:6px;">
                每月換機上限：
                <input type="number" min="1" step="10" v-model.number="monthlyCapacity" style="width:90px; border:1px solid var(--border); border-radius:8px; padding:6px 8px; font-family:var(--mono);">
                台
              </label>
            </div>
          </div>
          <div class="filters">
            <input type="text" v-model="forecastSearch" placeholder="搜尋機號 / 分類 / 分類_機號">
            <select v-model="forecastCategoryFilter">
              <option value="">全部分類</option>
              <option v-for="c in dataset.categories" :key="c" :value="c">{{ c }}</option>
            </select>
            <select v-model="forecastRiskFilter">
              <option value="">全部狀態</option>
              <option value="overdue">已超期</option>
              <option value="soon">即將到期（30天內）</option>
              <option value="normal">正常</option>
            </select>
          </div>

          <div class="table-scroll" style="margin-bottom:16px;" v-if="monthlyGroups.length">
            <table>
              <thead><tr><th>月份</th><th>安排台數</th><th>每月上限</th><th>使用率</th></tr></thead>
              <tbody>
                <tr v-for="m in monthlyGroups" :key="m.month">
                  <td class="mono">{{ m.month }}</td>
                  <td class="mono">{{ m.count }}</td>
                  <td class="mono">{{ monthlyCapacity }}</td>
                  <td class="mono">{{ Math.round(Math.min(100, m.count / monthlyCapacity * 100)) }}%</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-for="wk in weeklyGroups" :key="wk.weekStart" class="week-block">
            <div class="week-head" @click="toggleForecastWeek(wk.weekStart)">
              <div>
                <span class="chev" :class="{ open: expandedWeeks.has(wk.weekStart) }">▶</span>
                <span class="wk-name">&nbsp;{{ wk.weekStart }} ~ {{ wk.weekEnd }}</span>
              </div>
              <div style="min-width:240px;">
                <div style="font-size:12.5px; color:var(--ink-soft);">建議安排 <b class="mono">{{ wk.count }}</b> / {{ weeklyCapacity }} 台</div>
                <div class="capacity-line">
                  <div class="capacity-bar">
                    <div
                      class="capacity-bar-fill"
                      :class="{ over: wk.count > weeklyCapacity }"
                      :style="{ width: Math.min(100, wk.count / weeklyCapacity * 100) + '%' }"
                    ></div>
                  </div>
                  <span>{{ Math.round(Math.min(100, wk.count / weeklyCapacity * 100)) }}%</span>
                </div>
              </div>
            </div>
            <div class="week-body" v-if="expandedWeeks.has(wk.weekStart)">
              <div class="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>順序</th>
                      <th>分類_機號</th>
                      <th>分類</th>
                      <th>優先序</th>
                      <th>上次換機日期</th>
                      <th>標準換機週期</th>
                      <th>建議換機日期</th>
                      <th>狀態</th>
                      <th>標準來源</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="item in forecastWeekPageItems(wk)" :key="item.groupKey">
                      <td class="mono">{{ item.queueNo }}</td>
                      <td class="mono">{{ item.groupKey }}</td>
                      <td><span class="tag" :style="tagStyle(item.category)">{{ item.category }}</span></td>
                      <td class="mono">{{ priorityLabel(item.priority) }}</td>
                      <td class="mono">{{ item.baseDate || '—' }}</td>
                      <td class="mono">{{ item.standardDays }} 天</td>
                      <td class="mono">{{ item.predictedDate }}</td>
                      <td><span class="risk-tag" :class="riskClass(item.risk)">{{ riskLabel(item.risk) }}</span></td>
                      <td class="source-tag">{{ sourceLabel(item.source) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="pager">
                <template v-if="!forecastShowAll.has(wk.weekStart)">
                  <button class="btn small" :disabled="!forecastPage[wk.weekStart]" @click="forecastChangePage(wk.weekStart, -1)">上一頁</button>
                  <span>第 {{ (forecastPage[wk.weekStart] || 0) + 1 }} / {{ forecastWeekPageCount(wk) }} 頁（每頁 100 台，本週共 {{ wk.count }} 台）</span>
                  <button class="btn small" :disabled="(forecastPage[wk.weekStart] || 0) + 1 >= forecastWeekPageCount(wk)" @click="forecastChangePage(wk.weekStart, 1)">下一頁</button>
                </template>
                <span v-else>已顯示全部 {{ wk.count }} 台</span>
                <button class="btn small" @click="toggleForecastShowAll(wk.weekStart)">
                  {{ forecastShowAll.has(wk.weekStart) ? '改為分頁顯示' : '顯示本週全部 ' + wk.count + ' 台' }}
                </button>
              </div>
            </div>
          </div>
          <div v-if="weeklyGroups.length === 0" class="empty-row">目前篩選條件下沒有需要安排的機台</div>
        </div>
      </template>

      <!-- ============ AUDIT ============ -->
      <template v-if="tab === 'audit'">
        <div class="kpi-row">
          <div class="kpi">
            <div class="label">目前篩選機台總數</div>
            <div class="value">{{ auditSummary.total }}</div>
          </div>
          <div class="kpi">
            <div class="label">已盤點</div>
            <div class="value" style="color:var(--good)">{{ auditSummary.checked }}</div>
          </div>
          <div class="kpi">
            <div class="label">尚未盤點</div>
            <div class="value" style="color:#b9793a">{{ auditSummary.pending }}</div>
          </div>
          <div class="kpi">
            <div class="label">公用機台（無櫃號、非倉庫）</div>
            <div class="value" style="color:#4a7fb5">{{ auditSummary.otherCount }}</div>
          </div>
          <div class="kpi">
            <div class="label">系統自動判定疑似異常</div>
            <div class="value" style="color:#b85c6b">{{ auditSummary.flagged }}</div>
          </div>
          <div class="kpi">
            <div class="label">備註含特殊字串機台</div>
            <div class="value" style="color:#a86a00">{{ auditSummary.remarkFlagged }}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>查核比對頁面（防盜稽核）</h2>
              <div class="desc">
                叫出指定日期的所有分類機台清單，依「倉庫內」「櫃位使用中」「其他（公用機／狀態不明）」分組，
                顯示已知所有欄位，並可逐台勾選「已核實在場」；系統會依資料規則自動標示可能遺失／異常的機台。
                盤點紀錄僅保存在本機瀏覽器（localStorage），如需留存或交接，請用下方按鈕匯出 Excel。
              </div>
            </div>
          </div>

          <div class="filters" style="margin-bottom:10px;">
            <span style="font-size:12.5px; color:var(--ink-soft); font-weight:700;">備註特殊字串：</span>
            <span v-for="k in remarkKeywords" :key="k" class="kw-chip">
              {{ k }}<button title="移除" @click="removeRemarkKeyword(k)">×</button>
            </span>
            <input type="text" v-model="newRemarkKeyword" placeholder="新增字串後按 Enter" style="min-width:150px;" @keyup.enter="addRemarkKeyword">
            <button class="btn small" @click="addRemarkKeyword">新增</button>
            <button class="btn small" @click="resetRemarkKeywords">還原預設</button>
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; color:var(--ink-soft); cursor:pointer;">
              <input type="checkbox" v-model="auditOnlyRemarkFlag"> 只顯示備註含特殊字串
            </label>
          </div>
          <div class="filters">
            <input type="date" v-model="auditDate">
            <input type="text" v-model="auditOperator" placeholder="盤點人員姓名" style="min-width:120px;">
            <input type="text" v-model="auditSearch" placeholder="搜尋機號 / 分類 / 商戶 / 狀態 / 備註">
            <select v-model="auditCategoryFilter">
              <option value="">全部分類</option>
              <option v-for="c in dataset.categories" :key="c" :value="c">{{ c }}</option>
            </select>
            <select v-model="auditLocationFilter">
              <option value="">全部位置</option>
              <option value="warehouse">倉庫內</option>
              <option value="counter">櫃位使用中</option>
              <option value="other">公用機台</option>
            </select>
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; color:var(--ink-soft); cursor:pointer;">
              <input type="checkbox" v-model="auditOnlyPending"> 只顯示未盤點／異常
            </label>
            <button class="btn small" @click="exportAuditExcel">匯出稽核報表</button>
            <button class="btn small" style="border-color:#b85c6b; color:#b85c6b;" @click="clearAuditForDate">清空本日盤點紀錄</button>
          </div>

          <div v-for="loc in auditLocationOrder" :key="loc" class="audit-loc-block" v-show="!auditLocationFilter || auditLocationFilter === loc">
            <div class="audit-loc-head">
              <h3>
                {{ locationMeta[loc].icon }} {{ locationMeta[loc].label }}
                <span style="color:var(--ink-faint); font-weight:600; font-size:12px;">
                  （{{ Object.values(auditGrouped[loc]).reduce((s, arr) => s + arr.length, 0) }} 台）
                </span>
              </h3>
              <div class="desc">{{ locationMeta[loc].desc }}</div>
            </div>
            <div class="audit-loc-body">
              <div v-if="Object.keys(auditGrouped[loc]).length === 0" class="audit-empty">目前篩選條件下，此分組沒有機台。</div>
              <template v-for="cat in dataset.categories" :key="cat">
                <template v-if="auditGrouped[loc][cat] && auditGrouped[loc][cat].length">
                  <div class="audit-cat-title">
                    <span class="dot" :style="{ background: catColor(cat), width: '8px', height: '8px', borderRadius: '50%', display: 'inline-block' }"></span>
                    {{ cat }}（{{ auditGrouped[loc][cat].length }} 台）
                  </div>
                  <div style="overflow-x:auto;">
                    <table class="audit-table">
                      <thead>
                        <tr>
                          <th>盤點</th>
                          <th>機號</th>
                          <th>型號描述</th>
                          <th>櫃號</th>
                          <th>機號(設備)</th>
                          <th>商戶代碼</th>
                          <th>狀態/櫃位</th>
                          <th>倉庫庫存</th>
                          <th>累計換機</th>
                          <th>最近換機日</th>
                          <th>最後同步</th>
                          <th>異常旗標</th>
                          <th>盤點人／時間</th>
                          <th>異動備註</th>
                          <th>盤點備註</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr
                          v-for="t in auditGrouped[loc][cat]"
                          :key="t.groupKey"
                          :class="{ 'audit-row-checked': getAuditRecord(t).checked, 'audit-row-flagged': auditFlags(t).length > 0 }"
                        >
                          <td><input type="checkbox" class="audit-checkbox" :checked="getAuditRecord(t).checked" @change="toggleAuditCheck(t)"></td>
                          <td class="mono">
                            {{ t.terminalId }}
                            <div v-if="remarkKeywordMatches(t).length" style="margin-top:3px; display:flex; gap:4px; flex-wrap:wrap;">
                              <span v-for="m in remarkKeywordMatches(t)" :key="m.keyword" class="remark-flag" :title="m.remarks.join('；')">⚠ {{ m.keyword }}</span>
                            </div>
                            <div v-if="replacementExclusionLabel(t)" style="color:#b85c6b; font-size:11px; font-weight:700; margin-top:2px;" :title="'不列入換機計算：' + replacementExclusionLabel(t)">
                              🚫 {{ replacementExclusionLabel(t) }}
                            </div>
                          </td>
                          <td>{{ t.assetDescription || '—' }}</td>
                          <td class="mono">{{ t.counterNo || '—' }}</td>
                          <td class="mono">
                            {{ getMachineNoForAudit(t) || '—' }}
                            <span v-if="!t.machineNo && getMachineNoForAudit(t)" style="color:var(--ink-faint); font-size:10.5px;">(歷史)</span>
                          </td>
                          <td class="mono">{{ t.merchantCode || '—' }}</td>
                          <td>{{ t.assetStatus || '—' }}</td>
                          <td>{{ t.warehouseStock ? '是' : '否' }}</td>
                          <td class="mono">{{ t.changeCount }}</td>
                          <td class="mono">{{ t.lastChangeDate || '—' }}</td>
                          <td class="mono">{{ t.lastCommitDate || '—' }}</td>
                          <td>
                            <div v-for="(f, i) in auditFlags(t)" :key="i" class="audit-flag">⚠ {{ f }}</div>
                            <span v-if="auditFlags(t).length === 0" style="color:var(--ink-faint);">—</span>
                          </td>
                          <td class="audit-who">
                            <template v-if="getAuditRecord(t).checked">
                              {{ getAuditRecord(t).by || '（未填姓名）' }}<br>{{ (getAuditRecord(t).at || '').replace('T', ' ').slice(0, 16) }}
                            </template>
                            <template v-else>—</template>
                          </td>
                          <td style="max-width:220px; white-space:normal; font-size:12px; color:var(--ink-soft);">{{ allRemarks(t) || '—' }}</td>
                          <td>
                            <input
                              type="text"
                              class="audit-note-input"
                              :value="getAuditRecord(t).note"
                              @change="updateAuditNote(t, $event.target.value)"
                              placeholder="備註…"
                            >
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </template>
              </template>
            </div>
          </div>
        </div>
      </template>

      <!-- ============ FIX LIST ============ -->
      <template v-if="tab === 'fixlist'">
        <div class="kpi-row">
          <div class="kpi">
            <div class="label">待修正機台數</div>
            <div class="value" :style="{ color: mismatchFixList.length ? '#b85c6b' : 'var(--good)' }">
              {{ mismatchFixList.length }}
            </div>
          </div>
          <div class="kpi">
            <div class="label">涉及的原分類</div>
            <div class="value small">{{ uniqueBaselineCategories.join('、') || '—' }}</div>
          </div>
          <div class="kpi">
            <div class="label">目前被誤標為</div>
            <div class="value small">{{ uniqueCurrentCategories.join('、') || '—' }}</div>
          </div>
          <div class="kpi">
            <div class="label">判定依據</div>
            <div class="value small" style="font-size:12px; font-weight:600;">
              型號描述 + 商戶代碼 + 機號規則（≥2 項命中）
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>分類輸入錯誤修正清單</h2>
              <div class="desc">
                以下機台的 <code class="mono">category</code> 欄位疑似被錯誤修改。<br>
                系統以「首次初始資料（EMBEDDED_DATASET）」作為身分護照，比對後發現這些機台的
                <b>型號描述、商戶代碼、機號編碼規則</b> 仍指向原分類，因此判定為輸入錯誤而非實際換分類。<br>
                請至對應 JSON 檔案，將 <code class="mono">category</code> 欄位改回「應修正為」欄位所示的分類。
              </div>
            </div>
            <button class="btn primary" @click="exportFixListExcel" :disabled="!mismatchFixList.length">匯出修正清單 (Excel)</button>
          </div>

          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th style="width:42px;">#</th>
                  <th>機台編號</th>
                  <th>目前分類（錯誤）</th>
                  <th>應修正為（原始）</th>
                  <th>型號描述</th>
                  <th>商戶代碼</th>
                  <th>檔案路徑</th>
                  <th>建議修正內容</th>
                  <th style="width:130px;"></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(s, i) in mismatchFixList" :key="s.terminalId">
                  <td class="mono">{{ i + 1 }}</td>
                  <td class="mono">{{ s.terminalId }}</td>
                  <td><span class="tag" :style="tagStyle(s.currentCategory)">{{ s.currentCategory }}</span></td>
                  <td><span class="tag" :style="tagStyle(s.baselineCategory)">✓ {{ s.baselineCategory }}</span></td>
                  <td>{{ s.assetDescription || '—' }}</td>
                  <td class="mono">{{ s.merchantCode || '—' }}</td>
                  <td class="mono" style="font-size:11.5px;">terminals/{{ s.terminalId }}.json</td>
                  <td class="mono" style="font-size:11.5px; white-space:nowrap;">"category": "{{ s.baselineCategory }}"</td>
                  <td style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button class="btn small" @click="copyFixLine(s)">複製片段</button>
                    <button class="btn small ghost" style="color:var(--ink-soft); border-color:var(--border);" @click="copyFilePath(s)">複製路徑</button>
                  </td>
                </tr>
                <tr v-if="!mismatchFixList.length">
                  <td colspan="9" class="empty-row">目前沒有偵測到分類輸入錯誤的機台 ✓</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>機號格式異常（疑似打錯機號）</h2>
              <div class="desc">
                同一分類的機號長度應該一致。以下機台的機號與同分類多數不同（多打／少打字元、含空白），或刪掉一個字元後等於另一個既有機號。<br>
                這類錯誤通常來自 <code class="mono">terminals/&lt;機號&gt;.json</code> 的檔名或內容打錯，會讓系統多算一台機台。請確認後修正檔名，或與「疑似應為」的機台合併。
              </div>
            </div>
          </div>
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th style="width:42px;">#</th>
                  <th>機號</th>
                  <th>分類</th>
                  <th>問題</th>
                  <th>疑似應為</th>
                  <th>狀態</th>
                  <th>換機次數</th>
                  <th>檔案路徑</th>
                  <th style="width:90px;"></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(a, i) in idAnomalies" :key="a.groupKey">
                  <td class="mono">{{ i + 1 }}</td>
                  <td class="mono"><b>{{ a.terminalId }}</b></td>
                  <td><span class="tag" :style="tagStyle(a.category)">{{ a.category }}</span></td>
                  <td>{{ a.issues.join('；') }}</td>
                  <td>
                    <div v-for="sg in a.suggestions" :key="sg.id">
                      <span class="mono">{{ sg.id }}</span>
                      <span class="diff-sub">{{ sg.exists ? '（已存在，可能是重複建檔）' : '（目前沒有此機號）' }}</span>
                    </div>
                    <span v-if="!a.suggestions.length">—</span>
                  </td>
                  <td>{{ a.warehouseStock ? '倉庫庫存' : (a.assetStatus || '—') }}</td>
                  <td class="mono">{{ a.changeCount == null ? '—' : a.changeCount }}</td>
                  <td class="mono" style="font-size:11.5px;">terminals/{{ a.terminalId }}.json</td>
                  <td><button class="btn small" @click="copyFilePath(a)">複製路徑</button></td>
                </tr>
                <tr v-if="!idAnomalies.length">
                  <td colspan="9" class="empty-row">目前沒有偵測到機號格式異常的機台 ✓</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel" v-if="mismatchFixList.length">
          <div class="panel-head">
            <div>
              <h2>一次複製所有修正項目</h2>
              <div class="desc">可直接貼到 commit message、交接信、或修改筆記</div>
            </div>
            <button class="btn small primary" @click="copyAllFixText">複製全部</button>
          </div>
          <div class="code-block">{{ fixListPlainText }}</div>
        </div>
      </template>

      <!-- ============ GIT EXPORT ============ -->
      <template v-if="tab === 'gitexport'">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>最新 Git Log 匯出</h2>
              <div class="desc">
                產生本系統可讀取的最新換機紀錄檔，並自動依「處理當下的系統時間」重新命名，方便留存每一次匯出的版本、避免互相覆蓋。
              </div>
            </div>
          </div>

          <div class="step-row">
            <span class="step-num">1</span>
            <div class="step-body">
              <div class="step-title">在有這個 git 倉庫的機器上，執行以下指令</div>
              <div class="code-block" id="gitCmdBlock">git log -p --unified=15 --no-merges -- terminals/*.json &gt; out15.txt<button class="btn small ghost code-copy-btn" style="color:var(--ink-soft); border-color:var(--border);" @click="copyGitCommand">{{ gitCmdCopied ? '已複製 ✓' : '複製指令' }}</button></div>
              <div class="hint" style="font-size:12px; color:var(--ink-faint); margin-top:6px;">
                會產生一個 <code class="mono">out15.txt</code>，內容是 <code class="mono">terminals/</code> 目錄下所有 <code class="mono">*.json</code> 異動（含新增、修改、刪除）的 diff（含前後各 15 行上下文，足以完整涵蓋每筆機台 JSON 與備註內容，且排除合併提交）。若您的 shell 會展開 <code class="mono">*</code>（例如 bash／zsh），效果相同；若擔心展開行為不一致，也可以自行改成 <code class="mono">'terminals/*.json'</code>（單引號讓 git 自己處理 glob）。
              </div>
            </div>
          </div>

          <div class="step-row">
            <span class="step-num">2</span>
            <div class="step-body" style="width:100%;">
              <div class="step-title">把產生的 out15.txt 拖進來，或點擊選取檔案</div>
              <div
                class="git-drop"
                :class="{ dragover: gitDropActive }"
                @click="$refs.gitExportFileInput.click()"
                @dragover.prevent="gitDropActive = true"
                @dragleave.prevent="gitDropActive = false"
                @drop.prevent="onGitExportDrop"
              >
                <div style="font-size:14px; font-weight:700; color:var(--header);">📄 拖放 out15.txt 到這裡，或點擊選取檔案</div>
                <div class="hint">支援一次處理多個檔案；每個檔案會各自依處理時間重新命名。</div>
              </div>
              <input ref="gitExportFileInput" type="file" class="visually-hidden" multiple accept=".txt,.log,.diff,text/plain" @change="onGitExportSelect">
            </div>
          </div>

          <template v-if="gitExportFiles.length">
            <div class="step-row" style="margin-top:4px;">
              <span class="step-num">3</span>
              <div class="step-body" style="width:100%;">
                <div class="step-title">下載重新命名後的檔案</div>
                <div v-for="f in gitExportFiles" :key="f.id" class="git-file-card">
                  <div class="git-file-info">
                    原始檔名：<b>{{ f.originalName }}</b> | 檔案大小：{{ f.sizeLabel }} | 行數：{{ f.lineCount }}<br>
                    處理時間：<span class="mono">{{ f.processedAt }}</span> | 偵測到 terminals diff 區塊：{{ f.diffBlockCount }} 個<br>
                    建議新檔名：<b class="mono" style="color:var(--accent);">{{ f.newName }}</b>
                  </div>
                  <div class="git-file-actions">
                    <button class="btn small primary" @click="downloadGitExportFile(f)">下載（{{ f.newName }}）</button>
                    <button class="btn small ghost" style="color:var(--ink-soft); border-color:var(--border);" @click="importGitExportFile(f)">同時套用為最新資料集</button>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <div v-if="gitExportHistory.length" style="margin-top:22px; border-top:1px solid var(--border); padding-top:14px;">
            <div class="step-title" style="margin-bottom:4px;">本次瀏覽階段的處理紀錄</div>
            <div class="hint" style="margin-bottom:6px;">僅保存於目前分頁的瀏覽階段中，重新整理頁面後會清空；如需長期留存，請自行下載檔案保存。</div>
            <div>
              <div v-for="h in gitExportHistory" :key="h.id" class="git-history-item">
                <span>{{ h.processedAt }} → <b class="mono">{{ h.newName }}</b>（原檔：{{ h.originalName }}，{{ h.sizeLabel }}）</span>
                <button class="btn small ghost" style="color:var(--ink-soft); border-color:var(--border);" @click="redownloadGitExportHistory(h)">重新下載</button>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- ============ REPORT ============ -->
      <template v-if="tab === 'report'">
        <div class="panel">
          <div class="panel-head no-print">
            <div>
              <h2>列印報表</h2>
              <div class="desc">套用目前「換機事件明細」篩選條件產生的正式報表格式，可直接列印或另存 PDF</div>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn primary" @click="printReport">列印 / 另存 PDF</button>
              <button class="btn" :disabled="exporting" @click="downloadExcel">{{ exporting ? '匯出中…' : '匯出 Excel' }}</button>
            </div>
          </div>

          <div>
            <h2 style="font-size:18px;">資訊設備換機歷史報表</h2>
            <div style="font-size:12.5px; color:var(--ink-faint); margin-bottom:16px;">
              報表產生時間：{{ nowStr }} 篩選條件：{{ reportFilterDesc }}
            </div>

            <div class="report-summary-grid">
              <div class="cell"><div class="l">機台總數</div><div class="v">{{ dataset.summary.totalTerminals }}</div></div>
              <div class="cell"><div class="l">設備分類數</div><div class="v">{{ dataset.summary.totalCategories }}</div></div>
              <div class="cell"><div class="l">篩選後事件數</div><div class="v">{{ sortedFilteredEvents.length }}</div></div>
              <div class="cell"><div class="l">資料期間</div><div class="v" style="font-size:13px;">{{ dataset.summary.dateRange[0] }} ~ {{ dataset.summary.dateRange[1] }}</div></div>
            </div>

            <h2 style="font-size:14px; margin-top:24px;">分類統計</h2>
            <table style="margin-bottom:20px;">
              <thead><tr><th>分類</th><th>機台數</th><th>累計換機次數</th></tr></thead>
              <tbody>
                <tr v-for="c in dataset.categories" :key="c">
                  <td><span class="tag" :style="tagStyle(c)">{{ c }}</span></td>
                  <td>{{ (groupedAllTerminals[c] || []).length }}</td>
                  <td>{{ (groupedAllTerminals[c] || []).reduce((s, t) => s + t.changeCount, 0) }}</td>
                </tr>
              </tbody>
            </table>

            <h2 style="font-size:14px;">換機事件清單</h2>
            <table>
              <thead>
                <tr><th>日期</th><th>分類</th><th>分類_機號</th><th>備註</th><th>欄位異動</th></tr>
              </thead>
              <tbody>
                <tr v-for="ev in sortedFilteredEvents" :key="ev.id">
                  <td class="mono">{{ ev.date }}</td>
                  <td>{{ ev.category }}</td>
                  <td class="mono">{{ ev.groupKey }}</td>
                  <td>{{ ev.remark || '—' }}</td>
                  <td>
                    <div class="diff-line" v-for="(c, i) in ev.changes" :key="i">
                      {{ c.label }}：{{ c.oldValue || '(空)' }} → {{ c.newValue || '(空)' }}
                    </div>
                  </td>
                </tr>
                <tr v-if="sortedFilteredEvents.length === 0">
                  <td colspan="5" class="empty-row">無資料</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <!-- ============ SQL QUERY ============ -->
      <template v-if="tab === 'sql'">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>SQL 查詢</h2>
              <div class="desc">直接查詢 MySQL 中每次匯出所存的資料表。唯讀：只允許單一 SELECT，結果筆數有上限，超過會提示截斷。</div>
            </div>
            <button class="btn small" :disabled="sqlSchemaLoading" @click="loadSqlSchema">
              {{ sqlSchemaLoading ? '讀取中…' : '重新整理資料表' }}
            </button>
          </div>

          <div v-if="sqlSchemaError" class="sql-error">{{ sqlSchemaError }}</div>

          <div class="sql-layout">
            <aside class="sql-schema">
              <div class="sql-schema-title">資料表（點名稱產生查詢、點欄位插入）</div>
              <div v-for="t in sqlSchema" :key="t.name" class="sql-table">
                <div class="sql-table-name" @click="useSqlTable(t.name)">
                  <span class="mono">{{ t.name }}</span>
                  <span class="sql-count">{{ t.rowCount }}</span>
                </div>
                <div class="sql-cols">
                  <span
                    v-for="c in t.columns"
                    :key="c.name"
                    class="sql-col"
                    :title="c.type + (c.comment ? '｜' + c.comment : '')"
                    @click="insertSqlText(c.name)"
                  >{{ c.name }}</span>
                </div>
              </div>
              <div v-if="!sqlSchema.length && !sqlSchemaLoading && !sqlSchemaError" class="hint" style="font-size:12px; color:var(--ink-faint);">
                尚無資料表資訊
              </div>
            </aside>

            <section>
              <div class="chip-group" style="margin-bottom:10px;">
                <button v-for="ex in sqlExamples" :key="ex.label" class="chip" @click="sqlText = ex.sql">{{ ex.label }}</button>
              </div>

              <textarea
                ref="sqlBox"
                class="sql-editor mono"
                v-model="sqlText"
                spellcheck="false"
                placeholder="SELECT * FROM export_batch ORDER BY id DESC LIMIT 20"
                @keydown.ctrl.enter.prevent="runSql"
                @keydown.meta.enter.prevent="runSql"
              ></textarea>

              <div class="sql-actions">
                <button class="btn primary" :disabled="sqlRunning || !sqlText.trim()" @click="runSql">
                  {{ sqlRunning ? '查詢中…' : '執行查詢（Ctrl+Enter）' }}
                </button>
                <button class="btn" :disabled="!sqlResult || !sqlResult.rows.length" @click="exportSqlCsv">匯出結果 CSV</button>
                <span v-if="sqlResult" class="sql-meta">
                  共 {{ sqlResult.rowCount }} 筆・{{ sqlResult.elapsedMs }} ms
                  <span v-if="sqlResult.truncated" class="warn">（已達上限 {{ sqlResult.maxRows }} 筆，結果被截斷，請加上條件）</span>
                </span>
              </div>

              <div v-if="sqlError" class="sql-error">{{ sqlError }}</div>

              <div v-if="sqlResult" class="table-scroll sql-result">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th v-for="(c, i) in sqlResult.columns" :key="i">{{ c }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(r, ri) in sqlResult.rows" :key="ri">
                      <td class="sql-idx">{{ ri + 1 }}</td>
                      <td v-for="(v, ci) in r" :key="ci" :title="v === null ? '' : String(v)" :class="{ mono: typeof v === 'number' }">
                        <span v-if="v === null" class="sql-null">NULL</span>
                        <template v-else>{{ v }}</template>
                      </td>
                    </tr>
                    <tr v-if="!sqlResult.rows.length">
                      <td :colspan="sqlResult.columns.length + 1" class="empty-row">查詢成功，沒有符合的資料</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </template>
    </main>

    <footer class="foot no-print">比漾 BeeYoung ｜ 資料來源：terminals 資產異動 Git Log 自動解析 僅供內部資產管理參考</footer>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import Chart from 'chart.js/auto'
import * as XLSX from 'xlsx'

/* ============================================================================
   EMBEDDED_DATASET：內嵌的初始資料
   ★ 請把你的完整資料集貼在 __EMBEDDED_DATASET_PLACEHOLDER__ 位置
============================================================================ */
const EMBEDDED_DATASET = {"summary":{"totalTerminals":648,"totalCategories":4,"totalEvents":129,"dateRange":["2026-07-27","2026-08-20"],"lastCommitDate":"2026-08-21 10:47:20"},"categories":["POS機","台新刷卡機","悠遊卡刷卡機","聯合刷卡機"],"terminals":[{"terminalId":"AP2336150001","category":"POS機","groupKey":"POS機_AP2336150001","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":"46402","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150002","category":"POS機","groupKey":"POS機_AP2336150002","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150003","category":"POS機","groupKey":"POS機_AP2336150003","assetDescription":"AP-3615 POS Terminal","counterNo":"67504","machineNo":"24624","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150004","category":"POS機","groupKey":"POS機_AP2336150004","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":"46201","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150005","category":"POS機","groupKey":"POS機_AP2336150005","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150006","category":"POS機","groupKey":"POS機_AP2336150006","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":"11199","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150007","category":"POS機","groupKey":"POS機_AP2336150007","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150008","category":"POS機","groupKey":"POS機_AP2336150008","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150009","category":"POS機","groupKey":"POS機_AP2336150009","assetDescription":"AP-3615 POS Terminal","counterNo":"70077","machineNo":"24203","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150010","category":"POS機","groupKey":"POS機_AP2336150010","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150011","category":"POS機","groupKey":"POS機_AP2336150011","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150012","category":"POS機","groupKey":"POS機_AP2336150012","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP23361500122","category":"POS機","groupKey":"POS機_AP23361500122","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150013","category":"POS機","groupKey":"POS機_AP2336150013","assetDescription":"AP-3615 POS Terminal","counterNo":"20039","machineNo":"12238","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150014","category":"POS機","groupKey":"POS機_AP2336150014","assetDescription":"AP-3615 POS Terminal","counterNo":"75226","machineNo":"24723","merchantCode":null,"assetStatus":"巧果","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-17 10:29:57","changeCount":1,"lastChangeDate":"2026-08-14"},{"terminalId":"AP2336150015","category":"POS機","groupKey":"POS機_AP2336150015","assetDescription":"AP-3615 POS Terminal","counterNo":"21118","machineNo":"24610","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150016","category":"POS機","groupKey":"POS機_AP2336150016","assetDescription":"AP-3615 POS Terminal","counterNo":"70009","machineNo":"24744","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150017","category":"POS機","groupKey":"POS機_AP2336150017","assetDescription":"AP-3615 POS Terminal","counterNo":"50202","machineNo":"23509","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150018","category":"POS機","groupKey":"POS機_AP2336150018","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150019","category":"POS機","groupKey":"POS機_AP2336150019","assetDescription":"AP-3615 POS Terminal","counterNo":"70097","machineNo":"24722","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150020","category":"POS機","groupKey":"POS機_AP2336150020","assetDescription":"AP-3615 POS Terminal","counterNo":"67504","machineNo":"24625","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150021","category":"POS機","groupKey":"POS機_AP2336150021","assetDescription":"AP-3615 POS Terminal","counterNo":"15002","machineNo":"11149","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150022","category":"POS機","groupKey":"POS機_AP2336150022","assetDescription":"AP-3615 POS Terminal","counterNo":"31079","machineNo":"12338","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150023","category":"POS機","groupKey":"POS機_AP2336150023","assetDescription":"AP-3615 POS Terminal","counterNo":"18130","machineNo":"11148","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150024","category":"POS機","groupKey":"POS機_AP2336150024","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150025","category":"POS機","groupKey":"POS機_AP2336150025","assetDescription":"AP-3615 POS Terminal","counterNo":"70094","machineNo":"24711","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150026","category":"POS機","groupKey":"POS機_AP2336150026","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150027","category":"POS機","groupKey":"POS機_AP2336150027","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150028","category":"POS機","groupKey":"POS機_AP2336150028","assetDescription":"AP-3615 POS Terminal","counterNo":"70060","machineNo":"24716","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150029","category":"POS機","groupKey":"POS機_AP2336150029","assetDescription":"AP-3615 POS Terminal","counterNo":"10021","machineNo":"11122","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150030","category":"POS機","groupKey":"POS機_AP2336150030","assetDescription":"AP-3615 POS Terminal","counterNo":"75188","machineNo":"24726","merchantCode":null,"assetStatus":"GO創繹雞蛋仔","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-03 11:33:14","changeCount":1,"lastChangeDate":"2026-07-31"},{"terminalId":"AP2336150031","category":"POS機","groupKey":"POS機_AP2336150031","assetDescription":"AP-3615 POS Terminal","counterNo":"21074","machineNo":"12236","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150032","category":"POS機","groupKey":"POS機_AP2336150032","assetDescription":"AP-3615 POS Terminal","counterNo":"12010","machineNo":"11107","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150033","category":"POS機","groupKey":"POS機_AP2336150033","assetDescription":"AP-3615 POS Terminal","counterNo":"10019","machineNo":"11112","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150034","category":"POS機","groupKey":"POS機_AP2336150034","assetDescription":"AP-3615 POS Terminal","counterNo":"69611","machineNo":"24605","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150035","category":"POS機","groupKey":"POS機_AP2336150035","assetDescription":"AP-3615 POS Terminal","counterNo":"10020","machineNo":"11117","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150036","category":"POS機","groupKey":"POS機_AP2336150036","assetDescription":"AP-3615 POS Terminal","counterNo":"10012","machineNo":"11120","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150037","category":"POS機","groupKey":"POS機_AP2336150037","assetDescription":"AP-3615 POS Terminal","counterNo":"10011","machineNo":"11121","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150038","category":"POS機","groupKey":"POS機_AP2336150038","assetDescription":"AP-3615 POS Terminal","counterNo":"70092","machineNo":"24347","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150039","category":"POS機","groupKey":"POS機_AP2336150039","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150040","category":"POS機","groupKey":"POS機_AP2336150040","assetDescription":"AP-3615 POS Terminal","counterNo":"75011","machineNo":"24743","merchantCode":null,"assetStatus":"奇華食品","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-21 10:47:20","changeCount":3,"lastChangeDate":"2026-08-20"},{"terminalId":"AP2336150041","category":"POS機","groupKey":"POS機_AP2336150041","assetDescription":"AP-3615 POS Terminal","counterNo":"20039","machineNo":"12237","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150042","category":"POS機","groupKey":"POS機_AP2336150042","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150043","category":"POS機","groupKey":"POS機_AP2336150043","assetDescription":"AP-3615 POS Terminal","counterNo":"70009","machineNo":"24745","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150044","category":"POS機","groupKey":"POS機_AP2336150044","assetDescription":"AP-3615 POS Terminal","counterNo":"13001","machineNo":"11108","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150045","category":"POS機","groupKey":"POS機_AP2336150045","assetDescription":"AP-3615 POS Terminal","counterNo":"56112","machineNo":"23574","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150046","category":"POS機","groupKey":"POS機_AP2336150046","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150047","category":"POS機","groupKey":"POS機_AP2336150047","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150048","category":"POS機","groupKey":"POS機_AP2336150048","assetDescription":"AP-3615 POS Terminal","counterNo":"50701","machineNo":"23543","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150049","category":"POS機","groupKey":"POS機_AP2336150049","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150050","category":"POS機","groupKey":"POS機_AP2336150050","assetDescription":"AP-3615 POS Terminal","counterNo":"18107","machineNo":"11114","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150051","category":"POS機","groupKey":"POS機_AP2336150051","assetDescription":"AP-3615 POS Terminal","counterNo":"21099","machineNo":"12203","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150052","category":"POS機","groupKey":"POS機_AP2336150052","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150053","category":"POS機","groupKey":"POS機_AP2336150053","assetDescription":"AP-3615 POS Terminal","counterNo":"10018","machineNo":"11111","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150054","category":"POS機","groupKey":"POS機_AP2336150054","assetDescription":"AP-3615 POS Terminal","counterNo":"11017","machineNo":"11144","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150055","category":"POS機","groupKey":"POS機_AP2336150055","assetDescription":"AP-3615 POS Terminal","counterNo":"14001","machineNo":"11113","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150056","category":"POS機","groupKey":"POS機_AP2336150056","assetDescription":"AP-3615 POS Terminal","counterNo":"10014","machineNo":"11118","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150057","category":"POS機","groupKey":"POS機_AP2336150057","assetDescription":"AP-3615 POS Terminal","counterNo":"75113","machineNo":"24724","merchantCode":null,"assetStatus":"元祖食品","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-21 10:47:20","changeCount":1,"lastChangeDate":"2026-08-20"},{"terminalId":"AP2336150058","category":"POS機","groupKey":"POS機_AP2336150058","assetDescription":"AP-3615 POS Terminal","counterNo":"12023","machineNo":"11124","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150059","category":"POS機","groupKey":"POS機_AP2336150059","assetDescription":"AP-3615 POS Terminal","counterNo":"10007","machineNo":"11105","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150060","category":"POS機","groupKey":"POS機_AP2336150060","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150061","category":"POS機","groupKey":"POS機_AP2336150061","assetDescription":"AP-3615 POS Terminal","counterNo":"12012","machineNo":"11104","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150062","category":"POS機","groupKey":"POS機_AP2336150062","assetDescription":"AP-3615 POS Terminal","counterNo":"A0001","machineNo":"11198","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150063","category":"POS機","groupKey":"POS機_AP2336150063","assetDescription":"AP-3615 POS Terminal","counterNo":"A0003","machineNo":"12299","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150064","category":"POS機","groupKey":"POS機_AP2336150064","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150065","category":"POS機","groupKey":"POS機_AP2336150065","assetDescription":"AP-3615 POS Terminal","counterNo":"12022","machineNo":"11127","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150066","category":"POS機","groupKey":"POS機_AP2336150066","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150067","category":"POS機","groupKey":"POS機_AP2336150067","assetDescription":"AP-3615 POS Terminal","counterNo":"20039","machineNo":"12240","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150068","category":"POS機","groupKey":"POS機_AP2336150068","assetDescription":"AP-3615 POS Terminal","counterNo":"75212","machineNo":"24717","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150069","category":"POS機","groupKey":"POS機_AP2336150069","assetDescription":"AP-3615 POS Terminal","counterNo":"70059","machineNo":"24719","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150070","category":"POS機","groupKey":"POS機_AP2336150070","assetDescription":"AP-3615 POS Terminal","counterNo":"21098","machineNo":"12232","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150071","category":"POS機","groupKey":"POS機_AP2336150071","assetDescription":"AP-3615 POS Terminal","counterNo":"69303","machineNo":"24604","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150072","category":"POS機","groupKey":"POS機_AP2336150072","assetDescription":"AP-3615 POS Terminal","counterNo":"10023","machineNo":"11135","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150073","category":"POS機","groupKey":"POS機_AP2336150073","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150074","category":"POS機","groupKey":"POS機_AP2336150074","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150075","category":"POS機","groupKey":"POS機_AP2336150075","assetDescription":"AP-3615 POS Terminal","counterNo":"50021","machineNo":"23524","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150076","category":"POS機","groupKey":"POS機_AP2336150076","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150077","category":"POS機","groupKey":"POS機_AP2336150077","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":"46202","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150078","category":"POS機","groupKey":"POS機_AP2336150078","assetDescription":"AP-3615 POS Terminal","counterNo":"70101","machineNo":"24709","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150079","category":"POS機","groupKey":"POS機_AP2336150079","assetDescription":"AP-3615 POS Terminal","counterNo":"69403","machineNo":"24607","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150080","category":"POS機","groupKey":"POS機_AP2336150080","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150081","category":"POS機","groupKey":"POS機_AP2336150081","assetDescription":"POS","counterNo":"69201","machineNo":"24608","merchantCode":null,"assetStatus":"","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-03 12:09:41","changeCount":1,"lastChangeDate":"2026-08-02"},{"terminalId":"AP2336150082","category":"POS機","groupKey":"POS機_AP2336150082","assetDescription":"AP-3615 POS Terminal","counterNo":"70092","machineNo":"24727","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150083","category":"POS機","groupKey":"POS機_AP2336150083","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150084","category":"POS機","groupKey":"POS機_AP2336150084","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150085","category":"POS機","groupKey":"POS機_AP2336150085","assetDescription":"AP-3615 POS Terminal","counterNo":"69203","machineNo":"24614","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150086","category":"POS機","groupKey":"POS機_AP2336150086","assetDescription":"AP-3615 POS Terminal","counterNo":"21135","machineNo":"12204","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150087","category":"POS機","groupKey":"POS機_AP2336150087","assetDescription":"AP-3615 POS Terminal","counterNo":"56119","machineNo":"23552","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150088","category":"POS機","groupKey":"POS機_AP2336150088","assetDescription":"AP-3615 POS Terminal","counterNo":"69502","machineNo":"24613","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150089","category":"POS機","groupKey":"POS機_AP2336150089","assetDescription":"AP-3615 POS Terminal","counterNo":"21126","machineNo":"12219","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150090","category":"POS機","groupKey":"POS機_AP2336150090","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150091","category":"POS機","groupKey":"POS機_AP2336150091","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150092","category":"POS機","groupKey":"POS機_AP2336150092","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":"12218","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150093","category":"POS機","groupKey":"POS機_AP2336150093","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150094","category":"POS機","groupKey":"POS機_AP2336150094","assetDescription":"AP-3615 POS Terminal","counterNo":"70072","machineNo":"24620","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150095","category":"POS機","groupKey":"POS機_AP2336150095","assetDescription":"AP-3615 POS Terminal","counterNo":"21128","machineNo":"12206","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150096","category":"POS機","groupKey":"POS機_AP2336150096","assetDescription":"AP-3615 POS Terminal","counterNo":"70068","machineNo":"24502","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150097","category":"POS機","groupKey":"POS機_AP2336150097","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150098","category":"POS機","groupKey":"POS機_AP2336150098","assetDescription":"AP-3615 POS Terminal","counterNo":"20049","machineNo":"12207","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150099","category":"POS機","groupKey":"POS機_AP2336150099","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150100","category":"POS機","groupKey":"POS機_AP2336150100","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150101","category":"POS機","groupKey":"POS機_AP2336150101","assetDescription":"AP-3615 POS Terminal","counterNo":"30093","machineNo":"12343","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150102","category":"POS機","groupKey":"POS機_AP2336150102","assetDescription":"AP-3615 POS Terminal","counterNo":"18129","machineNo":"11126","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150103","category":"POS機","groupKey":"POS機_AP2336150103","assetDescription":"AP-3615 POS Terminal","counterNo":"10003","machineNo":"11101","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150104","category":"POS機","groupKey":"POS機_AP2336150104","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150105","category":"POS機","groupKey":"POS機_AP2336150105","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150106","category":"POS機","groupKey":"POS機_AP2336150106","assetDescription":"AP-3615 POS Terminal","counterNo":"30001","machineNo":"12308","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150107","category":"POS機","groupKey":"POS機_AP2336150107","assetDescription":"AP-3615 POS Terminal","counterNo":"21129","machineNo":"12211","merchantCode":null,"assetStatus":"Le Polka","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-12 12:18:30","changeCount":2,"lastChangeDate":"2026-08-11"},{"terminalId":"AP2336150108","category":"POS機","groupKey":"POS機_AP2336150108","assetDescription":"AP-3615 POS Terminal","counterNo":"56115","machineNo":"23547","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150109","category":"POS機","groupKey":"POS機_AP2336150109","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150110","category":"POS機","groupKey":"POS機_AP2336150110","assetDescription":"AP-3615 POS Terminal","counterNo":"69614","machineNo":"24612","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150111","category":"POS機","groupKey":"POS機_AP2336150111","assetDescription":"AP-3615 POS Terminal","counterNo":"10016","machineNo":"11115","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150112","category":"POS機","groupKey":"POS機_AP2336150112","assetDescription":"AP-3615 POS Terminal","counterNo":"67504","machineNo":"24623","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150113","category":"POS機","groupKey":"POS機_AP2336150113","assetDescription":"AP-3615 POS Terminal","counterNo":"70013","machineNo":"24706","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150114","category":"POS機","groupKey":"POS機_AP2336150114","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150115","category":"POS機","groupKey":"POS機_AP2336150115","assetDescription":"AP-3615 POS Terminal","counterNo":"12009","machineNo":"11132","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150116","category":"POS機","groupKey":"POS機_AP2336150116","assetDescription":"AP-3615 POS Terminal","counterNo":"70076","machineNo":"24201","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150117","category":"POS機","groupKey":"POS機_AP2336150117","assetDescription":"AP-3615 POS Terminal","counterNo":"11015","machineNo":"11137","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150118","category":"POS機","groupKey":"POS機_AP2336150118","assetDescription":"AP-3615 POS Terminal","counterNo":"70012","machineNo":"24704","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150119","category":"POS機","groupKey":"POS機_AP2336150119","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150120","category":"POS機","groupKey":"POS機_AP2336150120","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150121","category":"POS機","groupKey":"POS機_AP2336150121","assetDescription":"AP-3615 POS Terminal","counterNo":"21127","machineNo":"12221","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150123","category":"POS機","groupKey":"POS機_AP2336150123","assetDescription":"AP-3615 POS Terminal","counterNo":"13009","machineNo":"11125","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150124","category":"POS機","groupKey":"POS機_AP2336150124","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150125","category":"POS機","groupKey":"POS機_AP2336150125","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150126","category":"POS機","groupKey":"POS機_AP2336150126","assetDescription":"AP-3615 POS Terminal","counterNo":"70025","machineNo":"24701","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150127","category":"POS機","groupKey":"POS機_AP2336150127","assetDescription":"AP-3615 POS Terminal","counterNo":"21100","machineNo":"12213","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150128","category":"POS機","groupKey":"POS機_AP2336150128","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150129","category":"POS機","groupKey":"POS機_AP2336150129","assetDescription":"AP-3615 POS Terminal","counterNo":"21123","machineNo":"12202","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150130","category":"POS機","groupKey":"POS機_AP2336150130","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":"23510","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150131","category":"POS機","groupKey":"POS機_AP2336150131","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150132","category":"POS機","groupKey":"POS機_AP2336150132","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150133","category":"POS機","groupKey":"POS機_AP2336150133","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150134","category":"POS機","groupKey":"POS機_AP2336150134","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150135","category":"POS機","groupKey":"POS機_AP2336150135","assetDescription":"AP-3615 POS Terminal","counterNo":"12020","machineNo":"11165","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150136","category":"POS機","groupKey":"POS機_AP2336150136","assetDescription":"AP-3615 POS Terminal","counterNo":"10013","machineNo":"11119","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150137","category":"POS機","groupKey":"POS機_AP2336150137","assetDescription":"AP-3615 POS Terminal","counterNo":"56112","machineNo":"23575","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150138","category":"POS機","groupKey":"POS機_AP2336150138","assetDescription":"AP-3615 POS Terminal","counterNo":"21134","machineNo":"12217","merchantCode":null,"assetStatus":"使用中","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150139","category":"POS機","groupKey":"POS機_AP2336150139","assetDescription":"AP-3615 POS Terminal","counterNo":"12024","machineNo":"11169","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150140","category":"POS機","groupKey":"POS機_AP2336150140","assetDescription":"AP-3615 POS Terminal","counterNo":"A0001","machineNo":"11196","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150141","category":"POS機","groupKey":"POS機_AP2336150141","assetDescription":"AP-3615 POS Terminal","counterNo":"11001","machineNo":"11145","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150142","category":"POS機","groupKey":"POS機_AP2336150142","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150143","category":"POS機","groupKey":"POS機_AP2336150143","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150144","category":"POS機","groupKey":"POS機_AP2336150144","assetDescription":"AP-3615 POS Terminal","counterNo":"70096","machineNo":"24707","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150145","category":"POS機","groupKey":"POS機_AP2336150145","assetDescription":"AP-3615 POS Terminal","counterNo":"50045","machineNo":"23523","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150146","category":"POS機","groupKey":"POS機_AP2336150146","assetDescription":"AP-3615 POS Terminal","counterNo":"68879","machineNo":"24619","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150147","category":"POS機","groupKey":"POS機_AP2336150147","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150148","category":"POS機","groupKey":"POS機_AP2336150148","assetDescription":"AP-3615 POS Terminal","counterNo":"21086","machineNo":"12223","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150149","category":"POS機","groupKey":"POS機_AP2336150149","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150150","category":"POS機","groupKey":"POS機_AP2336150150","assetDescription":"AP-3615 POS Terminal","counterNo":"20013","machineNo":"12229","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150151","category":"POS機","groupKey":"POS機_AP2336150151","assetDescription":"AP-3615 POS Terminal","counterNo":"12021","machineNo":"11147","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150152","category":"POS機","groupKey":"POS機_AP2336150152","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150153","category":"POS機","groupKey":"POS機_AP2336150153","assetDescription":"AP-3615 POS Terminal","counterNo":"70035","machineNo":"24350","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150155","category":"POS機","groupKey":"POS機_AP2336150155","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150156","category":"POS機","groupKey":"POS機_AP2336150156","assetDescription":"AP-3615 POS Terminal","counterNo":"68878","machineNo":"24602","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150157","category":"POS機","groupKey":"POS機_AP2336150157","assetDescription":"AP-3615 POS Terminal","counterNo":"68868","machineNo":"24609","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150158","category":"POS機","groupKey":"POS機_AP2336150158","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150159","category":"POS機","groupKey":"POS機_AP2336150159","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150160","category":"POS機","groupKey":"POS機_AP2336150160","assetDescription":"AP-3615 POS Terminal","counterNo":"70027","machineNo":"24741","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150161","category":"POS機","groupKey":"POS機_AP2336150161","assetDescription":"AP-3615 POS Terminal","counterNo":"56117","machineNo":"23545","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150162","category":"POS機","groupKey":"POS機_AP2336150162","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150163","category":"POS機","groupKey":"POS機_AP2336150163","assetDescription":"AP-3615 POS Terminal","counterNo":"69615","machineNo":"24622","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150164","category":"POS機","groupKey":"POS機_AP2336150164","assetDescription":"AP-3615 POS Terminal","counterNo":"70026","machineNo":"24740","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150165","category":"POS機","groupKey":"POS機_AP2336150165","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150166","category":"POS機","groupKey":"POS機_AP2336150166","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150167","category":"POS機","groupKey":"POS機_AP2336150167","assetDescription":"AP-3615 POS Terminal","counterNo":"50103","machineNo":"23549","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150168","category":"POS機","groupKey":"POS機_AP2336150168","assetDescription":"AP-3615 POS Terminal","counterNo":"56118","machineNo":"23546","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150169","category":"POS機","groupKey":"POS機_AP2336150169","assetDescription":"AP-3615 POS Terminal","counterNo":"15003","machineNo":"11128","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150170","category":"POS機","groupKey":"POS機_AP2336150170","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150171","category":"POS機","groupKey":"POS機_AP2336150171","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150172","category":"POS機","groupKey":"POS機_AP2336150172","assetDescription":"AP-3615 POS Terminal","counterNo":"75224","machineNo":"24721","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150173","category":"POS機","groupKey":"POS機_AP2336150173","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150175","category":"POS機","groupKey":"POS機_AP2336150175","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150176","category":"POS機","groupKey":"POS機_AP2336150176","assetDescription":"AP-3615 POS Terminal","counterNo":"70093","machineNo":"24710","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150177","category":"POS機","groupKey":"POS機_AP2336150177","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150178","category":"POS機","groupKey":"POS機_AP2336150178","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150179","category":"POS機","groupKey":"POS機_AP2336150179","assetDescription":"AP-3615 POS Terminal","counterNo":"00002","machineNo":"46901","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150180","category":"POS機","groupKey":"POS機_AP2336150180","assetDescription":"AP-3615 POS Terminal","counterNo":"21114","machineNo":"12201","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150181","category":"POS機","groupKey":"POS機_AP2336150181","assetDescription":"AP-3615 POS Terminal","counterNo":"70063","machineNo":"24735","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150182","category":"POS機","groupKey":"POS機_AP2336150182","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150183","category":"POS機","groupKey":"POS機_AP2336150183","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150184","category":"POS機","groupKey":"POS機_AP2336150184","assetDescription":"AP-3615 POS Terminal","counterNo":"70086","machineNo":"24351","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150185","category":"POS機","groupKey":"POS機_AP2336150185","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150186","category":"POS機","groupKey":"POS機_AP2336150186","assetDescription":"AP-3615 POS Terminal","counterNo":"70095","machineNo":"24501","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150187","category":"POS機","groupKey":"POS機_AP2336150187","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150188","category":"POS機","groupKey":"POS機_AP2336150188","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150189","category":"POS機","groupKey":"POS機_AP2336150189","assetDescription":"AP-3615 POS Terminal","counterNo":"31018","machineNo":"12344","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150190","category":"POS機","groupKey":"POS機_AP2336150190","assetDescription":"AP-3615 POS Terminal","counterNo":"70092","machineNo":"24346","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150191","category":"POS機","groupKey":"POS機_AP2336150191","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150192","category":"POS機","groupKey":"POS機_AP2336150192","assetDescription":"AP-3615 POS Terminal","counterNo":"20039","machineNo":"12239","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150193","category":"POS機","groupKey":"POS機_AP2336150193","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150194","category":"POS機","groupKey":"POS機_AP2336150194","assetDescription":"AP-3615 POS Terminal","counterNo":"30042","machineNo":"12302","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150195","category":"POS機","groupKey":"POS機_AP2336150195","assetDescription":"AP-3615 POS Terminal","counterNo":"50026","machineNo":"23536","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150196","category":"POS機","groupKey":"POS機_AP2336150196","assetDescription":"AP-3615 POS Terminal","counterNo":"50107","machineNo":"23508","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150197","category":"POS機","groupKey":"POS機_AP2336150197","assetDescription":"AP-3615 POS Terminal","counterNo":"21124","machineNo":"12222","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150198","category":"POS機","groupKey":"POS機_AP2336150198","assetDescription":"AP-3615 POS Terminal","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150199","category":"POS機","groupKey":"POS機_AP2336150199","assetDescription":"AP-3615 POS Terminal","counterNo":"70028","machineNo":"24714","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"AP2336150200","category":"POS機","groupKey":"POS機_AP2336150200","assetDescription":"AP-3615 POS Terminal","counterNo":"50080","machineNo":"23504","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724POS.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615779","category":"台新刷卡機","groupKey":"台新刷卡機_64615779","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615780","category":"台新刷卡機","groupKey":"台新刷卡機_64615780","assetDescription":"V3C","counterNo":"70077","machineNo":"24203","merchantCode":"000812000119221","assetStatus":"真珠台灣家味","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-12 14:47:10","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"64615781","category":"台新刷卡機","groupKey":"台新刷卡機_64615781","assetDescription":"V3C","counterNo":"67504","machineNo":"24624","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615784","category":"台新刷卡機","groupKey":"台新刷卡機_64615784","assetDescription":"V3C","counterNo":"56119","machineNo":"23552","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615847","category":"台新刷卡機","groupKey":"台新刷卡機_64615847","assetDescription":"V3C","counterNo":"21074","machineNo":"12236","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615848","category":"台新刷卡機","groupKey":"台新刷卡機_64615848","assetDescription":"V3C","counterNo":"56115","machineNo":"23547","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615849","category":"台新刷卡機","groupKey":"台新刷卡機_64615849","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615850","category":"台新刷卡機","groupKey":"台新刷卡機_64615850","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260807台新刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"64615851","category":"台新刷卡機","groupKey":"台新刷卡機_64615851","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615852","category":"台新刷卡機","groupKey":"台新刷卡機_64615852","assetDescription":"V3C","counterNo":"21114","machineNo":"12201","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615853","category":"台新刷卡機","groupKey":"台新刷卡機_64615853","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615854","category":"台新刷卡機","groupKey":"台新刷卡機_64615854","assetDescription":"V3C","counterNo":"50026","machineNo":"23536","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615855","category":"台新刷卡機","groupKey":"台新刷卡機_64615855","assetDescription":"V3C","counterNo":"20049","machineNo":"12207","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615856","category":"台新刷卡機","groupKey":"台新刷卡機_64615856","assetDescription":"V3C","counterNo":"18107","machineNo":"11114","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260806台新刷卡機資產 .xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615857","category":"台新刷卡機","groupKey":"台新刷卡機_64615857","assetDescription":"V3C","counterNo":"50107","machineNo":"23508","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615858","category":"台新刷卡機","groupKey":"台新刷卡機_64615858","assetDescription":"V3C","counterNo":"31018","machineNo":"12344","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615859","category":"台新刷卡機","groupKey":"台新刷卡機_64615859","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615860","category":"台新刷卡機","groupKey":"台新刷卡機_64615860","assetDescription":"V3C","counterNo":"12021","machineNo":"11147","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615861","category":"台新刷卡機","groupKey":"台新刷卡機_64615861","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615862","category":"台新刷卡機","groupKey":"台新刷卡機_64615862","assetDescription":"V3C","counterNo":"20013","machineNo":"12229","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615863","category":"台新刷卡機","groupKey":"台新刷卡機_64615863","assetDescription":"V3C","counterNo":"11001","machineNo":"11145","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260808台新刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"64615864","category":"台新刷卡機","groupKey":"台新刷卡機_64615864","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260807台新刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"64615865","category":"台新刷卡機","groupKey":"台新刷卡機_64615865","assetDescription":"V3C","counterNo":"20039","machineNo":"12240","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615866","category":"台新刷卡機","groupKey":"台新刷卡機_64615866","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260808台新刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"64615867","category":"台新刷卡機","groupKey":"台新刷卡機_64615867","assetDescription":"V3C","counterNo":"11015","machineNo":"11137","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615868","category":"台新刷卡機","groupKey":"台新刷卡機_64615868","assetDescription":"V3C","counterNo":"10007","machineNo":"11105","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615869","category":"台新刷卡機","groupKey":"台新刷卡機_64615869","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260808台新刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"64615870","category":"台新刷卡機","groupKey":"台新刷卡機_64615870","assetDescription":"V3C","counterNo":"12009","machineNo":"11132","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615871","category":"台新刷卡機","groupKey":"台新刷卡機_64615871","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615872","category":"台新刷卡機","groupKey":"台新刷卡機_64615872","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615873","category":"台新刷卡機","groupKey":"台新刷卡機_64615873","assetDescription":"V3C","counterNo":"69303","machineNo":"24604","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615874","category":"台新刷卡機","groupKey":"台新刷卡機_64615874","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615875","category":"台新刷卡機","groupKey":"台新刷卡機_64615875","assetDescription":"V3C","counterNo":"50045","machineNo":"23523","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615876","category":"台新刷卡機","groupKey":"台新刷卡機_64615876","assetDescription":"V3C","counterNo":"69502","machineNo":"24613","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615877","category":"台新刷卡機","groupKey":"台新刷卡機_64615877","assetDescription":"V3C","counterNo":"69403","machineNo":"24607","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615878","category":"台新刷卡機","groupKey":"台新刷卡機_64615878","assetDescription":"V3C","counterNo":"69203","machineNo":"24614","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615879","category":"台新刷卡機","groupKey":"台新刷卡機_64615879","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615880","category":"台新刷卡機","groupKey":"台新刷卡機_64615880","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"","lastCommitDate":"2026-08-06 09:26:19","changeCount":1,"lastChangeDate":"2026-08-05"},{"terminalId":"64615881","category":"台新刷卡機","groupKey":"台新刷卡機_64615881","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615882","category":"台新刷卡機","groupKey":"台新刷卡機_64615882","assetDescription":"V3C","counterNo":"10011","machineNo":"11121","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615883","category":"台新刷卡機","groupKey":"台新刷卡機_64615883","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260808台新刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"64615886","category":"台新刷卡機","groupKey":"台新刷卡機_64615886","assetDescription":"V3C","counterNo":"69614","machineNo":"24612","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615887","category":"台新刷卡機","groupKey":"台新刷卡機_64615887","assetDescription":"V3C","counterNo":"10023","machineNo":"11135","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615888","category":"台新刷卡機","groupKey":"台新刷卡機_64615888","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260807台新刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"64615889","category":"台新刷卡機","groupKey":"台新刷卡機_64615889","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260808台新刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"64615890","category":"台新刷卡機","groupKey":"台新刷卡機_64615890","assetDescription":"V3C","counterNo":"14001","machineNo":"11113","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615891","category":"台新刷卡機","groupKey":"台新刷卡機_64615891","assetDescription":"V3C","counterNo":"50021","machineNo":"23524","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615892","category":"台新刷卡機","groupKey":"台新刷卡機_64615892","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615893","category":"台新刷卡機","groupKey":"台新刷卡機_64615893","assetDescription":"V3C","counterNo":"15003","machineNo":"11128","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260806台新刷卡機資產 .xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615895","category":"台新刷卡機","groupKey":"台新刷卡機_64615895","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615896","category":"台新刷卡機","groupKey":"台新刷卡機_64615896","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615897","category":"台新刷卡機","groupKey":"台新刷卡機_64615897","assetDescription":"V3C","counterNo":"10012","machineNo":"11120","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615898","category":"台新刷卡機","groupKey":"台新刷卡機_64615898","assetDescription":"V3C","counterNo":"10019","machineNo":"11112","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615899","category":"台新刷卡機","groupKey":"台新刷卡機_64615899","assetDescription":"V3C","counterNo":"10020","machineNo":"11117","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615900","category":"台新刷卡機","groupKey":"台新刷卡機_64615900","assetDescription":"V3C","counterNo":"10021","machineNo":"11122","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615901","category":"台新刷卡機","groupKey":"台新刷卡機_64615901","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260807台新刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"64615902","category":"台新刷卡機","groupKey":"台新刷卡機_64615902","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260807台新刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"64615903","category":"台新刷卡機","groupKey":"台新刷卡機_64615903","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615904","category":"台新刷卡機","groupKey":"台新刷卡機_64615904","assetDescription":"V3C","counterNo":"10013","machineNo":"11119","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615905","category":"台新刷卡機","groupKey":"台新刷卡機_64615905","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615907","category":"台新刷卡機","groupKey":"台新刷卡機_64615907","assetDescription":"V3C","counterNo":"50701","machineNo":"23543","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615908","category":"台新刷卡機","groupKey":"台新刷卡機_64615908","assetDescription":"V3C","counterNo":"21100","machineNo":"12213","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615909","category":"台新刷卡機","groupKey":"台新刷卡機_64615909","assetDescription":"V3C","counterNo":"20039","machineNo":"12238","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615910","category":"台新刷卡機","groupKey":"台新刷卡機_64615910","assetDescription":"V3C","counterNo":"21098","machineNo":"12232","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615911","category":"台新刷卡機","groupKey":"台新刷卡機_64615911","assetDescription":"V3C","counterNo":"21126","machineNo":"12219","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615913","category":"台新刷卡機","groupKey":"台新刷卡機_64615913","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615914","category":"台新刷卡機","groupKey":"台新刷卡機_64615914","assetDescription":"V3C","counterNo":"12022","machineNo":"11127","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260808台新刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"64615915","category":"台新刷卡機","groupKey":"台新刷卡機_64615915","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615916","category":"台新刷卡機","groupKey":"台新刷卡機_64615916","assetDescription":"V3C","counterNo":"69615","machineNo":"24622","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615917","category":"台新刷卡機","groupKey":"台新刷卡機_64615917","assetDescription":"V3C","counterNo":"21127","machineNo":"12203","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260807台新刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"64615918","category":"台新刷卡機","groupKey":"台新刷卡機_64615918","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615919","category":"台新刷卡機","groupKey":"台新刷卡機_64615919","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615920","category":"台新刷卡機","groupKey":"台新刷卡機_64615920","assetDescription":"V3C","counterNo":"12024","machineNo":"11169","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615921","category":"台新刷卡機","groupKey":"台新刷卡機_64615921","assetDescription":"V3C","counterNo":"A0001","machineNo":"11196","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615922","category":"台新刷卡機","groupKey":"台新刷卡機_64615922","assetDescription":"V3C","counterNo":"10014","machineNo":"11118","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260807台新刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"64615923","category":"台新刷卡機","groupKey":"台新刷卡機_64615923","assetDescription":"V3C","counterNo":"10018","machineNo":"11111","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260807台新刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"64615924","category":"台新刷卡機","groupKey":"台新刷卡機_64615924","assetDescription":"V3C","counterNo":"75011","machineNo":"24743","merchantCode":null,"assetStatus":"奇華食品","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-21 10:47:20","changeCount":2,"lastChangeDate":"2026-08-20"},{"terminalId":"64615925","category":"台新刷卡機","groupKey":"台新刷卡機_64615925","assetDescription":"V3C","counterNo":"56118","machineNo":"23546","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615926","category":"台新刷卡機","groupKey":"台新刷卡機_64615926","assetDescription":"V3C","counterNo":"68868","machineNo":"24609","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615927","category":"台新刷卡機","groupKey":"台新刷卡機_64615927","assetDescription":"V3C","counterNo":"15002","machineNo":"11149","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260808台新刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"64615928","category":"台新刷卡機","groupKey":"台新刷卡機_64615928","assetDescription":"V3C","counterNo":"11017","machineNo":"11144","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260807台新刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"64615929","category":"台新刷卡機","groupKey":"台新刷卡機_64615929","assetDescription":"V3C","counterNo":"56117","machineNo":"23545","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615930","category":"台新刷卡機","groupKey":"台新刷卡機_64615930","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615931","category":"台新刷卡機","groupKey":"台新刷卡機_64615931","assetDescription":"V3C","counterNo":"70092","machineNo":"24347","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615933","category":"台新刷卡機","groupKey":"台新刷卡機_64615933","assetDescription":"V3C","counterNo":"21124","machineNo":"12222","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615934","category":"台新刷卡機","groupKey":"台新刷卡機_64615934","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615935","category":"台新刷卡機","groupKey":"台新刷卡機_64615935","assetDescription":"V3C","counterNo":"75224","machineNo":"24721","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615936","category":"台新刷卡機","groupKey":"台新刷卡機_64615936","assetDescription":"V3C","counterNo":"21123","machineNo":"12202","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615937","category":"台新刷卡機","groupKey":"台新刷卡機_64615937","assetDescription":"V3C","counterNo":"20039","machineNo":"12239","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615938","category":"台新刷卡機","groupKey":"台新刷卡機_64615938","assetDescription":"V3C","counterNo":"21129","machineNo":"12211","merchantCode":"000812660111790","assetStatus":"Le Polka","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-12 12:18:30","changeCount":2,"lastChangeDate":"2026-08-11"},{"terminalId":"64615939","category":"台新刷卡機","groupKey":"台新刷卡機_64615939","assetDescription":"V3C","counterNo":"20039","machineNo":"12237","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615940","category":"台新刷卡機","groupKey":"台新刷卡機_64615940","assetDescription":"V3C","counterNo":"75113","machineNo":"24724","merchantCode":null,"assetStatus":"元祖食品","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-21 10:47:20","changeCount":2,"lastChangeDate":"2026-08-20"},{"terminalId":"64615941","category":"台新刷卡機","groupKey":"台新刷卡機_64615941","assetDescription":"V3C","counterNo":null,"machineNo":"12299","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615942","category":"台新刷卡機","groupKey":"台新刷卡機_64615942","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615943","category":"台新刷卡機","groupKey":"台新刷卡機_64615943","assetDescription":"台新刷卡機","counterNo":"69201","machineNo":"24608","merchantCode":null,"assetStatus":"","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-03 12:09:41","changeCount":1,"lastChangeDate":"2026-08-02"},{"terminalId":"64615944","category":"台新刷卡機","groupKey":"台新刷卡機_64615944","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615945","category":"台新刷卡機","groupKey":"台新刷卡機_64615945","assetDescription":"V3C","counterNo":"31079","machineNo":"12338","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615946","category":"台新刷卡機","groupKey":"台新刷卡機_64615946","assetDescription":"V3C","counterNo":"68878","machineNo":"24602","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615947","category":"台新刷卡機","groupKey":"台新刷卡機_64615947","assetDescription":"V3C","counterNo":"30001","machineNo":"12308","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615948","category":"台新刷卡機","groupKey":"台新刷卡機_64615948","assetDescription":"V3C","counterNo":"13001","machineNo":"11108","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260806台新刷卡機資產 .xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615949","category":"台新刷卡機","groupKey":"台新刷卡機_64615949","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615950","category":"台新刷卡機","groupKey":"台新刷卡機_64615950","assetDescription":"V3C","counterNo":"50103","machineNo":"23549","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615951","category":"台新刷卡機","groupKey":"台新刷卡機_64615951","assetDescription":"V3C","counterNo":"12010","machineNo":"11107","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615952","category":"台新刷卡機","groupKey":"台新刷卡機_64615952","assetDescription":"V3C","counterNo":null,"machineNo":"23510","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615953","category":"台新刷卡機","groupKey":"台新刷卡機_64615953","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615954","category":"台新刷卡機","groupKey":"台新刷卡機_64615954","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615955","category":"台新刷卡機","groupKey":"台新刷卡機_64615955","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260806台新刷卡機資產 .xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615956","category":"台新刷卡機","groupKey":"台新刷卡機_64615956","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615957","category":"台新刷卡機","groupKey":"台新刷卡機_64615957","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615958","category":"台新刷卡機","groupKey":"台新刷卡機_64615958","assetDescription":"V3C","counterNo":"10003","machineNo":"11101","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615959","category":"台新刷卡機","groupKey":"台新刷卡機_64615959","assetDescription":"V3C","counterNo":"10016","machineNo":"11115","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615960","category":"台新刷卡機","groupKey":"台新刷卡機_64615960","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260806台新刷卡機資產 .xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615961","category":"台新刷卡機","groupKey":"台新刷卡機_64615961","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260806台新刷卡機資產 .xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615962","category":"台新刷卡機","groupKey":"台新刷卡機_64615962","assetDescription":"V3C","counterNo":"67504","machineNo":"24623","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615963","category":"台新刷卡機","groupKey":"台新刷卡機_64615963","assetDescription":"V3C","counterNo":"67504","machineNo":"24625","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615964","category":"台新刷卡機","groupKey":"台新刷卡機_64615964","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615965","category":"台新刷卡機","groupKey":"台新刷卡機_64615965","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615966","category":"台新刷卡機","groupKey":"台新刷卡機_64615966","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615967","category":"台新刷卡機","groupKey":"台新刷卡機_64615967","assetDescription":"V3C","counterNo":"30093","machineNo":"12343","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615968","category":"台新刷卡機","groupKey":"台新刷卡機_64615968","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615969","category":"台新刷卡機","groupKey":"台新刷卡機_64615969","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260806台新刷卡機資產 .xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615970","category":"台新刷卡機","groupKey":"台新刷卡機_64615970","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615971","category":"台新刷卡機","groupKey":"台新刷卡機_64615971","assetDescription":"V3C","counterNo":"21128","machineNo":"12206","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615972","category":"台新刷卡機","groupKey":"台新刷卡機_64615972","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260808台新刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"64615973","category":"台新刷卡機","groupKey":"台新刷卡機_64615973","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615974","category":"台新刷卡機","groupKey":"台新刷卡機_64615974","assetDescription":"V3C","counterNo":"21135","machineNo":"12204","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615975","category":"台新刷卡機","groupKey":"台新刷卡機_64615975","assetDescription":"V3C","counterNo":"18129","machineNo":"11126","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615976","category":"台新刷卡機","groupKey":"台新刷卡機_64615976","assetDescription":"V3C","counterNo":"56112","machineNo":"23575","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615977","category":"台新刷卡機","groupKey":"台新刷卡機_64615977","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615978","category":"台新刷卡機","groupKey":"台新刷卡機_64615978","assetDescription":"V3C","counterNo":"12012","machineNo":"11104","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260808台新刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"64615979","category":"台新刷卡機","groupKey":"台新刷卡機_64615979","assetDescription":"V3C","counterNo":null,"machineNo":"46202","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615980","category":"台新刷卡機","groupKey":"台新刷卡機_64615980","assetDescription":"V3C","counterNo":"69611","machineNo":"24605","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615981","category":"台新刷卡機","groupKey":"台新刷卡機_64615981","assetDescription":"V3C","counterNo":"12020","machineNo":"11165","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260806台新刷卡機資產 .xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615982","category":"台新刷卡機","groupKey":"台新刷卡機_64615982","assetDescription":"V3C","counterNo":"21134","machineNo":"12217","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615983","category":"台新刷卡機","groupKey":"台新刷卡機_64615983","assetDescription":"V3C","counterNo":"56112","machineNo":"23574","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615984","category":"台新刷卡機","groupKey":"台新刷卡機_64615984","assetDescription":"V3C","counterNo":"21099","machineNo":"12203","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260807台新刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"64615985","category":"台新刷卡機","groupKey":"台新刷卡機_64615985","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260810台新刷卡機資產.xlsx","lastCommitDate":"2026-08-12 10:10:30","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"64615986","category":"台新刷卡機","groupKey":"台新刷卡機_64615986","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64615987","category":"台新刷卡機","groupKey":"台新刷卡機_64615987","assetDescription":"V3C","counterNo":"13009","machineNo":"11125","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260806台新刷卡機資產 .xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64615988","category":"台新刷卡機","groupKey":"台新刷卡機_64615988","assetDescription":"V3C","counterNo":"70012","machineNo":"24704","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616001","category":"台新刷卡機","groupKey":"台新刷卡機_64616001","assetDescription":"V3C","counterNo":"70013","machineNo":"24706","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616006","category":"台新刷卡機","groupKey":"台新刷卡機_64616006","assetDescription":"V3C","counterNo":"70072","machineNo":"24620","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616007","category":"台新刷卡機","groupKey":"台新刷卡機_64616007","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119220","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616009","category":"台新刷卡機","groupKey":"台新刷卡機_64616009","assetDescription":"V3C","counterNo":"70063","machineNo":"24735","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616010","category":"台新刷卡機","groupKey":"台新刷卡機_64616010","assetDescription":"V3C","counterNo":"70025","machineNo":"24701","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616012","category":"台新刷卡機","groupKey":"台新刷卡機_64616012","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119220","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616013","category":"台新刷卡機","groupKey":"台新刷卡機_64616013","assetDescription":"V3C","counterNo":"75212","machineNo":"24717","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616014","category":"台新刷卡機","groupKey":"台新刷卡機_64616014","assetDescription":"V3C","counterNo":"70009","machineNo":"24745","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616015","category":"台新刷卡機","groupKey":"台新刷卡機_64616015","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119220","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616016","category":"台新刷卡機","groupKey":"台新刷卡機_64616016","assetDescription":"V3C","counterNo":"70097","machineNo":"24722","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616017","category":"台新刷卡機","groupKey":"台新刷卡機_64616017","assetDescription":"V3C","counterNo":"70096","machineNo":"24707","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616018","category":"台新刷卡機","groupKey":"台新刷卡機_64616018","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119220","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616019","category":"台新刷卡機","groupKey":"台新刷卡機_64616019","assetDescription":"V3C","counterNo":"70093","machineNo":"24710","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616021","category":"台新刷卡機","groupKey":"台新刷卡機_64616021","assetDescription":"V3C","counterNo":"70101","machineNo":"24709","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616022","category":"台新刷卡機","groupKey":"台新刷卡機_64616022","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119220","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616023","category":"台新刷卡機","groupKey":"台新刷卡機_64616023","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119220","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616024","category":"台新刷卡機","groupKey":"台新刷卡機_64616024","assetDescription":"V3C","counterNo":"70095","machineNo":"24501","merchantCode":"000812000119221","assetStatus":"","warehouseStock":false,"sourceFile":"20260810台新刷卡機資產.xlsx","lastCommitDate":"2026-08-12 10:10:30","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"64616025","category":"台新刷卡機","groupKey":"台新刷卡機_64616025","assetDescription":"V3C","counterNo":"70076","machineNo":"24201","merchantCode":"000812000119221","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616026","category":"台新刷卡機","groupKey":"台新刷卡機_64616026","assetDescription":"V3C","counterNo":"70092","machineNo":"24346","merchantCode":"000812000119221","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616027","category":"台新刷卡機","groupKey":"台新刷卡機_64616027","assetDescription":"V3C","counterNo":"70035","machineNo":"24350","merchantCode":"000812000119221","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616028","category":"台新刷卡機","groupKey":"台新刷卡機_64616028","assetDescription":"V3C","counterNo":"70068","machineNo":"24502","merchantCode":"000812000119221","assetStatus":"日式勝博殿炸豬排","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-12 14:47:10","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"64616029","category":"台新刷卡機","groupKey":"台新刷卡機_64616029","assetDescription":"V3C","counterNo":"70027","machineNo":"24741","merchantCode":"000812000119221","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616030","category":"台新刷卡機","groupKey":"台新刷卡機_64616030","assetDescription":"V3C","counterNo":"70026","machineNo":"24740","merchantCode":"000812000119221","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616031","category":"台新刷卡機","groupKey":"台新刷卡機_64616031","assetDescription":"V3C","counterNo":"70086","machineNo":"24351","merchantCode":"000812000119221","assetStatus":"","warehouseStock":false,"sourceFile":"20260810台新刷卡機資產.xlsx","lastCommitDate":"2026-08-12 10:10:30","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"64616032","category":"台新刷卡機","groupKey":"台新刷卡機_64616032","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119221","assetStatus":"倉庫庫存","warehouseStock":true,"sourceFile":"","lastCommitDate":"2026-08-12 14:47:10","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"64616183","category":"台新刷卡機","groupKey":"台新刷卡機_64616183","assetDescription":"V3C","counterNo":"21118","machineNo":"24610","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616184","category":"台新刷卡機","groupKey":"台新刷卡機_64616184","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616185","category":"台新刷卡機","groupKey":"台新刷卡機_64616185","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616186","category":"台新刷卡機","groupKey":"台新刷卡機_64616186","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616187","category":"台新刷卡機","groupKey":"台新刷卡機_64616187","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616198","category":"台新刷卡機","groupKey":"台新刷卡機_64616198","assetDescription":"V3C","counterNo":"21086","machineNo":"12223","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616200","category":"台新刷卡機","groupKey":"台新刷卡機_64616200","assetDescription":"V3C","counterNo":null,"machineNo":"12218","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616202","category":"台新刷卡機","groupKey":"台新刷卡機_64616202","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616203","category":"台新刷卡機","groupKey":"台新刷卡機_64616203","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616204","category":"台新刷卡機","groupKey":"台新刷卡機_64616204","assetDescription":"V3C","counterNo":"75188","machineNo":"24726","merchantCode":"000812660111790","assetStatus":"GO創繹雞蛋仔","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-03 11:33:14","changeCount":1,"lastChangeDate":"2026-07-31"},{"terminalId":"64616205","category":"台新刷卡機","groupKey":"台新刷卡機_64616205","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616206","category":"台新刷卡機","groupKey":"台新刷卡機_64616206","assetDescription":"V3C","counterNo":"12023","machineNo":"11124","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260808台新刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"64616207","category":"台新刷卡機","groupKey":"台新刷卡機_64616207","assetDescription":"V3C","counterNo":"18130","machineNo":"11148","merchantCode":"000812660111790","assetStatus":"","warehouseStock":false,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"64616208","category":"台新刷卡機","groupKey":"台新刷卡機_64616208","assetDescription":"V3C","counterNo":"50080","machineNo":"23504","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616209","category":"台新刷卡機","groupKey":"台新刷卡機_64616209","assetDescription":"V3C","counterNo":"70092","machineNo":"24727","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616213","category":"台新刷卡機","groupKey":"台新刷卡機_64616213","assetDescription":"V3C","counterNo":"68879","machineNo":"24619","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616214","category":"台新刷卡機","groupKey":"台新刷卡機_64616214","assetDescription":"V3C","counterNo":"50202","machineNo":"23509","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616215","category":"台新刷卡機","groupKey":"台新刷卡機_64616215","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812660111790","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616216","category":"台新刷卡機","groupKey":"台新刷卡機_64616216","assetDescription":"V3C","counterNo":"75226","machineNo":"24723","merchantCode":null,"assetStatus":"巧果","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-17 10:29:57","changeCount":1,"lastChangeDate":"2026-08-14"},{"terminalId":"64616218","category":"台新刷卡機","groupKey":"台新刷卡機_64616218","assetDescription":"V3C","counterNo":null,"machineNo":"11199","merchantCode":"000812660111790","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616219","category":"台新刷卡機","groupKey":"台新刷卡機_64616219","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119220","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616220","category":"台新刷卡機","groupKey":"台新刷卡機_64616220","assetDescription":"V3C","counterNo":"70094","machineNo":"24711","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64616221","category":"台新刷卡機","groupKey":"台新刷卡機_64616221","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119221","assetStatus":"倉庫庫存","warehouseStock":true,"sourceFile":"","lastCommitDate":"2026-08-12 14:47:10","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"64617525","category":"台新刷卡機","groupKey":"台新刷卡機_64617525","assetDescription":"V3C","counterNo":"70060","machineNo":"24716","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64617526","category":"台新刷卡機","groupKey":"台新刷卡機_64617526","assetDescription":"V3C","counterNo":"70028","machineNo":"24714","merchantCode":"000812000119220","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64617527","category":"台新刷卡機","groupKey":"台新刷卡機_64617527","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119220","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"64617528","category":"台新刷卡機","groupKey":"台新刷卡機_64617528","assetDescription":"V3C","counterNo":null,"machineNo":null,"merchantCode":"000812000119221","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724台新.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404096","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404096","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 19:03:57","changeCount":2,"lastChangeDate":"2026-07-28"},{"terminalId":"0001580601404097","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404097","assetDescription":"悠遊卡機CMAS","counterNo":"70063","machineNo":"24735","merchantCode":null,"assetStatus":"繼光香香雞","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"0001580601404098","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404098","assetDescription":"悠遊卡機CMAS","counterNo":"70086","machineNo":"24351","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404099","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404099","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404100","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404100","assetDescription":"悠遊卡機CMAS","counterNo":"70035","machineNo":"24350","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404101","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404101","assetDescription":"悠遊卡機CMAS","counterNo":"70092","machineNo":"24346","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404102","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404102","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404103","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404103","assetDescription":"悠遊卡機CMAS","counterNo":"70076","machineNo":"24201","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404104","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404104","assetDescription":"悠遊卡機CMAS","counterNo":"70026","machineNo":"24740","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404105","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404105","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404106","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404106","assetDescription":"悠遊卡機CMAS","counterNo":"70092","machineNo":"24727","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404107","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404107","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404108","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404108","assetDescription":"悠遊卡機CMAS","counterNo":"70077","machineNo":"24203","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404109","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404109","assetDescription":"悠遊卡機CMAS","counterNo":"70009","machineNo":"24745","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404110","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404110","assetDescription":"悠遊卡機CMAS","counterNo":"75224","machineNo":"24721","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404111","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404111","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404112","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404112","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404113","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404113","assetDescription":"悠遊卡機CMAS","counterNo":"70101","machineNo":"24709","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404114","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404114","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404115","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404115","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404116","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404116","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404117","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404117","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404118","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404118","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404119","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404119","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404120","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404120","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404121","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404121","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404122","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404122","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備機","warehouseStock":true,"sourceFile":"","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"0001580601404123","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404123","assetDescription":"悠遊卡機CMAS","counterNo":"70013","machineNo":"24706","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404124","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404124","assetDescription":"悠遊卡機CMAS","counterNo":"70060","machineNo":"24716","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404125","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404125","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404126","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404126","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404127","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404127","assetDescription":"悠遊卡機CMAS","counterNo":"70028","machineNo":"24714","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404128","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404128","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404129","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404129","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404130","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404130","assetDescription":"悠遊卡機CMAS","counterNo":"70068","machineNo":"24502","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404131","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404131","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404132","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404132","assetDescription":"悠遊卡機CMAS","counterNo":"70096","machineNo":"24707","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404133","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404133","assetDescription":"悠遊卡機CMAS","counterNo":"70009","machineNo":"24744","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404134","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404134","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404135","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404135","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404136","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404136","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404137","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404137","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404138","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404138","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404139","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404139","assetDescription":"悠遊卡機CMAS","counterNo":"70025","machineNo":"24701","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404140","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404140","assetDescription":"悠遊卡機CMAS","counterNo":"75212","machineNo":"24717","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404141","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404141","assetDescription":"悠遊卡機CMAS","counterNo":"70027","machineNo":"24741","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404142","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404142","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404143","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404143","assetDescription":"悠遊卡機CMAS","counterNo":"70094","machineNo":"24711","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404144","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404144","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404145","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404145","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404146","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404146","assetDescription":"悠遊卡機CMAS","counterNo":"70093","machineNo":"24710","merchantCode":null,"assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"0001580601404147","category":"悠遊卡刷卡機","groupKey":"悠遊卡刷卡機_0001580601404147","assetDescription":"悠遊卡機CMAS","counterNo":null,"machineNo":null,"merchantCode":null,"assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23609540","category":"聯合刷卡機","groupKey":"聯合刷卡機_23609540","assetDescription":"AS350 PINpad Terminal","counterNo":"21127","machineNo":"12221","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260807聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"23609541","category":"聯合刷卡機","groupKey":"聯合刷卡機_23609541","assetDescription":"AS350 PINpad Terminal","counterNo":"70095","machineNo":"24501","merchantCode":"1305900014","assetStatus":"","warehouseStock":false,"sourceFile":"20260810聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-12 10:10:30","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"23609675","category":"聯合刷卡機","groupKey":"聯合刷卡機_23609675","assetDescription":"AS350 PINpad Terminal","counterNo":"70077","machineNo":"24203","merchantCode":"1305900014","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23609676","category":"聯合刷卡機","groupKey":"聯合刷卡機_23609676","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"","lastCommitDate":"2026-08-04 17:58:43","changeCount":1,"lastChangeDate":"2026-08-04"},{"terminalId":"23611259","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611259","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611260","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611260","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫庫存","warehouseStock":true,"sourceFile":"","lastCommitDate":"2026-08-21 10:47:20","changeCount":1,"lastChangeDate":"2026-08-19"},{"terminalId":"23611261","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611261","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":"12299","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611851","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611851","assetDescription":"AS350 PINpad Terminal","counterNo":"70035","machineNo":"24350","merchantCode":"1305900014","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611852","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611852","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1305900014","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260810聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-12 10:10:30","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"23611853","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611853","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1305900014","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611854","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611854","assetDescription":"AS350 PINpad Terminal","counterNo":"70086","machineNo":"24351","merchantCode":"1305900014","assetStatus":"","warehouseStock":false,"sourceFile":"20260810聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-12 10:10:30","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"23611855","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611855","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1305900014","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611856","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611856","assetDescription":"AS350 PINpad Terminal","counterNo":"70027","machineNo":"24741","merchantCode":"1305900014","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611857","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611857","assetDescription":"AS350 PINpad Terminal","counterNo":"70076","machineNo":"24201","merchantCode":"1305900014","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611858","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611858","assetDescription":"AS350 PINpad Terminal","counterNo":"70092","machineNo":"24347","merchantCode":"1305900014","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611859","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611859","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1305900014","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260810聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-12 10:10:30","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"23611860","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611860","assetDescription":"AS350 PINpad Terminal","counterNo":"70092","machineNo":"24346","merchantCode":"1305900014","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611861","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611861","assetDescription":"AS350 PINpad Terminal","counterNo":"70068","machineNo":"24502","merchantCode":"1305900014","assetStatus":"","warehouseStock":false,"sourceFile":"20260810聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-12 10:10:30","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"23611862","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611862","assetDescription":"AS350 PINpad Terminal","counterNo":"70026","machineNo":"24740","merchantCode":"1305900014","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611863","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611863","assetDescription":"AS350 PINpad Terminal","counterNo":"75212","machineNo":"24717","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611864","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611864","assetDescription":"AS350 PINpad Terminal","counterNo":"70096","machineNo":"24707","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611865","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611865","assetDescription":"AS350 PINpad Terminal","counterNo":"70060","machineNo":"24716","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611866","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611866","assetDescription":"AS350 PINpad Terminal","counterNo":"70101","machineNo":"24709","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611868","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611868","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1304200115","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611869","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611869","assetDescription":"AS350 PINpad Terminal","counterNo":"70009","machineNo":"24745","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611871","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611871","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1304200115","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"","lastCommitDate":"2026-08-06 09:26:19","changeCount":1,"lastChangeDate":"2026-08-05"},{"terminalId":"23611872","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611872","assetDescription":"AS350 PINpad Terminal","counterNo":"70094","machineNo":"24711","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611873","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611873","assetDescription":"AS350 PINpad Terminal","counterNo":"70013","machineNo":"24706","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611874","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611874","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1304200115","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611875","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611875","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1304200115","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611876","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611876","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1304200115","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611877","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611877","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1304200115","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611878","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611878","assetDescription":"AS350 PINpad Terminal","counterNo":"70093","machineNo":"24710","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611879","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611879","assetDescription":"AS350 PINpad Terminal","counterNo":"70028","machineNo":"24714","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611880","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611880","assetDescription":"AS350 PINpad Terminal","counterNo":"70063","machineNo":"24735","merchantCode":"1304200115","assetStatus":"繼光香香雞","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-06 09:26:19","changeCount":1,"lastChangeDate":"2026-08-05"},{"terminalId":"23611881","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611881","assetDescription":"AS350 PINpad Terminal","counterNo":"12010","machineNo":"11107","merchantCode":"1301003669","assetStatus":"","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23611882","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611882","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611883","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611883","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23611884","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611884","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611885","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611885","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":"46402","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611887","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611887","assetDescription":"AS350 PINpad Terminal","counterNo":"56119","machineNo":"23552","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611888","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611888","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611889","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611889","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611890","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611890","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611891","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611891","assetDescription":"AS350 PINpad Terminal","counterNo":"56117","machineNo":"23545","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611892","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611892","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611893","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611893","assetDescription":"聯合刷卡機","counterNo":"69201","machineNo":"24608","merchantCode":null,"assetStatus":"","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-03 12:09:41","changeCount":1,"lastChangeDate":"2026-08-02"},{"terminalId":"23611894","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611894","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611896","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611896","assetDescription":"AS350 PINpad Terminal","counterNo":"21129","machineNo":"12211","merchantCode":"1301003669","assetStatus":"Le Polka","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-12 12:18:30","changeCount":1,"lastChangeDate":"2026-08-11"},{"terminalId":"23611897","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611897","assetDescription":"AS350 PINpad Terminal","counterNo":"12024","machineNo":"11169","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23611898","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611898","assetDescription":"AS350 PINpad Terminal","counterNo":"69615","machineNo":"24622","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611899","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611899","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611900","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611900","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611901","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611901","assetDescription":"AS350 PINpad Terminal","counterNo":"10016","machineNo":"11115","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611902","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611902","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611903","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611903","assetDescription":"AS350 PINpad Terminal","counterNo":"75188","machineNo":"24726","merchantCode":"1301003669","assetStatus":"GO創繹雞蛋仔","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-03 11:33:14","changeCount":1,"lastChangeDate":"2026-07-31"},{"terminalId":"23611904","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611904","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611905","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611905","assetDescription":"AS350 PINpad Terminal","counterNo":"20013","machineNo":"12229","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611906","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611906","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260808聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"23611907","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611907","assetDescription":"AS350 PINpad Terminal","counterNo":"10012","machineNo":"11120","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611908","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611908","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"23611909","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611909","assetDescription":"AS350 PINpad Terminal","counterNo":"20039","machineNo":"12238","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611910","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611910","assetDescription":"AS350 PINpad Terminal","counterNo":"67504","machineNo":"24623","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611911","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611911","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611912","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611912","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611913","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611913","assetDescription":"AS350 PINpad Terminal","counterNo":"A0001","machineNo":"11196","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611914","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611914","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260806聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23611915","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611915","assetDescription":"AS350 PINpad Terminal","counterNo":"10020","machineNo":"11117","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611916","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611916","assetDescription":"AS350 PINpad Terminal","counterNo":"12023","machineNo":"11124","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260808聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"23611917","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611917","assetDescription":"AS350 PINpad Terminal","counterNo":"10019","machineNo":"11112","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611918","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611918","assetDescription":"AS350 PINpad Terminal","counterNo":"69611","machineNo":"24605","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611919","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611919","assetDescription":"AS350 PINpad Terminal","counterNo":"10011","machineNo":"11121","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611920","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611920","assetDescription":"AS350 PINpad Terminal","counterNo":"21099","machineNo":"12203","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260807聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"23611921","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611921","assetDescription":"AS350 PINpad Terminal","counterNo":"21118","machineNo":"24610","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611922","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611922","assetDescription":"AS350 PINpad Terminal","counterNo":"10021","machineNo":"11122","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611923","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611923","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"23611924","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611924","assetDescription":"AS350 PINpad Terminal","counterNo":"10003","machineNo":"11101","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611925","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611925","assetDescription":"AS350 PINpad Terminal","counterNo":"31079","machineNo":"12338","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611927","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611927","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611932","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611932","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611934","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611934","assetDescription":"AS350 PINpad Terminal","counterNo":"12012","machineNo":"11104","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260808聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"23611936","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611936","assetDescription":"AS350 PINpad Terminal","counterNo":"70072","machineNo":"24620","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611937","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611937","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":"11199","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611938","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611938","assetDescription":"AS350 PINpad Terminal","counterNo":"50026","machineNo":"23536","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611939","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611939","assetDescription":"AS350 PINpad Terminal","counterNo":"21100","machineNo":"12213","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611940","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611940","assetDescription":"AS350 PINpad Terminal","counterNo":"12021","machineNo":"11147","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23611943","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611943","assetDescription":"AS350 PINpad Terminal","counterNo":"21074","machineNo":"12236","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611945","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611945","assetDescription":"AS350 PINpad Terminal","counterNo":"10013","machineNo":"11119","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611946","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611946","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611947","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611947","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611948","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611948","assetDescription":"AS350 PINpad Terminal","counterNo":"70012","machineNo":"24704","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611949","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611949","assetDescription":"AS350 PINpad Terminal","counterNo":"21114","machineNo":"12201","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611950","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611950","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":"23510","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611951","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611951","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611953","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611953","assetDescription":"AS350 PINpad Terminal","counterNo":"10023","machineNo":"11135","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611954","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611954","assetDescription":"AS350 PINpad Terminal","counterNo":"50045","machineNo":"23523","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611955","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611955","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611956","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611956","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611957","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611957","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611958","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611958","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260806聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23611959","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611959","assetDescription":"AS350 PINpad Terminal","counterNo":"50103","machineNo":"23549","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611960","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611960","assetDescription":"AS350 PINpad Terminal","counterNo":"11015","machineNo":"11137","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611961","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611961","assetDescription":"AS350 PINpad Terminal","counterNo":"11017","machineNo":"11144","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260807聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"23611962","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611962","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":"46202","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611963","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611963","assetDescription":"AS350 PINpad Terminal","counterNo":"13009","machineNo":"11125","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260806聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23611964","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611964","assetDescription":"AS350 PINpad Terminal","counterNo":"31018","machineNo":"12344","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611965","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611965","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611968","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611968","assetDescription":"AS350 PINpad Terminal","counterNo":"10014","machineNo":"11118","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260807聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"23611969","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611969","assetDescription":"AS350 PINpad Terminal","counterNo":"75011","machineNo":"24743","merchantCode":null,"assetStatus":"奇華食品","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-21 10:47:20","changeCount":2,"lastChangeDate":"2026-08-20"},{"terminalId":"23611970","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611970","assetDescription":"AS350 PINpad Terminal","counterNo":"13001","machineNo":"11108","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260806聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23611971","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611971","assetDescription":"AS350 PINpad Terminal","counterNo":"A0001","machineNo":"11198","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611972","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611972","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611990","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611990","assetDescription":"AS350 PINpad Terminal","counterNo":"70092","machineNo":"24727","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611998","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611998","assetDescription":"AS350 PINpad Terminal","counterNo":"20039","machineNo":"12239","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23611999","category":"聯合刷卡機","groupKey":"聯合刷卡機_23611999","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612000","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612000","assetDescription":"AS350 PINpad Terminal","counterNo":"18107","machineNo":"11114","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260806聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612001","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612001","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612003","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612003","assetDescription":"AS350 PINpad Terminal","counterNo":"20039","machineNo":"12240","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612004","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612004","assetDescription":"AS350 PINpad Terminal","counterNo":"70040","machineNo":null,"merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612005","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612005","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612006","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612006","assetDescription":"AS350 PINpad Terminal","counterNo":"69614","machineNo":"24612","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612007","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612007","assetDescription":"AS350 PINpad Terminal","counterNo":"10007","machineNo":"11105","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612008","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612008","assetDescription":"AS350 PINpad Terminal","counterNo":"21124","machineNo":"12222","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612009","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612009","assetDescription":"AS350 PINpad Terminal","counterNo":"50107","machineNo":"23508","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612010","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612010","assetDescription":"AS350 PINpad Terminal","counterNo":"56115","machineNo":"23547","merchantCode":"1301003669","assetStatus":"Matsukiyo松本清","warehouseStock":true,"sourceFile":"","lastCommitDate":"2026-08-04 17:58:43","changeCount":1,"lastChangeDate":"2026-08-04"},{"terminalId":"23612011","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612011","assetDescription":"AS350 PINpad Terminal","counterNo":"21126","machineNo":"12219","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612012","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612012","assetDescription":"AS350 PINpad Terminal","counterNo":"30093","machineNo":"12343","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612013","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612013","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"23612014","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612014","assetDescription":"AS350 PINpad Terminal","counterNo":"56112","machineNo":"23575","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612015","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612015","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612016","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612016","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612017","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612017","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612018","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612018","assetDescription":"AS350 PINpad Terminal","counterNo":"75224","machineNo":"24721","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612019","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612019","assetDescription":"AS350 PINpad Terminal","counterNo":"56112","machineNo":"23574","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612020","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612020","assetDescription":"AS350 PINpad Terminal","counterNo":"70040","machineNo":null,"merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612021","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612021","assetDescription":"AS350 PINpad Terminal","counterNo":"75113","machineNo":"24724","merchantCode":null,"assetStatus":"元祖食品","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-21 10:47:20","changeCount":2,"lastChangeDate":"2026-08-20"},{"terminalId":"23612022","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612022","assetDescription":"AS350 PINpad Terminal","counterNo":"69502","machineNo":"24613","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612023","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612023","assetDescription":"AS350 PINpad Terminal","counterNo":"68878","machineNo":"24602","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612024","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612024","assetDescription":"AS350 PINpad Terminal","counterNo":"67504","machineNo":"24624","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612025","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612025","assetDescription":"AS350 PINpad Terminal","counterNo":"20049","machineNo":"12207","merchantCode":"1301003669","assetStatus":"Ure","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-21 10:47:20","changeCount":2,"lastChangeDate":"2026-08-19"},{"terminalId":"23612026","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612026","assetDescription":"AS350 PINpad Terminal","counterNo":"70040","machineNo":null,"merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612027","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612027","assetDescription":"AS350 PINpad Terminal","counterNo":"67504","machineNo":"24625","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612028","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612028","assetDescription":"AS350 PINpad Terminal","counterNo":"18130","machineNo":"11148","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612029","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612029","assetDescription":"AS350 PINpad Terminal","counterNo":"68868","machineNo":"24609","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612030","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612030","assetDescription":"AS350 PINpad Terminal","counterNo":"50080","machineNo":"23504","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612031","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612031","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612032","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612032","assetDescription":"AS350 PINpad Terminal","counterNo":"69303","machineNo":"24604","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612033","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612033","assetDescription":"AS350 PINpad Terminal","counterNo":"69203","machineNo":"24614","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612034","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612034","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612036","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612036","assetDescription":"AS350 PINpad Terminal","counterNo":"12022","machineNo":"11127","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612037","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612037","assetDescription":"AS350 PINpad Terminal","counterNo":"56118","machineNo":"23546","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612038","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612038","assetDescription":"AS350 PINpad Terminal","counterNo":"30001","machineNo":"12308","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612039","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612039","assetDescription":"AS350 PINpad Terminal","counterNo":"69403","machineNo":"24607","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612040","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612040","assetDescription":"AS350 PINpad Terminal","counterNo":"00002","machineNo":"46901","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612041","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612041","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612042","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612042","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612043","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612043","assetDescription":"AS350 PINpad Terminal","counterNo":"12022","machineNo":"11127","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260808聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"23612044","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612044","assetDescription":"AS350 PINpad Terminal","counterNo":"70040","machineNo":null,"merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612045","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612045","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612046","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612046","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"23612047","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612047","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260808聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"23612048","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612048","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260808聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"23612049","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612049","assetDescription":"AS350 PINpad Terminal","counterNo":"10018","machineNo":"11111","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260807聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"23612050","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612050","assetDescription":"AS350 PINpad Terminal","counterNo":"21134","machineNo":"12217","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612051","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612051","assetDescription":"AS350 PINpad Terminal","counterNo":"12009","machineNo":"11132","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612052","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612052","assetDescription":"AS350 PINpad Terminal","counterNo":"21098","machineNo":"12232","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612053","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612053","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260806聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612055","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612055","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":"12218","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612056","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612056","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612057","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612057","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612058","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612058","assetDescription":"AS350 PINpad Terminal","counterNo":"15003","machineNo":"11128","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260806聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612059","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612059","assetDescription":"AS350 PINpad Terminal","counterNo":"50202","machineNo":"23509","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612060","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612060","assetDescription":"AS350 PINpad Terminal","counterNo":"21123","machineNo":"12202","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612061","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612061","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612062","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612062","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260806聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612063","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612063","assetDescription":"AS350 PINpad Terminal","counterNo":"68879","machineNo":"24619","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612065","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612065","assetDescription":"AS350 PINpad Terminal","counterNo":"14001","machineNo":"11113","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612066","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612066","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724悠遊卡.xlsx","lastCommitDate":"2026-08-08 10:27:54","changeCount":1,"lastChangeDate":"2026-08-08"},{"terminalId":"23612067","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612067","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612068","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612068","assetDescription":"AS350 PINpad Terminal","counterNo":"12020","machineNo":"11165","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260806聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612071","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612071","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612072","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612072","assetDescription":"AS350 PINpad Terminal","counterNo":"70040","machineNo":null,"merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612073","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612073","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612074","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612074","assetDescription":"AS350 PINpad Terminal","counterNo":"15002","machineNo":"11149","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260808聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"23612075","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612075","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612076","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612076","assetDescription":"AS350 PINpad Terminal","counterNo":"30042","machineNo":"12302","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612077","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612077","assetDescription":"AS350 PINpad Terminal","counterNo":"21128","machineNo":"12206","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612078","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612078","assetDescription":"AS350 PINpad Terminal","counterNo":"50701","machineNo":"23543","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612079","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612079","assetDescription":"AS350 PINpad Terminal","counterNo":"50021","machineNo":"23524","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612081","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612081","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260805刷卡機更換.xlsx","lastCommitDate":"2026-08-06 10:44:42","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612082","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612082","assetDescription":"AS350 PINpad Terminal","counterNo":"18129","machineNo":"11126","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612083","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612083","assetDescription":"AS350 PINpad Terminal","counterNo":"11001","machineNo":"11145","merchantCode":"1301003669","assetStatus":"","warehouseStock":false,"sourceFile":"20260808聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-09 12:37:11","changeCount":1,"lastChangeDate":"2026-08-09"},{"terminalId":"23612084","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612084","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260806聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-06 18:12:58","changeCount":1,"lastChangeDate":"2026-08-06"},{"terminalId":"23612085","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612085","assetDescription":"AS350 PINpad Terminal","counterNo":"75226","machineNo":"24723","merchantCode":null,"assetStatus":"巧果","warehouseStock":false,"sourceFile":"","lastCommitDate":"2026-08-17 10:29:57","changeCount":1,"lastChangeDate":"2026-08-14"},{"terminalId":"23612086","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612086","assetDescription":"AS350 PINpad Terminal","counterNo":"21086","machineNo":"12223","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612089","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612089","assetDescription":"AS350 PINpad Terminal","counterNo":"20039","machineNo":"12237","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612090","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612090","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612091","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612091","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612092","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612092","assetDescription":"AS350 PINpad Terminal","counterNo":"21135","machineNo":"12204","merchantCode":"1301003669","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612093","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612093","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"","lastCommitDate":"2026-08-06 09:26:19","changeCount":1,"lastChangeDate":"2026-08-05"},{"terminalId":"23612094","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612094","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1301003669","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612095","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612095","assetDescription":"AS350 PINpad Terminal","counterNo":"70025","machineNo":"24701","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612096","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612096","assetDescription":"AS350 PINpad Terminal","counterNo":"70097","machineNo":"24722","merchantCode":"1304200115","assetStatus":"使用中","warehouseStock":false,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612097","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612097","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1305900014","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260810聯合刷卡機資產.xlsx","lastCommitDate":"2026-08-12 10:10:30","changeCount":1,"lastChangeDate":"2026-08-12"},{"terminalId":"23612098","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612098","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1304200115","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null},{"terminalId":"23612099","category":"聯合刷卡機","groupKey":"聯合刷卡機_23612099","assetDescription":"AS350 PINpad Terminal","counterNo":null,"machineNo":null,"merchantCode":"1304200115","assetStatus":"倉庫備品","warehouseStock":true,"sourceFile":"20260724聯合.xlsx","lastCommitDate":"2026-07-28 17:35:55","changeCount":0,"lastChangeDate":null}],"events":[{"id":2,"groupKey":"悠遊卡刷卡機_0001580601404096","category":"悠遊卡刷卡機","terminalId":"0001580601404096","date":"2026-07-27","remark":"","operator":"","changes":[],"commitDate":"2026-07-28 19:03:57"},{"id":1,"groupKey":"悠遊卡刷卡機_0001580601404096","category":"悠遊卡刷卡機","terminalId":"0001580601404096","date":"2026-07-28","remark":"test","operator":"davidchung","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"test"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"test"}],"commitDate":"2026-07-28 17:39:56"},{"id":3,"groupKey":"聯合刷卡機_23611903","category":"聯合刷卡機","terminalId":"23611903","date":"2026-07-31","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"75188"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"24726"},{"field":"assetStatus","label":"狀態/櫃位","oldValue":"","newValue":"GO創繹雞蛋仔"}],"commitDate":"2026-08-03 11:33:14"},{"id":4,"groupKey":"台新刷卡機_64616204","category":"台新刷卡機","terminalId":"64616204","date":"2026-07-31","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"75188"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"24726"},{"field":"assetStatus","label":"狀態/櫃位","oldValue":"","newValue":"GO創繹雞蛋仔"}],"commitDate":"2026-08-03 11:33:14"},{"id":5,"groupKey":"POS機_AP2336150030","category":"POS機","terminalId":"AP2336150030","date":"2026-07-31","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"75188"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"24726"},{"field":"assetStatus","label":"狀態/櫃位","oldValue":"","newValue":"GO創繹雞蛋仔"}],"commitDate":"2026-08-03 11:33:14"},{"id":6,"groupKey":"聯合刷卡機_23611893","category":"聯合刷卡機","terminalId":"23611893","date":"2026-08-02","remark":"","operator":"比漾值機","changes":[{"field":"櫃號","label":"櫃號","oldValue":"69201","newValue":"0"},{"field":"機號","label":"機號","oldValue":"24608","newValue":"0"}],"commitDate":"2026-08-03 12:09:41"},{"id":7,"groupKey":"聯合刷卡機_23612021","category":"聯合刷卡機","terminalId":"23612021","date":"2026-08-02","remark":"","operator":"比漾值機","changes":[{"field":"櫃號","label":"櫃號","oldValue":"69202","newValue":"0"},{"field":"機號","label":"機號","oldValue":"24621","newValue":"0"}],"commitDate":"2026-08-03 12:09:41"},{"id":8,"groupKey":"台新刷卡機_64615940","category":"台新刷卡機","terminalId":"64615940","date":"2026-08-02","remark":"","operator":"比漾值機","changes":[{"field":"櫃號","label":"櫃號","oldValue":"69202","newValue":"0"},{"field":"機號","label":"機號","oldValue":"24621","newValue":"0"}],"commitDate":"2026-08-03 12:09:41"},{"id":9,"groupKey":"台新刷卡機_64615943","category":"台新刷卡機","terminalId":"64615943","date":"2026-08-02","remark":"","operator":"比漾值機","changes":[{"field":"櫃號","label":"櫃號","oldValue":"69201","newValue":"0"},{"field":"機號","label":"機號","oldValue":"24608","newValue":"0"}],"commitDate":"2026-08-03 12:09:41"},{"id":10,"groupKey":"POS機_AP2336150081","category":"POS機","terminalId":"AP2336150081","date":"2026-08-02","remark":"","operator":"比漾值機","changes":[{"field":"櫃號","label":"櫃號","oldValue":"69201","newValue":"0"},{"field":"機號","label":"機號","oldValue":"24608","newValue":"0"}],"commitDate":"2026-08-03 12:09:41"},{"id":11,"groupKey":"POS機_AP2336150107","category":"POS機","terminalId":"AP2336150107","date":"2026-08-02","remark":"","operator":"比漾值機","changes":[{"field":"櫃號","label":"櫃號","oldValue":"69202","newValue":"0"},{"field":"機號","label":"機號","oldValue":"24621","newValue":"0"}],"commitDate":"2026-08-03 12:09:41"},{"id":12,"groupKey":"聯合刷卡機_23609676","category":"聯合刷卡機","terminalId":"23609676","date":"2026-08-04","remark":"更換","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"56115","newValue":""},{"field":"machineNo","label":"機號","oldValue":"23547","newValue":""}],"commitDate":"2026-08-04 17:58:43"},{"id":13,"groupKey":"聯合刷卡機_23612010","category":"聯合刷卡機","terminalId":"23612010","date":"2026-08-04","remark":"更換","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"56115"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"23547"}],"commitDate":"2026-08-04 17:58:43"},{"id":14,"groupKey":"聯合刷卡機_23611871","category":"聯合刷卡機","terminalId":"23611871","date":"2026-08-05","remark":"更換","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"70063","newValue":""},{"field":"machineNo","label":"機號","oldValue":"24735","newValue":""}],"commitDate":"2026-08-06 09:26:19"},{"id":15,"groupKey":"聯合刷卡機_23611880","category":"聯合刷卡機","terminalId":"23611880","date":"2026-08-05","remark":"更換","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"70063"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"24735"}],"commitDate":"2026-08-06 09:26:19"},{"id":16,"groupKey":"聯合刷卡機_23612093","category":"聯合刷卡機","terminalId":"23612093","date":"2026-08-05","remark":"撤櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"56120","newValue":""},{"field":"machineNo","label":"機號","oldValue":"23535","newValue":""}],"commitDate":"2026-08-06 09:26:19"},{"id":17,"groupKey":"台新刷卡機_64615880","category":"台新刷卡機","terminalId":"64615880","date":"2026-08-05","remark":"撤櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"56120","newValue":""},{"field":"machineNo","label":"機號","oldValue":"23535","newValue":""}],"commitDate":"2026-08-06 09:26:19"},{"id":18,"groupKey":"POS機_AP2336150040","category":"POS機","terminalId":"AP2336150040","date":"2026-08-05","remark":"撤櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"56120","newValue":""},{"field":"machineNo","label":"機號","oldValue":"23535","newValue":""}],"commitDate":"2026-08-06 09:26:19"},{"id":19,"groupKey":"聯合刷卡機_23611881","category":"聯合刷卡機","terminalId":"23611881","date":"2026-08-06","remark":"Arnold Palmer","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12010"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11107"}],"commitDate":"2026-08-06 10:44:42"},{"id":20,"groupKey":"聯合刷卡機_23611883","category":"聯合刷卡機","terminalId":"23611883","date":"2026-08-06","remark":"5F倉庫","operator":"davidchung","changes":[],"commitDate":"2026-08-06 10:44:42"},{"id":21,"groupKey":"聯合刷卡機_23611897","category":"聯合刷卡機","terminalId":"23611897","date":"2026-08-06","remark":"uniarts","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12024"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11169"}],"commitDate":"2026-08-06 10:44:42"},{"id":22,"groupKey":"聯合刷卡機_23611940","category":"聯合刷卡機","terminalId":"23611940","date":"2026-08-06","remark":"PORTER (9s feel nice)","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12021"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11147"}],"commitDate":"2026-08-06 10:44:42"},{"id":23,"groupKey":"聯合刷卡機_23611999","category":"聯合刷卡機","terminalId":"23611999","date":"2026-08-06","remark":"5F倉庫","operator":"davidchung","changes":[],"commitDate":"2026-08-06 10:44:42"},{"id":24,"groupKey":"聯合刷卡機_23612001","category":"聯合刷卡機","terminalId":"23612001","date":"2026-08-06","remark":"5F倉庫","operator":"davidchung","changes":[],"commitDate":"2026-08-06 10:44:42"},{"id":25,"groupKey":"聯合刷卡機_23612012","category":"聯合刷卡機","terminalId":"23612012","date":"2026-08-06","remark":"夏之戀 ","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"30093"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"12343"}],"commitDate":"2026-08-06 10:44:42"},{"id":26,"groupKey":"聯合刷卡機_23612028","category":"聯合刷卡機","terminalId":"23612028","date":"2026-08-06","remark":"HAKERS ","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"18130"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11148"}],"commitDate":"2026-08-06 10:44:42"},{"id":27,"groupKey":"聯合刷卡機_23612045","category":"聯合刷卡機","terminalId":"23612045","date":"2026-08-06","remark":"5F倉庫","operator":"davidchung","changes":[],"commitDate":"2026-08-06 10:44:42"},{"id":28,"groupKey":"聯合刷卡機_23612081","category":"聯合刷卡機","terminalId":"23612081","date":"2026-08-06","remark":"5F倉庫","operator":"davidchung","changes":[],"commitDate":"2026-08-06 10:44:42"},{"id":29,"groupKey":"台新刷卡機_64615860","category":"台新刷卡機","terminalId":"64615860","date":"2026-08-06","remark":"PORTER (9s feel nice)","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12021"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11147"}],"commitDate":"2026-08-06 10:44:42"},{"id":30,"groupKey":"台新刷卡機_64615879","category":"台新刷卡機","terminalId":"64615879","date":"2026-08-06","remark":"5F倉庫","operator":"davidchung","changes":[],"commitDate":"2026-08-06 10:44:42"},{"id":31,"groupKey":"台新刷卡機_64615881","category":"台新刷卡機","terminalId":"64615881","date":"2026-08-06","remark":"5F倉庫","operator":"davidchung","changes":[],"commitDate":"2026-08-06 10:44:42"},{"id":32,"groupKey":"台新刷卡機_64615896","category":"台新刷卡機","terminalId":"64615896","date":"2026-08-06","remark":"5F倉庫","operator":"davidchung","changes":[],"commitDate":"2026-08-06 10:44:42"},{"id":33,"groupKey":"台新刷卡機_64615920","category":"台新刷卡機","terminalId":"64615920","date":"2026-08-06","remark":"uniarts ","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12024"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11169"}],"commitDate":"2026-08-06 10:44:42"},{"id":34,"groupKey":"台新刷卡機_64615951","category":"台新刷卡機","terminalId":"64615951","date":"2026-08-06","remark":"Arnold Palmer","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12010"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11107"}],"commitDate":"2026-08-06 10:44:42"},{"id":35,"groupKey":"台新刷卡機_64615953","category":"台新刷卡機","terminalId":"64615953","date":"2026-08-06","remark":"5F倉庫","operator":"davidchung","changes":[],"commitDate":"2026-08-06 10:44:42"},{"id":36,"groupKey":"台新刷卡機_64615964","category":"台新刷卡機","terminalId":"64615964","date":"2026-08-06","remark":"5F倉庫","operator":"davidchung","changes":[],"commitDate":"2026-08-06 10:44:42"},{"id":37,"groupKey":"台新刷卡機_64615967","category":"台新刷卡機","terminalId":"64615967","date":"2026-08-06","remark":"夏之戀 ","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"30093"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"12343"}],"commitDate":"2026-08-06 10:44:42"},{"id":38,"groupKey":"台新刷卡機_64616207","category":"台新刷卡機","terminalId":"64616207","date":"2026-08-06","remark":"HAKERS ","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"18130"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11148"}],"commitDate":"2026-08-06 10:44:42"},{"id":39,"groupKey":"聯合刷卡機_23611914","category":"聯合刷卡機","terminalId":"23611914","date":"2026-08-06","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-06 18:12:58"},{"id":40,"groupKey":"聯合刷卡機_23611958","category":"聯合刷卡機","terminalId":"23611958","date":"2026-08-06","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-06 18:12:58"},{"id":41,"groupKey":"聯合刷卡機_23611963","category":"聯合刷卡機","terminalId":"23611963","date":"2026-08-06","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"13009"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11125"}],"commitDate":"2026-08-06 18:12:58"},{"id":42,"groupKey":"聯合刷卡機_23611970","category":"聯合刷卡機","terminalId":"23611970","date":"2026-08-06","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"13001"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11108"}],"commitDate":"2026-08-06 18:12:58"},{"id":43,"groupKey":"聯合刷卡機_23612000","category":"聯合刷卡機","terminalId":"23612000","date":"2026-08-06","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"18107"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11114"}],"commitDate":"2026-08-06 18:12:58"},{"id":44,"groupKey":"聯合刷卡機_23612053","category":"聯合刷卡機","terminalId":"23612053","date":"2026-08-06","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-06 18:12:58"},{"id":45,"groupKey":"聯合刷卡機_23612058","category":"聯合刷卡機","terminalId":"23612058","date":"2026-08-06","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"15003"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11128"}],"commitDate":"2026-08-06 18:12:58"},{"id":46,"groupKey":"聯合刷卡機_23612062","category":"聯合刷卡機","terminalId":"23612062","date":"2026-08-06","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-06 18:12:58"},{"id":47,"groupKey":"聯合刷卡機_23612068","category":"聯合刷卡機","terminalId":"23612068","date":"2026-08-06","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12020"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11165"}],"commitDate":"2026-08-06 18:12:58"},{"id":48,"groupKey":"聯合刷卡機_23612084","category":"聯合刷卡機","terminalId":"23612084","date":"2026-08-06","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-06 18:12:58"},{"id":49,"groupKey":"台新刷卡機_64615856","category":"台新刷卡機","terminalId":"64615856","date":"2026-08-06","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"18107"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11114"}],"commitDate":"2026-08-06 18:12:58"},{"id":50,"groupKey":"台新刷卡機_64615893","category":"台新刷卡機","terminalId":"64615893","date":"2026-08-06","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"15003"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11128"}],"commitDate":"2026-08-06 18:12:58"},{"id":51,"groupKey":"台新刷卡機_64615938","category":"台新刷卡機","terminalId":"64615938","date":"2026-08-06","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-06 18:12:58"},{"id":52,"groupKey":"台新刷卡機_64615948","category":"台新刷卡機","terminalId":"64615948","date":"2026-08-06","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"13001"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11108"}],"commitDate":"2026-08-06 18:12:58"},{"id":53,"groupKey":"台新刷卡機_64615955","category":"台新刷卡機","terminalId":"64615955","date":"2026-08-06","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-06 18:12:58"},{"id":54,"groupKey":"台新刷卡機_64615960","category":"台新刷卡機","terminalId":"64615960","date":"2026-08-06","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-06 18:12:58"},{"id":55,"groupKey":"台新刷卡機_64615961","category":"台新刷卡機","terminalId":"64615961","date":"2026-08-06","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-06 18:12:58"},{"id":56,"groupKey":"台新刷卡機_64615969","category":"台新刷卡機","terminalId":"64615969","date":"2026-08-06","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-06 18:12:58"},{"id":57,"groupKey":"台新刷卡機_64615981","category":"台新刷卡機","terminalId":"64615981","date":"2026-08-06","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12020"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11165"}],"commitDate":"2026-08-06 18:12:58"},{"id":58,"groupKey":"台新刷卡機_64615987","category":"台新刷卡機","terminalId":"64615987","date":"2026-08-06","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"13009"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11125"}],"commitDate":"2026-08-06 18:12:58"},{"id":59,"groupKey":"聯合刷卡機_23609540","category":"聯合刷卡機","terminalId":"23609540","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"21127"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"12221"},{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"350-31013938"}],"commitDate":"2026-08-08 10:27:54"},{"id":60,"groupKey":"聯合刷卡機_23611908","category":"聯合刷卡機","terminalId":"23611908","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"350-31017626"}],"commitDate":"2026-08-08 10:27:54"},{"id":61,"groupKey":"聯合刷卡機_23611920","category":"聯合刷卡機","terminalId":"23611920","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"21099"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"12203"},{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"350-31017638"}],"commitDate":"2026-08-08 10:27:54"},{"id":62,"groupKey":"聯合刷卡機_23611923","category":"聯合刷卡機","terminalId":"23611923","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"350-31017641"}],"commitDate":"2026-08-08 10:27:54"},{"id":63,"groupKey":"聯合刷卡機_23611961","category":"聯合刷卡機","terminalId":"23611961","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"11017"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11144"},{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"350-31017679"}],"commitDate":"2026-08-08 10:27:54"},{"id":64,"groupKey":"聯合刷卡機_23611968","category":"聯合刷卡機","terminalId":"23611968","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"10014"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11118"},{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"350-31017686"}],"commitDate":"2026-08-08 10:27:54"},{"id":65,"groupKey":"聯合刷卡機_23612013","category":"聯合刷卡機","terminalId":"23612013","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"350-31017731"}],"commitDate":"2026-08-08 10:27:54"},{"id":66,"groupKey":"聯合刷卡機_23612046","category":"聯合刷卡機","terminalId":"23612046","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"350-31017764"}],"commitDate":"2026-08-08 10:27:54"},{"id":67,"groupKey":"聯合刷卡機_23612049","category":"聯合刷卡機","terminalId":"23612049","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"10018"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11111"},{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"350-31017767"}],"commitDate":"2026-08-08 10:27:54"},{"id":68,"groupKey":"聯合刷卡機_23612066","category":"聯合刷卡機","terminalId":"23612066","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"350-31017784"}],"commitDate":"2026-08-08 10:27:54"},{"id":69,"groupKey":"台新刷卡機_64615850","category":"台新刷卡機","terminalId":"64615850","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"118232819419"}],"commitDate":"2026-08-08 10:27:54"},{"id":70,"groupKey":"台新刷卡機_64615864","category":"台新刷卡機","terminalId":"64615864","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"118232818979"}],"commitDate":"2026-08-08 10:27:54"},{"id":71,"groupKey":"台新刷卡機_64615888","category":"台新刷卡機","terminalId":"64615888","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"118232819359"}],"commitDate":"2026-08-08 10:27:54"},{"id":72,"groupKey":"台新刷卡機_64615901","category":"台新刷卡機","terminalId":"64615901","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"118232819699"}],"commitDate":"2026-08-08 10:27:54"},{"id":73,"groupKey":"台新刷卡機_64615902","category":"台新刷卡機","terminalId":"64615902","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"118232819695"}],"commitDate":"2026-08-08 10:27:54"},{"id":74,"groupKey":"台新刷卡機_64615917","category":"台新刷卡機","terminalId":"64615917","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"資產描述 (assetDescription)","label":"資產描述 (assetDescription)","oldValue":"","newValue":"21127"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"12203"},{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"118232819725"}],"commitDate":"2026-08-08 10:27:54"},{"id":75,"groupKey":"台新刷卡機_64615922","category":"台新刷卡機","terminalId":"64615922","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"資產描述 (assetDescription)","label":"資產描述 (assetDescription)","oldValue":"","newValue":"10014"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11118"},{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"118232818974"}],"commitDate":"2026-08-08 10:27:54"},{"id":76,"groupKey":"台新刷卡機_64615923","category":"台新刷卡機","terminalId":"64615923","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"資產描述 (assetDescription)","label":"資產描述 (assetDescription)","oldValue":"","newValue":"10018"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11111"},{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"118232818973"}],"commitDate":"2026-08-08 10:27:54"},{"id":77,"groupKey":"台新刷卡機_64615928","category":"台新刷卡機","terminalId":"64615928","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"資產描述 (assetDescription)","label":"資產描述 (assetDescription)","oldValue":"","newValue":"11017"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11144"},{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"118232818969"}],"commitDate":"2026-08-08 10:27:54"},{"id":78,"groupKey":"台新刷卡機_64615984","category":"台新刷卡機","terminalId":"64615984","date":"2026-08-08","remark":"","operator":"davidchung","changes":[{"field":"資產描述 (assetDescription)","label":"資產描述 (assetDescription)","oldValue":"","newValue":"21099"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"12203"},{"field":"序號S/N","label":"序號S/N","oldValue":"","newValue":"118232819672"}],"commitDate":"2026-08-08 10:27:54"},{"id":79,"groupKey":"悠遊卡刷卡機_0001580601404097","category":"悠遊卡刷卡機","terminalId":"0001580601404097","date":"2026-08-08","remark":"更換","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"70063"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"24735"}],"commitDate":"2026-08-09 12:37:11"},{"id":80,"groupKey":"悠遊卡刷卡機_0001580601404122","category":"悠遊卡刷卡機","terminalId":"0001580601404122","date":"2026-08-08","remark":"更換","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"70063","newValue":""},{"field":"machineNo","label":"機號","oldValue":"24735","newValue":""}],"commitDate":"2026-08-09 12:37:11"},{"id":84,"groupKey":"聯合刷卡機_23611969","category":"聯合刷卡機","terminalId":"23611969","date":"2026-08-08","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"75005"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"24728"}],"commitDate":"2026-08-09 12:37:11"},{"id":97,"groupKey":"台新刷卡機_64615924","category":"台新刷卡機","terminalId":"64615924","date":"2026-08-08","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"75005"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"24728"}],"commitDate":"2026-08-09 12:37:11"},{"id":102,"groupKey":"POS機_AP2336150040","category":"POS機","terminalId":"AP2336150040","date":"2026-08-08","remark":"進櫃","operator":"","changes":[],"commitDate":"2026-08-09 12:37:11"},{"id":81,"groupKey":"聯合刷卡機_23611906","category":"聯合刷卡機","terminalId":"23611906","date":"2026-08-09","remark":"","operator":"dvidchung","changes":[],"commitDate":"2026-08-09 12:37:11"},{"id":82,"groupKey":"聯合刷卡機_23611916","category":"聯合刷卡機","terminalId":"23611916","date":"2026-08-09","remark":"","operator":"dvidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12023"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11124"}],"commitDate":"2026-08-09 12:37:11"},{"id":83,"groupKey":"聯合刷卡機_23611934","category":"聯合刷卡機","terminalId":"23611934","date":"2026-08-09","remark":"","operator":"dvidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12012"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11104"}],"commitDate":"2026-08-09 12:37:11"},{"id":85,"groupKey":"聯合刷卡機_23612025","category":"聯合刷卡機","terminalId":"23612025","date":"2026-08-09","remark":"","operator":"dvidchung","changes":[],"commitDate":"2026-08-09 12:37:11"},{"id":86,"groupKey":"聯合刷卡機_23612043","category":"聯合刷卡機","terminalId":"23612043","date":"2026-08-09","remark":"","operator":"dvidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12022"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11127"}],"commitDate":"2026-08-09 12:37:11"},{"id":87,"groupKey":"聯合刷卡機_23612047","category":"聯合刷卡機","terminalId":"23612047","date":"2026-08-09","remark":"","operator":"dvidchung","changes":[],"commitDate":"2026-08-09 12:37:11"},{"id":88,"groupKey":"聯合刷卡機_23612048","category":"聯合刷卡機","terminalId":"23612048","date":"2026-08-09","remark":"","operator":"dvidchung","changes":[],"commitDate":"2026-08-09 12:37:11"},{"id":89,"groupKey":"聯合刷卡機_23612074","category":"聯合刷卡機","terminalId":"23612074","date":"2026-08-09","remark":"","operator":"dvidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"15002"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11149"}],"commitDate":"2026-08-09 12:37:11"},{"id":90,"groupKey":"聯合刷卡機_23612083","category":"聯合刷卡機","terminalId":"23612083","date":"2026-08-09","remark":"","operator":"dvidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"11001"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11145"}],"commitDate":"2026-08-09 12:37:11"},{"id":91,"groupKey":"台新刷卡機_64615863","category":"台新刷卡機","terminalId":"64615863","date":"2026-08-09","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"11001"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11145"}],"commitDate":"2026-08-09 12:37:11"},{"id":92,"groupKey":"台新刷卡機_64615866","category":"台新刷卡機","terminalId":"64615866","date":"2026-08-09","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-09 12:37:11"},{"id":93,"groupKey":"台新刷卡機_64615869","category":"台新刷卡機","terminalId":"64615869","date":"2026-08-09","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-09 12:37:11"},{"id":94,"groupKey":"台新刷卡機_64615883","category":"台新刷卡機","terminalId":"64615883","date":"2026-08-09","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-09 12:37:11"},{"id":95,"groupKey":"台新刷卡機_64615889","category":"台新刷卡機","terminalId":"64615889","date":"2026-08-09","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-09 12:37:11"},{"id":96,"groupKey":"台新刷卡機_64615914","category":"台新刷卡機","terminalId":"64615914","date":"2026-08-09","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12022"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11127"}],"commitDate":"2026-08-09 12:37:11"},{"id":98,"groupKey":"台新刷卡機_64615927","category":"台新刷卡機","terminalId":"64615927","date":"2026-08-09","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"15002"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11149"}],"commitDate":"2026-08-09 12:37:11"},{"id":99,"groupKey":"台新刷卡機_64615972","category":"台新刷卡機","terminalId":"64615972","date":"2026-08-09","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-09 12:37:11"},{"id":100,"groupKey":"台新刷卡機_64615978","category":"台新刷卡機","terminalId":"64615978","date":"2026-08-09","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12012"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11104"}],"commitDate":"2026-08-09 12:37:11"},{"id":101,"groupKey":"台新刷卡機_64616206","category":"台新刷卡機","terminalId":"64616206","date":"2026-08-09","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"12023"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"11124"}],"commitDate":"2026-08-09 12:37:11"},{"id":115,"groupKey":"聯合刷卡機_23611896","category":"聯合刷卡機","terminalId":"23611896","date":"2026-08-11","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"21129"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"12211"}],"commitDate":"2026-08-12 12:18:30"},{"id":116,"groupKey":"台新刷卡機_64615938","category":"台新刷卡機","terminalId":"64615938","date":"2026-08-11","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"21129"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"12211"}],"commitDate":"2026-08-12 12:18:30"},{"id":117,"groupKey":"POS機_AP2336150107","category":"POS機","terminalId":"AP2336150107","date":"2026-08-11","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"21129"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"12211"}],"commitDate":"2026-08-12 12:18:30"},{"id":103,"groupKey":"聯合刷卡機_23609541","category":"聯合刷卡機","terminalId":"23609541","date":"2026-08-12","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"70095"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"24501"}],"commitDate":"2026-08-12 10:10:30"},{"id":104,"groupKey":"聯合刷卡機_23611852","category":"聯合刷卡機","terminalId":"23611852","date":"2026-08-12","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-12 10:10:30"},{"id":105,"groupKey":"聯合刷卡機_23611854","category":"聯合刷卡機","terminalId":"23611854","date":"2026-08-12","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"70086"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"24351"}],"commitDate":"2026-08-12 10:10:30"},{"id":106,"groupKey":"聯合刷卡機_23611859","category":"聯合刷卡機","terminalId":"23611859","date":"2026-08-12","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-12 10:10:30"},{"id":107,"groupKey":"聯合刷卡機_23611861","category":"聯合刷卡機","terminalId":"23611861","date":"2026-08-12","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"70068"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"24502"}],"commitDate":"2026-08-12 10:10:30"},{"id":108,"groupKey":"聯合刷卡機_23612097","category":"聯合刷卡機","terminalId":"23612097","date":"2026-08-12","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-12 10:10:30"},{"id":109,"groupKey":"台新刷卡機_64615780","category":"台新刷卡機","terminalId":"64615780","date":"2026-08-12","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-12 10:10:30"},{"id":110,"groupKey":"台新刷卡機_64615985","category":"台新刷卡機","terminalId":"64615985","date":"2026-08-12","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-12 10:10:30"},{"id":111,"groupKey":"台新刷卡機_64616024","category":"台新刷卡機","terminalId":"64616024","date":"2026-08-12","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"70095"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"24501"}],"commitDate":"2026-08-12 10:10:30"},{"id":112,"groupKey":"台新刷卡機_64616028","category":"台新刷卡機","terminalId":"64616028","date":"2026-08-12","remark":"","operator":"davidchung","changes":[],"commitDate":"2026-08-12 10:10:30"},{"id":113,"groupKey":"台新刷卡機_64616031","category":"台新刷卡機","terminalId":"64616031","date":"2026-08-12","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"70086"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"24351"}],"commitDate":"2026-08-12 10:10:30"},{"id":114,"groupKey":"台新刷卡機_64616032","category":"台新刷卡機","terminalId":"64616032","date":"2026-08-12","remark":"","operator":"davidchung","changes":[{"field":"櫃檯編號 (counterNo)","label":"櫃檯編號 (counterNo)","oldValue":"","newValue":"70068"},{"field":"機台編號 (machineNo)","label":"機台編號 (machineNo)","oldValue":"","newValue":"24502"}],"commitDate":"2026-08-12 10:10:30"},{"id":118,"groupKey":"台新刷卡機_64616221","category":"台新刷卡機","terminalId":"64616221","date":"2026-08-12","remark":"更換","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"70077","newValue":""},{"field":"machineNo","label":"機號","oldValue":"24203","newValue":""}],"commitDate":"2026-08-12 14:47:10"},{"id":119,"groupKey":"聯合刷卡機_23612085","category":"聯合刷卡機","terminalId":"23612085","date":"2026-08-14","remark":"替換專櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"75186","newValue":"75226"},{"field":"machineNo","label":"機號","oldValue":"24739","newValue":"24723"},{"field":"assetStatus","label":"狀態/櫃位","oldValue":"林梅水果干","newValue":"巧果"}],"commitDate":"2026-08-17 10:29:57"},{"id":120,"groupKey":"台新刷卡機_64616216","category":"台新刷卡機","terminalId":"64616216","date":"2026-08-14","remark":"替換專櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"75186","newValue":"75226"},{"field":"machineNo","label":"機號","oldValue":"24739","newValue":"24723"},{"field":"assetStatus","label":"狀態/櫃位","oldValue":"林梅水果干","newValue":"巧果"}],"commitDate":"2026-08-17 10:29:57"},{"id":121,"groupKey":"POS機_AP2336150014","category":"POS機","terminalId":"AP2336150014","date":"2026-08-14","remark":"替換專櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"75186","newValue":"75226"},{"field":"machineNo","label":"機號","oldValue":"24739","newValue":"24723"},{"field":"assetStatus","label":"狀態/櫃位","oldValue":"林梅水果干","newValue":"巧果"}],"commitDate":"2026-08-17 10:29:57"},{"id":122,"groupKey":"聯合刷卡機_23611260","category":"聯合刷卡機","terminalId":"23611260","date":"2026-08-19","remark":"更換","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"20049","newValue":""},{"field":"machineNo","label":"機號","oldValue":"12207","newValue":""}],"commitDate":"2026-08-21 10:47:20"},{"id":125,"groupKey":"聯合刷卡機_23612025","category":"聯合刷卡機","terminalId":"23612025","date":"2026-08-19","remark":"更換","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"20049"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"12207"}],"commitDate":"2026-08-21 10:47:20"},{"id":123,"groupKey":"聯合刷卡機_23611969","category":"聯合刷卡機","terminalId":"23611969","date":"2026-08-20","remark":"","operator":"","changes":[],"commitDate":"2026-08-21 10:47:20"},{"id":124,"groupKey":"聯合刷卡機_23612021","category":"聯合刷卡機","terminalId":"23612021","date":"2026-08-20","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"75113"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"24724"}],"commitDate":"2026-08-21 10:47:20"},{"id":126,"groupKey":"台新刷卡機_64615924","category":"台新刷卡機","terminalId":"64615924","date":"2026-08-20","remark":"","operator":"","changes":[],"commitDate":"2026-08-21 10:47:20"},{"id":127,"groupKey":"台新刷卡機_64615940","category":"台新刷卡機","terminalId":"64615940","date":"2026-08-20","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"75113"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"24724"}],"commitDate":"2026-08-21 10:47:20"},{"id":128,"groupKey":"POS機_AP2336150040","category":"POS機","terminalId":"AP2336150040","date":"2026-08-20","remark":"","operator":"","changes":[],"commitDate":"2026-08-21 10:47:20"},{"id":129,"groupKey":"POS機_AP2336150057","category":"POS機","terminalId":"AP2336150057","date":"2026-08-20","remark":"進櫃","operator":"","changes":[{"field":"counterNo","label":"櫃號","oldValue":"","newValue":"75113"},{"field":"machineNo","label":"機號","oldValue":"","newValue":"24724"}],"commitDate":"2026-08-21 10:47:20"}]};


/* ---------------------------------------------------------------
   已知主檔欄位集
---------------------------------------------------------------- */
const DEFAULT_KNOWN_TOP_KEYS = [
  'terminalId','category','assetDescription','counterNo','machineNo',
  'merchantCode','assetStatus','warehouseStock','sourceFile'
];

const EVENT_STRUCTURAL_KEYS = new Set([
  'date','operator','action','field','oldValue','newValue','remark','commitId'
]);

const TERMINAL_INTERNAL_KEYS = new Set([
  'terminalId','category','groupKey','assetDescription','counterNo','machineNo',
  'merchantCode','assetStatus','warehouseStock','sourceFile',
  'lastCommitDate','changeCount','lastChangeDate',
  'commitHash','commitDate','commitDateISO','_sort','_present','entries',
  '_latestEntryDate','_entrySort'
]);

/* ---------------------------------------------------------------
   縮排 ≤ 2 視為主檔頂層欄位
---------------------------------------------------------------- */
function isTopLevelFieldLine(line){
  const m = line.match(/^(\s*)/);
  if(!m) return false;
  const indent = m[1].replace(/\t/g,'  ').length;
  return indent <= 2;
}

/* ---------------------------------------------------------------
   分類身分指紋表
---------------------------------------------------------------- */
const CATEGORY_FINGERPRINT = {
  '台新刷卡機': {
    assetDescPattern: /^V3C$/i,
    merchantCodes: ['000812660111790', '000812000119220', '000812000119221'],
    terminalIdPattern: /^(6461\d{4}|23609\d{3})$/,
  },
  '聯合刷卡機': {
    assetDescPattern: /^(AS350 PINpad Terminal|AS350|聯合刷卡機)$/i,
    merchantCodes: ['1301003669', '1305900014', '1304200115'],
    terminalIdPattern: /^2361\d{4}$/,
  },
  '悠遊卡刷卡機': {
    assetDescPattern: /^悠遊卡機CMAS$/i,
    merchantCodes: [],
    terminalIdPattern: /^0001\d{9,}$/,
  },
  'POS機': {
    assetDescPattern: /^(AP-3615 POS Terminal|POS)$/i,
    merchantCodes: [],
    terminalIdPattern: /^AP\d+$/,
  },
};

/* ---------------------------------------------------------------
   分類誤判偵測
---------------------------------------------------------------- */
function detectCategoryMismatch(currentTerminals, baselineDataset){
  const passport = {};
  (baselineDataset && baselineDataset.terminals ? baselineDataset.terminals : []).forEach(t=>{
    passport[t.terminalId] = {
      category: t.category,
      assetDescription: t.assetDescription,
      merchantCode: t.merchantCode,
    };
  });

  const suspects = [];
  (currentTerminals || []).forEach(t=>{
    const base = passport[t.terminalId];
    if(!base) return;
    if(base.category === t.category) return;

    const fp = CATEGORY_FINGERPRINT[base.category];
    if(!fp) return;

    const assetHit = fp.assetDescPattern.test(String(t.assetDescription || ''));
    const merchantHit = !fp.merchantCodes.length
      || fp.merchantCodes.includes(t.merchantCode);
    const tidHit = fp.terminalIdPattern.test(t.terminalId);

    const score = [assetHit, merchantHit, tidHit].filter(Boolean).length;

    if(score >= 2){
      suspects.push({
        terminalId: t.terminalId,
        baselineCategory: base.category,
        currentCategory: t.category,
        currentGroupKey: t.groupKey,
        assetDescription: t.assetDescription,
        merchantCode: t.merchantCode,
        evidence: { assetHit, merchantHit, tidHit, score },
      });
    }
  });

  return suspects;
}

/* ---------------------------------------------------------------
   Git Log 解析器（已修正）
---------------------------------------------------------------- */
function parseGitLogText(text, options){
  options = options || {};
  const KNOWN_TOP_KEYS = (Array.isArray(options.knownKeys) && options.knownKeys.length)
    ? options.knownKeys.slice()
    : DEFAULT_KNOWN_TOP_KEYS.slice();
  const KNOWN_TOP_KEY_SET = new Set(KNOWN_TOP_KEYS);

  const unknownFields = new Set();
  const skippedFiles = [];

  const lines = text.split(/\r\n|\r|\n/);
  const commitRe = /^commit ([0-9a-fA-F]+)/;
  const dateRe = /^Date:\s*(.*)/;
  const diffRe = /^diff --git a\/(\S+) b\/(\S+)/;

  let curCommitHash=null, curCommitDate=null, curFilePath=null;
  let contextPlus=[], plusOnly=[];
  const records=[];

  // ── parseVal：只解析單一欄位值 ────────────────────────────
  function parseVal(v){
    v = v.trim().replace(/,$/,'');
    if(v==='null') return null;
    if(v==='true') return true;
    if(v==='false') return false;

    let s = v;
    if(s.startsWith('"') && s.endsWith('"') && s.length>=2) s = s.slice(1,-1);
    else if(s.startsWith('"')) s = s.slice(1);

    if(s === 'N/A' || s === 'n/a' || s === 'NA' || s === 'na' || s === '') return null;
    return s;
  }

  // ── flushFile：解析當下累積的 diff 上下文 ─────────────────
  function flushFile(){
    if(curFilePath===null) return;
    if(!curFilePath.startsWith('terminals/') || !curFilePath.endsWith('.json')){
      curFilePath=null; contextPlus=[]; plusOnly=[]; return;
    }
    const tidFromPath = curFilePath.split('/').pop().replace('.json','');
    const top={}; const seen=new Set();
    let mainTerminalIdCount = 0;

    // 第一遍：主檔頂層欄位
    for(const ln of contextPlus){
      if(!isTopLevelFieldLine(ln)) continue;
      const m = ln.match(/^\s*"(\w+)"\s*:\s*(.*?)\s*$/);
      if(!m) continue;
      const key=m[1], val=m[2];
      if(seen.has(key)) continue;
      if(EVENT_STRUCTURAL_KEYS.has(key)) continue;
      if(val.startsWith('[') || val.startsWith('{')) continue;
      top[key]=parseVal(val);
      seen.add(key);
      if(key === 'terminalId') mainTerminalIdCount++;
      if(!KNOWN_TOP_KEY_SET.has(key)) unknownFields.add(key);
    }

    if(mainTerminalIdCount > 1){
      console.warn('[parseGitLogText] diff 混入多個 terminalId，已丟棄：', curFilePath, top.terminalId);
      skippedFiles.push(curFilePath);
      curFilePath=null; contextPlus=[]; plusOnly=[]; return;
    }

    // 第二遍：entries[]
    const entries=[]; let curEntry=null, pending=null;
    for(const ln of contextPlus){
      const m = ln.match(/^\s*"(\w+)"\s*:\s*(.*?)\s*$/);
      if(!m) continue;
      const key=m[1], val=m[2];
      if(key==='date'){
        if(curEntry) entries.push(curEntry);
        curEntry={date:parseVal(val),operator:null,action:null,changes:[],remark:null,commitId:null};
      } else if(key==='operator'){ if(curEntry) curEntry.operator=parseVal(val); }
      else if(key==='action'){ if(curEntry) curEntry.action=parseVal(val); }
      else if(key==='field'){ pending={field:parseVal(val),oldValue:null,newValue:null}; if(curEntry) curEntry.changes.push(pending); }
      else if(key==='oldValue'){ if(pending) pending.oldValue=parseVal(val); }
      else if(key==='newValue'){ if(pending) pending.newValue=parseVal(val); }
      else if(key==='remark'){ if(curEntry) curEntry.remark=parseVal(val); }
      else if(key==='commitId'){ if(curEntry) curEntry.commitId=parseVal(val); }
    }
    if(curEntry) entries.push(curEntry);

    records.push({
      ...top,
      commitHash: curCommitHash,
      commitDate: curCommitDate,
      terminalId: top.terminalId || tidFromPath,
      entries,
      _present: new Set(seen)
    });
    curFilePath=null; contextPlus=[]; plusOnly=[];
  }

  // ── 掃描所有行 ────────────────────────────────────────────
  for(const raw of lines){
    let m;
    if((m=commitRe.exec(raw))){ flushFile(); curCommitHash=m[1]; curCommitDate=null; continue; }
    if(curCommitDate===null && (m=dateRe.exec(raw))){ curCommitDate=m[1].trim(); continue; }
    if((m=diffRe.exec(raw))){ flushFile(); curFilePath=m[2]; continue; }
    if(curFilePath!==null){
      if(raw.startsWith('+++')||raw.startsWith('---')) continue;
      if(raw.startsWith('+')){ const c=raw.slice(1); contextPlus.push(c); plusOnly.push(c); }
      else if(raw.startsWith('-')){ /* skip */ }
      else if(raw.startsWith('@@')){ /* hunk */ }
      else { contextPlus.push(raw.startsWith(' ') ? raw.slice(1) : raw); }
    }
  }
  flushFile();

  // ── 解析 commit 日期 ─────────────────────────────────────
  const MONTHS={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
  function parseCommitDate(s){
    if(!s) return null;
    const m = String(s).match(/^\w+\s+(\w+)\s+(\d+)\s+(\d+):(\d+):(\d+)\s+(\d+)/);
    if(!m) return null;
    const [,mon,day,hh,mm,ss,yyyy]=m;
    if(!(mon in MONTHS)) return null;
    return new Date(Number(yyyy), MONTHS[mon], Number(day), Number(hh), Number(mm), Number(ss));
  }
  const pad2 = x => String(x).padStart(2,'0');
  function fmtDate(d){
    if(!d) return null;
    return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }

  // ★ 修正：補上 _sort 與 commitDateISO
  records.forEach(r=>{
    const cd = parseCommitDate(r.commitDate);
    r.commitDateISO = fmtDate(cd);
    r._sort = cd ? cd.getTime() : 0;
    const entryDates = (r.entries || []).map(e => e.date).filter(Boolean).sort();
    r._latestEntryDate = entryDates.length ? entryDates[entryDates.length - 1] : null;
    r._entrySort = r._latestEntryDate
      ? new Date(r._latestEntryDate + 'T00:00:00').getTime()
      : 0;
  });
  records.sort((a,b)=>a._sort-b._sort);

  // ── 跨 commit 補值 ───────────────────────────────────────
  const FILLABLE_KEYS = [
    'category','assetDescription','counterNo','machineNo',
    'merchantCode','assetStatus','warehouseStock','sourceFile'
  ];

  const byTerminal={};
  records.forEach((r,i)=>{ (byTerminal[r.terminalId]=byTerminal[r.terminalId]||[]).push(i); });

  for(const tid in byTerminal){
    const idxs = byTerminal[tid];
    // forward fill
    const lastVal = {};
    for(const i of idxs){
      const r = records[i];
      for(const k of FILLABLE_KEYS){
        if(r._present.has(k)){
          lastVal[k] = r[k];
        } else if(k in lastVal){
          r[k] = lastVal[k];
        }
      }
    }
    // backward fill
    const nextVal = {};
    for(let k=idxs.length-1;k>=0;k--){
      const r = records[idxs[k]];
      for(const key of FILLABLE_KEYS){
        if(r._present.has(key)){
          nextVal[key] = r[key];
        } else if(key in nextVal){
          r[key] = nextVal[key];
        }
      }
    }
  }

  const CAT_MAP={'POS':'POS機','台新刷卡機':'台新刷卡機','悠遊卡機':'悠遊卡刷卡機'};
  function normCat(c){ if(!c) return '未分類'; return CAT_MAP[c] || c; }

  const FIELD_LABEL={
    counterNo:'櫃號',machineNo:'機號',
    '櫃號':'櫃號','機號':'機號',
    '櫃檯編號 (counterNo)':'櫃號','機台編號 (machineNo)':'機號',
    assetStatus:'狀態/櫃位',merchantCode:'商戶代碼',warehouseStock:'庫存狀態',
    sourceFile:'來源檔案',category:'分類',assetDescription:'型號描述'
  };

  records.forEach(r=>{ r.category=normCat(r.category); r.groupKey=r.category+'_'+r.terminalId; });

  function isEmptyChangeValue(v){
    if(v === null || v === undefined) return true;
    const s = String(v).trim();
    if(s === '' || s === '0') return true;
    const upper = s.toUpperCase();
    if(upper === 'N/A' || upper === 'NA') return true;
    return false;
  }

  // ── 產生 events ─────────────────────────────────────────
  const events=[]; let eid=0;
  records.forEach(r=>{
    r.entries.forEach(e=>{
      if(!e.date) return;
      const changes=(e.changes||[]).filter(c=>{
        if(!c.field) return false;
        if(isEmptyChangeValue(c.oldValue) && isEmptyChangeValue(c.newValue)) return false;
        return true;
      });
      eid++;
      events.push({
        id:eid, groupKey:r.groupKey, category:r.category, terminalId:r.terminalId,
        date:e.date, remark:e.remark||'', operator:e.operator||'',
        changes: changes.map(c=>({
          field:c.field,
          label: FIELD_LABEL[c.field] || c.field,
          oldValue: c.oldValue==null?'':c.oldValue,
          newValue: c.newValue==null?'':c.newValue
        })),
        commitDate:r.commitDateISO
      });
    });
  });

  // ── 產生 terminals ──────────────────────────────────────
  const byTid={};
  records.forEach(r=>{ (byTid[r.terminalId]=byTid[r.terminalId]||[]).push(r); });
  const terminals=[];
  for(const tid in byTid){
    const rs = byTid[tid].slice().sort((a,b)=>{
      if (a._entrySort !== b._entrySort) return a._entrySort - b._entrySort;
      return a._sort - b._sort;
    });
    const latest = rs[rs.length-1];
    const hist = events.filter(e=>e.terminalId===tid).sort((a,b)=>a.date.localeCompare(b.date));

    const extraFields = {};
    for(const k in latest){
      if(!Object.prototype.hasOwnProperty.call(latest, k)) continue;
      if(TERMINAL_INTERNAL_KEYS.has(k)) continue;
      extraFields[k] = latest[k];
    }

    terminals.push({
      terminalId:tid, category:latest.category, groupKey:latest.groupKey,
      assetDescription:latest.assetDescription, counterNo:latest.counterNo, machineNo:latest.machineNo,
      merchantCode:latest.merchantCode, assetStatus:latest.assetStatus, warehouseStock:latest.warehouseStock,
      sourceFile:latest.sourceFile, lastCommitDate:latest.commitDateISO,
      changeCount: hist.length, lastChangeDate: hist.length ? hist[hist.length-1].date : null,
      extraFields
    });
  }
  terminals.sort((a,b)=> a.category.localeCompare(b.category) || a.terminalId.localeCompare(b.terminalId));
  events.sort((a,b)=>a.date.localeCompare(b.date));
  const categories=[...new Set(terminals.map(t=>t.category))].sort();
  let lastCommitDate=null;
  records.forEach(r=>{ if(r.commitDateISO && (!lastCommitDate || r.commitDateISO>lastCommitDate)) lastCommitDate=r.commitDateISO; });
  const summary={
    totalTerminals:terminals.length, totalCategories:categories.length, totalEvents:events.length,
    dateRange: events.length ? [events[0].date, events[events.length-1].date] : [null,null],
    lastCommitDate
  };

  // ★ 修正：分類誤判偵測放在 return 之前
  const baselineDataset = options.baseline || null;
  const mismatchSuspects = baselineDataset
    ? detectCategoryMismatch(terminals, baselineDataset)
    : [];

  if(mismatchSuspects.length){
    console.warn('[parseGitLogText] 偵測到分類疑似輸入錯誤：',
      mismatchSuspects.map(s =>
        `${s.terminalId}（${s.currentCategory} → 應為 ${s.baselineCategory}）`
      ).join('、'));
  }

  return {
    summary, categories, terminals, events,
    unknownFields: [...unknownFields].sort(),
    skippedFiles,
    mismatchSuspects,
  };
}



/* ================================================================
   狀態與邏輯（對應 index.html 的 Vue setup()）
================================================================ */
/* 用複本，避免匯入新資料時連「首次初始資料」（分類比對基準）一起被改掉 */
const dataset = reactive(structuredClone(EMBEDDED_DATASET));
const gitExportFileInput = ref(null);
const tab = ref('dashboard');
const fileInput = ref(null);
const trendCanvas = ref(null);
let chartInstance = null;

const CAT_COLORS = ['#8078d0','#e8ab7c','#5aab8c','#b98fca','#dd8a95','#7ba7d9','#c9b06a','#6a63b5'];
const catColorMap = {};
function catColor(cat){
  if(!catColorMap[cat]){
    const idx = Object.keys(catColorMap).length % CAT_COLORS.length;
    catColorMap[cat] = cat==='未分類' ? '#8a90a2' : CAT_COLORS[idx];
  }
  return catColorMap[cat];
}
function tagStyle(cat){
  const c = catColor(cat);
  return { background: c+'1a', color: c };
}

// ---------- dashboard chart filters ----------
const selectedCategories = ref([]);
const granularity = ref('week');
const chartType = ref('bar');
function toggleCategory(c){
  const i = selectedCategories.value.indexOf(c);
  if(i>=0) selectedCategories.value.splice(i,1); else selectedCategories.value.push(c);
}

const filteredEvents = computed(()=>{
  if(selectedCategories.value.length===0) return dataset.events;
  return dataset.events.filter(e=>selectedCategories.value.includes(e.category));
});

function bucketKey(dateStr, gran){
  const d = new Date(dateStr+'T00:00:00');
  if(gran==='day') return dateStr;
  if(gran==='month') return dateStr.slice(0,7);
  const day = (d.getDay()+6)%7;
  const monday = new Date(d);
  monday.setDate(d.getDate()-day);
  const yyyy = monday.getFullYear();
  const mm = String(monday.getMonth()+1).padStart(2,'0');
  const dd = String(monday.getDate()).padStart(2,'0');
  return `${yyyy}-${mm}-${dd}`;
}

const topChangedTerminals = computed(()=>{
  let list = dataset.terminals.filter(t=>t.changeCount>0);
  if(selectedCategories.value.length>0) list = list.filter(t=>selectedCategories.value.includes(t.category));
  return list.slice().sort((a,b)=> b.changeCount-a.changeCount || (a.lastChangeDate||'').localeCompare(b.lastChangeDate||'')).slice(0,25);
});

function hasValidCounter(t){
  if(!t) return false;
  const raw = t.counterNo;
  if(raw === null || raw === undefined) return false;
  const s = String(raw).trim();
  if(s === '' || s === '0') return false;
  const upper = s.toUpperCase();
  if(upper === 'N/A' || upper === 'NA') return false;
  return true;
}
function isInStock(t){
  return isWarehouseMarked(t) || isWarehouseStatus(t);
} 
function isNoCounter(t){
  if(!t) return false;
  if(isWarehouseMarked(t)) return false;
  return !hasValidCounter(t);
}
  const stockStats = computed(()=>{
  const inStock = dataset.terminals.filter(isInStock).length;
  const noCounter = dataset.terminals.filter(isNoCounter).length;
  const assigned = dataset.terminals.length - inStock - noCounter;
  return { inStock, noCounter, assigned };
});

const stockBreakdown = computed(()=>{
  return dataset.categories.map(cat=>{
    const terms = dataset.terminals.filter(t=>t.category===cat);
    const inStock = terms.filter(isInStock).length;
    const noCounter = terms.filter(isNoCounter).length;
    const assigned = terms.length - inStock - noCounter;
    return { category:cat, total: terms.length, inStock, noCounter, assigned };
  });
});

function sortTop(){ /* placeholder */ }

function buildTrendChart(){
  if(!trendCanvas.value) return;
  const gran = granularity.value;
  const cats = selectedCategories.value.length ? selectedCategories.value : dataset.categories;
  const buckets = new Set();
  const grid = {};
  cats.forEach(c=>grid[c]={});
  dataset.events.forEach(e=>{
    if(!cats.includes(e.category)) return;
    const b = bucketKey(e.date, gran);
    buckets.add(b);
    grid[e.category][b] = (grid[e.category][b]||0)+1;
  });
  const sortedBuckets = [...buckets].sort();
  const datasets = cats.map(c=>({
    label:c,
    data: sortedBuckets.map(b=>grid[c][b]||0),
    backgroundColor: catColor(c),
    borderColor: catColor(c),
    borderRadius: 4,
    tension:.3,
    fill:false,
  }));

  if(chartInstance) chartInstance.destroy();
  chartInstance = new Chart(trendCanvas.value, {
    type: chartType.value,
    data: { labels: sortedBuckets, datasets },
    options:{
      responsive:true, maintainAspectRatio:false,
      interaction:{ mode:'index', intersect:false },
      plugins:{ legend:{ position:'bottom', labels:{ boxWidth:10, font:{size:11} } } },
      scales:{
        x:{ stacked: chartType.value==='bar', grid:{ display:false } },
        y:{ stacked: chartType.value==='bar', beginAtZero:true, ticks:{ precision:0 } }
      }
    }
  });
}

// ---------- groups tab ----------
const groupSearch = ref('');
const groupCategoryFilter = ref('');
const groupOnlyChanged = ref('all');
const expanded = reactive(new Set());
function toggleExpand(key){ expanded.has(key) ? expanded.delete(key) : expanded.add(key); }

const eventsByTerminal = computed(()=>{
  const map = {};
  dataset.events.forEach(e=>{ (map[e.terminalId]=map[e.terminalId]||[]).push(e); });
  Object.values(map).forEach(list=>list.sort((a,b)=>a.date.localeCompare(b.date)));
  return map;
});

const groupedAllTerminals = computed(()=>{
  const map = {};
  dataset.terminals.forEach(t=>{ (map[t.category]=map[t.category]||[]).push(t); });
  return map;
});

const groupedTerminals = computed(()=>{
  const q = groupSearch.value.trim().toLowerCase();
  const map = {};
  dataset.terminals.forEach(t=>{
    if(groupCategoryFilter.value && t.category!==groupCategoryFilter.value) return;
    if(groupOnlyChanged.value==='changed' && t.changeCount===0) return;
    if(q){
      const hay = [t.terminalId,t.category,t.merchantCode,t.assetStatus,t.groupKey].join(' ').toLowerCase();
      if(!hay.includes(q)) return;
    }
    (map[t.category]=map[t.category]||[]).push(t);
  });
  return map;
});
const visibleCategoriesForGroups = computed(()=> dataset.categories.filter(c=>groupedTerminals.value[c] && groupedTerminals.value[c].length));

/* ---------------------------------------------------------------
   倉庫標記寬鬆判斷：布林 true、字串 "true"、數字 1 都視為倉庫
---------------------------------------------------------------- */
/* 倉庫標記寬鬆判斷：布林 true、字串 "true"、數字 1 都算 */
function isWarehouseMarked(t){
  if(!t) return false;
  const v = t.warehouseStock;
  if(v === true) return true;
  if(v === 1) return true;
  if(typeof v === 'string' && v.trim().toLowerCase() === 'true') return true;
  return false;
}

/* 狀態欄位是否含「倉庫」字樣（含 5F倉庫、資訊倉庫、倉庫備品、倉庫庫存） */
function isWarehouseStatus(t){
  if(!t) return false;
  const s = (t.assetStatus == null) ? '' : String(t.assetStatus).trim();
  if(!s) return false;
  return /倉庫|5F倉庫|資訊倉庫|倉庫備品|倉庫庫存/.test(s);
}

// ---------- audit / anti-theft ----------
const locationMeta = {
  warehouse: { label:'倉庫內', icon:'🏬', desc:'資訊倉庫欄位標記為「✔」（warehouseStock = true）；此標記優先於櫃號欄位' },
  counter:   { label:'櫃位使用中', icon:'🏪', desc:'非倉庫標記，且櫃號欄位有值（非空、非 "0"、非 "N/A"），機台已配置到特定櫃位' },
  other:     { label:'公用機台', icon:'🔄', desc:'非倉庫標記，且櫃號為空，屬公用／彈性調度機台（不列為異常）' },
};
const auditLocationOrder = ['warehouse','counter','other'];

function locationGroup(t){
  // ① 寬鬆倉庫標記
  if(isWarehouseMarked(t)) return 'warehouse';
  // ② 狀態欄位含「倉庫」字樣（避免 warehouseStock 欄位損毀或字串化）
  if(isWarehouseStatus(t)) return 'warehouse';
  // ③ 有櫃號 → 櫃位使用中
  if(hasValidCounter(t)) return 'counter';
  // ④ 其餘 → 公用機台
  return 'other';
}

function latestRemark(t){
  if(!t) return '';
  const hist = eventsByTerminal.value[t.terminalId] || [];
  for(let i=hist.length-1;i>=0;i--){
    if(hist[i].remark) return hist[i].remark;
  }
  return '';
}

function allRemarks(t){
  if(!t) return '';
  const hist = eventsByTerminal.value[t.terminalId] || [];
  const remarks = [];
  hist.forEach(e=>{ if(e.remark && !remarks.includes(e.remark)) remarks.push(e.remark); });
  return remarks.join('；');
}

function isMachineNoField(v){
  const s = String(v == null ? '' : v);
  return s === 'machineNo' || s === '機號'
      || s.includes('machineNo') || s.includes('機號')
      || s.includes('機台編號');
}

function isBlankMachineNo(v){
  if(v == null) return true;
  const s = String(v).trim();
  if(s === '' || s === '0') return true;
  const u = s.toUpperCase();
  return u === 'N/A' || u === 'NA';
}

function getMachineNoForAudit(t){
  if(!t) return '';

  // 1) 目前機號有值就直接用
  if(!isBlankMachineNo(t.machineNo)){
    return String(t.machineNo).trim();
  }

  // 2) 目前機號為空 → 回推事件歷史，找出最後一次已知的機號
  const hist = eventsByTerminal.value[t.terminalId] || [];
  for(let i = hist.length - 1; i >= 0; i--){
    const ev = hist[i];
    const changes = ev.changes || [];
    for(const c of changes){
      if(!isMachineNoField(c.field) && !isMachineNoField(c.label)) continue;

      if(!isBlankMachineNo(c.newValue)){
        return String(c.newValue).trim();
      }
      if(!isBlankMachineNo(c.oldValue)){
        return String(c.oldValue).trim();
      }
    }
  }

  return '';
}

// ---------- 備註特殊字串標記 ----------
const DEFAULT_REMARK_KEYWORDS = ['待報修','故障','測試用','測試','專用'];
const REMARK_KW_STORAGE = 'remarkKeywords_v1';
function loadRemarkKeywords(){
  try{
    const raw = localStorage.getItem(REMARK_KW_STORAGE);
    if(raw){ const arr = JSON.parse(raw); if(Array.isArray(arr)) return arr; }
  }catch(e){}
  return DEFAULT_REMARK_KEYWORDS.slice();
}
const remarkKeywords = ref(loadRemarkKeywords());
const newRemarkKeyword = ref('');
const auditOnlyRemarkFlag = ref(false);
function persistRemarkKeywords(){
  try{ localStorage.setItem(REMARK_KW_STORAGE, JSON.stringify(remarkKeywords.value)); }catch(e){}
}
function addRemarkKeyword(){
  const k = newRemarkKeyword.value.trim();
  if(k && !remarkKeywords.value.includes(k)){ remarkKeywords.value.push(k); persistRemarkKeywords(); }
  newRemarkKeyword.value = '';
}
function removeRemarkKeyword(k){
  remarkKeywords.value = remarkKeywords.value.filter(x=>x!==k);
  persistRemarkKeywords();
}
function resetRemarkKeywords(){
  remarkKeywords.value = DEFAULT_REMARK_KEYWORDS.slice();
  persistRemarkKeywords();
}
// 回傳 [{keyword, remarks:[...]}]；掃描該機台所有事件的 remark
function remarkKeywordMatches(t){
  if(!t) return [];
  const hist = eventsByTerminal.value[t.terminalId] || [];
  const out = [];
  remarkKeywords.value.forEach(k=>{
    const hits = [];
    hist.forEach(e=>{
      const r = e.remark ? String(e.remark) : '';
      if(r && r.includes(k) && !hits.includes(r)) hits.push(r);
    });
    if(hits.length) out.push({ keyword:k, remarks:hits });
  });
  return out;
}

function auditFlags(t){
  const flags = [];
  {
    const rm = remarkKeywordMatches(t);
    if(rm.length) flags.push('備註含特殊字串：' + rm.map(m=>`「${m.keyword}」（${m.remarks.join('、')}）`).join('、'));
  }

  const suspects = (dataset.mismatchSuspects || []);
  const hit = suspects.find(s => s.terminalId === t.terminalId);
  if(hit){
    flags.push(`分類疑似輸入錯誤：原始為「${hit.baselineCategory}」，目前為「${hit.currentCategory}」，請確認來源檔案`);
  }

  const rawStatus = (t.assetStatus == null) ? '' : String(t.assetStatus).trim();
  const status = (rawStatus.toUpperCase() === 'N/A' || rawStatus.toUpperCase() === 'NA') ? '' : rawStatus;
  const hasCounter = hasValidCounter(t);

  const rawMachineNo = (t.machineNo == null) ? '' : String(t.machineNo).trim();
  const upperMachineNo = rawMachineNo.toUpperCase();
  const hasMachineNo = !(rawMachineNo === '' || rawMachineNo === '0'
                        || upperMachineNo === 'N/A' || upperMachineNo === 'NA');

  const markedWarehouse = isWarehouseMarked(t);
  const statusWarehouse = isWarehouseStatus(t);

  if(markedWarehouse && !statusWarehouse && hasCounter){
    flags.push('應在倉庫：倉庫標記為「是」，但櫃號未清空（'+t.counterNo+'），且狀態欄位非倉庫字樣');
  } else if(markedWarehouse && !statusWarehouse){
    flags.push('應在倉庫：倉庫標記為「是」，但狀態欄位為「'+(status||'(空白)')+'」，請確認');
  } else if(!markedWarehouse && statusWarehouse && !hasCounter && !hasMachineNo){
    flags.push('狀態欄位含「倉庫」但倉庫標記為否，請確認 warehouseStock 欄位是否正確');
  }

  if(!markedWarehouse && !statusWarehouse && !hasCounter && !hasMachineNo && !status){
    flags.push('無櫃號、無機號、狀態空白，且不在倉庫，目前資料無法定位此機台');
  }
  return flags;
}

const auditDate = ref((dataset.summary.lastCommitDate ? dataset.summary.lastCommitDate.slice(0,10) : new Date().toISOString().slice(0,10)));
const auditOperator = ref('');
const auditSearch = ref('');
const auditCategoryFilter = ref('');
const auditLocationFilter = ref('');
const auditOnlyPending = ref(false);

const AUDIT_STORAGE_PREFIX = 'assetAudit_v1_';
const auditRecords = reactive({});

function loadAuditRecords(date){
  Object.keys(auditRecords).forEach(k=>delete auditRecords[k]);
  try{
    const raw = localStorage.getItem(AUDIT_STORAGE_PREFIX+date);
    if(raw) Object.assign(auditRecords, JSON.parse(raw));
  }catch(e){ console.warn('讀取盤點紀錄失敗', e); }
}
function persistAuditRecords(){
  try{ localStorage.setItem(AUDIT_STORAGE_PREFIX+auditDate.value, JSON.stringify(auditRecords)); }
  catch(e){ console.warn('寫入盤點紀錄失敗', e); }
}
function auditKey(t){ return t.groupKey; }
function getAuditRecord(t){
  return auditRecords[auditKey(t)] || { checked:false, by:'', at:'', note:'' };
}
function toggleAuditCheck(t){
  const k = auditKey(t);
  const cur = auditRecords[k] || { checked:false, by:'', at:'', note:'' };
  const next = Object.assign({}, cur, { checked: !cur.checked });
  if(next.checked){
    next.by = auditOperator.value || cur.by || '';
    next.at = new Date().toISOString();
  }
  auditRecords[k] = next;
  persistAuditRecords();
}
function updateAuditNote(t, val){
  const k = auditKey(t);
  const cur = auditRecords[k] || { checked:false, by:'', at:'', note:'' };
  auditRecords[k] = Object.assign({}, cur, { note: val });
  persistAuditRecords();
}
function clearAuditForDate(){
  if(!confirm('確定要清空 '+auditDate.value+' 的盤點紀錄嗎？此動作無法復原。')) return;
  Object.keys(auditRecords).forEach(k=>delete auditRecords[k]);
  try{ localStorage.removeItem(AUDIT_STORAGE_PREFIX+auditDate.value); }catch(e){}
}
watch(auditDate, (d)=>{ loadAuditRecords(d); });

const auditFilteredTerminals = computed(()=>{
  const q = auditSearch.value.trim().toLowerCase();
  return dataset.terminals.filter(t=>{
    if(auditCategoryFilter.value && t.category !== auditCategoryFilter.value) return false;
    const loc = locationGroup(t);
    if(auditLocationFilter.value && loc !== auditLocationFilter.value) return false;
    if(q){
      const hay = [t.terminalId,t.category,t.assetDescription,t.counterNo,t.machineNo,t.merchantCode,t.assetStatus,t.groupKey,allRemarks(t)].join(' ').toLowerCase();
      if(!hay.includes(q)) return false;
    }
    if(auditOnlyRemarkFlag.value && remarkKeywordMatches(t).length===0) return false;
    if(auditOnlyPending.value){
      const rec = getAuditRecord(t);
      const flagged = auditFlags(t).length>0;
      if(rec.checked && !flagged) return false;
    }
    return true;
  });
});

const auditGrouped = computed(()=>{
  const groups = { warehouse:{}, counter:{}, other:{} };
  auditFilteredTerminals.value.forEach(t=>{
    const loc = locationGroup(t);
    (groups[loc][t.category] = groups[loc][t.category] || []).push(t);
  });
  return groups;
});

const auditSummary = computed(()=>{
  const list = auditFilteredTerminals.value;
  let checked=0, flagged=0, otherCount=0, remarkFlagged=0;
  list.forEach(t=>{
    if(getAuditRecord(t).checked) checked++;
    if(auditFlags(t).length>0) flagged++;
    if(remarkKeywordMatches(t).length>0) remarkFlagged++;
    if(locationGroup(t)==='other') otherCount++;
  });
  return { total:list.length, checked, pending:list.length-checked, flagged, otherCount, remarkFlagged };
});

function exportAuditExcel(){
  const wb = XLSX.utils.book_new();
  const rows = auditFilteredTerminals.value.map(t=>{
    const rec = getAuditRecord(t);
    return {
      '稽核日期': auditDate.value,
      '位置分類': locationMeta[locationGroup(t)].label,
      '分類': t.category,
      '機號': t.terminalId,
      '分類_機號': t.groupKey,
      '型號描述': t.assetDescription,
      '目前櫃號': t.counterNo,
      '目前機號': t.machineNo,
      '機號(含歷史)': getMachineNoForAudit(t),
      '商戶代碼': t.merchantCode,
      '狀態/櫃位': t.assetStatus,
      '倉庫庫存': t.warehouseStock ? '是':'否',
      '累計換機次數': t.changeCount,
      '最近換機日期': t.lastChangeDate,
      '最後同步時間': t.lastCommitDate,
      '備註特殊字串': remarkKeywordMatches(t).map(m=>m.keyword).join('、'),
      '異常旗標': auditFlags(t).join('；'),
      '盤點狀態': rec.checked ? '已盤點' : '未盤點',
      '盤點人': rec.by,
      '盤點時間': rec.at,
      '異動備註': allRemarks(t),
      '盤點備註': rec.note,
    };
  });
  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{'提示':'目前篩選條件下無資料'}]);
  XLSX.utils.book_append_sheet(wb, ws, '稽核盤點清單');
  XLSX.writeFile(wb, `資產稽核盤點_${auditDate.value}.xlsx`);
}

// ---------- events tab ----------
const eventSearch = ref('');
const eventCategoryFilter = ref('');
const eventDateFrom = ref('');
const eventDateTo = ref('');
const evSortKey = ref('date');
const evSortDir = ref(-1);
function sortEv(key){ if(evSortKey.value===key) evSortDir.value*=-1; else { evSortKey.value=key; evSortDir.value=1; } }
function clearEventFilters(){ eventSearch.value=''; eventCategoryFilter.value=''; eventDateFrom.value=''; eventDateTo.value=''; }

const sortedFilteredEvents = computed(()=>{
  const q = eventSearch.value.trim().toLowerCase();
  let list = dataset.events.filter(e=>{
    if(eventCategoryFilter.value && e.category!==eventCategoryFilter.value) return false;
    if(eventDateFrom.value && e.date < eventDateFrom.value) return false;
    if(eventDateTo.value && e.date > eventDateTo.value) return false;
    if(q){
      const hay = [e.terminalId,e.category,e.remark,e.groupKey].join(' ').toLowerCase();
      if(!hay.includes(q)) return false;
    }
    return true;
  });
  const key = evSortKey.value, dir = evSortDir.value;
  list = list.slice().sort((a,b)=>{
    const av=a[key]||'', bv=b[key]||'';
    return av<bv ? -1*dir : av>bv ? 1*dir : 0;
  });
  return list;
});

const reportFilterDesc = computed(()=>{
  const parts=[];
  parts.push(eventCategoryFilter.value ? ('分類='+eventCategoryFilter.value) : '全部分類');
  if(eventDateFrom.value || eventDateTo.value) parts.push('日期 '+(eventDateFrom.value||'—')+' ~ '+(eventDateTo.value||'—'));
  if(eventSearch.value) parts.push('關鍵字="'+eventSearch.value+'"');
  return parts.join('，');
});

const nowStr = new Date().toLocaleString('zh-TW');
function printReport(){ window.print(); }

// ---------- forecast ----------
function daysBetween(d1,d2){ return Math.round((new Date(d2+'T00:00:00') - new Date(d1+'T00:00:00'))/86400000); }
function addDays(dateStr, days){ const d=new Date(dateStr+'T00:00:00'); d.setDate(d.getDate()+Math.round(days)); return d.toISOString().slice(0,10); }
function mondayOf(dateStr){
  const d = new Date(dateStr+'T00:00:00');
  const day = (d.getDay()+6)%7;
  d.setDate(d.getDate()-day);
  return d.toISOString().slice(0,10);
}

function isTestOrTempTerminal(t){
  if(!t) return false;
  const hist = eventsByTerminal.value[t.terminalId] || [];
  return hist.some(e => /測試|臨調|臨時調撥|test/i.test(String(e.remark || '')));
}

const terminalRawIntervals = computed(()=>{
  const map = {};
  dataset.terminals.forEach(t=>{
    const hist = (eventsByTerminal.value[t.terminalId]||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));
    const intervals = [];
    for(let i=1;i<hist.length;i++) intervals.push(daysBetween(hist[i-1].date, hist[i].date));
    map[t.terminalId] = intervals;
  });
  return map;
});

const terminalValidIntervals = computed(()=>{
  const map = {};
  dataset.terminals.forEach(t=>{
    if(isTestOrTempTerminal(t)){ map[t.terminalId] = []; return; }
    map[t.terminalId] = (terminalRawIntervals.value[t.terminalId]||[]).filter(d=>d>=30);
  });
  return map;
});

const CATEGORY_SAMPLE_THRESHOLD = 5;

const categorySampleStats = computed(()=>{
  const groups = {};
  dataset.terminals.forEach(t=>{
    const arr = terminalValidIntervals.value[t.terminalId]||[];
    if(arr.length) (groups[t.category]=groups[t.category]||[]).push(...arr);
  });
  const stats = {};
  Object.keys(groups).forEach(cat=>{
    const arr = groups[cat];
    stats[cat] = { count: arr.length, avg: arr.reduce((a,b)=>a+b,0)/arr.length };
  });
  return stats;
});

const globalAvgInterval = computed(()=>{
  const all = [];
  dataset.terminals.forEach(t=>{ all.push(...(terminalValidIntervals.value[t.terminalId]||[])); });
  if(!all.length) return 365;
  return all.reduce((a,b)=>a+b,0)/all.length;
});

const referenceDate = computed(()=>{
  if(dataset.summary.lastCommitDate) return dataset.summary.lastCommitDate.slice(0,10);
  if(dataset.summary.dateRange && dataset.summary.dateRange[1]) return dataset.summary.dateRange[1];
  return new Date().toISOString().slice(0,10);
});

const categoryStandardTable = computed(()=>{
  return dataset.categories.map(cat=>{
    const terms = dataset.terminals.filter(t=>t.category===cat);
    const stat = categorySampleStats.value[cat];
    const sufficient = !!(stat && stat.count>=CATEGORY_SAMPLE_THRESHOLD);
    return {
      category:cat,
      totalTerminals: terms.length,
      sampleCount: stat ? stat.count : 0,
      avgDays: sufficient ? Math.round(stat.avg) : null,
      sufficient
    };
  });
});

const REPLACEMENT_EXCLUSIONS = [
  { groupKey:'聯合刷卡機_23611911', label:'2F測試機_1' },
  { groupKey:'台新刷卡機_64615986', label:'2F測試機_2' },
  { groupKey:'聯合刷卡機_23611885', label:'2F財務專用機' },
];
const REPLACEMENT_EXCLUSION_MAP = new Map(REPLACEMENT_EXCLUSIONS.map(e=>[e.groupKey, e.label]));
function replacementExclusionLabel(t){ return t ? REPLACEMENT_EXCLUSION_MAP.get(t.groupKey) : undefined; }
function isExcludedFromReplacement(t){ return !!replacementExclusionLabel(t); }

// ---------- 優先序① ----------
const forcedPriority = reactive({});
const forcedInput = ref('');
const forcedNote = ref('');
function addForcedTerminals(){
  const ids = forcedInput.value.split(/[,，\s\n]+/).map(s=>s.trim()).filter(Boolean);
  if(!ids.length) return;
  const now = new Date().toISOString().slice(0,10);
  ids.forEach(id=>{ forcedPriority[id] = { note: forcedNote.value||'', addedAt: now }; });
  forcedInput.value=''; forcedNote.value='';
}
function removeForcedTerminal(id){ delete forcedPriority[id]; }
const forcedPriorityList = computed(()=> Object.keys(forcedPriority).map(id=>({ terminalId:id, ...forcedPriority[id] })));

const LONG_IDLE_DAYS = 100;
function daysSinceLastChange(t, ref_){
  if(!t.lastChangeDate) return Infinity;
  return daysBetween(t.lastChangeDate, ref_);
}

function priorityLabel(p){
  return { 1:'①外部強制通知', 2:'②長期未更換', 3:'③分類平均週期', 4:'④全站平均週期' }[p] || '—';
}

const forecastList = computed(()=>{
  const ref_ = referenceDate.value;
  return dataset.terminals
    .filter(t=>!isExcludedFromReplacement(t))
    .map(t=>{
      let standardDays, source, priority, baseDate, predictedDate;

      if(forcedPriority[t.terminalId]){
        priority = 1; source = 'forced';
        baseDate = t.lastChangeDate || (t.lastCommitDate ? t.lastCommitDate.slice(0,10) : ref_);
        standardDays = 0;
        predictedDate = ref_;
      } else if(daysSinceLastChange(t, ref_) > LONG_IDLE_DAYS){
        priority = 2; source = 'idle';
        baseDate = t.lastChangeDate || (t.lastCommitDate ? t.lastCommitDate.slice(0,10) : ref_);
        standardDays = daysBetween(baseDate, ref_);
        predictedDate = ref_;
      } else {
        const catStat = categorySampleStats.value[t.category];
        if(catStat && catStat.count>=CATEGORY_SAMPLE_THRESHOLD){
          priority = 3; source = 'category';
          standardDays = Math.max(30, Math.round(catStat.avg));
        } else {
          priority = 4; source = 'global';
          standardDays = Math.max(30, Math.round(globalAvgInterval.value));
        }
        baseDate = t.lastChangeDate || (t.lastCommitDate ? t.lastCommitDate.slice(0,10) : ref_);
        predictedDate = addDays(baseDate, standardDays);
      }

      const daysUntil = daysBetween(ref_, predictedDate);
      const risk = daysUntil<=0 ? 'overdue' : (daysUntil<=30 ? 'soon' : 'normal');
      return { ...t, standardDays, source, priority, baseDate, predictedDate, daysUntil, risk };
    }).sort((a,b)=>
      a.priority-b.priority ||
      a.predictedDate.localeCompare(b.predictedDate) ||
      a.groupKey.localeCompare(b.groupKey)
    );
});

const forecastSearch = ref('');
const forecastCategoryFilter = ref('');
const forecastRiskFilter = ref('');

const filteredForecastBase = computed(()=>{
  const q = forecastSearch.value.trim().toLowerCase();
  return forecastList.value.filter(t=>{
    if(forecastCategoryFilter.value && t.category!==forecastCategoryFilter.value) return false;
    if(forecastRiskFilter.value && t.risk!==forecastRiskFilter.value) return false;
    if(q){
      const hay = [t.terminalId,t.category,t.groupKey].join(' ').toLowerCase();
      if(!hay.includes(q)) return false;
    }
    return true;
  });
});

const forecastRiskCounts = computed(()=>{
  const c = { overdue:0, soon:0, normal:0 };
  filteredForecastBase.value.forEach(t=>{ c[t.risk]++; });
  return c;
});

const forecastPriorityCounts = computed(()=>{
  const c = { 1:0, 2:0, 3:0, 4:0 };
  filteredForecastBase.value.forEach(t=>{ c[t.priority] = (c[t.priority]||0)+1; });
  return c;
});

const weeklyCapacity = ref(20);
const monthlyCapacity = ref(200);
function monthKeyOf(dateStr){ return dateStr.slice(0,7); }
const leveledForecast = computed(()=>{
  const wcap = weeklyCapacity.value>0 ? weeklyCapacity.value : 20;
  const mcap = monthlyCapacity.value>0 ? monthlyCapacity.value : 200;
  const sorted = filteredForecastBase.value;
  if(!sorted.length) return [];
  let cursorWeek = mondayOf(sorted[0].predictedDate < referenceDate.value ? sorted[0].predictedDate : referenceDate.value);
  let countInWeek = 0;
  const monthCounts = {};
  const result = [];
  for(const item of sorted){
    while(true){
      const mKey = monthKeyOf(cursorWeek);
      if(countInWeek < wcap && (monthCounts[mKey]||0) < mcap) break;
      cursorWeek = addDays(cursorWeek, 7);
      countInWeek = 0;
    }
    countInWeek++;
    const mKey = monthKeyOf(cursorWeek);
    monthCounts[mKey] = (monthCounts[mKey]||0)+1;
    result.push({ ...item, assignedWeek: cursorWeek, queueNo: countInWeek, assignedMonth: mKey });
  }
  return result;
});

const weeklyGroups = computed(()=>{
  const map = {};
  leveledForecast.value.forEach(item=>{ (map[item.assignedWeek]=map[item.assignedWeek]||[]).push(item); });
  return Object.keys(map).sort().map(w=>({
    weekStart:w, weekEnd: addDays(w,6), items: map[w], count: map[w].length
  }));
});

const monthlyGroups = computed(()=>{
  const map = {};
  leveledForecast.value.forEach(item=>{ (map[item.assignedMonth]=map[item.assignedMonth]||[]).push(item); });
  return Object.keys(map).sort().map(m=>({
    month:m, items: map[m], count: map[m].length
  }));
});

const expandedWeeks = reactive(new Set());
function toggleForecastWeek(w){ expandedWeeks.has(w) ? expandedWeeks.delete(w) : expandedWeeks.add(w); }

const forecastPage = reactive({});
const forecastShowAll = reactive(new Set());
function toggleForecastShowAll(weekStart){
  if(forecastShowAll.has(weekStart)) forecastShowAll.delete(weekStart);
  else forecastShowAll.add(weekStart);
}
function forecastWeekPageCount(wk){ return Math.max(1, Math.ceil(wk.count/100)); }
function forecastWeekPageItems(wk){
  if(forecastShowAll.has(wk.weekStart)) return wk.items;
  const p = forecastPage[wk.weekStart]||0;
  return wk.items.slice(p*100, p*100+100);
}
function forecastChangePage(weekStart, delta){
  const cur = forecastPage[weekStart]||0;
  forecastPage[weekStart] = Math.max(0, cur+delta);
}

function riskLabel(r){ return r==='overdue' ? '已到期' : (r==='soon' ? '即將到期' : '正常'); }
function riskClass(r){ return r==='overdue' ? 'risk-high' : (r==='soon' ? 'risk-mid' : 'risk-low'); }
function sourceLabel(s){
  return s==='forced' ? '外部強制通知' : s==='idle' ? '長期未換(逾100天)' : s==='category' ? '依分類平均' : '依全站平均';
}

// ---------- 分類修正清單 ----------
const mismatchFixList = computed(()=>{
  return (dataset.mismatchSuspects || [])
    .slice()
    .sort((a,b)=> a.terminalId.localeCompare(b.terminalId));
});

const uniqueBaselineCategories = computed(()=>{
  const s = new Set(mismatchFixList.value.map(x=>x.baselineCategory));
  return [...s].sort();
});

const uniqueCurrentCategories = computed(()=>{
  const s = new Set(mismatchFixList.value.map(x=>x.currentCategory));
  return [...s].sort();
});

const fixListPlainText = computed(()=>{
  if(!mismatchFixList.value.length) return '（目前沒有需要修正的項目）';
  const lines = [];
  lines.push('# 分類輸入錯誤修正清單');
  lines.push('# 產生時間：' + nowStr);
  lines.push('# 共 ' + mismatchFixList.value.length + ' 台');
  lines.push('');
  mismatchFixList.value.forEach((s,i)=>{
    lines.push(`${i+1}. terminals/${s.terminalId}.json`);
    lines.push(`   目前分類：${s.currentCategory}`);
    lines.push(`   應修正為：${s.baselineCategory}`);
    lines.push(`   型號描述：${s.assetDescription || '—'}｜商戶代碼：${s.merchantCode || '—'}`);
    lines.push(`   修改：將 "category": "${s.currentCategory}" 改為 "category": "${s.baselineCategory}"`);
    lines.push('');
  });
  return lines.join('\n');
});

function copyToClipboard(text, okMsg){
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(()=>{
      importStatus.value = { type:'success', message: okMsg };
      setTimeout(()=>{ if(importStatus.value && importStatus.value.type==='success') importStatus.value = null; }, 2500);
    }).catch(()=>{
      window.prompt('請手動複製以下內容：', text);
    });
  } else {
    window.prompt('請手動複製以下內容：', text);
  }
}

function copyFixLine(s){
  const text = `"category": "${s.baselineCategory}"`;
  copyToClipboard(text, `已複製 ${s.terminalId} 的修正片段：${text}`);
}

function copyFilePath(s){
  const text = `terminals/${s.terminalId}.json`;
  copyToClipboard(text, `已複製檔案路徑：${text}`);
}

function copyAllFixText(){
  copyToClipboard(fixListPlainText.value, `已複製全部 ${mismatchFixList.value.length} 筆修正項目`);
}

function exportFixListExcel(){
  const wb = XLSX.utils.book_new();
  const rows = mismatchFixList.value.map((s,i)=>({
    '序號': i+1,
    '機台編號': s.terminalId,
    '目前分類（錯誤）': s.currentCategory,
    '應修正為（原始）': s.baselineCategory,
    '型號描述': s.assetDescription,
    '商戶代碼': s.merchantCode,
    '檔案路徑': `terminals/${s.terminalId}.json`,
    '建議修正內容': `"category": "${s.baselineCategory}"`,
  }));
  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{'提示':'目前沒有需要修正的項目'}]);
  XLSX.utils.book_append_sheet(wb, ws, '分類修正清單');
  XLSX.writeFile(wb, `分類修正清單_${new Date().toISOString().slice(0,10)}.xlsx`);
}

// ---------- git log export ----------
const GIT_EXPORT_COMMAND = "git log -p --unified=15 --no-merges -- terminals/*.json > out15.txt";
const gitCmdCopied = ref(false);
function copyGitCommand(){
  const done = () => { gitCmdCopied.value = true; setTimeout(()=>{ gitCmdCopied.value = false; }, 1800); };
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(GIT_EXPORT_COMMAND).then(done).catch(()=>{
      window.prompt('請手動複製以下指令：', GIT_EXPORT_COMMAND);
    });
  }else{
    window.prompt('請手動複製以下指令：', GIT_EXPORT_COMMAND);
  }
}

function formatBytes(n){
  if(n < 1024) return n + ' B';
  if(n < 1024*1024) return (n/1024).toFixed(1) + ' KB';
  return (n/1024/1024).toFixed(2) + ' MB';
}
function formatTimestampForFilename(d){
  const pad = x => String(x).padStart(2,'0');
  return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'_'+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds());
}

const gitDropActive = ref(false);
const gitExportFiles = reactive([]);
const gitExportHistory = reactive([]);
const usedGitExportNames = new Set();
let gitExportSeq = 0;

function buildUniqueExportName(d){
  let base = 'out_' + formatTimestampForFilename(d);
  let name = base + '.txt';
  let n = 2;
  while(usedGitExportNames.has(name)){
    name = base + '_' + n + '.txt';
    n++;
  }
  usedGitExportNames.add(name);
  return name;
}

const importStatus = ref(null);

function processGitExportFile(file){
  const reader = new FileReader();
  reader.onerror = () => {
    importStatus.value = { type:'error', message:'讀取 '+file.name+' 失敗：'+(reader.error ? reader.error.message : '未知錯誤') };
  };
  reader.onload = () => {
    const text = reader.result;
    const now = new Date();
    const newName = buildUniqueExportName(now);
    const lineCount = (text.match(/\n/g)||[]).length + 1;
    const diffBlockCount = (text.match(/diff --git [^\n]*a\/terminals\//g)||[]).length;
    const blob = new Blob([text], {type:'text/plain'});
    const entry = {
      id: 'ge' + (++gitExportSeq),
      originalName: file.name,
      sizeLabel: formatBytes(file.size),
      lineCount,
      diffBlockCount,
      processedAt: now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0')+' '
                   +String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0')+':'+String(now.getSeconds()).padStart(2,'0'),
      newName,
      text,
      blob,
    };
    gitExportFiles.push(entry);
    gitExportHistory.unshift(entry);
  };
  reader.readAsText(file, 'utf-8');
}

function onGitExportSelect(evt){
  const files = evt.target.files;
  if(files) Array.from(files).forEach(processGitExportFile);
  evt.target.value = '';
}
function onGitExportDrop(evt){
  gitDropActive.value = false;
  const files = evt.dataTransfer && evt.dataTransfer.files;
  if(files) Array.from(files).forEach(processGitExportFile);
}

function triggerBlobDownload(blob, filename){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(a.href), 5000);
}
function downloadGitExportFile(f){ triggerBlobDownload(f.blob, f.newName); }
function redownloadGitExportHistory(h){ triggerBlobDownload(h.blob, h.newName); }

// ★ 修正：移除重複 const parsed、補上 notes、傳入 baseline
function importGitExportFile(f){
  try{
    const parsed = parseGitLogText(f.text, { baseline: EMBEDDED_DATASET });
    if(!parsed.events.length && !parsed.terminals.length){
      importStatus.value = { type:'error', message:'未能從 '+f.originalName+' 解析出任何機台資料，請確認指令與檔案內容正確。' };
      return;
    }
    const notes = [];
    if(parsed.mismatchSuspects && parsed.mismatchSuspects.length){
      notes.push(
        '⚠ 偵測到 ' + parsed.mismatchSuspects.length +
        ' 台分類疑似輸入錯誤（以首次初始資料比對）：' +
        parsed.mismatchSuspects.map(s =>
          `${s.terminalId}（目前：${s.currentCategory}，原始：${s.baselineCategory}）`
        ).join('、')
      );
    }
    if(parsed.skippedFiles && parsed.skippedFiles.length){
      notes.push('⚠ 有 ' + parsed.skippedFiles.length +
                 ' 個 diff 因混入多個 terminalId 而被丟棄（詳見 console）。');
    }
    const prevTerminals = snapshotTerminals();      // 覆蓋前先記住舊清單
    Object.assign(dataset, parsed);
    importCheck.value = buildImportCheck(prevTerminals);
    if(importCheck.value) notes.push(importCheckNote(importCheck.value));
    expanded.clear();
    expandedWeeks.clear();
    Object.keys(forecastPage).forEach(k=>delete forecastPage[k]);
    forecastShowAll.clear();
    selectedCategories.value = [];

    const baseMsg = '已套用 '+f.newName+' 為最新資料：機台 ' + parsed.summary.totalTerminals +
                    ' 台，換機事件 ' + parsed.summary.totalEvents + ' 筆。';
    importStatus.value = notes.length
      ? { type:'info',    message: baseMsg + '　' + notes.join('　') }
      : { type:'success', message: baseMsg };
  }catch(err){
    console.error('[importGitExportFile] 解析失敗', err);
    importStatus.value = { type:'error', message:'解析 '+f.originalName+' 失敗：'+err.message };
  }
}

// <<ID-CHECK-BEGIN
/* ---------------------------------------------------------------
   機號格式檢查 ＋ 匯入前後差異
   - 同一分類的機號長度應該一致；若 ≥90% 為同一長度，長度不同者視為「疑似打錯」
   - 刪掉一個字元後，等於同分類另一個既有機號 → 疑似多打一碼（可能是重複建檔）
---------------------------------------------------------------- */
const importCheck = ref(null);

function detectIdAnomalies(terminals){
  const byCat = new Map();
  (terminals || []).forEach(t => {
    const c = t.category || '';
    if(!byCat.has(c)) byCat.set(c, []);
    byCat.get(c).push(t);
  });
  const out = [];
  byCat.forEach((list, cat) => {
    if(list.length < 5) return;                         // 樣本太少，不判斷
    const ids = list.map(t => String(t.terminalId == null ? '' : t.terminalId));
    const idSet = new Set(ids);
    const lenCount = new Map();
    ids.forEach(id => lenCount.set(id.length, (lenCount.get(id.length) || 0) + 1));
    let modeLen = 0, modeCnt = 0;
    lenCount.forEach((n, len) => { if(n > modeCnt){ modeCnt = n; modeLen = len; } });
    const reliable = modeCnt / list.length >= 0.9;      // 長度夠一致，才拿來當此分類的標準

    // 主流長度機號的「共同前綴」，用來縮小「疑似應為」的候選
    const dominant = ids.filter(id => id.length === modeLen);
    let prefix = '';
    for(let k = 1; k <= modeLen; k++){
      const cnt = new Map();
      dominant.forEach(id => { const p = id.slice(0, k); cnt.set(p, (cnt.get(p) || 0) + 1); });
      let bestP = '', bestN = 0;
      cnt.forEach((n, p) => { if(n > bestN){ bestN = n; bestP = p; } });
      if(bestN / dominant.length >= 0.9) prefix = bestP; else break;
    }

    list.forEach((t, i) => {
      const id = ids[i];
      const issues = [];
      const suggestions = [];
      if(/\s/.test(id)) issues.push('機號含空白');
      if(reliable && id.length !== modeLen){
        issues.push(id.length > modeLen
          ? `比此分類多數（${modeLen} 碼）多了 ${id.length - modeLen} 碼`
          : `比此分類多數（${modeLen} 碼）少了 ${modeLen - id.length} 碼`);
      }
      if(id.length > 1 && ((reliable && id.length === modeLen + 1) || (!reliable && id.length >= 8))){
        const seen = new Set();
        for(let k = 0; k < id.length; k++){
          const cand = id.slice(0, k) + id.slice(k + 1);
          if(seen.has(cand)) continue;
          seen.add(cand);
          const exists = idSet.has(cand);
          if(reliable){
            if(cand.length === modeLen && (prefix.length >= 3 ? cand.startsWith(prefix) : exists)){
              suggestions.push({ id: cand, exists });
            }
          }else if(exists){
            suggestions.push({ id: cand, exists });
            if(!issues.length) issues.push('刪掉一個字元後等於另一個既有機號（疑似多打一碼）');
          }
        }
        suggestions.sort((a, b) => Number(a.exists) - Number(b.exists));  // 「目前沒有」的缺號排前面
      }
      if(!issues.length) return;
      out.push({ terminalId: id, category: cat, groupKey: t.groupKey || (cat + '_' + id),
        issues, suggestions, assetDescription: t.assetDescription, assetStatus: t.assetStatus,
        warehouseStock: !!t.warehouseStock, changeCount: t.changeCount });
    });
  });
  return out;
}

function snapshotTerminals(){
  return (dataset.terminals || []).map(t => ({
    terminalId: t.terminalId, category: t.category, groupKey: t.groupKey, assetDescription: t.assetDescription,
    counterNo: t.counterNo, machineNo: t.machineNo, assetStatus: t.assetStatus,
    warehouseStock: !!t.warehouseStock, changeCount: t.changeCount,
  }));
}

const tKey = t => t.groupKey || ((t.category || '') + '_' + (t.terminalId || ''));
function diffTerminalLists(prev, cur){
  const pm = new Map(prev.map(t => [tKey(t), t]));
  const cm = new Map(cur.map(t => [tKey(t), t]));
  const added = [], removed = [];
  cm.forEach((t, k) => { if(!pm.has(k)) added.push(t); });
  pm.forEach((t, k) => { if(!cm.has(k)) removed.push(t); });
  return { added, removed };
}

function buildImportCheck(prevTerminals){
  const cur = snapshotTerminals();
  const { added, removed } = diffTerminalLists(prevTerminals, cur);
  const before = new Set(detectIdAnomalies(prevTerminals).map(a => a.groupKey));
  const anomalies = detectIdAnomalies(cur).filter(a => !before.has(a.groupKey));   // 匯入後才出現的
  if(!added.length && !removed.length && !anomalies.length) return null;
  return { prevCount: prevTerminals.length, curCount: cur.length, added, removed, anomalies };
}

function importCheckNote(chk){
  let s = `⚠ 與匯入前相比（${chk.prevCount} → ${chk.curCount} 台）：新增 ${chk.added.length} 台、消失 ${chk.removed.length} 台`;
  if(chk.anomalies.length){
    s += `；新出現機號格式異常 ${chk.anomalies.length} 台：` +
      chk.anomalies.slice(0, 3).map(a => a.terminalId + (a.suggestions.length ? `（疑似應為 ${a.suggestions[0].id}）` : '')).join('、') +
      (chk.anomalies.length > 3 ? ' 等' : '');
  }
  return s + '（詳見下方）';
}
// ID-CHECK-END>>
const idAnomalies = computed(() => detectIdAnomalies(dataset.terminals));
const fixTabCount = computed(() => mismatchFixList.value.length + idAnomalies.value.length);

// <<DB-LOAD-BEGIN
/* ---------------------------------------------------------------
   從資料庫載入最新資料（GET /api/dataset/latest）
   後端把最新批次的資料表欄位還原成與內建資料集相同的格式，這裡直接套用，
   所有分頁（儀表板、分類機台清單、換機事件明細…）就會顯示資料庫中的資料。
---------------------------------------------------------------- */
const loadingDb = ref(false);
const dataSourceLabel = ref('內建資料');
const AUTOLOAD_KEY = 'autoLoadDb';
const autoLoadDb = ref((() => { try{ return localStorage.getItem(AUTOLOAD_KEY) !== '0'; }catch(e){ return true; } })());
watch(autoLoadDb, v => { try{ localStorage.setItem(AUTOLOAD_KEY, v ? '1' : '0'); }catch(e){} });

async function loadFromDb(opts = {}){
  const silent = !!opts.silent;                 // 開啟頁面自動載入時：不跳提示、失敗也不打擾
  if(loadingDb.value) return;
  loadingDb.value = true;
  try{
    let res;
    try{
      res = await fetch('Report/rest/Asset/getTerminalDataset', { headers: { 'Accept': 'application/json' } });
    }catch(e){
      throw new Error('無法連線到後端服務，請確認 Spring Boot 已啟動，且此網頁是從該服務網址開啟');
    }
    if(res.status === 204){
      if(!silent) importStatus.value = { type:'info', message:'資料庫目前沒有匯出資料；請先按一次「匯出 Excel 報表」。' };
      return;
    }
    if(!res.ok){
      let m = null; try{ m = (await res.json()).message; }catch(e){}
      throw new Error(m || ('HTTP ' + res.status + (res.status === 404 ? '（找不到 API，這個網頁不是由 Spring Boot 提供的？）' : '')));
    }
    const d = await res.json();
    const meta = d.meta;
    const prevTerminals = snapshotTerminals();   // 覆蓋前先記住目前畫面上的清單

    Object.assign(dataset, { summary: d.summary, categories: d.categories, terminals: d.terminals, events: d.events });
    expanded.clear();
    expandedWeeks.clear();
    Object.keys(forecastPage).forEach(k => delete forecastPage[k]);
    forecastShowAll.clear();
    selectedCategories.value = [];
    dataSourceLabel.value = `資料庫批次 #${meta.batchId}（匯出於 ${meta.exportedAt}）`;

    if(silent){ importCheck.value = null; return; }

    importCheck.value = buildImportCheck(prevTerminals);
    const notes = [];
    if(importCheck.value) notes.push(importCheckNote(importCheck.value));
    if(meta.datasetTotalEvents != null && meta.eventCount < meta.datasetTotalEvents){
      notes.push(`⚠ 資料庫只有 ${meta.eventCount} 筆事件（匯出當時資料集共 ${meta.datasetTotalEvents} 筆；匯出時套用篩選：${meta.filterDesc || '—'}），畫面事件是篩選後的範圍。`);
    }
    const base = `已從資料庫載入最新資料（批次 #${meta.batchId}，匯出於 ${meta.exportedAt}）：機台 ${meta.terminalCount} 台、換機事件 ${meta.eventCount} 筆。`;
    importStatus.value = notes.length ? { type:'info', message: base + '　' + notes.join('　') } : { type:'success', message: base };
  }catch(err){
    if(silent){ console.warn('[自動載入資料庫] 略過：', err.message); }
    else{
      console.error('[loadFromDb] 失敗', err);
      importStatus.value = { type:'error', message:'從資料庫載入失敗：' + err.message };
    }
  }finally{
    loadingDb.value = false;
  }
}
// DB-LOAD-END>>

// ---------- upload ----------
function onFileUpload(evt){
  const file = evt.target.files && evt.target.files[0];
  if(!file){
    importStatus.value = { type:'info', message:'未選取任何檔案。' };
    return;
  }
  importStatus.value = { type:'info', message:'讀取中：'+file.name+' …' };
  const reader = new FileReader();
  reader.onerror = () => {
    importStatus.value = { type:'error', message:'檔案讀取失敗：'+(reader.error ? reader.error.message : '未知錯誤') };
  };
  reader.onload = () => {
    try{
      const parsed = parseGitLogText(reader.result, {
        baseline: EMBEDDED_DATASET,
      });
      if(!parsed.events.length && !parsed.terminals.length){
        importStatus.value = { type:'error', message:'未能從此檔案解析出任何機台資料，請確認檔案格式為「git log --patch」匯出的文字檔（需包含 terminals/*.json 的 diff 內容）。' };
        return;
      }
      const prevTerminals = snapshotTerminals();    // 覆蓋前先記住舊清單
      Object.assign(dataset, parsed);
      importCheck.value = buildImportCheck(prevTerminals);
      expanded.clear();
      expandedWeeks.clear();
      Object.keys(forecastPage).forEach(k=>delete forecastPage[k]);
      forecastShowAll.clear();
      selectedCategories.value = [];
      tab.value = 'dashboard';

      let msg = '已成功匯入新資料：機台 ' + parsed.summary.totalTerminals +
                ' 台，換機事件 ' + parsed.summary.totalEvents +
                ' 筆（' + (parsed.summary.dateRange[0] || '—') +
                ' ~ ' + (parsed.summary.dateRange[1] || '—') + '）。';

      const notes = [];
      if(importCheck.value) notes.push(importCheckNote(importCheck.value));
      if(parsed.mismatchSuspects && parsed.mismatchSuspects.length){
        notes.push(
          '⚠ 偵測到 ' + parsed.mismatchSuspects.length +
          ' 台分類疑似輸入錯誤（以首次初始資料比對）：' +
          parsed.mismatchSuspects.map(s =>
            `${s.terminalId}（目前：${s.currentCategory}，原始：${s.baselineCategory}）`
          ).join('、')
        );
      }
      if(parsed.skippedFiles && parsed.skippedFiles.length){
        notes.push('⚠ 有 ' + parsed.skippedFiles.length +
                   ' 個 diff 因混入多個 terminalId 而被丟棄（詳見 console）。');
      }

      if(notes.length){
        importStatus.value = { type:'info', message: msg + '　' + notes.join('　') };
      } else {
        importStatus.value = { type:'success', message: msg };
      }
      console.log('[匯入 Git Log] 成功', parsed.summary, '未知欄位:', parsed.unknownFields, '略過檔案:', parsed.skippedFiles);
    }catch(err){
      console.error('[匯入 Git Log] 解析失敗', err);
      importStatus.value = { type:'error', message:'解析失敗：'+err.message };
    }
  };
  reader.readAsText(file, 'utf-8');
  evt.target.value = '';
}

function downloadDatasetJSON(){
  const blob = new Blob([JSON.stringify(dataset, null, 1)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'terminal-history-dataset.json';
  a.click();
}

/* ---------------------------------------------------------------
   匯出 Excel 報表 + 同步寫入 MySQL
   1) 先在瀏覽器產生並下載 Excel（維持原本格式，不受後端狀態影響）
   2) 再把「同一份資料」（三個工作表的每個欄位）POST 到 /Report/rest/Asset/exports 存進資料庫
---------------------------------------------------------------- */
const exporting = ref(false);
const exportDiff = ref(null);
const DIFF_LIMIT = 50;
const diffRows = list => (list || []).slice(0, DIFF_LIMIT);
const diffMore = list => (list && list.length > DIFF_LIMIT)
  ? `僅顯示前 ${DIFF_LIMIT} 筆，共 ${list.length} 筆；完整內容請到「SQL 查詢」分頁比對。` : '';

async function downloadExcel(){
  if(exporting.value) return;
  exporting.value = true;
  try{
    const wb = XLSX.utils.book_new();
    const fileName = `換機歷史報表_${new Date().toISOString().slice(0,10)}.xlsx`;

    /* ---- 工作表 1：摘要 ---- */
    const summaryRows = [
      ['機台總數', dataset.summary.totalTerminals],
      ['設備分類數', dataset.summary.totalCategories],
      ['累計換機/異動事件數', dataset.summary.totalEvents],
      ['資料期間(起)', dataset.summary.dateRange[0]],
      ['資料期間(迄)', dataset.summary.dateRange[1]],
      ['最後同步時間', dataset.summary.lastCommitDate],
      ['報表產生時間', nowStr],
      ['套用篩選', reportFilterDesc.value],
    ];
    const ws0 = XLSX.utils.aoa_to_sheet([['項目','數值'], ...summaryRows]);
    XLSX.utils.book_append_sheet(wb, ws0, '摘要');

    /* ---- 工作表 2：換機事件明細 ---- */
    const events = sortedFilteredEvents.value;
    const changesText = e => (e.changes || [])
      .map(c=>`${c.label}:${c.oldValue||'(空)'}→${c.newValue||'(空)'}`).join('; ');
    const evRows = events.map(e=>({
      '日期': e.date,
      '分類': e.category,
      '機號': e.terminalId,
      '分類_機號': e.groupKey,
      '備註': e.remark,
      '欄位異動': changesText(e),
      '對應Commit時間': e.commitDate,
    }));
    const ws1 = XLSX.utils.json_to_sheet(evRows.length ? evRows : [{'日期':'','分類':'','機號':'','分類_機號':'','備註':'','欄位異動':'','對應Commit時間':''}]);
    XLSX.utils.book_append_sheet(wb, ws1, '換機事件明細');

    /* ---- 工作表 3：機台清單 ---- */
    const terminals = dataset.terminals;
    const tRows = terminals.map(t=>({
      '分類': t.category,
      '機號': t.terminalId,
      '分類_機號': t.groupKey,
      '型號描述': t.assetDescription,
      '目前櫃號': t.counterNo,
      '目前機號': t.machineNo,
      '商戶代碼': t.merchantCode,
      '目前狀態/櫃位': t.assetStatus,
      '倉庫庫存': t.warehouseStock ? '是':'否',
      '累計換機次數': t.changeCount,
      '最近換機日期': t.lastChangeDate,
      '最後同步時間': t.lastCommitDate,
      ...(t.extraFields || {}),
    }));
    const ws2 = XLSX.utils.json_to_sheet(tRows);
    XLSX.utils.book_append_sheet(wb, ws2, '機台清單');

    /* ---- 先下載 Excel（在使用者點擊的同步流程內觸發，避免被瀏覽器擋下）---- */
    XLSX.writeFile(wb, fileName);

    /* ---- 再把同一份資料存入 MySQL ---- */
    const payload = {
      fileName,
      summary: {
        totalTerminals:  dataset.summary.totalTerminals,
        totalCategories: dataset.summary.totalCategories,
        totalEvents:     dataset.summary.totalEvents,
        periodStart:     dataset.summary.dateRange[0] || null,
        periodEnd:       dataset.summary.dateRange[1] || null,
        lastSyncTime:    dataset.summary.lastCommitDate || null,
        reportTime:      nowStr,
        filterDesc:      reportFilterDesc.value,
      },
      events: events.map(e=>({
        eventDate:    e.date,
        category:     e.category,
        terminalId:   e.terminalId,
        groupKey:     e.groupKey,
        remark:       e.remark,
        fieldChanges: changesText(e),
        commitTime:   e.commitDate,
        operator:     e.operator || '',
        changes:      (e.changes || []).map(c => ({ field: c.field, label: c.label, oldValue: c.oldValue, newValue: c.newValue })),
      })),
      terminals: terminals.map(t=>({
        category:         t.category,
        terminalId:       t.terminalId,
        groupKey:         t.groupKey,
        assetDescription: t.assetDescription,
        counterNo:        t.counterNo,
        machineNo:        t.machineNo,
        merchantCode:     t.merchantCode,
        assetStatus:      t.assetStatus,
        warehouseStock:   !!t.warehouseStock,
        changeCount:      t.changeCount,
        lastChangeDate:   t.lastChangeDate,
        lastCommitTime:   t.lastCommitDate,
        extraFields:      t.extraFields || {},
        sourceFile:       t.sourceFile || '',
      })),
    };

    try{
      const res = await fetch('/Report/rest/Asset/exports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if(!res.ok){
        const err = await res.json().catch(()=>null);
        throw new Error((err && err.message) || ('HTTP '+res.status));
      }
      const r = await res.json();
      let msg = `Excel 已匯出，資料已存入 MySQL（批次 #${r.batchId}：事件 ${r.eventCount} 筆、機台 ${r.terminalCount} 筆）`;
      const clearedAny = !!(r.cleared && (r.cleared.batches || r.cleared.events || r.cleared.terminals));
      if(clearedAny){
        msg += `；已先清空舊資料（刪除 ${r.cleared.batches} 個批次、事件 ${r.cleared.events} 筆、機台 ${r.cleared.terminals} 筆）`;
      }
      let type = 'success';
      exportDiff.value = null;
      if(r.diff){
        const d = r.diff, n = d.added.length, m = d.removed.length, c = d.changed.length, dup = d.duplicateKeys.length;
        if(n || m || c || dup){
          msg += `。與上一次匯出相比：新增 ${n} 台、消失 ${m} 台、異動 ${c} 台` + (dup ? `、重複 ${dup} 台` : '') + '（詳見下方差異）';
          type = 'info';
          d.baseDeleted = clearedAny;      // 清空模式下，基準批次已被刪除
          exportDiff.value = d;
        }else{
          msg += `。與上一次匯出相比，機台沒有任何差異`;
        }
      }
      importStatus.value = { type, message: msg };
    }catch(err){
      console.error('[匯出 Excel] 寫入資料庫失敗', err);
      importStatus.value = { type:'error',
        message:'Excel 已匯出，但寫入資料庫失敗：'+err.message };
    }
  } finally {
    exporting.value = false;
  }
}

watch([selectedCategories, granularity, chartType, ()=>dataset.events], ()=>{
  nextTick(buildTrendChart);
}, { deep:true });

/* ---------------------------------------------------------------
   SQL 查詢（對應後端 /api/query、/api/query/schema）
---------------------------------------------------------------- */
const sqlText = ref("SELECT id, file_name, exported_at, event_row_count, terminal_row_count\nFROM export_batch\nORDER BY id DESC\nLIMIT 20");
const sqlBox = ref(null);
const sqlRunning = ref(false);
const sqlResult = ref(null);
const sqlError = ref('');
const sqlSchema = ref([]);
const sqlSchemaLoading = ref(false);
const sqlSchemaError = ref('');
const sqlSchemaLoaded = ref(false);

const sqlExamples = [
  { label:'最近匯出批次', sql:"SELECT id, file_name, exported_at, event_row_count, terminal_row_count\nFROM export_batch\nORDER BY id DESC\nLIMIT 20" },
  { label:'最新批次的機台', sql:"SELECT category, terminal_id, counter_no, machine_no, asset_status, change_count\nFROM export_terminal\nWHERE batch_id = (SELECT MAX(id) FROM export_batch)\nORDER BY category, terminal_id\nLIMIT 200" },
  { label:'各分類機台數', sql:"SELECT category, COUNT(*) AS terminals, SUM(warehouse_stock) AS in_warehouse\nFROM export_terminal\nWHERE batch_id = (SELECT MAX(id) FROM export_batch)\nGROUP BY category\nORDER BY terminals DESC" },
  { label:'最新批次的換機事件', sql:"SELECT event_date, category, terminal_id, remark, field_changes\nFROM export_event\nWHERE batch_id = (SELECT MAX(id) FROM export_batch)\nORDER BY event_date DESC\nLIMIT 200" },
  { label:'新增的機台（對比前一批，需保留歷史）', sql:"SELECT n.category, n.terminal_id, n.group_key, n.asset_description, n.asset_status\nFROM export_terminal n\nWHERE n.batch_id = (SELECT MAX(id) FROM export_batch)\n  AND NOT EXISTS (\n    SELECT 1 FROM export_terminal o\n    WHERE o.batch_id = (SELECT MAX(id) FROM export_batch WHERE id < (SELECT MAX(id) FROM export_batch))\n      AND o.group_key = n.group_key)" },
  { label:'機號長度分布（找異常）', sql:"SELECT category, CHAR_LENGTH(terminal_id) AS len, COUNT(*) AS cnt, MIN(terminal_id) AS sample\nFROM export_terminal\nWHERE batch_id = (SELECT MAX(id) FROM export_batch)\nGROUP BY category, CHAR_LENGTH(terminal_id)\nORDER BY category, cnt DESC" },
  { label:'有序號 S/N 的機台', sql:"SELECT terminal_id, extra_fields->>'$.\"序號S/N\"' AS sn\nFROM export_terminal\nWHERE batch_id = (SELECT MAX(id) FROM export_batch)\n  AND extra_fields->>'$.\"序號S/N\"' IS NOT NULL\nLIMIT 200" },
];

async function apiJson(url, options){
  let res;
  try{
    res = await fetch(url, options);
  }catch(e){
    throw new Error('無法連線到後端服務，請確認 Spring Boot 已啟動，且此網頁是從該服務網址開啟（不是直接開啟檔案）');
  }
  let body = null;
  try{ body = await res.json(); }catch(e){ /* 非 JSON */ }
  if(!res.ok){
    throw new Error((body && body.message) || ('HTTP ' + res.status + (res.status===404 ? '（找不到 API，這個網頁不是由 Spring Boot 提供的？）' : '')));
  }
  return body;
}

async function loadSqlSchema(){
  sqlSchemaLoading.value = true;
  sqlSchemaError.value = '';
  try{
    sqlSchema.value = await apiJson(API_BASE + '/query/schema');
    sqlSchemaLoaded.value = true;
  }catch(e){
    sqlSchemaError.value = e.message;
  }finally{
    sqlSchemaLoading.value = false;
  }
}

async function runSql(){
  if(sqlRunning.value || !sqlText.value.trim()) return;
  sqlRunning.value = true;
  sqlError.value = '';
  try{
    sqlResult.value = await apiJson(API_BASE + '/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql: sqlText.value }),
    });
  }catch(e){
    sqlResult.value = null;
    sqlError.value = e.message;
  }finally{
    sqlRunning.value = false;
  }
}

function insertSqlText(text){
  const el = sqlBox.value;
  if(!el){ sqlText.value += text; return; }
  const s = el.selectionStart ?? sqlText.value.length;
  const e = el.selectionEnd ?? s;
  sqlText.value = sqlText.value.slice(0, s) + text + sqlText.value.slice(e);
  nextTick(()=>{ el.focus(); const p = s + text.length; el.setSelectionRange(p, p); });
}

function useSqlTable(name){
  sqlText.value = `SELECT *\nFROM ${name}\nORDER BY id DESC\nLIMIT 100`;
}

function exportSqlCsv(){
  if(!sqlResult.value) return;
  const esc = v => {
    if(v === null || v === undefined) return '';
    const s = String(v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const lines = [sqlResult.value.columns.map(esc).join(',')]
    .concat(sqlResult.value.rows.map(r => r.map(esc).join(',')));
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type:'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `sql_result_${new Date().toISOString().slice(0,19).replace(/[-:T]/g,'')}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
}

watch(tab, (t)=>{ if(t==='sql' && !sqlSchemaLoaded.value) loadSqlSchema(); });

watch(tab, (t)=>{ if(t==='dashboard') nextTick(buildTrendChart); });


/* ---------- 內嵌頁面 postMessage 接收（Vue 版原有功能，保留） ---------- */
// 替換為你的 Spring Boot 靜態頁來源網域（例如 'http://localhost:8080'）；開發測試若需彈性可設為 ''
const SPRING_BOOT_ORIGIN = 'http://192.168.5.70:8080'

function normalizeDataset(raw) {
  const base = { summary: { totalTerminals: 0, totalCategories: 0, totalEvents: 0, dateRange: [null, null], lastCommitDate: null }, categories: [], terminals: [], events: [] }
  if (!raw || typeof raw !== 'object') return base
  const srcSummary = raw.summary && typeof raw.summary === 'object' ? raw.summary : {}
  const range = Array.isArray(srcSummary.dateRange) ? srcSummary.dateRange : []
  const terminals = Array.isArray(raw.terminals) ? raw.terminals : []
  const events = Array.isArray(raw.events) ? raw.events : []
  const categories =
    Array.isArray(raw.categories) && raw.categories.length
      ? raw.categories
      : [...new Set([...terminals.map(t => t?.category), ...events.map(e => e?.category)].filter(Boolean))].sort()
  return {
    summary: {
      ...base.summary,
      ...srcSummary,
      totalTerminals: srcSummary.totalTerminals ?? terminals.length,
      totalCategories: srcSummary.totalCategories ?? categories.length,
      totalEvents: srcSummary.totalEvents ?? events.length,
      dateRange: [range[0] || null, range[1] || null],
      lastCommitDate: srcSummary.lastCommitDate || null
    },
    categories,
    terminals,
    events
  }
}

function handleWindowMessage(event) {
  // 若有指定來源網域，請確保協定、主機、埠號完全一致
  if (SPRING_BOOT_ORIGIN && event.origin !== SPRING_BOOT_ORIGIN) return
  const msg = event.data
  if (!msg || typeof msg !== 'object') return
  if (msg.type !== 'GIT_LOG_PARSED' && msg.type !== 'BEYOND_GIT_LOG_PARSED') return
  if (!msg.payload) return

  const normalized = normalizeDataset(msg.payload)
  const prevTerminals = snapshotTerminals()
  Object.assign(dataset, normalized)
  importCheck.value = buildImportCheck(prevTerminals)
  expanded.clear()
  expandedWeeks.clear()
  Object.keys(forecastPage).forEach(k => delete forecastPage[k])
  forecastShowAll.clear()
  selectedCategories.value = []
  dataSourceLabel.value = msg.fileName ? msg.fileName : 'Git Log 匯入'
  importStatus.value = {
    type: 'success',
    message: `已接收並更新資料${msg.fileName ? `（${msg.fileName}）` : ''}：${normalized.summary.totalTerminals} 台設備、${normalized.summary.totalEvents} 筆事件`
  }
}

onMounted(() => {
  window.addEventListener('message', handleWindowMessage)
  nextTick(buildTrendChart)
  loadAuditRecords(auditDate.value)
  if (autoLoadDb.value) loadFromDb({ silent: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('message', handleWindowMessage)
  if (chartInstance) { chartInstance.destroy(); chartInstance = null }
})
</script>

<style scoped>
.beyond-asset {
  --bg: #f0f6fa;
  --panel: #ffffff;
  --border: #d2e4f0;
  --ink: #2b3e4f;
  --ink-soft: #5b758c;
  --ink-faint: #8da6bc;
  --header: #1f3b54;
  --accent: #2e86ab;
  --accent-soft: #e1f1f9;
  --good: #56ab91;
  --warn: #e29b56;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "PingFang TC", "Microsoft JhengHei", "Noto Sans TC", sans-serif;

  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--sans);
  -webkit-font-smoothing: antialiased;
}

.beyond-asset :deep(*) {
  box-sizing: border-box;
}

header.top {
  background: var(--header);
  color: #fff;
  padding: 18px 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  border-bottom: 3px solid var(--accent);
}
header.top .title-block { display: flex; flex-direction: column; gap: 4px; }
header.top .title-row { display: flex; align-items: center; gap: 10px; }
.brand-mark {
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--accent); color: #fff; font-weight: 800; font-size: 12px;
  padding: 4px 12px; border-radius: 999px; letter-spacing: 2px;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, .25) inset;
}
header.top h1 { font-size: 19px; margin: 0; font-weight: 700; letter-spacing: .2px; }
header.top .sub { font-size: 12.5px; color: #b0cce0; font-family: var(--mono); }
header.top .actions { display: flex; gap: 8px; flex-wrap: wrap; }

.btn {
  appearance: none; border: 1px solid var(--border); background: var(--panel); color: var(--ink);
  padding: 8px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer;
  display: inline-flex; align-items: center; gap: 6px; transition: .15s;
  white-space: nowrap;
}
.btn:hover { border-color: var(--accent); color: var(--accent); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.btn.primary:hover { background: #236b8a; color: #fff; }
.btn.ghost { background: transparent; border-color: rgba(255, 255, 255, .25); color: #fff; }
.btn.ghost:hover { background: rgba(255, 255, 255, .1); color: #fff; border-color: #fff; }
.btn.small { padding: 5px 10px; font-size: 12px; }
.visually-hidden {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}
label.btn { margin: 0; }
.import-toast {
  margin: 10px 28px 0; padding: 10px 16px; border-radius: 8px; font-size: 13px; font-weight: 600;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
}
.import-toast.success { background: #e5f6f0; color: #3d8a6f; border: 1px solid #bce6d5; }
.import-toast.error { background: #fcf0f2; color: #b85c6b; border: 1px solid #f2cbd1; }
.import-toast.info { background: var(--accent-soft); color: var(--accent); border: 1px solid #b8dfef; }
.btn:disabled { opacity: .6; cursor: not-allowed; }
.auto-load { display: inline-flex; align-items: center; gap: 6px; margin-top: 4px; font-size: 12px; color: var(--ink-soft); cursor: pointer; user-select: none; }
.auto-load input { margin: 0; cursor: pointer; }

.diff-panel { margin: 10px 28px 0; padding: 14px 16px; background: #fff; border: 1px solid var(--border); border-radius: 10px; }
.diff-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 10px; }
.diff-sub { margin-left: 10px; font-size: 12px; color: var(--ink-soft); }
.diff-block { border-radius: 8px; padding: 10px 12px; margin-top: 10px; border: 1px solid var(--border); }
.diff-block.add { background: #f3fbf8; border-color: #bce6d5; }
.diff-block.del { background: #fcf0f2; border-color: #f2cbd1; }
.diff-block.chg { background: #f7fbfe; }
.diff-block.dup { background: #fbeedd; border-color: #f0cfa5; }
.diff-title { font-size: 13px; font-weight: 800; margin-bottom: 6px; color: var(--header); }
.diff-block.dup .diff-title { color: #b26b1f; }
.diff-note { font-size: 12px; color: var(--ink-soft); margin-top: 6px; }
.diff-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.diff-chips span { font-family: var(--mono); font-size: 12px; background: #fff; border: 1px solid #f0cfa5; border-radius: 6px; padding: 1px 8px; }
.diff-change { font-size: 12.5px; line-height: 1.7; }
.diff-change .old { color: var(--ink-soft); text-decoration: line-through; }
.diff-change .new { color: #2f7d66; font-weight: 700; }

.sql-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 16px; align-items: start; }
@media (max-width: 900px) { .sql-layout { grid-template-columns: 1fr; } }
.sql-schema { border: 1px solid var(--border); border-radius: 10px; padding: 12px; background: #f7fbfe; max-height: 600px; overflow: auto; }
.sql-schema-title { font-size: 12px; font-weight: 800; color: var(--ink-faint); letter-spacing: .4px; margin-bottom: 8px; }
.sql-table { margin-bottom: 14px; }
.sql-table-name { display: flex; justify-content: space-between; align-items: center; gap: 8px; cursor: pointer; font-weight: 700; color: var(--header); padding: 4px 6px; border-radius: 6px; }
.sql-table-name:hover { background: var(--accent-soft); color: var(--accent); }
.sql-count { font-size: 11px; font-weight: 700; color: var(--ink-soft); background: #e7f1f7; border-radius: 999px; padding: 1px 8px; }
.sql-cols { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px 6px 0; }
.sql-col { font-family: var(--mono); font-size: 11.5px; color: var(--ink-soft); background: #fff; border: 1px solid var(--border); border-radius: 6px; padding: 1px 6px; cursor: pointer; }
.sql-col:hover { border-color: var(--accent); color: var(--accent); }
.sql-editor { width: 100%; min-height: 140px; resize: vertical; border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; background: #fbfdff; color: var(--ink); line-height: 1.55; tab-size: 2; }
.sql-editor:focus { outline: 2px solid var(--accent-soft); border-color: var(--accent); }
.sql-actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin: 10px 0; }
.sql-meta { font-size: 12.5px; color: var(--ink-soft); }
.sql-meta .warn { color: var(--warn); font-weight: 700; }
.sql-error { background: #fcf0f2; color: #b85c6b; border: 1px solid #f2cbd1; border-radius: 8px; padding: 10px 12px; font-size: 13px; white-space: pre-wrap; margin-bottom: 10px; }
.sql-result { max-height: 520px; overflow: auto; border: 1px solid var(--border); border-radius: 8px; }
.sql-result thead th { position: sticky; top: 0; z-index: 1; cursor: default; }
.sql-result td { white-space: nowrap; max-width: 420px; overflow: hidden; text-overflow: ellipsis; }
.sql-null { color: var(--ink-faint); font-style: italic; font-size: 11.5px; }
.sql-idx { color: var(--ink-faint); font-size: 11.5px; text-align: right; }

nav.tabs {
  display: flex; gap: 2px; padding: 0 28px; background: var(--panel); border-bottom: 1px solid var(--border);
  overflow-x: auto;
}
nav.tabs button {
  appearance: none; border: none; background: transparent; padding: 14px 16px; font-size: 14px; font-weight: 600;
  color: var(--ink-soft); cursor: pointer; border-bottom: 2.5px solid transparent; white-space: nowrap;
}
nav.tabs button.active { color: var(--accent); border-bottom-color: var(--accent); }
nav.tabs button:hover { color: var(--ink); }

main { flex: 1; padding: 22px 28px 60px; max-width: 1400px; width: 100%; margin: 0 auto; }

.kpi-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 14px; margin-bottom: 22px; }
.kpi {
  background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 16px 18px;
  box-shadow: 0 2px 6px rgba(46, 134, 171, 0.04);
}
.kpi .label { font-size: 12.5px; color: var(--ink-faint); font-weight: 600; }
.kpi .value { font-size: 26px; font-weight: 800; margin-top: 6px; font-family: var(--mono); color: var(--header); }
.kpi .value.small { font-size: 15px; font-family: var(--sans); font-weight: 700; }

.panel {
  background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 20px;
  margin-bottom: 20px; box-shadow: 0 2px 6px rgba(46, 134, 171, 0.04);
}
.panel h2 { font-size: 15px; margin: 0 0 4px; font-weight: 800; color: var(--header); }
.panel .desc { font-size: 12.5px; color: var(--ink-faint); margin-bottom: 14px; }

.panel-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.panel-head h2 { margin: 0; }

.filters { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-bottom: 16px; }
.filters select, .filters input[type=text], .filters input[type=date] {
  border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; font-size: 13px; font-family: var(--sans);
  background: #f7fbfe; color: var(--ink);
}
.filters input[type=text] { min-width: 200px; }
.chip-group { display: flex; gap: 6px; flex-wrap: wrap; }
.chip {
  border: 1px solid var(--border); border-radius: 999px; padding: 6px 12px; font-size: 12.5px; font-weight: 600;
  cursor: pointer; background: #f7fbfe; color: var(--ink-soft); display: inline-flex; align-items: center; gap: 6px;
}
.chip .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.chip.active { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }

.chart-wrap { position: relative; height: 340px; }

table { width: 100%; border-collapse: collapse; font-size: 13px; }
thead th {
  text-align: left; font-size: 11.5px; text-transform: uppercase; letter-spacing: .4px; color: var(--ink-faint);
  border-bottom: 1.5px solid var(--border); padding: 8px 10px; white-space: nowrap; cursor: pointer; user-select: none;
  background: #f7fbfe;
}
thead th:hover { color: var(--accent); }
tbody td { padding: 9px 10px; border-bottom: 1px solid #e7f1f7; vertical-align: top; }
tbody tr:hover { background: #f0f6fa; }
.mono { font-family: var(--mono); font-size: 12.5px; }
.tag {
  display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 700;
}
.table-scroll { overflow-x: auto; }
.empty-row { text-align: center; color: var(--ink-faint); padding: 30px !important; }

.diff-line { font-size: 12px; margin-bottom: 2px; }
.diff-line .f { color: var(--ink-faint); font-weight: 600; }
.diff-line .old { color: #b85c6b; text-decoration: line-through; font-family: var(--mono); }
.diff-line .new { color: #3d8a6f; font-weight: 700; font-family: var(--mono); }
.arrow { color: var(--ink-faint); margin: 0 3px; }

.group-cat-block { margin-bottom: 18px; }
.group-cat-title {
  display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 800; margin-bottom: 8px; padding-bottom: 6px;
  border-bottom: 2px solid var(--border); color: var(--header);
}
.group-item { border: 1px solid var(--border); border-radius: 10px; margin-bottom: 8px; overflow: hidden; }
.group-item-head {
  display: flex; align-items: center; justify-content: space-between; padding: 11px 14px; cursor: pointer; gap: 10px;
  background: #f7fbfe;
}
.group-item-head:hover { background: #edf4f8; }
.group-item-head .name { font-family: var(--mono); font-weight: 700; font-size: 13px; }
.group-item-head .meta { display: flex; gap: 14px; align-items: center; font-size: 12px; color: var(--ink-faint); }
.group-item-body { padding: 12px 16px; border-top: 1px solid var(--border); }
.chev { transition: .15s; color: var(--ink-faint); display: inline-block; }
.chev.open { transform: rotate(90deg); }
.badge-count {
  background: var(--accent-soft); color: var(--accent); font-weight: 800; border-radius: 999px; padding: 2px 9px; font-size: 11.5px;
}
.badge-count.zero { background: #e7f1f7; color: var(--ink-faint); }
.tab-badge {
  display: inline-flex; align-items: center; justify-content: center;
  background: #b85c6b; color: #fff; font-size: 10.5px; font-weight: 800;
  border-radius: 999px; padding: 1px 7px; margin-left: 6px;
  min-width: 16px; line-height: 1.4;
}

.risk-tag { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 700; }
.risk-tag.risk-high { background: #fcf0f2; color: #b85c6b; }
.risk-tag.risk-mid { background: #fcf4ec; color: #b87d3a; }
.risk-tag.risk-low { background: #e5f6f0; color: #3d8a6f; }
.source-tag { font-size: 11px; color: var(--ink-faint); font-weight: 600; }
.capacity-line { display: flex; align-items: center; gap: 10px; font-size: 12px; color: var(--ink-soft); margin-top: 4px; }
.capacity-bar { flex: 1; background: #e7f1f7; border-radius: 999px; height: 7px; overflow: hidden; max-width: 220px; }
.capacity-bar-fill { height: 100%; background: var(--accent); border-radius: 999px; }
.capacity-bar-fill.over { background: #b85c6b; }
.week-block { border: 1px solid var(--border); border-radius: 10px; margin-bottom: 10px; overflow: hidden; }
.week-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 12px 16px; cursor: pointer; background: #f7fbfe; flex-wrap: wrap; }
.week-head:hover { background: #edf4f8; }
.week-head .wk-name { font-weight: 800; font-size: 13.5px; font-family: var(--mono); }
.week-body { padding: 12px 16px; border-top: 1px solid var(--border); }
.pager { display: flex; align-items: center; gap: 10px; font-size: 12.5px; color: var(--ink-soft); margin-top: 10px; flex-wrap: wrap; }
.pager .btn.small[disabled] { opacity: .4; cursor: not-allowed; }
.standard-note { font-size: 12px; color: var(--ink-faint); margin-top: 8px; line-height: 1.7; }

.timeline { border-left: 2px solid var(--border); margin-left: 6px; padding-left: 16px; }
.timeline-item { position: relative; padding-bottom: 14px; }
.timeline-item:last-child { padding-bottom: 0; }
.timeline-item::before {
  content: ''; position: absolute; left: -21px; top: 3px; width: 9px; height: 9px; border-radius: 50%; background: var(--accent);
  border: 2px solid #fff; box-shadow: 0 0 0 1.5px var(--accent);
}
.timeline-date { font-family: var(--mono); font-size: 12px; font-weight: 700; color: var(--ink); }
.timeline-remark { font-size: 12px; color: var(--warn); font-weight: 700; margin-left: 8px; }

.audit-loc-block { border: 1px solid var(--border); border-radius: 12px; margin-bottom: 20px; overflow: hidden; background: var(--panel); }
.audit-loc-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 12px 16px; background: #f4f9fc; border-bottom: 1px solid var(--border);
}
.audit-loc-head h3 { margin: 0; font-size: 14.5px; font-weight: 800; color: var(--header); display: flex; align-items: center; gap: 8px; }
.audit-loc-head .desc { font-size: 12px; color: var(--ink-faint); }
.audit-loc-body { padding: 12px 16px; }
.audit-cat-title { font-size: 12.5px; font-weight: 800; color: var(--ink-soft); margin: 10px 0 6px; display: flex; align-items: center; gap: 6px; }
table.audit-table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-bottom: 16px; }
table.audit-table th {
  text-align: left; font-size: 11.5px; color: var(--ink-faint); font-weight: 700;
  border-bottom: 1px solid var(--border); padding: 6px 8px; white-space: nowrap; position: sticky; top: 0; background: var(--panel);
}
table.audit-table td { padding: 6px 8px; border-bottom: 1px solid #eef4f8; vertical-align: middle; }
table.audit-table tr.audit-row-checked { background: #f3f9f6; }
table.audit-table tr.audit-row-flagged { background: #fdf2f3; }
table.audit-table tr.audit-row-flagged.audit-row-checked { background: #fbf3ec; }
.audit-note-input {
  width: 100%; min-width: 110px; font-size: 12px; padding: 4px 6px; border: 1px solid var(--border);
  border-radius: 6px; font-family: var(--sans); background: var(--panel); color: var(--ink);
}
.remark-flag { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; background: #fff4d6; color: #a86a00; border: 1px solid #f0d28a; font-size: 11.5px; font-weight: 700; white-space: nowrap; }
.kw-chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: #fff4d6; color: #a86a00; border: 1px solid #f0d28a; font-size: 12px; font-weight: 700; }
.kw-chip button { border: none; background: transparent; cursor: pointer; color: #a86a00; font-weight: 800; padding: 0; }
.audit-flag { display: inline-flex; align-items: flex-start; gap: 4px; padding: 3px 8px; border-radius: 8px; background: #fcf0f2; color: #b85c6b; font-size: 11px; font-weight: 700; margin: 1px 0; }
.audit-who { font-size: 11px; color: var(--ink-faint); }
.audit-empty { font-size: 12.5px; color: var(--ink-faint); padding: 10px 0; }
.audit-checkbox { width: 16px; height: 16px; cursor: pointer; }

.code-block {
  background: #1f2a33; color: #d8e6ee; font-family: var(--mono); font-size: 13px;
  padding: 14px 16px; border-radius: 10px; overflow-x: auto; white-space: pre; line-height: 1.6;
  position: relative;
}
.code-copy-btn { position: absolute; top: 8px; right: 8px; }
.step-num {
  display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px;
  border-radius: 50%; background: var(--accent); color: #fff; font-size: 12px; font-weight: 800; margin-right: 8px; flex: none;
}
.step-row { display: flex; align-items: flex-start; gap: 4px; margin-bottom: 14px; }
.step-body { flex: 1; }
.step-title { font-weight: 800; font-size: 13.5px; color: var(--header); margin-bottom: 6px; }
.git-drop {
  border: 2px dashed var(--border); border-radius: 12px; padding: 26px 16px; text-align: center;
  background: #fbfdfe; cursor: pointer; transition: .15s;
}
.git-drop:hover, .git-drop.dragover { border-color: var(--accent); background: var(--accent-soft); }
.git-drop .hint { font-size: 12px; color: var(--ink-faint); margin-top: 6px; }
.git-file-card {
  border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; margin-top: 12px;
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; background: var(--panel);
}
.git-file-info { font-size: 12.5px; color: var(--ink-soft); line-height: 1.7; }
.git-file-info b { color: var(--header); }
.git-file-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.git-history-item {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 10px; border-bottom: 1px solid #eef4f8; font-size: 12.5px;
}
.git-history-item:last-child { border-bottom: none; }

footer.foot { padding: 20px 28px 40px; text-align: center; color: var(--ink-faint); font-size: 12px; }

.report-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; margin-bottom: 18px; }
.report-summary-grid .cell { border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; background: #f7fbfe; }
.report-summary-grid .cell .l { font-size: 11.5px; color: var(--ink-faint); }
.report-summary-grid .cell .v { font-size: 18px; font-weight: 800; font-family: var(--mono); color: var(--header); }

@media print {
  header.top, nav.tabs, .no-print { display: none !important; }
  .beyond-asset { background: #fff; }
  main { max-width: 100%; padding: 0; }
  .panel { border: none; box-shadow: none; padding: 0; margin-bottom: 24px; }
  .chart-wrap { height: 280px; }
}

@media (max-width: 720px) {
  header.top { padding: 14px 16px; }
  main { padding: 16px 16px 50px; }
  .filters { flex-direction: column; align-items: stretch; }
}
</style>