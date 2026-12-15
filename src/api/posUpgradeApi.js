import axios from 'axios';

const posUpgradeClient = axios.create({
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

posUpgradeClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const data = error?.response?.data;
    let message = error?.message || '網路請求異常';

    if (typeof data === 'string' && data.trim()) {
      try {
        const parsed = JSON.parse(data);
        const code = parsed.ErrorCode || parsed.errorCode;
        const msg =
          parsed.ErrorMessage ||
          parsed.errorMessage ||
          parsed.message ||
          parsed.error ||
          data;
        message = code ? `[${code}] ${msg}` : msg;
      } catch {
        message = data;
      }
    } else if (data && typeof data === 'object') {
      const code = data.ErrorCode || data.errorCode;
      const msg =
        data.ErrorMessage ||
        data.errorMessage ||
        data.message ||
        data.error ||
        JSON.stringify(data);
      message = code ? `[${code}] ${msg}` : msg;
    }

    return Promise.reject(new Error(message));
  }
);

function str(val, fallback = '') {
  if (val === null || val === undefined) return fallback;
  return String(val).trim();
}

const STATUS_NAME_MAP = {
  '1': '提出申請',
  '2': '確認完成 / 準備上版',
  '3': '已更版',
  '4': '已退回',
};

function normalizeUpgradeRow(item) {
  const status = str(item?.status ?? item?.STATUS);
  const a00 = str(item?.a00_file ?? item?.A00_FILE);
  const a01 = str(item?.a01_file ?? item?.A01_FILE);
  const a02 = str(item?.a02_file ?? item?.A02_FILE);
  const a03 = str(item?.a03_file ?? item?.A03_FILE);
  const hasAttach =
    str(item?.is_attachment ?? item?.IS_ATTACHMENT) === 'Y' ||
    Boolean(a00 || a01 || a02 || a03);

  return {
    id: str(item?.id ?? item?.ID ?? `${item?.c_no || ''}-${item?.version_no || ''}`),
    c_no: str(item?.c_no ?? item?.C_NO, 'BP01'),
    version_no: str(item?.version_no ?? item?.VERSION_NO),
    status,
    status_name:
      str(item?.status_name ?? item?.STATUS_NAME) || STATUS_NAME_MAP[status] || status,
    is_pos: str(item?.is_pos ?? item?.IS_POS, 'N') === 'Y' ? 'Y' : 'N',
    is_attachment: hasAttach ? 'Y' : 'N',
    request_date: str(item?.request_date ?? item?.REQUEST_DATE),
    apply_id: str(item?.apply_id ?? item?.APPLY_ID),
    apply_name: str(item?.apply_name ?? item?.APPLY_NAME),
    apply_email: str(item?.apply_email ?? item?.APPLY_EMAIL),
    request_detail: str(item?.request_detail ?? item?.REQUEST_DETAIL),
    it_confirm_id: str(item?.it_confirm_id ?? item?.IT_CONFIRM_ID),
    it_confirm_date: str(item?.it_confirm_date ?? item?.IT_CONFIRM_DATE),
    complete_it_id: str(item?.complete_it_id ?? item?.COMPLETE_IT_ID),
    complete_it_date: str(item?.complete_it_date ?? item?.COMPLETE_IT_DATE),
    reject_it_id: str(item?.reject_it_id ?? item?.REJECT_IT_ID),
    reject_it_date: str(item?.reject_it_date ?? item?.REJECT_IT_DATE),
    it_memo: str(item?.it_memo ?? item?.IT_MEMO),
    FileDir: str(item?.FileDir ?? item?.fileDir ?? item?.file_dir),
    a00_file: a00,
    a01_file: a01,
    a02_file: a02,
    a03_file: a03,
  };
}

let mockUpgradeStore = [
  {
    id: 'POS-2026-004',
    c_no: 'BP01',
    version_no: '2026.12.11.01',
    status: '1',
    status_name: '提出申請',
    is_pos: 'Y',
    is_attachment: 'Y',
    request_date: '2026-12-11 10:20:00',
    apply_id: 'U0012',
    apply_name: '店舖管理部-林專員',
    apply_email: 'store.ops@beyondplaza.com.tw',
    request_detail: '新增耶誕檔期滿額贈點計算規則與收銀台提示訊息。',
    it_confirm_id: '',
    it_confirm_date: '',
    complete_it_id: '',
    complete_it_date: '',
    reject_it_id: '',
    reject_it_date: '',
    it_memo: '',
    FileDir: '/data/pos-upgrade/2026.12.11.01',
    a00_file: 'pos_promo_rule_v1.pdf',
    a01_file: '',
    a02_file: '',
    a03_file: '',
  },
  {
    id: 'POS-2026-003',
    c_no: 'BP01',
    version_no: '2026.12.08.02',
    status: '2',
    status_name: '確認完成 / 準備上版',
    is_pos: 'N',
    is_attachment: 'Y',
    request_date: '2026-12-08 15:05:00',
    apply_id: 'U0018',
    apply_name: '財務部-陳組長',
    apply_email: 'fin.cs@beyondplaza.com.tw',
    request_detail: '修正發票字軌號碼檢核提示與日結報表欄位對齊。',
    it_confirm_id: 'davidchung',
    it_confirm_date: '2026-12-09 09:30:00',
    complete_it_id: '',
    complete_it_date: '',
    reject_it_id: '',
    reject_it_date: '',
    it_memo: '測試機已驗證發票字軌檢核正常，排定今晚收班後上版。',
    FileDir: '/data/pos-upgrade/2026.12.08.02',
    a00_file: 'invoice_fix_spec.xlsx',
    a01_file: 'test_screenshot.png',
    a02_file: '',
    a03_file: '',
  },
  {
    id: 'POS-2026-002',
    c_no: 'BP01',
    version_no: '2026.12.05.01',
    status: '3',
    status_name: '已更版',
    is_pos: 'Y',
    is_attachment: 'N',
    request_date: '2026-12-04 14:10:00',
    apply_id: 'U0025',
    apply_name: '行銷部-王主任',
    apply_email: 'mkt@beyondplaza.com.tw',
    request_detail: '支援會員點數跨卡轉移與週年慶優惠券核銷。',
    it_confirm_id: 'davidchung',
    it_confirm_date: '2026-12-04 16:00:00',
    complete_it_id: 'davidchung',
    complete_it_date: '2026-12-05 07:45:00',
    reject_it_id: '',
    reject_it_date: '',
    it_memo: '全館櫃位 POS 已完成上版，連線狀態正常。',
    FileDir: '/data/pos-upgrade/2026.12.05.01',
    a00_file: '',
    a01_file: '',
    a02_file: '',
    a03_file: '',
  },
  {
    id: 'POS-2026-001',
    c_no: 'BP01',
    version_no: '2026.12.02.01',
    status: '4',
    status_name: '已退回',
    is_pos: 'N',
    is_attachment: 'Y',
    request_date: '2026-12-02 11:00:00',
    apply_id: 'U0012',
    apply_name: '店舖管理部-林專員',
    apply_email: 'store.ops@beyondplaza.com.tw',
    request_detail: '調整退貨單列印格式。',
    it_confirm_id: 'davidchung',
    it_confirm_date: '2026-12-02 13:20:00',
    complete_it_id: '',
    complete_it_date: '',
    reject_it_id: 'davidchung',
    reject_it_date: '2026-12-02 17:10:00',
    it_memo: '缺少退貨單欄位樣張，請補附新版版面圖後再送出。',
    FileDir: '/data/pos-upgrade/2026.12.02.01',
    a00_file: 'return_slip_old.pdf',
    a01_file: '',
    a02_file: '',
    a03_file: '',
  },
];

function nowStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export const posUpgradeApi = {
  /**
   * 查詢版更申請清單 (/POSUpgrade/getPOSUpgrade)
   */
  async getPOSUpgrade({
    page = 1,
    rows = 10,
    search_key = '',
    search_status = '',
    sord = 'DESC',
    useMock = false,
  } = {}) {
    const pageNum = Math.max(1, Number(page) || 1);
    const pageSize = Math.max(1, Number(rows) || 10);
    const kw = str(search_key).toLowerCase();
    const statusFilter = str(search_status);
    const dir = str(sord, 'DESC').toUpperCase() === 'ASC' ? 1 : -1;

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      const filtered = mockUpgradeStore.filter((item) => {
        if (statusFilter && str(item.status) !== statusFilter) return false;
        if (kw) {
          const hitVer = str(item.version_no).toLowerCase().includes(kw);
          const hitDetail = str(item.request_detail).toLowerCase().includes(kw);
          const hitApply = str(item.apply_name).toLowerCase().includes(kw);
          if (!hitVer && !hitDetail && !hitApply) return false;
        }
        return true;
      });

      const sorted = [...filtered].sort(
        (a, b) => str(a.version_no).localeCompare(str(b.version_no), 'en') * dir
      );

      const start = (pageNum - 1) * pageSize;
      return {
        page: pageNum,
        records: sorted.length,
        total: Math.max(1, Math.ceil(sorted.length / pageSize)),
        rows: sorted.slice(start, start + pageSize).map(normalizeUpgradeRow),
      };
    }

    const params = {
      page: pageNum,
      rows: pageSize,
      search_key: str(search_key),
      search_status: statusFilter,
      sord: dir === 1 ? 'ASC' : 'DESC',
    };

    const raw = await posUpgradeClient.get('/POSUpgrade/getPOSUpgrade', { params });
    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '查詢版更申請清單失敗');
    }

    const list = Array.isArray(raw?.rows)
      ? raw.rows.map(normalizeUpgradeRow)
      : Array.isArray(raw)
      ? raw.map(normalizeUpgradeRow)
      : [];

    return {
      page: Number(raw?.page ?? pageNum),
      records: Number(raw?.records ?? list.length),
      total: Math.max(Number(raw?.total ?? 1), 1),
      rows: list,
    };
  },

  /**
   * 查詢單筆版更明細 (/POSUpgrade/getPOSUpgradeByNo)
   */
  async getPOSUpgradeByNo({ c_no = '', version_no = '', useMock = false } = {}) {
    const cNo = str(c_no);
    const verNo = str(version_no);

    if (useMock) {
      await new Promise((r) => setTimeout(r, 120));
      const found =
        mockUpgradeStore.find(
          (item) => item.version_no === verNo && (!cNo || item.c_no === cNo)
        ) || mockUpgradeStore[0];
      return normalizeUpgradeRow(found);
    }

    const raw = await posUpgradeClient.get('/POSUpgrade/getPOSUpgradeByNo', {
      params: { c_no: cNo, version_no: verNo },
    });

    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '讀取版更明細失敗');
    }

    const detailObj = raw?.data || raw?.row || raw || {};
    return normalizeUpgradeRow(detailObj);
  },

  /**
   * 上傳附件檔案 (/POSUpgrade/uploadImage)
   */
  async uploadImage({ version_no = '', file, useMock = false } = {}) {
    const verNo = str(version_no);
    const fileName = str(file?.name, 'attachment.bin');

    if (useMock) {
      await new Promise((r) => setTimeout(r, 200));
      return {
        Success: 'Y',
        FileName: fileName,
        version_no: verNo,
      };
    }

    const formData = new FormData();
    formData.append('version_no', verNo);
    formData.append('file', file);

    const raw = await posUpgradeClient.post('/POSUpgrade/uploadImage', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '上傳附件失敗');
    }

    return {
      FileName: str(raw?.FileName ?? raw?.fileName ?? raw?.filename, fileName),
    };
  },

  /**
   * 新增或退回重送版更申請 (/POSUpgrade/savePOSUpgrade)
   */
  async savePOSUpgrade(payload = {}, { useMock = false } = {}) {
    const verNo = str(payload.version_no);
    const status = str(payload.status, '1');
    const isPos = str(payload.is_pos, 'N') === 'Y' ? 'Y' : 'N';
    const detail = str(payload.request_detail);
    const a00 = str(payload.a00_file);
    const a01 = str(payload.a01_file);

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      const idx = mockUpgradeStore.findIndex((item) => item.version_no === verNo);
      if (idx >= 0) {
        mockUpgradeStore[idx] = {
          ...mockUpgradeStore[idx],
          status: '1',
          status_name: STATUS_NAME_MAP['1'],
          is_pos: isPos,
          request_detail: detail,
          a00_file: a00 || mockUpgradeStore[idx].a00_file,
          a01_file: a01 || mockUpgradeStore[idx].a01_file,
          is_attachment:
            a00 || a01 || mockUpgradeStore[idx].a00_file || mockUpgradeStore[idx].a01_file
              ? 'Y'
              : 'N',
          request_date: nowStamp(),
          reject_it_id: '',
          reject_it_date: '',
        };
      } else {
        mockUpgradeStore.unshift({
          id: `POS-${Date.now()}`,
          c_no: 'BP01',
          version_no: verNo,
          status: '1',
          status_name: STATUS_NAME_MAP['1'],
          is_pos: isPos,
          is_attachment: a00 || a01 ? 'Y' : 'N',
          request_date: nowStamp(),
          apply_id: 'davidchung',
          apply_name: '數位研發部-申請人',
          apply_email: 'rd@beyondplaza.com.tw',
          request_detail: detail,
          it_confirm_id: '',
          it_confirm_date: '',
          complete_it_id: '',
          complete_it_date: '',
          reject_it_id: '',
          reject_it_date: '',
          it_memo: '',
          FileDir: `/data/pos-upgrade/${verNo}`,
          a00_file: a00,
          a01_file: a01,
          a02_file: '',
          a03_file: '',
        });
      }
      return { Success: 'Y', status };
    }

    const raw = await posUpgradeClient.post('/POSUpgrade/savePOSUpgrade', {
      status,
      version_no: verNo,
      request_detail: detail,
      is_pos: isPos,
      a00_file: a00,
      a01_file: a01,
    });

    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '儲存版更申請失敗');
    }

    return raw;
  },

  /**
   * 儲存 IT 備忘錄 (/POSUpgrade/saveITMemo)
   */
  async saveITMemo({ c_no = '', version_no = '', it_memo = '', useMock = false } = {}) {
    const verNo = str(version_no);
    const memo = str(it_memo);

    if (useMock) {
      await new Promise((r) => setTimeout(r, 120));
      const target = mockUpgradeStore.find((item) => item.version_no === verNo);
      if (target) target.it_memo = memo;
      return { Success: 'Y' };
    }

    const raw = await posUpgradeClient.post('/POSUpgrade/saveITMemo', {
      c_no: str(c_no),
      version_no: verNo,
      it_memo: memo,
    });

    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '儲存 IT 備忘錄失敗');
    }

    return raw;
  },

  /**
   * 執行審核：狀態 1 -> 2（接收確認），狀態 2 -> 3（完成上版） (/POSUpgrade/doApprove)
   */
  async doApprove(payload = {}, { useMock = false } = {}) {
    const curStatus = str(payload.status);
    const verNo = str(payload.version_no);

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      const target = mockUpgradeStore.find((item) => item.version_no === verNo);
      if (target) {
        target.it_memo = str(payload.it_memo) || target.it_memo;
        if (curStatus === '1') {
          target.status = '2';
          target.status_name = STATUS_NAME_MAP['2'];
          target.it_confirm_id = 'davidchung';
          target.it_confirm_date = nowStamp();
        } else {
          target.status = '3';
          target.status_name = STATUS_NAME_MAP['3'];
          target.complete_it_id = 'davidchung';
          target.complete_it_date = nowStamp();
        }
      }
      return { Success: 'Y' };
    }

    const raw = await posUpgradeClient.post('/POSUpgrade/doApprove', payload);
    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '執行審核失敗');
    }

    return raw;
  },

  /**
   * 退回申請 -> 狀態 4 (/POSUpgrade/doReturn)
   */
  async doReturn(payload = {}, { useMock = false } = {}) {
    const verNo = str(payload.version_no);

    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      const target = mockUpgradeStore.find((item) => item.version_no === verNo);
      if (target) {
        target.status = '4';
        target.status_name = STATUS_NAME_MAP['4'];
        target.reject_it_id = 'davidchung';
        target.reject_it_date = nowStamp();
        target.it_memo = str(payload.it_memo);
      }
      return { Success: 'Y' };
    }

    const raw = await posUpgradeClient.post('/POSUpgrade/doReturn', payload);
    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '退回申請失敗');
    }

    return raw;
  },
};