import request from '@/utils/http'
import type { StorageDownloadFile } from '@/utils/download'

/**
 * 罗盘款式批量监控 API
 *
 * 与后端 /api/compass/monitor 对齐（需登录 + 签名 + ROLE_ADMIN）。
 * 批次从起始日期起持续监控选中的款式，停止后冻结快照。
 */

export interface MybatisPage<T> {
  records: T[]
  total: number
  current: number
  size: number
  pages: number
}

/** 监控批次 */
export interface MonitorBatch {
  id: number
  name: string
  /** 监控起始日期 */
  startDate: string
  /** 最近计算的数据截止日期 */
  endDate?: string | null
  /** ACTIVE 监控中 / STOPPED 已停止 */
  status: 'ACTIVE' | 'STOPPED'
  stoppedAt?: string | null
  /** 高曝光：品类平均曝光倍率 */
  highExposureRatio: number
  /** 低曝光：品类平均曝光倍率 */
  lowExposureRatio: number
  /** 低曝光：实际值（日均） */
  lowExposureActual: number
  /** 高曝光：实际值（日均） */
  highExposureActual: number
  /** 高点击（百分比，7 表示 7%） */
  highClickRate: number
  /** 低点击（百分比） */
  lowClickRate: number
  /** 高收藏加购：品类平均倍率 */
  highFavCartRatio: number
  /** 低收藏加购：品类平均倍率 */
  lowFavCartRatio: number
  /** 低收藏加购：实际值（日均） */
  lowFavCartActual: number
  /** 高收藏加购：实际值（日均） */
  highFavCartActual: number
  hotDailySales: number
  warmDailySales: number
  slowDailySales: number
  styleCount: number
  dataDays: number
  /** 已选款式数（列表查询填充） */
  selectedCount?: number
  /** 已选款式包含的货号数（列表查询填充） */
  selectedMsnCount?: number
  /** 快照有效货号数（列表查询填充） */
  msnCount?: number
  /** 有可执行优化建议的款数 */
  suggestionCount?: number
  /** 即将缺货款数（默认按 14 天预警） */
  lowStockCount?: number
  /** 已断货款数 */
  outOfStockCount?: number
  /** 重点关注款数（长期滞销 / 新品启动快） */
  focusCount?: number
  computedAt?: string | null
  createdBy?: string | null
  createTime?: string | null
  updateTime?: string | null
}

/** 创建/更新批次入参 */
export interface MonitorBatchPayload {
  name: string
  startDate: string
  /** 选中的款号 */
  osns: string[]
  highExposureRatio: number
  lowExposureRatio: number
  lowExposureActual: number
  highExposureActual: number
  highClickRate: number
  lowClickRate: number
  highFavCartRatio: number
  lowFavCartRatio: number
  lowFavCartActual: number
  highFavCartActual: number
  hotDailySales: number
  warmDailySales: number
  slowDailySales: number
}

export interface MonitorStyleSummary {
  styleCount: number
  /** 快照内有效货号数 */
  msnCount: number
  exposureUv: number
  detailUv: number
  favCartCount: number
  salesQty: number
  salesAmount: number
}

export interface MonitorBatchDetail {
  batch: MonitorBatch
  summary: MonitorStyleSummary
  categories: string[]
  manualTags: string[]
  selectedCount: number
  /** 已选款式包含的货号数 */
  selectedMsnCount: number
}

/** 选款候选 */
export interface MonitorStyleOption {
  osn: string
  /** 代表货号（款式下任一货号，用于标签展示） */
  msn?: string | null
  styleName: string
  imageUrl?: string | null
  categoryId?: string | null
  categoryName: string
  msnCount: number
  lastStatDate?: string | null
  /** 批量添加命中的货号（仅前端展示，不提交） */
  displayCodes?: string[]
}

/** 批量添加时输入编码命中的款号 */
export interface MonitorStyleResolvedCode {
  code: string
  osn: string
}

/** 批量添加货号/款号的解析结果 */
export interface MonitorStyleCodeResolveResult {
  styles: MonitorStyleOption[]
  resolvedCodes: MonitorStyleResolvedCode[]
  /** 未命中任何款式的编码 */
  unmatched: string[]
}

/** 库存状态 */
export type MonitorStockStatus = 'OUT_OF_STOCK' | 'LOW_STOCK' | 'NORMAL' | 'NO_SALES' | 'NO_STOCK'

/** 款式监控快照行 */
export interface MonitorStyle {
  id: number
  osn: string
  styleName: string
  imageUrl?: string | null
  categoryName: string
  msnCount: number
  activeDays: number
  exposureUv: number
  detailUv: number
  favoriteCount: number
  cartUv: number
  favCartCount: number
  salesQty: number
  salesAmount: number
  /** 点击率（百分比） */
  clickRate: number
  dailySales: number
  exposureRatio: number
  favCartRatio: number
  autoTags: string[]
  manualTags: string[]
  /** 箱及仓位净库存（数量 - 预占） */
  boxStock: number
  /** 云仓剩余可售 */
  cloudStock: number
  totalStock: number
  /** 可售天数（按监控区间日均销量估算），无动销时为空 */
  sellableDays?: number | null
  /** 商详转化率（销量 / 商详UV，百分比） */
  conversionRate: number
  stockStatus: MonitorStockStatus
  /** 优化建议（后端按库存/曝光/点击/转化生成） */
  suggestions: string[]
  /** 首次上架时间（罗盘导出字段，缺失时回退最早统计日期） */
  firstListedDate?: string | null
  /** 重点关注：长期滞销 / 新品启动快 */
  focusTags: string[]
}

/** 货号监控列表行（货号列表模式） */
export interface MonitorMsn {
  msn: string
  osn: string
  styleName: string
  imageUrl?: string | null
  categoryName: string
  activeDays: number
  exposureUv: number
  detailUv: number
  favoriteCount: number
  cartUv: number
  favCartCount: number
  salesQty: number
  salesAmount: number
  clickRate: number
  dailySales: number
  boxStock: number
  cloudStock: number
  totalStock: number
  sellableDays?: number | null
  conversionRate: number
  stockStatus: MonitorStockStatus
  suggestions: string[]
  firstListedDate?: string | null
  focusTags: string[]
}

/** 款式关联的罗盘明细 */
export interface MonitorStyleSales {
  id: number
  statDate: string
  msn: string
  productName: string
  exposureUv: number
  detailUv: number
  favoriteCount: number
  cartUv: number
  customerCount: number
  salesQty: number
  salesAmount: number
  onSaleStock: number
}

/** 重点关注筛选：LONG_SLOW 长期滞销 / NEW_FAST 新品启动快 */
export type MonitorFocus = 'LONG_SLOW' | 'NEW_FAST'

export interface MonitorStylePageParams {
  pageNum: number
  pageSize: number
  keyword?: string
  category?: string
  tag?: string
  focus?: MonitorFocus
  /** 库存情况筛选 */
  stockStatus?: MonitorStockStatus
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  /** 库存预警天数（判定即将断货） */
  warnDays?: number
  /** 批量款号 */
  osns?: string[]
  /** 批量货号 */
  msns?: string[]
}

/** 货号列表查询参数（不支持款式标签筛选） */
export interface MonitorMsnPageParams {
  pageNum: number
  pageSize: number
  keyword?: string
  category?: string
  focus?: MonitorFocus
  /** 库存情况筛选 */
  stockStatus?: MonitorStockStatus
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  warnDays?: number
  /** 批量款号 */
  osns?: string[]
  /** 批量货号 */
  msns?: string[]
}

function joinCodes(params: { osns?: string[]; msns?: string[] }) {
  return {
    ...params,
    osns: params.osns?.length ? params.osns.join(',') : undefined,
    msns: params.msns?.length ? params.msns.join(',') : undefined
  }
}

export function pageMonitorBatches(params: {
  pageNum: number
  pageSize: number
  keyword?: string
}) {
  return request.get<MybatisPage<MonitorBatch>>({
    url: '/api/compass/monitor/batches',
    params
  })
}

export function getMonitorBatch(id: number) {
  return request.get<MonitorBatchDetail>({
    url: `/api/compass/monitor/batches/${id}`
  })
}

export function createMonitorBatch(data: MonitorBatchPayload) {
  return request.post<number>({
    url: '/api/compass/monitor/batches',
    data
  })
}

export function updateMonitorBatch(id: number, data: MonitorBatchPayload) {
  return request.put<null>({
    url: `/api/compass/monitor/batches/${id}`,
    data
  })
}

export function deleteMonitorBatch(id: number) {
  return request.del<null>({
    url: `/api/compass/monitor/batches/${id}`
  })
}

export function recalculateMonitorBatch(id: number) {
  return request.post<null>({
    url: `/api/compass/monitor/batches/${id}/recalculate`
  })
}

export function stopMonitorBatch(id: number) {
  return request.post<null>({
    url: `/api/compass/monitor/batches/${id}/stop`
  })
}

export function resumeMonitorBatch(id: number) {
  return request.post<null>({
    url: `/api/compass/monitor/batches/${id}/resume`
  })
}

/** 编辑批次时回显已选款式 */
export function getMonitorSelection(batchId: number) {
  return request.get<MonitorStyleOption[]>({
    url: `/api/compass/monitor/batches/${batchId}/selection`
  })
}

/** 选款弹窗候选款式 */
export function pageMonitorStyleOptions(params: {
  pageNum: number
  pageSize: number
  keyword?: string
  category?: string
}) {
  return request.get<MybatisPage<MonitorStyleOption>>({
    url: '/api/compass/monitor/style-options',
    params
  })
}

export function getMonitorStyleOptionCategories() {
  return request.get<string[]>({
    url: '/api/compass/monitor/style-option-categories'
  })
}

/** 批量添加：粘贴多个货号/款号，解析为款式 */
export function resolveMonitorStyleCodes(codes: string) {
  return request.post<MonitorStyleCodeResolveResult>({
    url: '/api/compass/monitor/style-options/resolve',
    data: { codes }
  })
}

export function pageMonitorStyles(batchId: number, params: MonitorStylePageParams) {
  return request.get<MybatisPage<MonitorStyle>>({
    url: `/api/compass/monitor/batches/${batchId}/styles`,
    params: joinCodes(params)
  })
}

/** 货号列表模式：按货号聚合 */
export function pageMonitorMsns(batchId: number, params: MonitorMsnPageParams) {
  return request.get<MybatisPage<MonitorMsn>>({
    url: `/api/compass/monitor/batches/${batchId}/msns`,
    params: joinCodes(params)
  })
}

export function getMonitorStyleSales(batchId: number, osn: string, msn?: string) {
  return request.get<MonitorStyleSales[]>({
    url: `/api/compass/monitor/batches/${batchId}/styles/sales`,
    params: { osn, msn }
  })
}

export function saveMonitorStyleTags(batchId: number, osn: string, tags: string[]) {
  return request.put<string[]>({
    url: `/api/compass/monitor/batches/${batchId}/styles/tags`,
    data: { osn, tags }
  })
}

/** 导出款式监控 Excel（销售/库存/优化建议汇总 + 明细，单 sheet） */
export function exportMonitorBatch(batchId: number, warnDays: number) {
  return request.get<StorageDownloadFile>({
    url: `/api/compass/monitor/batches/${batchId}/export`,
    params: { warnDays }
  })
}
