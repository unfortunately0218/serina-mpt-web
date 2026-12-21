import request from '@/utils/http'
import type { StorageDownloadFile } from '@/utils/download'
import type { InventoryBarcodePage } from '@/api/inventory-query'

/**
 * 补货单 API
 *
 * 任何登录用户可创建补货单；单据需经初审、到款审批、终审三个环节，
 * 审批人可在审批时修改补货数量。
 */

export type ReplenishStatus =
  | 'DRAFT'
  | 'PENDING_FIRST'
  | 'PENDING_FINAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'

export type ReplenishRepayStatus = 'NONE' | 'PENDING' | 'PAID'

export interface ReplenishOrderRow {
  id: number
  orderNo: string
  title: string
  status: ReplenishStatus
  warehouse?: string
  warehouseName?: string
  createdBy: string
  createdByName: string
  firstApprover: string
  firstApproverName: string
  finalApprover: string
  finalApproverName: string
  itemCount: number
  totalQty: number
  totalAmount: number
  repayStatus: ReplenishRepayStatus
  repayAmount?: number | null
  repayDate?: string | null
  repayRemark?: string
  remark?: string
  submitTime?: string | null
  firstAuditTime?: string | null
  finalAuditTime?: string | null
  rejectReason?: string
  createTime?: string | null
  updateTime?: string | null
}

export interface ReplenishOrderSummary {
  orderCount: number
  itemCount: number
  totalQty: number
  totalAmount: number
  suggestQty: number
  outOfStockCount: number
  lowStockCount: number
  avgSellableDaysAfterReplenish: number
  toFirstCount: number
  toFinalCount: number
  approvedCount: number
  rejectedCount: number
  pendingRepayCount: number
}

export interface ReplenishOrderPage {
  current: number
  size: number
  total: number
  records: ReplenishOrderRow[]
  summary: ReplenishOrderSummary
}

export interface ReplenishItemRow {
  id: number
  orderId: number
  orderNo: string
  orderStatus: ReplenishStatus
  orderTitle?: string
  msn: string
  osn?: string
  productName?: string
  imageUrl?: string | null
  categoryName?: string
  supplier?: string
  warehouseName?: string
  barcode?: string
  color?: string
  size?: string
  barcodeCount: number
  totalStock: number
  inTransitQty: number
  dailySales: number
  sellableDays: number
  sellableDaysAfterReplenish: number
  leadTimeDays: number
  suggestQty: number
  qty: number
  costPrice?: number | null
  amount: number
  remark?: string
  /** 条码审核状态：PENDING_FIRST 待初审 / PENDING_FINAL 待终审 / APPROVED 已通过 / REJECTED 审核不通过 */
  auditStatus?: ReplenishAuditStatus
  /** 审核备注（驳回原因） */
  auditRemark?: string
  auditBy?: string
  auditTime?: string | null
  /** 到货状态：PENDING_AUDIT 待审核 / REJECTED 审核不通过 / REPLENISHING 补货中 / PARTIAL 部分到货 / FULL 全部到货 / CANCELLED 已取消 */
  arrivalStatus?: ReplenishArrivalStatus
  /** 已到货数量（状态以用户选择为准，不按数量推导） */
  arrivalQty?: number
  /** 已取消原因 */
  arrivalReason?: string
  arrivalTime?: string | null
  createdBy?: string
  createdByName?: string
  createTime?: string | null
}

export type ReplenishArrivalStatus =
  | 'PENDING_AUDIT'
  | 'REJECTED'
  | 'REPLENISHING'
  | 'PARTIAL'
  | 'FULL'
  | 'CANCELLED'

export type ReplenishAuditStatus = 'PENDING_FIRST' | 'PENDING_FINAL' | 'APPROVED' | 'REJECTED'

export interface ReplenishItemArrivalBody {
  arrivalStatus: ReplenishArrivalStatus
  arrivalQty: number
  arrivalReason?: string
}

/** 批量操作范围：明细 id / 整款号 / 整货号取并集，全空表示整单 */
export interface ReplenishItemScopeBody {
  itemIds?: number[]
  osns?: string[]
  msns?: string[]
}

export interface ReplenishItemBatchArrivalBody extends ReplenishItemScopeBody {
  arrivalStatus: ReplenishArrivalStatus
  arrivalQty: number
  arrivalReason?: string
  /** 按补货量到货：true 时每个条码到货数量 = 各自的补货数量，忽略 arrivalQty */
  useReplenishQty?: boolean
}

export interface ReplenishBatchResult {
  affected: number
  message: string
}

export interface ReplenishItemPage {
  current: number
  size: number
  total: number
  records: ReplenishItemRow[]
  summary: ReplenishOrderSummary
}

export interface ReplenishLogRow {
  id: number
  action: string
  operator: string
  operatorName: string
  detail: string
  createTime?: string | null
}

export interface ReplenishOrderDetail {
  order: ReplenishOrderRow
  items: ReplenishItemRow[]
  logs: ReplenishLogRow[]
  summary: ReplenishOrderSummary
}

export interface ReplenishApproverOption {
  username: string
  nickname: string
}

export interface ReplenishApproverConfig {
  firstApprover: string
  firstApproverName: string
  finalApprover: string
  finalApproverName: string
}

export interface ReplenishItemInput {
  /** 明细 id：编辑数量时按 id 定位（条码级明细同一货号有多行） */
  id?: number
  msn: string
  /** 条码：传入则按条码级建明细 */
  barcode?: string
  color?: string
  size?: string
  qty?: number
  remark?: string
  /** 下单时预估快照，缺省由后端按当前预估补 */
  costPrice?: number | null
  suggestQty?: number
  leadTimeDays?: number
  totalStock?: number
  inTransitQty?: number
  dailySales?: number
  sellableDays?: number
}

export interface ReplenishOrderParams {
  pageNum: number
  pageSize: number
  status?: ReplenishStatus[]
  keyword?: string
  createdBy?: string
  /** MINE 我创建的 / TODO 待我审批 / ALL 全部 */
  scope?: 'MINE' | 'TODO' | 'ALL'
  startDate?: string
  endDate?: string
}

export interface ReplenishItemParams {
  pageNum: number
  pageSize: number
  orderNo?: string
  /** 款号（批量，多值取并集） */
  osn?: string[]
  /** 货号（批量，多值取并集） */
  msn?: string[]
  /** 条码（批量，多值取并集） */
  barcode?: string[]
  /** 三级类目（多选） */
  category?: string[]
  /** 供应商（多选） */
  supplier?: string[]
  status?: ReplenishStatus[]
  createdBy?: string
  keyword?: string
  startDate?: string
  endDate?: string
}

/** 补货商品筛选项：三级类目 + 供应商（供应商选择框用） */
export interface ReplenishItemFilterOptions {
  categories: string[]
  suppliers: { name: string; codes: string[]; initial: string }[]
}

export interface ReplenishCreateBody {
  title?: string
  warehouse?: string
  warehouseName?: string
  firstApprover?: string
  finalApprover?: string
  remark?: string
  msns?: string[]
  items?: ReplenishItemInput[]
  windowDays?: number
}

export interface ReplenishApprovalBody {
  approve: boolean
  remark?: string
  items?: { id: number; qty: number; remark?: string }[]
  repayAmount?: number
  repayDate?: string
  repayRemark?: string
  repayStatus?: ReplenishRepayStatus
  /** 审批范围：指定明细 id；为空时按 osns / msns 整批，再为空则整单 */
  itemIds?: number[]
  osns?: string[]
  msns?: string[]
}

export interface ReplenishPickerParams {
  pageNum: number
  pageSize: number
  windowDays?: number
  /** 主仓 / 主仓（线下款），空则为主仓 */
  warehouse?: string
  keyword?: string
  msn?: string[]
  osn?: string[]
  barcode?: string[]
  category?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

/**
 * 建单挑选条码（条码维度，POST）：只返回主仓 / 主仓（线下款）的货。
 * 仅需补货单建单权限，不需要库存查询权限。
 */
export function pickerReplenishBarcodes(data: ReplenishPickerParams) {
  return request.post<InventoryBarcodePage>({
    url: '/api/inventory/replenish-order/picker',
    data
  })
}

export function pageReplenishOrders(params: ReplenishOrderParams) {
  return request.get<ReplenishOrderPage>({
    url: '/api/inventory/replenish-order',
    params,
    paramsSerializer: { indexes: null }
  })
}

export function pageReplenishItems(data: ReplenishItemParams) {
  return request.post<ReplenishItemPage>({
    url: '/api/inventory/replenish-order/items',
    data
  })
}

/** 导出补货商品明细：筛选口径与列表一致，导出全部命中条码 */
export function exportReplenishItems(data: Omit<ReplenishItemParams, 'pageNum' | 'pageSize'>) {
  return request.post<StorageDownloadFile>({
    url: '/api/inventory/replenish-order/items/export',
    data
  })
}

/** 补货商品列表筛选项（三级类目 / 供应商） */
export function getReplenishItemFilters() {
  return request.get<ReplenishItemFilterOptions>({
    url: '/api/inventory/replenish-order/items/filters'
  })
}

export function getReplenishOrder(id: number | string) {
  return request.get<ReplenishOrderDetail>({
    url: `/api/inventory/replenish-order/${id}`
  })
}

export function createReplenishOrder(data: ReplenishCreateBody) {
  return request.post<number>({
    url: '/api/inventory/replenish-order',
    data
  })
}

export function updateReplenishOrder(
  id: number | string,
  data: {
    title?: string
    warehouse?: string
    warehouseName?: string
    firstApprover?: string
    finalApprover?: string
    remark?: string
    items?: ReplenishItemInput[]
  }
) {
  return request.put<boolean>({
    url: `/api/inventory/replenish-order/${id}`,
    data
  })
}

export function submitReplenishOrder(id: number | string) {
  return request.post<boolean>({
    url: `/api/inventory/replenish-order/${id}/submit`
  })
}

export function approveReplenishFirst(id: number | string, data: ReplenishApprovalBody) {
  return request.post<boolean>({
    url: `/api/inventory/replenish-order/${id}/first-approve`,
    data
  })
}

export function approveReplenishFinal(id: number | string, data: ReplenishApprovalBody) {
  return request.post<boolean>({
    url: `/api/inventory/replenish-order/${id}/final-approve`,
    data
  })
}

export function registerReplenishRepay(id: number | string, data: ReplenishApprovalBody) {
  return request.post<boolean>({
    url: `/api/inventory/replenish-order/${id}/repay`,
    data
  })
}

export function cancelReplenishOrder(id: number | string, reason?: string) {
  return request.post<boolean>({
    url: `/api/inventory/replenish-order/${id}/cancel`,
    params: { reason }
  })
}

export function deleteReplenishOrder(id: number | string) {
  return request.del<boolean>({
    url: `/api/inventory/replenish-order/${id}`
  })
}

export function getReplenishApprovers() {
  return request.get<ReplenishApproverOption[]>({
    url: '/api/inventory/replenish-order/approvers'
  })
}

export function getReplenishApproverConfig() {
  return request.get<ReplenishApproverConfig>({
    url: '/api/inventory/replenish-order/approver-config'
  })
}

export function saveReplenishApproverConfig(data: ReplenishApproverConfig) {
  return request.post<boolean>({
    url: '/api/inventory/replenish-order/approver-config',
    data
  })
}

/** 补货商品行：修改补货备注 */
export function updateReplenishItemRemark(id: number | string, remark: string) {
  return request.put<boolean>({
    url: `/api/inventory/replenish-order/items/${id}/remark`,
    data: { remark }
  })
}

/** 补货商品行：修改到货信息（到货数量 + 到货状态 + 已取消原因） */
export function updateReplenishItemArrival(id: number | string, data: ReplenishItemArrivalBody) {
  return request.put<boolean>({
    url: `/api/inventory/replenish-order/items/${id}/arrival`,
    data
  })
}

/** 批量修改到货信息（范围：明细 id / 整款号 / 整货号，全空为整单） */
export function batchUpdateReplenishItemArrival(
  orderId: number | string,
  data: ReplenishItemBatchArrivalBody
) {
  return request.post<ReplenishBatchResult>({
    url: `/api/inventory/replenish-order/${orderId}/items/arrival`,
    data
  })
}

/** 删除补货商品条码（支持批量；已通过 / 已作废的单据不可删） */
export function deleteReplenishItems(orderId: number | string, data: ReplenishItemScopeBody) {
  return request.post<ReplenishBatchResult>({
    url: `/api/inventory/replenish-order/${orderId}/items/delete`,
    data
  })
}

/** 设置为不可补（整款维度，同步商品信息并把该款待审条码置为审核不通过） */
export function setReplenishItemsNonReplenishable(
  orderId: number | string,
  data: ReplenishItemScopeBody
) {
  return request.post<ReplenishBatchResult>({
    url: `/api/inventory/replenish-order/${orderId}/items/non-replenishable`,
    data
  })
}
