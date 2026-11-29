# Revenue 收益管理系統（Vue3 + Vite + Element Plus）

```bash
npm install
npm run dev      # http://localhost:5173 ，/Revenue 經 proxy 轉到 192.168.5.70:8092
npm run build
```

- API 基底：`.env.development` / `.env.production` 的 `VITE_API_BASE`
- 登入者：由後端 HttpSession 判斷（`withCredentials: true`）；右上角讀 `COOKIE_LOGIN_USERNAME` cookie
- 版面：左側選單 + 上方頁籤（可關閉，切換頁籤保留各頁狀態）
- 新增頁面：`個人資產設備盤點`（StaffAsset）、`資訊設備換機歷史`（BeyondAsset）、`銷售綜合分析2`（sale2）、登入頁 `#/login`
- Report 後端（資產頁／登入）走 `/Report`，由 `.env.development` 的 `VITE_REPORT_PROXY_TARGET` 代理；Revenue 走 `/Revenue`
- 路徑集中於 `src/api/endpoints.js`，呼叫封裝於 `src/api/index.js`

## 需對照後端確認的地方
文件只列出路徑與共通參數（sale_s_date、sale_e_date、search_floor、isContrast、cont_sale_s_date），未列各 API 的其他參數與回傳欄位：
1. 分析類表格欄位自動依 `rows` 的欄位名稱產生；`Tot_` 開頭欄位顯示為合計列。欄位中文標題可在 `ResultTable` 的 `labels` 傳入。
2. `src/views/Budget.vue` 頂端 TABS：參數名稱（counter_no、start_date…）與刪除鍵（delKeys）為推定值。
3. `src/views/Contrast.vue` 的欄位別名與 `saveContrast`（GET，資料以 `data` JSON 字串帶入）。
4. `src/views/MailSet.vue` 的關鍵字參數 `search_key`。
5. Excel 產生後回傳的檔案路徑欄位，見 `downloadFromResult`（試 FileName/filename/FilePath/Url/path）。

## 資產頁相關注意
1. `src/utils/gitLogParser.js` 為**暫代檔**（原檔未提供）：「匯入 Git Log」會顯示說明錯誤；「從資料庫載入」與 postMessage 匯入正常。請用原檔覆蓋。
2. Report 後端登入走 `#/login`（`/Report/api/login`）；Revenue 後端另有自己的 Session，兩邊需共用登入或各自可通過驗證。
3. 權限旗標讀取網址 query（canSave/canPrint…，缺省＝全部允許），與原專案選單帶入方式相同。
4. 本環境無法安裝套件，尚未編譯測試；請先 `npm install`（新增 chart.js、xlsx）再 `npm run dev`。
