import axios from 'axios';

const invoiceParkingClient = axios.create({
  baseURL: 'http://192.168.5.70:8088/Surrounding/rest/pss/InvoiceParking',
  timeout: 70000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

const parkingClient = axios.create({
  baseURL: 'ttp://192.168.5.70:8088/Surrounding/rest/pss/Parking',
  timeout: 70000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

function attachErrorInterceptor(client) {
  client.interceptors.response.use(
    (response) => response.data,
    (error) => {
      const data = error?.response?.data;
      let message = error?.message || '網路請求異常';

      if (typeof data === 'string' && data.trim()) {
        try {
          const parsed = JSON.parse(data);
          message = parsed.message || parsed.error || data;
        } catch {
          message = data;
        }
      } else if (data && typeof data === 'object') {
        message = data.message || data.error || JSON.stringify(data);
      }

      return Promise.reject(new Error(message));
    }
  );
}

attachErrorInterceptor(invoiceParkingClient);
attachErrorInterceptor(parkingClient);

function clean(val) {
  return typeof val === 'string' ? val.trim() : val;
}

export const parkingApi = {
  // InvoiceParkingController: POST /appendInvoice4Parking
  appendInvoice4Parking(payload) {
    return invoiceParkingClient.post('/appendInvoice4Parking', {
      invoiceDate: clean(payload.invoiceDate) || null,
      invoiceNo: clean(payload.invoiceNo),
      randomNo: clean(payload.randomNo) || null,
      invoiceTime: clean(payload.invoiceTime) || null,
      center: clean(payload.center) || null,
      channel: clean(payload.channel),
      tranXType: payload.tranXType !== '' && payload.tranXType !== null ? Number(payload.tranXType) : 0,
      counterId: clean(payload.counterId) || null,
      cardNo: clean(payload.cardNo) || null,
      carNo: clean(payload.carNo),
      promoteAmt: payload.promoteAmt !== '' && payload.promoteAmt !== null ? Number(payload.promoteAmt) : 0,
    });
  },

  // ParkingController: GET /checkCarNO
  checkCarNo(carNo) {
    return parkingClient.get('/checkCarNO', {
      params: { carNo: clean(carNo) },
    });
  },

  // ParkingController: GET /getRemainSpace
  getRemainSpace() {
    return parkingClient.get('/getRemainSpace');
  },

  // ParkingController: GET /getDiscount
  getDiscount({ center, cardNo, carNo, promoteAmt }) {
    return parkingClient.get('/getDiscount', {
      params: {
        center: clean(center) || undefined,
        cardNo: clean(cardNo) || undefined,
        carNo: clean(carNo) || undefined,
        promoteAmt: promoteAmt !== '' && promoteAmt !== null ? Number(promoteAmt) : undefined,
      },
    });
  },

  // ParkingController: POST /sync
  syncDiscount(payload) {
    return parkingClient.post('/sync', {
      userId: clean(payload.userId) || null,
      userName: clean(payload.userName) || null,
      center: clean(payload.center) || null,
      cardNo: clean(payload.cardNo) || null,
      carNo: clean(payload.carNo),
      pNo: payload.pNo !== '' && payload.pNo !== null ? Number(payload.pNo) : -1,
      isRent: clean(payload.isRent) || 'N',
      enterDt: clean(payload.enterDt) || null,
      exitDt: clean(payload.exitDt) || null,
      parkingHour: Number(payload.parkingHour ?? 0),
      parkingFee: Number(payload.parkingFee ?? 0),
      discFee: Number(payload.discFee ?? 0),
      payAmt: Number(payload.payAmt ?? 0),
      paidAmt: Number(payload.paidAmt ?? 0),
      totDiscHour: Number(payload.totDiscHour ?? 0),
      realDiscHour: Number(payload.realDiscHour ?? 0),
      otherDiscFee: Number(payload.otherDiscFee ?? 0),
      otherDiscHour: Number(payload.otherDiscHour ?? 0),
      discount: Array.isArray(payload.discount) ? payload.discount : [],
    });
  },

  // ParkingController: POST /delCardNO
  delCardNo({ center, cardNo, pNo }) {
    return parkingClient.post('/delCardNO', {
      center: clean(center),
      cardNo: clean(cardNo),
      pNo: pNo !== '' && pNo !== null ? Number(pNo) : null,
    });
  },
};
