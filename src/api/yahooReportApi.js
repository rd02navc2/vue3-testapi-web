import {
  mockWebSignRecords,
  mockDownloadableFiles,
  mockBossMemberLogs,
} from './mock/yahooReportMock.js';

const MOCK_STORAGE_KEY = 'BEYOND_REPORT_USE_MOCK';
const DEFAULT_USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const BASE_URL = (import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/').replace(/\/?$/, '/');

let localSignStore = structuredClone(mockWebSignRecords);
let localDownloadHistory = structuredClone(mockDownloadableFiles);

export function getReportUseMock() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const queryMock = params.get('mock');
    if (queryMock === '1' || queryMock === 'true') return true;
    if (queryMock === '0' || queryMock === 'false') return false;

    const saved = window.localStorage.getItem(MOCK_STORAGE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  }
  return DEFAULT_USE_MOCK;
}

export function setReportUseMock(enabled) {
  const value = Boolean(enabled);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(MOCK_STORAGE_KEY, String(value));
  }
  return value;
}

export function resetReportMockData() {
  localSignStore = structuredClone(mockWebSignRecords);
  localDownloadHistory = structuredClone(mockDownloadableFiles);
}

const delay = (ms = 240) => new Promise((resolve) => setTimeout(resolve, ms));

function formatNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export async function fetchWebSignList({ login_c_no = 'beyondplaza', search_cno = '', sale_s_date = '' } = {}) {
  if (getReportUseMock()) {
    await delay(220);
    const filtered = localSignStore.filter((item) => {
      if (login_c_no === 'beyondplaza') {
        if (search_cno && item.Company !== search_cno) return false;
      } else if (item.Company !== login_c_no) {
        return false;
      }
      if (sale_s_date && item.saleSDate !== sale_s_date) return false;
      return true;
    });
    return { Success: 'Y', rows: structuredClone(filtered) };
  }

  const res = await fetch(`${BASE_URL}Report/getWebSignList`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ search_cno, sale_s_date }),
  });
  return res.json();
}

export async function submitWebSignDuty({ c_no = 'C001', access_id = 'davidchung', duty = '2', serviceEndTime = '18:00' }) {
  if (getReportUseMock()) {
    await delay(220);
    const today = new Date().toISOString().slice(0, 10);
    const existing = localSignStore.find(
      (r) => r.Company === c_no && r.access_id === access_id && String(r.SignInTime).startsWith(today)
    );

    if (duty === '2') {
      if (existing) {
        return { Success: 'N', ErrorMessage: '今日已完成簽到，無需重複簽到' };
      }
      const nowStr = formatNow();
      localSignStore.unshift({
        id: Date.now(),
        Company: c_no,
        CompanyName: c_no === 'C001' ? '比漾嚴選生活館' : `廠商 ${c_no}`,
        SignInTime: nowStr,
        SignOutTime: null,
        TotHours: 0,
        TotMinutes: 0,
        access_id,
        access_name: access_id === 'davidchung' ? '鍾昌興' : access_id,
        ServiceEndTime: serviceEndTime,
        saleSDate: today.slice(0, 7),
      });
      return { Success: 'Y', message: '簽到成功' };
    }

    if (duty === '3') {
      if (!existing) {
        return { Success: 'N', ErrorMessage: '找不到今日簽到紀錄，無法執行簽退' };
      }
      const signInMs = new Date(existing.SignInTime.replace(' ', 'T')).getTime();
      const diffMins = Math.max(1, Math.floor((Date.now() - signInMs) / 60000));
      existing.SignOutTime = formatNow();
      existing.TotHours = Math.floor(diffMins / 60);
      existing.TotMinutes = diffMins % 60;
      return { Success: 'Y', message: '簽退成功' };
    }

    return { Success: 'N', ErrorMessage: '無效的簽核動作代碼' };
  }

  const res = await fetch(`${BASE_URL}Report/sign2My`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ c_no, access_id, search_duty: duty, serviceEndTime }),
  });
  return res.json();
}

export async function generateWebSignExcel({ search_cno = '', sale_s_date = '' } = {}) {
  if (getReportUseMock()) {
    await delay(280);
    const stamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
    const fileName = `WebSign_${stamp}.xlsx`;
    const fullPath = `./download/WebSign/${fileName}`;
    localDownloadHistory.unshift({
      filename: fullPath,
      displayName: fileName,
      category: sale_s_date ? `廠商工時明細（${sale_s_date}）` : '廠商工時明細表',
      createdAt: formatNow(),
      sizeText: `${Math.max(12, localSignStore.length * 4 + 6)}.0 KB`,
    });
    return {
      Success: 'Y',
      Url: fullPath,
    };
  }

  const res = await fetch(`${BASE_URL}Report/genWebSignExcel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ search_cno, sale_s_date }),
  });
  return res.json();
}

export async function fetchDownloadableFiles() {
  if (getReportUseMock()) {
    await delay(150);
    return { Success: 'Y', files: structuredClone(localDownloadHistory) };
  }

  const res = await fetch(`${BASE_URL}Report/listDownloadFiles`, {
    method: 'GET',
    credentials: 'include',
  });
  return res.json();
}

export function buildReportDownloadUrl(filePath) {
  return `${BASE_URL}Report/download?filename=${encodeURIComponent(filePath)}`;
}

/**
 * 透過 fetch 呼叫 /Yahoo/rest/Report/download 並解析狀態碼（400/404/200），支援真實與 Mock 下載
 */
export async function downloadReportFile({ filename, rows = [] }) {
  if (!filename || !String(filename).trim()) {
    return { ok: false, status: 400, message: '缺少 filename 參數' };
  }

  if (getReportUseMock()) {
    await delay(200);
    const exists = localDownloadHistory.some((f) => f.filename === filename);
    if (!exists) {
      return { ok: false, status: 404, message: '檔案不存在（404）' };
    }
    const headers = ['ID', '廠商代號', '廠商名稱', '人員帳號', '人員姓名', '簽到時間', '簽退時間', '總時數', '總分鐘', '月份'];
    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          r.id,
          r.Company,
          `"${r.CompanyName || ''}"`,
          r.access_id,
          `"${r.access_name || ''}"`,
          `"${r.SignInTime || ''}"`,
          `"${r.SignOutTime || ''}"`,
          r.TotHours ?? 0,
          r.TotMinutes ?? 0,
          r.saleSDate || '',
        ].join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const baseName = filename.split('/').pop() || 'WebSign_Mock.xlsx';
    link.href = url;
    link.download = baseName.replace(/\.xlsx$/i, '.csv');
    link.click();
    URL.revokeObjectURL(url);
    return { ok: true, status: 200, message: `已下載檔案：${baseName}` };
  }

  const downloadUrl = buildReportDownloadUrl(filename);
  const res = await fetch(downloadUrl, {
    method: 'GET',
    credentials: 'include',
  });

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      message: `下載失敗（HTTP ${res.status}）`,
    };
  }

  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const resolvedName = match ? decodeURIComponent(match[1]) : (filename.split('/').pop() || 'download.xlsx');

  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = resolvedName;
  link.click();
  URL.revokeObjectURL(blobUrl);

  return { ok: true, status: 200, message: `已下載檔案：${resolvedName}` };
}

export async function fetchBossMemberLogs({ from_date = '2026-01-01', end_date = '2026-12-31', user_id = '', address = '' } = {}) {
  if (getReportUseMock()) {
    await delay(240);
    const filtered = mockBossMemberLogs.filter((row) => {
      const datePart = String(row.scan_date).slice(0, 10);
      if (from_date && datePart < from_date) return false;
      if (end_date && datePart > end_date) return false;
      if (user_id && !String(row.user_id).toLowerCase().includes(user_id.toLowerCase())) return false;
      if (address && !String(row.lpk15 || '').includes(address)) return false;
      return true;
    });
    return { Success: 'Y', rows: structuredClone(filtered) };
  }

  const res = await fetch(`${BASE_URL}Report/getBossMember`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    credentials: 'include',
    body: JSON.stringify({ from_date, end_date, user_id, address }),
  });
  return res.json();
}