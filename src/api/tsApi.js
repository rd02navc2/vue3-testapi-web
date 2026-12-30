// src/api/tsApi.js
import {
  mockNcccBatch,
  mockOoaOrders,
  mockPgOrders,
  mockPpCards
} from './mock/tsMockData.js';

const MOCK_STORAGE_KEY = 'ts_dashboard_use_mock';
const TS_ROOT = '/Surrounding/rest/ts';

let stateOoa = Object.fromEntries(
  Object.entries(mockOoaOrders).map(([k, v]) => [k, { ...v }])
);
let statePpCards = mockPpCards.map((c) => ({ ...c }));
let statePg = Object.fromEntries(
  Object.entries(mockPgOrders).map(([k, v]) => [k, { ...v }])
);
let stateNcccBatch = {
  ...mockNcccBatch,
  detail: mockNcccBatch.detail.map((d) => ({ ...d }))
};

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setUseMock(flag) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(flag)));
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

async function requestApi(fullPath, options = {}) {
  const response = await fetch(fullPath, {
    method: options.method || 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(options.headers || {})
    },
    body: options.body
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

function postJson(subPath, payload) {
  return requestApi(`${TS_ROOT}${subPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(payload ?? {})
  });
}

// ==================== OOA (9 支) ====================

/** 1. POST /Surrounding/rest/ts/OOA/AIRobot */
export async function ooaAIRobot(payload = {}) {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: { code: '00', message: 'AI Robot Mock 已處理' } };
  }
  return postJson('/OOA/AIRobot', payload);
}

/** 2. POST /Surrounding/rest/ts/OOA/ITRobot */
export async function ooaITRobot(payload = {}) {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: { code: '00', message: 'IT Robot Mock 已處理' } };
  }
  return postJson('/OOA/ITRobot', payload);
}

/** 3. POST /Surrounding/rest/ts/OOA/echo */
export async function ooaEcho(payload = {}) {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: { code: '00', message: 'Echo Mock 已回覆', echo: payload } };
  }
  return postJson('/OOA/echo', payload);
}

/** 4. POST /Surrounding/rest/ts/OOA/getPaymentUrl */
export async function ooaGetPaymentUrl(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || `OOA_${Date.now()}`).trim();
    const record = stateOoa[orderNo] || {
      ...mockOoaOrders.OOA20261229001,
      order_no: orderNo,
      payment_type: payload.payment_type || 'LINEPAY',
      amt: Number(payload.amt ?? 0),
      paymentStatus: 'PENDING'
    };
    record.payment_type = payload.payment_type || record.payment_type;
    record.amt = Number(payload.amt ?? record.amt);
    stateOoa[orderNo] = record;
    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        sOrderNO: orderNo,
        sWebUrl: record.webUrl,
        sAndroidUrl: record.androidUrl,
        sIOSUrl: record.iosUrl
      }
    };
  }
  return postJson('/OOA/getPaymentUrl', payload);
}

/** 5. POST /Surrounding/rest/ts/OOA/refund */
export async function ooaRefund(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || '').trim();
    const hit = stateOoa[orderNo];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無 OOA 訂單 ${orderNo}` };
    }
    hit.new_order_no = payload.new_order_no || `${orderNo}_REF`;
    hit.refund_amt = Number(payload.refund_amt ?? hit.amt);
    hit.refundStatus = 'REFUNDED';
    hit.refundDateTime = '2026-12-29 18:00:00';
    hit.statusCode = '0001';
    hit.statusMessage = '交易退貨';
    return { ok: true, data: { code: '00', message: 'finished' } };
  }
  return postJson('/OOA/refund', payload);
}

/** 6. POST /Surrounding/rest/ts/OOA/query */
export async function ooaQuery(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || '').trim();
    const hit = stateOoa[orderNo];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無 OOA 訂單 ${orderNo}` };
    }
    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        sPaymentStatus: hit.paymentStatus,
        sPaymentDateTime: hit.paymentDateTime,
        sRefundStatus: hit.refundStatus,
        sRefundDateTime: hit.refundDateTime
      }
    };
  }
  return postJson('/OOA/query', payload);
}

/** 7. GET /Surrounding/rest/ts/OOA/getConfirm?merchanttradeno=... */
export async function ooaGetConfirm(merchantTradeNo) {
  const orderNo = String(merchantTradeNo || '').trim();
  if (getUseMock()) {
    await delay();
    const hit = stateOoa[orderNo];
    if (hit) hit.statusCode = '0003';
    return { ok: true, data: { code: '00', message: '<html><body>ok</body></html>', orderNo } };
  }
  const qs = new URLSearchParams({ merchanttradeno: orderNo });
  return requestApi(`${TS_ROOT}/OOA/getConfirm?${qs.toString()}`);
}

/** 8. GET /Surrounding/rest/ts/OOA/getNotify?merchanttradeno=...&rtncode=...&rtnmsg=... */
export async function ooaGetNotify(params = {}) {
  const orderNo = String(params.merchanttradeno || '').trim();
  const rtnCode = String(params.rtncode || '000').trim();
  const rtnMsg = String(params.rtnmsg || 'Success').trim();
  if (getUseMock()) {
    await delay();
    const hit = stateOoa[orderNo];
    if (hit) {
      hit.paymentStatus = rtnCode === '000' ? 'PAID' : 'FAILED';
      hit.statusCode = rtnCode === '000' ? '00' : rtnCode;
      hit.statusMessage = rtnMsg;
    }
    return { ok: true, data: { code: '00', message: 'Notify Mock 已更新', orderNo, rtnCode } };
  }
  const qs = new URLSearchParams({
    merchanttradeno: orderNo,
    rtncode: rtnCode,
    rtnmsg: rtnMsg
  });
  return requestApi(`${TS_ROOT}/OOA/getNotify?${qs.toString()}`);
}

/** 9. POST /Surrounding/rest/ts/OOA/getStatus */
export async function ooaGetStatus(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || '').trim();
    const hit = stateOoa[orderNo];
    if (!hit) {
      return { ok: true, data: { code: '9999', message: '查無訂單交易資料' } };
    }
    return { ok: true, data: { code: hit.statusCode, message: hit.statusMessage } };
  }
  return postJson('/OOA/getStatus', payload);
}

// ==================== PP (8 支) ====================

/** 10. POST /Surrounding/rest/ts/PP/getPaymentBarcode */
export async function ppGetPaymentBarcode(payload = {}) {
  if (getUseMock()) {
    await delay();
    const card = statePpCards[0] || mockPpCards[0];
    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        memberId: payload.member_id || card.memberId,
        cardToken: payload.card_token || card.cardToken,
        barcode: card.barcode,
        expDate: card.expDate
      }
    };
  }
  return postJson('/PP/getPaymentBarcode', payload);
}

/** 11. POST /Surrounding/rest/ts/PP/getCreditCardStatus */
export async function ppGetCreditCardStatus(payload = {}) {
  if (getUseMock()) {
    await delay();
    const hit =
      statePpCards.find((c) => c.orderNo === payload.order_no) || statePpCards[0];
    return { ok: true, data: { code: '00', message: 'finished', ...hit } };
  }
  return postJson('/PP/getCreditCardStatus', payload);
}

/** 12. POST /Surrounding/rest/ts/PP/deleteCreditCardAuth */
export async function ppDeleteCreditCardAuth(payload = {}) {
  if (getUseMock()) {
    await delay();
    statePpCards = statePpCards.filter((c) => c.cardToken !== payload.card_token);
    return { ok: true, data: { code: '00', message: 'finished' } };
  }
  return postJson('/PP/deleteCreditCardAuth', payload);
}

/** 13. POST /Surrounding/rest/ts/PP/getCreditCardList */
export async function ppGetCreditCardList(payload = {}) {
  if (getUseMock()) {
    await delay();
    const memberId = String(payload.member_id || '').trim();
    const list = memberId
      ? statePpCards.filter((c) => c.memberId === memberId)
      : statePpCards;
    return {
      ok: true,
      data: { code: '00', message: 'finished', lResultData: list.map((c) => ({ ...c })) }
    };
  }
  return postJson('/PP/getCreditCardList', payload);
}

/** 14. POST /Surrounding/rest/ts/PP/getCardPage */
export async function ppGetCardPage(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || `PP_${Date.now()}`).trim();
    statePpCards.unshift({
      orderNo,
      memberId: payload.member_id || 'M001',
      cardToken: `TOK_${Date.now()}`,
      bankNo: '822',
      cardName: '台新綁卡中',
      cardNumber: '4563-****-****-9999',
      cardStatus: 'INIT',
      cardType: payload.payment_type || '04',
      barcode: '988012299999',
      expDate: '20261231',
      hppUrl: 'https://mock.example.com/pp/3d'
    });
    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        sOrderNO: orderNo,
        sCardAuthUrl: 'https://mock.example.com/pp/bind'
      }
    };
  }
  return postJson('/PP/getCardPage', payload);
}

/** 15. POST /Surrounding/rest/ts/PP/getResult (清單需求保留；Controller 未宣告時走真實呼叫) */
export async function ppGetResult(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.OrderNo || payload.order_no || '').trim();
    const hit = statePpCards.find((c) => c.orderNo === orderNo);
    if (hit) hit.cardStatus = 'ACTIVE';
    return { ok: true, data: { OrderNo: orderNo, IsSuccess: true, message: 'Mock 綁卡結果已確認' } };
  }
  return postJson('/PP/getResult', payload);
}

/** 16. POST /Surrounding/rest/ts/PP/get3DResult */
export async function ppGet3DResult(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(
      payload?.RequestParams?.MerchantTradeNo || payload.MerchantTradeNo || ''
    ).trim();
    const hit = statePpCards.find((c) => c.orderNo === orderNo);
    if (hit) hit.cardStatus = 'ACTIVE';
    return { ok: true, data: { MerchantTradeNo: orderNo, IsSuccess: true } };
  }
  return postJson('/PP/get3DResult', payload);
}

/** 17. POST /Surrounding/rest/ts/PP/get3DPage */
export async function ppGet3DPage(payload = {}) {
  if (getUseMock()) {
    await delay();
    const hit =
      statePpCards.find((c) => c.memberId === payload.memberId) || statePpCards[0];
    return {
      ok: true,
      data: {
        code: hit ? '00' : '404',
        message: hit ? 'finished' : '會員交易資料尚未產生',
        member_id: payload.memberId,
        barcode: payload.barcode,
        order_no: hit?.orderNo || '',
        hpp_url: hit?.hppUrl || ''
      }
    };
  }
  return postJson('/PP/get3DPage', payload);
}

// ==================== PG (12 支) ====================

/** 18. POST /Surrounding/rest/ts/PG/auth */
export async function pgAuth(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || `PG_${Date.now()}`).trim();
    statePg[orderNo] = {
      ...mockPgOrders.PG20261229001,
      ...payload,
      order_no: orderNo,
      orderStatus: '02',
      orderStatusDesc: '已授權',
      statusCode: '00',
      statusMessage: 'finished'
    };
    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        sOrderNO: orderNo,
        sHppUrl: statePg[orderNo].hppUrl
      }
    };
  }
  return postJson('/PG/auth', payload);
}

/** 19. POST /Surrounding/rest/ts/PG/authCancel */
export async function pgAuthCancel(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || '').trim();
    const hit = statePg[orderNo];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無 PG 訂單 ${orderNo}` };
    }
    hit.orderStatus = '12';
    hit.orderStatusDesc = '訂單已取消';
    hit.statusCode = '0001';
    hit.statusMessage = '交易取消';
    return { ok: true, data: { code: '00', message: 'finished' } };
  }
  return postJson('/PG/authCancel', payload);
}

/** 20. POST /Surrounding/rest/ts/PG/refund */
export async function pgRefund(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || '').trim();
    const hit = statePg[orderNo];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無 PG 訂單 ${orderNo}` };
    }
    hit.orderStatus = '06';
    hit.orderStatusDesc = '已退貨';
    hit.refundTransAmt = String(payload.amt ?? hit.amt);
    hit.refundDate = '20261229';
    hit.statusCode = '0002';
    hit.statusMessage = '交易退貨';
    return { ok: true, data: { code: '00', message: 'finished' } };
  }
  return postJson('/PG/refund', payload);
}

/** 21. POST /Surrounding/rest/ts/PG/refundCancel */
export async function pgRefundCancel(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || '').trim();
    const hit = statePg[orderNo];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無 PG 訂單 ${orderNo}` };
    }
    hit.orderStatus = '02';
    hit.orderStatusDesc = '已授權';
    hit.statusCode = '00';
    hit.statusMessage = 'finished';
    return { ok: true, data: { code: '00', message: 'finished' } };
  }
  return postJson('/PG/refundCancel', payload);
}

/** 22. POST /Surrounding/rest/ts/PG/query */
export async function pgQuery(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || '').trim();
    const hit = statePg[orderNo];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無 PG 訂單 ${orderNo}` };
    }
    return {
      ok: true,
      data: {
        code: '00',
        message: 'finished',
        sRetCode: hit.retCode,
        sRetMsg: hit.retMsg,
        sOrderStatus: hit.orderStatus,
        sOrderStatusDesc: hit.orderStatusDesc,
        sTxAmt: hit.txAmt,
        sRefundTransAmt: hit.refundTransAmt,
        sRefundDate: hit.refundDate
      }
    };
  }
  return postJson('/PG/query', payload);
}

/** 23. POST /Surrounding/rest/ts/PG/getPostBack (application/x-www-form-urlencoded) */
export async function pgGetPostBack(params = {}) {
  const form = new URLSearchParams({
    s_mid: String(params.s_mid || 'MID001'),
    ret_code: String(params.ret_code || '00'),
    tx_type: String(params.tx_type || '1'),
    order_no: String(params.order_no || ''),
    ret_msg: String(params.ret_msg || 'Success'),
    auth_id_resp: String(params.auth_id_resp || ''),
    carrierId2: String(params.carrierId2 || '')
  });

  if (getUseMock()) {
    await delay();
    const hit = statePg[params.order_no];
    if (hit) {
      hit.retCode = params.ret_code || '00';
      hit.retMsg = params.ret_msg || 'Success';
    }
    return { ok: true, data: { code: '00', message: 'PostBack Mock 已更新' } };
  }

  return requestApi(`${TS_ROOT}/PG/getPostBack`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: form.toString()
  });
}

/** 24. POST /Surrounding/rest/ts/PG/getStatus */
export async function pgGetStatus(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || '').trim();
    const hit = statePg[orderNo];
    if (!hit) {
      return { ok: true, data: { code: '9999', message: '查無訂單交易資料' } };
    }
    return { ok: true, data: { code: hit.statusCode, message: hit.statusMessage } };
  }
  return postJson('/PG/getStatus', payload);
}

/** 25. POST /Surrounding/rest/ts/PG/ncccauth */
export async function pgNcccAuth(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || `NCCC_${Date.now()}`).trim();
    statePg[orderNo] = {
      ...mockPgOrders.PG20261229001,
      ...payload,
      order_no: orderNo,
      card_type: '1',
      orderStatus: '02',
      orderStatusDesc: 'NCCC 已授權',
      statusCode: '00',
      statusMessage: 'SUCCESS'
    };
    return {
      ok: true,
      data: {
        code: '00',
        message: 'SUCCESS',
        sOrderNO: orderNo,
        sHppUrl: 'https://mock.example.com/nccc/hpp'
      }
    };
  }
  return postJson('/PG/ncccauth', payload);
}

/** 26. POST /Surrounding/rest/ts/PG/ncccauthCancel */
export async function pgNcccAuthCancel(payload = {}) {
  if (getUseMock()) {
    await delay();
    const orderNo = String(payload.order_no || '').trim();
    const hit = statePg[orderNo];
    if (!hit) {
      return { ok: false, status: 404, code: '404', message: `查無 NCCC 訂單 ${orderNo}` };
    }
    hit.orderStatus = '12';
    hit.orderStatusDesc = 'NCCC 已取消';
    return { ok: true, data: { code: '00', message: 'SUCCESS' } };
  }
  return postJson('/PG/ncccauthCancel', payload);
}

/** 27. GET /Surrounding/rest/ts/PG/getNCCCPostBack?KEY=... */
export async function pgGetNCCCPostBack(key) {
  const k = String(key || '').trim();
  if (getUseMock()) {
    await delay();
    return { ok: true, data: { code: '00', message: 'NCCC PostBack Mock 完成', key: k } };
  }
  const qs = new URLSearchParams({ KEY: k });
  return requestApi(`${TS_ROOT}/PG/getNCCCPostBack?${qs.toString()}`);
}

/** 28. POST /Surrounding/rest/ts/PG/ncccupload */
export async function pgNcccUpload(payload = {}) {
  if (getUseMock()) {
    await delay();
    stateNcccBatch = {
      ...stateNcccBatch,
      mid: payload.mid || stateNcccBatch.mid,
      send_date: payload.send_date || stateNcccBatch.send_date,
      serial_no: payload.serial_no || stateNcccBatch.serial_no,
      total_cnt: Number(payload.total_cnt ?? stateNcccBatch.total_cnt),
      amt: Number(payload.amt ?? stateNcccBatch.amt),
      upload_message: 'Mock NCCC 上傳完成'
    };
    return {
      ok: true,
      data: { code: '00', message: 'SUCCESS', upload_message: stateNcccBatch.upload_message }
    };
  }
  return postJson('/PG/ncccupload', payload);
}

/** 29. POST /Surrounding/rest/ts/PG/ncccdownload */
export async function pgNcccDownload(payload = {}) {
  if (getUseMock()) {
    await delay();
    return { ok: true, data: { ...stateNcccBatch } };
  }
  return postJson('/PG/ncccdownload', payload);
}

export function getMockTsSnapshot() {
  return {
    ooaOrders: Object.values(stateOoa).map((o) => ({ ...o })),
    ppCards: statePpCards.map((c) => ({ ...c })),
    pgOrders: Object.values(statePg).map((p) => ({ ...p })),
    ncccBatch: { ...stateNcccBatch }
  };
}