import request from '@/utils/http'
import { awaitImportResult } from '@/utils/import-task'

/**
 * 唯品会价格体系 API（/api/vip-price-plan）
 *
 * 等级：1 日常活动 / 2 黄金等级 / 3 白金等级 / 4 超白金new / 5 特批活动，等级越高价格越低。
 * 对标价按等级取自平台导入的该等级对标价，日常活动没有对标价。
 */

export type VipPriceLevel = 1 | 2 | 3 | 4 | 5

/** 警示编码 */
export type VipPriceWarning =
  | 'OVER_BENCHMARK'
  | 'GAP'
  | 'COST_RATIO'
  | 'FLOOR_RATIO'
  | 'STYLE_DIFF'
  | 'NO_BASE'

/** 一条落库的警示（可删除） */
export interface VipPriceWarningItem {
  id: number
  code: VipPriceWarning
  detail: string
  levels: number[]
}

export interface VipPriceLevelRatio {  level: number
  price: number | null
  benchmark: number | null
  coefficient: number | null
  costRatio: number | null
  floorRatio: number | null
}

/** 平台对标价详情：对标的活动、历史最低价与参加活动价 */
export interface VipPriceBenchmarkInfo {
  activityId: string
  activityName: string
  activityStartTime: string | null
  activityEndTime: string | null
  activityType: string
  histLowTime: string | null
  activityPrice: number | null
  sourceFile: string
}

export interface VipPricePlanRow {
  msn: string
  osn: string
  /** MID：唯品会商品ID（货号维度） */
  mid: string | null
  /** SPUID：款对应的 SPU 标识 */
  spuId: string | null
  /** 唯品会商品链接（罗盘同步） */
  productUrl?: string | null
  color: string
  productName: string
  category: string
  imageUrl: string | null
  imageThumb: string | null
  salePrice: number | null
  dailyPrice: number | null
  goldPrice: number | null
  platinumPrice: number | null
  superPlatinumPrice: number | null
  specialPrice: number | null
  costPrice: number | null
  floorPrice: number | null
  /** 近 7 天销售量（罗盘货号粒度） */
  salesQty7d: number
  /** 近 7 天销售额 */
  salesAmount7d: number | null
  /** 同款下近 7 天销售额最高的货号金额 */
  styleMaxSales7d: number | null
  levelRatios: VipPriceLevelRatio[]
  costRatioLevels: number[]
  floorRatioLevels: number[]
  styleMsnCount: number
  warnings: VipPriceWarning[]
  /** 落库警示明细（带 id，可删除） */
  warningItems: VipPriceWarningItem[]
  /** 备注 */
  remark: string
  /** 平台对标价详情（活动、历史最低价等，导入表有记录时存在） */
  benchmarkInfo?: VipPriceBenchmarkInfo | null
  overLevels: number[]
  gapLevels: number[]
  styleDiffLevels: number[]
}

export interface VipPricePlanPage {
  total: number
  warnCount: number
  records: VipPricePlanRow[]
}

export interface VipPricePlanQuery {
  pageNum?: number
  pageSize?: number
  osns?: string[]
  msns?: string[]
  category?: string[]
  warnOnly?: boolean
  /** 款式在线状态：1=只看在线、0=只看不在线、不传=全部（任一款下货号在线即款在线） */
  online?: 0 | 1
  /** 到色（货号）近 7 天销售额区间，可只传一端 */
  salesAmountMin?: number
  salesAmountMax?: number
  /** 到款近 7 天销售额合计区间，可只传一端 */
  styleSalesAmountMin?: number
  styleSalesAmountMax?: number
  /** 备注模糊筛选 */
  remark?: string
  /** 活动价格筛选：价格等级 1..5（不传=任一档） */
  priceLevel?: number
  /** 活动价格区间下限（可空） */
  priceMin?: number
  /** 活动价格区间上限（可空） */
  priceMax?: number
  /** 不参与活动等级（可多选，命中任一未参与的等级即保留） */
  notJoinLevels?: number[]
  /** 警示类型筛选（可多选） */
  warningCodes?: string[]
  /** 排序字段（服务端排序） */
  sortBy?: string
  /** ascending / descending */
  sortOrder?: string
}

export interface ProductPriceImportResult {
  success: boolean
  message: string
  totalRows?: number
  inserted?: number
  updated?: number
  /** 未填写任何价格被跳过的行数 */
  skipped?: number
  errors?: string[]
}

/** 把数组拼成重复 key 的查询串，避免 Spring 收到 osns[] 形式 */
function toQuery(params: Record<string, unknown>): string {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) {
      if (!value.length) return
      value.forEach((item) => search.append(key, String(item)))
      return
    }
    search.append(key, String(value))
  })
  return search.toString()
}

/** 分页查询价格体系（款号 / 货号批量、三级品类）；量大走 POST body，避免 URL 超长 */
export function fetchVipPricePlanList(data: VipPricePlanQuery) {
  return request.post<VipPricePlanPage>({
    url: '/api/vip-price-plan/list',
    data
  })
}

/** 三级品类下拉选项 */
export function fetchVipPricePlanCategories() {
  return request.get<string[]>({ url: '/api/vip-price-plan/categories' })
}

/** 修改某一档价格；price 传 null 表示不参加该等级（后端会向上自动收敛更高等级） */
export function updateVipPrice(msn: string, level: VipPriceLevel, price: number | null) {
  return request.put<VipPricePlanRow>({
    url: `/api/vip-price-plan/${encodeURIComponent(msn)}`,
    data: { level, price }
  })
}

export interface VipPriceBatchPayload {
  daily: number | null
  gold: number | null
  platinum: number | null
  superPlatinum: number | null
  special: number | null
  /** 同款其他货号：勾选后一起保存同样的价格 */
  targetMsns?: string[]
}

/** 弹窗一次性保存五档价格（后端保存后自动做档差收敛，并重算警示） */
export function updateVipPrices(msn: string, data: VipPriceBatchPayload) {
  return request.put<VipPricePlanRow>({
    url: `/api/vip-price-plan/${encodeURIComponent(msn)}/prices`,
    data
  })
}

/** 保存备注（只改备注，不动价格） */
export function updateVipRemark(msn: string, remark: string) {
  return request.put<string>({
    url: `/api/vip-price-plan/${encodeURIComponent(msn)}/remark`,
    data: { remark }
  })
}

/** 备注自动完成候选（随输入实时刷新） */
export function fetchVipRemarkOptions(keyword?: string) {
  const qs = toQuery({ keyword })
  return request.get<string[]>({
    url: `/api/vip-price-plan/remarks${qs ? `?${qs}` : ''}`
  })
}

/** 同款其他颜色（编辑弹窗里可选一起保存） */
export function fetchVipStyleMsns(osn: string) {
  return request.get<{ msn: string; color: string }[]>({
    url: `/api/vip-price-plan/style/${encodeURIComponent(osn)}/msns`
  })
}

/** 删除一条警示 */
export function deleteVipWarning(id: number) {
  return request.del<null>({ url: `/api/vip-price-plan/warnings/${id}` })
}

/** 批量删除警示（勾选行里的警示） */
export function deleteVipWarningsBatch(ids: number[]) {
  return request.post<number>({
    url: '/api/vip-price-plan/warnings/batch-delete',
    data: { ids }
  })
}

/** 报名表类型：专享价 / 优享降 / 快抢价 */
export type VipReportType = 'prefer' | 'enjoy' | 'rush'

export interface VipReportExportParams {
  type: VipReportType
  /** 价格等级（专享价=目标专享价；优享降=优享降后价；快抢=快抢价） */
  level: number
  /** 优享降专用：专享价价格等级，必须低于 level */
  subLevel?: number
  /** selected=已勾选货号；all=按当前筛选条件全部 */
  scope: 'selected' | 'all'
  osns?: string[]
  msns?: string[]
  category?: string[]
  /** 备注模糊筛选 */
  remark?: string
  warnOnly?: boolean
  online?: 0 | 1
  salesAmountMin?: number
  salesAmountMax?: number
  styleSalesAmountMin?: number
  styleSalesAmountMax?: number
}

/** 导出报名表（返回 xlsx Blob） */
export function exportVipReport(params: VipReportExportParams) {
  const query: Record<string, unknown> = {
    type: params.type,
    level: params.level,
    subLevel: params.type === 'enjoy' ? params.subLevel : undefined,
    warnOnly: params.warnOnly || undefined
  }
  if (params.scope === 'selected') {
    query.msns = params.msns ?? []
  } else {
    query.osns = params.osns ?? []
    query.msns = params.msns ?? []
    query.category = params.category
    query.online = params.online
    query.salesAmountMin = params.salesAmountMin
    query.salesAmountMax = params.salesAmountMax
    query.styleSalesAmountMin = params.styleSalesAmountMin
    query.styleSalesAmountMax = params.styleSalesAmountMax
  }
  const qs = toQuery(query)
  return request.getBlob({ url: `/api/vip-price-plan/export${qs ? `?${qs}` : ''}` })
}

export interface VipPriceExportParams {
  scope: 'selected' | 'all'
  osns?: string[]
  msns?: string[]
  category?: string[]
  remark?: string
  warnOnly?: boolean
  online?: 0 | 1
  salesAmountMin?: number
  salesAmountMax?: number
  styleSalesAmountMin?: number
  styleSalesAmountMax?: number
  priceLevel?: number
  priceMin?: number
  priceMax?: number
  warningCodes?: string[]
  sortBy?: string
  sortOrder?: string
}

/** 导出款式价格体系（勾选 / 全部，返回 xlsx Blob） */
export function exportVipPriceSystem(params: VipPriceExportParams) {
  const query: Record<string, unknown> = {
    warnOnly: params.scope === 'all' ? params.warnOnly || undefined : undefined,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder
  }
  if (params.scope === 'selected') {
    query.msns = params.msns ?? []
  } else {
    query.osns = params.osns ?? []
    query.msns = params.msns ?? []
    query.category = params.category
    query.remark = params.remark
    query.online = params.online
    query.salesAmountMin = params.salesAmountMin
    query.salesAmountMax = params.salesAmountMax
    query.styleSalesAmountMin = params.styleSalesAmountMin
    query.styleSalesAmountMax = params.styleSalesAmountMax
    query.priceLevel = params.priceLevel
    query.priceMin = params.priceMin
    query.priceMax = params.priceMax
    query.warningCodes = params.warningCodes
  }
  const qs = toQuery(query)
  return request.getBlob({ url: `/api/vip-price-plan/export/prices${qs ? `?${qs}` : ''}` })
}

/** 重建警示：勾选行（selected + msns）或当前筛选（filtered + 筛选条件） */
export interface VipWarningRecalcParams {
  scope: 'selected' | 'filtered'
  msns?: string[]
  osns?: string[]
  category?: string[]
  warnOnly?: boolean
  online?: 0 | 1
  salesAmountMin?: number
  salesAmountMax?: number
  styleSalesAmountMin?: number
  styleSalesAmountMax?: number
  remark?: string
  priceLevel?: number
  priceMin?: number
  priceMax?: number
  warningCodes?: string[]
}

/** 按当前口径重算并落库警示，返回重算的货号数 */
export function recalcVipWarnings(params: VipWarningRecalcParams) {
  return request.post<number>({
    url: '/api/vip-price-plan/warnings/recalc',
    data: params
  })
}

/** 下载价格体系导入模板 */export function downloadVipPricePlanTemplate() {
  return request.getBlob({ url: '/api/vip-price-plan/template' })
}

/** 提交价格体系导入任务并等待结果 */
export async function importVipPricePlan(file: File, options?: { timeoutMs?: number }) {
  const form = new FormData()
  form.append('file', file, file.name)
  const taskId = await request.post<number>({
    url: '/api/vip-price-plan/prices/import',
    data: form,
    timeout: 120000
  })
  return awaitImportResult<ProductPriceImportResult>(taskId, options)
}

/** 提交平台对标价导入任务并等待结果（level 为该文件对应的价格等级） */
export async function importVipPriceBenchmark(
  file: File,
  level: VipPriceLevel,
  options?: { timeoutMs?: number }
) {
  const form = new FormData()
  form.append('file', file, file.name)
  const taskId = await request.post<number>({
    url: `/api/vip-price-plan/benchmark/import?level=${level}`,
    data: form,
    timeout: 120000
  })
  return awaitImportResult<ProductPriceImportResult>(taskId, options)
}
