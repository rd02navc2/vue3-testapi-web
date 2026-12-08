<template>
  <div class="wb-page">
    <div class="wb-shell">
      <header class="wb-header">
        <div>
          <h1 class="wb-title">POS 營運與支付作業工作台</h1>
          <p class="wb-subtitle">
            整合交易明細、特權核銷、贈品券／發票還原、條碼檢核、ReadingSpace 與行動支付端點
          </p>
        </div>
        <div class="header-actions">
          <span class="env-badge">Base: /Surrounding/rest/pos</span>
          <button type="button" class="btn btn-ghost" @click="resetView">
            清除畫面與紀錄
          </button>
        </div>
      </header>

      <div
        v-if="statusBanner.text"
        :class="['banner', statusBanner.error ? 'banner-error' : 'banner-success']"
      >
        {{ statusBanner.text }}
      </div>

      <section class="wb-card">
        <nav class="main-tabs" aria-label="作業模組">
          <button
            v-for="m in modules"
            :key="m.id"
            type="button"
            :class="['main-tab', { 'is-active': activeModule === m.id }]"
            @click="selectModule(m.id)"
          >
            {{ m.label }}
          </button>
        </nav>

        <!-- 1. 交易明細查詢 -->
        <div v-if="activeModule === 'detail'" class="module-body">
          <div class="panel">
            <h2 class="panel-title">依發票號碼查詢交易明細</h2>
            <form class="grid-form" @submit.prevent="submitInvoiceDetail">
              <div class="control">
                <label>據點 (center) *</label>
                <input v-model.trim="invoiceQuery.center" type="text" required />
              </div>
              <div class="control">
                <label>發票日期 (invoiceDate) *</label>
                <input v-model.trim="invoiceQuery.invoiceDate" type="text" required placeholder="YYYYMMDD" />
              </div>
              <div class="control">
                <label>發票號碼 (invoiceNo) *</label>
                <input v-model.trim="invoiceQuery.invoiceNo" type="text" required />
              </div>
              <div class="form-bar">
                <button type="submit" class="btn btn-primary" :disabled="busy">
                  查詢發票明細
                </button>
              </div>
            </form>
          </div>

          <div class="panel mt-16">
            <h2 class="panel-title">依卡號／信用卡號區間查詢交易明細</h2>
            <form class="grid-form" @submit.prevent="submitCardDetail">
              <div class="control">
                <label>據點 (center) *</label>
                <input v-model.trim="cardQuery.center" type="text" required />
              </div>
              <div class="control">
                <label>起始日期 (invoiceDateS) *</label>
                <input v-model.trim="cardQuery.invoiceDateS" type="text" required placeholder="YYYYMMDD" />
              </div>
              <div class="control">
                <label>結束日期 (invoiceDateE) *</label>
                <input v-model.trim="cardQuery.invoiceDateE" type="text" required placeholder="YYYYMMDD" />
              </div>
              <div class="control">
                <label>查詢條件類型 *</label>
                <select v-model="cardQuery.searchType">
                  <option value="card">單一卡號 (getDetailByCardNO)</option>
                  <option value="credit">信用卡前後段 (getDetailByCreditCardNO)</option>
                </select>
              </div>
              <template v-if="cardQuery.searchType === 'card'">
                <div class="control span-2">
                  <label>卡號 (cardNo) *</label>
                  <input v-model.trim="cardQuery.cardNo" type="text" required />
                </div>
              </template>
              <template v-else>
                <div class="control">
                  <label>卡號前段 (preCardNo) *</label>
                  <input v-model.trim="cardQuery.preCardNo" type="text" required />
                </div>
                <div class="control">
                  <label>卡號後段 (endCardNo) *</label>
                  <input v-model.trim="cardQuery.endCardNo" type="text" required />
                </div>
              </template>
              <div class="form-bar">
                <button type="submit" class="btn btn-primary" :disabled="busy">
                  查詢卡號明細
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- 2. 特權查詢／核銷／查單 -->
        <div v-else-if="activeModule === 'privilege'" class="module-body">
          <div class="panel">
            <h2 class="panel-title">會員特權查詢、可用清單、扣抵與交易查核</h2>
            <form class="grid-form" @submit.prevent="submitPrivilegeSearch">
              <div class="control">
                <label>品牌代碼 (brandCode) *</label>
                <input v-model.trim="privilegeState.brandCode" type="text" required />
              </div>
              <div class="control">
                <label>門市代碼 (storeCode) *</label>
                <input v-model.trim="privilegeState.storeCode" type="text" required />
              </div>
              <div class="control">
                <label>身分型態 (type) *</label>
                <input v-model.trim="privilegeState.type" type="text" required placeholder="cardno / mobile" />
              </div>
              <div class="control">
                <label>會員識別碼 (identity) *</label>
                <input v-model.trim="privilegeState.identity" type="text" required />
              </div>
              <div class="control">
                <label>來源 UUID (sourceUuid)</label>
                <input v-model.trim="privilegeState.sourceUuid" type="text" />
              </div>
              <div class="control">
                <label>特權代碼 (privilegeCode)</label>
                <input v-model.trim="privilegeState.privilegeCode" type="text" />
              </div>
              <div class="control">
                <label>交易序號 (transactionId)</label>
                <input v-model.trim="privilegeState.transactionId" type="text" />
              </div>
              <div class="control">
                <label>扣抵交易別 (transactionType)</label>
                <select v-model="privilegeState.transactionType">
                  <option value="normal">normal（扣抵）</option>
                  <option value="cancel">cancel（取消）</option>
                </select>
              </div>
              <div class="control">
                <label>數量 (quantity)</label>
                <input v-model.number="privilegeState.quantity" type="number" min="1" />
              </div>
              <div class="control">
                <label>查單編號型態 (checkType)</label>
                <select v-model="privilegeState.checkType">
                  <option value="tid">tid → transaction_id</option>
                  <option value="mmrm">mmrm → mmrm_tid</option>
                </select>
              </div>
              <div class="form-bar">
                <button type="submit" class="btn btn-primary" :disabled="busy">
                  特權查詢 (search)
                </button>
                <button type="button" class="btn btn-secondary" :disabled="busy" @click="submitAvailablePrivileges">
                  可用特權清單 (available_list)
                </button>
                <button type="button" class="btn btn-secondary" :disabled="busy" @click="submitPrivilegeRedeem">
                  特權扣抵／取消 (redeem)
                </button>
                <button type="button" class="btn btn-ghost" :disabled="busy" @click="submitPrivilegeCheck">
                  交易狀態檢查 (transaction_check)
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- 3. 贈品券、發票還原與條碼檢核 -->
        <div v-else-if="activeModule === 'couponInvoiceBarcode'" class="module-body">
          <div class="two-col">
            <div class="panel">
              <h2 class="panel-title">贈品券查詢</h2>
              <form class="grid-form" @submit.prevent="submitCouponLookup">
                <div class="control span-2">
                  <label>發票號碼 (invoiceNO) *</label>
                  <input v-model.trim="couponLookup.invoiceNO" type="text" required />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-primary" :disabled="busy">
                    查詢贈品券
                  </button>
                </div>
              </form>
            </div>

            <div class="panel">
              <h2 class="panel-title">贈品券失效</h2>
              <form class="grid-form" @submit.prevent="submitCouponInvalid">
                <div class="control">
                  <label>據點 (center) *</label>
                  <input v-model.trim="couponInvalid.center" type="text" required />
                </div>
                <div class="control">
                  <label>優惠券 ID (couponID，逗號分隔) *</label>
                  <input v-model.trim="couponInvalid.couponID" type="text" required />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-secondary" :disabled="busy">
                    執行失效
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div class="two-col mt-16">
            <div class="panel">
              <h2 class="panel-title">發票還原</h2>
              <form class="grid-form" @submit.prevent="submitInvoiceRecovery">
                <div class="control">
                  <label>發票號碼 (invoiceNO) *</label>
                  <input v-model.trim="invoiceRecovery.invoiceNO" type="text" required />
                </div>
                <div class="control">
                  <label>收銀員編號 (cashierID) *</label>
                  <input v-model.trim="invoiceRecovery.cashierID" type="text" required />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-primary" :disabled="busy">
                    執行發票還原
                  </button>
                </div>
              </form>
            </div>

            <div class="panel">
              <h2 class="panel-title">條碼辨識 (checkBarcode)</h2>
              <form class="grid-form" @submit.prevent="submitBarcodeCheck">
                <div class="control">
                  <label>據點 (center) *</label>
                  <input v-model.trim="barcodeCheck.center" type="text" required />
                </div>
                <div class="control">
                  <label>櫃位代碼 (counterID) *</label>
                  <input v-model.trim="barcodeCheck.counterID" type="text" required />
                </div>
                <div class="control">
                  <label>POS 機號 (posID) *</label>
                  <input v-model.trim="barcodeCheck.posID" type="text" required />
                </div>
                <div class="control">
                  <label>條碼 Hex 字串 (barcode) *</label>
                  <input v-model.trim="barcodeCheck.barcode" type="text" required />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-secondary" :disabled="busy">
                    檢核條碼
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <!-- 4. ReadingSpace 書房作業 -->
        <div v-else-if="activeModule === 'readingSpace'" class="module-body">
          <div class="panel">
            <h2 class="panel-title">ReadingSpace 扣款、進出館、退款與連線測試</h2>
            <form class="grid-form" @submit.prevent="submitRsPurchase">
              <div class="control">
                <label>據點 (center) *</label>
                <input v-model.trim="rsState.center" type="text" required placeholder="例如：BY001 或 C001" />
              </div>
              <div class="control">
                <label>櫃位代碼 (counterID) *</label>
                <input v-model.trim="rsState.counterID" type="text" required />
              </div>
              <div class="control">
                <label>POS 機號 (posID) *</label>
                <input v-model.trim="rsState.posID" type="text" required />
              </div>
              <div class="control">
                <label>卡號 (cardNO) *</label>
                <input v-model.trim="rsState.cardNO" type="text" required />
              </div>
              <div class="control">
                <label>金額 (price) *</label>
                <input v-model.number="rsState.price" type="number" min="0" required />
              </div>
              <div class="control">
                <label>發票號碼 (invoiceNO，退款用)</label>
                <input v-model.trim="rsState.invoiceNO" type="text" />
              </div>
              <div class="control">
                <label>原交易日期 (refundDate，退款用)</label>
                <input v-model.trim="rsState.refundDate" type="text" placeholder="YYYYMMDD" />
              </div>
              <div class="form-bar">
                <button type="submit" class="btn btn-primary" :disabled="busy">
                  扣款 (purchase)
                </button>
                <button type="button" class="btn btn-secondary" :disabled="busy" @click="submitRsEnter">
                  進場 (enter)
                </button>
                <button type="button" class="btn btn-secondary" :disabled="busy" @click="submitRsExit">
                  出場 (exit)
                </button>
                <button type="button" class="btn btn-ghost" :disabled="busy" @click="submitRsRefund">
                  退款 (refund)
                </button>
                <button type="button" class="btn btn-ghost" :disabled="busy" @click="submitRsConnectTest">
                  連線測試 (connectTest)
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- 5. 行動支付 -->
        <div v-else class="module-body">
          <div class="sub-tabs">
            <button
              v-for="ch in channels"
              :key="ch.id"
              type="button"
              :class="['sub-tab', { 'is-active': activeChannel === ch.id }]"
              @click="activeChannel = ch.id"
            >
              {{ ch.label }}
            </button>
          </div>

          <!-- PXPay -->
          <div v-if="activeChannel === 'pxpay'" class="two-col">
            <div class="panel">
              <h2 class="panel-title">PXPay 支付</h2>
              <form class="grid-form" @submit.prevent="submitPxpayPurchase">
                <div class="control">
                  <label>據點 (center) *</label>
                  <input v-model.trim="pxPurchase.center" type="text" required />
                </div>
                <div class="control">
                  <label>櫃位代碼 (counterID) *</label>
                  <input v-model.trim="pxPurchase.counterID" type="text" required />
                </div>
                <div class="control">
                  <label>POS 機號 (posID) *</label>
                  <input v-model.trim="pxPurchase.posID" type="text" required />
                </div>
                <div class="control">
                  <label>POS 時間 (posDateTime) *</label>
                  <input v-model.trim="pxPurchase.posDateTime" type="text" required placeholder="yyyyMMddHHmmss" />
                </div>
                <div class="control">
                  <label>商品名稱 (productName) *</label>
                  <input v-model.trim="pxPurchase.productName" type="text" required />
                </div>
                <div class="control">
                  <label>金額 (amt) *</label>
                  <input v-model.number="pxPurchase.amt" type="number" min="1" required />
                </div>
                <div class="control">
                  <label>OneTimeKey (Hex) *</label>
                  <input v-model.trim="pxPurchase.oneTimeKey" type="text" required />
                </div>
                <div class="control">
                  <label>訂單編號 (orderID) *</label>
                  <input v-model.trim="pxPurchase.orderID" type="text" required />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-primary" :disabled="busy">
                    PXPay 支付
                  </button>
                </div>
              </form>
            </div>

            <div class="panel">
              <h2 class="panel-title">PXPay 退款</h2>
              <form class="grid-form" @submit.prevent="submitPxpayRefund">
                <div class="control">
                  <label>據點 (center) *</label>
                  <input v-model.trim="pxRefund.center" type="text" required />
                </div>
                <div class="control">
                  <label>發票號碼 (invoiceNo) *</label>
                  <input v-model.trim="pxRefund.invoiceNo" type="text" required />
                </div>
                <div class="control">
                  <label>原訂單編號 (orderId) *</label>
                  <input v-model.trim="pxRefund.orderId" type="text" required />
                </div>
                <div class="control">
                  <label>新退款單號 (newOrderId) *</label>
                  <input v-model.trim="pxRefund.newOrderId" type="text" required />
                </div>
                <div class="control span-2">
                  <label>POS 時間 (posDateTime) *</label>
                  <input v-model.trim="pxRefund.posDateTime" type="text" required placeholder="yyyyMMddHHmmss" />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-secondary" :disabled="busy">
                    PXPay 退款
                  </button>
                </div>
              </form>
            </div>
          </div>

          <!-- LinePay -->
          <div v-else-if="activeChannel === 'linepay'" class="two-col">
            <div class="panel">
              <h2 class="panel-title">LinePay 支付</h2>
              <form class="grid-form" @submit.prevent="submitLinePayPurchase">
                <div class="control">
                  <label>據點 (center) *</label>
                  <input v-model.trim="lpPurchase.center" type="text" required />
                </div>
                <div class="control">
                  <label>櫃位代碼 (counterID) *</label>
                  <input v-model.trim="lpPurchase.counterID" type="text" required />
                </div>
                <div class="control">
                  <label>商品名稱 (productName) *</label>
                  <input v-model.trim="lpPurchase.productName" type="text" required />
                </div>
                <div class="control">
                  <label>金額 (amt) *</label>
                  <input v-model.number="lpPurchase.amt" type="number" min="1" required />
                </div>
                <div class="control">
                  <label>OneTimeKey *</label>
                  <input v-model.trim="lpPurchase.oneTimeKey" type="text" required />
                </div>
                <div class="control">
                  <label>訂單編號 (orderID) *</label>
                  <input v-model.trim="lpPurchase.orderID" type="text" required />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-primary" :disabled="busy">
                    LinePay 支付
                  </button>
                </div>
              </form>
            </div>

            <div class="panel">
              <h2 class="panel-title">LinePay 退款</h2>
              <form class="grid-form" @submit.prevent="submitLinePayRefund">
                <div class="control">
                  <label>據點 (center) *</label>
                  <input v-model.trim="lpRefund.center" type="text" required />
                </div>
                <div class="control">
                  <label>發票號碼 (invoiceNO) *</label>
                  <input v-model.trim="lpRefund.invoiceNO" type="text" required />
                </div>
                <div class="control span-2">
                  <label>訂單編號 (orderID) *</label>
                  <input v-model.trim="lpRefund.orderID" type="text" required />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-secondary" :disabled="busy">
                    LinePay 退款
                  </button>
                </div>
              </form>
            </div>
          </div>

          <!-- OnePay -->
          <div v-else-if="activeChannel === 'onepay'" class="two-col">
            <div class="panel">
              <h2 class="panel-title">OnePay 支付與查詢</h2>
              <form class="grid-form" @submit.prevent="submitOnePayPurchase">
                <div class="control">
                  <label>據點 (center) *</label>
                  <input v-model.trim="opPurchase.center" type="text" required />
                </div>
                <div class="control">
                  <label>櫃位代碼 (counterID) *</label>
                  <input v-model.trim="opPurchase.counterID" type="text" required />
                </div>
                <div class="control">
                  <label>POS 機號 (posID) *</label>
                  <input v-model.trim="opPurchase.posID" type="text" required />
                </div>
                <div class="control">
                  <label>POS 時間 (posDateTime) *</label>
                  <input v-model.trim="opPurchase.posDateTime" type="text" required placeholder="yyyyMMddHHmmss" />
                </div>
                <div class="control">
                  <label>商品名稱 (productName) *</label>
                  <input v-model.trim="opPurchase.productName" type="text" required />
                </div>
                <div class="control">
                  <label>金額 (amt) *</label>
                  <input v-model.number="opPurchase.amt" type="number" min="1" required />
                </div>
                <div class="control">
                  <label>OneTimeKey *</label>
                  <input v-model.trim="opPurchase.oneTimeKey" type="text" required />
                </div>
                <div class="control">
                  <label>訂單編號 (orderID) *</label>
                  <input v-model.trim="opPurchase.orderID" type="text" required />
                </div>
                <div class="control">
                  <label>行動支付類別 (moPayType) *</label>
                  <input v-model.trim="opPurchase.moPayType" type="text" required />
                </div>
                <div class="control">
                  <label>查詢交易別 (tradeType)</label>
                  <input v-model.trim="opPurchase.tradeType" type="text" placeholder="例如：PAYMENT" />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-primary" :disabled="busy">
                    OnePay 支付
                  </button>
                  <button type="button" class="btn btn-ghost" :disabled="busy" @click="submitOnePayQuery">
                    OnePay 查詢
                  </button>
                </div>
              </form>
            </div>

            <div class="panel">
              <h2 class="panel-title">OnePay 退款</h2>
              <form class="grid-form" @submit.prevent="submitOnePayRefund">
                <div class="control">
                  <label>據點 (center) *</label>
                  <input v-model.trim="opRefund.center" type="text" required />
                </div>
                <div class="control">
                  <label>發票號碼 (invoiceNo) *</label>
                  <input v-model.trim="opRefund.invoiceNo" type="text" required />
                </div>
                <div class="control">
                  <label>原訂單編號 (orderId) *</label>
                  <input v-model.trim="opRefund.orderId" type="text" required />
                </div>
                <div class="control">
                  <label>新退款單號 (newOrderId) *</label>
                  <input v-model.trim="opRefund.newOrderId" type="text" required />
                </div>
                <div class="control">
                  <label>POS 機號 (posId) *</label>
                  <input v-model.trim="opRefund.posId" type="text" required />
                </div>
                <div class="control">
                  <label>POS 時間 (posDateTime) *</label>
                  <input v-model.trim="opRefund.posDateTime" type="text" required placeholder="yyyyMMddHHmmss" />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-secondary" :disabled="busy">
                    OnePay 退款
                  </button>
                </div>
              </form>
            </div>
          </div>

          <!-- TaiwanPay -->
          <div v-else class="two-col">
            <div class="panel">
              <h2 class="panel-title">TaiwanPay 支付與查詢</h2>
              <form class="grid-form" @submit.prevent="submitTaiwanPayPurchase">
                <div class="control">
                  <label>據點 (center) *</label>
                  <input v-model.trim="tpPurchase.center" type="text" required />
                </div>
                <div class="control">
                  <label>櫃位代碼 (counterID) *</label>
                  <input v-model.trim="tpPurchase.counterID" type="text" required />
                </div>
                <div class="control">
                  <label>POS 機號 (posID) *</label>
                  <input v-model.trim="tpPurchase.posID" type="text" required />
                </div>
                <div class="control">
                  <label>POS 時間 (posDateTime) *</label>
                  <input v-model.trim="tpPurchase.posDateTime" type="text" required placeholder="yyyyMMddHHmmss" />
                </div>
                <div class="control">
                  <label>商品名稱 (productName) *</label>
                  <input v-model.trim="tpPurchase.productName" type="text" required />
                </div>
                <div class="control">
                  <label>金額 (amt) *</label>
                  <input v-model.number="tpPurchase.amt" type="number" min="1" required />
                </div>
                <div class="control">
                  <label>OneTimeKey (Hex) *</label>
                  <input v-model.trim="tpPurchase.oneTimeKey" type="text" required />
                </div>
                <div class="control">
                  <label>訂單編號 (orderID) *</label>
                  <input v-model.trim="tpPurchase.orderID" type="text" required />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-primary" :disabled="busy">
                    TaiwanPay 支付
                  </button>
                  <button type="button" class="btn btn-ghost" :disabled="busy" @click="submitTaiwanPayQuery">
                    TaiwanPay 查詢
                  </button>
                </div>
              </form>
            </div>

            <div class="panel">
              <h2 class="panel-title">TaiwanPay 退款</h2>
              <form class="grid-form" @submit.prevent="submitTaiwanPayRefund">
                <div class="control">
                  <label>據點 (center) *</label>
                  <input v-model.trim="tpRefund.center" type="text" required />
                </div>
                <div class="control">
                  <label>發票號碼 (invoiceNO) *</label>
                  <input v-model.trim="tpRefund.invoiceNO" type="text" required />
                </div>
                <div class="control">
                  <label>訂單編號 (orderID) *</label>
                  <input v-model.trim="tpRefund.orderID" type="text" required />
                </div>
                <div class="control">
                  <label>POS 機號 (posID) *</label>
                  <input v-model.trim="tpRefund.posID" type="text" required />
                </div>
                <div class="control span-2">
                  <label>POS 時間 (posDateTime) *</label>
                  <input v-model.trim="tpRefund.posDateTime" type="text" required placeholder="yyyyMMddHHmmss" />
                </div>
                <div class="form-bar">
                  <button type="submit" class="btn btn-secondary" :disabled="busy">
                    TaiwanPay 退款
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <!-- 巢狀 PosDetailBean 卡片 -->
        <div v-if="detailBeans.length > 0" class="panel mt-16">
          <div class="panel-head">
            <h2 class="panel-title">PosDetailBean 交易與商品／信用卡明細</h2>
            <span class="badge">{{ detailBeans.length }} 筆主單</span>
          </div>
          <div class="detail-stack">
            <div v-for="(item, idx) in detailBeans" :key="idx" class="detail-box">
              <div class="detail-meta">
                <span><strong>交易序號：</strong><span class="mono">{{ item.trancation?.seqNo || '-' }}</span></span>
                <span><strong>發票號碼：</strong><span class="mono">{{ item.trancation?.invNo || '-' }}</span></span>
                <span><strong>交易日期：</strong><span class="mono">{{ item.trancation?.salDate || '-' }}</span></span>
                <span><strong>POS 機號：</strong><span class="mono">{{ item.trancation?.posNo || '-' }}</span></span>
                <span><strong>發票金額：</strong><span class="mono">{{ formatVal(item.trancation?.invAmt) }}</span></span>
                <span><strong>促銷金額：</strong><span class="mono">{{ formatVal(item.trancation?.promotAmt) }}</span></span>
              </div>

              <div v-if="Array.isArray(item.production) && item.production.length > 0" class="tbl-wrap mt-12">
                <table class="tbl">
                  <thead>
                    <tr>
                      <th>商品編號 (itemNo)</th>
                      <th>數量 (qty)</th>
                      <th>單價 (salPrice)</th>
                      <th>小計 (grdAmt)</th>
                      <th>日期 (salDate)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(prod, pIdx) in item.production" :key="pIdx">
                      <td class="mono">{{ formatVal(prod.itemNo) }}</td>
                      <td class="mono">{{ formatVal(prod.qty) }}</td>
                      <td class="mono">{{ formatVal(prod.salPrice) }}</td>
                      <td class="mono">{{ formatVal(prod.grdAmt) }}</td>
                      <td class="mono">{{ formatVal(prod.salDate) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div v-if="item.creditCard" class="cc-strip mt-12">
                <span><strong>信用卡備註：</strong>{{ formatVal(item.creditCard.memo3) }}</span>
                <span><strong>刷卡金額：</strong><span class="mono">{{ formatVal(item.creditCard.payAmt) }}</span></span>
                <span><strong>分期期數：</strong><span class="mono">{{ formatVal(item.creditCard.installmentPeriod) }}</span></span>
              </div>
            </div>
          </div>
        </div>

        <!-- 平面列表表格 -->
        <div v-if="flatRows.length > 0" class="panel mt-16">
          <div class="panel-head">
            <h2 class="panel-title">查詢清單結果</h2>
            <span class="badge">{{ flatRows.length }} 筆</span>
          </div>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>#</th>
                  <th v-for="col in flatColumns" :key="col">{{ col }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, rIdx) in flatRows" :key="rIdx">
                  <td class="mono">{{ rIdx + 1 }}</td>
                  <td v-for="col in flatColumns" :key="col">{{ formatVal(row[col]) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 單筆物件明細 -->
        <div v-if="singleFields.length > 0" class="panel mt-16">
          <h2 class="panel-title">單筆作業回應內容</h2>
          <dl class="kv-list mt-12">
            <div v-for="[k, v] in singleFields" :key="k" class="kv-item">
              <dt>{{ k }}</dt>
              <dd class="mono">{{ formatVal(v) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 純文字回應 -->
        <div v-if="plainTextResponse" class="panel mt-16">
          <h2 class="panel-title">文字回應內容</h2>
          <pre class="plain-box mt-12">{{ plainTextResponse }}</pre>
        </div>

        <!-- 操作紀錄 -->
        <div class="panel mt-16">
          <h2 class="panel-title">操作紀錄</h2>
          <div class="tbl-wrap mt-12">
            <table class="tbl">
              <thead>
                <tr>
                  <th>時間</th>
                  <th>端點</th>
                  <th>結果</th>
                  <th>訊息</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="auditLogs.length === 0">
                  <td colspan="4" class="empty-row">尚無操作紀錄</td>
                </tr>
                <tr v-for="(log, idx) in auditLogs" :key="idx">
                  <td class="mono">{{ log.ts }}</td>
                  <td class="mono">{{ log.path }}</td>
                  <td>
                    <span :class="['tag', log.success ? 'tag-ok' : 'tag-fail']">
                      {{ log.success ? '成功' : '失敗' }}
                    </span>
                  </td>
                  <td>{{ log.msg }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { posApi } from '@/api/posApi';

const modules = [
  { id: 'detail', label: '交易明細查詢' },
  { id: 'privilege', label: '特權查詢／核銷' },
  { id: 'couponInvoiceBarcode', label: '贈品券／發票／條碼' },
  { id: 'readingSpace', label: 'ReadingSpace 書房' },
  { id: 'payment', label: '行動支付' },
];

const channels = [
  { id: 'pxpay', label: 'PXPay' },
  { id: 'linepay', label: 'LinePay' },
  { id: 'onepay', label: 'OnePay' },
  { id: 'taiwanpay', label: 'TaiwanPay' },
];

function currentTimestamp14() {
  const d = new Date();
  const z = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}` +
    `${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`
  );
}

const activeModule = ref('detail');
const activeChannel = ref('pxpay');
const busy = ref(false);
const responsePayload = ref(null);
const auditLogs = ref([]);

const statusBanner = reactive({
  error: false,
  text: '',
});

const invoiceQuery = reactive({
  center: 'BY001',
  invoiceDate: '',
  invoiceNo: '',
});

const cardQuery = reactive({
  center: 'BY001',
  invoiceDateS: '',
  invoiceDateE: '',
  searchType: 'card',
  cardNo: '',
  preCardNo: '',
  endCardNo: '',
});

const privilegeState = reactive({
  brandCode: '',
  storeCode: '',
  type: 'cardno',
  identity: '',
  sourceUuid: '',
  privilegeCode: '',
  transactionId: '',
  transactionType: 'normal',
  quantity: 1,
  checkType: 'tid',
});

const couponLookup = reactive({ invoiceNO: '' });
const couponInvalid = reactive({ center: 'BY001', couponID: '' });
const invoiceRecovery = reactive({ invoiceNO: '', cashierID: '' });
const barcodeCheck = reactive({ center: 'BY001', counterID: '', posID: '', barcode: '' });

const rsState = reactive({
  center: 'BY001',
  counterID: '',
  posID: '',
  cardNO: '',
  price: 0,
  invoiceNO: '',
  refundDate: '',
});

const pxPurchase = reactive({
  center: 'BY001',
  counterID: '',
  posID: '',
  posDateTime: currentTimestamp14(),
  productName: '比漾商品',
  amt: 100,
  oneTimeKey: '',
  orderID: '',
});
const pxRefund = reactive({
  center: 'BY001',
  invoiceNo: '',
  orderId: '',
  newOrderId: '',
  posDateTime: currentTimestamp14(),
});

const lpPurchase = reactive({
  center: 'BY001',
  counterID: '',
  productName: '比漾商品',
  amt: 100,
  oneTimeKey: '',
  orderID: '',
});
const lpRefund = reactive({
  center: 'BY001',
  invoiceNO: '',
  orderID: '',
});

const opPurchase = reactive({
  center: 'BY001',
  counterID: '',
  posID: '',
  posDateTime: currentTimestamp14(),
  productName: '比漾商品',
  amt: 100,
  oneTimeKey: '',
  orderID: '',
  moPayType: '',
  tradeType: 'PAYMENT',
});
const opRefund = reactive({
  center: 'BY001',
  invoiceNo: '',
  orderId: '',
  newOrderId: '',
  posId: '',
  posDateTime: currentTimestamp14(),
});

const tpPurchase = reactive({
  center: 'BY001',
  counterID: '',
  posID: '',
  posDateTime: currentTimestamp14(),
  productName: '比漾商品',
  amt: 100,
  oneTimeKey: '',
  orderID: '',
});
const tpRefund = reactive({
  center: 'BY001',
  invoiceNO: '',
  orderID: '',
  posID: '',
  posDateTime: currentTimestamp14(),
});

function setBanner(error, text) {
  statusBanner.error = error;
  statusBanner.text = text;
}

function selectModule(id) {
  activeModule.value = id;
  setBanner(false, '');
}

function resetView() {
  responsePayload.value = null;
  auditLogs.value = [];
  setBanner(false, '');
}

function formatVal(v) {
  if (v === null || v === undefined || v === '') return '-';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

const isDetailBeanArray = computed(
  () =>
    Array.isArray(responsePayload.value) &&
    responsePayload.value.length > 0 &&
    responsePayload.value[0] &&
    typeof responsePayload.value[0] === 'object' &&
    'trancation' in responsePayload.value[0]
);

const detailBeans = computed(() => (isDetailBeanArray.value ? responsePayload.value : []));

const flatRows = computed(() => {
  if (!Array.isArray(responsePayload.value) || isDetailBeanArray.value) return [];
  return responsePayload.value;
});

const flatColumns = computed(() => {
  const cols = new Set();
  for (const r of flatRows.value) {
    if (r && typeof r === 'object') {
      Object.keys(r).forEach((k) => {
        if (r[k] !== null && r[k] !== undefined) cols.add(k);
      });
    }
  }
  return Array.from(cols);
});

const singleFields = computed(() => {
  const val = responsePayload.value;
  if (!val || typeof val !== 'object' || Array.isArray(val)) return [];
  return Object.entries(val).filter(([, v]) => v !== null && v !== undefined && v !== '');
});

const plainTextResponse = computed(() =>
  typeof responsePayload.value === 'string' && responsePayload.value.trim()
    ? responsePayload.value
    : ''
);

function appendLog(path, success, msg) {
  auditLogs.value.unshift({
    ts: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
    path,
    success,
    msg,
  });
}

async function execute(path, apiCall, doneMsg) {
  busy.value = true;
  setBanner(false, '');
  try {
    const data = await apiCall();
    responsePayload.value = data;
    const text = typeof doneMsg === 'function' ? doneMsg(data) : data?.message || doneMsg || '執行成功';
    setBanner(false, text);
    appendLog(path, true, text);
  } catch (e) {
    responsePayload.value = null;
    const text = `執行失敗：${e?.message || e}`;
    setBanner(true, text);
    appendLog(path, false, text);
  } finally {
    busy.value = false;
  }
}

function submitInvoiceDetail() {
  const { center, invoiceDate, invoiceNo } = invoiceQuery;
  execute(
    `/Detail/getDetailByInvoiceNO/${center}/${invoiceDate}/${invoiceNo}`,
    () => posApi.getDetailByInvoiceNO(center, invoiceDate, invoiceNo),
    (d) => `查詢完成，共 ${Array.isArray(d) ? d.length : 0} 筆明細`
  );
}

function submitCardDetail() {
  const { center, invoiceDateS, invoiceDateE, searchType, cardNo, preCardNo, endCardNo } = cardQuery;
  if (searchType === 'card') {
    execute(
      `/Detail/getDetailByCardNO/${center}/${invoiceDateS}/${invoiceDateE}/${cardNo}`,
      () => posApi.getDetailByCardNO(center, invoiceDateS, invoiceDateE, cardNo),
      (d) => `查詢完成，共 ${Array.isArray(d) ? d.length : 0} 筆明細`
    );
  } else {
    execute(
      `/Detail/getDetailByCreditCardNO/${center}/${invoiceDateS}/${invoiceDateE}/${preCardNo}/${endCardNo}`,
      () => posApi.getDetailByCreditCardNO(center, invoiceDateS, invoiceDateE, preCardNo, endCardNo),
      (d) => `查詢完成，共 ${Array.isArray(d) ? d.length : 0} 筆信用卡明細`
    );
  }
}

function submitPrivilegeSearch() {
  execute('/Privilege/search', () => posApi.searchPrivilege(privilegeState), '特權查詢完成');
}

function submitAvailablePrivileges() {
  execute(
    '/Privilege/available_list',
    () => posApi.getAvailablePrivileges(privilegeState),
    '可用特權清單查詢完成'
  );
}

function submitPrivilegeRedeem() {
  execute('/Privilege/redeem', () => posApi.redeemPrivilege(privilegeState), '特權扣抵／取消完成');
}

function submitPrivilegeCheck() {
  execute(
    '/Privilege/transaction_check',
    () =>
      posApi.checkPrivilegeTransaction({
        brandCode: privilegeState.brandCode,
        type: privilegeState.checkType,
        transactionId: privilegeState.transactionId,
      }),
    '特權交易狀態檢查完成'
  );
}

function submitCouponLookup() {
  execute(
    `/Coupon/getCouponByInvoiceNO/${couponLookup.invoiceNO}`,
    () => posApi.getCouponByInvoiceNO(couponLookup.invoiceNO),
    (d) => `查詢完成，共 ${Array.isArray(d) ? d.length : 0} 張贈品券`
  );
}

function submitCouponInvalid() {
  execute(
    `/Coupon/doCouponInvalid/${couponInvalid.center}`,
    () => posApi.doCouponInvalid(couponInvalid.center, couponInvalid.couponID),
    '贈品券失效作業完成'
  );
}

function submitInvoiceRecovery() {
  execute(
    `/Invoice/doRecoveryInvoice/${invoiceRecovery.invoiceNO}/${invoiceRecovery.cashierID}`,
    () => posApi.doRecoveryInvoice(invoiceRecovery.invoiceNO, invoiceRecovery.cashierID),
    '發票還原作業完成'
  );
}

function submitBarcodeCheck() {
  execute('/Action/checkBarcode', () => posApi.checkBarcode(barcodeCheck), '條碼檢核完成');
}

function submitRsPurchase() {
  execute('/ReadingSpace/purchase', () => posApi.readingSpacePurchase(rsState), 'ReadingSpace 扣款完成');
}

function submitRsEnter() {
  execute(
    `/ReadingSpace/enter/${rsState.center}/${rsState.cardNO}`,
    () => posApi.readingSpaceEnter(rsState.center, rsState.cardNO),
    'ReadingSpace 進場完成'
  );
}

function submitRsExit() {
  execute(
    `/ReadingSpace/exit/${rsState.center}/${rsState.cardNO}`,
    () => posApi.readingSpaceExit(rsState.center, rsState.cardNO),
    'ReadingSpace 出場完成'
  );
}

function submitRsRefund() {
  execute(
    `/ReadingSpace/refund/${rsState.center}/${rsState.invoiceNO}/${rsState.cardNO}/${rsState.refundDate}`,
    () => posApi.readingSpaceRefund(rsState.center, rsState.invoiceNO, rsState.cardNO, rsState.refundDate),
    'ReadingSpace 退款完成'
  );
}

function submitRsConnectTest() {
  execute('/ReadingSpace/connectTest', () => posApi.readingSpaceConnectTest(), 'ReadingSpace 連線測試完成');
}

function submitPxpayPurchase() {
  execute('/PXPay/purchase', () => posApi.pxpayPurchase(pxPurchase), 'PXPay 支付完成');
}

function submitPxpayRefund() {
  execute(
    `/PXPay/refund/${pxRefund.center}/${pxRefund.invoiceNo}/${pxRefund.orderId}/${pxRefund.newOrderId}/${pxRefund.posDateTime}`,
    () =>
      posApi.pxpayRefund(
        pxRefund.center,
        pxRefund.invoiceNo,
        pxRefund.orderId,
        pxRefund.newOrderId,
        pxRefund.posDateTime
      ),
    'PXPay 退款完成'
  );
}

function submitLinePayPurchase() {
  execute('/LinePay/purchase', () => posApi.linePayPurchase(lpPurchase), 'LinePay 支付完成');
}

function submitLinePayRefund() {
  execute(
    `/LinePay/refund/${lpRefund.center}/${lpRefund.invoiceNO}/${lpRefund.orderID}`,
    () => posApi.linePayRefund(lpRefund.center, lpRefund.invoiceNO, lpRefund.orderID),
    'LinePay 退款完成'
  );
}

function submitOnePayPurchase() {
  execute('/OnePay/purchase', () => posApi.onePayPurchase(opPurchase), 'OnePay 支付完成');
}

function submitOnePayQuery() {
  execute(
    '/OnePay/query',
    () =>
      posApi.onePayQuery({
        center: opPurchase.center,
        posID: opPurchase.posID,
        posDateTime: opPurchase.posDateTime,
        oneTimeKey: opPurchase.oneTimeKey,
        orderID: opPurchase.orderID,
        tradeType: opPurchase.tradeType,
      }),
    'OnePay 查詢完成'
  );
}

function submitOnePayRefund() {
  execute(
    `/OnePay/refund/${opRefund.center}/${opRefund.invoiceNo}/${opRefund.orderId}/${opRefund.newOrderId}/${opRefund.posId}/${opRefund.posDateTime}`,
    () =>
      posApi.onePayRefund(
        opRefund.center,
        opRefund.invoiceNo,
        opRefund.orderId,
        opRefund.newOrderId,
        opRefund.posId,
        opRefund.posDateTime
      ),
    'OnePay 退款完成'
  );
}

function submitTaiwanPayPurchase() {
  execute('/TaiwanPay/purchase', () => posApi.taiwanPayPurchase(tpPurchase), 'TaiwanPay 支付完成');
}

function submitTaiwanPayQuery() {
  execute(
    `/TaiwanPay/query/${tpPurchase.orderID}/${tpPurchase.posID}`,
    () => posApi.taiwanPayQuery(tpPurchase.orderID, tpPurchase.posID),
    'TaiwanPay 查詢完成'
  );
}

function submitTaiwanPayRefund() {
  execute(
    `/TaiwanPay/refund/${tpRefund.center}/${tpRefund.invoiceNO}/${tpRefund.orderID}/${tpRefund.posID}/${tpRefund.posDateTime}`,
    () =>
      posApi.taiwanPayRefund(
        tpRefund.center,
        tpRefund.invoiceNO,
        tpRefund.orderID,
        tpRefund.posID,
        tpRefund.posDateTime
      ),
    'TaiwanPay 退款完成'
  );
}
</script>

<style scoped>
.wb-page {
  min-height: 100vh;
  background: #f1f5f9;
  padding: 24px;
  color: #0f172a;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
}
.wb-shell {
  max-width: 1360px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.wb-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: #ffffff;
  padding: 18px 22px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
}
.wb-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
}
.wb-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #64748b;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.env-badge {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.banner {
  padding: 11px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
}
.banner-success {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}
.banner-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.wb-card {
  background: #ffffff;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  padding: 20px 22px;
}
.main-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 14px;
  margin-bottom: 18px;
  border-bottom: 1px solid #e2e8f0;
}
.main-tab {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  border-radius: 7px;
  padding: 8px 15px;
  font-size: 13px;
  cursor: pointer;
}
.main-tab.is-active {
  background: #1d4ed8;
  border-color: #1d4ed8;
  color: #ffffff;
  font-weight: 600;
}
.sub-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}
.sub-tab {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  border-radius: 6px;
  padding: 6px 13px;
  font-size: 12px;
  cursor: pointer;
}
.sub-tab.is-active {
  background: #0f172a;
  border-color: #0f172a;
  color: #ffffff;
  font-weight: 600;
}
.two-col {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
  gap: 16px;
}
.panel {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 16px;
  background: #f8fafc;
}
.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.panel-title {
  margin: 0 0 12px;
  font-size: 15px;
  font-weight: 600;
}
.panel-head .panel-title {
  margin-bottom: 0;
}
.badge {
  background: #e2e8f0;
  color: #334155;
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 600;
}
.grid-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
}
.span-2 {
  grid-column: span 2;
}
@media (max-width: 640px) {
  .span-2 {
    grid-column: span 1;
  }
}
.control {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.control label {
  font-size: 12px;
  font-weight: 600;
  color: #334155;
}
.control input,
.control select {
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 7px 10px;
  font-size: 13px;
  background: #ffffff;
  color: #0f172a;
}
.form-bar {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 4px;
}
.detail-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.detail-box {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 14px;
}
.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 13px;
}
.cc-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 12px;
  background: #eff6ff;
  padding: 8px 12px;
  border-radius: 6px;
  color: #1e3a8a;
}
.kv-list {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 10px;
}
.kv-item {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 10px 12px;
}
.kv-item dt {
  font-size: 11px;
  color: #64748b;
  margin-bottom: 3px;
}
.kv-item dd {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  word-break: break-all;
}
.plain-box {
  margin: 0;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 12px;
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.tbl-wrap {
  overflow-x: auto;
  background: #ffffff;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}
.tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.tbl th,
.tbl td {
  padding: 9px 11px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
  white-space: nowrap;
}
.tbl th {
  background: #f8fafc;
  font-weight: 600;
  color: #334155;
}
.empty-row {
  text-align: center !important;
  padding: 22px !important;
  color: #94a3b8;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}
.tag-ok {
  background: #dcfce7;
  color: #166534;
}
.tag-fail {
  background: #fee2e2;
  color: #991b1b;
}
.mt-12 {
  margin-top: 12px;
}
.mt-16 {
  margin-top: 16px;
}
.btn {
  border: none;
  border-radius: 6px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.btn-primary {
  background: #1d4ed8;
  color: #ffffff;
}
.btn-secondary {
  background: #334155;
  color: #ffffff;
}
.btn-ghost {
  background: #ffffff;
  color: #334155;
  border: 1px solid #cbd5e1;
}
</style>