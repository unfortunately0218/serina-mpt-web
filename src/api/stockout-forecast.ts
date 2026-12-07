import request from '@/utils/http'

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

export interface StockoutMsnRow {
  msn: string
  osn: string
  productName: string
  imageUrl?: string | null
  categoryName: string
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
  barcodeCount: number
  outOfStockBarcodeCount: number
  salesQty: number
  /** 当前销量窗口内按平台站点拆分的销量，合计等于 salesQty */
  platformSales?: StockoutPlatformSales[]
  dailySales: number
  sellableDays: number
  status: StockoutStatus
  /** 款号已忽略：不参与断货预警 */
  ignored?: boolean
  /** 货号备注（人工维护，可按备注筛选） */
  remark?: string
  /** 款维度是否可补货 */
  replenishable?: boolean
  /** 款维度补货起订量 */
  replenishMoq?: number
  /** 商品库款记录 ID；为空表示该款不在商品库，不能在此页修改补货属性 */
  productId?: number | null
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
  mainStock: number
  purchaseStock: number
  tmallStock: number
  boxStock: number
  cloudStock: number
  totalStock: number
  status: StockoutStatus
}

export interface StockoutBarcodeView {
  msn: string
  osn: string
  totalStock: number
  dailySales: number
  sellableDays: number
  msnStatus: StockoutStatus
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
}

export interface StockBranchRow {
  branchName: string
  stock: number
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

export function setStockoutIgnored(osns: string[], ignored: boolean) {
  return request.post<number>({
    url: '/api/inventory/stockout-forecast/ignore',
    data: { osns, ignored }
  })
}

/** 保存货号备注：传空字符串即清空 */
export function setStockoutRemark(msn: string, remark: string) {
  return request.post<number>({
    url: '/api/inventory/stockout-forecast/remark',
    data: { msn, remark }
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

/** 导出断货预估明细：只含已断货 / 即将断货，可售正常与已忽略款式不导出 */
export function exportStockoutForecast(params: Omit<StockoutForecastParams, 'pageNum' | 'pageSize'>) {
  return request.getBlob({
    url: '/api/inventory/stockout-forecast/export',
    params
  })
}
