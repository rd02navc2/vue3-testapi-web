<template>
  <div class="net-app">

  <header class="top">
    <div class="title-block" style="display:flex; align-items:center; gap:14px;">
      <div class="brand-mark">比漾</div>
      <div class="title-text">
        <div class="cn">比漾廣場</div>
        <div class="en">BEYOND PLAZA</div>
      </div>
      <div class="divider"></div>
      <div>
        <h1>弱電網路孔／交換器管理儀表板</h1>
        <div class="sub">孔位(EP) {{ dataset.summary.totalEP }} 筆　交換器(Switch) {{ dataset.summary.totalSW }} 筆　資料版本 {{ dataset.summary.manifestVersion }}（{{ dataset.summary.generatedDate }}）　資料來源：<b>{{ dataSourceLabel }}</b></div>
        <label class="auto-load no-print"><input type="checkbox" v-model="autoLoadDb"> 開啟頁面時自動載入資料庫最新資料</label>
      </div>
    </div>
    <div class="actions no-print">
      <button class="btn" :disabled="loadingDb" @click="loadFromDb()">{{ loadingDb ? '載入中…' : '從資料庫載入' }}</button>
      <button class="btn" @click="downloadDatasetJSON">下載資料 (JSON)</button>
      <button class="btn primary" :disabled="exporting" @click="downloadExcel">{{ exporting ? '匯出中…' : '匯出 Excel 報表' }}</button>
    </div>
  </header>

  <div v-if="notice" class="notice no-print" :class="notice.type">
    <span>{{ notice.message }}</span>
    <button class="btn small" @click="notice=null">關閉</button>
  </div>

  <div v-if="exportDiff" class="diff-panel no-print">
    <div class="diff-head">
      <div>
        <b>與上一次匯出的差異</b>
        <span class="diff-sub">基準：上一次匯出（批次 #{{ exportDiff.baseBatchId }}，{{ exportDiff.baseExportedAt }}）<template v-if="exportDiff.baseDeleted">；該批次已在本次匯出時清除</template></span>
      </div>
      <button class="btn small" @click="exportDiff=null">關閉</button>
    </div>
    <div v-for="sec in diffSections" :key="sec.title" class="diff-block" :class="sec.kind">
      <div class="diff-title">{{ sec.title }}</div>
      <div class="table-scroll"><table>
        <tbody>
          <tr v-for="(r, i) in sec.rows.slice(0, 50)" :key="i">
            <td class="mono" style="width:260px;">{{ r.name }}</td>
            <td>{{ r.text }}</td>
            <td v-if="r.fields.length" class="diff-change"><div v-for="f in r.fields" :key="f.field">{{ f.field }}：<span class="old">{{ f.oldValue || '(空)' }}</span> → <span class="new">{{ f.newValue || '(空)' }}</span></div></td>
          </tr>
        </tbody>
      </table></div>
      <div v-if="sec.rows.length > 50" class="diff-note">僅顯示前 50 筆，共 {{ sec.rows.length }} 筆；完整內容請到「SQL 查詢」分頁比對。</div>
    </div>
  </div>

  <nav class="tabs no-print">
    <button :class="{active: tab==='dashboard'}" @click="tab='dashboard'">總覽</button>
    <button :class="{active: tab==='groups'}" @click="tab='groups'">孔位／交換器清單</button>
    <button :class="{active: tab==='audit'}" @click="tab='audit'">查核比對</button>
    <button :class="{active: tab==='report'}" @click="tab='report'">列印報表</button>
    <button :class="{active: tab==='sql'}" @click="tab='sql'">SQL 查詢</button>
    <button :class="{active: tab==='generator'}" @click="tab='generator'">JSON 產生器</button>
  </nav>

  <main>

    <!-- ============ DASHBOARD (總覽) ============ -->
    <template v-if="tab==='dashboard'">
      <div class="kpi-row">
        <div class="kpi"><div class="label">網路孔位(EP)總數</div><div class="value">{{ dataset.summary.totalEP }}</div></div>
        <div class="kpi"><div class="label">交換器(Switch)總數</div><div class="value">{{ dataset.summary.totalSW }}</div></div>
        <div class="kpi"><div class="label">涵蓋樓層數</div><div class="value">{{ areas.length }}</div></div>
        <div class="kpi"><div class="label">查核異常項目</div><div class="value" style="color:var(--beni)">{{ anomalies.length }}</div></div>
        <div class="kpi"><div class="label">待覆核命名項目</div><div class="value" style="color:var(--kaki)">{{ pendingReview.length }}</div></div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>各樓層網路孔位分布</h2>
            <div class="desc">依「所在區域」統計孔位(EP)數量</div>
          </div>
        </div>
        <div class="chart-wrap"><canvas ref="areaChart"></canvas></div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>交換器孔位使用數排行</h2>
            <div class="desc">依交換器對應孔位數量排序，可初步評估交換器負載</div>
          </div>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>交換器IP</th><th>檔名</th><th>所在區域</th><th>對應孔位數</th><th>版本</th></tr></thead>
            <tbody>
              <tr v-for="s in swRanking" :key="s.file">
                <td class="mono">{{ s.ip }}</td>
                <td class="mono">{{ s.file }}</td>
                <td>{{ areaLabel(s.area) }}</td>
                <td class="mono"><b>{{ s.portCount }}</b></td>
                <td class="mono">{{ s.version }}</td>
              </tr>
              <tr v-if="swRanking.length===0"><td colspan="5" class="empty-row">無資料</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- ============ GROUPS (孔位／交換器清單) ============ -->
    <template v-if="tab==='groups'">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>孔位／交換器清單</h2>
            <div class="desc">分類為 EP(網路孔位) 與 Switch(交換器)；點選展開詳細資訊與修訂紀錄</div>
          </div>
        </div>
        <div class="filters">
          <input type="text" v-model="groupSearch" placeholder="搜尋檔名 / 位置編號 / IP / 區域">
          <select v-model="groupAreaFilter">
            <option value="">全部樓層</option>
            <option v-for="a in areas" :key="a" :value="a">{{ a }}</option>
          </select>
        </div>
        <div class="chip-group" style="margin-bottom:16px;">
          <span class="chip" :class="{active: groupCategoryFilter===''}" @click="groupCategoryFilter=''">全部分類</span>
          <span class="chip" v-for="c in dataset.categories" :key="c"
                :class="{active: groupCategoryFilter===c}"
                :style="groupCategoryFilter===c ? {borderColor: catColor(c), color: catColor(c), background: catColor(c)+'1a'} : {}"
                @click="groupCategoryFilter = (groupCategoryFilter===c ? '' : c)">
            <span class="dot" :style="{background: catColor(c)}"></span>{{ c }}（{{ (groupedItems[c]||[]).length }}）
          </span>
        </div>

        <div v-for="cat in visibleCategoriesForGroups" :key="cat" class="group-cat-block">
          <div class="group-cat-title">
            <span class="dot" :style="{background: catColor(cat), width:'10px', height:'10px', borderRadius:'50%', display:'inline-block'}"></span>
            {{ cat }}　<span style="color:var(--ink-faint); font-weight:600; font-size:12.5px;">({{ groupedItems[cat].length }} 筆)</span>
          </div>

          <!-- EP 項目 -->
          <template v-if="cat==='EP(網路孔位)'">
            <div class="group-item" v-for="e in groupedItems[cat]" :key="e.groupKey">
              <div class="group-item-head" @click="toggleExpand(e.groupKey)">
                <div>
                  <span class="chev" :class="{open: expanded.has(e.groupKey)}">▶</span>
                  <span class="name">&nbsp;{{ e.file }}</span>
                </div>
                <div class="meta">
                  <span>{{ e.area || '—' }} / 位置 {{ e.pos }}</span>
                  <span v-if="e.posCode">格線 {{ e.posCode }}</span>
                  <span class="badge-count">v{{ e.version }}</span>
                </div>
              </div>
              <div class="group-item-body" v-if="expanded.has(e.groupKey)">
                <div class="kv-grid">
                  <div><span class="l">所在區域：</span>{{ e.area || '—' }}</div>
                  <div><span class="l">位置編號：</span><span class="mono">{{ e.pos }}</span></div>
                  <div><span class="l">位置代號(格線)：</span>{{ e.posCode || '—' }}</div>
                  <div><span class="l">對應交換器IP：</span><span class="mono">{{ e.switchIp || '—' }}</span></div>
                  <div><span class="l">對應交換器檔名：</span><span class="mono">{{ e.switchFile || '—' }}</span></div>
                  <div><span class="l">版本：</span><span class="mono">{{ e.version }}</span></div>
                </div>
                <div style="margin-bottom:10px;">
                  <span class="port-chip blue" v-if="e.portBlue!=null && e.portBlue!==''">藍 Port {{ e.portBlue }}</span>
                  <span class="port-chip white" v-if="e.portWhite!=null && e.portWhite!==''">白 Port {{ e.portWhite }}</span>
                  <span class="port-chip gray" v-if="e.portGray!=null && e.portGray!==''">灰 Port {{ e.portGray }}</span>
                </div>
                <div v-if="e.note" style="font-size:12.5px; color:var(--kaki); margin-bottom:10px;">⚠ 備註：{{ e.note }}</div>
                <div v-if="e.revisions && e.revisions.length">
                  <div style="font-size:12px; font-weight:700; color:var(--ink-soft); margin-bottom:4px;">修訂紀錄</div>
                  <div class="rev-item" v-for="(r,i) in e.revisions" :key="i">
                    <span class="rev-ver">v{{ r.版本 }}</span>　{{ r.日期 }}　{{ r.說明 }}
                  </div>
                </div>
              </div>
            </div>
          </template>

          <!-- Switch 項目 -->
          <template v-if="cat==='Switch(交換器)'">
            <div class="group-item" v-for="s in groupedItems[cat]" :key="s.groupKey">
              <div class="group-item-head" @click="toggleExpand(s.groupKey)">
                <div>
                  <span class="chev" :class="{open: expanded.has(s.groupKey)}">▶</span>
                  <span class="name">&nbsp;{{ s.file }}</span>
                </div>
                <div class="meta">
                  <span class="mono">{{ s.ip }}</span>
                  <span>{{ areaLabel(s.area) }}</span>
                  <span class="badge-count">{{ s.portCount }} 孔位</span>
                  <span class="badge-count">v{{ s.version }}</span>
                </div>
              </div>
              <div class="group-item-body" v-if="expanded.has(s.groupKey)">
                <div class="kv-grid">
                  <div><span class="l">交換器 IP：</span><span class="mono">{{ s.ip }}</span></div>
                  <div><span class="l">所在區域：</span>{{ areaLabel(s.area) }}</div>
                  <div><span class="l">對應孔位數：</span><span class="mono">{{ s.portCount }}</span></div>
                  <div><span class="l">版本：</span><span class="mono">{{ s.version }}</span></div>
                </div>
                <div class="ep-mini-table table-scroll" v-if="s.connectedEP && s.connectedEP.length">
                  <table>
                    <thead><tr><th>位置編號</th><th>格線</th><th>對應孔位檔名</th><th>藍</th><th>白</th><th>灰</th></tr></thead>
                    <tbody>
                      <tr v-for="(c,i) in s.connectedEP" :key="i">
                        <td class="mono">{{ c.位置編號 }}</td>
                        <td>{{ c['位置代號(格線)'] || '—' }}</td>
                        <td class="mono">{{ c.對應網路孔序號檔 }}</td>
                        <td class="mono">{{ c.Port_藍 ?? '—' }}</td>
                        <td class="mono">{{ c.Port_白 ?? '—' }}</td>
                        <td class="mono">{{ c.Port_灰 ?? '—' }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div v-if="s.revisions && s.revisions.length" style="margin-top:10px;">
                  <div style="font-size:12px; font-weight:700; color:var(--ink-soft); margin-bottom:4px;">修訂紀錄</div>
                  <div class="rev-item" v-for="(r,i) in s.revisions" :key="i">
                    <span class="rev-ver">v{{ r.版本 }}</span>　{{ r.日期 }}　{{ r.說明 }}
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>
        <div v-if="visibleCategoriesForGroups.length===0" class="empty-row">找不到符合條件的項目</div>
      </div>
    </template>

    <!-- ============ AUDIT (查核比對) ============ -->
    <template v-if="tab==='audit'">
      <div class="kpi-row">
        <div class="kpi"><div class="label">查核異常項目</div><div class="value" style="color:var(--beni)">{{ anomalies.length }}</div></div>
        <div class="kpi"><div class="label">孔位無對應交換器</div><div class="value" style="color:var(--kaki)">{{ anomalyCounts['孔位無對應交換器']||0 }}</div></div>
        <div class="kpi"><div class="label">對應檔案不存在</div><div class="value" style="color:var(--beni)">{{ (anomalyCounts['孔位對應交換器檔案不存在']||0) + (anomalyCounts['交換器對應孔位檔案不存在']||0) }}</div></div>
        <div class="kpi"><div class="label">交換器埠號重複使用</div><div class="value" style="color:var(--beni)">{{ anomalyCounts['交換器埠號重複使用']||0 }}</div></div>
        <div class="kpi"><div class="label">待覆核命名項目</div><div class="value" style="color:var(--kaki)">{{ pendingReview.length }}</div></div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>資料查核比對</h2>
            <div class="desc">自動比對孔位(EP)與交換器(Switch)之間的對應關係，找出資料不一致或缺漏之處，供現場覆核</div>
          </div>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th style="width:180px;">類型</th><th class="left">說明</th></tr></thead>
            <tbody>
              <tr v-for="(a,i) in anomalies" :key="i" class="anomaly-row">
                <td class="anomaly-type">{{ a.type }}</td>
                <td>{{ a.detail }}</td>
              </tr>
              <tr v-if="anomalies.length===0"><td colspan="2" class="empty-row">目前查核比對無異常項目</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>待覆核命名項目（原始匯入時無正式位置編號）</h2>
            <div class="desc">此清單為前次由 Excel 匯入 JSON 產生器時，原始表格無正式位置編號、暫以原始標示命名的項目，建議至現場覆核後正式命名</div>
          </div>
        </div>
        <div v-if="pendingReview.length">
          <div class="pending-item" v-for="(p,i) in pendingReview" :key="i">{{ p.detail }}</div>
        </div>
        <div v-else class="empty-row">目前沒有待覆核項目</div>
      </div>
    </template>

    <!-- ============ REPORT (列印報表) ============ -->
    <template v-if="tab==='report'">
      <div class="panel">
        <div class="panel-head no-print">
          <div>
            <h2>列印報表</h2>
            <div class="desc">弱電網路孔位／交換器盤點報表，可直接列印或另存 PDF</div>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn primary" @click="printReport">列印 / 另存 PDF</button>
            <button class="btn" :disabled="exporting" @click="downloadExcel">{{ exporting ? '匯出中…' : '匯出 Excel' }}</button>
          </div>
        </div>

        <div>
          <h2 style="font-size:18px;">比漾廣場　弱電網路孔位／交換器盤點報表</h2>
          <div style="font-size:12.5px; color:var(--ink-faint); margin-bottom:16px;">
            報表產生時間：{{ nowStr }}　資料版本：{{ dataset.summary.manifestVersion }}（{{ dataset.summary.generatedDate }}）
          </div>

          <div class="report-summary-grid">
            <div class="cell"><div class="l">孔位(EP)總數</div><div class="v">{{ dataset.summary.totalEP }}</div></div>
            <div class="cell"><div class="l">交換器(Switch)總數</div><div class="v">{{ dataset.summary.totalSW }}</div></div>
            <div class="cell"><div class="l">涵蓋樓層數</div><div class="v">{{ areas.length }}</div></div>
            <div class="cell"><div class="l">查核異常項目</div><div class="v">{{ anomalies.length }}</div></div>
          </div>

          <h2 style="font-size:14px; margin-top:24px;">各樓層孔位統計</h2>
          <table style="margin-bottom:20px;">
            <thead><tr><th>樓層</th><th>孔位數</th></tr></thead>
            <tbody>
              <tr v-for="a in areas" :key="a">
                <td>{{ a }}</td>
                <td>{{ epByArea[a]||0 }}</td>
              </tr>
            </tbody>
          </table>

          <h2 style="font-size:14px;">孔位(EP)清單</h2>
          <table style="margin-bottom:20px;">
            <thead><tr><th>樓層</th><th>位置編號</th><th>格線</th><th>檔名</th><th>對應交換器IP</th><th>版本</th></tr></thead>
            <tbody>
              <tr v-for="e in epItemsSorted" :key="e.file">
                <td>{{ e.area }}</td>
                <td class="mono">{{ e.pos }}</td>
                <td>{{ e.posCode || '—' }}</td>
                <td class="mono">{{ e.file }}</td>
                <td class="mono">{{ e.switchIp || '—' }}</td>
                <td class="mono">{{ e.version }}</td>
              </tr>
            </tbody>
          </table>

          <h2 style="font-size:14px;">交換器(Switch)清單</h2>
          <table>
            <thead><tr><th>樓層</th><th>交換器IP</th><th>檔名</th><th>對應孔位數</th><th>版本</th></tr></thead>
            <tbody>
              <tr v-for="s in swItems" :key="s.file">
                <td>{{ areaLabel(s.area) }}</td>
                <td class="mono">{{ s.ip }}</td>
                <td class="mono">{{ s.file }}</td>
                <td class="mono">{{ s.portCount }}</td>
                <td class="mono">{{ s.version }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- ============ GENERATOR (JSON 產生器，內嵌工具) ============ -->
    <template v-if="tab==='generator'">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>弱電網路孔／交換器 JSON 產生器</h2>
            <div class="desc">內嵌原始 JSON 產生器工具：可上傳最新版 Excel 表，重新產生統一命名的孔位(EP)／交換器(SW) JSON 檔，並自動追蹤版本與修訂紀錄</div>
          </div>
        </div>
        <div class="generator-wrap">
          <iframe :src="generatorSrc" title="弱電網路孔交換器JSON產生器"></iframe>
        </div>
      </div>
    </template>

    <!-- ============ SQL QUERY ============ -->
    <template v-if="tab==='sql'">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>SQL 查詢</h2>
            <div class="desc">直接查詢 MySQL 中每次匯出所存的資料表（孔位、交換器、對應孔位、查核異常…）。唯讀：只允許單一 SELECT，結果筆數有上限，超過會提示截斷。</div>
          </div>
          <button class="btn small" :disabled="sqlSchemaLoading" @click="loadSqlSchema">{{ sqlSchemaLoading ? '讀取中…' : '重新整理資料表' }}</button>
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
                <span v-for="c in t.columns" :key="c.name" class="sql-col"
                      :title="c.type + (c.comment ? '｜' + c.comment : '')"
                      @click="insertSqlText(c.name)">{{ c.name }}</span>
              </div>
            </div>
            <div v-if="!sqlSchema.length && !sqlSchemaLoading && !sqlSchemaError" class="hint" style="font-size:12px; color:var(--ink-faint);">尚無資料表資訊</div>
          </aside>

          <section>
            <div class="chip-group" style="margin-bottom:10px;">
              <button v-for="ex in sqlExamples" :key="ex.label" class="chip" @click="sqlText = ex.sql">{{ ex.label }}</button>
            </div>

            <textarea ref="sqlBox" class="sql-editor mono" v-model="sqlText" spellcheck="false"
                      placeholder="SELECT * FROM export_ep ORDER BY id LIMIT 20"
                      @keydown.ctrl.enter.prevent="runSql" @keydown.meta.enter.prevent="runSql"></textarea>

            <div class="sql-actions">
              <button class="btn primary" :disabled="sqlRunning || !sqlText.trim()" @click="runSql">{{ sqlRunning ? '查詢中…' : '執行查詢（Ctrl+Enter）' }}</button>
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
                    <td v-for="(v, ci) in r" :key="ci" :title="v === null ? '' : String(v)" :class="{mono: typeof v === 'number'}">
                      <span v-if="v === null" class="sql-null">NULL</span>
                      <template v-else>{{ v }}</template>
                    </td>
                  </tr>
                  <tr v-if="!sqlResult.rows.length"><td :colspan="sqlResult.columns.length + 1" class="empty-row">查詢成功，沒有符合的資料</td></tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </template>

  </main>

  <footer class="foot no-print">比漾廣場　BEYOND PLAZA ｜ 弱電工務組 ｜ 資料來源：全館弱電系統資料既圖面彙整（JSON 產生器匯出）僅供內部設備管理參考</footer>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import Chart from 'chart.js/auto'
import * as XLSX from 'xlsx'

/* 後端 API 前綴（經 Vite proxy 轉到 Spring Boot） */
const API_BASE = '/Report/rest/Asset'

const EP_ITEMS = [{"file": "A003FEP0001.json", "seq": 1, "pos": 1, "posCode": "M1", "area": "3F", "portBlue": 3, "portWhite": 11, "portGray": 7, "switchIp": "10.255.5.132", "switchFile": "A003FSW010255005132.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0002.json", "seq": 2, "pos": 2, "posCode": "M2", "area": "3F", "portBlue": 15, "portWhite": 19, "portGray": 23, "switchIp": "10.255.5.132", "switchFile": "A003FSW010255005132.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0003.json", "seq": 3, "pos": 3, "posCode": "L1", "area": "3F", "portBlue": 13, "portWhite": 17, "portGray": 21, "switchIp": "10.255.5.132", "switchFile": "A003FSW010255005132.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0004.json", "seq": 4, "pos": 4, "posCode": "L2", "area": "3F", "portBlue": 14, "portWhite": 18, "portGray": 22, "switchIp": "10.255.5.132", "switchFile": "A003FSW010255005132.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0005.json", "seq": 5, "pos": 5, "posCode": "L3", "area": "3F", "portBlue": 1, "portWhite": 5, "portGray": 9, "switchIp": "10.255.5.133", "switchFile": "A003FSW010255005133.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0006.json", "seq": 6, "pos": 6, "posCode": "L4", "area": "3F", "portBlue": 1, "portWhite": 5, "portGray": 9, "switchIp": "10.255.5.131", "switchFile": "A003FSW010255005131.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0007.json", "seq": 7, "pos": 7, "posCode": "J3", "area": "3F", "portBlue": 2, "portWhite": 6, "portGray": 10, "switchIp": "10.255.5.34", "switchFile": "A003FSW010255005034.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0008.json", "seq": 8, "pos": 8, "posCode": "J3", "area": "3F", "portBlue": 1, "portWhite": 5, "portGray": 9, "switchIp": "10.255.5.34", "switchFile": "A003FSW010255005034.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0009.json", "seq": 9, "pos": 9, "posCode": "J4", "area": "3F", "portBlue": 13, "portWhite": 17, "portGray": 21, "switchIp": "10.255.5.133", "switchFile": "A003FSW010255005133.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0010.json", "seq": 10, "pos": 10, "posCode": "I1", "area": "3F", "portBlue": 15, "portWhite": 19, "portGray": 23, "switchIp": "10.255.5.32", "switchFile": "A003FSW010255005032.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0011_DUP1.json", "seq": 11, "pos": 11, "posCode": "I2", "area": "3F", "portBlue": 16, "portWhite": 20, "portGray": 24, "switchIp": "10.255.5.33", "switchFile": "A003FSW010255005033.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0011_DUP2.json", "seq": 12, "pos": 11, "posCode": "I2", "area": "3F", "portBlue": 13, "portWhite": 17, "portGray": 21, "switchIp": "10.255.5.34", "switchFile": "A003FSW010255005034.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0012.json", "seq": 13, "pos": 12, "posCode": "I2", "area": "3F", "portBlue": 0, "portWhite": 0, "portGray": 0, "switchIp": "未標示", "switchFile": null, "note": "⚠原圖無對應交換器/線路標示，Port為預設值0 -> 待現場確認", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0013.json", "seq": 14, "pos": 13, "posCode": "I4", "area": "3F", "portBlue": 1, "portWhite": 5, "portGray": 9, "switchIp": "10.255.5.35", "switchFile": "A003FSW010255005035.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0014.json", "seq": 15, "pos": 14, "posCode": "H1", "area": "3F", "portBlue": 14, "portWhite": 18, "portGray": 22, "switchIp": "10.255.5.32", "switchFile": "A003FSW010255005032.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0015.json", "seq": 16, "pos": 15, "posCode": "H3", "area": "3F", "portBlue": 4, "portWhite": 8, "portGray": 12, "switchIp": "10.255.5.33", "switchFile": "A003FSW010255005033.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0016.json", "seq": 17, "pos": 16, "posCode": "H4", "area": "3F", "portBlue": 4, "portWhite": 8, "portGray": 12, "switchIp": "10.255.5.31", "switchFile": "A003FSW010255005031.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0017.json", "seq": 18, "pos": 17, "posCode": "G1", "area": "3F", "portBlue": 13, "portWhite": 17, "portGray": 21, "switchIp": "10.255.5.32", "switchFile": "A003FSW010255005032.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0018.json", "seq": 19, "pos": 18, "posCode": "G2", "area": "3F", "portBlue": 14, "portWhite": 17, "portGray": 21, "switchIp": "10.255.5.33", "switchFile": "A003FSW010255005033.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0019.json", "seq": 20, "pos": 19, "posCode": "G3", "area": "3F", "portBlue": 3, "portWhite": 7, "portGray": 11, "switchIp": "10.255.5.33", "switchFile": "A003FSW010255005033.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0020.json", "seq": 21, "pos": 20, "posCode": "G3", "area": "3F", "portBlue": 16, "portWhite": 20, "portGray": 24, "switchIp": "10.255.5.83", "switchFile": "A003FSW010255005083.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0021.json", "seq": 22, "pos": 21, "posCode": "G4", "area": "3F", "portBlue": 2, "portWhite": 10, "portGray": 6, "switchIp": "10.255.5.35", "switchFile": "A003FSW010255005035.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0022.json", "seq": 23, "pos": 22, "posCode": "F1", "area": "3F", "portBlue": 3, "portWhite": 7, "portGray": 11, "switchIp": "10.255.5.34", "switchFile": "A003FSW010255005034.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0023.json", "seq": 24, "pos": 23, "posCode": "F3", "area": "3F", "portBlue": 13, "portWhite": 17, "portGray": 21, "switchIp": "10.255.5.83", "switchFile": "A003FSW010255005083.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0024.json", "seq": 25, "pos": 24, "posCode": "F3", "area": "3F", "portBlue": 14, "portWhite": 18, "portGray": 22, "switchIp": "10.255.5.83", "switchFile": "A003FSW010255005083.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0025.json", "seq": 26, "pos": 25, "posCode": "F3", "area": "3F", "portBlue": 1, "portWhite": 5, "portGray": 9, "switchIp": "10.255.5.33", "switchFile": "A003FSW010255005033.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FEP0026.json", "seq": 27, "pos": 26, "posCode": "F4", "area": "3F", "portBlue": 16, "portWhite": 20, "portGray": 24, "switchIp": "10.255.5.31", "switchFile": "A003FSW010255005031.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0001.json", "seq": 1, "pos": "A01", "posCode": "F4", "area": "5F", "portBlue": 14, "portWhite": 18, "portGray": 22, "switchIp": "10.255.5.51", "switchFile": "A005FSW010255005051.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0002.json", "seq": 2, "pos": "A02", "posCode": "G4", "area": "5F", "portBlue": 2, "portWhite": 6, "portGray": 10, "switchIp": "10.255.5.51", "switchFile": "A005FSW010255005051.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0003.json", "seq": 3, "pos": "A03", "posCode": "G5", "area": "5F", "portBlue": 3, "portWhite": 7, "portGray": 11, "switchIp": "10.255.5.51", "switchFile": "A005FSW010255005051.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0004.json", "seq": 4, "pos": "A04", "posCode": "L2", "area": "5F", "portBlue": 4, "portWhite": 8, "portGray": 12, "switchIp": "10.255.5.51", "switchFile": "A005FSW010255005051.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0005.json", "seq": 5, "pos": "A05", "posCode": "L3", "area": "5F", "portBlue": 13, "portWhite": 17, "portGray": 21, "switchIp": "10.255.5.51", "switchFile": "A005FSW010255005051.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0006.json", "seq": 6, "pos": "A06", "posCode": "J3", "area": "5F", "portBlue": 1, "portWhite": 5, "portGray": null, "switchIp": "10.255.5.51", "switchFile": "A005FSW010255005051.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0007.json", "seq": 7, "pos": "A07", "posCode": "J3", "area": "5F", "portBlue": 15, "portWhite": 19, "portGray": 23, "switchIp": "10.255.5.51", "switchFile": "A005FSW010255005051.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0008.json", "seq": 8, "pos": "A08", "posCode": "I1", "area": "5F", "portBlue": 16, "portWhite": 20, "portGray": 24, "switchIp": "10.255.5.51", "switchFile": "A005FSW010255005051.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0009.json", "seq": 9, "pos": "A09", "posCode": "I2", "area": "5F", "portBlue": 1, "portWhite": 5, "portGray": null, "switchIp": "10.255.5.52", "switchFile": "A005FSW010255005052.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0009_2.json", "seq": 72, "pos": "A09-2", "posCode": null, "area": "5F", "portBlue": null, "portWhite": 17, "portGray": null, "switchIp": "10.255.5.55", "switchFile": "A005FSW010255005055.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0010.json", "seq": 11, "pos": "A10", "posCode": "I2", "area": "5F", "portBlue": 2, "portWhite": 6, "portGray": null, "switchIp": "10.255.5.52", "switchFile": "A005FSW010255005052.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0011.json", "seq": 12, "pos": "A11", "posCode": "J4", "area": "5F", "portBlue": 4, "portWhite": 8, "portGray": 11, "switchIp": "10.255.5.52", "switchFile": "A005FSW010255005052.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0012.json", "seq": 13, "pos": "A12", "posCode": "I4", "area": "5F", "portBlue": 3, "portWhite": 7, "portGray": 10, "switchIp": "10.255.5.52", "switchFile": "A005FSW010255005052.json", "note": "port10:(綠) 9F-A1", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0013.json", "seq": 14, "pos": "A13", "posCode": "H4", "area": "5F", "portBlue": 16, "portWhite": 20, "portGray": 12, "switchIp": "10.255.5.52", "switchFile": "A005FSW010255005052.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0014.json", "seq": 15, "pos": "A14", "posCode": "H3", "area": "5F", "portBlue": 13, "portWhite": 17, "portGray": 21, "switchIp": "10.255.5.52", "switchFile": "A005FSW010255005052.json", "note": "port21:(綠) 9F-A2", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0015.json", "seq": 16, "pos": "A15", "posCode": "H1", "area": "5F", "portBlue": 14, "portWhite": 18, "portGray": 22, "switchIp": "10.255.5.52", "switchFile": "A005FSW010255005052.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0016.json", "seq": 17, "pos": "A16", "posCode": "G3", "area": "5F", "portBlue": 15, "portWhite": 19, "portGray": 23, "switchIp": "10.255.5.52", "switchFile": "A005FSW010255005052.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0017.json", "seq": 18, "pos": "A17", "posCode": "G3", "area": "5F", "portBlue": 1, "portWhite": 5, "portGray": 9, "switchIp": "10.255.5.53", "switchFile": "A005FSW010255005053.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0018.json", "seq": 19, "pos": "A18", "posCode": "G2", "area": "5F", "portBlue": 2, "portWhite": 6, "portGray": 10, "switchIp": "10.255.5.53", "switchFile": "A005FSW010255005053.json", "note": "port10:B24", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0019.json", "seq": 20, "pos": "A19", "posCode": "G1", "area": "5F", "portBlue": 3, "portWhite": 7, "portGray": null, "switchIp": "10.255.5.53", "switchFile": "A005FSW010255005053.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0019_2.json", "seq": 73, "pos": "A19-2", "posCode": null, "area": "5F", "portBlue": null, "portWhite": null, "portGray": 10, "switchIp": "10.255.5.55", "switchFile": "A005FSW010255005055.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0020.json", "seq": 22, "pos": "A20", "posCode": "F3", "area": "5F", "portBlue": 4, "portWhite": 8, "portGray": 11, "switchIp": "10.255.5.53", "switchFile": "A005FSW010255005053.json", "note": "port11:綠", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0021.json", "seq": 23, "pos": "A21", "posCode": "F3", "area": "5F", "portBlue": 16, "portWhite": 20, "portGray": 12, "switchIp": "10.255.5.53", "switchFile": "A005FSW010255005053.json", "note": "port20:未標註的線", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0022.json", "seq": 24, "pos": "A22", "posCode": "F3", "area": "5F", "portBlue": null, "portWhite": 20, "portGray": null, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "port20:東側1；線色備註:藍", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0022_2.json", "seq": 74, "pos": "A22-2", "posCode": null, "area": "5F", "portBlue": 13, "portWhite": 17, "portGray": 21, "switchIp": "10.255.5.53", "switchFile": "A005FSW010255005053.json", "note": "port21:綠", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0023.json", "seq": 26, "pos": "A23", "posCode": "G4", "area": "5F", "portBlue": 14, "portWhite": 18, "portGray": 22, "switchIp": "10.255.5.53", "switchFile": "A005FSW010255005053.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0024.json", "seq": 27, "pos": "A24", "posCode": "H4", "area": "5F", "portBlue": 15, "portWhite": 19, "portGray": 23, "switchIp": "10.255.5.53", "switchFile": "A005FSW010255005053.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0025.json", "seq": 28, "pos": "A25", "posCode": "I4", "area": "5F", "portBlue": 1, "portWhite": 5, "portGray": 9, "switchIp": "10.255.5.54", "switchFile": "A005FSW010255005054.json", "note": "port9:B20", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0026.json", "seq": 29, "pos": "A26", "posCode": "J4", "area": "5F", "portBlue": 2, "portWhite": 6, "portGray": 10, "switchIp": "10.255.5.54", "switchFile": "A005FSW010255005054.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0027.json", "seq": 30, "pos": "A27", "posCode": "L4", "area": "5F", "portBlue": 3, "portWhite": 7, "portGray": 11, "switchIp": "10.255.5.54", "switchFile": "A005FSW010255005054.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0028.json", "seq": 31, "pos": "A28", "posCode": "L3", "area": "5F", "portBlue": 4, "portWhite": 8, "portGray": 12, "switchIp": "10.255.5.54", "switchFile": "A005FSW010255005054.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FEP0029.json", "seq": 32, "pos": "A29", "posCode": "L2", "area": "5F", "portBlue": 15, "portWhite": null, "portGray": null, "switchIp": "10.255.5.54", "switchFile": "A005FSW010255005054.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0030.json", "seq": 33, "pos": "A30", "posCode": "L1", "area": "5F", "portBlue": 4, "portWhite": 7, "portGray": null, "switchIp": "10.255.5.55", "switchFile": "A005FSW010255005055.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0031.json", "seq": 34, "pos": "A31", "posCode": "M2", "area": "5F", "portBlue": 15, "portWhite": null, "portGray": 12, "switchIp": "10.255.5.55", "switchFile": "A005FSW010255005055.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0032.json", "seq": 35, "pos": "A32", "posCode": "M1", "area": "5F", "portBlue": 2, "portWhite": 8, "portGray": null, "switchIp": "10.255.5.55", "switchFile": "A005FSW010255005055.json", "note": "port8:未標註的線", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0033.json", "seq": 36, "pos": "A33", "posCode": "M1", "area": "5F", "portBlue": 16, "portWhite": null, "portGray": 11, "switchIp": "10.255.5.55", "switchFile": "A005FSW010255005055.json", "note": "port14:4F", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "A005FEP0034.json", "seq": 37, "pos": "A34", "posCode": "M1", "area": "5F", "portBlue": 3, "portWhite": 6, "portGray": 9, "switchIp": "10.255.5.55", "switchFile": "A005FSW010255005055.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "AP005FEP0001.json", "seq": 38, "pos": "AP01", "posCode": "L1", "area": "5F", "portBlue": null, "portWhite": 7, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "port7:空", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "AP005FEP0002.json", "seq": 39, "pos": "AP02", "posCode": "L2", "area": "5F", "portBlue": 3, "portWhite": null, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "port3:5FB36灰", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "AP005FEP0003.json", "seq": 40, "pos": "AP03", "posCode": "J3", "area": "5F", "portBlue": null, "portWhite": 5, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "port5:5FB38灰", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "AP005FEP0004.json", "seq": 41, "pos": "AP04", "posCode": "H3", "area": "5F", "portBlue": 4, "portWhite": null, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "port4:5FB35灰", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "AP005FEP0005.json", "seq": 42, "pos": "AP05", "posCode": "F3", "area": "5F", "portBlue": null, "portWhite": 6, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "port6:5F APO 6", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0001.json", "seq": 43, "pos": "B01", "posCode": "F1", "area": "5F", "portBlue": 1, "portWhite": 5, "portGray": 9, "switchIp": "10.255.5.151", "switchFile": "B005FSW010255005151.json", "note": "port1:藍(POS)；port5:白(聯合)；port9:灰(台新)", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0001_2.json", "seq": 75, "pos": "B01-2", "posCode": null, "area": "5F", "portBlue": null, "portWhite": null, "portGray": 21, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "線色備註:藍", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0001_3.json", "seq": 76, "pos": "B01-3", "posCode": null, "area": "5F", "portBlue": null, "portWhite": null, "portGray": 21, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "線色備註:藍", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0002.json", "seq": 46, "pos": "B02", "posCode": "G1", "area": "5F", "portBlue": 2, "portWhite": 6, "portGray": 10, "switchIp": "10.255.5.151", "switchFile": "B005FSW010255005151.json", "note": "port2:藍(POS)；port6:白(聯合)；port10:灰(台新)", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0003.json", "seq": 47, "pos": "B03", "posCode": "H1", "area": "5F", "portBlue": 3, "portWhite": 7, "portGray": 11, "switchIp": "10.255.5.151", "switchFile": "B005FSW010255005151.json", "note": "port3:藍(POS)；port7:白(聯合)；port11:灰(台新)", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0004.json", "seq": 48, "pos": "B04", "posCode": "I1", "area": "5F", "portBlue": 4, "portWhite": 8, "portGray": 12, "switchIp": "10.255.5.151", "switchFile": "B005FSW010255005151.json", "note": "port4:藍(POS)；port8:白(聯合)；port12:灰(台新)；併接/相關標示: C5F-1", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0006.json", "seq": 49, "pos": "B06", "posCode": "J1", "area": "5F", "portBlue": 13, "portWhite": 17, "portGray": null, "switchIp": "10.255.5.151", "switchFile": "B005FSW010255005151.json", "note": "port13:5F B33", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0007.json", "seq": 50, "pos": "B07", "posCode": "J1", "area": "5F", "portBlue": 14, "portWhite": 18, "portGray": null, "switchIp": "10.255.5.151", "switchFile": "B005FSW010255005151.json", "note": "port14:5F B33；port18:藍", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0008.json", "seq": 51, "pos": "B08", "posCode": "K1", "area": "5F", "portBlue": 15, "portWhite": 19, "portGray": null, "switchIp": "10.255.5.151", "switchFile": "B005FSW010255005151.json", "note": "port15:5F B33", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0009.json", "seq": 52, "pos": "B09", "posCode": "K1", "area": "5F", "portBlue": 1, "portWhite": 5, "portGray": 9, "switchIp": "10.255.5.152", "switchFile": "B005FSW010255005152.json", "note": "port9:淺綠", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0010.json", "seq": 53, "pos": "B10", "posCode": "L1", "area": "5F", "portBlue": 2, "portWhite": 6, "portGray": 10, "switchIp": "10.255.5.152", "switchFile": "B005FSW010255005152.json", "note": "port10:空", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0011.json", "seq": 54, "pos": "B11", "posCode": "L1", "area": "5F", "portBlue": 3, "portWhite": 7, "portGray": 11, "switchIp": "10.255.5.152", "switchFile": "B005FSW010255005152.json", "note": "port11:空", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0012.json", "seq": 55, "pos": "B12", "posCode": "M1", "area": "5F", "portBlue": 4, "portWhite": 8, "portGray": 12, "switchIp": "10.255.5.152", "switchFile": "B005FSW010255005152.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0013.json", "seq": 56, "pos": "B13", "posCode": "M1", "area": "5F", "portBlue": 13, "portWhite": 17, "portGray": 21, "switchIp": "10.255.5.152", "switchFile": "B005FSW010255005152.json", "note": "port21:淺綠", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0014.json", "seq": 57, "pos": "B14", "posCode": "M2", "area": "5F", "portBlue": 14, "portWhite": 18, "portGray": 22, "switchIp": "10.255.5.152", "switchFile": "B005FSW010255005152.json", "note": "port22:空", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0015.json", "seq": 58, "pos": "B15", "posCode": "M2", "area": "5F", "portBlue": 15, "portWhite": 19, "portGray": null, "switchIp": "10.255.5.152", "switchFile": "B005FSW010255005152.json", "note": "port19:5F B33白", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0016.json", "seq": 59, "pos": "B16", "posCode": "M3", "area": "5F", "portBlue": 16, "portWhite": 20, "portGray": null, "switchIp": "10.255.5.152", "switchFile": "B005FSW010255005152.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0017.json", "seq": 60, "pos": "B17", "posCode": "M3", "area": "5F", "portBlue": 1, "portWhite": 5, "portGray": 9, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0018.json", "seq": 61, "pos": "B18", "posCode": "M4", "area": "5F", "portBlue": 2, "portWhite": 6, "portGray": 10, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0019.json", "seq": 62, "pos": "B19", "posCode": "M4", "area": "5F", "portBlue": 3, "portWhite": 7, "portGray": null, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "port3:未標藍；port7:未標白", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0020.json", "seq": 77, "pos": "B20", "posCode": null, "area": "5F", "portBlue": null, "portWhite": 18, "portGray": null, "switchIp": "10.255.5.55", "switchFile": "A005FSW010255005055.json", "note": null, "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0022.json", "seq": 78, "pos": "B22", "posCode": null, "area": "5F", "portBlue": null, "portWhite": null, "portGray": 9, "switchIp": "10.255.5.52", "switchFile": "A005FSW010255005052.json", "note": "port9:A10", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0031.json", "seq": 65, "pos": "B31", "posCode": "L6", "area": "5F", "portBlue": 3, "portWhite": 5, "portGray": 1, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "線色備註:灰；（原始孔位JSON檔名為 B005FEP0032.json，因與其他位置編號重複，已依命名規則調整）", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "B005FEP0032.json", "seq": 65, "pos": "B32", "posCode": "L6", "area": "5F", "portBlue": null, "portWhite": 18, "portGray": null, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "線色備註:灰", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0034.json", "seq": 67, "pos": "B34", "posCode": "J6", "area": "5F", "portBlue": null, "portWhite": 7, "portGray": null, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": null, "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0034_2.json", "seq": 66, "pos": "B34-2", "posCode": "K6", "area": "5F", "portBlue": null, "portWhite": 8, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "線色備註:灰", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0036.json", "seq": 68, "pos": "B36", "posCode": "I6", "area": "5F", "portBlue": 15, "portWhite": null, "portGray": 12, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "併接/相關標示: 5F B37", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0037.json", "seq": 69, "pos": "B37", "posCode": "H6", "area": "5F", "portBlue": null, "portWhite": null, "portGray": 10, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "port10:未標-灰；線色備註:灰", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0039.json", "seq": 70, "pos": "B39", "posCode": "G6", "area": "5F", "portBlue": null, "portWhite": 8, "portGray": 11, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "線色備註:白", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "B005FEP0040.json", "seq": 71, "pos": "B40", "posCode": "F6", "area": "5F", "portBlue": null, "portWhite": 19, "portGray": 10, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "線色備註:藍；線色備註:白；port19:未標灰", "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新"}]}, {"file": "X005FEP0001.json", "seq": 79, "pos": "橘", "posCode": null, "area": "5F", "portBlue": null, "portWhite": 20, "portGray": null, "switchIp": "10.255.5.151", "switchFile": "B005FSW010255005151.json", "note": "原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0002.json", "seq": 80, "pos": "淺綠", "posCode": null, "area": "5F", "portBlue": null, "portWhite": null, "portGray": 21, "switchIp": "10.255.5.151", "switchFile": "B005FSW010255005151.json", "note": "原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0003.json", "seq": 81, "pos": "未標藍", "posCode": null, "area": "5F", "portBlue": 4, "portWhite": null, "portGray": null, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0004.json", "seq": 82, "pos": "未標白", "posCode": null, "area": "5F", "portBlue": null, "portWhite": 8, "portGray": null, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0005.json", "seq": 83, "pos": "未標白", "posCode": null, "area": "5F", "portBlue": null, "portWhite": null, "portGray": 11, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "美白；線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0006.json", "seq": 84, "pos": "未標白", "posCode": null, "area": "5F", "portBlue": null, "portWhite": null, "portGray": 12, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "5藍 / 淺綠；線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0007.json", "seq": 85, "pos": "未標藍", "posCode": null, "area": "5F", "portBlue": 14, "portWhite": null, "portGray": null, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0008.json", "seq": 86, "pos": "未標藍", "posCode": null, "area": "5F", "portBlue": 15, "portWhite": null, "portGray": null, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "6；線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0009.json", "seq": 87, "pos": "未標白", "posCode": null, "area": "5F", "portBlue": 16, "portWhite": null, "portGray": null, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "2；線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0010.json", "seq": 88, "pos": "未標灰", "posCode": null, "area": "5F", "portBlue": null, "portWhite": 17, "portGray": null, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "線色備註:灰；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0011.json", "seq": 89, "pos": "4藍", "posCode": null, "area": "5F", "portBlue": null, "portWhite": 18, "portGray": null, "switchIp": "10.255.5.153", "switchFile": "B005FSW010255005153.json", "note": "線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0012.json", "seq": 95, "pos": "4F M9", "posCode": null, "area": "5F", "portBlue": 1, "portWhite": null, "portGray": null, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0013.json", "seq": 96, "pos": "未標藍", "posCode": null, "area": "5F", "portBlue": 2, "portWhite": null, "portGray": null, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0014.json", "seq": 97, "pos": "米 藍", "posCode": null, "area": "5F", "portBlue": 3, "portWhite": null, "portGray": null, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "5FB31；線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0015.json", "seq": 98, "pos": "未標藍", "posCode": null, "area": "5F", "portBlue": 4, "portWhite": null, "portGray": null, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "5F B31；線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0016.json", "seq": 99, "pos": "未標藍", "posCode": null, "area": "5F", "portBlue": 13, "portWhite": null, "portGray": null, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0017.json", "seq": 100, "pos": "未標白", "posCode": null, "area": "5F", "portBlue": 14, "portWhite": null, "portGray": null, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0018.json", "seq": 101, "pos": "未標白", "posCode": null, "area": "5F", "portBlue": 16, "portWhite": null, "portGray": null, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0019.json", "seq": 102, "pos": "未標白", "posCode": null, "area": "5F", "portBlue": null, "portWhite": 17, "portGray": null, "switchIp": "10.255.5.155", "switchFile": "B005FSW010255005155.json", "note": "空；線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0020.json", "seq": 90, "pos": "D-Link (灰)一般", "posCode": null, "area": "5F", "portBlue": 2, "portWhite": null, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "A22藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0021.json", "seq": 91, "pos": "橘", "posCode": null, "area": "5F", "portBlue": 13, "portWhite": null, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0022.json", "seq": 92, "pos": "5F", "posCode": null, "area": "5F", "portBlue": 16, "portWhite": null, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "L；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0023.json", "seq": 93, "pos": "藍", "posCode": null, "area": "5F", "portBlue": null, "portWhite": 17, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0024.json", "seq": 94, "pos": "灰", "posCode": null, "area": "5F", "portBlue": null, "portWhite": 18, "portGray": null, "switchIp": "10.255.5.154", "switchFile": "B005FSW010255005154.json", "note": "原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0025.json", "seq": 103, "pos": "B5F-1", "posCode": null, "area": "5F", "portBlue": null, "portWhite": null, "portGray": 9, "switchIp": "10.255.5.51", "switchFile": "A005FSW010255005051.json", "note": "A06；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0026.json", "seq": 105, "pos": "4F-K01", "posCode": null, "area": "5F", "portBlue": 13, "portWhite": null, "portGray": null, "switchIp": "10.255.5.55", "switchFile": "A005FSW010255005055.json", "note": "A31；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}, {"file": "X005FEP0027.json", "seq": 104, "pos": "B5F-2", "posCode": null, "area": "5F", "portBlue": 16, "portWhite": null, "portGray": null, "switchIp": "10.255.5.54", "switchFile": "A005FSW010255005054.json", "note": "原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號", "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 五樓舊Switch網路接線整理.xlsx 產生，統一命名規則版）"}]}];
const SW_ITEMS = [{"file": "A003FSW010255005031.json", "ip": "10.255.5.31", "area": "3F", "portCount": 2, "connectedEP": [{"序": 17, "位置編號": 16, "位置代號(格線)": "H4", "對應網路孔序號檔": "A003FEP0016.json", "Port_藍": 4, "Port_白": 8, "Port_灰": 12}, {"序": 27, "位置編號": 26, "位置代號(格線)": "F4", "對應網路孔序號檔": "A003FEP0026.json", "Port_藍": 16, "Port_白": 20, "Port_灰": 24}], "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FSW010255005032.json", "ip": "10.255.5.32", "area": "3F", "portCount": 3, "connectedEP": [{"序": 10, "位置編號": 10, "位置代號(格線)": "I1", "對應網路孔序號檔": "A003FEP0010.json", "Port_藍": 15, "Port_白": 19, "Port_灰": 23}, {"序": 15, "位置編號": 14, "位置代號(格線)": "H1", "對應網路孔序號檔": "A003FEP0014.json", "Port_藍": 14, "Port_白": 18, "Port_灰": 22}, {"序": 18, "位置編號": 17, "位置代號(格線)": "G1", "對應網路孔序號檔": "A003FEP0017.json", "Port_藍": 13, "Port_白": 17, "Port_灰": 21}], "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FSW010255005033.json", "ip": "10.255.5.33", "area": "3F", "portCount": 5, "connectedEP": [{"序": 11, "位置編號": 11, "位置代號(格線)": "I2", "對應網路孔序號檔": "A003FEP0011_DUP1.json", "Port_藍": 16, "Port_白": 20, "Port_灰": 24}, {"序": 16, "位置編號": 15, "位置代號(格線)": "H3", "對應網路孔序號檔": "A003FEP0015.json", "Port_藍": 4, "Port_白": 8, "Port_灰": 12}, {"序": 19, "位置編號": 18, "位置代號(格線)": "G2", "對應網路孔序號檔": "A003FEP0018.json", "Port_藍": 14, "Port_白": 17, "Port_灰": 21}, {"序": 20, "位置編號": 19, "位置代號(格線)": "G3", "對應網路孔序號檔": "A003FEP0019.json", "Port_藍": 3, "Port_白": 7, "Port_灰": 11}, {"序": 26, "位置編號": 25, "位置代號(格線)": "F3", "對應網路孔序號檔": "A003FEP0025.json", "Port_藍": 1, "Port_白": 5, "Port_灰": 9}], "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FSW010255005034.json", "ip": "10.255.5.34", "area": "3F", "portCount": 4, "connectedEP": [{"序": 12, "位置編號": 11, "位置代號(格線)": "I2", "對應網路孔序號檔": "A003FEP0011_DUP2.json", "Port_藍": 13, "Port_白": 17, "Port_灰": 21}, {"序": 23, "位置編號": 22, "位置代號(格線)": "F1", "對應網路孔序號檔": "A003FEP0022.json", "Port_藍": 3, "Port_白": 7, "Port_灰": 11}, {"序": 7, "位置編號": 7, "位置代號(格線)": "J3", "對應網路孔序號檔": "A003FEP0007.json", "Port_藍": 2, "Port_白": 6, "Port_灰": 10}, {"序": 8, "位置編號": 8, "位置代號(格線)": "J3", "對應網路孔序號檔": "A003FEP0008.json", "Port_藍": 1, "Port_白": 5, "Port_灰": 9}], "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FSW010255005035.json", "ip": "10.255.5.35", "area": "3F", "portCount": 2, "connectedEP": [{"序": 14, "位置編號": 13, "位置代號(格線)": "I4", "對應網路孔序號檔": "A003FEP0013.json", "Port_藍": 1, "Port_白": 5, "Port_灰": 9}, {"序": 22, "位置編號": 21, "位置代號(格線)": "G4", "對應網路孔序號檔": "A003FEP0021.json", "Port_藍": 2, "Port_白": 10, "Port_灰": 6}], "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FSW010255005083.json", "ip": "10.255.5.83", "area": "3F", "portCount": 3, "connectedEP": [{"序": 21, "位置編號": 20, "位置代號(格線)": "G3", "對應網路孔序號檔": "A003FEP0020.json", "Port_藍": 16, "Port_白": 20, "Port_灰": 24}, {"序": 24, "位置編號": 23, "位置代號(格線)": "F3", "對應網路孔序號檔": "A003FEP0023.json", "Port_藍": 13, "Port_白": 17, "Port_灰": 21}, {"序": 25, "位置編號": 24, "位置代號(格線)": "F3", "對應網路孔序號檔": "A003FEP0024.json", "Port_藍": 14, "Port_白": 18, "Port_灰": 22}], "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FSW010255005131.json", "ip": "10.255.5.131", "area": "3F", "portCount": 1, "connectedEP": [{"序": 6, "位置編號": 6, "位置代號(格線)": "L4", "對應網路孔序號檔": "A003FEP0006.json", "Port_藍": 1, "Port_白": 5, "Port_灰": 9}], "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FSW010255005132.json", "ip": "10.255.5.132", "area": "3F", "portCount": 4, "connectedEP": [{"序": 1, "位置編號": 1, "位置代號(格線)": "M1", "對應網路孔序號檔": "A003FEP0001.json", "Port_藍": 3, "Port_白": 11, "Port_灰": 7}, {"序": 2, "位置編號": 2, "位置代號(格線)": "M2", "對應網路孔序號檔": "A003FEP0002.json", "Port_藍": 15, "Port_白": 19, "Port_灰": 23}, {"序": 3, "位置編號": 3, "位置代號(格線)": "L1", "對應網路孔序號檔": "A003FEP0003.json", "Port_藍": 13, "Port_白": 17, "Port_灰": 21}, {"序": 4, "位置編號": 4, "位置代號(格線)": "L2", "對應網路孔序號檔": "A003FEP0004.json", "Port_藍": 14, "Port_白": 18, "Port_灰": 22}], "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A003FSW010255005133.json", "ip": "10.255.5.133", "area": "3F", "portCount": 2, "connectedEP": [{"序": 5, "位置編號": 5, "位置代號(格線)": "L3", "對應網路孔序號檔": "A003FEP0005.json", "Port_藍": 1, "Port_白": 5, "Port_灰": 9}, {"序": 9, "位置編號": 9, "位置代號(格線)": "J4", "對應網路孔序號檔": "A003FEP0009.json", "Port_藍": 13, "Port_白": 17, "Port_灰": 21}], "version": "1.0", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}]}, {"file": "A005FSW010255005051.json", "ip": "10.255.5.51", "area": "5F", "portCount": 9, "connectedEP": [{"序": 1, "位置編號": "A01", "位置代號(格線)": "F4", "對應網路孔序號檔": "A005FEP0001.json", "Port_藍": 14, "Port_白": 18, "Port_灰": 22}, {"序": 2, "位置編號": "A02", "位置代號(格線)": "G4", "對應網路孔序號檔": "A005FEP0002.json", "Port_藍": 2, "Port_白": 6, "Port_灰": 10}, {"序": 3, "位置編號": "A03", "位置代號(格線)": "G5", "對應網路孔序號檔": "A005FEP0003.json", "Port_藍": 3, "Port_白": 7, "Port_灰": 11}, {"序": 4, "位置編號": "A04", "位置代號(格線)": "L2", "對應網路孔序號檔": "A005FEP0004.json", "Port_藍": 4, "Port_白": 8, "Port_灰": 12}, {"序": 5, "位置編號": "A05", "位置代號(格線)": "L3", "對應網路孔序號檔": "A005FEP0005.json", "Port_藍": 13, "Port_白": 17, "Port_灰": 21}, {"序": 6, "位置編號": "A06", "位置代號(格線)": "J3", "對應網路孔序號檔": "A005FEP0006.json", "Port_藍": 1, "Port_白": 5, "Port_灰": null}, {"序": 7, "位置編號": "A07", "位置代號(格線)": "J3", "對應網路孔序號檔": "A005FEP0007.json", "Port_藍": 15, "Port_白": 19, "Port_灰": 23}, {"序": 8, "位置編號": "A08", "位置代號(格線)": "I1", "對應網路孔序號檔": "A005FEP0008.json", "Port_藍": 16, "Port_白": 20, "Port_灰": 24}, {"序": 103, "位置編號": "B5F-1", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0025.json", "Port_藍": null, "Port_白": null, "Port_灰": 9}], "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新交換器對應清單"}]}, {"file": "A005FSW010255005052.json", "ip": "10.255.5.52", "area": "5F", "portCount": 9, "connectedEP": [{"序": 9, "位置編號": "A09", "位置代號(格線)": "I2", "對應網路孔序號檔": "A005FEP0009.json", "Port_藍": 1, "Port_白": 5, "Port_灰": null}, {"序": 11, "位置編號": "A10", "位置代號(格線)": "I2", "對應網路孔序號檔": "A005FEP0010.json", "Port_藍": 2, "Port_白": 6, "Port_灰": null}, {"序": 12, "位置編號": "A11", "位置代號(格線)": "J4", "對應網路孔序號檔": "A005FEP0011.json", "Port_藍": 4, "Port_白": 8, "Port_灰": 11}, {"序": 13, "位置編號": "A12", "位置代號(格線)": "I4", "對應網路孔序號檔": "A005FEP0012.json", "Port_藍": 3, "Port_白": 7, "Port_灰": 10}, {"序": 14, "位置編號": "A13", "位置代號(格線)": "H4", "對應網路孔序號檔": "A005FEP0013.json", "Port_藍": 16, "Port_白": 20, "Port_灰": 12}, {"序": 15, "位置編號": "A14", "位置代號(格線)": "H3", "對應網路孔序號檔": "A005FEP0014.json", "Port_藍": 13, "Port_白": 17, "Port_灰": 21}, {"序": 16, "位置編號": "A15", "位置代號(格線)": "H1", "對應網路孔序號檔": "A005FEP0015.json", "Port_藍": 14, "Port_白": 18, "Port_灰": 22}, {"序": 17, "位置編號": "A16", "位置代號(格線)": "G3", "對應網路孔序號檔": "A005FEP0016.json", "Port_藍": 15, "Port_白": 19, "Port_灰": 23}, {"序": 78, "位置編號": "B22", "位置代號(格線)": null, "對應網路孔序號檔": "B005FEP0022.json", "Port_藍": null, "Port_白": null, "Port_灰": 9}], "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新交換器對應清單"}]}, {"file": "A005FSW010255005053.json", "ip": "10.255.5.53", "area": "5F", "portCount": 8, "connectedEP": [{"序": 18, "位置編號": "A17", "位置代號(格線)": "G3", "對應網路孔序號檔": "A005FEP0017.json", "Port_藍": 1, "Port_白": 5, "Port_灰": 9}, {"序": 19, "位置編號": "A18", "位置代號(格線)": "G2", "對應網路孔序號檔": "A005FEP0018.json", "Port_藍": 2, "Port_白": 6, "Port_灰": 10}, {"序": 20, "位置編號": "A19", "位置代號(格線)": "G1", "對應網路孔序號檔": "A005FEP0019.json", "Port_藍": 3, "Port_白": 7, "Port_灰": null}, {"序": 22, "位置編號": "A20", "位置代號(格線)": "F3", "對應網路孔序號檔": "A005FEP0020.json", "Port_藍": 4, "Port_白": 8, "Port_灰": 11}, {"序": 23, "位置編號": "A21", "位置代號(格線)": "F3", "對應網路孔序號檔": "A005FEP0021.json", "Port_藍": 16, "Port_白": 20, "Port_灰": 12}, {"序": 74, "位置編號": "A22-2", "位置代號(格線)": null, "對應網路孔序號檔": "A005FEP0022_2.json", "Port_藍": 13, "Port_白": 17, "Port_灰": 21}, {"序": 26, "位置編號": "A23", "位置代號(格線)": "G4", "對應網路孔序號檔": "A005FEP0023.json", "Port_藍": 14, "Port_白": 18, "Port_灰": 22}, {"序": 27, "位置編號": "A24", "位置代號(格線)": "H4", "對應網路孔序號檔": "A005FEP0024.json", "Port_藍": 15, "Port_白": 19, "Port_灰": 23}], "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新交換器對應清單"}]}, {"file": "A005FSW010255005054.json", "ip": "10.255.5.54", "area": "5F", "portCount": 6, "connectedEP": [{"序": 28, "位置編號": "A25", "位置代號(格線)": "I4", "對應網路孔序號檔": "A005FEP0025.json", "Port_藍": 1, "Port_白": 5, "Port_灰": 9}, {"序": 29, "位置編號": "A26", "位置代號(格線)": "J4", "對應網路孔序號檔": "A005FEP0026.json", "Port_藍": 2, "Port_白": 6, "Port_灰": 10}, {"序": 30, "位置編號": "A27", "位置代號(格線)": "L4", "對應網路孔序號檔": "A005FEP0027.json", "Port_藍": 3, "Port_白": 7, "Port_灰": 11}, {"序": 31, "位置編號": "A28", "位置代號(格線)": "L3", "對應網路孔序號檔": "A005FEP0028.json", "Port_藍": 4, "Port_白": 8, "Port_灰": 12}, {"序": 32, "位置編號": "A29", "位置代號(格線)": "L2", "對應網路孔序號檔": "A005FEP0029.json", "Port_藍": 15, "Port_白": null, "Port_灰": null}, {"序": 104, "位置編號": "B5F-2", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0027.json", "Port_藍": 16, "Port_白": null, "Port_灰": null}], "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新交換器對應清單"}]}, {"file": "A005FSW010255005055.json", "ip": "10.255.5.55", "area": "5F", "portCount": 9, "connectedEP": [{"序": 105, "位置編號": "4F-K01", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0026.json", "Port_藍": 13, "Port_白": null, "Port_灰": null}, {"序": 72, "位置編號": "A09-2", "位置代號(格線)": null, "對應網路孔序號檔": "A005FEP0009_2.json", "Port_藍": null, "Port_白": 17, "Port_灰": null}, {"序": 73, "位置編號": "A19-2", "位置代號(格線)": null, "對應網路孔序號檔": "A005FEP0019_2.json", "Port_藍": null, "Port_白": null, "Port_灰": 10}, {"序": 33, "位置編號": "A30", "位置代號(格線)": "L1", "對應網路孔序號檔": "A005FEP0030.json", "Port_藍": 4, "Port_白": 7, "Port_灰": null}, {"序": 34, "位置編號": "A31", "位置代號(格線)": "M2", "對應網路孔序號檔": "A005FEP0031.json", "Port_藍": 15, "Port_白": null, "Port_灰": 12}, {"序": 35, "位置編號": "A32", "位置代號(格線)": "M1", "對應網路孔序號檔": "A005FEP0032.json", "Port_藍": 2, "Port_白": 8, "Port_灰": null}, {"序": 36, "位置編號": "A33", "位置代號(格線)": "M1", "對應網路孔序號檔": "A005FEP0033.json", "Port_藍": 16, "Port_白": null, "Port_灰": 11}, {"序": 37, "位置編號": "A34", "位置代號(格線)": "M1", "對應網路孔序號檔": "A005FEP0034.json", "Port_藍": 3, "Port_白": 6, "Port_灰": 9}, {"序": 77, "位置編號": "B20", "位置代號(格線)": null, "對應網路孔序號檔": "B005FEP0020.json", "Port_藍": null, "Port_白": 18, "Port_灰": null}], "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新交換器對應清單"}]}, {"file": "B005FSW010255005151.json", "ip": "10.255.5.151", "area": "5F", "portCount": 9, "connectedEP": [{"序": 43, "位置編號": "B01", "位置代號(格線)": "F1", "對應網路孔序號檔": "B005FEP0001.json", "Port_藍": 1, "Port_白": 5, "Port_灰": 9}, {"序": 46, "位置編號": "B02", "位置代號(格線)": "G1", "對應網路孔序號檔": "B005FEP0002.json", "Port_藍": 2, "Port_白": 6, "Port_灰": 10}, {"序": 47, "位置編號": "B03", "位置代號(格線)": "H1", "對應網路孔序號檔": "B005FEP0003.json", "Port_藍": 3, "Port_白": 7, "Port_灰": 11}, {"序": 48, "位置編號": "B04", "位置代號(格線)": "I1", "對應網路孔序號檔": "B005FEP0004.json", "Port_藍": 4, "Port_白": 8, "Port_灰": 12}, {"序": 49, "位置編號": "B06", "位置代號(格線)": "J1", "對應網路孔序號檔": "B005FEP0006.json", "Port_藍": 13, "Port_白": 17, "Port_灰": null}, {"序": 50, "位置編號": "B07", "位置代號(格線)": "J1", "對應網路孔序號檔": "B005FEP0007.json", "Port_藍": 14, "Port_白": 18, "Port_灰": null}, {"序": 51, "位置編號": "B08", "位置代號(格線)": "K1", "對應網路孔序號檔": "B005FEP0008.json", "Port_藍": 15, "Port_白": 19, "Port_灰": null}, {"序": 79, "位置編號": "橘", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0001.json", "Port_藍": null, "Port_白": 20, "Port_灰": null}, {"序": 80, "位置編號": "淺綠", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0002.json", "Port_藍": null, "Port_白": null, "Port_灰": 21}], "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新交換器對應清單"}]}, {"file": "B005FSW010255005152.json", "ip": "10.255.5.152", "area": "5F", "portCount": 8, "connectedEP": [{"序": 52, "位置編號": "B09", "位置代號(格線)": "K1", "對應網路孔序號檔": "B005FEP0009.json", "Port_藍": 1, "Port_白": 5, "Port_灰": 9}, {"序": 53, "位置編號": "B10", "位置代號(格線)": "L1", "對應網路孔序號檔": "B005FEP0010.json", "Port_藍": 2, "Port_白": 6, "Port_灰": 10}, {"序": 54, "位置編號": "B11", "位置代號(格線)": "L1", "對應網路孔序號檔": "B005FEP0011.json", "Port_藍": 3, "Port_白": 7, "Port_灰": 11}, {"序": 55, "位置編號": "B12", "位置代號(格線)": "M1", "對應網路孔序號檔": "B005FEP0012.json", "Port_藍": 4, "Port_白": 8, "Port_灰": 12}, {"序": 56, "位置編號": "B13", "位置代號(格線)": "M1", "對應網路孔序號檔": "B005FEP0013.json", "Port_藍": 13, "Port_白": 17, "Port_灰": 21}, {"序": 57, "位置編號": "B14", "位置代號(格線)": "M2", "對應網路孔序號檔": "B005FEP0014.json", "Port_藍": 14, "Port_白": 18, "Port_灰": 22}, {"序": 58, "位置編號": "B15", "位置代號(格線)": "M2", "對應網路孔序號檔": "B005FEP0015.json", "Port_藍": 15, "Port_白": 19, "Port_灰": null}, {"序": 59, "位置編號": "B16", "位置代號(格線)": "M3", "對應網路孔序號檔": "B005FEP0016.json", "Port_藍": 16, "Port_白": 20, "Port_灰": null}], "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新交換器對應清單"}]}, {"file": "B005FSW010255005153.json", "ip": "10.255.5.153", "area": "5F", "portCount": 14, "connectedEP": [{"序": 89, "位置編號": "4藍", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0011.json", "Port_藍": null, "Port_白": 18, "Port_灰": null}, {"序": 24, "位置編號": "A22", "位置代號(格線)": "F3", "對應網路孔序號檔": "A005FEP0022.json", "Port_藍": null, "Port_白": 20, "Port_灰": null}, {"序": 75, "位置編號": "B01-2", "位置代號(格線)": null, "對應網路孔序號檔": "B005FEP0001_2.json", "Port_藍": null, "Port_白": null, "Port_灰": 21}, {"序": 60, "位置編號": "B17", "位置代號(格線)": "M3", "對應網路孔序號檔": "B005FEP0017.json", "Port_藍": 1, "Port_白": 5, "Port_灰": 9}, {"序": 61, "位置編號": "B18", "位置代號(格線)": "M4", "對應網路孔序號檔": "B005FEP0018.json", "Port_藍": 2, "Port_白": 6, "Port_灰": 10}, {"序": 62, "位置編號": "B19", "位置代號(格線)": "M4", "對應網路孔序號檔": "B005FEP0019.json", "Port_藍": 3, "Port_白": 7, "Port_灰": null}, {"序": 88, "位置編號": "未標灰", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0010.json", "Port_藍": null, "Port_白": 17, "Port_灰": null}, {"序": 82, "位置編號": "未標白", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0004.json", "Port_藍": null, "Port_白": 8, "Port_灰": null}, {"序": 83, "位置編號": "未標白", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0005.json", "Port_藍": null, "Port_白": null, "Port_灰": 11}, {"序": 84, "位置編號": "未標白", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0006.json", "Port_藍": null, "Port_白": null, "Port_灰": 12}, {"序": 87, "位置編號": "未標白", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0009.json", "Port_藍": 16, "Port_白": null, "Port_灰": null}, {"序": 81, "位置編號": "未標藍", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0003.json", "Port_藍": 4, "Port_白": null, "Port_灰": null}, {"序": 85, "位置編號": "未標藍", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0007.json", "Port_藍": 14, "Port_白": null, "Port_灰": null}, {"序": 86, "位置編號": "未標藍", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0008.json", "Port_藍": 15, "Port_白": null, "Port_灰": null}], "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新交換器對應清單"}]}, {"file": "B005FSW010255005154.json", "ip": "10.255.5.154", "area": "5F", "portCount": 12, "connectedEP": [{"序": 92, "位置編號": "5F", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0022.json", "Port_藍": 16, "Port_白": null, "Port_灰": null}, {"序": 38, "位置編號": "AP01", "位置代號(格線)": "L1", "對應網路孔序號檔": "AP005FEP0001.json", "Port_藍": null, "Port_白": 7, "Port_灰": null}, {"序": 39, "位置編號": "AP02", "位置代號(格線)": "L2", "對應網路孔序號檔": "AP005FEP0002.json", "Port_藍": 3, "Port_白": null, "Port_灰": null}, {"序": 40, "位置編號": "AP03", "位置代號(格線)": "J3", "對應網路孔序號檔": "AP005FEP0003.json", "Port_藍": null, "Port_白": 5, "Port_灰": null}, {"序": 41, "位置編號": "AP04", "位置代號(格線)": "H3", "對應網路孔序號檔": "AP005FEP0004.json", "Port_藍": 4, "Port_白": null, "Port_灰": null}, {"序": 42, "位置編號": "AP05", "位置代號(格線)": "F3", "對應網路孔序號檔": "AP005FEP0005.json", "Port_藍": null, "Port_白": 6, "Port_灰": null}, {"序": 66, "位置編號": "B34-2", "位置代號(格線)": "K6", "對應網路孔序號檔": "B005FEP0034_2.json", "Port_藍": null, "Port_白": 8, "Port_灰": null}, {"序": 69, "位置編號": "B37", "位置代號(格線)": "H6", "對應網路孔序號檔": "B005FEP0037.json", "Port_藍": null, "Port_白": null, "Port_灰": 10}, {"序": 90, "位置編號": "D-Link (灰)一般", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0020.json", "Port_藍": 2, "Port_白": null, "Port_灰": null}, {"序": 91, "位置編號": "橘", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0021.json", "Port_藍": 13, "Port_白": null, "Port_灰": null}, {"序": 94, "位置編號": "灰", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0024.json", "Port_藍": null, "Port_白": 18, "Port_灰": null}, {"序": 93, "位置編號": "藍", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0023.json", "Port_藍": null, "Port_白": 17, "Port_灰": null}], "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新交換器對應清單"}]}, {"file": "B005FSW010255005155.json", "ip": "10.255.5.155", "area": "5F", "portCount": 14, "connectedEP": [{"序": 95, "位置編號": "4F M9", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0012.json", "Port_藍": 1, "Port_白": null, "Port_灰": null}, {"序": 76, "位置編號": "B01-3", "位置代號(格線)": null, "對應網路孔序號檔": "B005FEP0001_3.json", "Port_藍": null, "Port_白": null, "Port_灰": 21}, {"序": 65, "位置編號": "B32", "位置代號(格線)": "L6", "對應網路孔序號檔": "B005FEP0032.json", "Port_藍": null, "Port_白": 18, "Port_灰": null}, {"序": 67, "位置編號": "B34", "位置代號(格線)": "J6", "對應網路孔序號檔": "B005FEP0034.json", "Port_藍": null, "Port_白": 7, "Port_灰": null}, {"序": 68, "位置編號": "B36", "位置代號(格線)": "I6", "對應網路孔序號檔": "B005FEP0036.json", "Port_藍": 15, "Port_白": null, "Port_灰": 12}, {"序": 70, "位置編號": "B39", "位置代號(格線)": "G6", "對應網路孔序號檔": "B005FEP0039.json", "Port_藍": null, "Port_白": 8, "Port_灰": 11}, {"序": 71, "位置編號": "B40", "位置代號(格線)": "F6", "對應網路孔序號檔": "B005FEP0040.json", "Port_藍": null, "Port_白": 19, "Port_灰": 10}, {"序": 100, "位置編號": "未標白", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0017.json", "Port_藍": 14, "Port_白": null, "Port_灰": null}, {"序": 101, "位置編號": "未標白", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0018.json", "Port_藍": 16, "Port_白": null, "Port_灰": null}, {"序": 102, "位置編號": "未標白", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0019.json", "Port_藍": null, "Port_白": 17, "Port_灰": null}, {"序": 96, "位置編號": "未標藍", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0013.json", "Port_藍": 2, "Port_白": null, "Port_灰": null}, {"序": 98, "位置編號": "未標藍", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0015.json", "Port_藍": 4, "Port_白": null, "Port_灰": null}, {"序": 99, "位置編號": "未標藍", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0016.json", "Port_藍": 13, "Port_白": null, "Port_灰": null}, {"序": 97, "位置編號": "米 藍", "位置代號(格線)": null, "對應網路孔序號檔": "X005FEP0014.json", "Port_藍": 3, "Port_白": null, "Port_灰": null}], "version": "1.1", "revisions": [{"版本": "1.0", "日期": "2026-09-13", "說明": "初版建立（依 全館弱電系統資料既圖面彙整.xlsx 產生，統一命名規則版）"}, {"版本": "1.1", "日期": "2026-09-13", "說明": "依 五樓舊Switch網路接線整理.xlsx 覆核更新交換器對應清單"}]}];
const PENDING_REVIEW = [{"type": "未標籤/待覆核", "detail": "X005FEP0001.json（橘）：原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0002.json（淺綠）：原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0003.json（未標藍）：線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0004.json（未標白）：線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0005.json（未標白）：美白；線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0006.json（未標白）：5藍 / 淺綠；線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0007.json（未標藍）：線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0008.json（未標藍）：6；線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0009.json（未標白）：2；線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0010.json（未標灰）：線色備註:灰；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0011.json（4藍）：線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0012.json（4F M9）：原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0013.json（未標藍）：線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0014.json（米 藍）：5FB31；線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0015.json（未標藍）：5F B31；線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0016.json（未標藍）：線色備註:藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0017.json（未標白）：線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0018.json（未標白）：線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0019.json（未標白）：空；線色備註:白；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0020.json（D-Link (灰)一般）：A22藍；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0021.json（橘）：原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0022.json（5F）：L；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0023.json（藍）：原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0024.json（灰）：原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0025.json（B5F-1）：A06；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0026.json（4F-K01）：A31；原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}, {"type": "未標籤/待覆核", "detail": "X005FEP0027.json（B5F-2）：原始表格無正式位置編號，暫以原始標示命名，建議現場覆核後指派正式位置編號"}];
const MANIFEST_META = {"version":"v2","generatedDate":"2026-09-13"};
const GENERATOR_B64 = "PCFET0NUWVBFIGh0bWw+CjxodG1sIGxhbmc9InpoLUhhbnQiPgo8aGVhZD4KPG1ldGEgY2hhcnNldD0iVVRGLTgiPgo8dGl0bGU+5byx6Zu757ay6Lev5a2U77yP5Lqk5o+b5ZmoIEpTT04g55Si55Sf5ZmoPC90aXRsZT4KPHNjcmlwdCBzcmM9Imh0dHBzOi8vY2RuanMuY2xvdWRmbGFyZS5jb20vYWpheC9saWJzL3hsc3gvMC4xOC41L3hsc3guZnVsbC5taW4uanMiPjwvc2NyaXB0Pgo8c2NyaXB0IHNyYz0iaHR0cHM6Ly9jZG5qcy5jbG91ZGZsYXJlLmNvbS9hamF4L2xpYnMvanN6aXAvMy4xMC4xL2pzemlwLm1pbi5qcyI+PC9zY3JpcHQ+CjxzdHlsZT4KICAvKiAtLS0tIOaXpeezu+ODu+a3oeiXjSDnsKHntITkuLvpoYwgLS0tLSAqLwogIDpyb290IHsKICAgIC0taW5rOiAgICAgICAgIzMzNDI0ZjsgICAgICAvKiDmnKzmlofvvJrol43ngbDloqjoibIgKi8KICAgIC0taW5rLXNvZnQ6ICAgIzZkN2M4ODsgICAgICAvKiDlia/mloflrZcgKi8KICAgIC0tcGFwZXI6ICAgICAgI2Y2ZjlmYjsgICAgICAvKiDlupXoibLvvJrlrqPntJnoiKznmoTmpbXmt6Hol43nmb0gKi8KICAgIC0tcGFuZWw6ICAgICAgI2ZmZmZmZjsgICAgICAvKiDljaHniYflupUgKi8KICAgIC0tbGluZTogICAgICAgI2RmZThlZTsgICAgICAvKiDntLDpgornt5ogKi8KICAgIC0taW5kaWdvOiAgICAgIzM1NjA4YTsgICAgICAvKiDkuLvoibLvvJrol43mn5MgKi8KICAgIC0taW5kaWdvLWRlZXA6IzI0NDc2YjsgICAgICAvKiDkuLvoibLvvIjmt7HvvInvvJrmjInkuIsvaG92ZXIgKi8KICAgIC0tc29yYTogICAgICAgI2VhZjNmOTsgICAgICAvKiDmt6HnqbroibLvvJrmrKHopoHlupXoibLjgIFob3ZlciAqLwogICAgLS1taXN0OiAgICAgICAjY2ZlMWVjOyAgICAgIC8qIOmcp+iXje+8mumCiuahhuW8t+iqvyAqLwogICAgLS1tYXRjaGE6ICAgICAjNGY3ZDVjOyAgICAgIC8qIOaWsOWinu+8j+aIkOWKn++8muaKueiMtue2oCAqLwogICAgLS1rYWtpOiAgICAgICAjYjg4NjNmOyAgICAgIC8qIOabtOaWsO+8muafv+iJsiAqLwogICAgLS1iZW5pOiAgICAgICAjYjI0OTVhOyAgICAgIC8qIOitpuekuu+8mue0heiJsu+8iOOBueOBq+OBhOOCje+8iSAqLwogICAgLS1yYWRpdXM6IDNweDsKICB9CiAgKiB7IGJveC1zaXppbmc6IGJvcmRlci1ib3g7IH0KICBib2R5IHsKICAgIGZvbnQtZmFtaWx5OiAiTm90byBTYW5zIFRDIiwgIk5vdG8gU2FucyBKUCIsICJNaWNyb3NvZnQgSmhlbmdIZWkiLCBBcmlhbCwgc2Fucy1zZXJpZjsKICAgIG1hcmdpbjogMDsKICAgIHBhZGRpbmc6IDMycHggNDBweCA0OHB4OwogICAgYmFja2dyb3VuZDogdmFyKC0tcGFwZXIpOwogICAgYmFja2dyb3VuZC1pbWFnZToKICAgICAgbGluZWFyLWdyYWRpZW50KDE4MGRlZywgI2VlZjVmOSAwJSwgdmFyKC0tcGFwZXIpIDIyMHB4KTsKICAgIGNvbG9yOiB2YXIoLS1pbmspOwogICAgbGluZS1oZWlnaHQ6IDEuNjsKICB9CgogIC8qIC0tLS0g5ZOB54mM5qiZ6aCtIC8g5q+U5ry+IOaomeiqjCAtLS0tICovCiAgLmJyYW5kYmFyIHsKICAgIGRpc3BsYXk6IGZsZXg7CiAgICBhbGlnbi1pdGVtczogY2VudGVyOwogICAgZ2FwOiAxNHB4OwogICAgcGFkZGluZy1ib3R0b206IDE4cHg7CiAgICBtYXJnaW4tYm90dG9tOiAyMnB4OwogICAgYm9yZGVyLWJvdHRvbTogMXB4IHNvbGlkIHZhcigtLW1pc3QpOwogIH0KICAuYnJhbmQtbWFyayB7CiAgICB3aWR0aDogNDRweDsgaGVpZ2h0OiA0NHB4OwogICAgYm9yZGVyLXJhZGl1czogNTAlOwogICAgYmFja2dyb3VuZDogdmFyKC0taW5kaWdvKTsKICAgIGNvbG9yOiAjZmZmOwogICAgZGlzcGxheTogZmxleDsgYWxpZ24taXRlbXM6IGNlbnRlcjsganVzdGlmeS1jb250ZW50OiBjZW50ZXI7CiAgICBmb250LXNpemU6IDE2cHg7CiAgICBsZXR0ZXItc3BhY2luZzogMXB4OwogICAgZmxleDogbm9uZTsKICAgIGZvbnQtd2VpZ2h0OiA2MDA7CiAgICBib3gtc2hhZG93OiAwIDAgMCAzcHggdmFyKC0tc29yYSksIDAgMCAwIDRweCB2YXIoLS1taXN0KTsKICB9CiAgLmJyYW5kLXRleHQgeyBsaW5lLWhlaWdodDogMS4zOyB9CiAgLmJyYW5kLXRleHQgLmNuIHsgZm9udC1zaXplOiAxNXB4OyBmb250LXdlaWdodDogNzAwOyBjb2xvcjogdmFyKC0taW5kaWdvLWRlZXApOyBsZXR0ZXItc3BhY2luZzogMnB4OyB9CiAgLmJyYW5kLXRleHQgLmVuIHsgZm9udC1zaXplOiAxMC41cHg7IGNvbG9yOiB2YXIoLS1pbmstc29mdCk7IGxldHRlci1zcGFjaW5nOiAzcHg7IH0KICAuYnJhbmRiYXIgLmRpdmlkZXIgeyB3aWR0aDogMXB4OyBoZWlnaHQ6IDMwcHg7IGJhY2tncm91bmQ6IHZhcigtLWxpbmUpOyBtYXJnaW46IDAgNHB4OyB9CgogIGgxIHsgZm9udC1zaXplOiAxOXB4OyBtYXJnaW46IDAgMCA0cHg7IGZvbnQtd2VpZ2h0OiA3MDA7IGNvbG9yOiB2YXIoLS1pbmspOyBsZXR0ZXItc3BhY2luZzogLjVweDsgfQogIC5zdWJ0aXRsZSB7IGNvbG9yOiB2YXIoLS1pbmstc29mdCk7IGZvbnQtc2l6ZTogMTIuNXB4OyBtYXJnaW4tYm90dG9tOiAxOHB4OyB9CiAgLmJhbm5lciB7CiAgICBiYWNrZ3JvdW5kOiB2YXIoLS1zb3JhKTsKICAgIGJvcmRlcjogMXB4IHNvbGlkIHZhcigtLW1pc3QpOwogICAgY29sb3I6IHZhcigtLWluZGlnby1kZWVwKTsKICAgIHBhZGRpbmc6IDEwcHggMTRweDsKICAgIGJvcmRlci1yYWRpdXM6IHZhcigtLXJhZGl1cyk7CiAgICBmb250LXNpemU6IDEyLjVweDsKICAgIG1hcmdpbi1ib3R0b206IDE4cHg7CiAgICBib3JkZXItbGVmdDogM3B4IHNvbGlkIHZhcigtLWluZGlnbyk7CiAgfQogIC50b29sYmFyIHsKICAgIGRpc3BsYXk6IGZsZXg7CiAgICBmbGV4LXdyYXA6IHdyYXA7CiAgICBnYXA6IDEwcHg7CiAgICBhbGlnbi1pdGVtczogY2VudGVyOwogICAgYmFja2dyb3VuZDogdmFyKC0tcGFuZWwpOwogICAgYm9yZGVyOiAxcHggc29saWQgdmFyKC0tbGluZSk7CiAgICBib3JkZXItcmFkaXVzOiB2YXIoLS1yYWRpdXMpOwogICAgcGFkZGluZzogMTRweCAxNnB4OwogICAgbWFyZ2luLWJvdHRvbTogMThweDsKICB9CiAgLnRvb2xiYXIgbGFiZWwuZmlsZWJ0biB7CiAgICBiYWNrZ3JvdW5kOiB2YXIoLS1pbmRpZ28pOwogICAgY29sb3I6ICNmZmY7CiAgICBwYWRkaW5nOiA4cHggMTZweDsKICAgIGJvcmRlci1yYWRpdXM6IHZhcigtLXJhZGl1cyk7CiAgICBmb250LXNpemU6IDEyLjVweDsKICAgIGxldHRlci1zcGFjaW5nOiAuNXB4OwogICAgY3Vyc29yOiBwb2ludGVyOwogICAgdHJhbnNpdGlvbjogYmFja2dyb3VuZCAuMTVzIGVhc2U7CiAgfQogIC50b29sYmFyIGxhYmVsLmZpbGVidG46aG92ZXIgeyBiYWNrZ3JvdW5kOiB2YXIoLS1pbmRpZ28tZGVlcCk7IH0KICAudG9vbGJhciBpbnB1dFt0eXBlPWZpbGVdIHsgZGlzcGxheTogbm9uZTsgfQogIGJ1dHRvbiB7CiAgICBiYWNrZ3JvdW5kOiAjZmZmOwogICAgYm9yZGVyOiAxcHggc29saWQgdmFyKC0tbWlzdCk7CiAgICBjb2xvcjogdmFyKC0taW5kaWdvLWRlZXApOwogICAgYm9yZGVyLXJhZGl1czogdmFyKC0tcmFkaXVzKTsKICAgIHBhZGRpbmc6IDhweCAxNnB4OwogICAgZm9udC1zaXplOiAxMi41cHg7CiAgICBsZXR0ZXItc3BhY2luZzogLjVweDsKICAgIGN1cnNvcjogcG9pbnRlcjsKICAgIHRyYW5zaXRpb246IGJhY2tncm91bmQgLjE1cyBlYXNlLCBib3JkZXItY29sb3IgLjE1cyBlYXNlOwogIH0KICBidXR0b246aG92ZXI6bm90KDpkaXNhYmxlZCkgeyBiYWNrZ3JvdW5kOiB2YXIoLS1zb3JhKTsgYm9yZGVyLWNvbG9yOiB2YXIoLS1pbmRpZ28pOyB9CiAgYnV0dG9uLnByaW1hcnkgeyBiYWNrZ3JvdW5kOiB2YXIoLS1pbmRpZ28pOyBjb2xvcjogI2ZmZjsgYm9yZGVyLWNvbG9yOiB2YXIoLS1pbmRpZ28pOyB9CiAgYnV0dG9uLnByaW1hcnk6aG92ZXIgeyBiYWNrZ3JvdW5kOiB2YXIoLS1pbmRpZ28tZGVlcCk7IGJvcmRlci1jb2xvcjogdmFyKC0taW5kaWdvLWRlZXApOyB9CiAgYnV0dG9uOmRpc2FibGVkIHsgb3BhY2l0eTogMC40NTsgY3Vyc29yOiBub3QtYWxsb3dlZDsgfQogICNmaWxlTmFtZSB7IGZvbnQtc2l6ZTogMTJweDsgY29sb3I6IHZhcigtLWluay1zb2Z0KTsgfQogIC5zdGF0cyB7CiAgICBkaXNwbGF5OiBmbGV4OwogICAgZ2FwOiAxMnB4OwogICAgZmxleC13cmFwOiB3cmFwOwogICAgbWFyZ2luLWJvdHRvbTogMThweDsKICB9CiAgLnN0YXQtY2FyZCB7CiAgICBiYWNrZ3JvdW5kOiB2YXIoLS1wYW5lbCk7CiAgICBib3JkZXI6IDFweCBzb2xpZCB2YXIoLS1saW5lKTsKICAgIGJvcmRlci10b3A6IDJweCBzb2xpZCB2YXIoLS1taXN0KTsKICAgIGJvcmRlci1yYWRpdXM6IHZhcigtLXJhZGl1cyk7CiAgICBwYWRkaW5nOiAxMHB4IDE4cHg7CiAgICBmb250LXNpemU6IDEycHg7CiAgICBjb2xvcjogdmFyKC0taW5rLXNvZnQpOwogICAgbWluLXdpZHRoOiAxMThweDsKICB9CiAgLnN0YXQtY2FyZCAubnVtIHsgZm9udC1zaXplOiAyMnB4OyBmb250LXdlaWdodDogNzAwOyBjb2xvcjogdmFyKC0taW5kaWdvKTsgZGlzcGxheTogYmxvY2s7IG1hcmdpbi1ib3R0b206IDJweDsgfQogIC5zdGF0LWNhcmQuYW5vbWFseSB7IGJvcmRlci10b3AtY29sb3I6IHZhcigtLWJlbmkpOyB9CiAgLnN0YXQtY2FyZC5hbm9tYWx5IC5udW0geyBjb2xvcjogdmFyKC0tYmVuaSk7IH0KICAuc3RhdC1jYXJkLm5ldyB7IGJvcmRlci10b3AtY29sb3I6IHZhcigtLW1hdGNoYSk7IH0KICAuc3RhdC1jYXJkLm5ldyAubnVtIHsgY29sb3I6IHZhcigtLW1hdGNoYSk7IH0KICAuc3RhdC1jYXJkLnVwZGF0ZWQgeyBib3JkZXItdG9wLWNvbG9yOiB2YXIoLS1rYWtpKTsgfQogIC5zdGF0LWNhcmQudXBkYXRlZCAubnVtIHsgY29sb3I6IHZhcigtLWtha2kpOyB9CiAgLnBhbmVsIHsKICAgIGJhY2tncm91bmQ6IHZhcigtLXBhbmVsKTsKICAgIGJvcmRlcjogMXB4IHNvbGlkIHZhcigtLWxpbmUpOwogICAgYm9yZGVyLXJhZGl1czogdmFyKC0tcmFkaXVzKTsKICAgIG1hcmdpbi1ib3R0b206IDE4cHg7CiAgICBvdmVyZmxvdzogaGlkZGVuOwogIH0KICAucGFuZWwtaGVhZGVyIHsKICAgIHBhZGRpbmc6IDEwcHggMTZweDsKICAgIGJhY2tncm91bmQ6IHZhcigtLXNvcmEpOwogICAgYm9yZGVyLWJvdHRvbTogMXB4IHNvbGlkIHZhcigtLWxpbmUpOwogICAgZm9udC13ZWlnaHQ6IDcwMDsKICAgIGZvbnQtc2l6ZTogMTNweDsKICAgIGNvbG9yOiB2YXIoLS1pbmRpZ28tZGVlcCk7CiAgICBsZXR0ZXItc3BhY2luZzogLjVweDsKICAgIGRpc3BsYXk6IGZsZXg7CiAgICBqdXN0aWZ5LWNvbnRlbnQ6IHNwYWNlLWJldHdlZW47CiAgICBhbGlnbi1pdGVtczogY2VudGVyOwogIH0KICB0YWJsZSB7IGJvcmRlci1jb2xsYXBzZTogY29sbGFwc2U7IHdpZHRoOiAxMDAlOyBmb250LXNpemU6IDEyLjVweDsgfQogIHRoLCB0ZCB7IGJvcmRlci1ib3R0b206IDFweCBzb2xpZCB2YXIoLS1saW5lKTsgcGFkZGluZzogN3B4IDEwcHg7IHRleHQtYWxpZ246IGNlbnRlcjsgfQogIHRoIHsgYmFja2dyb3VuZDogI2VlZjRmODsgY29sb3I6IHZhcigtLWluay1zb2Z0KTsgZm9udC13ZWlnaHQ6IDYwMDsgcG9zaXRpb246IHN0aWNreTsgdG9wOiAwOyB9CiAgdGQubGVmdCwgdGgubGVmdCB7IHRleHQtYWxpZ246IGxlZnQ7IH0KICB0cjpob3ZlciB7IGJhY2tncm91bmQ6IHZhcigtLXNvcmEpOyB9CiAgLnRhYmxlLXdyYXAgeyBtYXgtaGVpZ2h0OiA0ODBweDsgb3ZlcmZsb3c6IGF1dG87IH0KICAuYmFkZ2UgeyBkaXNwbGF5OiBpbmxpbmUtYmxvY2s7IGZvbnQtc2l6ZTogMTAuNXB4OyBwYWRkaW5nOiAxcHggOHB4OyBib3JkZXItcmFkaXVzOiAxMHB4OyBmb250LXdlaWdodDogNjAwOyB9CiAgLmJhZGdlLm5ldyB7IGJhY2tncm91bmQ6ICNlNGVmZTY7IGNvbG9yOiB2YXIoLS1tYXRjaGEpOyB9CiAgLmJhZGdlLnVwZGF0ZWQgeyBiYWNrZ3JvdW5kOiAjZjNlOWQ4OyBjb2xvcjogdmFyKC0ta2FraSk7IH0KICAuYmFkZ2UudW5jaGFuZ2VkIHsgYmFja2dyb3VuZDogI2VlZjFmMzsgY29sb3I6IHZhcigtLWluay1zb2Z0KTsgfQogIGNvZGUgeyBmb250LWZhbWlseTogQ29uc29sYXMsIG1vbm9zcGFjZTsgZm9udC1zaXplOiAxMS41cHg7IGNvbG9yOiB2YXIoLS1pbmRpZ28tZGVlcCk7IH0KICAuYW5vbWFseS1yb3cgeyBiYWNrZ3JvdW5kOiAjZmJlZWYwOyB9CiAgYS5wcmV2aWV3LWxpbmsgeyBjb2xvcjogdmFyKC0taW5kaWdvKTsgY3Vyc29yOiBwb2ludGVyOyB0ZXh0LWRlY29yYXRpb246IHVuZGVybGluZTsgZm9udC1zaXplOiAxMnB4OyB9CiAgI21vZGFsQmcgewogICAgZGlzcGxheTogbm9uZTsgcG9zaXRpb246IGZpeGVkOyBpbnNldDogMDsgYmFja2dyb3VuZDogcmdiYSgzNiw1NSw3MSwwLjQ1KTsKICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7IGp1c3RpZnktY29udGVudDogY2VudGVyOyB6LWluZGV4OiA1MDsKICB9CiAgI21vZGFsQm94IHsKICAgIGJhY2tncm91bmQ6ICNmZmY7IGJvcmRlci1yYWRpdXM6IHZhcigtLXJhZGl1cyk7IHdpZHRoOiBtaW4oNjQwcHgsIDkwdncpOyBtYXgtaGVpZ2h0OiA4MHZoOwogICAgb3ZlcmZsb3c6IGF1dG87IHBhZGRpbmc6IDIwcHg7IGJvcmRlci10b3A6IDNweCBzb2xpZCB2YXIoLS1pbmRpZ28pOwogIH0KICAjbW9kYWxCb3ggaDMgeyBtYXJnaW4tdG9wOiAwOyBmb250LXNpemU6IDEzLjVweDsgY29sb3I6IHZhcigtLWluZGlnby1kZWVwKTsgfQogICNtb2RhbEJveCBwcmUgeyBiYWNrZ3JvdW5kOiB2YXIoLS1zb3JhKTsgcGFkZGluZzogMTJweDsgYm9yZGVyLXJhZGl1czogdmFyKC0tcmFkaXVzKTsgZm9udC1zaXplOiAxMS41cHg7IHdoaXRlLXNwYWNlOiBwcmUtd3JhcDsgd29yZC1icmVhazogYnJlYWstYWxsOyBjb2xvcjogdmFyKC0taW5rKTsgfQogICNtb2RhbENsb3NlIHsgZmxvYXQ6IHJpZ2h0OyBjdXJzb3I6IHBvaW50ZXI7IGZvbnQtc2l6ZTogMThweDsgY29sb3I6IHZhcigtLWluay1zb2Z0KTsgfQogIC5lbXB0eS1zdGF0ZSB7IHBhZGRpbmc6IDM0cHg7IHRleHQtYWxpZ246IGNlbnRlcjsgY29sb3I6IHZhcigtLWluay1zb2Z0KTsgZm9udC1zaXplOiAxM3B4OyBib3JkZXI6IDFweCBkYXNoZWQgdmFyKC0tbWlzdCk7IGJvcmRlci1yYWRpdXM6IHZhcigtLXJhZGl1cyk7IGJhY2tncm91bmQ6IHZhcigtLXBhbmVsKTsgfQogIC5mb290ZXItbm90ZSB7IGZvbnQtc2l6ZTogMTFweDsgY29sb3I6IHZhcigtLWluay1zb2Z0KTsgbWFyZ2luLXRvcDogMTBweDsgfQo8L3N0eWxlPgo8L2hlYWQ+Cjxib2R5PgoKICA8ZGl2IGNsYXNzPSJicmFuZGJhciI+CiAgICA8ZGl2IGNsYXNzPSJicmFuZC1tYXJrIj7mr5TmvL48L2Rpdj4KICAgIDxkaXYgY2xhc3M9ImJyYW5kLXRleHQiPgogICAgICA8ZGl2IGNsYXNzPSJjbiI+5q+U5ry+5buj5aC0PC9kaXY+CiAgICAgIDxkaXYgY2xhc3M9ImVuIj5CRVlPTkQgUExBWkE8L2Rpdj4KICAgIDwvZGl2PgogICAgPGRpdiBjbGFzcz0iZGl2aWRlciI+PC9kaXY+CiAgICA8ZGl2IGNsYXNzPSJicmFuZC10ZXh0Ij4KICAgICAgPGRpdiBjbGFzcz0iY24iIHN0eWxlPSJjb2xvcjp2YXIoLS1pbmspOyBmb250LXNpemU6MTNweDsiPuW8sembu+W3peWLmee1hDwvZGl2PgogICAgICA8ZGl2IGNsYXNzPSJlbiIgc3R5bGU9ImxldHRlci1zcGFjaW5nOjJweDsiPkZBQ0lMSVRZIC8gSVQgSU5GUkFTVFJVQ1RVUkU8L2Rpdj4KICAgIDwvZGl2PgogIDwvZGl2PgoKICA8aDE+5byx6Zu757ay6Lev5a2U77yP5Lqk5o+b5ZmoIEpTT04g55Si55Sf5ZmoPC9oMT4KICA8ZGl2IGNsYXNzPSJzdWJ0aXRsZSI+5L6d44CM5YWo6aSo5byx6Zu757O757Wx6LOH5paZ5pei5ZyW6Z2i5b2Z5pW0Lnhsc3jjgI3oh6rli5XnlKLnlJ/ntbHkuIDlkb3lkI3nmoTlrZTkvY0oRVAp77yP5Lqk5o+b5ZmoKFNXKSBKU09OIOaqlO+8jOS4puiHquWLlei/vei5pOeJiOacrOiIh+S/ruiogue0gOmMhDwvZGl2PgoKICA8ZGl2IGNsYXNzPSJiYW5uZXIiPgogICAg4pqgIOacrOW3peWFt+S9v+eUqOeAj+imveWZqOerr+OAjOWFseeUqOizh+aWmeWkvuOAjeWEsuWtmOepuumWk+S+huiomOmMhOavj+WAiyBKU09OIOaqlOebruWJjeeahOeJiOacrOiIh+S/ruiogue0gOmMhO+8jOatpOizh+aWmeeCujxiPuWFseeUqDwvYj7mgKfos6rvvIzku7vkvZXplovllZ/mraTpoIHpnaLnmoTkvb/nlKjogIXpg73mnIPnnIvliLDnm7jlkIznmoTniYjmnKzoqJjpjIToiIfmr5TlsI3ntZDmnpzjgILoq4vli7/lrZjmlL7mqZ/lr4bos4foqIrmlrzlgpnoqLvmrITkvY3jgIIKICA8L2Rpdj4KCiAgPGRpdiBjbGFzcz0idG9vbGJhciI+CiAgICA8bGFiZWwgY2xhc3M9ImZpbGVidG4iPgogICAgICDkuIrlgrMgLyDmm7TmlrAgRXhjZWwg5qqUCiAgICAgIDxpbnB1dCB0eXBlPSJmaWxlIiBpZD0iZmlsZUlucHV0IiBhY2NlcHQ9Ii54bHN4LC54bHMiPgogICAgPC9sYWJlbD4KICAgIDxzcGFuIGlkPSJmaWxlTmFtZSI+5bCa5pyq5LiK5YKz77yM55uu5YmN5L2/55So5YWn5bu66aCQ6Kit6LOH5paZ77yIM0YgKyA1Ru+8iTwvc3Bhbj4KICAgIDxidXR0b24gY2xhc3M9InByaW1hcnkiIGlkPSJidG5HZW5lcmF0ZSI+55Si55SfIC8g5pu05pawIEpTT048L2J1dHRvbj4KICAgIDxidXR0b24gaWQ9ImJ0bkRvd25sb2FkWmlwIiBkaXNhYmxlZD7kuIvovInlhajpg6ggSlNPTiAoWklQKTwvYnV0dG9uPgogICAgPGJ1dHRvbiBpZD0iYnRuRG93bmxvYWRNYW5pZmVzdCIgZGlzYWJsZWQ+5LiL6LyJ5riF5ZauIChtYW5pZmVzdC5qc29uKTwvYnV0dG9uPgogIDwvZGl2PgoKICA8ZGl2IGNsYXNzPSJzdGF0cyIgaWQ9InN0YXRzUm93IiBzdHlsZT0iZGlzcGxheTpub25lOyI+CiAgICA8ZGl2IGNsYXNzPSJzdGF0LWNhcmQiPjxkaXYgY2xhc3M9Im51bSIgaWQ9InN0YXRUb3RhbCI+MDwvZGl2Pue4veaqlOahiOaVuDwvZGl2PgogICAgPGRpdiBjbGFzcz0ic3RhdC1jYXJkIG5ldyI+PGRpdiBjbGFzcz0ibnVtIiBpZD0ic3RhdE5ldyI+MDwvZGl2PuaWsOWinjwvZGl2PgogICAgPGRpdiBjbGFzcz0ic3RhdC1jYXJkIHVwZGF0ZWQiPjxkaXYgY2xhc3M9Im51bSIgaWQ9InN0YXRVcGRhdGVkIj4wPC9kaXY+54mI5pys5pu05pawPC9kaXY+CiAgICA8ZGl2IGNsYXNzPSJzdGF0LWNhcmQiPjxkaXYgY2xhc3M9Im51bSIgaWQ9InN0YXRVbmNoYW5nZWQiPjA8L2Rpdj7mnKrorormm7Q8L2Rpdj4KICAgIDxkaXYgY2xhc3M9InN0YXQtY2FyZCBhbm9tYWx5Ij48ZGl2IGNsYXNzPSJudW0iIGlkPSJzdGF0QW5vbWFseSI+MDwvZGl2PueVsOW4uOmgheebrjwvZGl2PgogIDwvZGl2PgoKICA8ZGl2IGNsYXNzPSJwYW5lbCIgaWQ9ImFub21hbHlQYW5lbCIgc3R5bGU9ImRpc3BsYXk6bm9uZTsiPgogICAgPGRpdiBjbGFzcz0icGFuZWwtaGVhZGVyIj7imqAg55Ww5bi45riF5Zau77yI5bey6Ieq5YuV5o6h6KaP5YmH5L+u5q2j77yM6KuL5Lq65bel6KSH5qC477yJPC9kaXY+CiAgICA8ZGl2IGNsYXNzPSJ0YWJsZS13cmFwIj48dGFibGUgaWQ9ImFub21hbHlUYWJsZSI+CiAgICAgIDx0aGVhZD48dHI+PHRoIGNsYXNzPSJsZWZ0Ij7poZ7lnos8L3RoPjx0aCBjbGFzcz0ibGVmdCI+6Kqq5piOPC90aD48L3RyPjwvdGhlYWQ+CiAgICAgIDx0Ym9keT48L3Rib2R5PgogICAgPC90YWJsZT48L2Rpdj4KICA8L2Rpdj4KCiAgPGRpdiBjbGFzcz0icGFuZWwiIGlkPSJlcFBhbmVsIiBzdHlsZT0iZGlzcGxheTpub25lOyI+CiAgICA8ZGl2IGNsYXNzPSJwYW5lbC1oZWFkZXIiPuWtlOS9jSBKU09OIChFUCnjgIA8c3BhbiBpZD0iZXBDb3VudCI+PC9zcGFuPjwvZGl2PgogICAgPGRpdiBjbGFzcz0idGFibGUtd3JhcCI+PHRhYmxlPgogICAgICA8dGhlYWQ+PHRyPgogICAgICAgIDx0aD7miYDlnKjljYDln588L3RoPjx0aD7kvY3nva7nt6jomZ88L3RoPjx0aCBjbGFzcz0ibGVmdCI+5a2U5L2NSlNPTuaqlOWQjTwvdGg+CiAgICAgICAgPHRoPueJiOacrDwvdGg+PHRoPueLgOaFizwvdGg+PHRoPumgkOimvTwvdGg+CiAgICAgIDwvdHI+PC90aGVhZD4KICAgICAgPHRib2R5IGlkPSJlcEJvZHkiPjwvdGJvZHk+CiAgICA8L3RhYmxlPjwvZGl2PgogIDwvZGl2PgoKICA8ZGl2IGNsYXNzPSJwYW5lbCIgaWQ9InN3UGFuZWwiIHN0eWxlPSJkaXNwbGF5Om5vbmU7Ij4KICAgIDxkaXYgY2xhc3M9InBhbmVsLWhlYWRlciI+5Lqk5o+b5ZmoIEpTT04gKFNXKeOAgDxzcGFuIGlkPSJzd0NvdW50Ij48L3NwYW4+PC9kaXY+CiAgICA8ZGl2IGNsYXNzPSJ0YWJsZS13cmFwIj48dGFibGU+CiAgICAgIDx0aGVhZD48dHI+CiAgICAgICAgPHRoPuaJgOWcqOWNgOWfnzwvdGg+PHRoPuS6pOaPm+WZqElQPC90aD48dGggY2xhc3M9ImxlZnQiPuS6pOaPm+WZqEpTT07mqpTlkI08L3RoPgogICAgICAgIDx0aD7lrZTkvY3mlbg8L3RoPjx0aD7niYjmnKw8L3RoPjx0aD7ni4DmhYs8L3RoPjx0aD7poJDopr08L3RoPgogICAgICA8L3RyPjwvdGhlYWQ+CiAgICAgIDx0Ym9keSBpZD0ic3dCb2R5Ij48L3Rib2R5PgogICAgPC90YWJsZT48L2Rpdj4KICA8L2Rpdj4KCiAgPGRpdiBjbGFzcz0iZW1wdHktc3RhdGUiIGlkPSJlbXB0eVN0YXRlIj7lsJrmnKrnlKLnlJ/os4fmlpnjgILoq4vmjInjgIznlKLnlJ8gLyDmm7TmlrAgSlNPTuOAjemWi+Wni++8iOWPr+ebtOaOpeS9v+eUqOWFp+W7uuizh+aWme+8jOaIluWFiOS4iuWCs+aWsOeJiCBFeGNlbO+8ieOAgjwvZGl2PgoKICA8ZGl2IGNsYXNzPSJmb290ZXItbm90ZSI+CiAgICDlkb3lkI3opo/liYfvvJrlrZTkvY3vvI/kuqTmj5vlmaggSlNPTiDmqpTlkI3kuIDlvovmjqHnlKggRXhjZWwg6KGo5Lit44CM5a2U5L2NSlNPTuaqlOWQjeOAjeOAjOS6pOaPm+WZqEpTT07mqpTlkI3jgI3mrITkvY3miYDovInlkI3nqLHvvJvoi6XlgbXmuKzliLDph43opIfmiJbkuI3kuIDoh7TvvIzlsIfkvp3kvY3nva7nt6jomZ/mlbjlrZfoh6rli5Xph43mlrDmjqjnrpfmqpTlkI3vvIzmiJbku6XlkIzkuIDkuqTmj5vlmahJUOeahOWkmuaVuOaxuuaqlOWQjeeCuua6lu+8jOS4puaWvOWCmeiou+S4reS/neeVmeWOn+Wni+iomOi8ieOAggogIDwvZGl2PgoKICA8ZGl2IGlkPSJtb2RhbEJnIj48ZGl2IGlkPSJtb2RhbEJveCI+CiAgICA8c3BhbiBpZD0ibW9kYWxDbG9zZSI+4pyVPC9zcGFuPgogICAgPGgzIGlkPSJtb2RhbFRpdGxlIj48L2gzPgogICAgPHByZSBpZD0ibW9kYWxDb250ZW50Ij48L3ByZT4KICA8L2Rpdj48L2Rpdj4KCjxzY3JpcHQgaWQ9ImRlZmF1bHQtZGF0YSIgdHlwZT0iYXBwbGljYXRpb24vanNvbiI+W3si5bqPIjogMSwgIuS9jee9rue3qOiZnyI6IDEsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJNMSIsICLmiYDlnKjljYDln58iOiAiM0YiLCAi6JeN6Imy5Z+gIjogMywgIueZveiJsuWfoCI6IDExLCAi54Gw6Imy5Z+gIjogNywgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xMzIiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAwMS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTEzMi5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDIsICLkvY3nva7nt6jomZ8iOiAyLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTTIiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDE1LCAi55m96Imy5Z+gIjogMTksICLngbDoibLln6AiOiAyMywgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xMzIiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAwMi5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTEzMi5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDMsICLkvY3nva7nt6jomZ8iOiAzLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTDEiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDEzLCAi55m96Imy5Z+gIjogMTcsICLngbDoibLln6AiOiAyMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xMzIiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAwMy5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTEzMi5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDQsICLkvY3nva7nt6jomZ8iOiA0LCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTDIiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDE0LCAi55m96Imy5Z+gIjogMTgsICLngbDoibLln6AiOiAyMiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xMzIiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAwNC5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTEzMi5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDUsICLkvY3nva7nt6jomZ8iOiA1LCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTDMiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDEsICLnmb3oibLln6AiOiA1LCAi54Gw6Imy5Z+gIjogOSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xMzMiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAwNS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTEzMy5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDYsICLkvY3nva7nt6jomZ8iOiA2LCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTDQiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDEsICLnmb3oibLln6AiOiA1LCAi54Gw6Imy5Z+gIjogOSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xMzEiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAwNi5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTEzMS5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDcsICLkvY3nva7nt6jomZ8iOiA3LCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSjMiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDIsICLnmb3oibLln6AiOiA2LCAi54Gw6Imy5Z+gIjogMTAsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMzQiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAwNy5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTAzNC5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDgsICLkvY3nva7nt6jomZ8iOiA4LCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSjMiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDEsICLnmb3oibLln6AiOiA1LCAi54Gw6Imy5Z+gIjogOSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4zNCIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDNGRVAwMDA4Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDAzRlNXMDEwMjU1MDA1MDM0Lmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogOSwgIuS9jee9rue3qOiZnyI6IDksICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJKNCIsICLmiYDlnKjljYDln58iOiAiM0YiLCAi6JeN6Imy5Z+gIjogMTMsICLnmb3oibLln6AiOiAxNywgIueBsOiJsuWfoCI6IDIxLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjEzMyIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDNGRVAwMDA5Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDAzRlNXMDEwMjU1MDA1MTMzLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMTAsICLkvY3nva7nt6jomZ8iOiAxMCwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkkxIiwgIuaJgOWcqOWNgOWfnyI6ICIzRiIsICLol43oibLln6AiOiAxNSwgIueZveiJsuWfoCI6IDE5LCAi54Gw6Imy5Z+gIjogMjMsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMzIiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAxMC5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTAzMi5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDExLCAi5L2N572u57eo6JmfIjogMTEsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJJMiIsICLmiYDlnKjljYDln58iOiAiM0YiLCAi6JeN6Imy5Z+gIjogMTYsICLnmb3oibLln6AiOiAyMCwgIueBsOiJsuWfoCI6IDI0LCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjMzIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwM0ZFUDAwMTFfRFVQMS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTAzMy5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDEyLCAi5L2N572u57eo6JmfIjogMTEsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJJMiIsICLmiYDlnKjljYDln58iOiAiM0YiLCAi6JeN6Imy5Z+gIjogMTMsICLnmb3oibLln6AiOiAxNywgIueBsOiJsuWfoCI6IDIxLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjM0IiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwM0ZFUDAwMTFfRFVQMi5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTAzNC5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDEzLCAi5L2N572u57eo6JmfIjogMTIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJJMiIsICLmiYDlnKjljYDln58iOiAiM0YiLCAi6JeN6Imy5Z+gIjogMCwgIueZveiJsuWfoCI6IDAsICLngbDoibLln6AiOiAwLCAi5Lqk5o+b5ZmoIElQIjogIuacquaomeekuiIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDNGRVAwMDEyLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICLnhKEiLCAi5YKZ6Ki7IjogIuKaoOWOn+WclueEoeWwjeaHieS6pOaPm+WZqC/nt5rot6/mqJnnpLrvvIxQb3J054K66aCQ6Kit5YC8MCAtPiDlvoXnj77loLTnorroqo0ifSwgeyLluo8iOiAxNCwgIuS9jee9rue3qOiZnyI6IDEzLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSTQiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDEsICLnmb3oibLln6AiOiA1LCAi54Gw6Imy5Z+gIjogOSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4zNSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDNGRVAwMDEzLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDAzRlNXMDEwMjU1MDA1MDM1Lmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMTUsICLkvY3nva7nt6jomZ8iOiAxNCwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkgxIiwgIuaJgOWcqOWNgOWfnyI6ICIzRiIsICLol43oibLln6AiOiAxNCwgIueZveiJsuWfoCI6IDE4LCAi54Gw6Imy5Z+gIjogMjIsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMzIiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAxNC5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTAzMi5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDE2LCAi5L2N572u57eo6JmfIjogMTUsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJIMyIsICLmiYDlnKjljYDln58iOiAiM0YiLCAi6JeN6Imy5Z+gIjogNCwgIueZveiJsuWfoCI6IDgsICLngbDoibLln6AiOiAxMiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4zMyIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDNGRVAwMDE1Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDAzRlNXMDEwMjU1MDA1MDMzLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMTcsICLkvY3nva7nt6jomZ8iOiAxNiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkg0IiwgIuaJgOWcqOWNgOWfnyI6ICIzRiIsICLol43oibLln6AiOiA0LCAi55m96Imy5Z+gIjogOCwgIueBsOiJsuWfoCI6IDEyLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjMxIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwM0ZFUDAwMTYuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDNGU1cwMTAyNTUwMDUwMzEuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiAxOCwgIuS9jee9rue3qOiZnyI6IDE3LCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRzEiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDEzLCAi55m96Imy5Z+gIjogMTcsICLngbDoibLln6AiOiAyMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4zMiIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDNGRVAwMDE3Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDAzRlNXMDEwMjU1MDA1MDMyLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMTksICLkvY3nva7nt6jomZ8iOiAxOCwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkcyIiwgIuaJgOWcqOWNgOWfnyI6ICIzRiIsICLol43oibLln6AiOiAxNCwgIueZveiJsuWfoCI6IDE3LCAi54Gw6Imy5Z+gIjogMjEsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMzMiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAxOC5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTAzMy5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDIwLCAi5L2N572u57eo6JmfIjogMTksICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJHMyIsICLmiYDlnKjljYDln58iOiAiM0YiLCAi6JeN6Imy5Z+gIjogMywgIueZveiJsuWfoCI6IDcsICLngbDoibLln6AiOiAxMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4zMyIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDNGRVAwMDE5Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDAzRlNXMDEwMjU1MDA1MDMzLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMjEsICLkvY3nva7nt6jomZ8iOiAyMCwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkczIiwgIuaJgOWcqOWNgOWfnyI6ICIzRiIsICLol43oibLln6AiOiAxNiwgIueZveiJsuWfoCI6IDIwLCAi54Gw6Imy5Z+gIjogMjQsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuODMiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAyMC5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTA4My5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDIyLCAi5L2N572u57eo6JmfIjogMjEsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJHNCIsICLmiYDlnKjljYDln58iOiAiM0YiLCAi6JeN6Imy5Z+gIjogMiwgIueZveiJsuWfoCI6IDEwLCAi54Gw6Imy5Z+gIjogNiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4zNSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDNGRVAwMDIxLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDAzRlNXMDEwMjU1MDA1MDM1Lmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMjMsICLkvY3nva7nt6jomZ8iOiAyMiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkYxIiwgIuaJgOWcqOWNgOWfnyI6ICIzRiIsICLol43oibLln6AiOiAzLCAi55m96Imy5Z+gIjogNywgIueBsOiJsuWfoCI6IDExLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjM0IiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwM0ZFUDAwMjIuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDNGU1cwMTAyNTUwMDUwMzQuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiAyNCwgIuS9jee9rue3qOiZnyI6IDIzLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRjMiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDEzLCAi55m96Imy5Z+gIjogMTcsICLngbDoibLln6AiOiAyMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS44MyIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDNGRVAwMDIzLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDAzRlNXMDEwMjU1MDA1MDgzLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMjUsICLkvY3nva7nt6jomZ8iOiAyNCwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkYzIiwgIuaJgOWcqOWNgOWfnyI6ICIzRiIsICLol43oibLln6AiOiAxNCwgIueZveiJsuWfoCI6IDE4LCAi54Gw6Imy5Z+gIjogMjIsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuODMiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDAzRkVQMDAyNC5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwM0ZTVzAxMDI1NTAwNTA4My5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDI2LCAi5L2N572u57eo6JmfIjogMjUsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJGMyIsICLmiYDlnKjljYDln58iOiAiM0YiLCAi6JeN6Imy5Z+gIjogMSwgIueZveiJsuWfoCI6IDUsICLngbDoibLln6AiOiA5LCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjMzIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwM0ZFUDAwMjUuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDNGU1cwMTAyNTUwMDUwMzMuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiAyNywgIuS9jee9rue3qOiZnyI6IDI2LCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRjQiLCAi5omA5Zyo5Y2A5Z+fIjogIjNGIiwgIuiXjeiJsuWfoCI6IDE2LCAi55m96Imy5Z+gIjogMjAsICLngbDoibLln6AiOiAyNCwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4zMSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDNGRVAwMDI2Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDAzRlNXMDEwMjU1MDA1MDMxLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMSwgIuS9jee9rue3qOiZnyI6ICJBMDEiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRjQiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDE0LCAi55m96Imy5Z+gIjogMTgsICLngbDoibLln6AiOiAyMiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDAxLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUxLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMiwgIuS9jee9rue3qOiZnyI6ICJBMDIiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRzQiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDIsICLnmb3oibLln6AiOiA2LCAi54Gw6Imy5Z+gIjogMTAsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuNTEiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDA1RkVQMDAwMi5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwNUZTVzAxMDI1NTAwNTA1MS5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDMsICLkvY3nva7nt6jomZ8iOiAiQTAzIiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkc1IiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAzLCAi55m96Imy5Z+gIjogNywgIueBsOiJsuWfoCI6IDExLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjUxIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwNUZFUDAwMDMuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDVGU1cwMTAyNTUwMDUwNTEuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiA0LCAi5L2N572u57eo6JmfIjogIkEwNCIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJMMiIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogNCwgIueZveiJsuWfoCI6IDgsICLngbDoibLln6AiOiAxMiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDA0Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUxLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogNSwgIuS9jee9rue3qOiZnyI6ICJBMDUiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTDMiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDEzLCAi55m96Imy5Z+gIjogMTcsICLngbDoibLln6AiOiAyMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDA1Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUxLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogNiwgIuS9jee9rue3qOiZnyI6ICJBMDYiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSjMiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDEsICLnmb3oibLln6AiOiA1LCAi54Gw6Imy5Z+gIjogOSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDA2Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUxLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogNywgIuS9jee9rue3qOiZnyI6ICJBMDciLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSjMiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDE1LCAi55m96Imy5Z+gIjogMTksICLngbDoibLln6AiOiAyMywgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDA3Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUxLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogOCwgIuS9jee9rue3qOiZnyI6ICJBMDgiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSTEiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDE2LCAi55m96Imy5Z+gIjogMjAsICLngbDoibLln6AiOiAyNCwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDA4Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUxLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogOSwgIuS9jee9rue3qOiZnyI6ICJBMDkiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSTIiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDEsICLnmb3oibLln6AiOiA1LCAi54Gw6Imy5Z+gIjogOSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MiIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDA5Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUyLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMTEsICLkvY3nva7nt6jomZ8iOiAiQTEwIiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkkyIiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAyLCAi55m96Imy5Z+gIjogNiwgIueBsOiJsuWfoCI6IDEwLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjUyIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwNUZFUDAwMTAuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDVGU1cwMTAyNTUwMDUwNTIuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiAxMiwgIuS9jee9rue3qOiZnyI6ICJBMTEiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSjQiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDQsICLnmb3oibLln6AiOiA4LCAi54Gw6Imy5Z+gIjogMTEsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuNTIiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDA1RkVQMDAxMS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwNUZTVzAxMDI1NTAwNTA1Mi5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDEzLCAi5L2N572u57eo6JmfIjogIkExMiIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJJNCIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMywgIueZveiJsuWfoCI6IDcsICLngbDoibLln6AiOiAxMCwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MiIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDEyLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUyLmpzb24iLCAi5YKZ6Ki7IjogInBvcnQxMDoo57agKSA5Ri1BMSJ9LCB7IuW6jyI6IDE0LCAi5L2N572u57eo6JmfIjogIkExMyIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJINCIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMTMsICLnmb3oibLln6AiOiAxNywgIueBsOiJsuWfoCI6IDIxLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjUyIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwNUZFUDAwMTMuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDVGU1cwMTAyNTUwMDUwNTIuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiAxNSwgIuS9jee9rue3qOiZnyI6ICJBMTQiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSDMiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDE0LCAi55m96Imy5Z+gIjogMTgsICLngbDoibLln6AiOiAyMiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MiIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDE0Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUyLmpzb24iLCAi5YKZ6Ki7IjogInBvcnQyMToo57agKSA5Ri1BMiJ9LCB7IuW6jyI6IDE2LCAi5L2N572u57eo6JmfIjogIkExNSIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJIMSIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMTUsICLnmb3oibLln6AiOiAxOSwgIueBsOiJsuWfoCI6IDIzLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjUyIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwNUZFUDAwMTUuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDVGU1cwMTAyNTUwMDUwNTIuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiAxNywgIuS9jee9rue3qOiZnyI6ICJBMTYiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRzMiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDE2LCAi55m96Imy5Z+gIjogMjAsICLngbDoibLln6AiOiAyNCwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MiIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDE2Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUyLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMTgsICLkvY3nva7nt6jomZ8iOiAiQTE3IiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkczIiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAxLCAi55m96Imy5Z+gIjogNSwgIueBsOiJsuWfoCI6IDksICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuNTMiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDA1RkVQMDAxNy5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwNUZTVzAxMDI1NTAwNTA1My5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDE5LCAi5L2N572u57eo6JmfIjogIkExOCIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJHMiIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMiwgIueZveiJsuWfoCI6IDYsICLngbDoibLln6AiOiAxMCwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MyIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDE4Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUzLmpzb24iLCAi5YKZ6Ki7IjogInBvcnQxMDpCMjQifSwgeyLluo8iOiAyMCwgIuS9jee9rue3qOiZnyI6ICJBMTkiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRzEiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDMsICLnmb3oibLln6AiOiA3LCAi54Gw6Imy5Z+gIjogIk4vQSIsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuNTMiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDA1RkVQMDAxOS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwNUZTVzAxMDI1NTAwNTA1My5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDIyLCAi5L2N572u57eo6JmfIjogIkEyMCIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJGMyIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogNCwgIueZveiJsuWfoCI6IDgsICLngbDoibLln6AiOiAxMiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MyIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDIwLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUzLmpzb24iLCAi5YKZ6Ki7IjogInBvcnQxMTrntqAifSwgeyLluo8iOiAyMywgIuS9jee9rue3qOiZnyI6ICJBMjEiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRjMiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDEzLCAi55m96Imy5Z+gIjogMTcsICLngbDoibLln6AiOiAyMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MyIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDIxLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUzLmpzb24iLCAi5YKZ6Ki7IjogInBvcnQyMDrmnKrmqJnoqLvnmoTnt5oifSwgeyLluo8iOiAyNCwgIuS9jee9rue3qOiZnyI6ICJBMjIiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRjMiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDE0LCAi55m96Imy5Z+gIjogMTgsICLngbDoibLln6AiOiAyMiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MyIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDIyLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJCMDA1RlNXMDEwMjU1MDA1MDUzLmpzb24iLCAi5YKZ6Ki7IjogInBvcnQyMDrmnbHlgbQx77yb57ea6Imy5YKZ6Ki7OuiXjSJ9LCB7IuW6jyI6IDI2LCAi5L2N572u57eo6JmfIjogIkEyMyIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJHNCIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMTUsICLnmb3oibLln6AiOiAxOSwgIueBsOiJsuWfoCI6IDIzLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjUzIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwNUZFUDAwMjMuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDVGU1cwMTAyNTUwMDUwNTMuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiAyNywgIuS9jee9rue3qOiZnyI6ICJBMjQiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSDQiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDE2LCAi55m96Imy5Z+gIjogMjAsICLngbDoibLln6AiOiAyNCwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41MyIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDI0Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDUzLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMjgsICLkvY3nva7nt6jomZ8iOiAiQTI1IiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkk0IiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAxLCAi55m96Imy5Z+gIjogNSwgIueBsOiJsuWfoCI6IDksICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuNTQiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDA1RkVQMDAyNS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwNUZTVzAxMDI1NTAwNTA1NC5qc29uIiwgIuWCmeiouyI6ICJwb3J0OTpCMjAifSwgeyLluo8iOiAyOSwgIuS9jee9rue3qOiZnyI6ICJBMjYiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSjQiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDIsICLnmb3oibLln6AiOiA2LCAi54Gw6Imy5Z+gIjogMTAsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuNTQiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDA1RkVQMDAyNi5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwNUZTVzAxMDI1NTAwNTA1NC5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDMwLCAi5L2N572u57eo6JmfIjogIkEyNyIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJMNCIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMywgIueZveiJsuWfoCI6IDcsICLngbDoibLln6AiOiAxMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41NCIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDI3Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDU0Lmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMzEsICLkvY3nva7nt6jomZ8iOiAiQTI4IiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkwzIiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiA0LCAi55m96Imy5Z+gIjogOCwgIueBsOiJsuWfoCI6IDEyLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjU0IiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwNUZFUDAwMjguanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDVGU1cwMTAyNTUwMDUwNTQuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiAzMiwgIuS9jee9rue3qOiZnyI6ICJBMjkiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTDIiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDEzLCAi55m96Imy5Z+gIjogMTcsICLngbDoibLln6AiOiAyMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS41NCIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkEwMDVGRVAwMDI5Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJBMDA1RlNXMDEwMjU1MDA1MDU0Lmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogMzMsICLkvY3nva7nt6jomZ8iOiAiQTMwIiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkwxIiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAxLCAi55m96Imy5Z+gIjogNSwgIueBsOiJsuWfoCI6IDksICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuNTUiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDA1RkVQMDAzMC5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwNUZTVzAxMDI1NTAwNTA1NS5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDM0LCAi5L2N572u57eo6JmfIjogIkEzMSIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJNMiIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMTUsICLnmb3oibLln6AiOiAxNywgIueBsOiJsuWfoCI6IDIxLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjU1IiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwNUZFUDAwMzEuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDVGU1cwMTAyNTUwMDUwNTUuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiAzNSwgIuS9jee9rue3qOiZnyI6ICJBMzIiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTTEiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDIsICLnmb3oibLln6AiOiA4LCAi54Gw6Imy5Z+gIjogMTAsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuNTUiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDA1RkVQMDAzMi5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwNUZTVzAxMDI1NTAwNTA1NS5qc29uIiwgIuWCmeiouyI6ICJwb3J0ODrmnKrmqJnoqLvnmoTnt5pcbiJ9LCB7IuW6jyI6IDM2LCAi5L2N572u57eo6JmfIjogIkEzMyIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJNMSIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMTMsICLnmb3oibLln6AiOiAxOSwgIueBsOiJsuWfoCI6IDIyLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjU1IiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQTAwNUZFUDAwMzMuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkEwMDVGU1cwMTAyNTUwMDUwNTUuanNvbiIsICLlgpnoqLsiOiAicG9ydDE0OjRGXG4ifSwgeyLluo8iOiAzNywgIuS9jee9rue3qOiZnyI6ICJBMzQiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTTEiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDMsICLnmb3oibLln6AiOiA3LCAi54Gw6Imy5Z+gIjogMTEsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuNTUiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBMDA1RkVQMDAzNC5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQTAwNUZTVzAxMDI1NTAwNTA1NS5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDM4LCAi5L2N572u57eo6JmfIjogIkFQMDEiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTDEiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6ICJOL0EiLCAi55m96Imy5Z+gIjogNywgIueBsOiJsuWfoCI6ICJOL0EiLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1NCIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkFQMDA1RkVQMDAwMS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1NC5qc29uIiwgIuWCmeiouyI6ICJwb3J0NzrnqbpcbiJ9LCB7IuW6jyI6IDM5LCAi5L2N572u57eo6JmfIjogIkFQMDIiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTDIiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDIsICLnmb3oibLln6AiOiAiTi9BIiwgIueBsOiJsuWfoCI6ICJOL0EiLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1NCIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkFQMDA1RkVQMDAwMi5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1NC5qc29uIiwgIuWCmeiouyI6ICJwb3J0Mzo1RkIzNueBsFxuIn0sIHsi5bqPIjogNDAsICLkvY3nva7nt6jomZ8iOiAiQVAwMyIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJKMyIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogNCwgIueZveiJsuWfoCI6ICJOL0EiLCAi54Gw6Imy5Z+gIjogIk4vQSIsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMTU0IiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQVAwMDVGRVAwMDAzLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJCMDA1RlNXMDEwMjU1MDA1MTU0Lmpzb24iLCAi5YKZ6Ki7IjogInBvcnQ1OjVGQjM454GwXG4ifSwgeyLluo8iOiA0MSwgIuS9jee9rue3qOiZnyI6ICJBUDA0IiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkgzIiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAzLCAi55m96Imy5Z+gIjogIk4vQSIsICLngbDoibLln6AiOiAiTi9BIiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTQiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBUDAwNUZFUDAwMDQuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkIwMDVGU1cwMTAyNTUwMDUxNTQuanNvbiIsICLlgpnoqLsiOiAicG9ydDQ6NUZCMzXngbAifSwgeyLluo8iOiA0MiwgIuS9jee9rue3qOiZnyI6ICJBUDA1IiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkYzIiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAiTi9BIiwgIueZveiJsuWfoCI6IDUsICLngbDoibLln6AiOiAiTi9BIiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTQiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJBUDAwNUZFUDAwMDUuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkIwMDVGU1cwMTAyNTUwMDUxNTQuanNvbiIsICLlgpnoqLsiOiAicG9ydDY6NUYgQVBPIDYifSwgeyLluo8iOiA0MywgIuS9jee9rue3qOiZnyI6ICJCMDEiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRjEiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDEsICLnmb3oibLln6AiOiA1LCAi54Gw6Imy5Z+gIjogOSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTEiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAwMS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1MS5qc29uIiwgIuWCmeiouyI6ICJwb3J0MTrol40oUE9TKe+8m3BvcnQ1OueZvSjoga/lkIgp77ybcG9ydDk654GwKOWPsOaWsCkifSwgeyLluo8iOiA0NiwgIuS9jee9rue3qOiZnyI6ICJCMDIiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiRzEiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDIsICLnmb3oibLln6AiOiA2LCAi54Gw6Imy5Z+gIjogMTAsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMTUxIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQjAwNUZFUDAwMDIuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkIwMDVGU1cwMTAyNTUwMDUxNTEuanNvbiIsICLlgpnoqLsiOiAicG9ydDI66JeNKFBPUynvvJtwb3J0Njrnmb0o6IGv5ZCIKe+8m3BvcnQxMDrngbAo5Y+w5pawKSJ9LCB7IuW6jyI6IDQ3LCAi5L2N572u57eo6JmfIjogIkIwMyIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJIMSIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMywgIueZveiJsuWfoCI6IDcsICLngbDoibLln6AiOiAxMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTEiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAwMy5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1MS5qc29uIiwgIuWCmeiouyI6ICJwb3J0Mzrol40oUE9TKe+8m3BvcnQ3OueZvSjoga/lkIgp77ybcG9ydDExOueBsCjlj7DmlrApIn0sIHsi5bqPIjogNDgsICLkvY3nva7nt6jomZ8iOiAiQjA0IiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkkxIiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiA0LCAi55m96Imy5Z+gIjogOCwgIueBsOiJsuWfoCI6IDEyLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1MSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkIwMDVGRVAwMDA0Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJCMDA1RlNXMDEwMjU1MDA1MTUxLmpzb24iLCAi5YKZ6Ki7IjogInBvcnQ0OuiXjShQT1Mp77ybcG9ydDg655m9KOiBr+WQiCnvvJtwb3J0MTI654GwKOWPsOaWsCnvvJvkvbXmjqUv55u46Zec5qiZ56S6OiBDNUYtMSJ9LCB7IuW6jyI6IDQ5LCAi5L2N572u57eo6JmfIjogIkIwNiIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJKMSIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMTQsICLnmb3oibLln6AiOiAxOCwgIueBsOiJsuWfoCI6IDIyLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1MSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkIwMDVGRVAwMDA2Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJCMDA1RlNXMDEwMjU1MDA1MTUxLmpzb24iLCAi5YKZ6Ki7IjogInBvcnQxMzo1RiBCMzMifSwgeyLluo8iOiA1MCwgIuS9jee9rue3qOiZnyI6ICJCMDciLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSjEiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDE1LCAi55m96Imy5Z+gIjogMTksICLngbDoibLln6AiOiAyMywgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTEiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAwNy5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1MS5qc29uIiwgIuWCmeiouyI6ICJwb3J0MTQ6NUYgQjMz77ybcG9ydDE4OuiXjSJ9LCB7IuW6jyI6IDUxLCAi5L2N572u57eo6JmfIjogIkIwOCIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJLMSIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMTYsICLnmb3oibLln6AiOiAyMCwgIueBsOiJsuWfoCI6IDI0LCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1MSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkIwMDVGRVAwMDA4Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJCMDA1RlNXMDEwMjU1MDA1MTUxLmpzb24iLCAi5YKZ6Ki7IjogInBvcnQxNTo1RiBCMzMifSwgeyLluo8iOiA1MiwgIuS9jee9rue3qOiZnyI6ICJCMDkiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSzEiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDEsICLnmb3oibLln6AiOiA1LCAi54Gw6Imy5Z+gIjogOSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTIiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAwOS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1Mi5qc29uIiwgIuWCmeiouyI6ICJwb3J0OTrmt7rntqAifSwgeyLluo8iOiA1MywgIuS9jee9rue3qOiZnyI6ICJCMTAiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTDEiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDIsICLnmb3oibLln6AiOiA2LCAi54Gw6Imy5Z+gIjogMTAsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMTUyIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQjAwNUZFUDAwMTAuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkIwMDVGU1cwMTAyNTUwMDUxNTIuanNvbiIsICLlgpnoqLsiOiAicG9ydDEwOuepuiJ9LCB7IuW6jyI6IDU0LCAi5L2N572u57eo6JmfIjogIkIxMSIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJMMSIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMywgIueZveiJsuWfoCI6IDcsICLngbDoibLln6AiOiAxMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTIiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAxMS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1Mi5qc29uIiwgIuWCmeiouyI6ICJwb3J0MTE656m6In0sIHsi5bqPIjogNTUsICLkvY3nva7nt6jomZ8iOiAiQjEyIiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIk0xIiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiA0LCAi55m96Imy5Z+gIjogOCwgIueBsOiJsuWfoCI6IDEyLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1MiIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkIwMDVGRVAwMDEyLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJCMDA1RlNXMDEwMjU1MDA1MTUyLmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogNTYsICLkvY3nva7nt6jomZ8iOiAiQjEzIiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIk0xIiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAxMywgIueZveiJsuWfoCI6IDE3LCAi54Gw6Imy5Z+gIjogMjEsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMTUyIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQjAwNUZFUDAwMTMuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkIwMDVGU1cwMTAyNTUwMDUxNTIuanNvbiIsICLlgpnoqLsiOiAicG9ydDIxOua3uue2oCJ9LCB7IuW6jyI6IDU3LCAi5L2N572u57eo6JmfIjogIkIxNCIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJNMiIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMTQsICLnmb3oibLln6AiOiAxOCwgIueBsOiJsuWfoCI6IDIyLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1MiIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkIwMDVGRVAwMDE0Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJCMDA1RlNXMDEwMjU1MDA1MTUyLmpzb24iLCAi5YKZ6Ki7IjogInBvcnQyMjrnqboifSwgeyLluo8iOiA1OCwgIuS9jee9rue3qOiZnyI6ICJCMTUiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTTIiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDE1LCAi55m96Imy5Z+gIjogMTksICLngbDoibLln6AiOiAyMywgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTIiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAxNS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1Mi5qc29uIiwgIuWCmeiouyI6ICJwb3J0MTk6NUYgQjMz55m9In0sIHsi5bqPIjogNTksICLkvY3nva7nt6jomZ8iOiAiQjE2IiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIk0zIiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAxNiwgIueZveiJsuWfoCI6IDIwLCAi54Gw6Imy5Z+gIjogMjQsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMTUyIiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQjAwNUZFUDAwMTYuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkIwMDVGU1cwMTAyNTUwMDUxNTIuanNvbiIsICLlgpnoqLsiOiBudWxsfSwgeyLluo8iOiA2MCwgIuS9jee9rue3qOiZnyI6ICJCMTciLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTTMiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDEsICLnmb3oibLln6AiOiA1LCAi54Gw6Imy5Z+gIjogOSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTMiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAxNy5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1My5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDYxLCAi5L2N572u57eo6JmfIjogIkIxOCIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJNNCIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMiwgIueZveiJsuWfoCI6IDYsICLngbDoibLln6AiOiAxMCwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTMiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAxOC5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1My5qc29uIiwgIuWCmeiouyI6IG51bGx9LCB7IuW6jyI6IDYyLCAi5L2N572u57eo6JmfIjogIkIxOSIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJNNCIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMywgIueZveiJsuWfoCI6IDcsICLngbDoibLln6AiOiAyMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTMiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAxOS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1My5qc29uIiwgIuWCmeiouyI6ICJwb3J0MzrmnKrmqJnol43vvJtwb3J0NzrmnKrmqJnnmb0ifSwgeyLluo8iOiA2NSwgIuS9jee9rue3qOiZnyI6ICJCMzEiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiTDYiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6IDMsICLnmb3oibLln6AiOiA1LCAi54Gw6Imy5Z+gIjogMSwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTUiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAzMi5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1NS5qc29uIiwgIuWCmeiouyI6ICLnt5roibLlgpnoqLs654GwIn0sIHsi5bqPIjogNjUsICLkvY3nva7nt6jomZ8iOiAiQjMyIiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkw2IiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAyLCAi55m96Imy5Z+gIjogNiwgIueBsOiJsuWfoCI6IDIyLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1NSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkIwMDVGRVAwMDMyLmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJCMDA1RlNXMDEwMjU1MDA1MTU1Lmpzb24iLCAi5YKZ6Ki7IjogIue3muiJsuWCmeiouzrngbAifSwgeyLluo8iOiA2NywgIuS9jee9rue3qOiZnyI6ICJCMzQiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSjYiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6ICJOL0EiLCAi55m96Imy5Z+gIjogOCwgIueBsOiJsuWfoCI6ICJOL0EiLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1NSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkIwMDVGRVAwMDM0Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJCMDA1RlNXMDEwMjU1MDA1MTU1Lmpzb24iLCAi5YKZ6Ki7IjogbnVsbH0sIHsi5bqPIjogNjYsICLkvY3nva7nt6jomZ8iOiAiQjM0LTIiLCAi5L2N572u5Luj6JmfKOagvOe3mikiOiAiSzYiLCAi5omA5Zyo5Y2A5Z+fIjogIjVGIiwgIuiXjeiJsuWfoCI6ICJOL0EiLCAi55m96Imy5Z+gIjogNSwgIueBsOiJsuWfoCI6ICJOL0EiLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1NCIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkIwMDVGRVAwMDM0XzIuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkIwMDVGU1cwMTAyNTUwMDUxNTQuanNvbiIsICLlgpnoqLsiOiAi57ea6Imy5YKZ6Ki7OueBsCJ9LCB7IuW6jyI6IDY4LCAi5L2N572u57eo6JmfIjogIkIzNiIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJJNiIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogMTQsICLnmb3oibLln6AiOiAxOCwgIueBsOiJsuWfoCI6ICJOL0EiLCAi5Lqk5o+b5ZmoIElQIjogIjEwLjI1NS41LjE1NSIsICLlrZTkvY1KU09O5qqU5ZCNIjogIkIwMDVGRVAwMDM2Lmpzb24iLCAi5Lqk5o+b5ZmoSlNPTuaqlOWQjSI6ICJCMDA1RlNXMDEwMjU1MDA1MTU1Lmpzb24iLCAi5YKZ6Ki7IjogIuS9teaOpS/nm7jpl5zmqJnnpLo6IDVGIEIzNyJ9LCB7IuW6jyI6IDY5LCAi5L2N572u57eo6JmfIjogIkIzNyIsICLkvY3nva7ku6PomZ8o5qC857eaKSI6ICJINiIsICLmiYDlnKjljYDln58iOiAiNUYiLCAi6JeN6Imy5Z+gIjogIk4vQSIsICLnmb3oibLln6AiOiA3LCAi54Gw6Imy5Z+gIjogIk4vQSIsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMTU0IiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQjAwNUZFUDAwMzcuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkIwMDVGU1cwMTAyNTUwMDUxNTQuanNvbiIsICLlgpnoqLsiOiAicG9ydDEwOuacquaomS3ngbDvvJvnt5roibLlgpnoqLs654GwIn0sIHsi5bqPIjogNzAsICLkvY3nva7nt6jomZ8iOiAiQjM5IiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkc2IiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiA5LCAi55m96Imy5Z+gIjogMTIsICLngbDoibLln6AiOiAiTi9BIiwgIuS6pOaPm+WZqCBJUCI6ICIxMC4yNTUuNS4xNTUiLCAi5a2U5L2NSlNPTuaqlOWQjSI6ICJCMDA1RkVQMDAzOS5qc29uIiwgIuS6pOaPm+WZqEpTT07mqpTlkI0iOiAiQjAwNUZTVzAxMDI1NTAwNTE1NS5qc29uIiwgIuWCmeiouyI6ICLnt5roibLlgpnoqLs655m9In0sIHsi5bqPIjogNzEsICLkvY3nva7nt6jomZ8iOiAiQjQwIiwgIuS9jee9ruS7o+iZnyjmoLznt5opIjogIkY2IiwgIuaJgOWcqOWNgOWfnyI6ICI1RiIsICLol43oibLln6AiOiAxMCwgIueZveiJsuWfoCI6IDExLCAi54Gw6Imy5Z+gIjogMjMsICLkuqTmj5vlmaggSVAiOiAiMTAuMjU1LjUuMTU1IiwgIuWtlOS9jUpTT07mqpTlkI0iOiAiQjAwNUZFUDAwNDAuanNvbiIsICLkuqTmj5vlmahKU09O5qqU5ZCNIjogIkIwMDVGU1cwMTAyNTUwMDUxNTUuanNvbiIsICLlgpnoqLsiOiAi57ea6Imy5YKZ6Ki7OuiXje+8m+e3muiJsuWCmeiouzrnmb3vvJtwb3J0MTk65pyq5qiZ54GwIn1dPC9zY3JpcHQ+CjxzY3JpcHQ+CihmdW5jdGlvbiAoKSB7CiAgInVzZSBzdHJpY3QiOwoKICBjb25zdCBSRVFVSVJFRF9IRUFERVJTID0gWyLkvY3nva7nt6jomZ8iLCAi5a2U5L2NSlNPTuaqlOWQjSIsICLkuqTmj5vlmahKU09O5qqU5ZCNIl07CiAgbGV0IGN1cnJlbnRSb3dzID0gbnVsbDsgLy8gcmF3IHJvd3MgcGFyc2VkIGZyb20gZXhjZWwgb3IgZGVmYXVsdAogIGxldCBsYXN0UmVzdWx0ID0gbnVsbDsgIC8vIHsgZXBMaXN0LCBzd0xpc3QsIGFub21hbGllcywgYWxsRmlsZXM6IHtmaWxlbmFtZTogY29udGVudH0gfQoKICBjb25zdCBlbCA9IChpZCkgPT4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpOwoKICBmdW5jdGlvbiB0b2RheVN0cigpIHsKICAgIGNvbnN0IGQgPSBuZXcgRGF0ZSgpOwogICAgY29uc3QgbW0gPSBTdHJpbmcoZC5nZXRNb250aCgpICsgMSkucGFkU3RhcnQoMiwgIjAiKTsKICAgIGNvbnN0IGRkID0gU3RyaW5nKGQuZ2V0RGF0ZSgpKS5wYWRTdGFydCgyLCAiMCIpOwogICAgcmV0dXJuIGAke2QuZ2V0RnVsbFllYXIoKX0tJHttbX0tJHtkZH1gOwogIH0KCiAgLy8gLS0tLS0tLS0tLSBFeGNlbCBwYXJzaW5nIC0tLS0tLS0tLS0KICBmdW5jdGlvbiBsb2FkRGVmYXVsdFJvd3MoKSB7CiAgICBjb25zdCByYXcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgiZGVmYXVsdC1kYXRhIikudGV4dENvbnRlbnQ7CiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpOwogIH0KCiAgZnVuY3Rpb24gcGFyc2VXb3JrYm9vayhhcnJheUJ1ZmZlcikgewogICAgY29uc3Qgd2IgPSBYTFNYLnJlYWQoYXJyYXlCdWZmZXIsIHsgdHlwZTogImFycmF5IiB9KTsKICAgIGxldCByb3dzID0gW107CiAgICB3Yi5TaGVldE5hbWVzLmZvckVhY2goKG5hbWUpID0+IHsKICAgICAgY29uc3Qgd3MgPSB3Yi5TaGVldHNbbmFtZV07CiAgICAgIGNvbnN0IGpzb24gPSBYTFNYLnV0aWxzLnNoZWV0X3RvX2pzb24od3MsIHsgaGVhZGVyOiAxLCBkZWZ2YWw6IG51bGwgfSk7CiAgICAgIGlmICghanNvbi5sZW5ndGgpIHJldHVybjsKICAgICAgY29uc3QgaGVhZGVyID0ganNvblswXS5tYXAoKGgpID0+IChoID09IG51bGwgPyAiIiA6IFN0cmluZyhoKS50cmltKCkpKTsKICAgICAgY29uc3QgaGFzUmVxdWlyZWQgPSBSRVFVSVJFRF9IRUFERVJTLmV2ZXJ5KChoKSA9PiBoZWFkZXIuaW5jbHVkZXMoaCkpOwogICAgICBpZiAoIWhhc1JlcXVpcmVkKSByZXR1cm47CiAgICAgIGZvciAobGV0IHIgPSAxOyByIDwganNvbi5sZW5ndGg7IHIrKykgewogICAgICAgIGNvbnN0IHZhbHMgPSBqc29uW3JdOwogICAgICAgIGlmICh2YWxzID09IG51bGwpIGNvbnRpbnVlOwogICAgICAgIGNvbnN0IHJvd09iaiA9IHt9OwogICAgICAgIGhlYWRlci5mb3JFYWNoKChoLCBpKSA9PiAocm93T2JqW2hdID0gdmFsc1tpXSA9PT0gdW5kZWZpbmVkID8gbnVsbCA6IHZhbHNbaV0pKTsKICAgICAgICBpZiAocm93T2JqWyLkvY3nva7nt6jomZ8iXSA9PSBudWxsIHx8IHJvd09ialsi5L2N572u57eo6JmfIl0gPT09ICIiKSBjb250aW51ZTsKICAgICAgICByb3dzLnB1c2gocm93T2JqKTsKICAgICAgfQogICAgfSk7CiAgICByZXR1cm4gcm93czsKICB9CgogIC8vIC0tLS0tLS0tLS0gYW5vbWFseSBkZXRlY3Rpb24gKyByZXNvbHV0aW9uIChtaXJyb3JzIHB5dGhvbiBnZW5lcmF0b3IpIC0tLS0tLS0tLS0KICBmdW5jdGlvbiBwcm9jZXNzUm93cyhyb3dzKSB7CiAgICBjb25zdCBhbm9tYWxpZXMgPSBbXTsKCiAgICAvLyBncm91cCBieSBFUCBmaWxlbmFtZQogICAgY29uc3QgZXBHcm91cHMgPSB7fTsKICAgIHJvd3MuZm9yRWFjaCgocikgPT4gewogICAgICBjb25zdCBmID0gclsi5a2U5L2NSlNPTuaqlOWQjSJdOwogICAgICAoZXBHcm91cHNbZl0gPSBlcEdyb3Vwc1tmXSB8fCBbXSkucHVzaChyKTsKICAgIH0pOwoKICAgIE9iamVjdC5lbnRyaWVzKGVwR3JvdXBzKS5mb3JFYWNoKChbZXBGaWxlLCBncm91cF0pID0+IHsKICAgICAgaWYgKGdyb3VwLmxlbmd0aCA+IDEpIHsKICAgICAgICBjb25zdCBtYXBwaW5nID0ge307CiAgICAgICAgZ3JvdXAuZm9yRWFjaCgocikgPT4gewogICAgICAgICAgY29uc3QgcG9zID0gU3RyaW5nKHJbIuS9jee9rue3qOiZnyJdKTsKICAgICAgICAgIGNvbnN0IGRpZ2l0cyA9IChwb3MubWF0Y2goL1xkKy9nKSB8fCBbXSkuam9pbigiIik7CiAgICAgICAgICBjb25zdCBwcmVmaXggPSBlcEZpbGUucmVwbGFjZSgvXC5qc29uJC9pLCAiIik7CiAgICAgICAgICBjb25zdCBsZXR0ZXJzID0gcHJlZml4LnJlcGxhY2UoL1xkKyQvLCAiIik7CiAgICAgICAgICBsZXQgZXhwZWN0ZWQgPSBlcEZpbGU7CiAgICAgICAgICBpZiAoZGlnaXRzKSB7CiAgICAgICAgICAgIGV4cGVjdGVkID0gYCR7bGV0dGVyc30ke1N0cmluZyhwYXJzZUludChkaWdpdHMsIDEwKSkucGFkU3RhcnQoNCwgIjAiKX0uanNvbmA7CiAgICAgICAgICB9CiAgICAgICAgICByLl9lcF9maWxlX3Jlc29sdmVkID0gZXhwZWN0ZWQ7CiAgICAgICAgICBtYXBwaW5nW3Bvc10gPSBleHBlY3RlZDsKICAgICAgICB9KTsKICAgICAgICBhbm9tYWxpZXMucHVzaCh7CiAgICAgICAgICB0eXBlOiAi5a2U5L2NSlNPTuaqlOWQjemHjeikhyIsCiAgICAgICAgICBkZXRhaWw6IGDmqpTlkI0gJHtlcEZpbGV9IOWwjeaHieWIsOWkmuWAi+S9jee9rue3qOiZnyAoJHtncm91cC5tYXAoKGcpID0+IGdbIuS9jee9rue3qOiZnyJdKS5qb2luKCIsICIpfSnvvIzlt7Lkvp3lkIToh6rkvY3nva7nt6jomZ/ph43mlrDmjqjnrpflsIjlsazmqpTlkI3vvJoke0pTT04uc3RyaW5naWZ5KG1hcHBpbmcpfe+8jOiri+eiuuiqjeWOn+WniyBFeGNlbCDmmK/lkKbpnIDkuIDkvbXmm7TmraPjgIJgLAogICAgICAgIH0pOwogICAgICB9IGVsc2UgewogICAgICAgIGdyb3VwWzBdLl9lcF9maWxlX3Jlc29sdmVkID0gZXBGaWxlOwogICAgICB9CiAgICB9KTsKCiAgICAvLyBncm91cCBieSBzd2l0Y2ggSVAgLT4gbWFqb3JpdHkgZmlsZW5hbWUKICAgIGNvbnN0IGlwRmlsZXMgPSB7fTsKICAgIHJvd3MuZm9yRWFjaCgocikgPT4gewogICAgICBjb25zdCBpcCA9IHJbIuS6pOaPm+WZqCBJUCJdOwogICAgICBpZiAoIWlwIHx8IGlwID09PSAi5pyq5qiZ56S6IikgcmV0dXJuOwogICAgICBpcEZpbGVzW2lwXSA9IGlwRmlsZXNbaXBdIHx8IHt9OwogICAgICBjb25zdCBmID0gclsi5Lqk5o+b5ZmoSlNPTuaqlOWQjSJdOwogICAgICBpcEZpbGVzW2lwXVtmXSA9IChpcEZpbGVzW2lwXVtmXSB8fCAwKSArIDE7CiAgICB9KTsKICAgIGNvbnN0IGNhbm9uaWNhbFN3ID0ge307CiAgICBPYmplY3QuZW50cmllcyhpcEZpbGVzKS5mb3JFYWNoKChbaXAsIGNvdW50ZXJdKSA9PiB7CiAgICAgIGNvbnN0IGVudHJpZXMgPSBPYmplY3QuZW50cmllcyhjb3VudGVyKS5zb3J0KChhLCBiKSA9PiBiWzFdIC0gYVsxXSk7CiAgICAgIGNhbm9uaWNhbFN3W2lwXSA9IGVudHJpZXNbMF1bMF07CiAgICAgIGlmIChlbnRyaWVzLmxlbmd0aCA+IDEpIHsKICAgICAgICBhbm9tYWxpZXMucHVzaCh7CiAgICAgICAgICB0eXBlOiAi5Lqk5o+b5ZmoSVDlsI3mh4nlpJrlgIvmqpTlkI0iLAogICAgICAgICAgZGV0YWlsOiBgSVAgJHtpcH0g5bCN5oeJ5Yiw5LiN5ZCM5qqU5ZCNICR7SlNPTi5zdHJpbmdpZnkoT2JqZWN0LmZyb21FbnRyaWVzKGVudHJpZXMpKX3vvIzlt7LmjqHlpJrmlbjmsbrntZDmnpzjgIwke2VudHJpZXNbMF1bMF1944CN54K65rqW77yM5bCR5pW46ICF5bey5pa85YKZ6Ki75qiZ6Ki75Y6f5aeL5YC844CCYCwKICAgICAgICB9KTsKICAgICAgfQogICAgfSk7CgogICAgcm93cy5mb3JFYWNoKChyKSA9PiB7CiAgICAgIGNvbnN0IGlwID0gclsi5Lqk5o+b5ZmoIElQIl07CiAgICAgIGlmIChpcCAmJiBpcCAhPT0gIuacquaomeekuiIpIHsKICAgICAgICBjb25zdCByZXNvbHZlZCA9IGNhbm9uaWNhbFN3W2lwXTsKICAgICAgICBpZiAocmVzb2x2ZWQgIT09IHJbIuS6pOaPm+WZqEpTT07mqpTlkI0iXSkgci5fc3dfZmlsZV9vcmlnaW5hbCA9IHJbIuS6pOaPm+WZqEpTT07mqpTlkI0iXTsKICAgICAgICByLl9zd19maWxlX3Jlc29sdmVkID0gcmVzb2x2ZWQ7CiAgICAgIH0gZWxzZSB7CiAgICAgICAgci5fc3dfZmlsZV9yZXNvbHZlZCA9IG51bGw7CiAgICAgIH0KICAgIH0pOwoKICAgIHJldHVybiBhbm9tYWxpZXM7CiAgfQoKICBmdW5jdGlvbiBidWlsZENvcmVDb250ZW50cyhyb3dzKSB7CiAgICBjb25zdCBlcENvbnRlbnRzID0ge307IC8vIGZpbGVuYW1lIC0+IGNvcmUgb2JqZWN0CiAgICBjb25zdCBlcE1ldGEgPSBbXTsKICAgIHJvd3MuZm9yRWFjaCgocm93KSA9PiB7CiAgICAgIGNvbnN0IGVwRmlsZSA9IHJvdy5fZXBfZmlsZV9yZXNvbHZlZDsKICAgICAgbGV0IG5vdGUgPSByb3dbIuWCmeiouyJdIHx8ICIiOwogICAgICBpZiAocm93Ll9zd19maWxlX29yaWdpbmFsKSB7CiAgICAgICAgY29uc3QgZXh0cmEgPSBg77yI5Y6f5aeL5Lqk5o+b5ZmoSlNPTuaqlOWQjeiomOi8ieeCuiAke3Jvdy5fc3dfZmlsZV9vcmlnaW5hbH3vvIzlm6DoiIflkIxJUOWFtuS7luizh+aWmeS4jeS4gOiHtO+8jOW3suaOoeWkmuaVuOaxuuaUueeCuiAke3Jvdy5fc3dfZmlsZV9yZXNvbHZlZH3vvIlgOwogICAgICAgIG5vdGUgPSBub3RlID8gbm90ZSArICLvvJsiICsgZXh0cmEgOiBleHRyYTsKICAgICAgfQogICAgICBpZiAoZXBGaWxlICE9PSByb3dbIuWtlOS9jUpTT07mqpTlkI0iXSkgewogICAgICAgIGNvbnN0IGV4dHJhMiA9IGDvvIjljp/lp4vlrZTkvY1KU09O5qqU5ZCN54K6ICR7cm93WyLlrZTkvY1KU09O5qqU5ZCNIl1977yM5Zug6IiH5YW25LuW5L2N572u57eo6Jmf6YeN6KSH77yM5bey5L6d5ZG95ZCN6KaP5YmH6Kq/5pW077yJYDsKICAgICAgICBub3RlID0gbm90ZSA/IG5vdGUgKyAi77ybIiArIGV4dHJhMiA6IGV4dHJhMjsKICAgICAgfQogICAgICBjb25zdCBjb3JlID0gewogICAgICAgICLluo8iOiByb3dbIuW6jyJdID8/IG51bGwsCiAgICAgICAgIuS9jee9rue3qOiZnyI6IHJvd1si5L2N572u57eo6JmfIl0sCiAgICAgICAgIuS9jee9ruS7o+iZnyjmoLznt5opIjogcm93WyLkvY3nva7ku6PomZ8o5qC857eaKSJdID8/IG51bGwsCiAgICAgICAgIuaJgOWcqOWNgOWfnyI6IHJvd1si5omA5Zyo5Y2A5Z+fIl0gPz8gbnVsbCwKICAgICAgICAiUG9ydF/ol40iOiByb3dbIuiXjeiJsuWfoCJdID8/IG51bGwsCiAgICAgICAgIlBvcnRf55m9Ijogcm93WyLnmb3oibLln6AiXSA/PyBudWxsLAogICAgICAgICJQb3J0X+eBsCI6IHJvd1si54Gw6Imy5Z+gIl0gPz8gbnVsbCwKICAgICAgICAi5Lqk5o+b5ZmoX1N3aXRjaCBJUCI6IHJvd1si5Lqk5o+b5ZmoIElQIl0gPz8gbnVsbCwKICAgICAgICAi5Lqk5o+b5ZmoX1N3aXRjaOW6j+iZn+aqlCI6IHJvdy5fc3dfZmlsZV9yZXNvbHZlZCwKICAgICAgICAi5YKZ6Ki7Ijogbm90ZSB8fCBudWxsLAogICAgICB9OwogICAgICBlcENvbnRlbnRzW2VwRmlsZV0gPSBjb3JlOwogICAgICBlcE1ldGEucHVzaCh7IGZpbGU6IGVwRmlsZSwg5L2N572u57eo6JmfOiByb3dbIuS9jee9rue3qOiZnyJdLCDmiYDlnKjljYDln586IHJvd1si5omA5Zyo5Y2A5Z+fIl0gfSk7CiAgICB9KTsKCiAgICBjb25zdCBzd0dyb3VwcyA9IHt9OwogICAgcm93cy5mb3JFYWNoKChyb3cpID0+IHsKICAgICAgaWYgKCFyb3cuX3N3X2ZpbGVfcmVzb2x2ZWQpIHJldHVybjsKICAgICAgKHN3R3JvdXBzW3Jvdy5fc3dfZmlsZV9yZXNvbHZlZF0gPSBzd0dyb3Vwc1tyb3cuX3N3X2ZpbGVfcmVzb2x2ZWRdIHx8IFtdKS5wdXNoKHJvdyk7CiAgICB9KTsKICAgIGNvbnN0IHN3Q29udGVudHMgPSB7fTsKICAgIGNvbnN0IHN3TWV0YSA9IFtdOwogICAgT2JqZWN0LmVudHJpZXMoc3dHcm91cHMpLmZvckVhY2goKFtzd0ZpbGUsIGdyb3VwXSkgPT4gewogICAgICBjb25zdCBpcCA9IGdyb3VwWzBdWyLkuqTmj5vlmaggSVAiXTsKICAgICAgY29uc3QgYXJlYXNTZXQgPSBBcnJheS5mcm9tKG5ldyBTZXQoZ3JvdXAubWFwKChyKSA9PiByWyLmiYDlnKjljYDln58iXSkpKTsKICAgICAgY29uc3QgYXJlYSA9IGFyZWFzU2V0Lmxlbmd0aCA+IDEgPyBhcmVhc1NldCA6IGFyZWFzU2V0WzBdOwogICAgICBjb25zdCBsaXN0ID0gZ3JvdXAKICAgICAgICAuc2xpY2UoKQogICAgICAgIC5zb3J0KChhLCBiKSA9PiBTdHJpbmcoYVsi5L2N572u57eo6JmfIl0pLmxvY2FsZUNvbXBhcmUoU3RyaW5nKGJbIuS9jee9rue3qOiZnyJdKSwgInpoLUhhbnQtdS1rbi10cnVlIikpCiAgICAgICAgLm1hcCgocikgPT4gKHsKICAgICAgICAgICLluo8iOiByWyLluo8iXSA/PyBudWxsLAogICAgICAgICAgIuS9jee9rue3qOiZnyI6IHJbIuS9jee9rue3qOiZnyJdLAogICAgICAgICAgIuS9jee9ruS7o+iZnyjmoLznt5opIjogclsi5L2N572u5Luj6JmfKOagvOe3mikiXSA/PyBudWxsLAogICAgICAgICAgIuWwjeaHiee2sui3r+WtlOW6j+iZn+aqlCI6IHIuX2VwX2ZpbGVfcmVzb2x2ZWQsCiAgICAgICAgICAiUG9ydF/ol40iOiByWyLol43oibLln6AiXSA/PyBudWxsLAogICAgICAgICAgIlBvcnRf55m9Ijogclsi55m96Imy5Z+gIl0gPz8gbnVsbCwKICAgICAgICAgICJQb3J0X+eBsCI6IHJbIueBsOiJsuWfoCJdID8/IG51bGwsCiAgICAgICAgfSkpOwogICAgICBjb25zdCBjb3JlID0gewogICAgICAgICLkuqTmj5vlmahfU3dpdGNoIElQIjogaXAsCiAgICAgICAgIuS6pOaPm+WZqF9Td2l0Y2jluo/omZ/mqpQiOiBzd0ZpbGUsCiAgICAgICAgIuaJgOWcqOWNgOWfnyI6IGFyZWEsCiAgICAgICAgIuWwjeaHiee2sui3r+WtlOa4heWWriI6IGxpc3QsCiAgICAgIH07CiAgICAgIHN3Q29udGVudHNbc3dGaWxlXSA9IGNvcmU7CiAgICAgIHN3TWV0YS5wdXNoKHsgZmlsZTogc3dGaWxlLCBJUDogaXAsIOaJgOWcqOWNgOWfnzogYXJlYSwg5a2U5L2N5pW4OiBncm91cC5sZW5ndGggfSk7CiAgICB9KTsKCiAgICByZXR1cm4geyBlcENvbnRlbnRzLCBlcE1ldGEsIHN3Q29udGVudHMsIHN3TWV0YSB9OwogIH0KCiAgLy8gLS0tLS0tLS0tLSB2ZXJzaW9uaW5nIHZpYSB3aW5kb3cuc3RvcmFnZSAoc2hhcmVkKSAtLS0tLS0tLS0tCiAgZnVuY3Rpb24gY29yZUVxdWFsKGEsIGIpIHsKICAgIGNvbnN0IHN0cmlwID0gKG8pID0+IHsKICAgICAgY29uc3QgYyA9IE9iamVjdC5hc3NpZ24oe30sIG8pOwogICAgICBkZWxldGUgY1si54mI5pysIl07CiAgICAgIGRlbGV0ZSBjWyLkv67oqILntIDpjIQiXTsKICAgICAgcmV0dXJuIGM7CiAgICB9OwogICAgcmV0dXJuIEpTT04uc3RyaW5naWZ5KHN0cmlwKGEpKSA9PT0gSlNPTi5zdHJpbmdpZnkoc3RyaXAoYikpOwogIH0KCiAgYXN5bmMgZnVuY3Rpb24gd3JpdGVWZXJzaW9uZWQoZmlsZW5hbWUsIGNvcmUpIHsKICAgIGxldCBleGlzdGluZyA9IG51bGw7CiAgICB0cnkgewogICAgICBjb25zdCByZXMgPSBhd2FpdCB3aW5kb3cuc3RvcmFnZS5nZXQoZmlsZW5hbWUsIHRydWUpOwogICAgICBpZiAocmVzICYmIHJlcy52YWx1ZSkgZXhpc3RpbmcgPSBKU09OLnBhcnNlKHJlcy52YWx1ZSk7CiAgICB9IGNhdGNoIChlKSB7CiAgICAgIGV4aXN0aW5nID0gbnVsbDsKICAgIH0KICAgIGxldCBjb250ZW50LCBzdGF0dXM7CiAgICBpZiAoIWV4aXN0aW5nKSB7CiAgICAgIGNvbnRlbnQgPSBPYmplY3QuYXNzaWduKHt9LCBjb3JlLCB7CiAgICAgICAgIueJiOacrCI6ICIxLjAiLAogICAgICAgICLkv67oqILntIDpjIQiOiBbeyAi54mI5pysIjogIjEuMCIsICLml6XmnJ8iOiB0b2RheVN0cigpLCAi6Kqq5piOIjogIuWIneeJiOW7uueri++8iOmAj+mBjiBIVE1MIEpTT04g55Si55Sf5Zmo5bu656uL77yJIiB9XSwKICAgICAgfSk7CiAgICAgIHN0YXR1cyA9ICJuZXciOwogICAgfSBlbHNlIGlmIChjb3JlRXF1YWwoZXhpc3RpbmcsIGNvcmUpKSB7CiAgICAgIGNvbnRlbnQgPSBPYmplY3QuYXNzaWduKHt9LCBjb3JlLCB7CiAgICAgICAgIueJiOacrCI6IGV4aXN0aW5nWyLniYjmnKwiXSB8fCAiMS4wIiwKICAgICAgICAi5L+u6KiC57SA6YyEIjogZXhpc3RpbmdbIuS/ruiogue0gOmMhCJdIHx8IFtdLAogICAgICB9KTsKICAgICAgc3RhdHVzID0gInVuY2hhbmdlZCI7CiAgICB9IGVsc2UgewogICAgICBjb25zdCBvbGRWZXIgPSBleGlzdGluZ1si54mI5pysIl0gfHwgIjEuMCI7CiAgICAgIGxldCBuZXdWZXI7CiAgICAgIGNvbnN0IHBhcnRzID0gU3RyaW5nKG9sZFZlcikuc3BsaXQoIi4iKTsKICAgICAgaWYgKHBhcnRzLmxlbmd0aCA9PT0gMiAmJiAhaXNOYU4ocGFyc2VJbnQocGFydHNbMV0sIDEwKSkpIHsKICAgICAgICBuZXdWZXIgPSBgJHtwYXJ0c1swXX0uJHtwYXJzZUludChwYXJ0c1sxXSwgMTApICsgMX1gOwogICAgICB9IGVsc2UgewogICAgICAgIG5ld1ZlciA9IG9sZFZlciArICIuMSI7CiAgICAgIH0KICAgICAgY29udGVudCA9IE9iamVjdC5hc3NpZ24oe30sIGNvcmUsIHsKICAgICAgICAi54mI5pysIjogbmV3VmVyLAogICAgICAgICLkv67oqILntIDpjIQiOiAoZXhpc3RpbmdbIuS/ruiogue0gOmMhCJdIHx8IFtdKS5jb25jYXQoWwogICAgICAgICAgeyAi54mI5pysIjogbmV3VmVyLCAi5pel5pyfIjogdG9kYXlTdHIoKSwgIuiqquaYjiI6ICLos4fmlpnmm7TmlrDvvIjpgI/pgY4gSFRNTCBKU09OIOeUoueUn+WZqOmHjeaWsOeUoueUn++8iSIgfSwKICAgICAgICBdKSwKICAgICAgfSk7CiAgICAgIHN0YXR1cyA9ICJ1cGRhdGVkIjsKICAgIH0KICAgIHRyeSB7CiAgICAgIGF3YWl0IHdpbmRvdy5zdG9yYWdlLnNldChmaWxlbmFtZSwgSlNPTi5zdHJpbmdpZnkoY29udGVudCksIHRydWUpOwogICAgfSBjYXRjaCAoZSkgewogICAgICBjb25zb2xlLmVycm9yKCJzdG9yYWdlIHNldCBmYWlsZWQgZm9yIiwgZmlsZW5hbWUsIGUpOwogICAgfQogICAgcmV0dXJuIHsgY29udGVudCwgc3RhdHVzIH07CiAgfQoKICBhc3luYyBmdW5jdGlvbiBydW5CYXRjaGVkKGl0ZW1zLCB3b3JrZXIsIGNvbmN1cnJlbmN5ID0gOCkgewogICAgY29uc3QgcmVzdWx0cyA9IG5ldyBBcnJheShpdGVtcy5sZW5ndGgpOwogICAgbGV0IGlkeCA9IDA7CiAgICBhc3luYyBmdW5jdGlvbiBuZXh0KCkgewogICAgICB3aGlsZSAoaWR4IDwgaXRlbXMubGVuZ3RoKSB7CiAgICAgICAgY29uc3QgaSA9IGlkeCsrOwogICAgICAgIHJlc3VsdHNbaV0gPSBhd2FpdCB3b3JrZXIoaXRlbXNbaV0sIGkpOwogICAgICB9CiAgICB9CiAgICBhd2FpdCBQcm9taXNlLmFsbChBcnJheS5mcm9tKHsgbGVuZ3RoOiBjb25jdXJyZW5jeSB9LCBuZXh0KSk7CiAgICByZXR1cm4gcmVzdWx0czsKICB9CgogIC8vIC0tLS0tLS0tLS0gVUkgcmVuZGVyaW5nIC0tLS0tLS0tLS0KICBmdW5jdGlvbiBzdGF0dXNCYWRnZShzdGF0dXMpIHsKICAgIGNvbnN0IG1hcCA9IHsgbmV3OiBbIm5ldyIsICLmlrDlop4iXSwgdXBkYXRlZDogWyJ1cGRhdGVkIiwgIueJiOacrOabtOaWsCJdLCB1bmNoYW5nZWQ6IFsidW5jaGFuZ2VkIiwgIuacquiuiuabtCJdIH07CiAgICBjb25zdCBbY2xzLCBsYWJlbF0gPSBtYXBbc3RhdHVzXSB8fCBbInVuY2hhbmdlZCIsICItIl07CiAgICByZXR1cm4gYDxzcGFuIGNsYXNzPSJiYWRnZSAke2Nsc30iPiR7bGFiZWx9PC9zcGFuPmA7CiAgfQoKICBmdW5jdGlvbiByZW5kZXJSZXN1bHRzKHJlc3VsdCkgewogICAgbGFzdFJlc3VsdCA9IHJlc3VsdDsKICAgIGVsKCJlbXB0eVN0YXRlIikuc3R5bGUuZGlzcGxheSA9ICJub25lIjsKICAgIGVsKCJzdGF0c1JvdyIpLnN0eWxlLmRpc3BsYXkgPSAiZmxleCI7CgogICAgY29uc3QgYWxsU3RhdHVzZXMgPSByZXN1bHQuZXBSb3dzLm1hcCgocikgPT4gci5zdGF0dXMpLmNvbmNhdChyZXN1bHQuc3dSb3dzLm1hcCgocikgPT4gci5zdGF0dXMpKTsKICAgIGVsKCJzdGF0VG90YWwiKS50ZXh0Q29udGVudCA9IGFsbFN0YXR1c2VzLmxlbmd0aDsKICAgIGVsKCJzdGF0TmV3IikudGV4dENvbnRlbnQgPSBhbGxTdGF0dXNlcy5maWx0ZXIoKHMpID0+IHMgPT09ICJuZXciKS5sZW5ndGg7CiAgICBlbCgic3RhdFVwZGF0ZWQiKS50ZXh0Q29udGVudCA9IGFsbFN0YXR1c2VzLmZpbHRlcigocykgPT4gcyA9PT0gInVwZGF0ZWQiKS5sZW5ndGg7CiAgICBlbCgic3RhdFVuY2hhbmdlZCIpLnRleHRDb250ZW50ID0gYWxsU3RhdHVzZXMuZmlsdGVyKChzKSA9PiBzID09PSAidW5jaGFuZ2VkIikubGVuZ3RoOwogICAgZWwoInN0YXRBbm9tYWx5IikudGV4dENvbnRlbnQgPSByZXN1bHQuYW5vbWFsaWVzLmxlbmd0aDsKCiAgICAvLyBhbm9tYWxpZXMKICAgIGNvbnN0IGFub21hbHlQYW5lbCA9IGVsKCJhbm9tYWx5UGFuZWwiKTsKICAgIGNvbnN0IGFub21hbHlCb2R5ID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcigiI2Fub21hbHlUYWJsZSB0Ym9keSIpOwogICAgYW5vbWFseUJvZHkuaW5uZXJIVE1MID0gIiI7CiAgICBpZiAocmVzdWx0LmFub21hbGllcy5sZW5ndGgpIHsKICAgICAgYW5vbWFseVBhbmVsLnN0eWxlLmRpc3BsYXkgPSAiYmxvY2siOwogICAgICByZXN1bHQuYW5vbWFsaWVzLmZvckVhY2goKGEpID0+IHsKICAgICAgICBjb25zdCB0ciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoInRyIik7CiAgICAgICAgdHIuY2xhc3NOYW1lID0gImFub21hbHktcm93IjsKICAgICAgICB0ci5pbm5lckhUTUwgPSBgPHRkIGNsYXNzPSJsZWZ0Ij4ke2EudHlwZX08L3RkPjx0ZCBjbGFzcz0ibGVmdCI+JHthLmRldGFpbH08L3RkPmA7CiAgICAgICAgYW5vbWFseUJvZHkuYXBwZW5kQ2hpbGQodHIpOwogICAgICB9KTsKICAgIH0gZWxzZSB7CiAgICAgIGFub21hbHlQYW5lbC5zdHlsZS5kaXNwbGF5ID0gIm5vbmUiOwogICAgfQoKICAgIC8vIEVQIHRhYmxlCiAgICBlbCgiZXBQYW5lbCIpLnN0eWxlLmRpc3BsYXkgPSAiYmxvY2siOwogICAgZWwoImVwQ291bnQiKS50ZXh0Q29udGVudCA9IGDlhbEgJHtyZXN1bHQuZXBSb3dzLmxlbmd0aH0g562GYDsKICAgIGNvbnN0IGVwQm9keSA9IGVsKCJlcEJvZHkiKTsKICAgIGVwQm9keS5pbm5lckhUTUwgPSAiIjsKICAgIHJlc3VsdC5lcFJvd3MKICAgICAgLnNsaWNlKCkKICAgICAgLnNvcnQoKGEsIGIpID0+IChhLmFyZWEgKyBTdHJpbmcoYS5wb3MpKS5sb2NhbGVDb21wYXJlKGIuYXJlYSArIFN0cmluZyhiLnBvcyksICJ6aC1IYW50LXUta24tdHJ1ZSIpKQogICAgICAuZm9yRWFjaCgocikgPT4gewogICAgICAgIGNvbnN0IHRyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgidHIiKTsKICAgICAgICB0ci5pbm5lckhUTUwgPSBgCiAgICAgICAgICA8dGQ+JHtyLmFyZWEgPz8gIi0ifTwvdGQ+CiAgICAgICAgICA8dGQ+JHtyLnBvc308L3RkPgogICAgICAgICAgPHRkIGNsYXNzPSJsZWZ0Ij48Y29kZT4ke3IuZmlsZX08L2NvZGU+PC90ZD4KICAgICAgICAgIDx0ZD4ke3IuY29udGVudFsi54mI5pysIl19PC90ZD4KICAgICAgICAgIDx0ZD4ke3N0YXR1c0JhZGdlKHIuc3RhdHVzKX08L3RkPgogICAgICAgICAgPHRkPjxhIGNsYXNzPSJwcmV2aWV3LWxpbmsiIGRhdGEtZmlsZT0iJHtyLmZpbGV9IiBkYXRhLWtpbmQ9ImVwIj7mqqLoppY8L2E+PC90ZD4KICAgICAgICBgOwogICAgICAgIGVwQm9keS5hcHBlbmRDaGlsZCh0cik7CiAgICAgIH0pOwoKICAgIC8vIFNXIHRhYmxlCiAgICBlbCgic3dQYW5lbCIpLnN0eWxlLmRpc3BsYXkgPSAiYmxvY2siOwogICAgZWwoInN3Q291bnQiKS50ZXh0Q29udGVudCA9IGDlhbEgJHtyZXN1bHQuc3dSb3dzLmxlbmd0aH0g562GYDsKICAgIGNvbnN0IHN3Qm9keSA9IGVsKCJzd0JvZHkiKTsKICAgIHN3Qm9keS5pbm5lckhUTUwgPSAiIjsKICAgIHJlc3VsdC5zd1Jvd3MKICAgICAgLnNsaWNlKCkKICAgICAgLnNvcnQoKGEsIGIpID0+IChTdHJpbmcoYS5hcmVhKSArIGEuaXApLmxvY2FsZUNvbXBhcmUoU3RyaW5nKGIuYXJlYSkgKyBiLmlwKSkKICAgICAgLmZvckVhY2goKHIpID0+IHsKICAgICAgICBjb25zdCB0ciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoInRyIik7CiAgICAgICAgdHIuaW5uZXJIVE1MID0gYAogICAgICAgICAgPHRkPiR7QXJyYXkuaXNBcnJheShyLmFyZWEpID8gci5hcmVhLmpvaW4oIiwiKSA6IHIuYXJlYSA/PyAiLSJ9PC90ZD4KICAgICAgICAgIDx0ZD4ke3IuaXB9PC90ZD4KICAgICAgICAgIDx0ZCBjbGFzcz0ibGVmdCI+PGNvZGU+JHtyLmZpbGV9PC9jb2RlPjwvdGQ+CiAgICAgICAgICA8dGQ+JHtyLnBvcnRDb3VudH08L3RkPgogICAgICAgICAgPHRkPiR7ci5jb250ZW50WyLniYjmnKwiXX08L3RkPgogICAgICAgICAgPHRkPiR7c3RhdHVzQmFkZ2Uoci5zdGF0dXMpfTwvdGQ+CiAgICAgICAgICA8dGQ+PGEgY2xhc3M9InByZXZpZXctbGluayIgZGF0YS1maWxlPSIke3IuZmlsZX0iIGRhdGEta2luZD0ic3ciPuaqouimljwvYT48L3RkPgogICAgICAgIGA7CiAgICAgICAgc3dCb2R5LmFwcGVuZENoaWxkKHRyKTsKICAgICAgfSk7CgogICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgiLnByZXZpZXctbGluayIpLmZvckVhY2goKGEpID0+IHsKICAgICAgYS5hZGRFdmVudExpc3RlbmVyKCJjbGljayIsICgpID0+IHsKICAgICAgICBjb25zdCBmaWxlID0gYS5nZXRBdHRyaWJ1dGUoImRhdGEtZmlsZSIpOwogICAgICAgIGNvbnN0IGtpbmQgPSBhLmdldEF0dHJpYnV0ZSgiZGF0YS1raW5kIik7CiAgICAgICAgY29uc3Qgc3JjID0ga2luZCA9PT0gImVwIiA/IHJlc3VsdC5lcEZpbGVzW2ZpbGVdIDogcmVzdWx0LnN3RmlsZXNbZmlsZV07CiAgICAgICAgZWwoIm1vZGFsVGl0bGUiKS50ZXh0Q29udGVudCA9IGZpbGU7CiAgICAgICAgZWwoIm1vZGFsQ29udGVudCIpLnRleHRDb250ZW50ID0gSlNPTi5zdHJpbmdpZnkoc3JjLCBudWxsLCAyKTsKICAgICAgICBlbCgibW9kYWxCZyIpLnN0eWxlLmRpc3BsYXkgPSAiZmxleCI7CiAgICAgIH0pOwogICAgfSk7CgogICAgZWwoImJ0bkRvd25sb2FkWmlwIikuZGlzYWJsZWQgPSBmYWxzZTsKICAgIGVsKCJidG5Eb3dubG9hZE1hbmlmZXN0IikuZGlzYWJsZWQgPSBmYWxzZTsKICB9CgogIGFzeW5jIGZ1bmN0aW9uIGhhbmRsZUdlbmVyYXRlKCkgewogICAgY29uc3Qgcm93cyA9IGN1cnJlbnRSb3dzIHx8IGxvYWREZWZhdWx0Um93cygpOwogICAgY29uc3QgYnRuID0gZWwoImJ0bkdlbmVyYXRlIik7CiAgICBidG4uZGlzYWJsZWQgPSB0cnVlOwogICAgYnRuLnRleHRDb250ZW50ID0gIueUoueUn+S4rS4uLiI7CgogICAgY29uc3QgYW5vbWFsaWVzID0gcHJvY2Vzc1Jvd3Mocm93cyk7CiAgICBjb25zdCB7IGVwQ29udGVudHMsIGVwTWV0YSwgc3dDb250ZW50cywgc3dNZXRhIH0gPSBidWlsZENvcmVDb250ZW50cyhyb3dzKTsKCiAgICBjb25zdCBlcEZpbGVzID0ge307CiAgICBjb25zdCBlcFJvd3MgPSBhd2FpdCBydW5CYXRjaGVkKE9iamVjdC5rZXlzKGVwQ29udGVudHMpLCBhc3luYyAoZmlsZSkgPT4gewogICAgICBjb25zdCB7IGNvbnRlbnQsIHN0YXR1cyB9ID0gYXdhaXQgd3JpdGVWZXJzaW9uZWQoZmlsZSwgZXBDb250ZW50c1tmaWxlXSk7CiAgICAgIGVwRmlsZXNbZmlsZV0gPSBjb250ZW50OwogICAgICBjb25zdCBtZXRhID0gZXBNZXRhLmZpbmQoKG0pID0+IG0uZmlsZSA9PT0gZmlsZSkgfHwge307CiAgICAgIHJldHVybiB7IGZpbGUsIHBvczogbWV0YS7kvY3nva7nt6jomZ8sIGFyZWE6IG1ldGEu5omA5Zyo5Y2A5Z+fLCBjb250ZW50LCBzdGF0dXMgfTsKICAgIH0pOwoKICAgIGNvbnN0IHN3RmlsZXMgPSB7fTsKICAgIGNvbnN0IHN3Um93cyA9IGF3YWl0IHJ1bkJhdGNoZWQoT2JqZWN0LmtleXMoc3dDb250ZW50cyksIGFzeW5jIChmaWxlKSA9PiB7CiAgICAgIGNvbnN0IHsgY29udGVudCwgc3RhdHVzIH0gPSBhd2FpdCB3cml0ZVZlcnNpb25lZChmaWxlLCBzd0NvbnRlbnRzW2ZpbGVdKTsKICAgICAgc3dGaWxlc1tmaWxlXSA9IGNvbnRlbnQ7CiAgICAgIGNvbnN0IG1ldGEgPSBzd01ldGEuZmluZCgobSkgPT4gbS5maWxlID09PSBmaWxlKSB8fCB7fTsKICAgICAgcmV0dXJuIHsgZmlsZSwgaXA6IG1ldGEuSVAsIGFyZWE6IG1ldGEu5omA5Zyo5Y2A5Z+fLCBwb3J0Q291bnQ6IG1ldGEu5a2U5L2N5pW4LCBjb250ZW50LCBzdGF0dXMgfTsKICAgIH0pOwoKICAgIHJlbmRlclJlc3VsdHMoeyBlcFJvd3MsIHN3Um93cywgYW5vbWFsaWVzLCBlcEZpbGVzLCBzd0ZpbGVzIH0pOwoKICAgIGJ0bi5kaXNhYmxlZCA9IGZhbHNlOwogICAgYnRuLnRleHRDb250ZW50ID0gIueUoueUnyAvIOabtOaWsCBKU09OIjsKICB9CgogIGFzeW5jIGZ1bmN0aW9uIGhhbmRsZURvd25sb2FkWmlwKCkgewogICAgaWYgKCFsYXN0UmVzdWx0KSByZXR1cm47CiAgICBjb25zdCB6aXAgPSBuZXcgSlNaaXAoKTsKICAgIGNvbnN0IGZvbGRlciA9IHppcC5mb2xkZXIoImpzb24iKTsKICAgIE9iamVjdC5lbnRyaWVzKGxhc3RSZXN1bHQuZXBGaWxlcykuZm9yRWFjaCgoW25hbWUsIGNvbnRlbnRdKSA9PiB7CiAgICAgIGZvbGRlci5maWxlKG5hbWUsIEpTT04uc3RyaW5naWZ5KGNvbnRlbnQsIG51bGwsIDIpKTsKICAgIH0pOwogICAgT2JqZWN0LmVudHJpZXMobGFzdFJlc3VsdC5zd0ZpbGVzKS5mb3JFYWNoKChbbmFtZSwgY29udGVudF0pID0+IHsKICAgICAgZm9sZGVyLmZpbGUobmFtZSwgSlNPTi5zdHJpbmdpZnkoY29udGVudCwgbnVsbCwgMikpOwogICAgfSk7CiAgICBpZiAobGFzdFJlc3VsdC5hbm9tYWxpZXMubGVuZ3RoKSB7CiAgICAgIHppcC5maWxlKCJhbm9tYWxpZXNfcmVwb3J0Lmpzb24iLCBKU09OLnN0cmluZ2lmeShsYXN0UmVzdWx0LmFub21hbGllcywgbnVsbCwgMikpOwogICAgfQogICAgY29uc3QgYmxvYiA9IGF3YWl0IHppcC5nZW5lcmF0ZUFzeW5jKHsgdHlwZTogImJsb2IiIH0pOwogICAgY29uc3QgdXJsID0gVVJMLmNyZWF0ZU9iamVjdFVSTChibG9iKTsKICAgIGNvbnN0IGEgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCJhIik7CiAgICBhLmhyZWYgPSB1cmw7CiAgICBhLmRvd25sb2FkID0gYOW8sembu+e2sui3r+WtlOS6pOaPm+WZqEpTT05fJHt0b2RheVN0cigpfS56aXBgOwogICAgYS5jbGljaygpOwogICAgVVJMLnJldm9rZU9iamVjdFVSTCh1cmwpOwogIH0KCiAgZnVuY3Rpb24gaGFuZGxlRG93bmxvYWRNYW5pZmVzdCgpIHsKICAgIGlmICghbGFzdFJlc3VsdCkgcmV0dXJuOwogICAgY29uc3QgbWFuaWZlc3QgPSB7CiAgICAgICLnlKLnlJ/ml6XmnJ8iOiB0b2RheVN0cigpLAogICAgICAi5a2U5L2NSlNPTuaVuOmHjyI6IGxhc3RSZXN1bHQuZXBSb3dzLmxlbmd0aCwKICAgICAgIuS6pOaPm+WZqEpTT07mlbjph48iOiBsYXN0UmVzdWx0LnN3Um93cy5sZW5ndGgsCiAgICAgICLlrZTkvY3muIXllq4iOiBsYXN0UmVzdWx0LmVwUm93cy5tYXAoKHIpID0+ICh7IOS9jee9rue3qOiZnzogci5wb3MsIOaJgOWcqOWNgOWfnzogci5hcmVhLCDmqpTlkI06IHIuZmlsZSwg54mI5pysOiByLmNvbnRlbnRbIueJiOacrCJdLCDni4DmhYs6IHIuc3RhdHVzIH0pKSwKICAgICAgIuS6pOaPm+WZqOa4heWWriI6IGxhc3RSZXN1bHQuc3dSb3dzLm1hcCgocikgPT4gKHsgSVA6IHIuaXAsIOaJgOWcqOWNgOWfnzogci5hcmVhLCDmqpTlkI06IHIuZmlsZSwg5a2U5L2N5pW4OiByLnBvcnRDb3VudCwg54mI5pysOiByLmNvbnRlbnRbIueJiOacrCJdLCDni4DmhYs6IHIuc3RhdHVzIH0pKSwKICAgICAgIueVsOW4uOmgheebriI6IGxhc3RSZXN1bHQuYW5vbWFsaWVzLAogICAgfTsKICAgIGNvbnN0IGJsb2IgPSBuZXcgQmxvYihbSlNPTi5zdHJpbmdpZnkobWFuaWZlc3QsIG51bGwsIDIpXSwgeyB0eXBlOiAiYXBwbGljYXRpb24vanNvbiIgfSk7CiAgICBjb25zdCB1cmwgPSBVUkwuY3JlYXRlT2JqZWN0VVJMKGJsb2IpOwogICAgY29uc3QgYSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoImEiKTsKICAgIGEuaHJlZiA9IHVybDsKICAgIGEuZG93bmxvYWQgPSBgbWFuaWZlc3RfJHt0b2RheVN0cigpfS5qc29uYDsKICAgIGEuY2xpY2soKTsKICAgIFVSTC5yZXZva2VPYmplY3RVUkwodXJsKTsKICB9CgogIGVsKCJmaWxlSW5wdXQiKS5hZGRFdmVudExpc3RlbmVyKCJjaGFuZ2UiLCAoZSkgPT4gewogICAgY29uc3QgZmlsZSA9IGUudGFyZ2V0LmZpbGVzWzBdOwogICAgaWYgKCFmaWxlKSByZXR1cm47CiAgICBjb25zdCByZWFkZXIgPSBuZXcgRmlsZVJlYWRlcigpOwogICAgcmVhZGVyLm9ubG9hZCA9IChldikgPT4gewogICAgICB0cnkgewogICAgICAgIGN1cnJlbnRSb3dzID0gcGFyc2VXb3JrYm9vayhldi50YXJnZXQucmVzdWx0KTsKICAgICAgICBpZiAoIWN1cnJlbnRSb3dzLmxlbmd0aCkgewogICAgICAgICAgYWxlcnQoIuWcqOatpCBFeGNlbCDmqpTkuK3mib7kuI3liLDnrKblkIjmrITkvY3moLzlvI/nmoTos4fmlpnliJfvvIjpnIDlkKvvvJrkvY3nva7nt6jomZ/jgIHlrZTkvY1KU09O5qqU5ZCN44CB5Lqk5o+b5ZmoSlNPTuaqlOWQjSDnrYnmrITkvY3vvInjgIIiKTsKICAgICAgICAgIGN1cnJlbnRSb3dzID0gbnVsbDsKICAgICAgICAgIHJldHVybjsKICAgICAgICB9CiAgICAgICAgZWwoImZpbGVOYW1lIikudGV4dENvbnRlbnQgPSBg5bey6LyJ5YWl77yaJHtmaWxlLm5hbWV977yI5YWxICR7Y3VycmVudFJvd3MubGVuZ3RofSDnrYbos4fmlpnliJfvvIlgOwogICAgICB9IGNhdGNoIChlcnIpIHsKICAgICAgICBhbGVydCgi6K6A5Y+WIEV4Y2VsIOaqlOWkseaVl++8miIgKyBlcnIubWVzc2FnZSk7CiAgICAgIH0KICAgIH07CiAgICByZWFkZXIucmVhZEFzQXJyYXlCdWZmZXIoZmlsZSk7CiAgfSk7CgogIGVsKCJidG5HZW5lcmF0ZSIpLmFkZEV2ZW50TGlzdGVuZXIoImNsaWNrIiwgaGFuZGxlR2VuZXJhdGUpOwogIGVsKCJidG5Eb3dubG9hZFppcCIpLmFkZEV2ZW50TGlzdGVuZXIoImNsaWNrIiwgaGFuZGxlRG93bmxvYWRaaXApOwogIGVsKCJidG5Eb3dubG9hZE1hbmlmZXN0IikuYWRkRXZlbnRMaXN0ZW5lcigiY2xpY2siLCBoYW5kbGVEb3dubG9hZE1hbmlmZXN0KTsKICBlbCgibW9kYWxDbG9zZSIpLmFkZEV2ZW50TGlzdGVuZXIoImNsaWNrIiwgKCkgPT4gKGVsKCJtb2RhbEJnIikuc3R5bGUuZGlzcGxheSA9ICJub25lIikpOwogIGVsKCJtb2RhbEJnIikuYWRkRXZlbnRMaXN0ZW5lcigiY2xpY2siLCAoZSkgPT4gewogICAgaWYgKGUudGFyZ2V0LmlkID09PSAibW9kYWxCZyIpIGVsKCJtb2RhbEJnIikuc3R5bGUuZGlzcGxheSA9ICJub25lIjsKICB9KTsKfSkoKTsKCjwvc2NyaXB0Pgo8L2JvZHk+CjwvaHRtbD4K";

const CAT_EP = "EP(網路孔位)";
const CAT_SW = "Switch(交換器)";

const CAT_COLOR = { };
CAT_COLOR[CAT_EP] = "#35608a";
CAT_COLOR[CAT_SW] = "#4f7d5c";

function buildDataset(EP_ITEMS, SW_ITEMS, MANIFEST_META) {
  const areasSet = new Set();
  EP_ITEMS.forEach((e) => { if (e.area) areasSet.add(e.area); });
  SW_ITEMS.forEach((s) => {
    if (Array.isArray(s.area)) s.area.forEach((a) => areasSet.add(a));
    else if (s.area) areasSet.add(s.area);
  });
  const areas = Array.from(areasSet).sort();

  const epByArea = {};
  EP_ITEMS.forEach((e) => {
    const a = e.area || "未標示";
    epByArea[a] = (epByArea[a] || 0) + 1;
  });

  return {
    summary: {
      totalEP: EP_ITEMS.length,
      totalSW: SW_ITEMS.length,
      manifestVersion: MANIFEST_META.version,
      generatedDate: MANIFEST_META.generatedDate,
    },
    categories: [CAT_EP, CAT_SW],
    areas,
    epByArea,
  };
}

function computeAnomalies(EP_ITEMS, SW_ITEMS) {
  const anomalies = [];
  const swByFile = new Map(SW_ITEMS.map((s) => [s.file, s]));
  const epByFile = new Map(EP_ITEMS.map((e) => [e.file, e]));

  EP_ITEMS.forEach((e) => {
    if (!e.switchFile || e.switchFile === "無" || e.switchIp === "未標示" || e.switchIp == null) {
      anomalies.push({
        type: "孔位無對應交換器",
        detail: e.file + "（" + (e.area || "—") + " / 位置 " + e.pos + "）目前無對應交換器資訊，建議至現場確認接線。",
      });
    } else if (!swByFile.has(e.switchFile)) {
      anomalies.push({
        type: "孔位對應交換器檔案不存在",
        detail: e.file + " 記載對應交換器檔名為 " + e.switchFile + "，但目前資料集中找不到此交換器 JSON 檔。",
      });
    }
  });

  SW_ITEMS.forEach((s) => {
    const portUsage = new Map();
    (s.connectedEP || []).forEach((c) => {
      const epFile = c["對應網路孔序號檔"];
      if (epFile && !epByFile.has(epFile)) {
        anomalies.push({
          type: "交換器對應孔位檔案不存在",
          detail: s.file + "（" + s.ip + "）記載對應孔位檔名 " + epFile + "，但目前資料集中找不到此孔位 JSON 檔。",
        });
      }
      ["Port_藍", "Port_白", "Port_灰"].forEach((colorKey) => {
        const p = c[colorKey];
        if (p === null || p === undefined || p === "") return;
        const key = colorKey + ":" + p;
        if (!portUsage.has(key)) portUsage.set(key, []);
        portUsage.get(key).push(c["位置編號"]);
      });
    });
    portUsage.forEach((posList, key) => {
      if (posList.length > 1) {
        anomalies.push({
          type: "交換器埠號重複使用",
          detail: s.file + "（" + s.ip + "）的 " + key + " 同時被位置 " + posList.join("、") + " 使用，請現場確認實際接線。",
        });
      }
    });
  });

  return anomalies;
}

const tab = ref("dashboard");
// 資料改成響應式：可由「從資料庫載入」整批替換，所有統計與查核會自動重算
const epItems = ref(EP_ITEMS.slice());
const swItems = ref(SW_ITEMS.slice());
const pendingReview = ref(PENDING_REVIEW.slice());
const dataset = reactive(buildDataset(EP_ITEMS, SW_ITEMS, MANIFEST_META));
const anomalies = computed(() => computeAnomalies(epItems.value, swItems.value));
const generatorSrc = "data:text/html;base64," + GENERATOR_B64;

const areas = computed(() => dataset.areas);
const epByArea = computed(() => dataset.epByArea);

const anomalyCounts = computed(() => {
  const c = {};
  anomalies.value.forEach((a) => { c[a.type] = (c[a.type] || 0) + 1; });
  return c;
});

const swRanking = computed(() => {
  return swItems.value.slice().sort((a, b) => b.portCount - a.portCount).slice(0, 30);
});

const epItemsSorted = computed(() => {
  return epItems.value.slice().sort((a, b) => {
    const areaCmp = String(a.area || "").localeCompare(String(b.area || ""));
    if (areaCmp !== 0) return areaCmp;
    return String(a.pos).localeCompare(String(b.pos), "zh-Hant-u-kn-true");
  });
});

function catColor(c) { return CAT_COLOR[c] || "#93a4b1"; }
function areaLabel(a) { return Array.isArray(a) ? a.join("、") : (a || "—"); }

// ---------- groups tab ----------
const groupSearch = ref("");
const groupAreaFilter = ref("");
const groupCategoryFilter = ref("");
const expanded = reactive(new Set());
function toggleExpand(key) {
  if (expanded.has(key)) expanded.delete(key);
  else expanded.add(key);
}

const groupedItems = computed(() => {
  const q = groupSearch.value.trim().toLowerCase();
  const areaF = groupAreaFilter.value;
  function matchEp(e) {
    if (areaF && e.area !== areaF) return false;
    if (!q) return true;
    const hay = [e.file, e.pos, e.posCode, e.switchIp, e.switchFile, e.area].join(" ").toLowerCase();
    return hay.includes(q);
  }
  function matchSw(s) {
    if (areaF) {
      const a = s.area;
      const areaMatch = Array.isArray(a) ? a.includes(areaF) : a === areaF;
      if (!areaMatch) return false;
    }
    if (!q) return true;
    const hay = [s.file, s.ip, areaLabel(s.area)].join(" ").toLowerCase();
    return hay.includes(q);
  }
  const result = {};
  result[CAT_EP] = epItems.value
    .filter(matchEp)
    .map((e) => Object.assign({ groupKey: "EP_" + e.file }, e))
    .sort((a, b) => String(a.area || "").localeCompare(String(b.area || "")) || String(a.pos).localeCompare(String(b.pos), "zh-Hant-u-kn-true"));
  result[CAT_SW] = swItems.value
    .filter(matchSw)
    .map((s) => Object.assign({ groupKey: "SW_" + s.file }, s))
    .sort((a, b) => a.ip.localeCompare(b.ip, undefined, { numeric: true }));
  return result;
});

const visibleCategoriesForGroups = computed(() => {
  return dataset.categories.filter((c) => {
    if (groupCategoryFilter.value && groupCategoryFilter.value !== c) return false;
    return (groupedItems.value[c] || []).length > 0;
  });
});

// ---------- report ----------
const nowStr = computed(() => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
});
function printReport() {
  tab.value = "report";
  nextTick(() => window.print());
}

// ---------- downloads ----------
function todayStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
function downloadDatasetJSON() {
  const payload = {
    產生日期: todayStr(),
    資料版本: dataset.summary.manifestVersion,
    孔位JSON數量: dataset.summary.totalEP,
    交換器JSON數量: dataset.summary.totalSW,
    孔位清單: epItems.value,
    交換器清單: swItems.value,
    查核異常: anomalies.value,
    待覆核項目: pendingReview.value,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "比漾廣場_弱電網路孔交換器資料_" + todayStr() + ".json";
  a.click();
  URL.revokeObjectURL(url);
}
// <<NET-EXPORT-BEGIN
/* ---------------------------------------------------------------
   匯出 Excel 報表 ＋ 同步寫入 MySQL
   1) 先在瀏覽器產生並下載 Excel（格式不變，不受後端狀態影響）
   2) 再把同一份資料（三個工作表＋對應孔位明細＋待覆核）POST 到 /Report/rest/Asset/exports 存進資料庫
---------------------------------------------------------------- */
const exporting = ref(false);
const notice = ref(null);            // { type: 'success' | 'info' | 'error', message }
const exportDiff = ref(null);

function buildExportPayload(fileName) {
  return {
    fileName,
    summary: {
      totalEp: dataset.summary.totalEP,
      totalSw: dataset.summary.totalSW,
      manifestVersion: dataset.summary.manifestVersion,
      generatedDate: dataset.summary.generatedDate,
    },
    eps: epItems.value.map((e) => ({
      seq: e.seq, area: e.area, pos: e.pos == null ? null : String(e.pos), posCode: e.posCode, file: e.file,
      portBlue: e.portBlue, portWhite: e.portWhite, portGray: e.portGray,
      switchIp: e.switchIp, switchFile: e.switchFile, version: e.version, note: e.note,
      revisions: e.revisions || [],
    })),
    switches: swItems.value.map((s) => ({
      areas: Array.isArray(s.area) ? s.area : (s.area ? [s.area] : []),
      ip: s.ip, file: s.file, portCount: s.portCount, version: s.version,
      revisions: s.revisions || [],
      connectedEp: (s.connectedEP || []).map((c) => ({
        seq: c["序"], pos: c["位置編號"] == null ? null : String(c["位置編號"]), posCode: c["位置代號(格線)"],
        epFile: c["對應網路孔序號檔"], portBlue: c["Port_藍"], portWhite: c["Port_白"], portGray: c["Port_灰"],
      })),
    })),
    anomalies: anomalies.value.map((a) => ({ type: a.type, detail: a.detail })),
    pending: pendingReview.value.map((p) => ({ type: p.type, detail: p.detail })),
  };
}

/** 後端回應 → 提示條文字＋差異。 */
function exportResultNotice(r) {
  let msg = `Excel 已匯出，資料已存入 MySQL（批次 #${r.batchId}：孔位 ${r.epCount}、交換器 ${r.switchCount}、對應孔位 ${r.portCount}、查核異常 ${r.anomalyCount}、待覆核 ${r.pendingCount}）`;
  const clearedAny = !!(r.cleared && (r.cleared.batches || r.cleared.rows));
  if (clearedAny) msg += `；已先清空舊資料（刪除 ${r.cleared.batches} 個批次、明細 ${r.cleared.rows} 筆）`;
  let type = "success";
  let diff = null;
  if (r.diff) {
    const d = r.diff;
    const n = (x) => (x || []).length;
    const parts = [];
    if (n(d.epAdded) || n(d.epRemoved) || n(d.epChanged)) parts.push(`孔位 新增 ${n(d.epAdded)}／消失 ${n(d.epRemoved)}／異動 ${n(d.epChanged)}`);
    if (n(d.swAdded) || n(d.swRemoved) || n(d.swChanged)) parts.push(`交換器 新增 ${n(d.swAdded)}／消失 ${n(d.swRemoved)}／異動 ${n(d.swChanged)}`);
    if (n(d.anomaliesNew) || n(d.anomaliesResolved)) parts.push(`查核異常 新增 ${n(d.anomaliesNew)}／已解決 ${n(d.anomaliesResolved)}`);
    if (n(d.duplicateFiles)) parts.push(`重複檔名 ${n(d.duplicateFiles)}`);
    if (parts.length) {
      msg += `。與上一次匯出相比：${parts.join("；")}（詳見下方）`;
      type = "info";
      diff = d;
      diff.baseDeleted = clearedAny;   // 清空模式下，基準批次已被刪除
    } else {
      msg += "。與上一次匯出相比沒有差異";
    }
  }
  return { type, message: msg, diff };
}

/** 差異 → 畫面區塊（新增／消失／異動／重複），每區最多顯示 50 筆。 */
function buildDiffSections(d) {
  const secs = [];
  const add = (title, kind, rows) => { if (rows && rows.length) secs.push({ title: `${title}（${rows.length}）`, kind, rows }); };
  const item = (x) => ({ name: x.file, text: `${x.area || "—"} ／ ${x.summary}`, fields: [] });
  const change = (x) => ({ name: x.file, text: x.summary, fields: x.fields || [] });
  add("重複的 JSON 檔名（同一檔名出現多列）", "dup", (d.duplicateFiles || []).map((f) => ({ name: f, text: "", fields: [] })));
  add("孔位 新增", "add", (d.epAdded || []).map(item));
  add("孔位 消失", "del", (d.epRemoved || []).map(item));
  add("孔位 異動", "chg", (d.epChanged || []).map(change));
  add("交換器 新增", "add", (d.swAdded || []).map(item));
  add("交換器 消失", "del", (d.swRemoved || []).map(item));
  add("交換器 異動", "chg", (d.swChanged || []).map(change));
  add("查核異常 新出現", "del", (d.anomaliesNew || []).map((x) => ({ name: x.type, text: x.detail, fields: [] })));
  add("查核異常 已解決", "add", (d.anomaliesResolved || []).map((x) => ({ name: x.type, text: x.detail, fields: [] })));
  return secs;
}
const diffSections = computed(() => (exportDiff.value ? buildDiffSections(exportDiff.value) : []));

async function downloadExcel() {
  if (exporting.value) return;
  exporting.value = true;
  try {
    const epRows = epItemsSorted.value.map((e) => ({
      "所在區域": e.area,
      "位置編號": e.pos,
      "位置代號(格線)": e.posCode,
      "孔位JSON檔名": e.file,
      "Port_藍": e.portBlue,
      "Port_白": e.portWhite,
      "Port_灰": e.portGray,
      "交換器IP": e.switchIp,
      "交換器JSON檔名": e.switchFile,
      "版本": e.version,
      "備註": e.note,
    }));
    const swRows = swItems.value.map((s) => ({
      "所在區域": areaLabel(s.area),
      "交換器IP": s.ip,
      "交換器JSON檔名": s.file,
      "對應孔位數": s.portCount,
      "版本": s.version,
    }));
    const anomalyRows = anomalies.value.map((a) => ({ "類型": a.type, "說明": a.detail }));

    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(epRows);
    const ws2 = XLSX.utils.json_to_sheet(swRows);
    const ws3 = XLSX.utils.json_to_sheet(anomalyRows.length ? anomalyRows : [{ "說明": "無異常項目" }]);
    XLSX.utils.book_append_sheet(wb, ws1, "孔位EP清單");
    XLSX.utils.book_append_sheet(wb, ws2, "交換器Switch清單");
    XLSX.utils.book_append_sheet(wb, ws3, "查核異常");
    const fileName = "比漾廣場_弱電網路孔交換器報表_" + todayStr() + ".xlsx";

    // 先下載 Excel（在使用者點擊的同步流程內觸發，避免被瀏覽器擋下）
    XLSX.writeFile(wb, fileName);

    // 再把同一份資料存入 MySQL
    try {
      const res = await fetch(API_BASE + "/exports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildExportPayload(fileName)),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error((err && err.message) || ("HTTP " + res.status));
      }
      const r = await res.json();
      const result = exportResultNotice(r);
      exportDiff.value = result.diff;
      notice.value = { type: result.type, message: result.message };
    } catch (err) {
      console.error("[匯出 Excel] 寫入資料庫失敗", err);
      exportDiff.value = null;
      notice.value = { type: "error", message: "Excel 已匯出，但寫入資料庫失敗：" + err.message };
    }
  } finally {
    exporting.value = false;
  }
}
// NET-EXPORT-END>>

// <<NET-LOAD-BEGIN
/* ---------------------------------------------------------------
   從資料庫載入最新資料（GET /Report/rest/Asset/dataset/latest）
   後端把最新批次的資料表欄位還原成與內建資料相同的格式，這裡直接套用，
   所有分頁（總覽、孔位／交換器清單、查核比對、列印報表）就會顯示資料庫中的資料。
---------------------------------------------------------------- */
const loadingDb = ref(false);
const dataSourceLabel = ref("內建資料");
const AUTOLOAD_KEY = "autoLoadDb";
const autoLoadDb = ref((() => { try { return localStorage.getItem(AUTOLOAD_KEY) !== "0"; } catch (e) { return true; } })());
watch(autoLoadDb, (v) => { try { localStorage.setItem(AUTOLOAD_KEY, v ? "1" : "0"); } catch (e) {} });

function applyDataset(ep, sw, pending, meta) {
  epItems.value = ep;
  swItems.value = sw;
  pendingReview.value = pending;
  Object.assign(dataset, buildDataset(ep, sw, meta));
  expanded.clear();
  groupSearch.value = "";
  groupAreaFilter.value = "";
  groupCategoryFilter.value = "";
  nextTick(renderAreaChart);
}

/** 載入前後的檔名差異（只提示「畫面原本的資料」與「資料庫資料」有什麼不同）。 */
function filesDiff(prevList, nextList) {
  const p = new Set(prevList.map((x) => x.file));
  const n = new Set(nextList.map((x) => x.file));
  let added = 0, removed = 0;
  n.forEach((f) => { if (!p.has(f)) added++; });
  p.forEach((f) => { if (!n.has(f)) removed++; });
  return { added, removed };
}

async function loadFromDb(opts = {}) {
  const silent = !!opts.silent;            // 開啟頁面自動載入時：不跳提示、失敗也不打擾
  if (loadingDb.value) return;
  loadingDb.value = true;
  try {
    let res;
    try {
      res = await fetch(API_BASE + "/dataset/latest", { headers: { Accept: "application/json" } });
    } catch (e) {
      throw new Error("無法連線到後端服務，請確認 Spring Boot 已啟動，且此網頁是從該服務網址開啟");
    }
    if (res.status === 204) {
      if (!silent) notice.value = { type: "info", message: "資料庫目前沒有匯出資料；請先按一次「匯出 Excel 報表」。" };
      return;
    }
    if (!res.ok) {
      let m = null; try { m = (await res.json()).message; } catch (e) {}
      throw new Error(m || ("HTTP " + res.status + (res.status === 404 ? "（找不到 API，這個網頁不是由 Spring Boot 提供的？）" : "")));
    }
    const d = await res.json();
    const meta = d.meta;
    const prevEp = epItems.value, prevSw = swItems.value;
    applyDataset(d.epItems, d.swItems, d.pendingReview, { version: d.manifest.version, generatedDate: d.manifest.generatedDate });
    dataSourceLabel.value = `資料庫批次 #${meta.batchId}（匯出於 ${meta.exportedAt}）`;
    if (silent) return;
    exportDiff.value = null;
    const e = filesDiff(prevEp, d.epItems), s = filesDiff(prevSw, d.swItems);
    let msg = `已從資料庫載入最新資料（批次 #${meta.batchId}，匯出於 ${meta.exportedAt}）：孔位 ${meta.epCount}、交換器 ${meta.swCount}。`;
    const parts = [];
    if (e.added || e.removed) parts.push(`孔位 新增 ${e.added}／消失 ${e.removed}`);
    if (s.added || s.removed) parts.push(`交換器 新增 ${s.added}／消失 ${s.removed}`);
    if (parts.length) msg += `　與畫面原本的資料相比：${parts.join("；")}`;
    notice.value = { type: parts.length ? "info" : "success", message: msg };
  } catch (err) {
    if (silent) { console.warn("[自動載入資料庫] 略過：", err.message); }
    else {
      console.error("[loadFromDb] 失敗", err);
      notice.value = { type: "error", message: "從資料庫載入失敗：" + err.message };
    }
  } finally {
    loadingDb.value = false;
  }
}
// NET-LOAD-END>>

/* ---------------------------------------------------------------
   SQL 查詢（對應後端 /Report/rest/Asset/query、/query/schema）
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
  { label:'最近匯出批次', sql:"SELECT id, file_name, exported_at, ep_row_count, sw_row_count, port_row_count, anomaly_row_count\nFROM export_batch\nORDER BY id DESC\nLIMIT 20" },
  { label:'各樓層孔位數', sql:"SELECT area, COUNT(*) AS ep_count\nFROM export_ep\nWHERE batch_id = (SELECT MAX(id) FROM export_batch)\nGROUP BY area\nORDER BY area" },
  { label:'交換器負載排行', sql:"SELECT ip, file_name, area, port_count\nFROM export_switch\nWHERE batch_id = (SELECT MAX(id) FROM export_batch)\nORDER BY port_count DESC" },
  { label:'孔位對應交換器與 Port', sql:"SELECT e.area, e.pos, e.pos_code, e.file_name AS ep_file, e.switch_ip, p.port_blue, p.port_white, p.port_gray\nFROM export_ep e\nLEFT JOIN export_switch_port p ON p.batch_id = e.batch_id AND p.ep_file = e.file_name\nWHERE e.batch_id = (SELECT MAX(id) FROM export_batch)\nORDER BY e.area, e.pos\nLIMIT 200" },
  { label:'無對應交換器的孔位', sql:"SELECT area, pos, file_name, switch_ip, note\nFROM export_ep\nWHERE batch_id = (SELECT MAX(id) FROM export_batch)\n  AND (switch_file IS NULL OR switch_ip = '未標示')" },
  { label:'藍色 Port 重複使用', sql:"SELECT switch_file, port_blue, COUNT(*) AS cnt\nFROM export_switch_port\nWHERE batch_id = (SELECT MAX(id) FROM export_batch)\n  AND port_blue IS NOT NULL\nGROUP BY switch_file, port_blue\nHAVING COUNT(*) > 1" },
  { label:'查核異常', sql:"SELECT anomaly_type, detail\nFROM export_anomaly\nWHERE batch_id = (SELECT MAX(id) FROM export_batch)" },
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

// ---------- dashboard chart ----------
const areaChart = ref(null);
let chartInstance = null;
function renderAreaChart() {
  if (!areaChart.value || typeof Chart === "undefined") return;
  const labels = dataset.areas;
  const values = labels.map((a) => dataset.epByArea[a] || 0);
  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(areaChart.value.getContext("2d"), {
    type: "bar",
    data: {
      labels,
      datasets: [{ label: "孔位(EP)數量", data: values, backgroundColor: "#35608a" }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
    },
  });
}

watch(tab, (t) => { if (t === "dashboard") nextTick(renderAreaChart); });   // 切回總覽時重畫圖表

onMounted(() => {
  nextTick(renderAreaChart);
  if (autoLoadDb.value) loadFromDb({ silent: true });   // 開啟頁面時靜默載入資料庫最新資料
});

onBeforeUnmount(() => {
  if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
});
</script>

<style scoped>
  /* ---- 比漾｜水藍・日系簡約主題 ---- */
  .net-app {
    --ink:        #33424f;
    --ink-soft:   #6d7c88;
    --ink-faint:  #93a4b1;
    --paper:      #f6f9fb;
    --panel:      #ffffff;
    --line:       #dfe8ee;
    --indigo:     #35608a;
    --indigo-deep:#24476b;
    --sora:       #eaf3f9;
    --mist:       #cfe1ec;
    --matcha:     #4f7d5c;
    --matcha-soft:#e4efe6;
    --kaki:       #b8863f;
    --kaki-soft:  #f3e9d8;
    --beni:       #b2495a;
    --beni-soft:  #fbeef0;
    --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    --sans: "Noto Sans TC", "Noto Sans JP", -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "PingFang TC", "Microsoft JhengHei", sans-serif;
    --radius: 8px;
  }
  *{box-sizing:border-box;}
  .net-app{
    background:var(--paper);
    background-image: linear-gradient(180deg, #eef5f9 0%, var(--paper) 260px);
    color:var(--ink);
    font-family:var(--sans);
    -webkit-font-smoothing:antialiased;
    line-height:1.6;
    min-height:100vh; display:flex; flex-direction:column;
  }

  /* ---------- header ---------- */
  header.top{
    background:var(--panel);
    color:var(--ink);
    padding:16px 28px;
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:16px;
    flex-wrap:wrap;
    border-bottom:1px solid var(--mist);
  }
  header.top .title-block{display:flex; align-items:center; gap:14px;}
  .brand-mark{
    width:44px; height:44px; border-radius:50%;
    background:var(--indigo); color:#fff;
    display:flex; align-items:center; justify-content:center;
    font-size:15px; font-weight:700; letter-spacing:1px; flex:none;
    box-shadow:0 0 0 3px var(--sora), 0 0 0 4px var(--mist);
  }
  .title-text{line-height:1.35;}
  .title-text .cn{font-size:15px; font-weight:700; color:var(--indigo-deep); letter-spacing:1.5px;}
  .title-text .en{font-size:10.5px; color:var(--ink-faint); letter-spacing:2.5px;}
  header.top .divider{width:1px; height:34px; background:var(--line); margin:0 6px;}
  header.top h1{font-size:17.5px; margin:0; font-weight:700; letter-spacing:.2px; color:var(--ink);}
  header.top .sub{font-size:12px; color:var(--ink-soft); font-family:var(--mono); margin-top:2px;}
  header.top .actions{display:flex; gap:8px; flex-wrap:wrap;}

  .btn{
    appearance:none; border:1px solid var(--mist); background:#fff; color:var(--indigo-deep);
    padding:8px 14px; border-radius:var(--radius); font-size:12.5px; font-weight:600; cursor:pointer;
    display:inline-flex; align-items:center; gap:6px; transition:.15s; white-space:nowrap;
  }
  .btn:hover{border-color:var(--indigo); background:var(--sora);}
  .btn.primary{background:var(--indigo); border-color:var(--indigo); color:#fff;}
  .btn.primary:hover{background:var(--indigo-deep); border-color:var(--indigo-deep); color:#fff;}
  .btn.danger{border-color:var(--beni); color:var(--beni);}
  .btn.danger:hover{background:var(--beni-soft);}
  .btn.small{padding:5px 10px; font-size:11.5px;}
  .btn:disabled{opacity:.45; cursor:not-allowed;}

  /* ---------- nav tabs ---------- */
  nav.tabs{
    display:flex; gap:2px; padding:0 28px; background:var(--panel); border-bottom:1px solid var(--line);
    overflow-x:auto;
  }
  nav.tabs button{
    appearance:none; border:none; background:transparent; padding:13px 16px; font-size:13.5px; font-weight:600;
    color:var(--ink-soft); cursor:pointer; border-bottom:2.5px solid transparent; white-space:nowrap;
  }
  nav.tabs button.active{color:var(--indigo); border-bottom-color:var(--indigo);}
  nav.tabs button:hover{color:var(--ink);}

  main{flex:1; padding:22px 28px 60px; max-width:1400px; width:100%; margin:0 auto;}

  /* ---------- KPI cards ---------- */
  .kpi-row{display:grid; grid-template-columns:repeat(auto-fit, minmax(180px,1fr)); gap:14px; margin-bottom:22px;}
  .kpi{
    background:var(--panel); border:1px solid var(--line); border-top:2px solid var(--mist); border-radius:var(--radius); padding:15px 18px;
  }
  .kpi .label{font-size:12px; color:var(--ink-faint); font-weight:600;}
  .kpi .value{font-size:25px; font-weight:800; margin-top:6px; font-family:var(--mono); color:var(--indigo-deep);}

  .panel{
    background:var(--panel); border:1px solid var(--line); border-radius:var(--radius); padding:20px;
    margin-bottom:20px;
  }
  .panel h2{font-size:15px; margin:0 0 4px; font-weight:800; color:var(--indigo-deep);}
  .panel .desc{font-size:12.5px; color:var(--ink-faint); margin-bottom:14px;}
  .panel-head{display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:14px;}
  .panel-head h2{margin:0;}

  /* ---------- filters ---------- */
  .filters{display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:16px;}
  .filters select, .filters input[type=text]{
    border:1px solid var(--line); border-radius:var(--radius); padding:8px 10px; font-size:13px; font-family:var(--sans);
    background:var(--sora); color:var(--ink);
  }
  .filters input[type=text]{min-width:200px;}
  .chip-group{display:flex; gap:6px; flex-wrap:wrap;}
  .chip{
    border:1px solid var(--line); border-radius:999px; padding:6px 12px; font-size:12.5px; font-weight:600;
    cursor:pointer; background:var(--sora); color:var(--ink-soft); display:inline-flex; align-items:center; gap:6px;
  }
  .chip .dot{width:8px; height:8px; border-radius:50%; display:inline-block;}
  .chip.active{background:var(--sora); border-color:var(--indigo); color:var(--indigo);}

  /* ---------- chart ---------- */
  .chart-wrap{position:relative; height:300px;}

  /* ---------- tables ---------- */
  table{width:100%; border-collapse:collapse; font-size:12.5px;}
  thead th{
    text-align:left; font-size:11.5px; color:var(--ink-faint); font-weight:700;
    border-bottom:1.5px solid var(--line); padding:8px 10px; white-space:nowrap; cursor:pointer; user-select:none;
    background:var(--sora);
  }
  thead th:hover{color:var(--indigo);}
  tbody td{padding:8px 10px; border-bottom:1px solid #eef4f8; vertical-align:top;}
  tbody tr:hover{background:var(--sora);}
  .mono{font-family:var(--mono); font-size:12px;}
  .tag{display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:999px; font-size:11px; font-weight:700;}
  .table-scroll{overflow-x:auto;}
  .empty-row{text-align:center; color:var(--ink-faint); padding:30px !important;}

  /* ---------- groups / accordion ---------- */
  .group-cat-block{margin-bottom:18px;}
  .group-cat-title{
    display:flex; align-items:center; gap:8px; font-size:14px; font-weight:800; margin-bottom:8px; padding-bottom:6px;
    border-bottom:2px solid var(--line); color:var(--indigo-deep);
  }
  .group-item{border:1px solid var(--line); border-radius:var(--radius); margin-bottom:8px; overflow:hidden;}
  .group-item-head{
    display:flex; align-items:center; justify-content:space-between; padding:11px 14px; cursor:pointer; gap:10px;
    background:var(--sora);
  }
  .group-item-head:hover{background:#e3eef5;}
  .group-item-head .name{font-family:var(--mono); font-weight:700; font-size:12.5px;}
  .group-item-head .meta{display:flex; gap:12px; align-items:center; font-size:11.5px; color:var(--ink-faint); flex-wrap:wrap;}
  .group-item-body{padding:12px 16px; border-top:1px solid var(--line); background:#fff;}
  .chev{transition:.15s; color:var(--ink-faint);}
  .chev.open{transform:rotate(90deg);}
  .badge-count{background:var(--sora); color:var(--indigo); font-weight:800; border-radius:999px; padding:2px 9px; font-size:11px;}
  .kv-grid{display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:8px; margin-bottom:12px; font-size:12.5px;}
  .kv-grid .l{color:var(--ink-faint);}
  .port-chip{display:inline-flex; align-items:center; gap:5px; padding:2px 9px; border-radius:999px; font-size:11px; font-weight:700; margin-right:6px;}
  .port-chip.blue{background:#e7f0fb; color:#2f5fa8;}
  .port-chip.white{background:#f1f3f4; color:#606a72; border:1px solid #dfe4e7;}
  .port-chip.gray{background:#eceff1; color:#54636b;}
  .rev-item{font-size:12px; padding:6px 0; border-bottom:1px dashed var(--line);}
  .rev-item:last-child{border-bottom:none;}
  .rev-ver{font-family:var(--mono); font-weight:700; color:var(--indigo-deep);}
  .ep-mini-table{margin-top:6px;}

  /* ---------- audit ---------- */
  .anomaly-row{background:var(--beni-soft);}
  .anomaly-type{font-size:11px; font-weight:700; color:var(--beni); white-space:nowrap;}
  .pending-item{font-size:12.5px; padding:6px 0; border-bottom:1px dashed var(--line);}
  .pending-item:last-child{border-bottom:none;}

  footer.foot{padding:20px 28px 40px; text-align:center; color:var(--ink-faint); font-size:12px;}

  /* ---------- report / print ---------- */
  .report-summary-grid{display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:10px; margin-bottom:18px;}
  .report-summary-grid .cell{border:1px solid var(--line); border-radius:var(--radius); padding:10px 12px; background:var(--sora);}
  .report-summary-grid .cell .l{font-size:11.5px; color:var(--ink-faint);}
  .report-summary-grid .cell .v{font-size:18px; font-weight:800; font-family:var(--mono); color:var(--indigo-deep);}

  /* ---------- generator (embedded tool) ---------- */
  .generator-wrap{border:1px solid var(--line); border-radius:var(--radius); overflow:hidden; background:#fff;}
  .generator-wrap iframe{width:100%; height:82vh; border:none; display:block;}

  @media print{
    header.top, nav.tabs, .no-print{display:none !important;}
    .net-app{background:#fff; background-image:none;}
    main{max-width:100%; padding:0;}
    .panel{border:none; box-shadow:none; padding:0; margin-bottom:24px;}
  }

  @media (max-width: 720px){
    header.top{padding:14px 16px;}
    main{padding:16px 16px 50px;}
    .filters{flex-direction:column; align-items:stretch;}
  }
  /* ---------- 提示條 / 匯出差異 / 資料庫載入 ---------- */
  .notice{margin:12px 28px 0; padding:10px 16px; border-radius:var(--radius); font-size:13px; font-weight:600;
    display:flex; align-items:center; justify-content:space-between; gap:12px;}
  .notice.success{background:var(--matcha-soft); color:var(--matcha); border:1px solid #c5dccb;}
  .notice.info{background:var(--sora); color:var(--indigo); border:1px solid var(--mist);}
  .notice.error{background:var(--beni-soft); color:var(--beni); border:1px solid #f0cdd3;}
  .auto-load{display:inline-flex; align-items:center; gap:6px; margin-top:4px; font-size:12px; color:var(--ink-soft); cursor:pointer; user-select:none;}
  .auto-load input{margin:0; cursor:pointer;}
  .diff-panel{margin:12px 28px 0; padding:14px 16px; background:var(--panel); border:1px solid var(--line); border-radius:var(--radius);}
  .diff-head{display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:10px;}
  .diff-sub{margin-left:10px; font-size:12px; color:var(--ink-soft);}
  .diff-block{border-radius:var(--radius); padding:10px 12px; margin-top:10px; border:1px solid var(--line);}
  .diff-block.add{background:#f4faf6; border-color:#c5dccb;}
  .diff-block.del{background:var(--beni-soft); border-color:#f0cdd3;}
  .diff-block.chg{background:var(--sora);}
  .diff-block.dup{background:var(--kaki-soft); border-color:#e7d3ad;}
  .diff-title{font-size:13px; font-weight:800; margin-bottom:6px; color:var(--indigo-deep);}
  .diff-block.dup .diff-title{color:var(--kaki);}
  .diff-note{font-size:12px; color:var(--ink-soft); margin-top:6px;}
  .diff-change{font-size:12.5px; line-height:1.7;}
  .diff-change .old{color:var(--ink-soft); text-decoration:line-through;}
  .diff-change .new{color:var(--matcha); font-weight:700;}

  /* ---------- SQL 查詢 ---------- */
  .sql-layout{display:grid; grid-template-columns:270px minmax(0,1fr); gap:16px; align-items:start;}
  @media (max-width:900px){ .sql-layout{grid-template-columns:1fr;} }
  .sql-schema{border:1px solid var(--line); border-radius:var(--radius); padding:12px; background:#f7fbfd; max-height:600px; overflow:auto;}
  .sql-schema-title{font-size:12px; font-weight:800; color:var(--ink-faint); letter-spacing:.4px; margin-bottom:8px;}
  .sql-table{margin-bottom:14px;}
  .sql-table-name{display:flex; justify-content:space-between; align-items:center; gap:8px; cursor:pointer; font-weight:700; color:var(--indigo-deep); padding:4px 6px; border-radius:6px;}
  .sql-table-name:hover{background:var(--sora); color:var(--indigo);}
  .sql-count{font-size:11px; font-weight:700; color:var(--ink-soft); background:var(--mist); border-radius:999px; padding:1px 8px;}
  .sql-cols{display:flex; flex-wrap:wrap; gap:4px; padding:4px 6px 0;}
  .sql-col{font-family:var(--mono); font-size:11.5px; color:var(--ink-soft); background:#fff; border:1px solid var(--line); border-radius:6px; padding:1px 6px; cursor:pointer;}
  .sql-col:hover{border-color:var(--indigo); color:var(--indigo);}
  .sql-editor{width:100%; min-height:140px; resize:vertical; border:1px solid var(--line); border-radius:var(--radius); padding:10px 12px; background:#fbfdfe; color:var(--ink); line-height:1.55; tab-size:2;}
  .sql-editor:focus{outline:2px solid var(--sora); border-color:var(--indigo);}
  .sql-actions{display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin:10px 0;}
  .sql-meta{font-size:12.5px; color:var(--ink-soft);}
  .sql-meta .warn{color:var(--kaki); font-weight:700;}
  .sql-error{background:var(--beni-soft); color:var(--beni); border:1px solid #f0cdd3; border-radius:var(--radius); padding:10px 12px; font-size:13px; white-space:pre-wrap; margin-bottom:10px;}
  .sql-result{max-height:520px; overflow:auto; border:1px solid var(--line); border-radius:var(--radius);}
  .sql-result thead th{position:sticky; top:0; z-index:1; cursor:default;}
  .sql-result td{white-space:nowrap; max-width:420px; overflow:hidden; text-overflow:ellipsis;}
  .sql-null{color:var(--ink-faint); font-style:italic; font-size:11.5px;}
  .sql-idx{color:var(--ink-faint); font-size:11.5px; text-align:right;}
</style>
