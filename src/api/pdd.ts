import request from '@/utils/http'

/**
 * 拼多多开放平台（商家后台系统自研应用）管理端 API
 *
 * 与后端 /api/admin/pdd/** 严格对齐：
 * - GET/PUT /api/admin/pdd/config            配置读写（敏感字段脱敏，返回推导的回调地址）
 * - GET     /api/admin/pdd/auth/url          生成拼多多授权链接（state 10 分钟一次性有效）
 * - GET     /api/admin/pdd/auth/status       授权状态（不含任何令牌）
 * - POST    /api/admin/pdd/auth/refresh      刷新 access_token
 * - POST    /api/admin/pdd/connection-test   连通与签名测试
 */

// ====================== 类型定义 ======================

/** 配置：key -> value（敏感字段已被后端脱敏） */
export type PddConfigMap = Record<string, string>

export interface PddConfigView {
  config: PddConfigMap
  /** 后端推导的授权回调地址 */
  callbackUrl: string
  /** host.backend / request / none */
  callbackUrlSource: string
}

export interface PddAuthStatus {
  configured: boolean
  enabled: boolean
  authorized: boolean
  ownerId: string
  ownerName: string
  mallId: string
  mallName: string
  expiresAt: number | null
  expiresAtText: string | null
  tokenExpired: boolean
  tokenExpiringSoon: boolean
  hasRefreshToken: boolean
}

export interface PddAuthUrlView {
  url: string
  redirectUri: string
  state: string
  expiresInSeconds: number
}

export interface PddConnectionTestResult {
  ok: boolean
  message: string
  data?: {
    mallId?: string
    mallName?: string
    ownerName?: string
  }
}

// ====================== 常量 ======================

/** 敏感凭证 key：GET 时后端脱敏，保存时若值仍为脱敏占位则不回传 */
export const SENSITIVE_PDD_KEYS = [
  'pdd.client_secret',
  'pdd.access_token',
  'pdd.refresh_token'
] as const

/** 后端脱敏占位符特征 */
export const MASK_PDD = '****'

// ====================== 配置 ======================

/** 读取拼多多配置（敏感字段已脱敏）与推导的回调地址 */
export function fetchPddConfig() {
  return request.get<PddConfigView>({
    url: '/api/admin/pdd/config'
  })
}

/** 保存拼多多配置（敏感字段为脱敏占位时不要回传） */
export function updatePddConfig(data: PddConfigMap) {
  return request.put<boolean>({
    url: '/api/admin/pdd/config',
    data
  })
}

/** 连通测试（签名 + 店铺信息查询） */
export function testPddConnection() {
  return request.post<PddConnectionTestResult>({
    url: '/api/admin/pdd/connection-test'
  })
}

// ====================== 授权 ======================

/** 生成拼多多授权链接 */
export function fetchPddAuthUrl() {
  return request.get<PddAuthUrlView>({
    url: '/api/admin/pdd/auth/url'
  })
}

/** 查询授权状态；silent=true 时不弹出错误提示（供授权小窗轮询） */
export function fetchPddAuthStatus(silent = false) {
  return request.get<PddAuthStatus>({
    url: '/api/admin/pdd/auth/status',
    showErrorMessage: !silent
  })
}

/** 刷新 access_token（使用已保存的 refresh_token） */
export function refreshPddToken() {
  return request.post<{ ok: boolean; ownerName: string; expiresAt: number | null }>({
    url: '/api/admin/pdd/auth/refresh'
  })
}

// ====================== 商品状态能力 ======================

/** 拼多多商品状态能力（仅返回布尔值，不含任何密钥/令牌） */
export interface PddProductStatus {
  enabled: boolean
  configured: boolean
  authorized: boolean
  /** 是否存在拼多多商品数据（API 同步或 Excel 导入） */
  hasData: boolean
  /** 已授权或已有导入数据，商品列表可展示与筛选拼多多状态 */
  ready: boolean
}

/** 查询拼多多商品状态能力（供商品列表显隐拼多多状态与筛选） */
export function fetchPddProductStatus() {
  return request.get<PddProductStatus>({
    url: '/api/pdd/product-status'
  })
}
