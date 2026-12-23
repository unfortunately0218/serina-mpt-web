import request from '@/utils/http'

/**
 * 唯品会开放平台（VOP）管理端 API
 *
 * 与后端 /api/admin/vip/** 严格对齐：
 * - GET/PUT /api/admin/vip/config            配置读写（敏感字段脱敏，返回推导的授权/消息回调地址）
 * - GET     /api/admin/vip/auth/url          生成唯品会 OAuth 授权链接（state 10 分钟一次性有效）
 * - GET     /api/admin/vip/auth/status       授权状态（不含任何令牌）
 * - POST    /api/admin/vip/auth/refresh      使用 refresh_token 刷新 access_token
 * - POST    /api/admin/vip/connection-test   连通与签名测试
 */

// ====================== 类型定义 ======================

/** 配置：key -> value（敏感字段已被后端脱敏） */
export type VipConfigMap = Record<string, string>

export interface VipConfigView {
  config: VipConfigMap
  /** 后端推导的授权回调地址 */
  callbackUrl: string
  /** host.backend / request / none */
  callbackUrlSource: string
  /** 后端推导的消息回调地址 */
  messageCallbackUrl: string
  /** host.backend / request / none */
  messageCallbackUrlSource: string
}

export interface VipAuthStatus {
  configured: boolean
  enabled: boolean
  authorized: boolean
  /** sandbox / prod */
  env: string
  expiresAt: number | null
  expiresAtText: string | null
  tokenExpired: boolean
  tokenExpiringSoon: boolean
  hasRefreshToken: boolean
}

export interface VipAuthUrlView {
  url: string
  redirectUri: string
  state: string
  expiresInSeconds: number
}

export interface VipConnectionTestResult {
  ok: boolean
  message: string
  data?: {
    env?: string
    statusCode?: string
    statusDescription?: string
    accessTokenConfigured?: boolean
  }
}

// ====================== 常量 ======================

/** 敏感凭证 key：GET 时后端脱敏，保存时若值仍为脱敏占位则不回传 */
export const SENSITIVE_VIP_KEYS = [
  'vip.app_secret',
  'vip.access_token',
  'vip.refresh_token'
] as const

/** 后端脱敏占位符特征 */
export const MASK_VIP = '****'

// ====================== 配置 ======================

/** 读取唯品会配置（敏感字段已脱敏）与推导的回调地址 */
export function fetchVipConfig() {
  return request.get<VipConfigView>({
    url: '/api/admin/vip/config'
  })
}

/** 保存唯品会配置（敏感字段为脱敏占位时不要回传） */
export function updateVipConfig(data: VipConfigMap) {
  return request.put<boolean>({
    url: '/api/admin/vip/config',
    data
  })
}

/** 连通测试（签名 + 地址服务 healthCheck） */
export function testVipConnection() {
  return request.post<VipConnectionTestResult>({
    url: '/api/admin/vip/connection-test'
  })
}

// ====================== 授权 ======================

/** 生成唯品会授权链接 */
export function fetchVipAuthUrl() {
  return request.get<VipAuthUrlView>({
    url: '/api/admin/vip/auth/url'
  })
}

/** 查询授权状态；silent=true 时不弹出错误提示（供授权小窗轮询） */
export function fetchVipAuthStatus(silent = false) {
  return request.get<VipAuthStatus>({
    url: '/api/admin/vip/auth/status',
    showErrorMessage: !silent
  })
}

/** 刷新 access_token（使用已保存的 refresh_token） */
export function refreshVipToken() {
  return request.post<{ ok: boolean; expiresAt: number | null; hasRefreshToken: boolean }>({
    url: '/api/admin/vip/auth/refresh'
  })
}
