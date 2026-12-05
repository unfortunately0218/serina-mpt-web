import request from '@/utils/http'
import {
  fetchProductDetail,
  fetchProductList,
  type ProductDetailVO,
  type ProductListParams,
  type ProductListVO,
  type ProductSkuEntity
} from './product'

/**
 * 收银台 / 支付相关 API
 *
 * 与后端对齐：
 * - POST /api/buyer/order/place        下单（幂等号）
 * - POST /api/pay/create               统一下单，返回二维码 / 跳转链接
 * - GET  /api/pay/status/{orderNo}     轮询支付状态
 * - POST /api/pay/mock/confirm/{orderNo}  dev mock 通道确认
 * - GET/PUT /api/admin/payment/config  管理端支付凭证配置（私钥类脱敏）
 * - GET/PUT /api/admin/order/config    订单超时时长（分钟）
 */

// ====================== 类型定义 ======================

/** 下单明细 */
export interface PlaceOrderItem {
  skuId: number
  quantity: number
}

/** 下单请求体 */
export interface PlaceOrderRequest {
  items: PlaceOrderItem[]
  receiverName: string
  receiverPhone: string
  receiverAddress: string
  /** 运费（可选，默认 0） */
  freight?: number
  /** 买家备注（可选） */
  remark?: string
  /** 幂等号：同一买家重复提交直接返回原订单 */
  idempotencyKey: string
}

/** 下单返回（BizOrderEntity 关键部分） */
export interface PlacedOrder {
  orderNo: string
  totalAmount: number
  freight: number
  payAmount: number
  status: number
  receiverName?: string
  receiverPhone?: string
  receiverAddress?: string
}

/** 统一下单结果 */
export interface PrepayResult {
  channel: string
  /** QR=展示二维码(codeUrl) / URL=跳转支付页(payUrl) */
  payType: 'QR' | 'URL' | string
  codeUrl?: string | null
  payUrl?: string | null
  orderNo: string
  amount: number
}

/** 轮询支付状态 */
export interface PayStatusView {
  orderNo: string
  /** 订单状态：10 待支付 / 20 待发货(已付) / 50 已取消 / 60 已关闭 / -1 不存在 */
  status: number
  channel?: string | null
  payStatus?: string | null
  amount?: number | null
}

/** 当前登录用户资料（/api/profile/info 子集） */
export interface ProfileInfo {
  userId: number
  userName: string
  nickname?: string | null
  phone?: string | null
  email?: string | null
  roles: string[]
  permissions?: string[]
}

/** 支付配置：key -> value（敏感字段已被后端脱敏） */
export type PaymentConfigMap = Record<string, string>

/** 带 lockedStock 的 SKU（后端 ProductSkuEntity 实际含 lockedStock） */
export interface CashierSku extends ProductSkuEntity {
  lockedStock: number
}

/** 收银台商品详情（SKU 补充 lockedStock） */
export interface CashierProductDetail extends Omit<ProductDetailVO, 'skus'> {
  skus: CashierSku[]
}

// ====================== 常量 ======================

/**
 * 敏感凭证 key：GET 时后端会脱敏（形如 前6+****+后4）。
 * 保存时若表单值仍为脱敏占位，不得回传，否则会覆盖真实私钥。
 */
export const SENSITIVE_PAY_KEYS = [
  'pay.alipay.private_key',
  'pay.alipay.public_key',
  'pay.wechat.api_v3_key',
  'pay.wechat.private_key',
  'pay.wechat.cert_serial_no'
] as const

/** 后端脱敏占位符特征 */
export const MASK_MARK = '****'

// ====================== 买家下单 / 支付 ======================

/** 下单（返回创建好的订单，含 orderNo） */
export function placeOrder(data: PlaceOrderRequest) {
  return request.post<PlacedOrder>({
    url: '/api/buyer/order/place',
    data
  })
}

/** 发起支付：channel = alipay / wechat / mock */
export function createPay(orderNo: string, channel: string) {
  return request.post<PrepayResult>({
    url: '/api/pay/create',
    data: { orderNo, channel }
  })
}

/** 轮询支付状态 */
export function fetchPayStatus(orderNo: string) {
  return request.get<PayStatusView>({
    url: `/api/pay/status/${encodeURIComponent(orderNo)}`
  })
}

/** dev mock 通道确认支付（仅 pay.mock.enabled=true 可用） */
export function mockConfirmPay(orderNo: string) {
  return request.post<{ ack: boolean; message: string }>({
    url: `/api/pay/mock/confirm/${encodeURIComponent(orderNo)}`
  })
}

/** 当前登录用户资料（用于收货信息预填） */
export function fetchProfile() {
  return request.get<ProfileInfo>({
    url: '/api/profile/info'
  })
}

// ====================== 收银台选品（复用商品接口） ======================

/** 商品分页列表（收银台选品用） */
export function fetchCashierProductList(params: ProductListParams) {
  return fetchProductList(params)
}

/** 商品详情（SKU 带 lockedStock，可售 = stock - lockedStock） */
export function fetchCashierProductDetail(id: number) {
  return fetchProductDetail(id) as Promise<CashierProductDetail>
}

export type { ProductListVO }

// ====================== 管理端支付配置 ======================

/** 读取支付配置（私钥类字段已脱敏） */
export function fetchPaymentConfig() {
  return request.get<PaymentConfigMap>({
    url: '/api/admin/payment/config'
  })
}

/** 保存支付配置（敏感字段为脱敏占位时不要回传，避免覆盖真实凭证） */
export function updatePaymentConfig(data: PaymentConfigMap) {
  return request.put<boolean>({
    url: '/api/admin/payment/config',
    data
  })
}

/** 读取订单超时时长（分钟） */
export function fetchOrderTimeout() {
  return request.get<number>({
    url: '/api/admin/order/config'
  })
}

/** 更新订单超时时长（分钟） */
export function updateOrderTimeout(value: number) {
  return request.put<boolean>({
    url: '/api/admin/order/config',
    data: { value }
  })
}
