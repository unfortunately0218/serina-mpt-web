import request from '@/utils/http'

/**
 * 罗盘数据分析 API
 *
 * 与后端 /api/compass/analysis 对齐（需登录 + 签名 + ROLE_ADMIN）。
 * 日期参数二选一：days=近 N 天（以最新数据日期为终点），或 startDate/endDate 自定义区间。
 */

export type CompassCompareMode = 'prev' | 'lastMonth' | 'lastYear' | 'none'

export type CompassNewProductMode = 'range' | 'launch' | 'next'

export interface AnalysisRangeParams {
  days?: number
  startDate?: string
  endDate?: string
  /** 仓库多选；不传或为空即全部仓库，线下款独立 */
  warehouses?: string[]
  /** 对比周期，默认前一周期 */
  compare?: CompassCompareMode
}

export interface CompassNewProductParams extends AnalysisRangeParams {
  /** range=区间动销；launch=上新当月；next=上新次月 */
  mode?: CompassNewProductMode
  /** 上新月份 yyyy-MM，mode 非 range 时必传 */
  launchMonth?: string
}

function analysisParams(
  params: AnalysisRangeParams & {
    categories?: string[]
    msns?: string[]
    osns?: string[]
  }
) {
  const { warehouses, categories, msns, osns, ...rest } = params
  return {
    ...rest,
    warehouses: warehouses?.length ? warehouses.join(',') : undefined,
    categories: categories?.length ? categories.join(',') : undefined,
    msns: msns?.length ? msns.join(',') : undefined,
    osns: osns?.length ? osns.join(',') : undefined
  }
}

export interface CompassAnalysisMetrics {
  salesQty: number
  salesAmount: number
  avgPrice: number
  exposureUv: number
  detailUv: number
  favoriteCount: number
  cartUv: number
  customerCount: number
  brandNewCustomerCount: number
  activeStyles: number
  activeMsns: number
  /** 区间内在架（上架快照）过的货号去重数；品类分析页返回 */
  onlineMsns: number
  /** 动销率 = 动销货号 / 在线货号，百分比 */
  sellThroughRate: number
  clickRate: number
  conversionRate: number
  uvValue: number
  customerPrice: number
}

export interface CompassAnalysisChanges {
  salesQty: number | null
  salesAmount: number | null
  avgPrice: number | null
  exposureUv: number | null
  detailUv: number | null
  customerCount: number | null
  activeMsns: number | null
  clickRate: number | null
  conversionRate: number | null
}

export interface CompassAnalysisTrendPoint {
  statDate: string
  salesQty: number
  salesAmount: number
  exposureUv: number
  detailUv: number
  customerCount: number
  clickRate: number
}

export interface CompassCategoryAnalysisItem {
  name: string
  metrics: CompassAnalysisMetrics
  salesQtyShare: number
  salesAmountShare: number
  changes: CompassAnalysisChanges
}

export interface CompassPriceBandAnalysisItem {
  name: string
  salesQty: number
  salesAmount: number
  avgPrice: number
  salesQtyShare: number
  salesAmountShare: number
}

export interface CompassSalesOverviewResponse {
  startDate: string | null
  endDate: string | null
  prevStartDate: string | null
  prevEndDate: string | null
  compareMode: CompassCompareMode
  days: number
  current: CompassAnalysisMetrics
  changes: CompassAnalysisChanges
  /** 趋势粒度：day=按日，month=按月（整月区间且超过 3 个月） */
  trendGranularity: 'day' | 'month'
  trend: CompassAnalysisTrendPoint[]
  topCategories: CompassCategoryAnalysisItem[]
  priceBands: CompassPriceBandAnalysisItem[]
}

export interface CompassCategoryAnalysisResponse {
  startDate: string | null
  endDate: string | null
  prevStartDate: string | null
  prevEndDate: string | null
  compareMode: CompassCompareMode
  days: number
  total: CompassAnalysisMetrics
  changes: CompassAnalysisChanges
  categories: CompassCategoryAnalysisItem[]
}

export interface CompassSupplierAnalysisResponse {
  startDate: string | null
  endDate: string | null
  prevStartDate: string | null
  prevEndDate: string | null
  compareMode: CompassCompareMode
  days: number
  total: CompassAnalysisMetrics
  changes: CompassAnalysisChanges
  suppliers: CompassCategoryAnalysisItem[]
}

/** 未设置供应商的货号明细 */
export interface CompassSupplierUnsetMsnRow {
  msn: string
  osn: string
  productName: string
  categoryName: string
  salesQty: number
  salesAmount: number
  /** 件单价 = 销售额 / 销量 */
  avgPrice: number
  exposureUv: number
  detailUv: number
  customerCount: number
}

export interface CompassCategoryTrendPoint {
  statDate: string
  salesAmount: number
  salesQty: number
  /** 占当日全部三级分类销售额的比例，百分比 */
  salesAmountShare: number
  /** 占当日全部三级分类销量的比例，百分比 */
  salesQtyShare: number
}

export interface CompassCategoryTrendResponse {
  categoryName: string
  startDate: string | null
  endDate: string | null
  totalAmount: number
  totalQty: number
  points: CompassCategoryTrendPoint[]
}

export interface CompassSupplierTrendResponse {
  supplierName: string
  startDate: string | null
  endDate: string | null
  totalAmount: number
  totalQty: number
  points: CompassCategoryTrendPoint[]
}

/** 供应商 / 分类下的货号销售排名行 */
export interface CompassTopMsnRow {
  msn: string
  osn: string | null
  productName: string | null
  imageUrl: string | null
  categoryName: string | null
  salesQty: number
  salesAmount: number
  avgPrice: number
  /** 占该供应商 / 分类销售额的比例，百分比 */
  salesAmountShare: number
  exposureUv: number
  detailUv: number
  customerCount: number
}

export interface CompassTopMsnResponse {
  /** 供应商名或分类名 */
  name: string
  startDate: string | null
  endDate: string | null
  totalAmount: number
  totalQty: number
  rows: CompassTopMsnRow[]
}

export interface CompassNewProductSummary {
  newMsns: number
  activeMsns: number
  msnActiveRate: number
  newStyles: number
  activeStyles: number
  styleActiveRate: number
  salesQty: number
  salesAmount: number
  avgPrice: number
  exposureUv: number
  detailUv: number
  clickRate: number
  conversionRate: number
  totalSalesAmount: number
  salesAmountShare: number
}

export interface CompassNewProductTrendPoint {
  statDate: string
  newMsns: number
  activeMsns: number
  activeRate: number
  salesQty: number
  salesAmount: number
}

export interface CompassNewProductCategoryItem {
  name: string
  newMsns: number
  activeMsns: number
  activeRate: number
  newStyles: number
  activeStyles: number
  salesQty: number
  salesAmount: number
  avgPrice: number
  salesAmountShare: number
}

export interface CompassNewProductItem {
  msn: string
  osn: string | null
  productName: string | null
  imageUrl: string | null
  categoryName: string | null
  firstDate: string | null
  salesQty: number
  salesAmount: number
  exposureUv: number
  detailUv: number
  clickRate: number
  active: boolean
}

export interface CompassNewProductChanges {
  newMsns: number | null
  activeMsns: number | null
  msnActiveRate: number | null
  newStyles: number | null
  activeStyles: number | null
  styleActiveRate: number | null
  salesQty: number | null
  salesAmount: number | null
  avgPrice: number | null
  salesAmountShare: number | null
  clickRate: number | null
  conversionRate: number | null
}

export interface CompassNewProductAnalysisResponse {
  mode: CompassNewProductMode
  launchMonth: string | null
  /** 动销统计区间 */
  startDate: string | null
  endDate: string | null
  /** 上新批次区间 */
  cohortStartDate: string | null
  cohortEndDate: string | null
  prevStartDate: string | null
  prevEndDate: string | null
  compareMode: CompassCompareMode
  days: number
  summary: CompassNewProductSummary
  changes: CompassNewProductChanges
  trend: CompassNewProductTrendPoint[]
  categories: CompassNewProductCategoryItem[]
  products: CompassNewProductItem[]
}

export interface CompassWarehouseOnlineParams {
  /** 快照日期（仅支持单日），不传默认最新数据日 */
  date?: string
  warehouses?: string[]
}

export interface CompassWarehouseOnlineItem {
  warehouse: string
  /** 在线货号数（货号维度） */
  onlineMsns: number
  /** 涉及款号数（按款号去重） */
  styleCount: number
  /** 货号数占全部在线货号，百分比 */
  msnShare: number
  /** 动销货号数：所选单日报表销量 > 0 */
  activeMsns: number
  /** 动销货号占该仓在线货号，百分比 */
  activeRate: number
  /** 当月新品货号数：当天上架且首次出现在当月 */
  monthNewMsns: number
  /** 当月新品占该仓在线货号，百分比 */
  monthNewShare: number
}

export interface CompassWarehouseOnlineDimensionItem {
  warehouse: string
  name: string
  /** 货号数 */
  onlineMsns: number
  /** 占该仓在线货号，百分比 */
  msnShare: number
}

export interface CompassWarehouseOnlineMsnItem {
  warehouse: string
  msn: string
  osn: string
  categoryName: string
  priceBand: string
  isActive: boolean
  salesQty: number
}

export interface CompassWarehouseOnlineResponse {
  statDate: string | null
  warehouses: string[]
  summary: CompassWarehouseOnlineItem
  byWarehouse: CompassWarehouseOnlineItem[]
  byCategory: CompassWarehouseOnlineDimensionItem[]
  byPriceBand: CompassWarehouseOnlineDimensionItem[]
  byMsn: CompassWarehouseOnlineMsnItem[]
}

export interface CompassWarehouseTimelinePoint {
  statDate: string
  salesQty: number
  salesAmount: number
  /** 在线货号数（当日「上架」快照去重） */
  onlineMsns: number
  /** 在线款号数（当日「上架」快照去重） */
  onlineStyles: number
  exposureUv: number
  detailUv: number
  cartUv: number
  customerCount: number
  rejectQty: number
  /** 点击率 = 商详UV / 曝光UV，百分比 */
  clickRate: number
  /** 加购率 = 加购UV / 商详UV，百分比 */
  cartRate: number
  /** 转化率 = 客户数 / 商详UV，百分比 */
  conversionRate: number
  /** 曝光UV价值 = 销售额 / 曝光UV */
  exposureValue: number
  /** 商详UV价值 = 销售额 / 商详UV */
  detailValue: number
  /** 拒退率 = 拒退数量 / 销售量，百分比 */
  rejectRate: number
}

export interface CompassWarehouseTimelineSummary {
  salesQty: number
  salesAmount: number
  /** 在线货号数日均 */
  onlineMsns: number
  /** 在线款号数日均 */
  onlineStyles: number
  exposureUv: number
  detailUv: number
  cartUv: number
  customerCount: number
  rejectQty: number
  clickRate: number
  cartRate: number
  conversionRate: number
  exposureValue: number
  detailValue: number
  rejectRate: number
}

export interface CompassWarehouseTimelineChanges {
  salesQty: number | null
  salesAmount: number | null
  onlineMsns: number | null
  onlineStyles: number | null
  clickRate: number | null
  cartRate: number | null
  conversionRate: number | null
  exposureValue: number | null
  detailValue: number | null
  rejectRate: number | null
}

export interface CompassWarehouseTimelineSeries {
  warehouse: string
  current: CompassWarehouseTimelinePoint[]
  /** 去年同期，按本期日期逐日对齐 */
  lastYear: CompassWarehouseTimelinePoint[]
  currentSummary: CompassWarehouseTimelineSummary
  lastYearSummary: CompassWarehouseTimelineSummary
  changes: CompassWarehouseTimelineChanges
}

export interface CompassWarehouseTimelineResponse {
  startDate: string | null
  endDate: string | null
  lastYearStartDate: string | null
  lastYearEndDate: string | null
  /** 罗盘明细最早日期，用于判断是否还能继续向前加载 */
  earliestDate: string | null
  days: number
  dates: string[]
  warehouses: string[]
  series: CompassWarehouseTimelineSeries[]
}

export interface CompassRejectSummary {
  salesQty: number
  salesAmount: number
  rejectQty: number
  rejectAmount: number
  /** 拒退率 = 拒退数量 / 销售量，百分比 */
  rejectRate: number
  /** 拒退金额率 = 拒退金额 / 销售额，百分比 */
  rejectAmountRate: number
}

export interface CompassRejectDailyPoint {
  statDate: string
  salesQty: number
  salesAmount: number
  rejectQty: number
  rejectAmount: number
  rejectRate: number
  rejectAmountRate: number
}

export interface CompassRejectWarehouseItem {
  warehouse: string
  salesQty: number
  salesAmount: number
  rejectQty: number
  rejectAmount: number
  rejectRate: number
  rejectAmountRate: number
}

export interface CompassRejectMsnItem {
  msn: string
  osn: string | null
  productName: string | null
  imageUrl: string | null
  categoryName: string | null
  warehouse: string
  salesQty: number
  salesAmount: number
  rejectQty: number
  rejectAmount: number
  rejectRate: number
  rejectAmountRate: number
}

export interface CompassRejectAnalysisResponse {
  startDate: string | null
  endDate: string | null
  days: number
  summary: CompassRejectSummary
  trend: CompassRejectDailyPoint[]
  byWarehouse: CompassRejectWarehouseItem[]
  topMsns: CompassRejectMsnItem[]
}

export type CompassProductSort =
  | 'salesAmount'
  | 'salesQty'
  | 'avgPrice'
  | 'exposureUv'
  | 'detailUv'
  | 'favoriteCount'
  | 'cartUv'
  | 'clickRate'
  | 'conversionRate'
  | 'cartRate'
  | 'exposureUvValue'
  | 'detailUvValue'
  | 'customerCount'

/** 聚合粒度：msn=货号，osn=款号 */
export type CompassProductGranularity = 'msn' | 'osn'

export interface CompassProductAnalysisParams extends AnalysisRangeParams {
  /** 三级类目多选；不传或为空即全部类目 */
  categories?: string[]
  /** 货号 / 款号 / 商品名 模糊搜索 */
  keyword?: string
  /** 货号批量精确筛选 */
  msns?: string[]
  /** 款号批量精确筛选 */
  osns?: string[]
  /** 聚合粒度，默认货号 */
  granularity?: CompassProductGranularity
  sortBy?: CompassProductSort
  sortOrder?: 'asc' | 'desc'
  pageNum?: number
  pageSize?: number
}

export interface CompassProductAnalysisItem {
  /** 货号；款号粒度时为该款下销售额最高的代表货号 */
  msn: string
  osn: string | null
  productName: string | null
  imageUrl: string | null
  /** 唯品会商品链接 */
  productUrl: string | null
  categoryName: string
  warehouse: string
  /** 款号包含的货号数（货号粒度固定为 1） */
  msnCount: number
  salesQty: number
  salesAmount: number
  avgPrice: number
  exposureUv: number
  detailUv: number
  favoriteCount: number
  cartUv: number
  clickRate: number
  conversionRate: number
  cartRate: number
  /** 曝光UV价值 = 销售额 / 曝光UV */
  exposureUvValue: number
  /** 商详UV价值 = 销售额 / 商详UV */
  detailUvValue: number
  customerCount: number
  customerPrice: number
  activeDays: number
}

export interface CompassProductAnalysisPage {
  startDate: string | null
  endDate: string | null
  granularity: CompassProductGranularity
  pageNum: number
  pageSize: number
  total: number
  rows: CompassProductAnalysisItem[]
}

/** 单品销售详情参数：msn 优先，款号粒度下只传 osn */
export interface CompassProductDailyParams extends AnalysisRangeParams {
  msn?: string
  osn?: string
}

export interface CompassProductDailyPoint {
  statDate: string | null
  salesQty: number
  salesAmount: number
  avgPrice: number
  exposureUv: number
  detailUv: number
  favoriteCount: number
  cartUv: number
  customerCount: number
  /** 点击率 = 商详UV / 曝光UV，百分比 */
  clickRate: number
  /** 成交转化 = 销量 / 商详UV，百分比 */
  conversionRate: number
}

export interface CompassProductDailySummary {
  salesQty: number
  salesAmount: number
  avgPrice: number
  exposureUv: number
  detailUv: number
  favoriteCount: number
  cartUv: number
  customerCount: number
  clickRate: number
  conversionRate: number
  cartRate: number
  exposureUvValue: number
  detailUvValue: number
  customerPrice: number
  activeDays: number
}

export interface CompassProductDailyResponse {
  startDate: string | null
  endDate: string | null
  msn: string
  osn: string | null
  /** 款号详情时为该款号货号数，货号详情固定为 1 */
  msnCount: number
  productName: string | null
  imageUrl: string | null
  productUrl: string | null
  categoryName: string | null
  warehouse: string | null
  summary: CompassProductDailySummary
  rows: CompassProductDailyPoint[]
}

/** 对比分段：first14=首次上架后14天；peak14=峰值销售14天；year14=所选年份近14天 */
export type CompassOsnCompareSegmentType = 'first14' | 'peak14' | 'year14'

export interface CompassOsnCompareParams {
  /** 货号列表，固定 2 个 */
  msns: string[]
  /** 每个货号 year14 分段使用的年份，key 为货号；未提供时用 year 或今年 */
  years?: Record<string, number>
  /** year14 分段使用的全局年份（兼容旧调用） */
  year?: number | null
  warehouses?: string[]
}

export interface CompassOsnCompareMetrics {
  salesQty: number
  salesAmount: number
  avgPrice: number
  exposureUv: number
  detailUv: number
  cartUv: number
  /** 点击率 = 商详UV / 曝光UV，百分比 */
  clickRate: number
  /** 加购率 = 加购UV / 商详UV，百分比 */
  cartRate: number
  /** 转化率 = 销量 / 商详UV，百分比 */
  conversionRate: number
  activeDays: number
}

export interface CompassOsnCompareTrendPoint {
  statDate: string
  salesQty: number
  salesAmount: number
  /** 当日无销量时为 null */
  avgPrice: number | null
  exposureUv: number
  detailUv: number
  cartUv: number
  /** 分母为 0 时为 null */
  clickRate: number | null
  cartRate: number | null
  conversionRate: number | null
  sold: boolean
}

export interface CompassOsnCompareSegment {
  type: string
  startDate: string | null
  endDate: string | null
  /** 区间天数（含首尾，已按今天截断） */
  days: number
  metrics: CompassOsnCompareMetrics
  /** 分段内逐日趋势（缺失日期补 0） */
  trend: CompassOsnCompareTrendPoint[]
}

export interface CompassOsnCompareItem {
  msn: string
  osn: string | null
  productName: string | null
  imageUrl: string | null
  productUrl: string | null
  categoryName: string | null
  warehouse: string | null
  /** 首次上架日期（罗盘导出字段，缺失时回退最早统计日期） */
  firstShelfDate: string | null
  /** false 表示导出表无首次上架时间，firstShelfDate 为回退估算值 */
  firstShelfFromExport: boolean
  /** 该货号 year14 分段实际使用的年份 */
  year?: number
  segments: CompassOsnCompareSegment[]
}

export interface CompassOsnCompareResponse {
  /** year14 分段实际使用的年份 */
  year: number
  items: CompassOsnCompareItem[]
}

function warehouseOnlineParams(params: CompassWarehouseOnlineParams) {
  const { warehouses, ...rest } = params
  return {
    ...rest,
    warehouses: warehouses?.length ? warehouses.join(',') : undefined
  }
}

/** 仓库选项（主仓、主仓（线下款）、华南仓、华东仓等） */
export function fetchCompassAnalysisWarehouses() {
  return request.get<string[]>({
    url: '/api/compass/analysis/warehouses',
    showErrorMessage: false
  })
}

export function fetchCompassAnalysisOverview(params: AnalysisRangeParams) {
  return request.get<CompassSalesOverviewResponse>({
    url: '/api/compass/analysis/overview',
    params: analysisParams(params),
    showErrorMessage: false
  })
}

export function fetchCompassCategoryAnalysis(params: AnalysisRangeParams) {
  return request.get<CompassCategoryAnalysisResponse>({
    url: '/api/compass/analysis/categories',
    params: analysisParams(params),
    showErrorMessage: false
  })
}

export function fetchCompassSupplierAnalysis(params: AnalysisRangeParams) {
  return request.get<CompassSupplierAnalysisResponse>({
    url: '/api/compass/analysis/suppliers',
    params: analysisParams(params),
    showErrorMessage: false
  })
}

/** 「未设置供应商」货号明细 */
export function fetchCompassUnsetSupplierMsns(params: AnalysisRangeParams) {
  return request.get<CompassSupplierUnsetMsnRow[]>({
    url: '/api/compass/analysis/suppliers/unset-msns',
    params: analysisParams(params),
    showErrorMessage: false
  })
}

export function fetchCompassCategoryTrend(params: AnalysisRangeParams & { categoryName: string }) {
  return request.get<CompassCategoryTrendResponse>({
    url: '/api/compass/analysis/categories/trend',
    params: {
      ...analysisParams(params),
      categoryName: params.categoryName
    },
    showErrorMessage: false
  })
}

/** 供应商销售变化曲线 */
export function fetchCompassSupplierTrend(params: AnalysisRangeParams & { supplierName: string }) {
  return request.get<CompassSupplierTrendResponse>({
    url: '/api/compass/analysis/suppliers/trend',
    params: {
      ...analysisParams(params),
      supplierName: params.supplierName
    },
    showErrorMessage: false
  })
}

/** 供应商下的货号销售排名 TOP */
export function fetchCompassSupplierTopMsns(
  params: AnalysisRangeParams & { supplierName: string; limit?: number }
) {
  return request.get<CompassTopMsnResponse>({
    url: '/api/compass/analysis/suppliers/top-msns',
    params: {
      ...analysisParams(params),
      supplierName: params.supplierName,
      limit: params.limit
    },
    showErrorMessage: false
  })
}

/** 三级分类下的货号销售排名 TOP */
export function fetchCompassCategoryTopMsns(
  params: AnalysisRangeParams & { categoryName: string; limit?: number }
) {
  return request.get<CompassTopMsnResponse>({
    url: '/api/compass/analysis/categories/top-msns',
    params: {
      ...analysisParams(params),
      categoryName: params.categoryName,
      limit: params.limit
    },
    showErrorMessage: false
  })
}

export function fetchCompassNewProductAnalysis(params: CompassNewProductParams) {
  return request.get<CompassNewProductAnalysisResponse>({
    url: '/api/compass/analysis/new-products',
    params: analysisParams(params),
    showErrorMessage: false
  })
}

export function fetchCompassWarehouseOnlineAnalysis(params: CompassWarehouseOnlineParams) {
  return request.get<CompassWarehouseOnlineResponse>({
    url: '/api/compass/analysis/warehouse-online',
    params: warehouseOnlineParams(params),
    showErrorMessage: false
  })
}

export function fetchCompassWarehouseTimeline(params: AnalysisRangeParams) {
  return request.get<CompassWarehouseTimelineResponse>({
    url: '/api/compass/analysis/warehouse-timeline',
    params: analysisParams(params),
    showErrorMessage: false
  })
}

/** 拒退分析：拒退数量/金额、拒退率按日/分仓/Top 货号拆解 */
export function fetchCompassRejectAnalysis(params: AnalysisRangeParams) {
  return request.get<CompassRejectAnalysisResponse>({
    url: '/api/compass/analysis/reject-return',
    params: analysisParams(params),
    showErrorMessage: false
  })
}

export function fetchCompassProductAnalysis(params: CompassProductAnalysisParams) {
  return request.get<CompassProductAnalysisPage>({
    url: '/api/compass/analysis/products',
    params: analysisParams(params),
    showErrorMessage: false
  })
}

/** 单品分析三级类目选项 */
export function fetchCompassProductCategories() {
  return request.get<string[]>({
    url: '/api/compass/analysis/product-categories',
    showErrorMessage: false
  })
}

/** 单品销售详情：指定货号（优先）或款号的按日趋势 */
export function fetchCompassProductDaily(params: CompassProductDailyParams) {
  return request.get<CompassProductDailyResponse>({
    url: '/api/compass/analysis/product-daily',
    params: analysisParams(params),
    showErrorMessage: false
  })
}

/** 货号销售对比：同一批货号在两个自由时间段之间的指标对比 */
/** 货号销售对比：按「货号 + 各自时间段」逐行对比 */
export function fetchCompassOsnCompare(params: CompassOsnCompareParams) {
  return request.post<CompassOsnCompareResponse>({
    url: '/api/compass/analysis/osn-compare',
    data: params,
    showErrorMessage: false
  })
}

// ==================== 价格变化分析 ====================

/** 价格变化分析：货号区间内成交均价变化（首日 → 末日）与跌破底价判断 */
export interface CompassPriceChangeItem {
  msn: string
  osn?: string | null
  productName?: string | null
  imageUrl?: string | null
  categoryName?: string | null
  warehouse?: string | null
  salesDays: number
  salesQty: number
  salesAmount: number
  firstDate?: string | null
  firstPrice?: number | null
  lastDate?: string | null
  lastPrice?: number | null
  minPrice?: number | null
  maxPrice?: number | null
  changeAmount?: number | null
  /** 变化率（百分比） */
  changeRate?: number | null
  /** 期间价格变动次数 */
  changeCount: number
  floorPrice?: number | null
  dailyPrice?: number | null
  /** 当前成交均价低于唯品会底价 */
  belowFloor: boolean
}

export interface CompassPriceChangeSummary {
  upCount: number
  downCount: number
  flatCount: number
  belowFloorCount: number
  avgChangeRate?: number | null
}

export interface CompassPriceChangePage {
  current: number
  size: number
  total: number
  records: CompassPriceChangeItem[]
  summary: CompassPriceChangeSummary
  categories: string[]
  statStart?: string | null
  statEnd?: string | null
}

export interface CompassPriceChangeTrendPoint {
  date: string
  avgPrice: number
  salesQty: number
  salesAmount: number
}

export interface CompassPriceChangeTrend {
  msn: string
  points: CompassPriceChangeTrendPoint[]
}

export interface CompassPriceChangeParams extends AnalysisRangeParams {
  categories?: string[]
  keyword?: string
  /** up 涨价 / down 降价 / flat 未变 */
  direction?: 'up' | 'down' | 'flat'
  sortBy?: string
  sortOrder?: string
  pageNum: number
  pageSize: number
}

export function fetchCompassPriceChange(params: CompassPriceChangeParams) {
  return request.get<CompassPriceChangePage>({
    url: '/api/compass/analysis/price-change',
    params: analysisParams(params),
    showErrorMessage: false
  })
}

export function fetchCompassPriceChangeTrend(params: {
  msn: string
  startDate?: string
  endDate?: string
  warehouses?: string[]
}) {
  return request.get<CompassPriceChangeTrend>({
    url: '/api/compass/analysis/price-change/trend',
    params: {
      msn: params.msn,
      startDate: params.startDate,
      endDate: params.endDate,
      warehouses: params.warehouses?.length ? params.warehouses.join(',') : undefined
    },
    showErrorMessage: false
  })
}
