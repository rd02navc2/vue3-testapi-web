import axios from 'axios';

const memberClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/app/Member',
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

memberClient.interceptors.response.use(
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
        codeStr.toLowerCase() !== 'finished' &&
        codeStr.toLowerCase() !== 'duplicate' &&
        codeStr.toLowerCase() !== 'not_found'
      ) {
        return Promise.reject(
          new Error(data.message || `會員作業失敗 (code: ${data.code})`)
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

export const memberApi = {
  isExistLPK(memberID) {
    const safeId = encodeURIComponent(String(memberID ?? '').trim());
    return memberClient.get(`/isExistLPK/${safeId}`);
  },

  addTempMember(center, memberId) {
    return memberClient.get('/addTempMember', {
      params: {
        center: String(center ?? '').trim(),
        memberId: String(memberId ?? '').trim(),
      },
    });
  },

  addRSTempMember(center, memberId) {
    return memberClient.get('/addRSTempMember', {
      params: {
        center: String(center ?? '').trim(),
        memberId: String(memberId ?? '').trim(),
      },
    });
  },

  updMemberContact(params) {
    return memberClient.get('/updMemberContact', {
      params: {
        memberId: String(params?.memberId ?? '').trim(),
        mobile: String(params?.mobile ?? '').trim(),
        email: String(params?.email ?? '').trim(),
        addr: String(params?.addr ?? '').trim(),
      },
    });
  },

  getAllCardByMemberID(memberID) {
    const safeId = encodeURIComponent(String(memberID ?? '').trim());
    return memberClient.get(`/getAllCardByMemberID/${safeId}`);
  },

  getAllCardByID(id) {
    const safeId = encodeURIComponent(String(id ?? '').trim());
    return memberClient.get(`/getAllCardByID/${safeId}`);
  },

  getPointByID(id) {
    const safeId = encodeURIComponent(String(id ?? '').trim());
    return memberClient.get(`/getPointByID/${safeId}`);
  },

  doHouseHold(tempMemberId, id) {
    return memberClient.get('/doHouseHold', {
      params: {
        tempMemberId: String(tempMemberId ?? '').trim(),
        id: String(id ?? '').trim(),
      },
    });
  },

  doFormal(params) {
    return memberClient.get('/doFormal', {
      params: {
        tempMemberId: String(params?.tempMemberId ?? '').trim(),
        name: String(params?.name ?? '').trim(),
        id: String(params?.id ?? '').trim(),
        birthday: String(params?.birthday ?? '').trim(),
        mobile: String(params?.mobile ?? '').trim(),
        address: String(params?.address ?? '').trim(),
        email: String(params?.email ?? '').trim(),
      },
    });
  },

  getPointHistByMemberID(memberID, startDate, endDate) {
    const safeId = encodeURIComponent(String(memberID ?? '').trim());
    return memberClient.get(`/getPointHistByMemberID/${safeId}`, {
      params: {
        startDate: String(startDate ?? '').trim(),
        endDate: String(endDate ?? '').trim(),
      },
    });
  },

  getMemberContact(memberID) {
    const safeId = encodeURIComponent(String(memberID ?? '').trim());
    return memberClient.get(`/getMemberContact/${safeId}`);
  },

  getMemberContactByID(id) {
    const safeId = encodeURIComponent(String(id ?? '').trim());
    return memberClient.get(`/getMemberContactByID/${safeId}`);
  },

  getMemberContactByCardID(cardID) {
    const safeId = encodeURIComponent(String(cardID ?? '').trim());
    return memberClient.get(`/getMemberContactByCardID/${safeId}`);
  },

  getMainCard(cardID) {
    const safeId = encodeURIComponent(String(cardID ?? '').trim());
    return memberClient.get(`/getMainCard/${safeId}`);
  },
};

export default memberApi;
