// 解析 `git log -p` 輸出中 terminals/*.json 的 diff，還原成「終端機清單 + 換機/異動事件」。
// 由原 beyond_asset.html 的 parseGitLogText 抽出，改為純函式（不依賴全域變數、DOM）。
//
// 與原版的差異（都是為了「檔案內容正常卻解析不到」這類問題）：
//   1. 檔案解碼：自動偵測 UTF-8 / UTF-8 BOM / UTF-16LE / UTF-16BE（PowerShell `>` 輸出常是 UTF-16）
//   2. diff 標頭：不再強制要有 a/ b/ 前綴（--no-prefix 也可），支援 git 對中文路徑加上的引號與八進位跳脫
//   3. 解析不到時丟出「說明原因」的錯誤，而不是回傳 null 讓畫面只剩 — ~ —
//   4. decodeURIComponent 失敗不會整個中斷

// 以下三個常數與原 beyond_asset.html 完全一致
export const CAT_MAP = {
  POS: 'POS機',
  POS機: 'POS機',
  台新刷卡機: '台新刷卡機',
  悠遊卡機: '悠遊卡刷卡機',
  悠遊卡刷卡機: '悠遊卡刷卡機',
  聯合刷卡機: '聯合刷卡機',
};

export const FIELD_LABELS = {
  category: '分類',
  assetDescription: '型號描述',
  counterNo: '櫃號',
  machineNo: '機號(設備)',
  merchantCode: '商戶代碼',
  assetStatus: '狀態/櫃位',
  warehouseStock: '倉庫庫存',
};

export const KNOWN_KEYS = new Set([
  'terminalId', 'category', 'groupKey', 'assetDescription', 'counterNo',
  'machineNo', 'merchantCode', 'assetStatus', 'warehouseStock', 'sourceFile',
  'lastCommitDate', 'changeCount', 'lastChangeDate', 'remark', 'remarks', 'extraFields',
]);

/* ---------- 讀檔 ---------- */

export async function decodeTextFile(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  return decodeBytes(buf);
}

export function decodeBytes(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf.subarray(2));
  if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder('utf-16be').decode(buf.subarray(2));
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return new TextDecoder('utf-8').decode(buf.subarray(3));
  // 無 BOM 的 UTF-16LE：英文文字每隔一個 byte 會是 0
  if (buf.length > 4 && buf[1] === 0 && buf[3] === 0) return new TextDecoder('utf-16le').decode(buf);
  return new TextDecoder('utf-8').decode(buf);
}

/* ---------- 日期 ---------- */

const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const p2 = (n) => String(n).padStart(2, '0');

// 回傳 { ymd, time }，保留 commit 當下的時間（不做時區換算）
function splitDate(raw) {
  const s = String(raw || '').trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/); // --date=iso
  if (m) return { ymd: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}:${m[6]}` };
  m = s.match(/^\w{3}\s+(\w{3})\s+(\d{1,2})\s+(\d{2}):(\d{2}):(\d{2})\s+(\d{4})/); // 預設格式
  if (m && MONTHS[m[1]]) return { ymd: `${m[6]}-${p2(MONTHS[m[1]])}-${p2(m[2])}`, time: `${m[3]}:${m[4]}:${m[5]}` };
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); // --date=short
  if (m) return { ymd: `${m[1]}-${m[2]}-${m[3]}`, time: '00:00:00' };
  return { ymd: '', time: '' };
}
export const formatDateYMD = (raw) => splitDate(raw).ymd;
export const formatDateTime = (raw) => {
  const { ymd, time } = splitDate(raw);
  return ymd ? `${ymd} ${time}` : '';
};

/* ---------- 資料正規化 ---------- */

export function normalizeCategory(rawCat, fallback) {
  const cleaned = String(rawCat || '').trim();
  if (cleaned) return CAT_MAP[cleaned] || cleaned;
  return fallback || '未分類';
}

export function normalizeDataset(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const terminals = Array.isArray(src.terminals)
    ? src.terminals.map((t) => {
        const tid = String(t.terminalId || '').trim();
        const cat = normalizeCategory(t.category, '未分類');
        return {
          terminalId: tid,
          category: cat,
          groupKey: t.groupKey || `${cat}_${tid}`,
          assetDescription: t.assetDescription || '',
          counterNo: t.counterNo ?? null,
          machineNo: t.machineNo ?? null,
          merchantCode: t.merchantCode ?? null,
          assetStatus: t.assetStatus || '',
          warehouseStock: Boolean(t.warehouseStock),
          sourceFile: t.sourceFile || '',
          lastCommitDate: t.lastCommitDate || '',
          changeCount: Number(t.changeCount || 0),
          lastChangeDate: t.lastChangeDate || null,
          extraFields: t.extraFields && typeof t.extraFields === 'object' ? t.extraFields : {},
          remarks: Array.isArray(t.remarks) ? t.remarks : [],
        };
      })
    : [];
  const categories = Array.isArray(src.categories) && src.categories.length
    ? [...new Set(src.categories.map((c) => normalizeCategory(c, '未分類')))].sort()
    : [...new Set(terminals.map((t) => t.category))].sort();
  const events = Array.isArray(src.events)
    ? src.events.map((ev, idx) => {
        const tid = String(ev.terminalId || '').trim();
        const cat = normalizeCategory(ev.category, '未分類');
        return {
          id: ev.id || `ev_${idx}`,
          date: ev.date || '',
          category: cat,
          groupKey: ev.groupKey || `${cat}_${tid}`,
          terminalId: tid,
          remark: ev.remark || '',
          changes: Array.isArray(ev.changes)
            ? ev.changes.map((c) => ({
                field: c.field || '',
                label: c.label || FIELD_LABELS[c.field] || c.field || '欄位',
                oldValue: c.oldValue ?? '',
                newValue: c.newValue ?? '',
              }))
            : [],
        };
      })
    : [];
  const dates = events.map((e) => e.date).filter(Boolean).sort();
  const commits = terminals.map((t) => t.lastCommitDate).filter(Boolean).sort();
  return {
    summary: {
      totalTerminals: src.summary?.totalTerminals ?? terminals.length,
      totalCategories: src.summary?.totalCategories ?? categories.length,
      totalEvents: src.summary?.totalEvents ?? events.length,
      dateRange: Array.isArray(src.summary?.dateRange) && src.summary.dateRange.length === 2
        ? src.summary.dateRange
        : [dates[0] || '', dates[dates.length - 1] || ''],
      lastCommitDate: src.summary?.lastCommitDate || commits[commits.length - 1] || '',
    },
    categories,
    terminals,
    events,
  };
}

/* ---------- git 路徑 ---------- */

// git 對非 ASCII 路徑會輸出 "terminals/\344\270\255.json"（引號 + 八進位跳脫）
function unquoteGit(s) {
  if (!/\\[0-7]{3}|\\"|\\\\/.test(s)) return s;
  const bytes = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\') {
      const o = s.slice(i + 1, i + 4);
      if (/^[0-7]{3}$/.test(o)) { bytes.push(parseInt(o, 8)); i += 3; continue; }
      if (s[i + 1] === '"' || s[i + 1] === '\\') { bytes.push(s.charCodeAt(i + 1)); i += 1; continue; }
    }
    new TextEncoder().encode(s[i]).forEach((b) => bytes.push(b));
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

const safeDecode = (s) => {
  try { return decodeURIComponent(s); } catch { return s; }
};

/* ---------- 主解析 ---------- */

/**
 * @param {string} text   git log -p 輸出
 * @param {object} base   既有資料集（可省略）；解析結果會疊加在它上面
 * @returns {object} 正規化後的資料集；解析不到時 throw Error（訊息說明原因）
 */
export function parseGitLogText(text, base = null) {
  const raw = String(text || '').replace(/^﻿/, '');
  if (!raw.trim()) throw new Error('檔案是空的');

  const lines = raw.split(/\r?\n/);
  const commitRegex = /^commit\s+([0-9a-f]{7,40})\b/i;
  const dateRegex = /^Date:\s+(.+)$/;
  const diffLineRegex = /^diff --git\s+(.+)$/;
  // 取 diff --git 行最後的 terminals/<id>.json（b 側路徑）
  const terminalTailRegex = /terminals\/((?:\\.|[^"/\\])+?)\.json"?\s*$/i;

  const stats = { commits: 0, diffFiles: 0, terminalFiles: 0, samplePaths: [] };

  let curCommit = '';
  let curDateYMD = '';
  let curDateTime = '';
  let curTid = '';
  let curIsDeletedFile = false;
  let hunks = [];
  let activeHunk = null;
  let seqOrder = 0;
  const snapshotsByTid = new Map();

  const flushHunk = () => {
    if (activeHunk) hunks.push(activeHunk);
    activeHunk = null;
  };

  function rebuild(targetHunks, mode) {
    const assembled = [];
    for (const h of targetHunks) {
      for (const e of h.entries) {
        if (e.type === ' ' || e.type === (mode === 'after' ? '+' : '-')) assembled.push(e.content);
      }
    }
    const joined = assembled.join('\n').trim();
    if (!joined) return null;
    try {
      const parsed = JSON.parse(joined);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch { /* 只有部分 hunk 時退回逐行擷取 */ }

    const obj = {};
    let found = false;
    const kv = /^\s*"([^"]+)"\s*:\s*(.+?)\s*,?\s*$/;
    for (const ln of assembled) {
      const m = ln.match(kv);
      if (!m) continue;
      let v = m[2].trim();
      if (v.endsWith(',')) v = v.slice(0, -1).trim();
      try { obj[m[1]] = JSON.parse(v); } catch { obj[m[1]] = v.replace(/^"(.*)"$/, '$1'); }
      found = true;
    }
    return found ? obj : null;
  }

  function flushFileDiff() {
    flushHunk();
    if (curTid && hunks.length) {
      const after = curIsDeletedFile ? null : rebuild(hunks, 'after');
      const before = rebuild(hunks, 'before');
      const chosen = after || before;
      if (chosen) {
        if (!snapshotsByTid.has(curTid)) snapshotsByTid.set(curTid, []);
        snapshotsByTid.get(curTid).push({
          commit: curCommit,
          date: curDateYMD || '',
          dateTime: curDateTime || (curDateYMD ? `${curDateYMD} 00:00:00` : ''),
          obj: chosen,
          deleted: Boolean(curIsDeletedFile && !after),
          order: seqOrder++,
        });
      }
    }
    curTid = '';
    curIsDeletedFile = false;
    hunks = [];
  }

  for (const line of lines) {
    let m = line.match(commitRegex);
    if (m) {
      flushFileDiff();
      stats.commits++;
      curCommit = m[1];
      curDateYMD = '';
      curDateTime = '';
      continue;
    }
    if ((m = line.match(dateRegex))) {
      curDateYMD = formatDateYMD(m[1]);
      curDateTime = formatDateTime(m[1]);
      continue;
    }
    if ((m = line.match(diffLineRegex))) {
      flushFileDiff();
      stats.diffFiles++;
      if (stats.samplePaths.length < 3) stats.samplePaths.push(m[1]);
      const t = m[1].match(terminalTailRegex);
      if (t) {
        curTid = safeDecode(unquoteGit(t[1])).trim();
        stats.terminalFiles++;
      }
      continue;
    }
    if (!curTid) continue;

    if (/^deleted file mode\b/.test(line) || /^\+\+\+\s+\/dev\/null/.test(line)) {
      curIsDeletedFile = true;
      continue;
    }
    if (/^@@\s+/.test(line)) {
      flushHunk();
      activeHunk = { entries: [] };
      continue;
    }
    if (/^(index |--- |\+\+\+|new file mode|similarity index|rename from|rename to|old mode|new mode)/i.test(line)) {
      flushHunk();
      continue;
    }
    if (!activeHunk) continue;

    if (line.startsWith('+')) activeHunk.entries.push({ type: '+', content: line.slice(1) });
    else if (line.startsWith('-')) activeHunk.entries.push({ type: '-', content: line.slice(1) });
    else if (line.startsWith(' ')) activeHunk.entries.push({ type: ' ', content: line.slice(1) });
  }
  flushFileDiff();

  if (!snapshotsByTid.size) {
    if (!stats.commits) throw new Error('找不到任何 commit 行：這不像 git log 輸出（編碼不對，或不是 git log -p 產生的檔案）');
    if (!stats.diffFiles) throw new Error('有 commit 但沒有任何 diff：請用 `git log -p` 重新輸出');
    if (!stats.terminalFiles) {
      throw new Error(`找到 ${stats.diffFiles} 個 diff，但沒有 terminals/*.json。路徑範例：${stats.samplePaths.join(' | ')}`);
    }
    throw new Error(`找到 ${stats.terminalFiles} 個 terminals/*.json，但 diff 內容無法還原成 JSON（可能沒有 hunk，或 JSON 被截斷）`);
  }

  const baseDs = normalizeDataset(base);
  const termMap = new Map(baseDs.terminals.map((t) => [t.terminalId, {
    ...t,
    extraFields: { ...(t.extraFields || {}) },
    remarks: [...(t.remarks || [])],
  }]));
  const events = [];

  snapshotsByTid.forEach((snaps, tid) => {
    // git log 由新到舊；改成由舊到新，同時間依輸出順序倒轉
    const ordered = [...snaps].sort((a, b) => String(a.dateTime).localeCompare(String(b.dateTime)) || b.order - a.order);
    const existing = termMap.get(tid);
    let cur = existing
      ? { ...existing, extraFields: { ...(existing.extraFields || {}) }, remarks: [...(existing.remarks || [])] }
      : null;

    ordered.forEach((snap, idx) => {
      const obj = snap.obj || {};
      const prev = cur;
      const cat = normalizeCategory(obj.category, prev?.category || '未分類');

      const extra = { ...(prev?.extraFields || {}) };
      Object.keys(obj).forEach((k) => { if (!KNOWN_KEYS.has(k)) extra[k] = obj[k]; });

      const remarks = new Set(prev?.remarks || []);
      const remark = typeof obj.remark === 'string'
        ? obj.remark.trim()
        : (Array.isArray(obj.remarks) ? obj.remarks.join('；').trim() : '');
      if (remark) remarks.add(remark);

      const pick = (k, prevVal) => (obj[k] !== undefined ? (obj[k] === '' ? null : obj[k]) : (prevVal ?? null));
      const next = {
        terminalId: tid,
        category: cat,
        groupKey: `${cat}_${tid}`,
        assetDescription: obj.assetDescription !== undefined ? String(obj.assetDescription ?? '') : (prev?.assetDescription ?? ''),
        counterNo: pick('counterNo', prev?.counterNo),
        machineNo: pick('machineNo', prev?.machineNo),
        merchantCode: pick('merchantCode', prev?.merchantCode),
        assetStatus: obj.assetStatus !== undefined ? String(obj.assetStatus ?? '') : (prev?.assetStatus ?? ''),
        warehouseStock: obj.warehouseStock !== undefined ? Boolean(obj.warehouseStock) : Boolean(prev?.warehouseStock),
        sourceFile: obj.sourceFile !== undefined ? String(obj.sourceFile ?? '') : (prev?.sourceFile ?? ''),
        lastCommitDate: snap.dateTime || obj.lastCommitDate || prev?.lastCommitDate || '',
        changeCount: prev?.changeCount || 0,
        lastChangeDate: prev?.lastChangeDate || null,
        extraFields: extra,
        remarks: [...remarks],
      };

      const ref = idx > 0 ? ordered[idx - 1].obj : prev;
      if (ref) {
        const changes = [];
        Object.keys(FIELD_LABELS).forEach((field) => {
          let oldRaw = ref[field];
          if (field === 'category') oldRaw = normalizeCategory(oldRaw, cat);
          else if (field === 'warehouseStock') oldRaw = Boolean(oldRaw); // 舊快照沒有此欄位時視為 false，避免假異動
          const o = oldRaw == null ? '' : String(oldRaw);
          const n = next[field] == null ? '' : String(next[field]);
          if (o !== n) changes.push({ field, label: FIELD_LABELS[field], oldValue: o, newValue: n });
        });
        if (changes.length) {
          next.changeCount = (prev?.changeCount || 0) + 1;
          next.lastChangeDate = snap.date;
          events.push({
            id: `${snap.commit || 'git'}_${tid}_${idx}`,
            date: snap.date, category: cat, groupKey: next.groupKey, terminalId: tid, remark, changes,
          });
        }
      }
      cur = next;
    });
    if (cur) termMap.set(tid, cur);
  });

  events.sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)));
  const terminals = [...termMap.values()];
  const categories = [...new Set(terminals.map((t) => t.category))].sort();
  const dates = events.map((e) => e.date).filter(Boolean).sort();
  const commits = terminals.map((t) => t.lastCommitDate).filter(Boolean).sort();

  return normalizeDataset({
    summary: {
      totalTerminals: terminals.length,
      totalCategories: categories.length,
      totalEvents: events.length,
      dateRange: dates.length ? [dates[0], dates[dates.length - 1]] : baseDs.summary.dateRange,
      lastCommitDate: commits[commits.length - 1] || baseDs.summary.lastCommitDate,
    },
    categories,
    terminals,
    events,
  });
}
