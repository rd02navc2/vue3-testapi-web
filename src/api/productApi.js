// src/api/productApi.js
import { mockProducts, STATUS_MAP } from './mock/productMockData.js';

const MOCK_STORAGE_KEY = 'yahoo_product_use_mock';
const BASE_URL = '/Yahoo/rest';
const PRODUCT_BASE_URL = `${BASE_URL}/Product`;

export function getUseMock() {
  const saved = localStorage.getItem(MOCK_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setUseMock(flag) {
  localStorage.setItem(MOCK_STORAGE_KEY, String(Boolean(flag)));
}

function delay(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function calcCommissionRate(salePrice, costPrice) {
  const sale = Number(salePrice) || 0;
  const cost = Number(costPrice) || 0;
  if (sale <= 0) return 0;
  const rate = Math.round(((sale - cost) / sale) * 100) / 100;
  return Math.round(rate * 100);
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      ...(options.headers || {})
    },
    ...options
  });

  const rawText = await response.text();
  const contentType = response.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    throw new Error(
      `預期 JSON 但收到 ${contentType || 'unknown'} (HTTP ${response.status}) @ ${url}：${rawText.slice(0, 200)}`
    );
  }

  const data = rawText ? JSON.parse(rawText) : {};
  if (!response.ok && data.Success === undefined) {
    return {
      Success: 'N',
      ErrorMessage: data.ErrorMessage || `HTTP ${response.status}`
    };
  }
  return data;
}

export async function submitProductAction(payload) {
  if (getUseMock()) {
    await delay();
    const { action, select_data = [] } = payload;

    try {
      for (const item of select_data) {
        const idx = mockProducts.findIndex(
          (p) =>
            p.c_no === item.c_no &&
            p.CustomizedMainProductId === item.CustomizedMainProductId
        );
        if (idx === -1) {
          throw new Error(`${item.CustomizedMainProductId} 找不到對應的商品資料`);
        }

        const prod = mockProducts[idx];

        if (action === 'ApproveOn') {
          if (prod.status_id !== '0' && prod.status_id !== '00') {
            throw new Error(
              `${item.CustomizedMainProductId} 本筆資料不在審核狀態，無法核准上架`
            );
          }
          prod.status_id = '1';
          prod.status_name = STATUS_MAP['1'];
          if (!prod.ProductId) {
            prod.ProductId = `${item.platform.charAt(0)}${Date.now().toString().slice(-6)}`;
          }
        } else if (action === 'Off') {
          prod.status_id = '2';
          prod.status_name = STATUS_MAP['2'];
        } else if (action === 'ReOn') {
          prod.status_id = '1';
          prod.status_name = STATUS_MAP['1'];
        } else if (action === 'Delete') {
          if (prod.status_id === '1') {
            throw new Error(
              `${item.CustomizedMainProductId} 本筆資料還在上架的狀態，不允許刪除`
            );
          }
          mockProducts.splice(idx, 1);
        }
      }
      return { Success: 'Y' };
    } catch (err) {
      return { Success: 'N', ErrorMessage: err.message };
    }
  }

  return requestJson(`${PRODUCT_BASE_URL}/submit`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function getProductList(params = {}) {
  const page = Number(params.page) || 1;
  const rows = Number(params.rows) || 10;

  if (getUseMock()) {
    await delay();
    const { platform = '', key = '', status_id = '' } = params;

    const filtered = mockProducts.filter((item) => {
      if (platform && item.platform !== platform) return false;
      if (status_id && item.status_id !== status_id) return false;
      if (key) {
        const kw = key.toLowerCase();
        const match =
          (item.ProductId || '').toLowerCase().includes(kw) ||
          (item.CustomizedMainProductId || '').toLowerCase().includes(kw) ||
          (item.ProductName || '').toLowerCase().includes(kw);
        if (!match) return false;
      }
      return true;
    });

    const totalRecords = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / rows));
    const start = (page - 1) * rows;
    const pagedRows = filtered.slice(start, start + rows).map((p) => ({
      ...p,
      CommissionRate: calcCommissionRate(p.SalePrice, p.CostPrice)
    }));

    return {
      page,
      total: totalPages,
      records: totalRecords,
      Success: 'Y',
      rows: pagedRows
    };
  }

  const query = new URLSearchParams({
    page: String(page),
    rows: String(rows)
  });

  // 配合目前 ProductController 以 POST + JSON body 讀取查詢條件
  return requestJson(`${PRODUCT_BASE_URL}/getProduct?${query.toString()}`, {
    method: 'POST',
    body: JSON.stringify({
      platform: params.platform || 'momo',
      status_id: params.status_id || '',
      key: params.key || ''
    })
  });
}

export async function saveProduct(payload) {
  if (getUseMock()) {
    await delay();
    try {
      const cNo = (payload.c_no || 'C001').trim();
      const rawId = (payload.CustomizedMainProductId || '').trim();
      const mainId = `${cNo}-${rawId}`;
      const productName = payload.ProductName || '';
      const briefDesc = payload.brief_desc || '';
      const detailDesc = payload.detail_desc || '';

      if (productName.length > 130) {
        throw new Error(`商品名稱 ${productName} 超過 130 個字元`);
      }
      if (detailDesc.length > 4000) {
        throw new Error('商品介紹不得超過 4000 個字元');
      }
      if (briefDesc.length > 50) {
        throw new Error('商品簡述不得超過 50 個字元');
      }
      if (mainId.length > 30) {
        throw new Error(`商品主貨號 ${mainId} 超過 30 個字元`);
      }

      const exists = mockProducts.some(
        (p) => p.c_no === cNo && p.CustomizedMainProductId === mainId
      );
      if (exists) {
        throw new Error(`商品主貨號 ${mainId} 已經存在`);
      }

      const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 19);
      const primaryPlatform =
        payload.Yahoo === 'Y'
          ? 'Yahoo'
          : payload.Rakuten === 'Y'
          ? 'Rakuten'
          : payload.PChome === 'Y'
          ? 'PChome'
          : 'momo';

      mockProducts.unshift({
        platform: primaryPlatform,
        status_id: '0',
        status_name: STATUS_MAP['0'],
        c_no: cNo,
        c_name: 'Mock 廠商名稱',
        CustomizedMainProductId: mainId,
        ProductId: '',
        ProductName: productName,
        MarketPrice: Number(payload.MarketPrice) || 0,
        SalePrice: Number(payload.SalePrice) || 0,
        CostPrice: Number(payload.CostPrice) || 0,
        Stock: String(payload.inv_qty || '0'),
        CommissionRate: calcCommissionRate(payload.SalePrice, payload.CostPrice),
        access_id: 'davidchung',
        access_date: nowStr,
        ...payload
      });

      return { Success: 'Y' };
    } catch (err) {
      return { Success: 'N', ErrorMessage: err.message };
    }
  }

  return requestJson(`${PRODUCT_BASE_URL}/saveProduct`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function saveUpdProduct(payload) {
  if (getUseMock()) {
    await delay();
    try {
      const cNo = (payload.c_no || 'C001').trim();
      const rawId = (payload.CustomizedMainProductId || '').trim();
      const mainId = rawId.startsWith(`${cNo}-`) ? rawId : `${cNo}-${rawId}`;

      if ((payload.ProductName || '').length > 130) {
        throw new Error(`商品名稱 ${payload.ProductName} 超過 130 個字元`);
      }
      if ((payload.brief_desc || '').length > 50) {
        throw new Error('商品簡述不得超過 50 個字元');
      }
      if ((payload.detail_desc || '').length > 4000) {
        throw new Error('商品介紹不得超過 4000 個字元');
      }

      const target = mockProducts.find(
        (p) => p.c_no === cNo && p.CustomizedMainProductId === mainId
      );
      if (!target) {
        throw new Error(`找不到商品主貨號 ${mainId}`);
      }

      const coreChanged =
        target.ProductName !== payload.ProductName ||
        Number(target.MarketPrice) !== Number(payload.MarketPrice) ||
        Number(target.SalePrice) !== Number(payload.SalePrice) ||
        Number(target.CostPrice) !== Number(payload.CostPrice);

      Object.assign(target, {
        ProductName: payload.ProductName,
        MarketPrice: Number(payload.MarketPrice) || 0,
        SalePrice: Number(payload.SalePrice) || 0,
        CostPrice: Number(payload.CostPrice) || 0,
        Stock: String(payload.inv_qty ?? target.Stock),
        brief_desc: payload.brief_desc ?? target.brief_desc,
        detail_desc: payload.detail_desc ?? target.detail_desc,
        CommissionRate: calcCommissionRate(payload.SalePrice, payload.CostPrice),
        access_date: new Date().toISOString().replace('T', ' ').slice(0, 19)
      });

      const ret = {};
      if (target.status_id !== '0' && target.status_id !== '00' && coreChanged) {
        target.status_id = '00';
        target.status_name = STATUS_MAP['00'];
        if (payload.Yahoo === 'Y') ret.Success = 'R';
        if (payload.Rakuten === 'Y') ret.Success_Rakuten = 'R';
        if (payload.PChome === 'Y') ret.Success_PChome = 'R';
        if (payload.momo === 'Y') ret.Success_momo = 'R';
      } else {
        if (payload.Yahoo === 'Y') ret.Success = 'Y';
        if (payload.Rakuten === 'Y') ret.Success_Rakuten = 'Y';
        if (payload.PChome === 'Y') ret.Success_PChome = 'Y';
        if (payload.momo === 'Y') ret.Success_momo = 'Y';
      }
      if (Object.keys(ret).length === 0) ret.Success = 'Y';

      return ret;
    } catch (err) {
      return { Success: 'N', ErrorMessage: err.message };
    }
  }

  return requestJson(`${PRODUCT_BASE_URL}/saveUpdProduct`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function uploadProductImage(file, cNo = 'C001') {
  if (!file) {
    return { Success: 'N', ErrorMessage: '上傳檔案為空' };
  }
  if (file.size > 1048576) {
    return {
      Success: 'N',
      ErrorMessage: `${file.name} 圖檔超過 1M，無法上傳`
    };
  }

  if (getUseMock()) {
    await delay();
    const ts = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 17);
    const fileName = `${ts}.jpg`;
    return {
      Success: 'Y',
      ImageURL: 'https://mock-cdn.beyondplaza.com.tw/uploads',
      CNO: cNo,
      FileName: fileName
    };
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('c_no', cNo);

  const response = await fetch(`${PRODUCT_BASE_URL}/uploadImage`, {
    method: 'POST',
    credentials: 'include',
    body: formData
  });
  const rawText = await response.text();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      `預期 JSON 但收到 ${contentType || 'unknown'} (HTTP ${response.status}) @ ${PRODUCT_BASE_URL}/uploadImage：${rawText.slice(0, 200)}`
    );
  }
  return rawText ? JSON.parse(rawText) : {};
}

export async function getProductById(params) {
  if (getUseMock()) {
    await delay();
    const found = mockProducts.find(
      (p) =>
        p.c_no === params.c_no &&
        p.CustomizedMainProductId === params.CustomizedMainProductId
    );
    if (!found) {
      return { Success: 'N', ErrorMessage: '查無此商品資料' };
    }
    return {
      ...found,
      Success: 'Y'
    };
  }

  // 配合目前 ProductController 以 POST + JSON body 讀取 c_no 與 CustomizedMainProductId
  return requestJson(`${PRODUCT_BASE_URL}/getProductById`, {
    method: 'POST',
    body: JSON.stringify({
      c_no: params.c_no,
      CustomizedMainProductId: params.CustomizedMainProductId
    })
  });
}