// src/api/talkApi.js
import { mockTalkHistory, reportTypeTitles } from './mock/talkMockData.js';

const MOCK_STORAGE_KEY = 'talk_dashboard_use_mock';
const AUTH_STORAGE_KEY = 'talk_dashboard_auth';
const TALK_ROOT = '/Surrounding/rest/talk';

let stateHistory = mockTalkHistory.map((item) => ({ ...item }));

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setUseMock(flag) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(flag)));
}

export function getSavedAuth() {
  return localStorage.getItem(AUTH_STORAGE_KEY) || '';
}

export function setSavedAuth(token) {
  localStorage.setItem(AUTH_STORAGE_KEY, String(token || '').trim());
}

/**
 * 純 JS MD5 實作（避免瀏覽器非 HTTPS 環境缺少 crypto.subtle）
 */
export function computeMd5(input) {
  const str = String(input ?? '');
  function rotateLeft(lValue, iShiftBits) {
    return (lValue << iShiftBits) | (lValue >>> (32 - iShiftBits));
  }
  function addUnsigned(lX, lY) {
    const lX4 = lX & 0x40000000;
    const lY4 = lY & 0x40000000;
    const lX8 = lX & 0x80000000;
    const lY8 = lY & 0x80000000;
    const lResult = (lX & 0x3fffffff) + (lY & 0x3fffffff);
    if (lX4 & lY4) return lResult ^ 0x80000000 ^ lX8 ^ lY8;
    if (lX4 | lY4) {
      if (lResult & 0x40000000) return lResult ^ 0xc0000000 ^ lX8 ^ lY8;
      return lResult ^ 0x40000000 ^ lX8 ^ lY8;
    }
    return lResult ^ lX8 ^ lY8;
  }
  function md5F(x, y, z) { return (x & y) | (~x & z); }
  function md5G(x, y, z) { return (x & z) | (y & ~z); }
  function md5H(x, y, z) { return x ^ y ^ z; }
  function md5I(x, y, z) { return y ^ (x | ~z); }
  function md5FF(a, b, c, d, x, s, ac) {
    a = addUnsigned(a, addUnsigned(addUnsigned(md5F(b, c, d), x), ac));
    return addUnsigned(rotateLeft(a, s), b);
  }
  function md5GG(a, b, c, d, x, s, ac) {
    a = addUnsigned(a, addUnsigned(addUnsigned(md5G(b, c, d), x), ac));
    return addUnsigned(rotateLeft(a, s), b);
  }
  function md5HH(a, b, c, d, x, s, ac) {
    a = addUnsigned(a, addUnsigned(addUnsigned(md5H(b, c, d), x), ac));
    return addUnsigned(rotateLeft(a, s), b);
  }
  function md5II(a, b, c, d, x, s, ac) {
    a = addUnsigned(a, addUnsigned(addUnsigned(md5I(b, c, d), x), ac));
    return addUnsigned(rotateLeft(a, s), b);
  }
  function convertToWordArray(s) {
    const utf8 = unescape(encodeURIComponent(s));
    const len = utf8.length;
    const wordsCount = (((len + 8) - ((len + 8) % 64)) / 64 + 1) * 16;
    const words = new Array(wordsCount - 1).fill(0);
    let bytePos = 0;
    let byteCount = 0;
    while (byteCount < len) {
      const wordCount = (byteCount - (byteCount % 4)) / 4;
      bytePos = (byteCount % 4) * 8;
      words[wordCount] |= utf8.charCodeAt(byteCount) << bytePos;
      byteCount++;
    }
    const wordCount = (byteCount - (byteCount % 4)) / 4;
    bytePos = (byteCount % 4) * 8;
    words[wordCount] |= 0x80 << bytePos;
    words[wordsCount - 2] = len << 3;
    words[wordsCount - 1] = len >>> 29;
    return words;
  }
  function wordToHex(lValue) {
    let out = '';
    for (let i = 0; i <= 3; i++) {
      const b = (lValue >>> (i * 8)) & 255;
      out += ('0' + b.toString(16)).slice(-2);
    }
    return out;
  }

  const x = convertToWordArray(str);
  let a = 0x67452301;
  let b = 0xefcdab89;
  let c = 0x98badcfe;
  let d = 0x10325476;

  const S11 = 7, S12 = 12, S13 = 17, S14 = 22;
  const S21 = 5, S22 = 9, S23 = 14, S24 = 20;
  const S31 = 4, S32 = 11, S33 = 16, S34 = 23;
  const S41 = 6, S42 = 10, S43 = 15, S44 = 21;

  for (let k = 0; k < x.length; k += 16) {
    const AA = a, BB = b, CC = c, DD = d;
    a = md5FF(a, b, c, d, x[k + 0], S11, 0xd76aa478);
    d = md5FF(d, a, b, c, x[k + 1], S12, 0xe8c7b756);
    c = md5FF(c, d, a, b, x[k + 2], S13, 0x242070db);
    b = md5FF(b, c, d, a, x[k + 3], S14, 0xc1bdceee);
    a = md5FF(a, b, c, d, x[k + 4], S11, 0xf57c0faf);
    d = md5FF(d, a, b, c, x[k + 5], S12, 0x4787c62a);
    c = md5FF(c, d, a, b, x[k + 6], S13, 0xa8304613);
    b = md5FF(b, c, d, a, x[k + 7], S14, 0xfd469501);
    a = md5FF(a, b, c, d, x[k + 8], S11, 0x698098d8);
    d = md5FF(d, a, b, c, x[k + 9], S12, 0x8b44f7af);
    c = md5FF(c, d, a, b, x[k + 10], S13, 0xffff5bb1);
    b = md5FF(b, c, d, a, x[k + 11], S14, 0x895cd7be);
    a = md5FF(a, b, c, d, x[k + 12], S11, 0x6b901122);
    d = md5FF(d, a, b, c, x[k + 13], S12, 0xfd987193);
    c = md5FF(c, d, a, b, x[k + 14], S13, 0xa679438e);
    b = md5FF(b, c, d, a, x[k + 15], S14, 0x49b40821);

    a = md5GG(a, b, c, d, x[k + 1], S21, 0xf61e2562);
    d = md5GG(d, a, b, c, x[k + 6], S22, 0xc040b340);
    c = md5GG(c, d, a, b, x[k + 11], S23, 0x265e5a51);
    b = md5GG(b, c, d, a, x[k + 0], S24, 0xe9b6c7aa);
    a = md5GG(a, b, c, d, x[k + 5], S21, 0xd62f105d);
    d = md5GG(d, a, b, c, x[k + 10], S22, 0x2441453);
    c = md5GG(c, d, a, b, x[k + 15], S23, 0xd8a1e681);
    b = md5GG(b, c, d, a, x[k + 4], S24, 0xe7d3fbc8);
    a = md5GG(a, b, c, d, x[k + 9], S21, 0x21e1cde6);
    d = md5GG(d, a, b, c, x[k + 14], S22, 0xc33707d6);
    c = md5GG(c, d, a, b, x[k + 3], S23, 0xf4d50d87);
    b = md5GG(b, c, d, a, x[k + 8], S24, 0x455a14ed);
    a = md5GG(a, b, c, d, x[k + 13], S21, 0xa9e3e905);
    d = md5GG(d, a, b, c, x[k + 2], S22, 0xfcefa3f8);
    c = md5GG(c, d, a, b, x[k + 7], S23, 0x676f02d9);
    b = md5GG(b, c, d, a, x[k + 12], S24, 0x8d2a4c8a);

    a = md5HH(a, b, c, d, x[k + 5], S31, 0xfffa3942);
    d = md5HH(d, a, b, c, x[k + 8], S32, 0x8771f681);
    c = md5HH(c, d, a, b, x[k + 11], S33, 0x6d9d6122);
    b = md5HH(b, c, d, a, x[k + 14], S34, 0xfde5380c);
    a = md5HH(a, b, c, d, x[k + 1], S31, 0xa4beea44);
    d = md5HH(d, a, b, c, x[k + 4], S32, 0x4bdecfa9);
    c = md5HH(c, d, a, b, x[k + 7], S33, 0xf6bb4b60);
    b = md5HH(b, c, d, a, x[k + 10], S34, 0xbebfbc70);
    a = md5HH(a, b, c, d, x[k + 13], S31, 0x289b7ec6);
    d = md5HH(d, a, b, c, x[k + 0], S32, 0xeaa127fa);
    c = md5HH(c, d, a, b, x[k + 3], S33, 0xd4ef3085);
    b = md5HH(b, c, d, a, x[k + 6], S34, 0x4881d05);
    a = md5HH(a, b, c, d, x[k + 9], S31, 0xd9d4d039);
    d = md5HH(d, a, b, c, x[k + 12], S32, 0xe6db99e5);
    c = md5HH(c, d, a, b, x[k + 15], S33, 0x1fa27cf8);
    b = md5HH(b, c, d, a, x[k + 2], S34, 0xc4ac5665);

    a = md5II(a, b, c, d, x[k + 0], S41, 0xf4292244);
    d = md5II(d, a, b, c, x[k + 7], S42, 0x432aff97);
    c = md5II(c, d, a, b, x[k + 14], S43, 0xab9423a7);
    b = md5II(b, c, d, a, x[k + 5], S44, 0xfc93a039);
    a = md5II(a, b, c, d, x[k + 12], S41, 0x655b59c3);
    d = md5II(d, a, b, c, x[k + 3], S42, 0x8f0ccc92);
    c = md5II(c, d, a, b, x[k + 10], S43, 0xffeff47d);
    b = md5II(b, c, d, a, x[k + 1], S44, 0x85845dd1);
    a = md5II(a, b, c, d, x[k + 8], S41, 0x6fa87e4f);
    d = md5II(d, a, b, c, x[k + 15], S42, 0xfe2ce6e0);
    c = md5II(c, d, a, b, x[k + 6], S43, 0xa3014314);
    b = md5II(b, c, d, a, x[k + 13], S44, 0x4e0811a1);
    a = md5II(a, b, c, d, x[k + 4], S41, 0xf7537e82);
    d = md5II(d, a, b, c, x[k + 11], S42, 0xbd3af235);
    c = md5II(c, d, a, b, x[k + 2], S43, 0x2ad7d2bb);
    b = md5II(b, c, d, a, x[k + 9], S44, 0xeb86d391);

    a = addUnsigned(a, AA);
    b = addUnsigned(b, BB);
    c = addUnsigned(c, CC);
    d = addUnsigned(d, DD);
  }
  return (wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d)).toLowerCase();
}

function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseSafely(rawText, status) {
  if (!rawText) return {};
  try {
    return JSON.parse(rawText);
  } catch {
    return { rawText, status };
  }
}

function formatNow() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function pushHistory(entry) {
  stateHistory.unshift({
    id: `TLK_${Date.now().toString().slice(-6)}`,
    time: formatNow(),
    ...entry
  });
}

async function postTalk(subPath, payload = {}, authToken = '') {
  const rawAuth = String(authToken || getSavedAuth() || '').trim();
  const headers = {
    'Content-Type': 'application/json;charset=utf-8',
    Accept: 'application/json'
  };
  if (rawAuth) {
    headers.Authorization = rawAuth.toLowerCase().startsWith('bearer ')
      ? rawAuth
      : `Bearer ${rawAuth}`;
  }

  const response = await fetch(`${TALK_ROOT}${subPath}`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify(payload)
  });

  const rawText = await response.text();
  const data = parseSafely(rawText, response.status);

  if (!response.ok) {
    let message = data.message || rawText || `HTTP ${response.status}`;
    if (typeof data.message === 'string' && data.message.trim().startsWith('{')) {
      try {
        const inner = JSON.parse(data.message);
        message = inner.message || message;
      } catch {}
    }
    return {
      ok: false,
      status: response.status,
      code: data.code || String(response.status),
      message,
      raw: data
    };
  }

  return {
    ok: true,
    status: response.status,
    data
  };
}

// ==================== Talk (3 支) ====================

/** 1. POST /Surrounding/rest/talk/sendAIMessage */
export async function talkSendAIMessage(payload = {}, authToken = '') {
  const msg = String(payload.message || '').trim();
  if (getUseMock()) {
    await delay();
    if (!msg) {
      return { ok: false, status: 417, code: '417', message: 'message 不可為空' };
    }
    const reply = `Mock AI 回覆：已收到「${msg}」，建議確認今日報表與 POS 同步狀態。`;
    pushHistory({
      type: 'AI',
      summary: msg,
      status: 'SUCCESS',
      detail: reply
    });
    return { ok: true, data: { code: '00', message: reply } };
  }
  return postTalk('/sendAIMessage', { message: msg }, authToken);
}

/** 2. POST /Surrounding/rest/talk/sendLineMessage */
export async function talkSendLineMessage(payload = {}, authToken = '') {
  const accessToken = String(payload.accessToken || '').trim();
  const message = String(payload.message || '').trim();
  if (getUseMock()) {
    await delay();
    pushHistory({
      type: 'LINE',
      summary: message || accessToken || 'LINE 推播',
      status: 'SUCCESS',
      detail: 'Mock LINE Push 200 OK'
    });
    return { ok: true, data: { code: '00', message: 'finished' } };
  }
  return postTalk('/sendLineMessage', { accessToken, message }, authToken);
}

/** 3. POST /Surrounding/rest/talk/sendRevenueImage */
export async function talkSendRevenueImage(payload = {}, authToken = '') {
  const fromDate = String(payload.fromDate || '').trim();
  const fileName = String(payload.fileName || '').trim();
  const reportType = String(payload.reportType || 'B').trim();
  if (getUseMock()) {
    await delay();
    if (!fileName) {
      return { ok: false, status: 417, code: '417', message: '推播圖檔必須指定檔案名稱' };
    }
    const title = reportTypeTitles[reportType];
    if (!title) {
      return { ok: false, status: 417, code: '417', message: `Wrong sReportType：${reportType}` };
    }
    pushHistory({
      type: 'REVENUE_IMAGE',
      summary: `${reportType} / ${fromDate} / ${fileName}`,
      status: 'SUCCESS',
      detail: `${title}推播完成`
    });
    return { ok: true, data: { code: '00', message: 'finished' } };
  }
  return postTalk('/sendRevenueImage', { fromDate, fileName, reportType }, authToken);
}

export function getMockTalkSnapshot() {
  return stateHistory.map((item) => ({ ...item }));
}