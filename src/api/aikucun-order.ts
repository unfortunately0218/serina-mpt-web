import request from '@/utils/http'
import type { MybatisPage } from './product'

/**
 * 爱库存订单（/api/admin/aikucun/orders）
 * 数据由后端定时任务从爱库存拉取，前端只读 + 手动触发同步。
 */

export interface AikucunOrder {
  id?: number
  orderNo: string
  outOrderNo?: string | null
  orderSource?: string | null
  orderChannel?: string | null
  status: number
  saleType?: string | null
  num: number
  completed?: boolean
  distributionOrder?: boolean | null
  activityId?: string | null
  activityName?: string | null
  buyerId?: string | null
  distributionId?: string | null
  settlementPrice?: number | null
  settlementPriceAftProm?: number | null
  realPayAmount?: number | null
  freightPrice?: number | null
  requireMemo?: string | null
  merchantRemark?: string | null
  orderCreateTime?: string | null
  paymentTime?: string | null
  cutoffTime?: string | null
  completeTime?: string | null
  platformUpdateTime?: string | null
  lastedDeliverTime?: string | null
  appointmentDeliverTime?: string | null
  receiverProvince?: string | null
  receiverCity?: string | null
  receiverDistrict?: string | null
  receiverDetailAddress?: string | null
  receiverDetailAddressMask?: string | null
  receiverName?: string | null
  receiverNameMask?: string | null
  receiverMobile?: string | null
  receiverMobileMask?: string | null
  encryptFlag?: boolean
  transferOrder?: number | null
  syncTime?: string | null
  createTime?: string | null
  updateTime?: string | null
  /** 首个商品名称（列表摘要） */
  goodsSummary?: string | null
  /** 商品明细行数（列表摘要） */
  itemCount?: number | null
}

export interface AikucunOrderItem {
  id?: number
  orderNo: string
  skuOrderNo: string
  skuOrderStatus?: number | null
  cancelReason?: string | null
  goodsName?: string | null
  barcode?: string | null
  skuId?: string | null
  merchantSkuCode?: string | null
  modelNo?: string | null
  merStyleNo?: string | null
  styleNo?: string | null
  itemCode?: string | null
  goodsSpec?: string | null
  brandId?: string | null
  brandName?: string | null
  settlementPrice?: number | null
  settlementPriceAftProm?: number | null
  sendPrice?: number | null
  salePrice2b?: number | null
  realPayAmount?: number | null
  refundAmount?: number | null
  skuNum: number
  sentNum: number
  needSendNum: number
  cancelNum: number
  onAfterSaleNum: number
  isFreeGift?: number | null
  goodsImage?: string | null
  productTags?: string | null
  logisticsJson?: string | null
  discountJson?: string | null
}

export interface AikucunOrderDetail {
  order: AikucunOrder
  items: AikucunOrderItem[]
}

export interface AikucunOrderSyncResult {
  success: boolean
  mode: string
  source: string
  startedAt: string
  finishedAt: string
  durationMs: number
  windows: number
  pages: number
  fetched: number
  inserted: number
  updated: number
  message?: string | null
}

export interface AikucunOrderSyncStatus {
  running: boolean
  lastSyncTime?: number | null
  lastSyncText?: string | null
  cursorKey: string
  lastResult?: AikucunOrderSyncResult | null
}

/** 平台订单状态（1 待发货 / 2 已发货 / 3 已取消） */
export const AIKUCUN_ORDER_STATUS_MAP: Record<
  number,
  { label: string; tag: 'warning' | 'success' | 'info' | 'danger' }
> = {
  1: { label: '待发货', tag: 'warning' },
  2: { label: '已发货', tag: 'success' },
  3: { label: '已取消', tag: 'info' }
}

/** 平台 SKU 状态 */
export const AIKUCUN_ITEM_STATUS_MAP: Record<number, string> = {
  1: '待发货',
  2: '已发货',
  6: '用户取消',
  7: '系统取消',
  21: '部分发货'
}

export function fetchAikucunOrderPage(params: {
  pageNum?: number
  pageSize?: number
  orderNo?: string
  status?: number
  keyword?: string
  startTime?: string
  endTime?: string
}) {
  return request.get<MybatisPage<AikucunOrder>>({
    url: '/api/admin/aikucun/orders/page',
    params
  })
}

export function fetchAikucunOrderDetail(orderNo: string) {
  return request.get<AikucunOrderDetail>({
    url: `/api/admin/aikucun/orders/${encodeURIComponent(orderNo)}`
  })
}

export function triggerAikucunOrderSync() {
  return request.post<{ started: boolean; message: string }>({
    url: '/api/admin/aikucun/orders/sync',
    timeout: 30000
  })
}

export function fetchAikucunOrderSyncStatus() {
  return request.get<AikucunOrderSyncStatus>({
    url: '/api/admin/aikucun/orders/sync-status'
  })
}
