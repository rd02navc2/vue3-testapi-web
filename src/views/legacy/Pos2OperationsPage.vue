<template>
  <div class="pos2-page">
    <div class="pos2-container">
      <header class="pos2-header">
        <div>
          <h2>POS2 行動支付、票券發票、書房、明細與特權作業</h2>
          <p class="pos2-sub">
            整合 PurchasePos2 / Purchase / TaiwanPayPos / PacePayPos / ReadingSpacePos / Coupon / Invoice / PosDetail / Privilege
          </p>
        </div>
        <div class="header-right">
          <label class="service-switch">
            <span>服務版本</span>
            <select v-model="serviceVersion">
              <option value="pos2">POS2 (PurchasePos2ServiceImpl)</option>
              <option value="pos">POS (PurchaseServiceImpl)</option>
            </select>
          </label>
          <button type="button" class="btn btn-outline" @click="clearAll">
            清除結果與紀錄
          </button>
        </div>
      </header>

      <div v-if="alert.message" :class="['alert', alert.isError ? 'alert-err' : 'alert-ok']">
        {{ alert.message }}
      </div>

      <section class="card">
        <div class="tab-bar">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            :class="['tab-btn', { active: activeTab === tab.key }]"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Tab 1: 行動支付 (LinePay / PXPay / TaiwanPay / OnePay / PacePay) -->
        <template v-if="activeTab === 'payment'">
          <div class="sub-tab-bar">
            <button
              v-for="ch in payChannels"
              :key="ch.key"
              type="button"
              :class="['sub-tab-btn', { active: activePay === ch.key }]"
              @click="activePay = ch.key"
            >
              {{ ch.label }}
            </button>
          </div>

          <!-- LinePay -->
          <template v-if="activePay === 'linepay'">
            <form class="form-grid" @submit.prevent="handleLinePayment">
              <div class="field">
                <label>訂單編號 (orderId) *</label>
                <input v-model.trim="lineForm.orderId" type="text" required />
              </div>
              <div class="field">
                <label>據點 (center) *</label>
                <input v-model.trim="lineForm.center" type="text" required />
              </div>
              <div class="field">
                <label>櫃位代碼 (counterID) *</label>
                <input v-model.trim="lineForm.counterID" type="text" required />
              </div>
              <div class="field">
                <label>商品名稱 (productName) *</label>
                <input v-model.trim="lineForm.productName" type="text" required />
              </div>
              <div class="field">
                <label>金額 (amt) *</label>
                <input v-model.number="lineForm.amt" type="number" min="1" required />
              </div>
              <div class="field">
                <label>付款碼 (oneTimeKey) *</label>
                <input v-model.trim="lineForm.oneTimeKey" type="text" required />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  LinePay 支付 (linePayment)
                </button>
              </div>
            </form>

            <form class="form-grid mt-16" @submit.prevent="handleLineDetail">
              <div class="field">
                <label>交易序號 (transactionId) *</label>
                <input v-model.trim="lineDetailForm.transactionId" type="text" required />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-outline" :disabled="loading">
                  交易明細 (linePaymentDetail)
                </button>
              </div>
            </form>

            <form class="form-grid mt-16" @submit.prevent="handleLineRefund">
              <div class="field">
                <label>訂單編號 (orderId) *</label>
                <input v-model.trim="lineRefundForm.orderId" type="text" required />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-secondary" :disabled="loading">
                  LinePay 退款 (linePayRefund)
                </button>
              </div>
            </form>
          </template>

          <!-- PXPay -->
          <template v-else-if="activePay === 'pxpay'">
            <form class="form-grid" @submit.prevent="handlePxpayPayment">
              <div class="field">
                <label>訂單編號 (orderId) *</label>
                <input v-model.trim="pxForm.orderId" type="text" required />
              </div>
              <div class="field">
                <label>據點 (center) *</label>
                <input v-model.trim="pxForm.center" type="text" required />
              </div>
              <div class="field">
                <label>櫃位代碼 (counterID) *</label>
                <input v-model.trim="pxForm.counterID" type="text" required />
              </div>
              <div class="field">
                <label>POS 機號 (posID) *</label>
                <input v-model.trim="pxForm.posID" type="text" required />
              </div>
              <div class="field">
                <label>POS 時間 (posDateTime) *</label>
                <input v-model.trim="pxForm.posDateTime" type="text" required placeholder="yyyyMMddHHmmss" />
              </div>
              <div class="field">
                <label>商品名稱 (productName) *</label>
                <input v-model.trim="pxForm.productName" type="text" required />
              </div>
              <div class="field">
                <label>金額 (amt) *</label>
                <input v-model.number="pxForm.amt" type="number" min="1" required />
              </div>
              <div class="field">
                <label>付款碼 (oneTimeKey) *</label>
                <input v-model.trim="pxForm.oneTimeKey" type="text" required />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  PXPay 支付 (pxpayPayment)
                </button>
                <button type="button" class="btn btn-outline" :disabled="loading" @click="handlePxpayQuery">
                  PXPay 查詢 (pxpayQuery)
                </button>
              </div>
            </form>

            <form class="form-grid mt-16" @submit.prevent="handlePxpayRefund">
              <div class="field">
                <label>原交易序號 (transactionId) *</label>
                <input v-model.trim="pxRefundForm.transactionId" type="text" required />
              </div>
              <div class="field">
                <label>原訂單編號 (orderId) *</label>
                <input v-model.trim="pxRefundForm.orderId" type="text" required />
              </div>
              <div class="field">
                <label>據點 (center) *</label>
                <input v-model.trim="pxRefundForm.center" type="text" required />
              </div>
              <div class="field">
                <label>POS 機號 (posID) *</label>
                <input v-model.trim="pxRefundForm.posID" type="text" required />
              </div>
              <div class="field">
                <label>商品名稱 (productName) *</label>
                <input v-model.trim="pxRefundForm.productName" type="text" required />
              </div>
              <div class="field">
                <label>金額 (amt) *</label>
                <input v-model.number="pxRefundForm.amt" type="number" min="1" required />
              </div>
              <div class="field">
                <label>新退款單號 (newOrderId) *</label>
                <input v-model.trim="pxRefundForm.newOrderId" type="text" required />
              </div>
              <div class="field">
                <label>POS 時間 (posDateTime) *</label>
                <input v-model.trim="pxRefundForm.posDateTime" type="text" required placeholder="yyyyMMddHHmmss" />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-secondary" :disabled="loading">
                  PXPay 退款 (pxpayRefund)
                </button>
              </div>
            </form>
          </template>

          <!-- TaiwanPay -->
          <template v-else-if="activePay === 'taiwanpay'">
            <form class="form-grid" @submit.prevent="handleTaiwanpayPayment">
              <div class="field">
                <label>訂單編號 (orderId) *</label>
                <input v-model.trim="tpForm.orderId" type="text" required />
              </div>
              <div class="field">
                <label>POS 機號 (posID) *</label>
                <input v-model.trim="tpForm.posID" type="text" required />
              </div>
              <div class="field">
                <label>金額 (amt) *</label>
                <input v-model.number="tpForm.amt" type="number" min="1" required />
              </div>
              <div class="field">
                <label>付款碼 (oneTimeKey) *</label>
                <input v-model.trim="tpForm.oneTimeKey" type="text" required />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  TaiwanPay 支付 (taiwanpayPayment)
                </button>
                <button type="button" class="btn btn-outline" :disabled="loading" @click="handleTaiwanpayQuery">
                  TaiwanPay 查詢 (taiwanpayQuery)
                </button>
                <button type="button" class="btn btn-outline" :disabled="loading" @click="handleTaiwanpayStatus">
                  查交易狀態 (queryTransactionStatus)
                </button>
              </div>
            </form>

            <form class="form-grid mt-16" @submit.prevent="handleTaiwanpayRefund">
              <div class="field">
                <label>退款金額 (amt) *</label>
                <input v-model.number="tpRefundForm.amt" type="number" min="1" required />
              </div>
              <div class="field">
                <label>訂單編號 (orderId) *</label>
                <input v-model.trim="tpRefundForm.orderId" type="text" required />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-secondary" :disabled="loading">
                  TaiwanPay 退款 (taiwanpayRefund)
                </button>
              </div>
            </form>
          </template>

          <!-- OnePay -->
          <template v-else-if="activePay === 'onepay'">
            <form class="form-grid" @submit.prevent="handleOnepayPayment">
              <div class="field">
                <label>訂單編號 (orderId) *</label>
                <input v-model.trim="oneForm.orderId" type="text" required />
              </div>
              <div class="field">
                <label>POS 機號 (posID) *</label>
                <input v-model.trim="oneForm.posID" type="text" required />
              </div>
              <div class="field">
                <label>POS 時間 (posDateTime) *</label>
                <input v-model.trim="oneForm.posDateTime" type="text" required placeholder="yyyyMMddHHmmss" />
              </div>
              <div class="field">
                <label>金額 (amt) *</label>
                <input v-model.number="oneForm.amt" type="number" min="1" required />
              </div>
              <div class="field">
                <label>付款碼 (oneTimeKey) *</label>
                <input v-model.trim="oneForm.oneTimeKey" type="text" required />
              </div>
              <div class="field">
                <label>查詢交易別 (tradeType)</label>
                <input v-model.trim="oneForm.tradeType" type="text" placeholder="PAYMENT" />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  OnePay 支付 (onepayPayment)
                </button>
                <button type="button" class="btn btn-outline" :disabled="loading" @click="handleOnepayQuery">
                  OnePay 查詢 (onepayQuery)
                </button>
              </div>
            </form>

            <form class="form-grid mt-16" @submit.prevent="handleOnepayRefund">
              <div class="field">
                <label>新退款單號 (newOrderId) *</label>
                <input v-model.trim="oneRefundForm.newOrderId" type="text" required />
              </div>
              <div class="field">
                <label>POS 機號 (posID) *</label>
                <input v-model.trim="oneRefundForm.posID" type="text" required />
              </div>
              <div class="field">
                <label>POS 時間 (posDateTime) *</label>
                <input v-model.trim="oneRefundForm.posDateTime" type="text" required placeholder="yyyyMMddHHmmss" />
              </div>
              <div class="field">
                <label>金額 (amt) *</label>
                <input v-model.number="oneRefundForm.amt" type="number" min="1" required />
              </div>
              <div class="field">
                <label>付款碼 (oneTimeKey) *</label>
                <input v-model.trim="oneRefundForm.oneTimeKey" type="text" required />
              </div>
              <div class="field">
                <label>原交易序號 (transNo) *</label>
                <input v-model.trim="oneRefundForm.transNo" type="text" required />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-secondary" :disabled="loading">
                  OnePay 退款 (onepayRefund)
                </button>
              </div>
            </form>
          </template>

          <!-- PacePay -->
          <template v-else>
            <form class="form-grid" @submit.prevent="handlePacepayPayment">
              <div class="field">
                <label>訂單編號 (orderId) *</label>
                <input v-model.trim="paceForm.orderId" type="text" required />
              </div>
              <div class="field">
                <label>金額 (amount) *</label>
                <input v-model.number="paceForm.amount" type="number" min="1" required />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  PacePay 下單 (pacepayPayment)
                </button>
              </div>
            </form>

            <form class="form-grid mt-16" @submit.prevent="handlePacepayVerifyBarcode">
              <div class="field">
                <label>交易序號 (transactionId) *</label>
                <input v-model.trim="paceVerifyForm.transactionId" type="text" required />
              </div>
              <div class="field">
                <label>解密後付款碼 (decryptedKey) *</label>
                <input v-model.trim="paceVerifyForm.decryptedKey" type="text" required />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-secondary" :disabled="loading">
                  條碼驗證 (pacepayVerifyBarcode)
                </button>
              </div>
            </form>

            <form class="form-grid mt-16" @submit.prevent="handlePacepayQueryRefund">
              <div class="field">
                <label>交易序號 (transactionId) *</label>
                <input v-model.trim="paceQueryRefundForm.transactionId" type="text" required />
              </div>
              <div class="field">
                <label>退款金額 (amount) *</label>
                <input v-model.number="paceQueryRefundForm.amount" type="number" min="1" required />
              </div>
              <div class="form-actions">
                <button type="button" class="btn btn-outline" :disabled="loading" @click="handlePacepayQuery">
                  交易查詢 (pacePayQuery)
                </button>
                <button type="submit" class="btn btn-secondary" :disabled="loading">
                  PacePay 退款 (pacePayRefund)
                </button>
              </div>
            </form>
          </template>
        </template>

        <!-- Tab 2: 贈品券與發票還原 -->
        <template v-else-if="activeTab === 'couponInvoice'">
          <form class="form-grid" @submit.prevent="handleCouponByInvoice">
            <div class="field">
              <label>發票號碼 (invoiceNo) *</label>
              <input v-model.trim="couponInvoiceForm.invoiceNo" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                依發票查贈品券 (getCouponByInvoiceNO)
              </button>
            </div>
          </form>

          <form class="form-grid mt-16" @submit.prevent="handleCouponStatus">
            <div class="field wide-col">
              <label>優惠券編號清單 (couponIdsStr，逗號分隔) *</label>
              <input v-model.trim="couponStatusForm.couponIdsStr" type="text" required placeholder="CP001, CP002" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-secondary" :disabled="loading">
                查詢優惠券狀態 (getCouponStatus)
              </button>
            </div>
          </form>

          <form class="form-grid mt-16" @submit.prevent="handleCouponInvalid">
            <div class="field">
              <label>據點 (center) *</label>
              <input v-model.trim="couponInvalidForm.center" type="text" required />
            </div>
            <div class="field">
              <label>優惠券 ID 清單 (couponID，逗號分隔) *</label>
              <input v-model.trim="couponInvalidForm.couponID" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-secondary" :disabled="loading">
                優惠券失效 (doCouponInvalid)
              </button>
            </div>
          </form>

          <form class="form-grid mt-16" @submit.prevent="handleRecoveryInvoice">
            <div class="field">
              <label>發票號碼 (invoiceNO) *</label>
              <input v-model.trim="invoiceRecoveryForm.invoiceNO" type="text" required />
            </div>
            <div class="field">
              <label>收銀員編號 (cashierID) *</label>
              <input v-model.trim="invoiceRecoveryForm.cashierID" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                發票還原 (doRecoveryInvoice)
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 3: ReadingSpace 書房作業 -->
        <template v-else-if="activeTab === 'readingSpace'">
          <form class="form-grid" @submit.prevent="handleRsPurchase">
            <div class="field">
              <label>據點 (center) *</label>
              <input v-model.trim="rsForm.center" type="text" required />
            </div>
            <div class="field">
              <label>櫃位代碼 (counterID) *</label>
              <input v-model.trim="rsForm.counterID" type="text" required />
            </div>
            <div class="field">
              <label>POS 機號 (posID) *</label>
              <input v-model.trim="rsForm.posID" type="text" required />
            </div>
            <div class="field">
              <label>卡號 (cardNO) *</label>
              <input v-model.trim="rsForm.cardNO" type="text" required />
            </div>
            <div class="field">
              <label>金額 (price) *</label>
              <input v-model.number="rsForm.price" type="number" min="0" required />
            </div>
            <div class="field">
              <label>發票號碼 (invoiceNO，退款用)</label>
              <input v-model.trim="rsForm.invoiceNO" type="text" />
            </div>
            <div class="field">
              <label>原交易日期 (refundDate，退款用)</label>
              <input v-model.trim="rsForm.refundDate" type="text" placeholder="YYYYMMDD" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                購票扣款 (purchase)
              </button>
              <button type="button" class="btn btn-secondary" :disabled="loading" @click="handleRsEnter">
                進場 (enter)
              </button>
              <button type="button" class="btn btn-secondary" :disabled="loading" @click="handleRsExit">
                出場 (exit)
              </button>
              <button type="button" class="btn btn-outline" :disabled="loading" @click="handleRsRefund">
                退款 (refund)
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 4: POS 交易明細查詢 (PosDetailService) -->
        <template v-else-if="activeTab === 'posDetail'">
          <form class="form-grid" @submit.prevent="handleTdByInvoice">
            <div class="field">
              <label>據點 (center) *</label>
              <input v-model.trim="tdInvoiceForm.center" type="text" required />
            </div>
            <div class="field">
              <label>發票號碼 (invoiceNO) *</label>
              <input v-model.trim="tdInvoiceForm.invoiceNO" type="text" required />
            </div>
            <div class="field">
              <label>發票日期 (invoiceDate)</label>
              <input v-model.trim="tdInvoiceForm.invoiceDate" type="text" placeholder="YYYYMMDD" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                依發票查明細 (getTDByInvoiceNO)
              </button>
            </div>
          </form>

          <form class="form-grid mt-16" @submit.prevent="handleTdByCard">
            <div class="field">
              <label>據點 (center) *</label>
              <input v-model.trim="tdCardForm.center" type="text" required />
            </div>
            <div class="field">
              <label>起始日期 (start) *</label>
              <input v-model.trim="tdCardForm.start" type="text" required placeholder="YYYYMMDD" />
            </div>
            <div class="field">
              <label>結束日期 (end) *</label>
              <input v-model.trim="tdCardForm.end" type="text" required placeholder="YYYYMMDD" />
            </div>
            <div class="field">
              <label>卡號 (cardNo) *</label>
              <input v-model.trim="tdCardForm.cardNo" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-secondary" :disabled="loading">
                依會員卡查明細 (getTDByCardNO)
              </button>
            </div>
          </form>

          <form class="form-grid mt-16" @submit.prevent="handleTdByCreditCard">
            <div class="field">
              <label>據點 (center) *</label>
              <input v-model.trim="tdCreditForm.center" type="text" required />
            </div>
            <div class="field">
              <label>起始日期 (invoiceDateS) *</label>
              <input v-model.trim="tdCreditForm.invoiceDateS" type="text" required placeholder="YYYYMMDD" />
            </div>
            <div class="field">
              <label>結束日期 (invoiceDateE) *</label>
              <input v-model.trim="tdCreditForm.invoiceDateE" type="text" required placeholder="YYYYMMDD" />
            </div>
            <div class="field">
              <label>卡號前碼 (preCardNo) *</label>
              <input v-model.trim="tdCreditForm.preCardNo" type="text" required />
            </div>
            <div class="field">
              <label>卡號後碼 (endCardNo) *</label>
              <input v-model.trim="tdCreditForm.endCardNo" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-outline" :disabled="loading">
                依信用卡號查明細 (getTDByCreditCardNO)
              </button>
            </div>
          </form>
        </template>

        <!-- Tab 5: 特權服務 (PrivilegeService) -->
        <template v-else>
          <form class="form-grid" @submit.prevent="handlePrivilegeSearch">
            <div class="field">
              <label>身分型態 (type) *</label>
              <select v-model="privSearchForm.type">
                <option value="cardno">cardno</option>
                <option value="mobile">mobile</option>
              </select>
            </div>
            <div class="field">
              <label>會員識別碼 (identity) *</label>
              <input v-model.trim="privSearchForm.identity" type="text" required />
            </div>
            <div class="field">
              <label>品牌代碼 (brandCode) *</label>
              <input v-model.trim="privSearchForm.brandCode" type="text" required />
            </div>
            <div class="field">
              <label>門市代碼 (storeCode) *</label>
              <input v-model.trim="privSearchForm.storeCode" type="text" required />
            </div>
            <div class="field">
              <label>來源 UUID (sourceUuid) *</label>
              <input v-model.trim="privSearchForm.sourceUuid" type="text" required />
            </div>
            <div class="field">
              <label>特權代碼 (privilegeCode) *</label>
              <input v-model.trim="privSearchForm.privilegeCode" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">
                特權查詢 (search)
              </button>
            </div>
          </form>

          <form class="form-grid mt-16" @submit.prevent="handlePrivilegeTxCheck">
            <div class="field">
              <label>序號類型 (convertedType) *</label>
              <select v-model="privCheckForm.convertedType">
                <option value="transaction_id">transaction_id</option>
                <option value="mmrm_tid">mmrm_tid</option>
              </select>
            </div>
            <div class="field">
              <label>交易序號 (transactionId) *</label>
              <input v-model.trim="privCheckForm.transactionId" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-secondary" :disabled="loading">
                中台交易狀態檢查 (transactionCheck)
              </button>
            </div>
          </form>

          <form class="form-grid mt-16" @submit.prevent="handlePrivilegeAvailableList">
            <div class="field">
              <label>品牌代碼 (brandCode) *</label>
              <input v-model.trim="privAvailForm.brandCode" type="text" required />
            </div>
            <div class="field">
              <label>門市代碼 (storeCode) *</label>
              <input v-model.trim="privAvailForm.storeCode" type="text" required />
            </div>
            <div class="field">
              <label>身分型態 (type) *</label>
              <select v-model="privAvailForm.type">
                <option value="cardno">cardno</option>
                <option value="mobile">mobile</option>
              </select>
            </div>
            <div class="field">
              <label>會員識別碼 (identity) *</label>
              <input v-model.trim="privAvailForm.identity" type="text" required />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-outline" :disabled="loading">
                可用特權清單 (availableList)
              </button>
            </div>
          </form>
        </template>

        <!-- 列表型回應表格 -->
        <div v-if="listRows.length > 0" class="table-wrap mt-16">
          <div class="section-header mb-8">
            <h3 class="section-title">查詢結果清單</h3>
            <span class="stat-pill">共 <strong>{{ listRows.length }}</strong> 筆</span>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th v-for="col in listColumns" :key="col">{{ col }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, idx) in listRows" :key="idx">
                <td class="mono">{{ idx + 1 }}</td>
                <td v-for="col in listColumns" :key="col">{{ formatCell(row[col]) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 單筆物件回應明細 -->
        <div v-if="objectEntries.length > 0" class="result-panel mt-16">
          <h3 class="section-title mb-8">單筆作業回應內容</h3>
          <dl class="kv-grid">
            <div v-for="[k, v] in objectEntries" :key="k">
              <dt>{{ k }}</dt>
              <dd class="mono">{{ formatCell(v) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 原始文字回應 -->
        <div v-if="rawTextResult" class="result-panel mt-16">
          <h3 class="section-title mb-8">文字回應內容</h3>
          <pre class="raw-pre">{{ rawTextResult }}</pre>
        </div>

        <!-- 操作紀錄 -->
        <div class="table-wrap mt-16">
          <h3 class="section-title mb-8">近期操作紀錄</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>端點</th>
                <th>狀態</th>
                <th>訊息</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="logs.length === 0">
                <td colspan="4" class="empty-td">尚無操作紀錄</td>
              </tr>
              <tr v-for="(item, idx) in logs" :key="idx">
                <td class="mono">{{ item.time }}</td>
                <td class="mono">{{ item.endpoint }}</td>
                <td>
                  <span :class="['pill', item.ok ? 'pill-ok' : 'pill-err']">
                    {{ item.ok ? '成功' : '失敗' }}
                  </span>
                </td>
                <td>{{ item.message }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { pos2Api } from '@/api/pos2Api';

const tabs = [
  { key: 'payment', label: '行動支付 (Line/PX/TW/One/Pace)' },
  { key: 'couponInvoice', label: '贈品券與發票還原' },
  { key: 'readingSpace', label: 'ReadingSpace 書房' },
  { key: 'posDetail', label: '交易明細查詢 (TD)' },
  { key: 'privilege', label: '特權服務 (Privilege)' },
];

const payChannels = [
  { key: 'linepay', label: 'LinePay' },
  { key: 'pxpay', label: 'PXPay' },
  { key: 'taiwanpay', label: 'TaiwanPay' },
  { key: 'onepay', label: 'OnePay' },
  { key: 'pacepay', label: 'PacePay' },
];

function nowCompact() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  );
}

const serviceVersion = ref('pos2');
const activeTab = ref('payment');
const activePay = ref('linepay');
const loading = ref(false);
const latestResult = ref(null);
const logs = ref([]);

const alert = reactive({
  isError: false,
  message: '',
});

const lineForm = reactive({
  orderId: '',
  center: 'BY001',
  counterID: '',
  productName: '比漾商品',
  amt: 100,
  oneTimeKey: '',
});
const lineDetailForm = reactive({ transactionId: '' });
const lineRefundForm = reactive({ orderId: '' });

const pxForm = reactive({
  orderId: '',
  center: 'BY001',
  counterID: '',
  posID: '',
  posDateTime: nowCompact(),
  productName: '比漾商品',
  amt: 100,
  oneTimeKey: '',
});
const pxRefundForm = reactive({
  transactionId: '',
  orderId: '',
  center: 'BY001',
  posID: '',
  productName: '比漾商品',
  amt: 100,
  newOrderId: '',
  posDateTime: nowCompact(),
});

const tpForm = reactive({ orderId: '', posID: '', amt: 100, oneTimeKey: '' });
const tpRefundForm = reactive({ amt: 100, orderId: '' });

const oneForm = reactive({
  orderId: '',
  posID: '',
  posDateTime: nowCompact(),
  amt: 100,
  oneTimeKey: '',
  tradeType: 'PAYMENT',
});
const oneRefundForm = reactive({
  newOrderId: '',
  posID: '',
  posDateTime: nowCompact(),
  amt: 100,
  oneTimeKey: '',
  transNo: '',
});

const paceForm = reactive({ orderId: '', amount: 100 });
const paceVerifyForm = reactive({ transactionId: '', decryptedKey: '' });
const paceQueryRefundForm = reactive({ transactionId: '', amount: 100 });

const couponInvoiceForm = reactive({ invoiceNo: '' });
const couponStatusForm = reactive({ couponIdsStr: '' });
const couponInvalidForm = reactive({ center: 'BY001', couponID: '' });
const invoiceRecoveryForm = reactive({ invoiceNO: '', cashierID: '' });

const rsForm = reactive({
  center: 'BY001',
  counterID: '',
  posID: '',
  cardNO: '',
  price: 0,
  invoiceNO: '',
  refundDate: '',
});

const tdInvoiceForm = reactive({ center: 'BY001', invoiceNO: '', invoiceDate: '' });
const tdCardForm = reactive({ center: 'BY001', start: '', end: '', cardNo: '' });
const tdCreditForm = reactive({
  center: 'BY001',
  invoiceDateS: '',
  invoiceDateE: '',
  preCardNo: '',
  endCardNo: '',
});

const privSearchForm = reactive({
  type: 'cardno',
  identity: '',
  brandCode: '',
  storeCode: '',
  sourceUuid: '',
  privilegeCode: '',
});
const privCheckForm = reactive({ convertedType: 'transaction_id', transactionId: '' });
const privAvailForm = reactive({ brandCode: '', storeCode: '', type: 'cardno', identity: '' });

function notify(isError, message) {
  alert.isError = isError;
  alert.message = message;
}

function switchTab(key) {
  activeTab.value = key;
  notify(false, '');
}

function clearAll() {
  latestResult.value = null;
  logs.value = [];
  notify(false, '');
}

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

const listRows = computed(() => (Array.isArray(latestResult.value) ? latestResult.value : []));

const listColumns = computed(() => {
  const set = new Set();
  for (const row of listRows.value) {
    if (row && typeof row === 'object') {
      Object.keys(row).forEach((k) => {
        if (row[k] !== null && row[k] !== undefined) set.add(k);
      });
    }
  }
  return Array.from(set);
});

const objectEntries = computed(() => {
  const data = latestResult.value;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  return Object.entries(data).filter(([, v]) => v !== null && v !== undefined && v !== '');
});

const rawTextResult = computed(() =>
  typeof latestResult.value === 'string' && latestResult.value.trim() ? latestResult.value : ''
);

function recordLog(endpoint, ok, message) {
  logs.value.unshift({
    time: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
    endpoint,
    ok,
    message,
  });
}

async function runAction(endpoint, fn, successText) {
  loading.value = true;
  notify(false, '');
  try {
    const res = await fn();
    latestResult.value = res;
    const msg =
      typeof successText === 'function' ? successText(res) : res?.message || successText || '執行完成';
    notify(false, msg);
    recordLog(endpoint, true, msg);
  } catch (err) {
    latestResult.value = null;
    const msg = `作業失敗：${err?.message || err}`;
    notify(true, msg);
    recordLog(endpoint, false, msg);
  } finally {
    loading.value = false;
  }
}

// LinePay
function handleLinePayment() {
  runAction('/LinePay/payment', () => pos2Api.linePayment(lineForm, serviceVersion.value), 'LinePay 支付完成');
}
function handleLineDetail() {
  runAction(
    '/LinePay/detail',
    () => pos2Api.linePaymentDetail(lineDetailForm.transactionId, serviceVersion.value),
    'LinePay 明細查詢完成'
  );
}
function handleLineRefund() {
  runAction(
    '/LinePay/refund',
    () => pos2Api.linePayRefund(lineRefundForm.orderId, serviceVersion.value),
    'LinePay 退款完成'
  );
}

// PXPay
function handlePxpayPayment() {
  runAction('/PXPay/payment', () => pos2Api.pxpayPayment(pxForm, serviceVersion.value), 'PXPay 支付完成');
}
function handlePxpayQuery() {
  runAction('/PXPay/query', () => pos2Api.pxpayQuery(pxForm.orderId, serviceVersion.value), 'PXPay 查詢完成');
}
function handlePxpayRefund() {
  runAction('/PXPay/refund', () => pos2Api.pxpayRefund(pxRefundForm, serviceVersion.value), 'PXPay 退款完成');
}

// TaiwanPay
function handleTaiwanpayPayment() {
  runAction(
    '/TaiwanPay/payment',
    () => pos2Api.taiwanpayPayment(tpForm, serviceVersion.value),
    'TaiwanPay 支付完成'
  );
}
function handleTaiwanpayQuery() {
  runAction(
    '/TaiwanPay/query',
    () => pos2Api.taiwanpayQuery(tpForm.orderId, tpForm.posID, serviceVersion.value),
    'TaiwanPay 查詢完成'
  );
}
function handleTaiwanpayStatus() {
  runAction(
    '/TaiwanPay/queryTransactionStatus',
    () => pos2Api.taiwanPayQueryStatus(tpForm.orderId, serviceVersion.value),
    'TaiwanPay 交易狀態查詢完成'
  );
}
function handleTaiwanpayRefund() {
  runAction(
    '/TaiwanPay/refund',
    () => pos2Api.taiwanpayRefund(tpRefundForm.amt, tpRefundForm.orderId, serviceVersion.value),
    'TaiwanPay 退款完成'
  );
}

// OnePay
function handleOnepayPayment() {
  runAction('/OnePay/payment', () => pos2Api.onepayPayment(oneForm, serviceVersion.value), 'OnePay 支付完成');
}
function handleOnepayQuery() {
  runAction('/OnePay/query', () => pos2Api.onepayQuery(oneForm, serviceVersion.value), 'OnePay 查詢完成');
}
function handleOnepayRefund() {
  runAction('/OnePay/refund', () => pos2Api.onepayRefund(oneRefundForm, serviceVersion.value), 'OnePay 退款完成');
}

// PacePay
function handlePacepayPayment() {
  runAction(
    '/PacePay/payment',
    () => pos2Api.pacepayPayment(paceForm.orderId, paceForm.amount, serviceVersion.value),
    'PacePay 下單完成'
  );
}
function handlePacepayVerifyBarcode() {
  runAction(
    '/PacePay/verifyBarcode',
    () => pos2Api.pacepayVerifyBarcode(paceVerifyForm.transactionId, paceVerifyForm.decryptedKey, serviceVersion.value),
    'PacePay 條碼驗證完成'
  );
}
function handlePacepayQuery() {
  runAction(
    '/PacePay/query',
    () => pos2Api.pacePayQuery(paceQueryRefundForm.transactionId, serviceVersion.value),
    'PacePay 查詢完成'
  );
}
function handlePacepayQueryRefund() {
  runAction(
    '/PacePay/refund',
    () => pos2Api.pacePayRefund(paceQueryRefundForm.transactionId, paceQueryRefundForm.amount, serviceVersion.value),
    'PacePay 退款完成'
  );
}

// Coupon & Invoice
function handleCouponByInvoice() {
  runAction(
    '/Coupon/getCouponByInvoiceNO',
    () => pos2Api.getCouponByInvoiceNO(couponInvoiceForm.invoiceNo, serviceVersion.value),
    (res) => `查詢完成，共 ${Array.isArray(res) ? res.length : 0} 筆優惠券`
  );
}
function handleCouponStatus() {
  runAction(
    '/Coupon/getCouponStatus',
    () => pos2Api.getCouponStatus(couponStatusForm.couponIdsStr, serviceVersion.value),
    (res) => `查詢完成，共 ${Array.isArray(res) ? res.length : 0} 筆狀態`
  );
}
function handleCouponInvalid() {
  runAction(
    '/Coupon/doCouponInvalid',
    () => pos2Api.doCouponInvalid(couponInvalidForm.center, couponInvalidForm.couponID, serviceVersion.value),
    '優惠券失效作業完成'
  );
}
function handleRecoveryInvoice() {
  runAction(
    '/Invoice/doRecoveryInvoice',
    () => pos2Api.doRecoveryInvoice(invoiceRecoveryForm.invoiceNO, invoiceRecoveryForm.cashierID, serviceVersion.value),
    '發票還原作業完成'
  );
}

// ReadingSpace
function handleRsPurchase() {
  runAction('/ReadingSpace/purchase', () => pos2Api.readingSpacePurchase(rsForm, serviceVersion.value), '書房扣款完成');
}
function handleRsEnter() {
  runAction(
    `/ReadingSpace/enter/${rsForm.center}/${rsForm.cardNO}`,
    () => pos2Api.readingSpaceEnter(rsForm.center, rsForm.cardNO, serviceVersion.value),
    '書房進場完成'
  );
}
function handleRsExit() {
  runAction(
    `/ReadingSpace/exit/${rsForm.center}/${rsForm.cardNO}`,
    () => pos2Api.readingSpaceExit(rsForm.center, rsForm.cardNO, serviceVersion.value),
    '書房出場完成'
  );
}
function handleRsRefund() {
  const { center, invoiceNO, cardNO, refundDate } = rsForm;
  runAction(
    `/ReadingSpace/refund/${center}/${invoiceNO}/${cardNO}/${refundDate}`,
    () => pos2Api.readingSpaceRefund(center, invoiceNO, cardNO, refundDate, serviceVersion.value),
    '書房退款完成'
  );
}

// PosDetail
function handleTdByInvoice() {
  const { center, invoiceNO, invoiceDate } = tdInvoiceForm;
  runAction(
    '/PosDetail/getTDByInvoiceNO',
    () => pos2Api.getTDByInvoiceNO(center, invoiceNO, invoiceDate, serviceVersion.value),
    (res) => `查詢完成，共 ${Array.isArray(res) ? res.length : res ? 1 : 0} 筆資料`
  );
}
function handleTdByCard() {
  const { center, start, end, cardNo } = tdCardForm;
  runAction(
    '/PosDetail/getTDByCardNO',
    () => pos2Api.getTDByCardNO(center, start, end, cardNo, serviceVersion.value),
    (res) => `查詢完成，共 ${Array.isArray(res) ? res.length : 0} 筆明細`
  );
}
function handleTdByCreditCard() {
  const { center, invoiceDateS, invoiceDateE, preCardNo, endCardNo } = tdCreditForm;
  runAction(
    '/PosDetail/getTDByCreditCardNO',
    () => pos2Api.getTDByCreditCardNO(center, invoiceDateS, invoiceDateE, preCardNo, endCardNo, serviceVersion.value),
    (res) => `查詢完成，共 ${Array.isArray(res) ? res.length : 0} 筆明細`
  );
}

// Privilege
function handlePrivilegeSearch() {
  runAction('/Privilege/search', () => pos2Api.privilegeSearch(privSearchForm, serviceVersion.value), '特權查詢完成');
}
function handlePrivilegeTxCheck() {
  runAction(
    '/Privilege/transactionCheck',
    () => pos2Api.privilegeTransactionCheck(privCheckForm.convertedType, privCheckForm.transactionId, serviceVersion.value),
    '特權交易檢查完成'
  );
}
function handlePrivilegeAvailableList() {
  const { brandCode, storeCode, type, identity } = privAvailForm;
  runAction(
    '/Privilege/availableList',
    () => pos2Api.privilegeAvailableList(brandCode, storeCode, type, identity, serviceVersion.value),
    '可用特權清單查詢完成'
  );
}
</script>

<style scoped>
.pos2-page {
  padding: 22px;
  background: #f4f6f9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  color: #1f2937;
}
.pos2-container {
  max-width: 1320px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.pos2-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: #fff;
  padding: 16px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.pos2-header h2 {
  margin: 0;
  font-size: 20px;
}
.pos2-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.service-switch {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.service-switch select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 6px 10px;
  font-size: 12px;
  background: #fff;
}
.alert {
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 13px;
}
.alert-ok {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}
.alert-err {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.card {
  background: #fff;
  padding: 20px 22px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
}
.tab-btn {
  border: 1px solid #d1d5db;
  background: #f9fafb;
  color: #374151;
  border-radius: 6px;
  padding: 7px 14px;
  font-size: 13px;
  cursor: pointer;
}
.tab-btn.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.sub-tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}
.sub-tab-btn {
  border: 1px solid #d1d5db;
  background: #fff;
  color: #374151;
  border-radius: 5px;
  padding: 5px 12px;
  font-size: 12px;
  cursor: pointer;
}
.sub-tab-btn.active {
  background: #1e40af;
  border-color: #1e40af;
  color: #fff;
  font-weight: 600;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.wide-col {
  grid-column: 1 / -1;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.field input,
.field select {
  border: 1px solid #d1d5db;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
}
.form-actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.section-title {
  margin: 0;
  font-size: 15px;
}
.stat-pill {
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 12px;
  color: #374151;
}
.result-panel {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 14px 16px;
  background: #fcfcfd;
}
.kv-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 10px;
}
.kv-grid dt {
  font-size: 11px;
  color: #6b7280;
  margin-bottom: 2px;
}
.kv-grid dd {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  word-break: break-all;
}
.raw-pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.mb-8 {
  margin-bottom: 8px;
}
.mt-16 {
  margin-top: 16px;
}
.table-wrap {
  overflow-x: auto;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th,
.data-table td {
  padding: 9px 10px;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
  white-space: nowrap;
}
.data-table th {
  background: #f9fafb;
  font-weight: 600;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.empty-td {
  text-align: center !important;
  padding: 24px !important;
  color: #9ca3af;
}
.pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}
.pill-ok {
  background: #d1fae5;
  color: #065f46;
}
.pill-err {
  background: #fee2e2;
  color: #991b1b;
}
.btn {
  border: none;
  border-radius: 5px;
  padding: 8px 15px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
}
.btn-secondary {
  background: #4b5563;
  color: #fff;
}
.btn-outline {
  background: #fff;
  color: #374151;
  border: 1px solid #d1d5db;
}
</style>