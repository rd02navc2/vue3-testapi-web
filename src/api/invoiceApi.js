import axios from 'axios';

const invoiceClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/app/Invoice',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

function parseIfJson(raw) {
  if (typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return raw;
    }
  }
  return raw;
}

invoiceClient.interceptors.response.use(
  (response) => {
    const data = parseIfJson(response.data);
    if (
      data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      'code' in data &&
      data.code !== null &&
      data.code !== undefined
    ) {
      const codeStr = String(data.code);
      if (
        codeStr !== '0' &&
        codeStr !== '0000' &&
        codeStr !== '200' &&
        codeStr.toLowerCase() !== 'finished'
      ) {
        return Promise.reject(
          new Error(data.message || `發票作業失敗 (code: ${data.code})`)
        );
      }
    }
    return data;
  },
  (error) => {
    const parsedErr = parseIfJson(error?.response?.data);
    const rawMsg =
      (parsedErr && typeof parsedErr === 'object' && (parsedErr.message || parsedErr.ErrorMessage)) ||
      (typeof parsedErr === 'string' && parsedErr) ||
      error.message;
    return Promise.reject(new Error(typeof rawMsg === 'string' ? rawMsg : '請求失敗'));
  }
);

export const invoiceApi = {
  getUserInvoice(memberID, date) {
    const safeMemberId = encodeURIComponent(String(memberID ?? '').trim());
    const safeDate = encodeURIComponent(String(date ?? '').trim());
    return invoiceClient.get(`/getUserInvoice/${safeMemberId}/${safeDate}`);
  },

  validate(invoiceNo, randomNo) {
    const safeInvoiceNo = encodeURIComponent(String(invoiceNo ?? '').trim());
    const safeRandomNo = encodeURIComponent(String(randomNo ?? '').trim());
    return invoiceClient.get(`/validate/${safeInvoiceNo}/${safeRandomNo}`);
  },

  appendInvoice(memberID, params) {
    const safeMemberId = encodeURIComponent(String(memberID ?? '').trim());
    return invoiceClient.get(`/appendInvoice/${safeMemberId}`, {
      params: {
        cardID: String(params?.cardID ?? '').trim(),
        invoiceNo: String(params?.invoiceNo ?? '').trim(),
        randomNo: String(params?.randomNo ?? '').trim(),
      },
    });
  },

  getInvoiceUsed(invoiceNo) {
    return invoiceClient.get('/getInvoiceUsed', {
      params: {
        invoiceNo: String(invoiceNo ?? '').trim(),
      },
    });
  },

  theaterAppend(memberID, params) {
    const safeMemberId = encodeURIComponent(String(memberID ?? '').trim());
    return invoiceClient.get(`/TheaterAppend/${safeMemberId}`, {
      params: {
        cardID: String(params?.cardID ?? '').trim(),
        invoiceNo: String(params?.invoiceNo ?? '').trim(),
        totalPrice: String(params?.totalPrice ?? '').trim(),
        invoiceDate: String(params?.invoiceDate ?? '').trim(),
        pointType: String(params?.pointType ?? '').trim(),
      },
    });
  },

  appendReturn(memberId, params) {
    const safeMemberId = encodeURIComponent(String(memberId ?? '').trim());
    return invoiceClient.get(`/AppendReturn/${safeMemberId}`, {
      params: {
        invoiceNo: String(params?.invoiceNo ?? '').trim(),
        totalPrice: String(params?.totalPrice ?? '').trim(),
        invoiceDate: String(params?.invoiceDate ?? '').trim(),
        point: Number(params?.point ?? 0),
      },
    });
  },
};

export default invoiceApi;