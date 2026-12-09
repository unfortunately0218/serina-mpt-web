import request from '@/utils/http'

/**
 * 金山文档（WPS 开放平台）补货在途接口
 * 授权 / 配置表格 / 预览导入分属三个独立权限。
 */

export interface WpsStatus {
  configured: boolean
  authorized: boolean
  authorizedAt?: string | null
  appId: string
  docLink: string
  docToken: string
  callbackUrl: string
  lastImportAt?: string | null
  lastImportCount: number
}

export interface WpsDocItem {
  name: string
  token: string
  modifiedAt?: string | null
}

export interface WpsPreviewRow {
  barcode: string
  qty: number
  arrival?: string | null
}

export interface WpsArrivalOption {
  date: string
  qty: number
  barcodeCount: number
}

export interface WpsPreview {
  docTitle: string
  sheetName: string
  rows: WpsPreviewRow[]
  arrivals: WpsArrivalOption[]
  totalRows: number
  invalidRows: number
  totalQty: number
}

export interface WpsImportResult {
  barcodeCount: number
  totalQty: number
  arrivals: string[]
  skippedRows: number
  message: string
}

export function getWpsStatus() {
  return request.get<WpsStatus>({ url: '/api/wps/status' })
}

/** 生成金山文档授权地址（OAuth2），浏览器直接跳转 */
export function getWpsAuthUrl(redirect?: string) {
  return request.get<string>({
    url: '/api/wps/auth-url',
    params: redirect ? { redirect } : {}
  })
}

export function getWpsDocs(keyword?: string) {
  return request.get<WpsDocItem[]>({
    url: '/api/wps/docs',
    params: keyword ? { keyword } : {}
  })
}

/** 保存补货表格：传文档链接或文档ID */
export function saveWpsDoc(data: { link?: string; token?: string }) {
  return request.post<boolean>({
    url: '/api/wps/doc',
    data
  })
}

export function previewWpsDoc() {
  return request.get<WpsPreview>({ url: '/api/wps/preview' })
}

/** 导入补货在途：arrivals 为空表示整表导入 */
export function importWpsTransit(arrivals?: string[]) {
  return request.post<WpsImportResult>({
    url: '/api/wps/import',
    data: arrivals?.length ? { arrivals } : {}
  })
}
