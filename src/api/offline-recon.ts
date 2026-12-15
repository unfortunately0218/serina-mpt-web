import request from '@/utils/http'
import { awaitImportResult } from '@/utils/import-task'
import { uploadFileToStorage } from '@/utils/chunkUpload'

/**
 * 线下业务对账（/api/offline-recon）
 * 衣销易线下店电商发货按月结算：未退款才计提成，退款订单仍保留买家应付/实付金额。
 */

export interface ReconBatch {
  id?: number
  period: string
  batchName: string
  status: string
  rawFileName: string
  tmallFileName: string
  vipFileName: string
  manualFileName: string
  rawCount: number
  manualCount: number
  matchedCount: number
  unmatchedCount: number
  refundCount: number
  excludedCount: number
  payableTotal: number
  paidTotal: number
  refundTotal: number
  finalPaidTotal: number
  commissionTotal: number
  createdBy: string
  createTime?: string
  updateTime?: string
}

export interface ReconTotals {
  orderCount: number
  shopCount: number
  manualCount: number
  matchedCount: number
  unmatchedCount: number
  refundCount: number
  excludedCount: number
  payableTotal: number
  paidTotal: number
  refundTotal: number
  finalPaidTotal: number
  commissionTotal: number
}

export interface ReconPlatformStat {
  platform: string
  orderCount: number
  refundCount: number
  payableTotal: number
  paidTotal: number
  refundTotal: number
  finalPaidTotal: number
  commissionTotal: number
}

export interface ReconStatusStat {
  status: string
  orderCount: number
  amount: number
}

export interface ReconStoreStat {
  storeId?: number | null
  storeName: string
  managerName: string
  commissionRate: number
  orderCount: number
  refundCount: number
  payableTotal: number
  paidTotal: number
  refundTotal: number
  finalPaidTotal: number
  commissionTotal: number
}

export interface ReconSummary {
  period: string
  batch?: ReconBatch | null
  totals: ReconTotals
  platforms: ReconPlatformStat[]
  statuses: ReconStatusStat[]
  stores: ReconStoreStat[]
}

export interface ReconOrder {
  id: number
  batchId: number
  period: string
  platform: string
  sourceType: string
  shopOrderNo: string
  outboundNo: string
  originOrderNo: string
  storeName: string
  payTime?: string | null
  dispatchTime?: string | null
  shipTime?: string | null
  orderStatus: string
  warehouse: string
  mall: string
  receiver: string
  phone: string
  address: string
  styleNo: string
  quantity: number
  orderTotal: number
  expressCompany: string
  expressNo: string
  expressStatus: string
  matchStatus: string
  platformStatus: string
  refundStatus: string
  excluded: boolean
  refunded: boolean
  payableAmount: number
  paidAmount: number
  refundAmount: number
  finalPaidAmount: number
  commissionRate: number
  commissionAmount: number
  remark: string
}

export interface ReconDetailPage {
  records: ReconOrder[]
  total: number
  current: number
  size: number
  pages: number
  totals: ReconTotals
}

export interface ReconStoreConfig {
  id: number
  storeName: string
  managerName: string
  commissionRate: number
  remark: string
  updateTime?: string
}

export interface ReconStoreConfigResponse {
  stores: ReconStoreConfig[]
  stats: ReconStoreStat[]
}

export interface ReconDetailParams {
  period?: string
  pageNum: number
  pageSize: number
  platform?: string
  storeName?: string
  sourceType?: string
  refundStatus?: string
  matchStatus?: string
  keyword?: string
}

export function fetchReconBatches() {
  return request.get<ReconBatch[]>({ url: '/api/offline-recon/batches' })
}

export function fetchReconSummary(period?: string) {
  return request.get<ReconSummary>({ url: '/api/offline-recon/summary', params: { period } })
}

export function fetchReconOrders(params: ReconDetailParams) {
  return request.get<ReconDetailPage>({ url: '/api/offline-recon/orders', params })
}

export function fetchReconStores(period?: string) {
  return request.get<ReconStoreConfigResponse>({ url: '/api/offline-recon/stores', params: { period } })
}

export function updateReconStore(
  id: number,
  data: { managerName?: string; commissionRate?: number; remark?: string }
) {
  return request.put<ReconStoreConfig>({ url: `/api/offline-recon/stores/${id}`, data })
}

export function deleteReconBatch(id: number) {
  return request.del<null>({ url: `/api/offline-recon/batches/${id}` })
}

export async function importRecon(payload: {
  period: string
  rawFile: File
  tmallFile: File
  vipFile?: File | null
  manualFile?: File | null
}) {
  // 4 张月表先直传对象存储（云端为预签名直传），再按 key 提交异步任务
  const [rawKey, tmallKey, vipKey, manualKey] = await Promise.all([
    uploadFileToStorage(payload.rawFile, { bizType: 'import/offline-recon-raw' }),
    uploadFileToStorage(payload.tmallFile, { bizType: 'import/offline-recon-tmall' }),
    payload.vipFile
      ? uploadFileToStorage(payload.vipFile, { bizType: 'import/offline-recon-vip' })
      : Promise.resolve(''),
    payload.manualFile
      ? uploadFileToStorage(payload.manualFile, { bizType: 'import/offline-recon-manual' })
      : Promise.resolve('')
  ])
  const params = new URLSearchParams({ period: payload.period, rawKey, tmallKey })
  if (vipKey) params.set('vipKey', vipKey)
  if (manualKey) params.set('manualKey', manualKey)
  const taskId = await request.post<number>({
    url: `/api/offline-recon/import/key?${params.toString()}`,
    timeout: 120000
  })
  return awaitImportResult<ReconBatch>(taskId, { timeoutMs: 30 * 60 * 1000 })
}
