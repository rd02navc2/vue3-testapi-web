import axios from 'axios';

const vipRoomClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/dc/VipRoomControl',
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

vipRoomClient.interceptors.response.use(
  (response) => parseIfJson(response.data),
  (error) => {
    const parsedErr = parseIfJson(error?.response?.data);
    const rawMsg =
      (parsedErr && typeof parsedErr === 'object' && (parsedErr.message || parsedErr.ErrorMessage)) ||
      (typeof parsedErr === 'string' && parsedErr) ||
      error.message;
    return Promise.reject(new Error(typeof rawMsg === 'string' ? rawMsg : '請求失敗'));
  }
);

export const vipRoomControlApi = {
  purchase({ center, loginId, cardId, totalQty }) {
    return vipRoomClient.get('/purchase', {
      params: {
        center: String(center ?? '').trim(),
        loginId: String(loginId ?? '').trim(),
        cardId: String(cardId ?? '').trim(),
        totalQty: Number(totalQty ?? 1),
      },
    });
  },
  enter(center, cardId) {
    const safeCenter = encodeURIComponent(String(center ?? '').trim());
    const safeCardId = encodeURIComponent(String(cardId ?? '').trim());
    return vipRoomClient.get(`/enter/${safeCenter}/${safeCardId}`);
  },
  exit(center, cardId) {
    const safeCenter = encodeURIComponent(String(center ?? '').trim());
    const safeCardId = encodeURIComponent(String(cardId ?? '').trim());
    return vipRoomClient.get(`/exit/${safeCenter}/${safeCardId}`);
  },
  refund({ center, loginId, cardId }) {
    return vipRoomClient.get('/refund', {
      params: {
        center: String(center ?? '').trim(),
        loginId: String(loginId ?? '').trim(),
        cardId: String(cardId ?? '').trim(),
      },
    });
  },
};

export default vipRoomControlApi;