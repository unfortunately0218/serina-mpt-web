import request from '@/utils/http'

/**
 * 罗盘「货号粒度销售明细」API
 *
 * 与后端 /api/compass/sales 对齐（需登录 + 签名 + ROLE_ADMIN，http 已处理签名）。
 */

/** mybatis-plus 分页结构 */
export interface MybatisPage<T> {
  records: T[]
  total: number
  current: number
  size: number
  pages: number
}

/** 罗盘货号粒度销售明细行 */
export interface CompassSkuSales {
  id?: number
  statDate: string
  productId: string
  productName: string
  msn: string
  osn: string
  spuId?: string | null
  imageUrl?: string | null
  goodsType?: string | null
  /** 商品状态（默认为上架） */
  productStatus?: string
  categoryId?: string | null
  categoryName?: string | null
  brandSn?: string | null
  brandName?: string | null
  detailUv: number
  exposureUv: number
  favoriteCount: number
  cartUv: number
  interestCount: number
  salesAmount: number
  salesQty: number
  /** 拒退数量（罗盘导出字段） */
  rejectQty: number
  /** 拒退金额（罗盘导出字段） */
  rejectAmount: number
  customerCount: number
  brandNewCustomerCount: number
  onSaleStock: number
  productLink?: string | null
  batchNo: string
  importedAt?: string
  importedBy?: string
  /** 首次上架时间（罗盘导出字段，缺失时回退最早统计日期） */
  firstListedDate?: string | null
}

/** 分页查询参数 */
export interface SalesPageParams {
  pageNum: number
  pageSize: number
  startDate?: string
  endDate?: string
  msn?: string
  osn?: string
}

/** 导入结果 */
export interface CompassImportResult {
  success: boolean
  message: string
  batchNo: string
  totalRows: number
  inserted: number
  updated: number
  skipped: number
  errors: string[]
}

/** 罗盘导入任务状态 */
export type CompassTaskStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'

/** 罗盘导入任务（import_task 中 taskType=COMPASS 的行） */
export interface CompassImportTask {
  id: number
  taskType: 'COMPASS'
  status: CompassTaskStatus
  storageKey?: string | null
  fileName: string
  /** CompassImportResult 的 JSON 字符串，使用前需 JSON.parse 并容错 */
  resultJson?: string | null
  errorMessage?: string | null
  createdBy?: string | null
  createTime?: string | null
}

/**
 * 分片上传完成后，按存储 key 导入 Excel（同步旧接口，前端改走任务接口，此处保留）
 */
export function importSalesByKey(key: string) {
  return request.post<CompassImportResult>({
    url: `/api/compass/sales/import/key?key=${encodeURIComponent(key)}`
  })
}

/**
 * 提交罗盘导入任务（分片上传拿到 key 后调用），返回 taskId
 */
export function submitCompassImportTask(key: string, fileName?: string) {
  const q = `key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName || '')}`
  return request.post<number>({
    url: `/api/compass/sales/import/task?${q}`
  })
}

/**
 * 查询单个罗盘导入任务
 */
export function getCompassTask(id: number) {
  return request.get<CompassImportTask>({
    url: `/api/compass/sales/task/${id}`
  })
}

/**
 * 最近罗盘导入任务列表（仅 COMPASS）
 */
export function listCompassTasks(limit = 20) {
  return request.get<CompassImportTask[]>({
    url: '/api/compass/sales/tasks',
    params: { limit }
  })
}

/**
 * 分页查询罗盘货号粒度销售明细
 */
export function salesPage(params: SalesPageParams) {
  return request.get<MybatisPage<CompassSkuSales>>({
    url: '/api/compass/sales/page',
    params
  })
}

// ==================== 款号前缀分仓配置 ====================

export interface WarehousePrefixConfig {
  id?: number
  prefix: string
  warehouseName: string
  remark: string
  createTime?: string
  updateTime?: string
}

export function fetchWarehousePrefixList(params: {
  pageNum: number
  pageSize: number
  keyword?: string
}) {
  return request.get<MybatisPage<WarehousePrefixConfig>>({
    url: '/api/compass/warehouse-prefix/list',
    params
  })
}

export function fetchWarehousePrefixAll() {
  return request.get<WarehousePrefixConfig[]>({
    url: '/api/compass/warehouse-prefix/all'
  })
}

export function fetchAvailablePrefixes(prefixLength = 2) {
  return request.get<string[]>({
    url: '/api/compass/warehouse-prefix/available-prefixes',
    params: { prefixLength }
  })
}

export function addWarehousePrefix(data: WarehousePrefixConfig) {
  return request.post<{ id: number }>({
    url: '/api/compass/warehouse-prefix',
    data
  })
}

export function updateWarehousePrefix(data: WarehousePrefixConfig) {
  return request.put<null>({
    url: '/api/compass/warehouse-prefix',
    data
  })
}

export function deleteWarehousePrefix(id: number) {
  return request.del<null>({
    url: `/api/compass/warehouse-prefix/${id}`
  })
}

/** 仓库维度配置：一个仓库可绑定多个款号前缀 */
export interface WarehousePrefixGroup {
  warehouseName: string
  prefixes: string[]
  remark: string
  /** 主仓为内置仓库，不可新增/删除 */
  builtin: boolean
  updateTime?: string | null
}

export interface WarehousePrefixGroupPayload {
  /** 为空表示新增；编辑时传原仓库名 */
  originalName?: string
  warehouseName: string
  prefixes: string[]
  remark: string
}

export function fetchWarehousePrefixGroups(keyword?: string) {
  return request.get<WarehousePrefixGroup[]>({
    url: '/api/compass/warehouse-prefix/groups',
    params: { keyword }
  })
}

export function saveWarehousePrefixGroup(data: WarehousePrefixGroupPayload) {
  return request.post<null>({
    url: '/api/compass/warehouse-prefix/groups',
    data
  })
}

export function deleteWarehousePrefixGroup(warehouseName: string) {
  return request.del<null>({
    url: '/api/compass/warehouse-prefix/groups',
    params: { warehouseName }
  })
}
