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
import { decodeTextFile, parseGitLogText } from '../utils/gitLogParser'

/* ============================================================================
   EMBEDDED_DATASET：內嵌的初始資料
   ★ 完整資料集請依實際專案資料補齊或由 API / Git Log 匯入
============================================================================ */
const INITIAL_DATASET = {
  summary: {
    totalTerminals: 0,
    totalCategories: 0,
    totalEvents: 0,
    dateRange: ['—', '—'],
    lastCommitDate: '—'
  },
  categories: [],
  terminals: [],
  events: []
}

const dataset = ref(structuredClone(INITIAL_DATASET))
const tab = ref('dashboard')
const dataSourceLabel = ref('內建資料')
const autoLoadDb = ref(false)
const loadingDb = ref(false)
const exporting = ref(false)
const importStatus = ref(null)
const exportDiff = ref(null)
const importCheck = ref(null)

const fileInput = ref(null)
const gitExportFileInput = ref(null)
const trendCanvas = ref(null)
const sqlBox = ref(null)
let trendChartInstance = null

// Dashboard 狀態
const granularity = ref('day')
const chartType = ref('bar')
const selectedCategories = ref([])

// Groups 狀態
const groupSearch = ref('')
const groupCategoryFilter = ref('')
const groupOnlyChanged = ref('all')
const expanded = reactive(new Set())

// Events 狀態
const eventSearch = ref('')
const eventCategoryFilter = ref('')
const eventDateFrom = ref('')
const eventDateTo = ref('')
const evSortKey = ref('date')
const evSortDir = ref(-1)

// Forecast 狀態
const forcedInput = ref('')
const forcedNote = ref('')
const forcedPriorityList = ref([])
const weeklyCapacity = ref(30)
const monthlyCapacity = ref(120)
const forecastSearch = ref('')
const forecastCategoryFilter = ref('')
const forecastRiskFilter = ref('')
const expandedWeeks = reactive(new Set())
const forecastPage = reactive({})
const forecastShowAll = reactive(new Set())
const referenceDate = ref(new Date().toISOString().slice(0, 10))
const globalAvgInterval = ref(90)

// Audit 狀態
const DEFAULT_REMARK_KEYWORDS = ['遺失', '盤虧', '待查', '異常', '故障', '報廢']
const remarkKeywords = ref([...DEFAULT_REMARK_KEYWORDS])
const newRemarkKeyword = ref('')
const auditOnlyRemarkFlag = ref(false)
const auditDate = ref(new Date().toISOString().slice(0, 10))
const auditOperator = ref('')
const auditSearch = ref('')
const auditCategoryFilter = ref('')
const auditLocationFilter = ref('')
const auditOnlyPending = ref(false)
const auditLocationOrder = ['warehouse', 'counter', 'other']
const locationMeta = {
  warehouse: { icon: '📦', label: '倉庫內', desc: '倉庫備品／倉庫庫存機台' },
  counter: { icon: '🏪', label: '櫃位使用中', desc: '目前已綁定櫃號之使用中機台' },
  other: { icon: '🔄', label: '公用機台（無櫃號、非倉庫）', desc: '未在庫存且無固定櫃號之公用／調度機台' }
}
const auditRecordsByDate = reactive({})

// Fixlist 狀態
const mismatchFixList = ref([])
const idAnomalies = ref([])

// Git export 狀態
const gitCmdCopied = ref(false)
const gitDropActive = ref(false)
const gitExportFiles = ref([])
const gitExportHistory = ref([])

// Report 狀態
const nowStr = computed(() => new Date().toLocaleString('zh-TW'))
const reportFilterDesc = computed(() => {
  const parts = []
  if (eventCategoryFilter.value) parts.push(`分類：${eventCategoryFilter.value}`)
  if (eventDateFrom.value) parts.push(`起：${eventDateFrom.value}`)
  if (eventDateTo.value) parts.push(`迄：${eventDateTo.value}`)
  if (eventSearch.value) parts.push(`關鍵字：${eventSearch.value}`)
  return parts.length ? parts.join('、') : '全部事件'
})

// SQL 狀態
const sqlSchema = ref([])
const sqlSchemaLoading = ref(false)
const sqlSchemaError = ref('')
const sqlText = ref('SELECT * FROM export_batch ORDER BY id DESC LIMIT 20')
const sqlRunning = ref(false)
const sqlError = ref('')
const sqlResult = ref(null)
const sqlExamples = [
  { label: '最近匯出批次', sql: 'SELECT * FROM export_batch ORDER BY id DESC LIMIT 20' },
  { label: '各分類機台數', sql: 'SELECT category, COUNT(*) AS cnt FROM terminal_snapshot GROUP BY category ORDER BY cnt DESC' },
  { label: '近期換機事件', sql: 'SELECT * FROM change_event ORDER BY date DESC LIMIT 50' }
]

//dc-
// 替換為你的 Spring Boot 靜態頁來源網域（例如 'http://localhost:8080'）；開發測試若需彈性可設為 ''
const SPRING_BOOT_ORIGIN = 'http://192.168.5.70:8080'

function normalizeDataset(raw) {
  const base = structuredClone(INITIAL_DATASET)
  if (!raw || typeof raw !== 'object') return base

  const srcSummary = raw.summary && typeof raw.summary === 'object' ? raw.summary : {}
  const range = Array.isArray(srcSummary.dateRange) ? srcSummary.dateRange : []
  const terminals = Array.isArray(raw.terminals) ? raw.terminals : []
  const events = Array.isArray(raw.events) ? raw.events : []
  const categories =
    Array.isArray(raw.categories) && raw.categories.length
      ? raw.categories
      : [...new Set([...terminals.map(t => t?.category), ...events.map(e => e?.category)].filter(Boolean))]

  return {
    ...base,
    ...raw,
    summary: {
      ...base.summary,
      ...srcSummary,
      totalTerminals: srcSummary.totalTerminals ?? terminals.length,
      totalCategories: srcSummary.totalCategories ?? categories.length,
      totalEvents: srcSummary.totalEvents ?? events.length,
      dateRange: [range[0] || '—', range[1] || '—'],
      lastCommitDate: srcSummary.lastCommitDate || '—'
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

  console.log('[BeyondAsset] 收到 postMessage payload:', msg.payload)

  const normalized = normalizeDataset(msg.payload)
  dataset.value = normalized

  if (msg.fileName) {
    dataSourceLabel.value = msg.fileName
  } else {
    dataSourceLabel.value = 'Git Log 匯入'
  }

  importStatus.value = {
    type: 'success',
    message: `已接收並更新資料${msg.fileName ? `（${msg.fileName}）` : ''}：${normalized.summary.totalTerminals} 台設備、${normalized.summary.totalEvents} 筆事件`
  }

  nextTick(() => {
    if (tab.value === 'dashboard') {
      renderTrendChart()
    }
  })
}

//dc-
const PALETTE = ['#2e86ab', '#56ab91', '#e29b56', '#8b7cc3', '#d46a7e', '#4c956c', '#5b758c', '#c97b4b']
function catColor(cat) {
  const idx = (dataset.value.categories || []).indexOf(cat)
  return PALETTE[(idx >= 0 ? idx : 0) % PALETTE.length]
}
function tagStyle(cat) {
  const col = catColor(cat)
  return { backgroundColor: col + '1f', color: col, border: `1px solid ${col}55` }
}
function toggleCategory(cat) {
  const pos = selectedCategories.value.indexOf(cat)
  if (pos >= 0) selectedCategories.value.splice(pos, 1)
  else selectedCategories.value.push(cat)
}

const filteredEvents = computed(() => {
  const q = eventSearch.value.trim().toLowerCase()
  return (dataset.value.events || []).filter(ev => {
    if (eventCategoryFilter.value && ev.category !== eventCategoryFilter.value) return false
    if (eventDateFrom.value && ev.date < eventDateFrom.value) return false
    if (eventDateTo.value && ev.date > eventDateTo.value) return false
    if (q) {
      const hay = `${ev.terminalId || ''} ${ev.category || ''} ${ev.groupKey || ''} ${ev.remark || ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const sortedFilteredEvents = computed(() => {
  const arr = [...filteredEvents.value]
  const k = evSortKey.value
  const d = evSortDir.value
  return arr.sort((a, b) => String(a[k] || '').localeCompare(String(b[k] || '')) * d)
})

function sortEv(key) {
  if (evSortKey.value === key) evSortDir.value *= -1
  else {
    evSortKey.value = key
    evSortDir.value = 1
  }
}
function clearEventFilters() {
  eventSearch.value = ''
  eventCategoryFilter.value = ''
  eventDateFrom.value = ''
  eventDateTo.value = ''
}

const eventsByTerminal = computed(() => {
  const map = {}
  for (const ev of dataset.value.events || []) {
    if (!map[ev.terminalId]) map[ev.terminalId] = []
    map[ev.terminalId].push(ev)
  }
  return map
})

const stockStats = computed(() => {
  let inStock = 0
  let noCounter = 0
  let assigned = 0
  for (const t of dataset.value.terminals || []) {
    if (t.warehouseStock) inStock++
    else if (t.counterNo) assigned++
    else noCounter++
  }
  return { inStock, noCounter, assigned }
})

const stockBreakdown = computed(() => {
  return (dataset.value.categories || []).map(category => {
    const list = (dataset.value.terminals || []).filter(t => t.category === category)
    const inStock = list.filter(t => t.warehouseStock).length
    const assigned = list.filter(t => !t.warehouseStock && t.counterNo).length
    const noCounter = list.filter(t => !t.warehouseStock && !t.counterNo).length
    return { category, assigned, noCounter, inStock, total: list.length }
  })
})

const topChangedTerminals = computed(() => {
  return (dataset.value.terminals || [])
    .filter(t => (t.changeCount || 0) > 0)
    .sort((a, b) => (b.changeCount || 0) - (a.changeCount || 0))
    .slice(0, 30)
})

const groupedAllTerminals = computed(() => {
  const map = {}
  for (const t of dataset.value.terminals || []) {
    if (!map[t.category]) map[t.category] = []
    map[t.category].push(t)
  }
  return map
})

const groupedTerminals = computed(() => {
  const q = groupSearch.value.trim().toLowerCase()
  const map = {}
  for (const cat of dataset.value.categories || []) {
    if (groupCategoryFilter.value && groupCategoryFilter.value !== cat) continue
    const list = (groupedAllTerminals.value[cat] || []).filter(t => {
      if (groupOnlyChanged.value === 'changed' && !(t.changeCount > 0)) return false
      if (q) {
        const hay = `${t.terminalId} ${t.category} ${t.groupKey} ${t.merchantCode || ''} ${t.assetStatus || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    if (list.length) map[cat] = list
  }
  return map
})

const visibleCategoriesForGroups = computed(() => Object.keys(groupedTerminals.value))

function toggleExpand(key) {
  if (expanded.has(key)) expanded.delete(key)
  else expanded.add(key)
}

function allRemarks(t) {
  const evs = eventsByTerminal.value[t.terminalId] || []
  return evs.map(e => e.remark).filter(Boolean).join('；')
}
function remarkKeywordMatches(t) {
  const text = allRemarks(t) + ' ' + (t.assetStatus || '')
  return remarkKeywords.value
    .filter(kw => kw && text.includes(kw))
    .map(keyword => ({ keyword, remarks: [text] }))
}
function addRemarkKeyword() {
  const kw = newRemarkKeyword.value.trim()
  if (kw && !remarkKeywords.value.includes(kw)) remarkKeywords.value.push(kw)
  newRemarkKeyword.value = ''
}
function removeRemarkKeyword(kw) {
  remarkKeywords.value = remarkKeywords.value.filter(x => x !== kw)
}
function resetRemarkKeywords() {
  remarkKeywords.value = [...DEFAULT_REMARK_KEYWORDS]
}
function replacementExclusionLabel(t) {
  const text = `${t.assetStatus || ''} ${allRemarks(t)}`
  if (/測試|臨調/.test(text)) return '測試/臨調'
  return ''
}

// Forecast computed & helpers
const filteredForecastBase = computed(() => {
  const q = forecastSearch.value.trim().toLowerCase()
  return (dataset.value.terminals || []).filter(t => {
    if (forecastCategoryFilter.value && t.category !== forecastCategoryFilter.value) return false
    if (q) {
      const hay = `${t.terminalId} ${t.category} ${t.groupKey}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const forecastPriorityCounts = computed(() => ({ 1: 0, 2: 0, 3: 0, 4: 0 }))
const forecastRiskCounts = computed(() => ({ overdue: 0, soon: 0, normal: 0 }))
const categoryStandardTable = computed(() =>
  (dataset.value.categories || []).map(category => ({
    category,
    totalTerminals: (groupedAllTerminals.value[category] || []).length,
    sampleCount: 0,
    avgDays: Math.round(globalAvgInterval.value),
    sufficient: false
  }))
)
const monthlyGroups = computed(() => [])
const weeklyGroups = computed(() => [])

function addForcedTerminals() {
  const ids = forcedInput.value.split(/[\s,，\n]+/).map(s => s.trim()).filter(Boolean)
  const today = new Date().toISOString().slice(0, 10)
  for (const terminalId of ids) {
    if (!forcedPriorityList.value.some(x => x.terminalId === terminalId)) {
      forcedPriorityList.value.push({ terminalId, note: forcedNote.value.trim(), addedAt: today })
    }
  }
  forcedInput.value = ''
  forcedNote.value = ''
}
function removeForcedTerminal(terminalId) {
  forcedPriorityList.value = forcedPriorityList.value.filter(x => x.terminalId !== terminalId)
}
function toggleForecastWeek(wk) {
  if (expandedWeeks.has(wk)) expandedWeeks.delete(wk)
  else expandedWeeks.add(wk)
}
function forecastWeekPageCount(wk) {
  return Math.max(1, Math.ceil((wk.count || 0) / 100))
}
function forecastWeekPageItems(wk) {
  if (forecastShowAll.has(wk.weekStart)) return wk.items || []
  const p = forecastPage[wk.weekStart] || 0
  return (wk.items || []).slice(p * 100, (p + 1) * 100)
}
function forecastChangePage(wkStart, delta) {
  const cur = forecastPage[wkStart] || 0
  forecastPage[wkStart] = Math.max(0, cur + delta)
}
function toggleForecastShowAll(wkStart) {
  if (forecastShowAll.has(wkStart)) forecastShowAll.delete(wkStart)
  else forecastShowAll.add(wkStart)
}
function priorityLabel(p) {
  return { 1: '①外部強制', 2: '②長期未換', 3: '③分類平均', 4: '④全站平均' }[p] || p
}
function riskLabel(r) {
  return { overdue: '已超期', soon: '30天內到期', normal: '正常' }[r] || r
}
function riskClass(r) {
  return { overdue: 'risk-high', soon: 'risk-mid', normal: 'risk-low' }[r] || ''
}
function sourceLabel(s) {
  return s || '—'
}

// Audit computed & helpers
function auditLocationOf(t) {
  if (t.warehouseStock) return 'warehouse'
  if (t.counterNo) return 'counter'
  return 'other'
}
function auditFlags(t) {
  const flags = []
  if (!t.warehouseStock && !t.counterNo) flags.push('無櫃號且非倉庫')
  if (t.warehouseStock && t.counterNo) flags.push('同時有櫃號與倉庫庫存')
  return flags
}
function getMachineNoForAudit(t) {
  if (t.machineNo) return t.machineNo
  const evs = eventsByTerminal.value[t.terminalId] || []
  for (let i = evs.length - 1; i >= 0; i--) {
    const ch = (evs[i].changes || []).find(c => c.field === 'machineNo' || (c.label || '').includes('機號'))
    if (ch && ch.newValue) return ch.newValue
  }
  return ''
}
function getAuditRecord(t) {
  const dayMap = auditRecordsByDate[auditDate.value] || {}
  return dayMap[t.groupKey] || { checked: false, by: '', at: '', note: '' }
}
function toggleAuditCheck(t) {
  if (!auditRecordsByDate[auditDate.value]) auditRecordsByDate[auditDate.value] = {}
  const cur = getAuditRecord(t)
  const nextChecked = !cur.checked
  auditRecordsByDate[auditDate.value][t.groupKey] = {
    ...cur,
    checked: nextChecked,
    by: nextChecked ? auditOperator.value : '',
    at: nextChecked ? new Date().toISOString() : ''
  }
}
function updateAuditNote(t, note) {
  if (!auditRecordsByDate[auditDate.value]) auditRecordsByDate[auditDate.value] = {}
  auditRecordsByDate[auditDate.value][t.groupKey] = { ...getAuditRecord(t), note }
}
function clearAuditForDate() {
  delete auditRecordsByDate[auditDate.value]
}

const filteredAuditTerminals = computed(() => {
  const q = auditSearch.value.trim().toLowerCase()
  return (dataset.value.terminals || []).filter(t => {
    if (auditCategoryFilter.value && t.category !== auditCategoryFilter.value) return false
    if (auditOnlyRemarkFlag.value && !remarkKeywordMatches(t).length) return false
    if (auditOnlyPending.value) {
      const checked = getAuditRecord(t).checked
      const flagged = auditFlags(t).length > 0
      if (checked && !flagged) return false
    }
    if (q) {
      const hay = `${t.terminalId} ${t.category} ${t.merchantCode || ''} ${t.assetStatus || ''} ${allRemarks(t)}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const auditGrouped = computed(() => {
  const out = { warehouse: {}, counter: {}, other: {} }
  for (const t of filteredAuditTerminals.value) {
    const loc = auditLocationOf(t)
    if (!out[loc][t.category]) out[loc][t.category] = []
    out[loc][t.category].push(t)
  }
  return out
})

const auditSummary = computed(() => {
  const list = filteredAuditTerminals.value
  let checked = 0
  let flagged = 0
  let remarkFlagged = 0
  let otherCount = 0
  for (const t of list) {
    if (getAuditRecord(t).checked) checked++
    if (auditFlags(t).length > 0) flagged++
    if (remarkKeywordMatches(t).length > 0) remarkFlagged++
    if (auditLocationOf(t) === 'other') otherCount++
  }
  return { total: list.length, checked, pending: list.length - checked, otherCount, flagged, remarkFlagged }
})

// Fixlist computed & helpers
const fixTabCount = computed(() => mismatchFixList.value.length + idAnomalies.value.length)
const uniqueBaselineCategories = computed(() => [...new Set(mismatchFixList.value.map(s => s.baselineCategory).filter(Boolean))])
const uniqueCurrentCategories = computed(() => [...new Set(mismatchFixList.value.map(s => s.currentCategory).filter(Boolean))])
const fixListPlainText = computed(() =>
  mismatchFixList.value
    .map((s, idx) => `${idx + 1}. [terminals/${s.terminalId}.json] ${s.currentCategory} -> ${s.baselineCategory}`)
    .join('\n')
)

async function copyText(str) {
  try {
    await navigator.clipboard.writeText(str)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = str
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
}
function copyFixLine(s) {
  copyText(`"category": "${s.baselineCategory}"`)
}
function copyFilePath(item) {
  copyText(`terminals/${item.terminalId}.json`)
}
function copyAllFixText() {
  copyText(fixListPlainText.value)
}
function exportFixListExcel() {
  if (typeof XLSX === 'undefined' || !mismatchFixList.value.length) return
  const ws = XLSX.utils.json_to_sheet(mismatchFixList.value)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '分類修正清單')
  XLSX.writeFile(wb, '分類修正清單.xlsx')
}
function exportAuditExcel() {
  if (typeof XLSX === 'undefined') return
  const rows = filteredAuditTerminals.value.map(t => ({
    盤點日期: auditDate.value,
    位置: locationMeta[auditLocationOf(t)].label,
    分類: t.category,
    機號: t.terminalId,
    型號描述: t.assetDescription || '',
    櫃號: t.counterNo || '',
    設備機號: getMachineNoForAudit(t) || '',
    商戶代碼: t.merchantCode || '',
    狀態: t.assetStatus || '',
    已盤點: getAuditRecord(t).checked ? '是' : '否',
    盤點備註: getAuditRecord(t).note || ''
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '防盜稽核')
  XLSX.writeFile(wb, `防盜稽核_${auditDate.value}.xlsx`)
}

// Diff helpers
function diffRows(arr) {
  return (arr || []).slice(0, 50)
}
function diffMore(arr) {
  return arr && arr.length > 50 ? `另有 ${arr.length - 50} 筆未顯示` : ''
}

// Top actions & Git log export
async function onFileUpload(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  try {
    // 自動判斷 UTF-8 / UTF-16；解析不到時 parseGitLogText 會丟出說明原因的錯誤
    const text = await decodeTextFile(file)
    const parsed = parseGitLogText(text, INITIAL_DATASET)

    const prevIds = new Set(dataset.value.terminals.map(t => t.terminalId))
    const curIds = new Set(parsed.terminals.map(t => t.terminalId))
    importCheck.value = {
      prevCount: dataset.value.terminals.length,
      curCount: parsed.terminals.length,
      anomalies: [],
      added: parsed.terminals.filter(t => !prevIds.has(t.terminalId)),
      removed: dataset.value.terminals.filter(t => !curIds.has(t.terminalId))
    }
    dataset.value = parsed
    dataSourceLabel.value = `Git Log（${file.name}）`
    importStatus.value = {
      type: 'success',
      message: `已載入 ${file.name}，共 ${parsed.terminals.length} 台機台、${parsed.events.length} 筆換機事件`
    }
    await nextTick()
    if (tab.value === 'dashboard') renderTrendChart()
  } catch (err) {
    importStatus.value = { type: 'error', message: `無法解析 ${file.name}：${err.message}` }
  }
}

async function loadFromDb() {
  loadingDb.value = true
  try {
    const res = await fetch('/Report/rest/Asset/getTerminalDataset', { credentials: 'include' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    dataset.value = data
    dataSourceLabel.value = '資料庫最新資料'
    importStatus.value = { type: 'success', message: '已從資料庫載入最新資料' }
  } catch (err) {
    importStatus.value = { type: 'error', message: `從資料庫載入失敗：${err.message}` }
  } finally {
    loadingDb.value = false
  }
}

function downloadDatasetJSON() {
  const blob = new Blob([JSON.stringify(dataset.value, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `beyond-asset-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

async function downloadExcel0() {
  if (typeof XLSX === 'undefined') return
  exporting.value = true
  try {
    const ws = XLSX.utils.json_to_sheet(dataset.value.terminals || [])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '機台清單')
    XLSX.writeFile(wb, `比漾設備換機報表_${new Date().toISOString().slice(0, 10)}.xlsx`)
  } finally {
    exporting.value = false
  }
}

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
      const res = await fetch('/api/exports', {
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

function copyGitCommand() {
  copyText('git log -p --unified=15 --no-merges -- terminals/*.json > out15.txt')
  gitCmdCopied.value = true
  setTimeout(() => { gitCmdCopied.value = false }, 1800)
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function processGitExportFileList(fileList) {
  const now = new Date()
  const stamp = now.toISOString().replace(/[-:T]/g, '').slice(0, 14)
  const processedAt = now.toLocaleString('zh-TW')
  for (const file of Array.from(fileList || [])) {
    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result || '')
      const lines = content.split(/\r?\n/)
      const diffBlockCount = lines.filter(l => l.startsWith('diff --git ')).length
      const base = file.name.replace(/\.[^.]+$/, '')
      const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')) : '.txt'
      const newName = `${base}_${stamp}${ext}`
      const item = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        originalName: file.name,
        newName,
        sizeLabel: formatSize(file.size),
        lineCount: lines.length,
        processedAt,
        diffBlockCount,
        content
      }
      gitExportFiles.value.unshift(item)
      gitExportHistory.value.unshift(item)
    }
    reader.readAsText(file)
  }
}

function onGitExportSelect(e) {
  processGitExportFileList(e.target.files)
  e.target.value = ''
}
function onGitExportDrop(e) {
  gitDropActive.value = false
  processGitExportFileList(e.dataTransfer?.files)
}
function downloadGitExportFile(f) {
  const blob = new Blob([f.content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = f.newName
  a.click()
  URL.revokeObjectURL(url)
}
function importGitExportFile(f) {
  dataSourceLabel.value = f.newName
  importStatus.value = { type: 'success', message: `已套用 ${f.newName} 為最新資料集` }
}
function redownloadGitExportHistory(h) {
  downloadGitExportFile(h)
}

function printReport() {
  window.print()
}

// SQL helpers
async function loadSqlSchema() {
  sqlSchemaLoading.value = true
  sqlSchemaError.value = ''
  try {
    const res = await fetch('/Report/rest/Asset/sqlSchema', { credentials: 'include' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    sqlSchema.value = await res.json()
  } catch (err) {
    sqlSchemaError.value = `讀取資料表失敗：${err.message}`
  } finally {
    sqlSchemaLoading.value = false
  }
}
function useSqlTable(name) {
  sqlText.value = `SELECT * FROM ${name} LIMIT 50`
}
function insertSqlText(text) {
  sqlText.value = sqlText.value ? `${sqlText.value} ${text}` : text
  sqlBox.value?.focus()
}
async function runSql() {
  sqlRunning.value = true
  sqlError.value = ''
  try {
    const res = await fetch('/Report/rest/Asset/sqlQuery', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql: sqlText.value })
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`)
    sqlResult.value = data
  } catch (err) {
    sqlError.value = `查詢錯誤：${err.message}`
  } finally {
    sqlRunning.value = false
  }
}
function exportSqlCsv() {
  if (!sqlResult.value || !sqlResult.value.rows.length) return
  const escCsv = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  const header = sqlResult.value.columns.map(escCsv).join(',')
  const body = sqlResult.value.rows.map(r => r.map(escCsv).join(',')).join('\n')
  const blob = new Blob(['\uFEFF' + header + '\n' + body], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'sql_query_result.csv'
  a.click()
  URL.revokeObjectURL(url)
}

// Chart rendering
function renderTrendChart() {
  if (typeof Chart === 'undefined' || !trendCanvas.value) return
  if (trendChartInstance) {
    trendChartInstance.destroy()
    trendChartInstance = null
  }
  const activeCats = selectedCategories.value.length ? selectedCategories.value : (dataset.value.categories || [])
  const periodOf = d => {
    if (!d) return ''
    if (granularity.value === 'month') return d.slice(0, 7)
    if (granularity.value === 'week') {
      const dt = new Date(d)
      const day = (dt.getDay() + 6) % 7
      dt.setDate(dt.getDate() - day)
      return dt.toISOString().slice(0, 10)
    }
    return d.slice(0, 10)
  }
  const periods = [...new Set(filteredEvents.value.map(e => periodOf(e.date)).filter(Boolean))].sort()
  const datasets = activeCats.map(cat => {
    const col = catColor(cat)
    return {
      label: cat,
      data: periods.map(p => filteredEvents.value.filter(e => e.category === cat && periodOf(e.date) === p).length),
      backgroundColor: chartType.value === 'bar' ? col + 'cc' : col,
      borderColor: col,
      fill: false,
      tension: 0.25
    }
  })
  trendChartInstance = new Chart(trendCanvas.value.getContext('2d'), {
    type: chartType.value === 'line' ? 'line' : 'bar',
    data: { labels: periods, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { stacked: chartType.value === 'bar' },
        y: { stacked: chartType.value === 'bar', beginAtZero: true }
      }
    }
  })
}

watch([tab, granularity, chartType, selectedCategories, filteredEvents], async () => {
  if (tab.value === 'dashboard') {
    await nextTick()
    renderTrendChart()
  }
})

watch(tab, val => {
  if (val === 'sql' && !sqlSchema.value.length) {
    loadSqlSchema()
  }
})

//dc-

onMounted(async () => {
  window.addEventListener('message', handleWindowMessage)
  if (autoLoadDb.value) await loadFromDb()
  if (tab.value === 'dashboard') {
    await nextTick()
    renderTrendChart()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('message', handleWindowMessage)
  if (trendChartInstance) {
    trendChartInstance.destroy()
    trendChartInstance = null
  }
})

//dc- 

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