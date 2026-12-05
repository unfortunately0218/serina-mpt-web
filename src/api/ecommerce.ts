import request, { preflightRefreshToken } from '@/utils/http'
import { awaitImportResult } from '@/utils/import-task'

/**
 * 电商日销数据 API（天猫 / 拼多多）
 *
 * 导入以业务唯一键 upsert：天猫 = 统计日期 + 店铺名称，拼多多 = 数据日期。
 */

export interface DailyPage<T> {
  records: T[]
  total: number
  current: number
  size: number
  pages: number
}

export interface DailyImportResult {
  success: boolean
  message: string
  totalRows: number
  inserted: number
  updated: number
  skipped: number
  errors: string[]
}

export interface TmallDailyRow {
  id: number
  statDate: string
  storeName: string
  createdAt?: string
  updatedAt?: string
  [key: string]: number | string | null | undefined
}

export interface PddDailyRow {
  id: number
  statDate: string
  createdAt?: string
  updatedAt?: string
  [key: string]: number | string | null | undefined
}

export interface DailyPageParams {
  pageNum: number
  pageSize: number
  startDate?: string
  endDate?: string
}

export interface TmallPageParams extends DailyPageParams {
  storeName?: string
}

export function tmallDailyPage(params: TmallPageParams) {
  return request.get<DailyPage<TmallDailyRow>>({
    url: '/api/ecommerce/tmall-daily/page',
    params
  })
}

export function createTmallDaily(data: Record<string, unknown>) {
  return request.post<TmallDailyRow>({
    url: '/api/ecommerce/tmall-daily',
    data
  })
}

export function updateTmallDaily(id: number, data: Record<string, unknown>) {
  return request.put<TmallDailyRow>({
    url: `/api/ecommerce/tmall-daily/${id}`,
    data
  })
}

/** 导入天猫日销：提交异步任务后轮询，返回与原同步接口一致的导入结果 */
export async function importTmallDaily(file: File) {
  const form = new FormData()
  form.append('file', file, file.name)
  const taskId = await request.post<number>({
    url: '/api/ecommerce/tmall-daily/import',
    data: form,
    timeout: 120000
  })
  return awaitImportResult<DailyImportResult>(taskId)
}

export function pddDailyPage(params: DailyPageParams) {
  return request.get<DailyPage<PddDailyRow>>({
    url: '/api/ecommerce/pdd-daily/page',
    params
  })
}

export function createPddDaily(data: Record<string, unknown>) {
  return request.post<PddDailyRow>({
    url: '/api/ecommerce/pdd-daily',
    data
  })
}

export function updatePddDaily(id: number, data: Record<string, unknown>) {
  return request.put<PddDailyRow>({
    url: `/api/ecommerce/pdd-daily/${id}`,
    data
  })
}

/** 导入拼多多日销：提交异步任务后轮询 */
export async function importPddDaily(file: File) {
  const form = new FormData()
  form.append('file', file, file.name)
  const taskId = await request.post<number>({
    url: '/api/ecommerce/pdd-daily/import',
    data: form,
    timeout: 120000
  })
  return awaitImportResult<DailyImportResult>(taskId)
}

/** 平台销售对比时间轴 */
export type PlatformCode = 'vip' | 'tmall' | 'pdd' | 'aikucun'

export interface PlatformTimelinePoint {
  statDate: string
  exposureUv: number
  detailUv: number
  salesAmount: number
  salesQty: number
  customerCount: number
  conversionRate: number
}

export interface PlatformTimelineSeries {
  key: string
  platform: PlatformCode
  shop: string
  current: PlatformTimelinePoint[]
  lastYear: PlatformTimelinePoint[]
}

export interface PlatformTimelineOption {
  key: string
  platform: PlatformCode
  shop: string
}

export interface PlatformTimelineResponse {
  startDate: string | null
  endDate: string | null
  lastYearStartDate: string | null
  lastYearEndDate: string | null
  earliestDate: string | null
  days: number
  dates: string[]
  options: PlatformTimelineOption[]
  series: PlatformTimelineSeries[]
}

export interface PlatformTimelineParams {
  days?: number
  startDate?: string
  endDate?: string
  platforms?: string[]
  shops?: string[]
}

export function fetchPlatformTimeline(params: PlatformTimelineParams) {
  return request.get<PlatformTimelineResponse>({
    url: '/api/ecommerce/platform-timeline',
    params: {
      days: params.days,
      startDate: params.startDate,
      endDate: params.endDate,
      platforms: params.platforms?.length ? params.platforms.join(',') : undefined,
      shops: params.shops?.length ? params.shops.join(',') : undefined
    },
    showErrorMessage: false
  })
}

/** 店铺编辑：内置店铺由平台数据派生，自定义店铺可增删改 */
export interface EcommerceShopOption {
  /** 唯一键，格式 平台|代号 */
  shopKey: string
  /** vip / tmall / pdd / aikucun / douyin 等 */
  platform: string
  shopName: string
  shopCode: string
  builtin: boolean
  customId?: number | null
  /** 报表排序值，越小越靠前；null 表示未设置 */
  sortOrder?: number | null
}

export interface EcommerceShopSaveParams {
  platform: string
  shopName: string
  shopCode: string
  sortOrder?: number | null
}

export function fetchEcommerceShops() {
  return request.get<EcommerceShopOption[]>({ url: '/api/ecommerce/shops' })
}

export function createEcommerceShop(data: EcommerceShopSaveParams) {
  return request.post<EcommerceShopOption>({ url: '/api/ecommerce/shops', data })
}

export function updateEcommerceShop(id: number, data: EcommerceShopSaveParams) {
  return request.put<EcommerceShopOption>({ url: `/api/ecommerce/shops/${id}`, data })
}

export function deleteEcommerceShop(id: number) {
  return request.del<null>({ url: `/api/ecommerce/shops/${id}` })
}

/** 编辑内置店铺代号（内置店铺不可增删，仅代号可改） */
export function updateBuiltinShopCode(data: {
  shopKey: string
  shopCode: string
  sortOrder?: number | null
}) {
  return request.put<EcommerceShopOption>({ url: '/api/ecommerce/shops/builtin-code', data })
}

/** 其他平台（自定义）店铺日销 */
export interface ShopDailyRow {
  id: number
  shopKey: string
  statDate: string
  salesQty: number | null
  salesAmount: number | null
  customerCount: number | null
  createdAt?: string
  updatedAt?: string
}

export interface ShopDailyPageParams {
  pageNum: number
  pageSize: number
  startDate?: string
  endDate?: string
  shopKey?: string
}

export function shopDailyPage(params: ShopDailyPageParams) {
  return request.get<DailyPage<ShopDailyRow>>({
    url: '/api/ecommerce/shop-daily/page',
    params
  })
}

export function createShopDaily(data: Record<string, unknown>) {
  return request.post<ShopDailyRow>({ url: '/api/ecommerce/shop-daily', data })
}

export function updateShopDaily(id: number, data: Record<string, unknown>) {
  return request.put<ShopDailyRow>({ url: `/api/ecommerce/shop-daily/${id}`, data })
}

export function deleteShopDaily(id: number) {
  return request.del<null>({ url: `/api/ecommerce/shop-daily/${id}` })
}

/** 日报表快捷编辑：单店铺单日销售额（按平台写入天猫 / 拼多多 / 自定义店铺日销） */
export function quickSaveDailyReport(data: {
  shopKey: string
  statDate: string
  salesAmount: number | null
}) {
  return request.post<null>({ url: '/api/ecommerce/daily-report/quick-save', data })
}

/** 导入店铺日销：按「店铺 + 统计日期」upsert */
export async function importShopDaily(file: File) {
  const form = new FormData()
  form.append('file', file, file.name)
  await preflightRefreshToken()
  const taskId = await request.post<number>({
    url: '/api/ecommerce/shop-daily/import',
    data: form,
    timeout: 120000
  })
  return awaitImportResult<DailyImportResult>(taskId)
}

/** 下载店铺日销导入模板（预置全部店铺代号） */
export function downloadShopDailyTemplate() {
  return request.getBlob({ url: '/api/ecommerce/shop-daily/template' })
}

/** 电商日报表 */
export interface DailyReportShop {
  shopKey: string
  platform: string
  shopName: string
  shopCode: string
  /** 是否允许双击编辑日销（唯品会为 false） */
  editable: boolean
  daySales: number
  monthSales: number
  yearSales: number
  monthTarget: number | null
  monthRate: number | null
  yearTarget: number | null
  yearRate: number | null
  lastWeekSales: number
  lastWeekRate: number | null
  lastYearSales: number
  lastYearRate: number | null
}

export interface DailyReportGroup {
  key: 'self' | 'partner' | string
  name: string
  daySales: number
  monthSales: number
  shops: DailyReportShop[]
}

export interface DailyReportTotal {
  daySales: number
  monthSales: number
  yearSales: number
  monthTarget: number | null
  monthRate: number | null
  yearTarget: number | null
  yearRate: number | null
  lastWeekSales: number
  lastWeekRate: number | null
  lastYearSales: number
  lastYearRate: number | null
}

export interface DailyReportResponse {
  reportDate: string
  lastWeekDate: string
  lastYearDate: string
  monthEnd: string
  monthProgress: number
  yearProgress: number
  groups: DailyReportGroup[]
  total: DailyReportTotal
}

export function fetchDailyReport(date: string) {
  return request.get<DailyReportResponse>({
    url: '/api/ecommerce/daily-report',
    params: { date }
  })
}

/** 店铺月度目标 */
export interface ShopTargetRow {
  shopKey: string
  platform: string
  shopName: string
  shopCode: string
  builtin: boolean
  targetId?: number | null
  targetAmount?: number | null
}

export interface ShopTargetItem {
  shopKey: string
  targetAmount?: number | null
}

export function fetchShopTargets(month: string) {
  return request.get<ShopTargetRow[]>({
    url: '/api/ecommerce/shop-targets',
    params: { month }
  })
}

export function saveShopTargets(month: string, items: ShopTargetItem[]) {
  return request.post<null>({
    url: '/api/ecommerce/shop-targets',
    data: { month, items }
  })
}

/** 日报表快捷编辑：单店铺单月销售额目标（保留已有销售量目标） */
export function quickSaveShopTarget(data: {
  shopKey: string
  month: string
  targetAmount: number | null
}) {
  return request.post<null>({ url: '/api/ecommerce/shop-targets/quick-save', data })
}

/** 下载店铺月度目标导入模板（预置全部店铺代号与目标月份） */
export function downloadShopTargetTemplate(month: string) {
  return request.getBlob({ url: '/api/ecommerce/shop-targets/template', params: { month } })
}

/** 导入店铺月度目标：按「店铺代号 + 目标月份」upsert */
export async function importShopTargets(file: File) {
  const form = new FormData()
  form.append('file', file, file.name)
  await preflightRefreshToken()
  const taskId = await request.post<number>({
    url: '/api/ecommerce/shop-targets/import',
    data: form,
    timeout: 120000
  })
  return awaitImportResult<DailyImportResult>(taskId)
}

/** 店铺年度目标：按年返回全部店铺及目标 */
export function fetchShopYearTargets(year: string) {
  return request.get<ShopTargetRow[]>({
    url: '/api/ecommerce/shop-year-targets',
    params: { year }
  })
}

export function saveShopYearTargets(year: string, items: ShopTargetItem[]) {
  return request.post<null>({
    url: '/api/ecommerce/shop-year-targets',
    data: { year: Number(year), items }
  })
}

/** 下载店铺年度目标导入模板（预置全部店铺代号与目标年份） */
export function downloadShopYearTargetTemplate(year: string) {
  return request.getBlob({ url: '/api/ecommerce/shop-year-targets/template', params: { year } })
}

/** 导入店铺年度目标：按「店铺代号 + 目标年份」upsert */
export async function importShopYearTargets(file: File) {
  const form = new FormData()
  form.append('file', file, file.name)
  await preflightRefreshToken()
  const taskId = await request.post<number>({
    url: '/api/ecommerce/shop-year-targets/import',
    data: form,
    timeout: 120000
  })
  return awaitImportResult<DailyImportResult>(taskId)
}

/** 唯品会站外销售：按日汇总行 */
export interface VipExternalDailyRow {
  statDate: string
  salesAmount: number
  salesQty: number
  customerCount: number
  activeMsns: number
  netSalesAmount?: number
  returnQty?: number
  rejectQty?: number
}

export interface VipExternalChannelRow {
  channelName: string
  salesAmount: number
  salesQty: number
  customerCount: number
  activeMsns: number
}

export interface VipExternalChannelDailyRow {
  channelName: string
  statDate: string
  salesAmount: number
  salesQty: number
}

export interface VipExternalMsnRow {
  msn: string
  productName?: string | null
  categoryName?: string | null
  productLink?: string | null
  salesAmount: number
  salesQty: number
  customerCount: number
}

export interface VipExternalCategoryRow {
  categoryName: string
  salesAmount: number
  salesQty: number
  activeMsns: number
}

export interface VipExternalOverview {
  startDate?: string
  endDate?: string
  importedAt?: string
  totalAmount: number
  totalQty: number
  totalCustomers: number
  channels: VipExternalChannelRow[]
  daily: VipExternalDailyRow[]
  topMsns?: VipExternalMsnRow[]
  categories?: VipExternalCategoryRow[]
}

/** 查询站外销售区间汇总 */
export function fetchVipExternalOverview(startDate: string, endDate: string, topLimit = 20) {
  return request.get<VipExternalOverview>({
    url: '/api/ecommerce/vip-external-sales/overview',
    params: { startDate, endDate, topLimit }
  })
}

/** 渠道按日销售趋势 */
export function fetchVipExternalChannelDaily(startDate: string, endDate: string) {
  return request.get<VipExternalChannelDailyRow[]>({
    url: '/api/ecommerce/vip-external-sales/channel-daily',
    params: { startDate, endDate }
  })
}

/** 站外销售明细行（第三方货号粒度） */
export interface VipExternalSalesDetailRow {
  id: number
  statDate: string
  channelName: string
  productId: string
  msn: string
  productName?: string
  categoryName?: string
  salesAmount: number
  salesQty: number
  customerCount: number
  netSalesAmount: number
  netSalesQty: number
  returnQty: number
  rejectQty: number
  rejectReturnQty: number
  returnAmount: number
  rejectAmount: number
  rejectReturnAmount: number
  returnRate?: number
  rejectRate?: number
  rejectReturnRate?: number
  productLink?: string
  importedAt?: string
}

export interface VipExternalSalesPageParams {
  pageNum: number
  pageSize: number
  startDate?: string
  endDate?: string
  channelName?: string
  keyword?: string
}

/** 分页查询站外销售明细 */
export function fetchVipExternalSalesPage(params: VipExternalSalesPageParams) {
  return request.get<DailyPage<VipExternalSalesDetailRow>>({
    url: '/api/ecommerce/vip-external-sales/page',
    params
  })
}

/** 站外销售明细的可筛选渠道 */
export function fetchVipExternalSalesChannels() {
  return request.get<string[]>({
    url: '/api/ecommerce/vip-external-sales/channels'
  })
}

/** 导入唯品会站外销售明细（第三方货号粒度 Excel） */
export async function importVipExternalSales(file: File) {
  const form = new FormData()
  form.append('file', file, file.name)
  await preflightRefreshToken()
  const taskId = await request.post<number>({
    url: '/api/ecommerce/vip-external-sales/import',
    data: form,
    timeout: 120000
  })
  return awaitImportResult<DailyImportResult>(taskId)
}
