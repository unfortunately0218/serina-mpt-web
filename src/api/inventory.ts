import request from '@/utils/http'

/**
 * 箱及仓位库存 API
 *
 * 与后端 /api/warehouse/box-stock 对齐（需登录 + 签名 + ROLE_ADMIN）。
 * 导入采用「分片上传 -> 提交任务 -> 轮询结果」，避免大文件同步请求超时。
 */

/** mybatis-plus 分页结构 */
export interface BoxStockPage<T> {
  records: T[]
  total: number
  current: number
  size: number
  pages: number
}

/** 箱及仓位库存行 */
export interface BoxStockItem {
  id?: number
  stockType: string
  boxNo?: string | null
  productCode: string
  nationalCode?: string | null
  styleCode?: string | null
  supplierStyleNo?: string | null
  supplierProductCode?: string | null
  productName: string
  productTag?: string | null
  colorSpec?: string | null
  quantity: number
  totalVolume?: number | null
  reservedQty: number
  standardBoxQty?: number | null
  location?: string | null
  locationGroup?: string | null
  warehouseName: string
  sourceCreatedAt?: string | null
  sourceCreator?: string | null
  sourceModifiedAt?: string | null
  boundOutboundNo?: string | null
  unitPrice?: number | null
  amount?: number | null
  supplierName?: string | null
  systemBoxNo: string
  batchNo?: string
  importedAt?: string
  importedBy?: string
}

/** 分页查询参数 */
export interface BoxStockPageParams {
  pageNum: number
  pageSize: number
  keyword?: string
  stockType?: string
  location?: string
  warehouseName?: string
}

/** 导入结果 */
export interface BoxStockImportResult {
  success: boolean
  message: string
  batchNo: string
  totalRows: number
  imported: number
  skipped: number
  errors: string[]
}

/** 导入任务状态 */
export type BoxStockTaskStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'

/** 导入任务（import_task 中 taskType=BOX_STOCK 的行） */
export interface BoxStockImportTask {
  id: number
  taskType: 'BOX_STOCK'
  status: BoxStockTaskStatus
  storageKey?: string | null
  fileName: string
  /** BoxStockImportResult 的 JSON 字符串，使用前需 JSON.parse 并容错 */
  resultJson?: string | null
  errorMessage?: string | null
  createdBy?: string | null
  createTime?: string | null
  /** 实时进度 0-100（后端内存态，服务重启后可能缺失） */
  progress?: number
  /** 当前阶段描述，如「正在校验数据（40000/42225）」 */
  progressMessage?: string
}

/** 分页查询箱及仓位库存 */
export function boxStockPage(params: BoxStockPageParams) {
  return request.get<BoxStockPage<BoxStockItem>>({
    url: '/api/warehouse/box-stock/page',
    params
  })
}

/** 仓库下拉选项（当前库存表中实际存在的仓库名） */
export function boxStockWarehouses() {
  return request.get<string[]>({
    url: '/api/warehouse/box-stock/warehouses'
  })
}

/** 提交导入任务（分片上传拿到 key 后调用），返回 taskId */
export function submitBoxStockImportTask(
  key: string,
  fileName?: string,
  mode: 'CLEAR' | 'UPDATE' = 'CLEAR'
) {
  const q = `key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName || '')}&mode=${mode}`
  return request.post<number>({
    url: `/api/warehouse/box-stock/import/task?${q}`
  })
}

/** 查询导入任务状态 */
export function getBoxStockTask(id: number) {
  return request.get<BoxStockImportTask>({
    url: `/api/warehouse/box-stock/task/${id}`
  })
}

/** 最近箱及仓位库存导入任务（含实时进度） */
export function listBoxStockTasks(limit = 20) {
  return request.get<BoxStockImportTask[]>({
    url: '/api/warehouse/box-stock/tasks',
    params: { limit }
  })
}

// ==================== 云仓库存 ====================

/** 云仓库存行 */
export interface CloudStockItem {
  id?: number
  barcode: string
  productName: string
  brandName?: string | null
  branchName: string
  /** 剩余可售库存（-1 为来源系统特殊值，按原值保留） */
  availableStock: number
  southReturnStock: number
  eastReturnStock: number
  batchNo?: string
  importedAt?: string
  importedBy?: string
}

/** 云仓库存分页查询参数 */
export interface CloudStockPageParams {
  pageNum: number
  pageSize: number
  keyword?: string
  brandName?: string
  branchName?: string
  onlyInStock?: boolean
}

/** 云仓库存导入结果 */
export interface CloudStockImportResult {
  success: boolean
  message: string
  batchNo: string
  totalRows: number
  imported: number
  skipped: number
  errors: string[]
}

/** 云仓库存导入任务状态 */
export type CloudStockTaskStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'

/** 云仓库存导入任务 */
export interface CloudStockImportTask {
  id: number
  taskType: 'CLOUD_STOCK'
  status: CloudStockTaskStatus
  storageKey?: string | null
  fileName: string
  resultJson?: string | null
  errorMessage?: string | null
  createdBy?: string | null
  createTime?: string | null
  /** 实时进度 0-100（后端内存态，服务重启后可能缺失） */
  progress?: number
  /** 当前阶段描述，如「正在校验数据（40000/42225）」 */
  progressMessage?: string
}

/** 分页查询云仓库存 */
export function cloudStockPage(params: CloudStockPageParams) {
  return request.get<BoxStockPage<CloudStockItem>>({
    url: '/api/warehouse/cloud-stock/page',
    params
  })
}

/** 提交云仓库存导入任务（zip 或 xlsx 分片上传后调用），返回 taskId */
export function submitCloudStockImportTask(
  key: string,
  fileName?: string,
  mode: 'CLEAR' | 'UPDATE' = 'CLEAR'
) {
  const q = `key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName || '')}&mode=${mode}`
  return request.post<number>({
    url: `/api/warehouse/cloud-stock/import/task?${q}`
  })
}

/** 查询云仓库存导入任务状态 */
export function getCloudStockTask(id: number) {
  return request.get<CloudStockImportTask>({
    url: `/api/warehouse/cloud-stock/task/${id}`
  })
}

/** 最近云仓库存导入任务（含实时进度） */
export function listCloudStockTasks(limit = 20) {
  return request.get<CloudStockImportTask[]>({
    url: '/api/warehouse/cloud-stock/tasks',
    params: { limit }
  })
}
