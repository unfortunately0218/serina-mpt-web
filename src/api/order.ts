import request from '@/utils/http'

/**
 * 订单管理 API
 *
 * 管理端接口均需 ROLE_ADMIN，与后端 /api/admin/order 对齐。
 */

// ====================== 类型定义 ======================

/** mybatis-plus 分页结构 */
export interface MybatisPage<T> {
  records: T[]
  total: number
  current: number
  size: number
  pages: number
}

/** 订单状态：10 待支付 / 20 待发货 / 30 待收货 / 40 已完成 / 50 已取消 / 60 已关闭 */
export type OrderStatus = 10 | 20 | 30 | 40 | 50 | 60

/** 支付渠道：alipay / wechat / mock */
export type PayChannel = 'alipay' | 'wechat' | 'mock'

/** 订单主表行 */
export interface OrderEntity {
  orderNo: string
  buyerUserId?: number
  buyerUsername?: string
  receiverName?: string
  receiverPhone?: string
  receiverAddress?: string
  totalAmount: number
  freight: number
  payAmount: number
  status: OrderStatus
  payChannel?: PayChannel | string
  payTransactionNo?: string
  payTime?: string
  shipCompany?: string
  shipTrackingNo?: string
  shipTime?: string
  confirmTime?: string
  cancelTime?: string
  cancelReason?: string
  closeTime?: string
  closeReason?: string
  remark?: string
  createTime?: string
}

/** 订单明细 SKU 快照行 */
export interface OrderItem {
  skuId?: number
  productId?: number
  osn?: string
  msn?: string
  barcode?: string
  color?: string
  size?: string
  productName?: string
  productImage?: string
  unitPrice: number
  quantity: number
  subtotal: number
}

/** 订单状态流转日志 */
export interface OrderLog {
  action?: string
  fromStatus?: OrderStatus | number
  toStatus?: OrderStatus | number
  operator?: string
  detail?: string
  createTime?: string
}

/** 订单详情 = 订单字段 + items + logs */
export interface OrderDetailVO extends OrderEntity {
  items: OrderItem[]
  logs: OrderLog[]
}

/** 订单分页搜索参数 */
export interface OrderPageParams {
  pageNum?: number
  pageSize?: number
  orderNo?: string
  status?: OrderStatus | number | '' | null
  buyerUsername?: string
  payChannel?: string
  startTime?: string
  endTime?: string
}

/** 发货 DTO */
export interface OrderShipDTO {
  shipCompany: string
  shipTrackingNo: string
}

/** 关闭订单 DTO */
export interface OrderCloseDTO {
  closeReason: string
}

/** 备注 DTO */
export interface OrderRemarkDTO {
  remark: string
}

/** 订单超时配置 */
export interface OrderConfig {
  /** 订单超时时长（分钟） */
  orderTimeoutMinutes?: number
  [key: string]: unknown
}

// ====================== 订单查询 ======================

/** 管理端订单分页 */
export function fetchAdminOrderPage(params: OrderPageParams) {
  return request.get<MybatisPage<OrderEntity>>({
    url: '/api/admin/order/page',
    params
  })
}

/** 管理端订单详情（含 items + logs） */
export function fetchAdminOrderDetail(orderNo: string) {
  return request.get<OrderDetailVO>({
    url: `/api/admin/order/${encodeURIComponent(orderNo)}`
  })
}

// ====================== 订单写操作 ======================

/** 发货 */
export function shipOrder(orderNo: string, data: OrderShipDTO) {
  return request.put<boolean>({
    url: `/api/admin/order/${encodeURIComponent(orderNo)}/ship`,
    data
  })
}

/** 关闭订单 */
export function closeOrder(orderNo: string, data: OrderCloseDTO) {
  return request.put<boolean>({
    url: `/api/admin/order/${encodeURIComponent(orderNo)}/close`,
    data
  })
}

/** 订单备注 */
export function remarkOrder(orderNo: string, data: OrderRemarkDTO) {
  return request.put<boolean>({
    url: `/api/admin/order/${encodeURIComponent(orderNo)}/remark`,
    data
  })
}

// ====================== 聚水潭订单 ======================

export type JstFilterOp = 'contains' | 'eq' | 'in' | 'between' | 'gte' | 'lte'

export interface JstOrderFilter {
  field: string
  op: JstFilterOp
  values: string[]
}

export interface JstOrderQuery {
  page: number
  pageSize: number
  sortField?: string
  sortOrder?: 'asc' | 'desc'
  filters: JstOrderFilter[]
}

export interface JstOrderRow {
  id?: number
  internalOrderNo: string
  onlineOrderNo: string
  shopCode: string
  shopName: string
  shopShortName: string
  orderTime?: string | null
  buyerAccount: string
  status: string
  platformSite: string
  paymentTime?: string | null
  osn: string
  shipTime?: string | null
  productCode: string
  quantity?: number | null
  unitPrice?: string | null
  storeName: string
  productAmount?: string | null
  payableAmount?: string | null
  paidAmount?: string | null
  deductionAmount?: string | null
  province: string
  city: string
  district: string
  street: string
  subOrderNo: string
  nationalCode: string
  onlineSubOrderNo: string
  supplier: string
  originalOnlineOrderNo: string
  brand: string
  productName: string
  colorSpec: string
  originalPrice?: string | null
}

export interface JstOrderPage {
  records: JstOrderRow[]
  total: number
  page: number
  pageSize: number
}

export interface JstImportTask {
  id: number
  status: string
  fileName: string
  resultJson?: string | null
  errorMessage?: string | null
  createTime?: string | null
  updateTime?: string | null
}

/** 聚水潭筛选项（平台站点 / 状态 / 店铺名称） */
export interface JstOrderFilterOptions {
  platformSites: string[]
  statuses: string[]
  shopNames: string[]
}

/** 聚水潭订单分页筛选（33 个维度） */
export function fetchJstOrderPage(data: JstOrderQuery) {
  return request.post<JstOrderPage>({
    url: '/api/order/jst/page',
    data,
    timeout: 60000
  })
}

/** 聚水潭订单筛选下拉选项 */
export function fetchJstOrderOptions() {
  return request.get<JstOrderFilterOptions>({ url: '/api/order/jst/options' })
}

/** 下载聚水潭订单导入模板 */
export function downloadJstOrderTemplate() {
  return request.getBlob({ url: '/api/order/jst/import/template' })
}

/** 分片上传完成后提交聚水潭订单导入任务 */
export function submitJstOrderImportTask(key: string, fileName: string) {
  return request.post<number>({
    url: '/api/order/jst/import/task',
    params: { key, fileName }
  })
}

/** 轮询聚水潭导入任务 */
export function getJstOrderImportTask(id: number) {
  return request.get<JstImportTask | null>({
    url: `/api/order/jst/import/tasks/${id}`
  })
}

/** 最近聚水潭导入任务 */
export function listJstOrderImportTasks(limit = 10) {
  return request.get<JstImportTask[]>({
    url: '/api/order/jst/import/tasks',
    params: { limit }
  })
}

// ====================== 订单配置 ======================
/** 读取订单配置 */
export function fetchOrderConfig() {
  return request.get<OrderConfig>({
    url: '/api/admin/order/config'
  })
}

/** 更新订单配置 */
export function updateOrderConfig(data: OrderConfig) {
  return request.put<boolean>({
    url: '/api/admin/order/config',
    data
  })
}

// ====================== 展示辅助常量 ======================

/** 订单状态 → 文案 / Tag 类型 */
export const ORDER_STATUS_MAP: Record<
  number,
  { label: string; tag: 'primary' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  10: { label: '待支付', tag: 'warning' },
  20: { label: '待发货', tag: 'primary' },
  30: { label: '待收货', tag: 'success' },
  40: { label: '已完成', tag: 'success' },
  50: { label: '已取消', tag: 'info' },
  60: { label: '已关闭', tag: 'danger' }
}

/** 支付渠道 → 文案 */
export const PAY_CHANNEL_MAP: Record<string, string> = {
  alipay: '支付宝',
  wechat: '微信支付',
  mock: '模拟支付'
}
