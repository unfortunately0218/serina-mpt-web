import request from '@/utils/http'
import type { StorageDownloadFile } from '@/utils/download'
import type { ProductSupplierOption } from '@/api/product'
import type { WarehouseOption } from '@/api/stockout-forecast'

export type { WarehouseOption }

/**
 * 库存查询 API（条码维度）
 *
 * 与断货预估同一套数据口径：销量取聚水潭有效订单窗口，库存按物理仓
 * （主仓 + 进货仓 + 天猫仓 + 云仓全国）汇总；分仓筛选按唯品会货号前缀归类。
 */

export interface InventoryBarcodeSummary {
  totalCount: number
  totalStock: number
  inTransitQty: number
  salesQty: number
  /** 主仓+进货仓+天猫仓+云仓均为 0 的条码数 */
  outOfStockCount: number
}

export interface InventoryBarcodeRow {
  barcode: string
  /** 尺码（product_sku.size） */
  size: string
  /** 颜色（product_sku.color） */
  color?: string
  msn: string
  osn: string
  productName: string
  imageUrl?: string | null
  categoryName: string
  supplier?: string
  supplierCode?: string
  tags?: string[]
  productTags?: string[]
  salesTier?: number
  salesTierName?: string
  salesTierTags?: string[]
  clearancePlanName?: string | null
  exclusivePlatform?: string | null
  reservedPlatforms?: string[]
  warehouse?: string
  warehouseName?: string
  leadTimeDays: number
  mainStock: number
  purchaseStock: number
  tmallStock: number
  boxStock: number
  cloudStock: number
  totalStock: number
  inTransitQty?: number
  salesQty: number
  dailySales: number
  sellableDays: number
  /** 所属货号的建议补货数（参考值） */
  suggestQty?: number
  /** 起订量（product.replenish_moq） */
  replenishMoq?: number
  /** 含税成本，无「查看成本」权限时为空 */
  costPrice?: number | null
  remark?: string
}

export interface InventoryBarcodePage {
  current: number
  size: number
  total: number
  records: InventoryBarcodeRow[]
  summary: InventoryBarcodeSummary
  categories: string[]
  statStart?: string | null
  statEnd?: string | null
  boxImportedAt?: string | null
  cloudImportedAt?: string | null
  warehouse: string
  warehouseName: string
}

export interface InventoryQueryParams {
  pageNum: number
  pageSize: number
  windowDays: number
  /** 商品名称（模糊） */
  keyword?: string
  /** 款号批量搜索：逐项模糊匹配 */
  osn?: string[]
  /** 货号批量搜索：逐项模糊匹配 */
  msn?: string[]
  /** 条码批量搜索：逐项模糊匹配 */
  barcode?: string[]
  category?: string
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
}

/**
 * 库存查询：改为 POST。批量条码/货号放请求体，避免 GET URL 超长（Tomcat 默认 8KB）。
 */
export function pageInventoryQuery(data: InventoryQueryParams) {
  return request.post<InventoryBarcodePage>({
    url: '/api/inventory/query',
    data
  })
}

export function getInventoryQueryWarehouses() {
  return request.get<WarehouseOption[]>({
    url: '/api/inventory/query/warehouses'
  })
}

export function getInventoryQueryFilterOptions() {
  return request.get<{ suppliers: ProductSupplierOption[]; tags: string[] }>({
    url: '/api/inventory/query/filters'
  })
}

/** 导出库存查询明细：筛选 / 排序口径与分页一致，导出全部命中条码 */
export function exportInventoryQuery(data: Omit<InventoryQueryParams, 'pageNum' | 'pageSize'>) {
  return request.post<StorageDownloadFile>({
    url: '/api/inventory/query/export',
    data
  })
}
