import axios from 'axios';

const mallCategoryClient = axios.create({
  // baseURL: 'http://192.168.5.70:8093/Yahoo/rest/MallCategory',
  baseURL: import.meta.env.VITE_YAHOO_API_BASE || '/Yahoo/rest/',
  timeout: 70000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=UTF-8',
  },
});

mallCategoryClient.interceptors.response.use(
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

function extractList(raw) {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.rows)) return raw.rows;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.list)) return raw.list;
  if (Array.isArray(raw?.categories)) return raw.categories;
  return [];
}

function normalizeCategoryItem(item) {
  const typeNo = str(
    item?.type_no ?? item?.typeNo ?? item?.category_id ?? item?.categoryId ?? item?.id ?? item?.code
  );
  const typeName = str(
    item?.type_name ??
      item?.typeName ??
      item?.category_name ??
      item?.categoryName ??
      item?.name ??
      item?.title
  );

  return {
    type_no: typeNo,
    type_name: typeName,
  };
}

const PLATFORM_PATH_MAP = {
  Yahoo: '/getYahooCategory',
  Rakuten: '/getRakutenCategory',
  PChome: '/getPChomeCategory',
  momo: '/getMomoCategory',
};

export const MOCK_MALL_CATEGORIES = {
  Yahoo: {
    ROOT: [
      { type_no: 'YH-100', type_name: '3C 電腦與周邊' },
      { type_no: 'YH-200', type_name: '家電與生活用品' },
      { type_no: 'YH-300', type_name: '美食生鮮與飲品' },
      { type_no: 'YH-400', type_name: '美妝保健與香氛' },
      { type_no: 'YH-500', type_name: '服飾配件與鞋包' },
    ],
    'YH-100': [
      { type_no: 'YH-101', type_name: '筆記型電腦' },
      { type_no: 'YH-102', type_name: '顯示器與螢幕支架' },
      { type_no: 'YH-103', type_name: '鍵盤滑鼠與耳機' },
    ],
    'YH-200': [
      { type_no: 'YH-201', type_name: '氣炸鍋與調理家電' },
      { type_no: 'YH-202', type_name: '吸塵器與空氣清淨機' },
      { type_no: 'YH-203', type_name: '鍋具與餐廚收納' },
    ],
  },
  Rakuten: {
    ROOT: [
      { type_no: 'RK-10', type_name: '廚房家電與調理' },
      { type_no: 'RK-20', type_name: '居家清潔與環境' },
      { type_no: 'RK-30', type_name: '日韓零食與伴手禮' },
      { type_no: 'RK-40', type_name: '運動戶外與露營' },
    ],
    'RK-10': [
      { type_no: 'RK-11', type_name: '義式咖啡機' },
      { type_no: 'RK-12', type_name: '電烤箱與微波爐' },
    ],
  },
  PChome: {
    ROOT: [
      { type_no: 'PC-A01', type_name: '數位相機與手機週邊' },
      { type_no: 'PC-B01', type_name: '生活家電與除濕機' },
      { type_no: 'PC-C01', type_name: '日常清潔與紙品' },
      { type_no: 'PC-D01', type_name: '辦公文具與收納' },
    ],
    'PC-B01': [
      { type_no: 'PC-B02', type_name: '空氣清淨機與濾網' },
      { type_no: 'PC-B03', type_name: '電暖器與循環扇' },
    ],
  },
  momo: {
    ROOT: [
      { type_no: 'MM-01', type_name: '鍋具餐廚與保鮮盒' },
      { type_no: 'MM-02', type_name: '精選美食與冷凍食品' },
      { type_no: 'MM-03', type_name: '寢具衛浴與居家香氛' },
      { type_no: 'MM-04', type_name: '母嬰用品與玩具' },
    ],
    'MM-01': [
      { type_no: 'MM-0101', type_name: '不沾炒鍋與平底鍋' },
      { type_no: 'MM-0102', type_name: '保溫瓶與隨行杯' },
    ],
  },
};

function getMockCategories(platform, { type_no = '', rows = 50 }) {
  const platMap = MOCK_MALL_CATEGORIES[platform] || MOCK_MALL_CATEGORIES.Yahoo;
  const parentKey = str(type_no) || 'ROOT';
  const matched = platMap[parentKey] || platMap.ROOT || [];
  const limit = Math.max(1, Number(rows) || 50);
  return matched.slice(0, limit).map(normalizeCategoryItem);
}

export const mallCategoryApi = {
  /**
   * 依商城平台查詢分類清單
   */
  async getCategoryByPlatform(
    platform = 'Yahoo',
    { type_no = '', level = '', page = 1, rows = 50, useMock = false } = {}
  ) {
    const platKey = str(platform, 'Yahoo');

   const PLATFORM_PATH_MAP = {
      Yahoo: '/MallCategory/getMallCategory',
      Rakuten: '/MallCategory/getRKTMallCategory',
      PChome: '/MallCategory/getPCMallCategory',
      momo: '/MallCategory/getMomoMallCategory',
    };

    // 在 getCategoryByPlatform 內：
    if (useMock) {
      await new Promise((r) => setTimeout(r, 150));
      return getMockCategories(platKey, { type_no, rows });
    }

    const endpoint = PLATFORM_PATH_MAP[platKey] || '/MallCategory/getCategory';
    // const raw = await mallCategoryClient.get(endpoint, { params });

    const params = {
      platform: platKey,
      type_no: str(type_no),
      page: Number(page) || 1,
      rows: Number(rows) || 50,
    };

    if (str(level) !== '') {
      params.level = str(level);
    }

    const raw = await mallCategoryClient.get(endpoint, { params });

    if (raw && typeof raw === 'object' && raw.Success && raw.Success !== 'Y') {
      throw new Error(raw.ErrorMessage || raw.errorMessage || '查詢商城分類失敗');
    }

    return extractList(raw).map(normalizeCategoryItem);
  },
};