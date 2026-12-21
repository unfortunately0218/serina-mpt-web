import request from '@/utils/http'
import type { StorageDownloadFile } from '@/utils/download'

/**
 * 清仓计划 API
 * 对接 /api/product/clearance/**
 */

export interface ClearanceApprover {
  username: string
  nickname: string
  /** 绑定店铺代称 */
  shopAlias?: string
}

export interface ClearancePlan {
  id: number
  name: string
  /** 0-草稿 1-审批中 2-待推进 3-已推进 */
  status: number
  remark: string
  creator: string
  creatorId?: number | null
  approvers: ClearanceApprover[]
  styleCount: number
  approvedCount: number
  rejectedCount: number
  pendingCount: number
  /** 计划内款的总库存（主仓+进货仓+天猫仓+云仓） */
  stockQty?: number
  canEdit: boolean
  canSubmit: boolean
  /** 审批中且为创建者本人 */
  canWithdraw: boolean
  canStart: boolean
  /** 已推进且为创建者本人 */
  canUnstart: boolean
  /** 任何状态都可删除，入口由删除权限控制 */
  canDelete: boolean
  canApprove: boolean
  createTime?: string | null
  submitTime?: string | null
  startTime?: string | null
}

export interface ClearancePlatformSales {
  platform: string
  shopName: string
  quantity7d: number
  quantity30d: number
}

export interface ClearanceSales {
  quantity7d: number
  quantity30d: number
  platforms: ClearancePlatformSales[]
}

export interface ClearanceShopSales {
  shopId: number
  quantity7d: number
  quantity30d: number
}

export interface ClearanceBoundShop {
  id: number
  /** 绑定店铺展示名（自定义名称优先，否则默认店铺名） */
  name: string
  platformSite: string
  shopCode: string
  shopName: string
}

export interface ClearanceStyle {
  id: number
  planId: number
  osn: string
  styleName: string
  msn?: string | null
  /** 颜色（快照） */
  color?: string
  category: string
  brandSn: string
  brandName: string
  /** 供应商 */
  supplier: string
  supplierCode: string
  /** 季节（按款号推导） */
  season: string
  tags: string[]
  /** 封面图 */
  imageUrl?: string | null
  thumbUrl?: string | null
  marketPrice: number
  salePrice: number
  /** 0-待审批 1-允许清仓 2-不允许清仓 */
  status: number
  /** 款的总库存（主仓+进货仓+天猫仓+云仓） */
  stockQty: number
  /** 有库存的颜色及库存数 */
  colors: ClearanceStyleColor[]
  /** 同款有库存但未在清仓计划内的其他颜色 */
  missingColors?: ClearanceMissingColor[]
  /** 各审批人审批记录 */
  approvals: ClearanceStyleApproval[]
  approver?: string | null
  approveRemark: string
  approveTime?: string | null
  /** 全渠道近7天 / 近30天销量及平台店铺明细 */
  sales?: ClearanceSales | null
  /** 当前用户绑定店铺的销量，按绑定顺序与 detail.boundShops 对应 */
  shopSales?: ClearanceShopSales[]
}

export interface ClearanceStyleColor {
  color: string
  stock: number
}

export interface ClearanceMissingColor {
  color: string
  msn: string
  stock: number
}

export interface ClearanceStyleApproval {
  username: string
  nickname: string
  approved: boolean
  remark: string
  approveTime?: string | null
}

export interface ClearancePlanDetail {
  plan: ClearancePlan
  styles: ClearanceStyle[]
  /** 当前用户绑定的店铺（用于动态销量列） */
  boundShops?: ClearanceBoundShop[]
}

export interface ClearanceExportParams {
  osn?: string[]
  msn?: string[]
  name?: string
  category?: string[]
  brandSn?: string[]
  supplier?: string[]
  tags?: string[]
  seasons?: string[]
  status?: number
}

export interface ClearanceStyleOption {
  osn: string
  styleName: string
  msn?: string | null
  /** 颜色 */
  color?: string
  category: string
  imageUrl?: string | null
  thumbUrl?: string | null
  exclusivePlatform?: string | null
  reservedPlatforms: string[]
  activePlanName?: string | null
  selectable: boolean
  disabledReason: string
}

export interface ClearancePlanSaveBody {
  name: string
  remark: string
  approverUsernames: string[]
  /** 选中的颜色（货号） */
  msns: string[]
  /** 兼容字段：未传 msns 时后端展开款下全部颜色 */
  osns?: string[]
}

export interface ClearancePlanQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  status?: number
}

export function fetchClearancePlans(params: ClearancePlanQuery) {
  return request.get<Api.Common.PaginatedResponse<ClearancePlan>>({
    url: '/api/product/clearance/plans',
    params
  })
}

export function fetchClearancePlanDetail(id: number) {
  return request.get<ClearancePlanDetail>({
    url: `/api/product/clearance/plans/${id}`
  })
}

/** 导出清仓计划详情列表：筛选口径与详情页一致 */
export function exportClearancePlanStyles(id: number, data: ClearanceExportParams) {
  return request.post<StorageDownloadFile>({
    url: `/api/product/clearance/plans/${id}/export`,
    data
  })
}

export function createClearancePlan(data: ClearancePlanSaveBody) {
  return request.post<number>({
    url: '/api/product/clearance/plans',
    data
  })
}

export function updateClearancePlan(id: number, data: ClearancePlanSaveBody) {
  return request.put<boolean>({
    url: `/api/product/clearance/plans/${id}`,
    data
  })
}

export function submitClearancePlan(id: number) {
  return request.post<boolean>({
    url: `/api/product/clearance/plans/${id}/submit`
  })
}

export function withdrawClearancePlan(id: number) {
  return request.post<boolean>({
    url: `/api/product/clearance/plans/${id}/withdraw`
  })
}

export function startClearancePlan(id: number) {
  return request.post<boolean>({
    url: `/api/product/clearance/plans/${id}/start`
  })
}

/** 撤回推进：已推进计划退回待推进 */
export function unstartClearancePlan(id: number) {
  return request.post<boolean>({
    url: `/api/product/clearance/plans/${id}/unstart`
  })
}

export function deleteClearancePlan(id: number) {
  return request.del<boolean>({
    url: `/api/product/clearance/plans/${id}`
  })
}

export function approveClearanceStyle(id: number, data: { approved: boolean; remark: string }) {
  return request.post<boolean>({
    url: `/api/product/clearance/styles/${id}/approve`,
    data
  })
}

/** 批量审批计划内款式，返回实际审批款数 */
export function approveClearanceStylesBatch(
  planId: number,
  data: { styleIds: number[]; approved: boolean; remark: string }
) {
  return request.post<number>({
    url: `/api/product/clearance/plans/${planId}/approve-batch`,
    data
  })
}

export function fetchClearanceStyleOptions(params: {
  pageNum: number
  pageSize: number
  keyword?: string
  /** 款号批量搜索：逐项模糊匹配 */
  osn?: string[]
  /** 货号批量搜索：逐项模糊匹配 */
  msn?: string[]
  category?: string[]
  brandSn?: string[]
  supplier?: string[]
  supplierCode?: string[]
  tags?: string[]
  seasons?: string[]
  excludePlanId?: number
}) {
  return request.get<Api.Common.PaginatedResponse<ClearanceStyleOption>>({
    url: '/api/product/clearance/style-options',
    params,
    paramsSerializer: { indexes: null }
  })
}

export function fetchClearanceStyleCategories() {
  return request.get<string[]>({
    url: '/api/product/clearance/style-categories'
  })
}
