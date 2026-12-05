import request from '@/utils/http'

/**
 * 爱库存销售分析（/api/admin/aikucun/sales）
 * - 日期参数 YYYY-MM-DD，缺省最近 30 天
 * - 销售额=商品行实付合计，仅排除真正取消（售后退款照常计入，退款金额单独汇总）
 */

export interface AikucunSalesTrendPoint {
  statDate: string
  orderCount: number
  quantity: number
  salesAmount: number
}

export interface AikucunSalesStatusPoint {
  /** 1 待发货 / 2 已发货 / 3 已取消 / 6 售后退款（接口按商品行原因拆分，非平台订单状态） */
  status: number
  orderCount: number
  salesAmount: number
}

export interface AikucunSalesDimensionItem {
  name: string
  fullName?: string | null
  orderCount: number
  quantity: number
  salesAmount: number
  refundAmount: number
  share: number
  avgPrice: number
}

export interface AikucunSalesRegionItem {
  province: string
  city?: string | null
  name: string
  orderCount: number
  quantity: number
  salesAmount: number
  refundAmount: number
  share: number
}

export interface AikucunSalesProductItem {
  spuKey: string
  goodsName?: string | null
  itemCode?: string | null
  merStyleNo?: string | null
  barcode?: string | null
  brandName?: string | null
  category?: string | null
  categoryPath?: string | null
  goodsImage?: string | null
  orderCount: number
  quantity: number
  salesAmount: number
  refundAmount: number
  avgPrice: number
}

/** 单品分析类目筛选选项（区间内有销售的类目路径） */
export interface AikucunSalesCategoryOption {
  name: string
  path: string
  productCount: number
}

export interface AikucunSalesOverview {
  startDate: string
  endDate: string
  orderCount: number
  buyerCount: number
  productCount: number
  quantity: number
  salesAmount: number
  /** 取消前销量（含已取消订单/商品行） */
  grossQuantity: number
  /** 取消前销售额（含已取消订单/商品行） */
  grossSalesAmount: number
  refundAmount: number
  avgOrderAmount: number
  avgItemPrice: number
  trend: AikucunSalesTrendPoint[]
  statusDistribution: AikucunSalesStatusPoint[]
  topCategories: AikucunSalesDimensionItem[]
  topProvinces: AikucunSalesRegionItem[]
}

export interface AikucunSalesActivityItem {
  activityId: string
  activityName?: string | null
  /** 档期区间按区间内首末订单时间推导 */
  firstOrderTime?: string | null
  lastOrderTime?: string | null
  orderCount: number
  buyerCount: number
  productCount: number
  quantity: number
  salesAmount: number
  refundAmount: number
  avgOrderAmount: number
  /** 占所选区间总销售额比例（%） */
  share: number
}

export interface AikucunSalesActivityResponse {
  startDate: string
  endDate: string
  totalSalesAmount: number
  activitySalesAmount: number
  activityOrderCount: number
  activityCount: number
  rows: AikucunSalesActivityItem[]
}

export interface AikucunSalesDimensionResponse {
  startDate: string
  endDate: string
  dimension: 'category' | 'brand'
  totalSalesAmount: number
  totalQuantity: number
  totalOrderCount: number
  rows: AikucunSalesDimensionItem[]
}

export interface AikucunSalesRegionResponse {
  startDate: string
  endDate: string
  dimension: 'province' | 'city'
  totalSalesAmount: number
  totalQuantity: number
  totalOrderCount: number
  rows: AikucunSalesRegionItem[]
}

export interface AikucunSalesProductPage {
  startDate: string
  endDate: string
  pageNum: number
  pageSize: number
  total: number
  rows: AikucunSalesProductItem[]
}

export interface AikucunSalesRangeParams {
  startDate?: string
  endDate?: string
}

export function fetchAikucunSalesOverview(params: AikucunSalesRangeParams) {
  return request.get<AikucunSalesOverview>({
    url: '/api/admin/aikucun/sales/overview',
    params
  })
}

export function fetchAikucunSalesActivities(params: AikucunSalesRangeParams) {
  return request.get<AikucunSalesActivityResponse>({
    url: '/api/admin/aikucun/sales/activities',
    params
  })
}

export function fetchAikucunSalesCategories(
  params: AikucunSalesRangeParams & { dimension?: 'category' | 'brand' }
) {
  return request.get<AikucunSalesDimensionResponse>({
    url: '/api/admin/aikucun/sales/categories',
    params
  })
}

export function fetchAikucunSalesRegions(
  params: AikucunSalesRangeParams & { dimension?: 'province' | 'city' }
) {
  return request.get<AikucunSalesRegionResponse>({
    url: '/api/admin/aikucun/sales/regions',
    params
  })
}

export function fetchAikucunSalesProducts(
  params: AikucunSalesRangeParams & {
    pageNum?: number
    pageSize?: number
    keyword?: string
    categories?: string[]
    /** 款号批量精确筛选 */
    styleNos?: string[]
    /** 商品ID批量精确筛选 */
    itemCodes?: string[]
    sortBy?: 'salesAmount' | 'quantity' | 'orderCount'
  }
) {
  return request.get<AikucunSalesProductPage>({
    url: '/api/admin/aikucun/sales/products',
    params,
    paramsSerializer: { indexes: null }
  })
}

/** 单品分析类目筛选选项（区间内有销售的三级类目完整路径） */
export function fetchAikucunSalesProductCategories(params?: AikucunSalesRangeParams) {
  return request.get<AikucunSalesCategoryOption[]>({
    url: '/api/admin/aikucun/sales/product-categories',
    params,
    showErrorMessage: false
  })
}
