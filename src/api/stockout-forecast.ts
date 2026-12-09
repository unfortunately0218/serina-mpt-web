import request from '@/utils/http'
import type { ProductSupplierOption } from '@/api/product'

/**
 * 库存断货预估 API
 *
 * 销量取聚水潭有效订单，库存按物理仓统计：主仓 + 进货仓 + 云仓（默认全国合计）。
 * 分仓筛选按唯品会货号前缀配置归类，仅保留主仓/主仓（线下款）款式。
 * 条码以最长货号前缀归属到货号。
 */

export type StockoutStatus = 'OUT_OF_STOCK' | 'LOW_STOCK' | 'NORMAL'
export type StockoutStatusFilter = StockoutStatus | 'IGNORED'

export interface StockoutForecastSummary {
  totalCount: number
  outOfStockCount: number
  lowStockCount: number
  normalCount: number
  totalStock: number
  salesQty: number
  /** 有库存但销量窗口内无有效订单、已排除的货号数 */
  excludedNoSalesCount: number
  /** 已忽略款式的货号数 */
  ignoredCount: number
}

export interface StockoutPlatformSales {
  /** 聚水潭平台站点，如淘宝天猫、拼多多、京东商城 */
  platform: string
  /** 店铺名称；唯品会、爱库存不区分店铺，为空 */
  shopName?: string
  quantity: number
}

export interface StockoutBarcodeAlert {
  barcode: string
  /** 尺码，为空时用条码代替 */
  size: string
  totalStock: number
  /** 条码补货在途 */
  inTransitQty?: number
  salesQty: number
  dailySales: number
  sellableDays: number
  status: StockoutStatus
  /** 建议补货：覆盖货期销量的库存缺口，款起订量抬升部分按销量占比分摊 */
  suggestQty: number
}

export interface StockoutMsnRow {
  msn: string
  osn: string
  productName: string
  imageUrl?: string | null
  categoryName: string
  /** 商品资料供应商 */
  supplier?: string
  /** 商品资料供应商编码 */
  supplierCode?: string
  /** 与商品列表一致的标签：清仓 / 独占 / 保留 / 销售分层 / 商品标签 */
  tags?: string[]
  /** 商品自定义标签（不含清仓/独占/保留/分层） */
  productTags?: string[]
  /** 销售分层等级：1-6，0 表示未计算 */
  salesTier?: number
  salesTierName?: string
  /** 销售分层附加标签（过季下架款 / 非应季爆款 / 应季款） */
  salesTierTags?: string[]
  /** 所属已推进清仓计划名称 */
  clearancePlanName?: string | null
  exclusivePlatform?: string | null
  reservedPlatforms?: string[]
  /** 唯品会前缀分仓：主仓 / 主仓（线下款） */
  warehouse?: string
  warehouseName?: string
  /** 款维度货期（天） */
  leadTimeDays: number
  mainStock: number
  purchaseStock: number
  /** 箱及仓位-天猫仓净库存（沙芮娜天猫仓主仓） */
  tmallStock: number
  boxStock: number
  cloudStock: number
  totalStock: number
  /** 补货在途（按所选回货时间汇总） */
  inTransitQty?: number
  barcodeCount: number
  outOfStockBarcodeCount: number
  salesQty: number
  /** 当前销量窗口内按平台站点拆分的销量，合计等于 salesQty */
  platformSales?: StockoutPlatformSales[]
  dailySales: number
  sellableDays: number
  /** 条码维度预警：页面按到色展示时生成「XX码已断货 / XX码即将断货」 */
  barcodeAlerts?: StockoutBarcodeAlert[]
  /** 行状态取条码中最严重的一个 */
  status: StockoutStatus
  /** 款号已忽略：不参与断货预警 */
  ignored?: boolean
  /** 货号备注（人工维护，可按备注筛选） */
  remark?: string
  /** 备注有效期，到期后备注自动失效 */
  remarkExpireAt?: string | null
  /** 款维度是否可补货 */
  replenishable?: boolean
  /** 款维度补货起订量 */
  replenishMoq?: number
  /** 建议补货数量（款合计）：按条码可售差值汇总，受起订量与可补约束 */
  suggestQty?: number
  /** 建议补货按尺码拆分（仅含建议数 > 0 的尺码），列表悬浮查看 */
  suggestDetails?: StockoutSuggestDetail[]
  /** 商品库款记录 ID；为空表示该款不在商品库，不能在此页修改补货属性 */
  productId?: number | null
}

export interface StockoutSuggestDetail {
  barcode: string
  /** 尺码，为空时回退展示条码 */
  size?: string
  suggestQty: number
}

export interface StockoutForecastPage {
  current: number
  size: number
  total: number
  records: StockoutMsnRow[]
  summary: StockoutForecastSummary
  categories: string[]
  statStart?: string | null
  statEnd?: string | null
  boxImportedAt?: string | null
  cloudImportedAt?: string | null
  warehouse: string
  warehouseName: string
}

export interface StockoutBarcodeRow {
  barcode: string
  /** 尺码（product_sku.size） */
  size?: string
  mainStock: number
  purchaseStock: number
  tmallStock: number
  boxStock: number
  cloudStock: number
  totalStock: number
  /** 条码补货在途 */
  inTransitQty?: number
  salesQty?: number
  dailySales?: number
  sellableDays?: number
  status: StockoutStatus
  /** 建议补货数量（条码/尺码级） */
  suggestQty?: number
}

export interface StockoutBarcodeView {
  msn: string
  osn: string
  totalStock: number
  /** 补货在途（款合计） */
  inTransitQty?: number
  dailySales: number
  sellableDays: number
  msnStatus: StockoutStatus
  /** 款维度建议补货合计，等于条码建议之和 */
  suggestQty?: number
  /** 款维度是否可补：不可补时建议补货全部为 0 */
  replenishable?: boolean
  /** 款维度起订量 */
  replenishMoq?: number
  barcodes: StockoutBarcodeRow[]
}

export interface WarehouseOption {
  code: string
  name: string
  type: 'ALL' | 'VIP'
}

export interface StockoutForecastParams {
  pageNum: number
  pageSize: number
  windowDays: number
  /** 商品名称（模糊） */
  keyword?: string
  /** 款号批量搜索：逐项模糊匹配 */
  osn?: string[]
  /** 货号批量搜索：逐项模糊匹配 */
  msn?: string[]
  category?: string
  status?: StockoutStatusFilter
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  warehouse?: string
  /** 备注模糊筛选 */
  remark?: string
  /** 供应商（多值精确，NONE 表示未设置） */
  supplier?: string[]
  /** 供应商编码（多值精确） */
  supplierCode?: string[]
  /** 销售分层（多值取并集）：1-6 等级、0 未计算、附加分层标签 */
  salesTier?: string[]
  /** 清仓款：true 仅清仓，false 非清仓 */
  clearance?: boolean
  /** 商品自定义标签（多选，需同时包含全部所选标签） */
  tags?: string[]
  /** 回货时间筛选：仅统计所选回货日期的在途数量，空为全部 */
  arrival?: string[]
}

export interface StockBranchRow {
  branchName: string
  stock: number
}

export interface StockSupplierRow {
  supplierName: string
  stock: number
  msnCount: number
}

export interface StockoutDashboard {
  totalStock: number
  mainStock: number
  purchaseStock: number
  tmallStock: number
  cloudStock: number
  totalMsnCount: number
  outOfStockCount: number
  lowStockCount: number
  normalCount: number
  excludedNoSalesCount: number
  statStart?: string | null
  statEnd?: string | null
  boxImportedAt?: string | null
  cloudImportedAt?: string | null
  composition: StockBranchRow[]
  /** 唯品会前缀分仓（主仓 / 主仓（线下款））库存分布 */
  vipBranches: StockBranchRow[]
  /** 供应商维度库存，按库存降序，未维护供应商归入「未设置供应商」 */
  supplierStocks: StockSupplierRow[]
  cloudBranches: StockBranchRow[]
  topRisk: StockoutMsnRow[]
}

export function pageStockoutForecast(params: StockoutForecastParams) {
  return request.get<StockoutForecastPage>({
    url: '/api/inventory/stockout-forecast',
    params
  })
}

export function getStockoutWarehouses() {
  return request.get<WarehouseOption[]>({
    url: '/api/inventory/stockout-forecast/warehouses'
  })
}

/** 供应商 / 商品标签筛选选项 */
export function getStockoutFilterOptions() {
  return request.get<{ suppliers: ProductSupplierOption[]; tags: string[] }>({
    url: '/api/inventory/stockout-forecast/filters'
  })
}

export function setStockoutIgnored(osns: string[], ignored: boolean) {
  return request.post<number>({
    url: '/api/inventory/stockout-forecast/ignore',
    data: { osns, ignored }
  })
}

/** 保存货号备注：传空字符串即清空；expireAt 为 yyyy-MM-dd，缺省按 15 天后过期 */
export function setStockoutRemark(msn: string, remark: string, expireAt?: string) {
  return request.post<number>({
    url: '/api/inventory/stockout-forecast/remark',
    data: { msn, remark, expireAt }
  })
}

/** 修改款维度补货属性（货期 / 是否可补），仅传需要改的字段 */
export function updateStockoutReplenish(data: {
  osn: string
  leadTimeDays?: number
  replenishable?: boolean
}) {
  return request.post<number>({
    url: '/api/inventory/stockout-forecast/replenish',
    data
  })
}

export function getStockoutBarcodes(params: {
  msn: string
  windowDays: number
  warehouse?: string
  arrival?: string[]
}) {
  return request.get<StockoutBarcodeView>({
    url: '/api/inventory/stockout-forecast/barcodes',
    params
  })
}

export function getStockoutDashboard() {
  return request.get<StockoutDashboard>({
    url: '/api/inventory/stockout-forecast/dashboard'
  })
}

/** 库存看板「未设置供应商」货号明细 */
export function getDashboardUnsetSuppliers() {
  return request.get<StockoutMsnRow[]>({
    url: '/api/inventory/stockout-forecast/dashboard/unset-suppliers'
  })
}

/** 导出断货预估明细：只含已断货 / 即将断货，可售正常与已忽略款式不导出；批量款号/货号走 POST body */
export function exportStockoutForecast(params: Omit<StockoutForecastParams, 'pageNum' | 'pageSize'>) {
  return request.postBlob({
    url: '/api/inventory/stockout-forecast/export',
    data: params
  })
}

/** 回货时间筛选项（来自金山文档导入的补货在途） */
export function getInTransitArrivals() {
  return request.get<{ date: string; qty: number; barcodeCount: number }[]>({
    url: '/api/inventory/stockout-forecast/in-transit/arrivals'
  })
}

/** 补货在途明细（数据库原始行，可人工维护；按回货日期升序，最多 1000 行） */
export interface InTransitRow {
  barcode: string
  expectedDate: string
  qty: number
  importedBy?: string | null
  importedAt?: string | null
}

/** msn 用于货号级维护：只返回该货号下条码的在途记录 */
export function getInTransitRows(params: { keyword?: string; arrival?: string[]; msn?: string }) {
  return request.get<InTransitRow[]>({
    url: '/api/inventory/stockout-forecast/in-transit',
    params
  })
}

/** 人工维护补货在途：qty 为 0 表示删除该条码在该回货日期的记录 */
export function saveInTransitRow(data: { barcode: string; expectedDate: string; qty: number }) {
  return request.post<boolean>({
    url: '/api/inventory/stockout-forecast/in-transit',
    data
  })
}
