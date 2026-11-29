import http, { postForm } from './reportHttp'
import { RP } from './reportEndpoints'

export const authApi = {
  login: (userid, password) => postForm(RP.login, { userid, password, process: 'login', auto: 'N' }),
  logout: () => http.post(RP.logout)
}

export const assetApi = {
  list: () => http.post(RP.assetList),
  submit: () => http.post(RP.assetSubmit),
  excel: (rows) => postForm(RP.assetExcel, { select_data: JSON.stringify(rows) })
}
