// src/api/mock/budgetMock.js
const knownCounters = {
  C001: { floor: '1F', dept_id: 'D01', dept_name: '化妝品部', counter_name: 'SK-II' },
  C002: { floor: '2F', dept_id: 'D02', dept_name: '女裝部', counter_name: 'ZARA' },
  C003: { floor: 'B2', dept_id: 'D09', dept_name: '餐飲部', counter_name: '藏壽司' },
};

export const mockBudgetStore = {
  reach100List: [
    {
      floor: '1F',
      dept_id: 'D01',
      dept_name: '化妝品部',
      counter_id: 'C001',
      counter_name: 'SK-II',
      org_name: '百貨本館',
      sale_s_date: '2026-12-01',
      sale_e_date: '2026-12-31',
      gross_profit_rate: 28,
      remark: '週年慶加碼達標',
    },
  ],
  otherSaleList: [
    {
      sn: 1,
      sale_name: '特賣會場外收入',
      sale_date: '2026-12-20',
      sale_amt: 185000,
      remark: 'B1 連通口檔期',
    },
    {
      sn: 2,
      sale_name: '贈品券核銷調整',
      sale_date: '2026-12-28',
      sale_amt: 42000,
      remark: '月底對帳',
    },
  ],
  saleUpdateList: [
    {
      floor: '2F',
      dept_id: 'D02',
      dept_name: '女裝部',
      counter_id: 'C002',
      counter_name: 'ZARA',
      org_name: '百貨本館',
      sale_s_date: '2026-12-25',
      old_sale_update_amt: 520000,
      new_sale_update_amt: 565000,
      diff_sale_update_amt: 45000,
      new_gross_profit: 141250,
      remark: 'POS 補登',
    },
  ],
  nextOtherSaleSn: 3,
};

export function buildMockGetReach100Counter(params = {}) {
  const counterId = String(params.counter_id || '').trim();
  const sDate = String(params.sale_s_date || '').trim();
  const eDate = String(params.sale_e_date || '').trim();

  let rows = mockBudgetStore.reach100List.map((r) => ({ ...r }));
  if (counterId) {
    rows = rows.filter((r) => r.counter_id === counterId);
    if (sDate) rows = rows.filter((r) => r.sale_s_date === sDate);
    if (eDate) rows = rows.filter((r) => r.sale_e_date === eDate);
  }
  return { Success: 'Y', mock: true, rows };
}

export function buildMockAddReach100Counter(params = {}) {
  const counterId = String(params.counter_id || '').trim();
  if (!counterId) {
    return { Success: 'N', ErrorMessage: '缺少必要參數 counter_id' };
  }
  const counterInfo = knownCounters[counterId] || {
    floor: params.floor || '1F',
    dept_id: params.dept_id || 'D00',
    dept_name: params.dept_name || '一般部門',
    counter_name: params.counter_name || `專櫃 ${counterId}`,
  };
  const saleSDate = params.sale_s_date || '2026-12-01';
  const saleEDate = params.sale_e_date || '2026-12-31';
  const orgName = params.org_name || '百貨本館';
  const grossProfitRate = Number(params.gross_profit_rate ?? 0);

  const record = {
    floor: counterInfo.floor,
    dept_id: counterInfo.dept_id,
    dept_name: counterInfo.dept_name,
    counter_id: counterId,
    counter_name: counterInfo.counter_name,
    org_name: orgName,
    sale_s_date: saleSDate,
    sale_e_date: saleEDate,
    gross_profit_rate: grossProfitRate,
    remark: params.remark || '',
  };

  const idx = mockBudgetStore.reach100List.findIndex(
    (r) => r.counter_id === counterId && r.sale_s_date === saleSDate && r.sale_e_date === saleEDate
  );
  if (idx >= 0) {
    mockBudgetStore.reach100List[idx] = record;
  } else {
    mockBudgetStore.reach100List.push(record);
  }

  return { Success: 'Y', mock: true, ...record };
}

export function buildMockDelReach100Counter(params = {}) {
  const counterId = String(params.counter_id || '').trim();
  const saleSDate = String(params.sale_s_date || '').trim();
  const saleEDate = String(params.sale_e_date || '').trim();

  const beforeLen = mockBudgetStore.reach100List.length;
  mockBudgetStore.reach100List = mockBudgetStore.reach100List.filter(
    (r) => !(r.counter_id === counterId && (!saleSDate || r.sale_s_date === saleSDate) && (!saleEDate || r.sale_e_date === saleEDate))
  );
  if (mockBudgetStore.reach100List.length === beforeLen) {
    return { Success: 'N', ErrorMessage: `${counterId} 專櫃資料不存在` };
  }
  return { Success: 'Y', mock: true, counter_id: counterId };
}

export function buildMockGetAllOtherSale() {
  return {
    Success: 'Y',
    mock: true,
    rows: mockBudgetStore.otherSaleList.map((r) => ({ ...r })),
  };
}

export function buildMockAddOtherSale(params = {}) {
  const snNum = Number(params.sn || 0);
  const saleName = String(params.sale_name || '').trim();
  const saleDate = String(params.sale_date || '').trim();
  const saleAmt = Number(params.sale_amt ?? 0);

  if (snNum > 0) {
    const idx = mockBudgetStore.otherSaleList.findIndex((r) => Number(r.sn) === snNum);
    if (idx >= 0) {
      mockBudgetStore.otherSaleList[idx] = {
        ...mockBudgetStore.otherSaleList[idx],
        sale_name: saleName,
        sale_date: saleDate,
        sale_amt: saleAmt,
      };
      return { Success: 'Y', mock: true, sn: snNum };
    }
  }

  const newSn = mockBudgetStore.nextOtherSaleSn++;
  mockBudgetStore.otherSaleList.unshift({
    sn: newSn,
    sale_name: saleName,
    sale_date: saleDate,
    sale_amt: saleAmt,
    remark: params.remark || '',
  });
  return { Success: 'Y', mock: true, sn: newSn };
}

export function buildMockDelOtherSale(params = {}) {
  const snNum = Number(params.sn || 0);
  mockBudgetStore.otherSaleList = mockBudgetStore.otherSaleList.filter((r) => Number(r.sn) !== snNum);
  return { Success: 'Y', mock: true, sn: snNum };
}

export function buildMockGetSaleUpdate(params = {}) {
  const counterId = String(params.counter_id || '').trim();
  const saleSDate = String(params.sale_s_date || '').trim();

  let rows = mockBudgetStore.saleUpdateList.map((r) => ({ ...r }));
  if (counterId) {
    rows = rows.filter((r) => r.counter_id === counterId);
    if (saleSDate) rows = rows.filter((r) => r.sale_s_date === saleSDate);
  }
  return { Success: 'Y', mock: true, rows };
}

export function buildMockAddSaleUpdate(params = {}) {
  const counterId = String(params.counter_id || '').trim();
  const saleSDate = String(params.sale_s_date || '').trim();
  if (!counterId) {
    return { Success: 'N', ErrorMessage: '缺少必要參數 counter_id' };
  }

  const exists = mockBudgetStore.saleUpdateList.some(
    (r) => r.counter_id === counterId && r.sale_s_date === saleSDate
  );
  if (exists) {
    return { Success: 'N', ErrorMessage: '無法修改資料，請洽資訊人員' };
  }

  const counterInfo = knownCounters[counterId] || {
    floor: params.floor || '1F',
    dept_id: params.dept_id || 'D00',
    dept_name: params.dept_name || '一般部門',
    counter_name: params.counter_name || `專櫃 ${counterId}`,
  };
  const oldAmt = Number(params.old_sale_update_amt ?? 0);
  const newAmt = Number(params.new_sale_update_amt ?? 0);
  const diffAmt = newAmt - oldAmt;
  const newGrossProfit = Number(params.new_gross_profit ?? 0);

  const record = {
    floor: counterInfo.floor,
    dept_id: counterInfo.dept_id,
    dept_name: counterInfo.dept_name,
    counter_id: counterId,
    counter_name: counterInfo.counter_name,
    org_name: params.org_name || '百貨本館',
    sale_s_date: saleSDate,
    old_sale_update_amt: oldAmt,
    new_sale_update_amt: newAmt,
    diff_sale_update_amt: diffAmt,
    new_gross_profit: newGrossProfit,
    remark: params.remark || '',
  };

  mockBudgetStore.saleUpdateList.unshift(record);
  return { Success: 'Y', mock: true, ...record };
}

export function buildMockDelSaleUpdate(params = {}) {
  const counterId = String(params.counter_id || '').trim();
  const saleSDate = String(params.sale_s_date || '').trim();

  const beforeLen = mockBudgetStore.saleUpdateList.length;
  mockBudgetStore.saleUpdateList = mockBudgetStore.saleUpdateList.filter(
    (r) => !(r.counter_id === counterId && (!saleSDate || r.sale_s_date === saleSDate))
  );
  if (mockBudgetStore.saleUpdateList.length === beforeLen) {
    return { Success: 'N', ErrorMessage: `${counterId} 專櫃資料不存在` };
  }
  return { Success: 'Y', mock: true, counter_id: counterId };
}