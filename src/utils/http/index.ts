/**
 * HTTP 请求封装模块
 * 基于 Axios 封装的 HTTP 请求工具，提供统一的请求/响应处理
 *
 * ## 主要功能
 *
 * - 自动注入签名头（appId / timestamp / nonce / sign）
 * - 自动注入固定来源头（X-Header-A / X-Header-Key）
 * - 自动携带 JWT Bearer accessToken
 * - 401 时单例静默刷新 accessToken 并重放原请求，刷新失败登出
 * - 统一的成功/错误消息提示
 *
 * @module utils/http
 * @author Art Design Pro Team
 */

import axios, { AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import CryptoJS from 'crypto-js'
import { useUserStore } from '@/store/modules/user'
import { ApiStatus } from './status'
import { HttpError, handleError, showError, showSuccess } from './error'
import { $t } from '@/locales'
import { BaseResponse } from '@/types'

/** 请求配置常量 */
const REQUEST_TIMEOUT = 15000

/** 联调凭据（与后端 AppSecret 表一致） */
const APP_ID = 'VEV%SMog0P)#JBzl'
const APP_SECRET = 'MPUz7tuAN5UA(7SvvmJO!#ACwO#T)I1('

/** 固定来源头 */
const X_HEADER_A = 'SFA'

/** 扩展 AxiosRequestConfig */
interface ExtendedAxiosRequestConfig extends AxiosRequestConfig {
  showErrorMessage?: boolean
  showSuccessMessage?: boolean
  /** 标记该请求自身不参与 401 自动刷新（如刷新接口本身） */
  _skipRefresh?: boolean
  /** 标记该请求已重放过一次，避免持续 401 时无限刷新重试 */
  _retried?: boolean
}

interface SignedRequestConfig extends InternalAxiosRequestConfig {
  _skipRefresh?: boolean
  _retried?: boolean
}

const { VITE_API_URL, VITE_WITH_CREDENTIALS } = import.meta.env

/** Axios实例 */
const axiosInstance = axios.create({
  timeout: REQUEST_TIMEOUT,
  baseURL: VITE_API_URL,
  withCredentials: VITE_WITH_CREDENTIALS === 'true',
  validateStatus: (status) => status >= 200 && status < 300,
  transformResponse: [
    (data, headers) => {
      const contentType = headers['content-type']
      if (contentType?.includes('application/json')) {
        try {
          return JSON.parse(data)
        } catch {
          return data
        }
      }
      return data
    }
  ]
})

/** 生成随机 nonce */
function generateNonce(): string {
  return `${Date.now().toString(36)}${Math.random().toString(16).slice(2, 10)}`
}

/** 生成当天 yyyyMMdd */
function todayString(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}${m}${day}`
}

/** 判断是否跳过签名（静态资源 / 上传） */
function isSkipSignPath(pathname: string): boolean {
  return pathname.startsWith('/uploads') || pathname.startsWith('/static')
}

/**
 * 为请求注入签名头与固定来源头
 * 与后端 SignInterceptor / OriginInterceptor 严格一致
 */
function signRequest(config: SignedRequestConfig): void {
  // 1. 解析实际发出的 path 与 query（与后端 requestURI / queryString 对齐）
  const uri = axiosInstance.getUri(config as AxiosRequestConfig)
  const parsed = new URL(uri, 'http://localhost')
  const path = parsed.pathname
  const query = parsed.search.startsWith('?') ? parsed.search.slice(1) : parsed.search

  // 静态资源 / 上传不签名
  if (isSkipSignPath(path)) return

  // 2. 处理 body：JSON 用确切序列化串，FormData / 无 body 用空串
  let bodyString = ''
  if (config.data !== undefined && config.data !== null && !(config.data instanceof FormData)) {
    if (typeof config.data !== 'string') {
      config.data = JSON.stringify(config.data)
    }
    bodyString = config.data as string
    config.headers.set('Content-Type', 'application/json;charset=utf-8')
  }

  // 3. 组装签名串
  const method = (config.method || 'GET').toUpperCase()
  const timestamp = String(Date.now())
  const nonce = generateNonce()
  const signString = [method, path, query, bodyString, timestamp, nonce].join('\n')
  const sign = CryptoJS.HmacSHA256(signString, APP_SECRET).toString()

  // 4. 注入签名头
  config.headers.set('appId', APP_ID)
  config.headers.set('timestamp', timestamp)
  config.headers.set('nonce', nonce)
  config.headers.set('sign', sign)

  // 5. 注入固定来源头
  config.headers.set('X-Header-A', X_HEADER_A)
  config.headers.set('X-Header-Key', CryptoJS.MD5(todayString()).toString())
}

/** 401 单例刷新 promise */
let refreshPromise: Promise<string> | null = null

/** 静默刷新 accessToken（并发 401 共享同一 promise） */
function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    try {
      const res = await axiosInstance.request<BaseResponse<{ accessToken: string }>>({
        url: '/api/login/refresh',
        method: 'GET',
        _skipRefresh: true,
        showErrorMessage: false
      } as ExtendedAxiosRequestConfig)
      const accessToken = res.data.data?.accessToken
      if (!accessToken) throw new HttpError('refresh token failed', ApiStatus.unauthorized)
      useUserStore().setToken(accessToken)
      return accessToken
    } catch {
      // 刷新失败：强制登出
      useUserStore().logOut()
      // 统一归一为 401：路由守卫据此取消当前导航、停在登录页，避免会话过期落到 500 页面
      throw new HttpError($t('httpMsg.unauthorized'), ApiStatus.unauthorized)
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

/**
 * 上传大文件前先刷新 token。
 * 服务端在鉴权失败时会在读完请求体之前写出 401，浏览器会把它当成连接被重置，
 * 响应拦截器拿不到 401 就无法走「刷新并重放」，用户只会看到网络异常。
 * 刷新失败不登出，请求仍按原流程发出。
 */
export async function preflightRefreshToken(): Promise<void> {
  try {
    const res = await axiosInstance.request<BaseResponse<{ accessToken: string }>>({
      url: '/api/login/refresh',
      method: 'GET',
      _skipRefresh: true,
      showErrorMessage: false
    } as ExtendedAxiosRequestConfig)
    const accessToken = res.data.data?.accessToken
    if (accessToken) useUserStore().setToken(accessToken)
  } catch {
    // 预刷新失败时保持原行为，让请求自己决定结果
  }
}

/**
 * 尝试用一级域共享 Cookie（refresh_token）静默恢复登录态。
 * 供路由守卫在本地无登录态时调用：成功写入新 accessToken，失败不登出、不跳转。
 */
export async function tryRestoreSessionFromCookie(): Promise<boolean> {
  try {
    const res = await axiosInstance.request<BaseResponse<{ accessToken: string }>>({
      url: '/api/login/refresh',
      method: 'GET',
      _skipRefresh: true,
      showErrorMessage: false
    } as ExtendedAxiosRequestConfig)
    const accessToken = res.data.data?.accessToken
    if (!accessToken) return false
    useUserStore().setToken(accessToken)
    return true
  } catch {
    return false
  }
}

/** 请求拦截器 */
axiosInstance.interceptors.request.use(
  (request: SignedRequestConfig) => {
    // refresh 请求以 cookie 中的 refresh_token 为凭证，不携带 Authorization，
    // 避免过期的 access token 被 JwtAuthenticationFilter 判为 401 而拦截刷新
    if (!request._skipRefresh) {
      const { accessToken } = useUserStore()
      if (accessToken) {
        request.headers.set('Authorization', `Bearer ${accessToken}`)
      }
    }

    signRequest(request)
    return request
  },
  (error) => {
    showError(new HttpError($t('httpMsg.requestConfigError'), ApiStatus.error), false)
    return Promise.reject(error)
  }
)

/** 响应拦截器 */
axiosInstance.interceptors.response.use(
  async (response: AxiosResponse<BaseResponse>) => {
    const body = response.data

    // 非统一返回结构（如文件流）直接放行
    if (!body || typeof body.code === 'undefined') return response

    // 成功
    if (body.code === ApiStatus.success) return response

    // 业务码 401：尝试刷新并重放（仅一次）
    const cfg = response.config as SignedRequestConfig
    if (body.code === ApiStatus.unauthorized && !cfg._skipRefresh) {
      if (cfg._retried) {
        useUserStore().logOut()
        throw new HttpError(body.msg || $t('httpMsg.requestFailed'), body.code)
      }
      await refreshAccessToken()
      cfg._retried = true
      return axiosInstance.request(cfg)
    }

    throw new HttpError(body.msg || $t('httpMsg.requestFailed'), body.code)
  },
  async (error) => {
    const cfg = error.config as SignedRequestConfig | undefined
    const httpStatus = error.response?.status

    // HTTP 401：尝试刷新并重放；刷新请求自身 401 则登出
    if (httpStatus === ApiStatus.unauthorized && cfg && !cfg._skipRefresh) {
      // 重放后仍 401：不再无限刷新，登出避免死循环
      if (cfg._retried) {
        useUserStore().logOut()
        return Promise.reject(handleError(error))
      }
      try {
        await refreshAccessToken()
        cfg._retried = true
        return axiosInstance.request(cfg)
      } catch (err) {
        // refreshAccessToken 失败时已登出并归一为 401，直接透传；
        // 不能再交给 handleError，它会把 HttpError 当成 AxiosError 误判为网络错误
        return Promise.reject(
          err instanceof HttpError
            ? err
            : new HttpError($t('httpMsg.unauthorized'), ApiStatus.unauthorized)
        )
      }
    }

    return Promise.reject(handleError(error))
  }
)

/** 请求函数 */
async function request<T = any>(config: ExtendedAxiosRequestConfig): Promise<T> {
  // POST | PUT 参数自动填充
  if (
    ['POST', 'PUT'].includes(config.method?.toUpperCase() || '') &&
    config.params &&
    !config.data
  ) {
    config.data = config.params
    config.params = undefined
  }

  try {
    const res = await axiosInstance.request<BaseResponse<T>>(config)

    if (config.showSuccessMessage && res.data?.msg) {
      showSuccess(res.data.msg)
    }

    return res.data.data as T
  } catch (error) {
    if (error instanceof HttpError && error.code !== ApiStatus.unauthorized) {
      const showMsg = config.showErrorMessage !== false
      showError(error, showMsg)
    }
    return Promise.reject(error)
  }
}

/** 下载二进制文件（xlsx 等），返回原始 Blob */
async function getBlob(config: ExtendedAxiosRequestConfig): Promise<Blob> {
  try {
    const res = await axiosInstance.request<Blob>({
      ...config,
      method: 'GET',
      responseType: 'blob'
    })
    return res.data
  } catch (error) {
    if (error instanceof HttpError && error.code !== ApiStatus.unauthorized) {
      const showMsg = config.showErrorMessage !== false
      showError(error, showMsg)
    }
    return Promise.reject(error)
  }
}

/** POST 下载二进制文件（导出类接口），返回原始 Blob */
async function postBlob(config: ExtendedAxiosRequestConfig): Promise<Blob> {
  try {
    const res = await axiosInstance.request<Blob>({
      ...config,
      method: 'POST',
      responseType: 'blob'
    })
    return res.data
  } catch (error: any) {
    // 后端错误以 JSON 返回，但 responseType=blob 时被包成 Blob，需解析出 msg
    const body = error?.response?.data
    if (body instanceof Blob && config.showErrorMessage !== false) {
      try {
        const parsed = JSON.parse(await body.text())
        if (parsed?.msg) {
          showError(new HttpError(parsed.msg, Number(parsed.code) || ApiStatus.error))
          return Promise.reject(error)
        }
      } catch {
        // 非 JSON 错误体，走通用提示
      }
    }
    if (error instanceof HttpError && error.code !== ApiStatus.unauthorized) {
      const showMsg = config.showErrorMessage !== false
      showError(error, showMsg)
    }
    return Promise.reject(error)
  }
}

/** API方法集合 */
const api = {
  get<T>(config: ExtendedAxiosRequestConfig) {
    return request<T>({ ...config, method: 'GET' })
  },
  getBlob(config: ExtendedAxiosRequestConfig) {
    return getBlob(config)
  },
  postBlob(config: ExtendedAxiosRequestConfig) {
    return postBlob(config)
  },
  post<T>(config: ExtendedAxiosRequestConfig) {
    return request<T>({ ...config, method: 'POST' })
  },
  put<T>(config: ExtendedAxiosRequestConfig) {
    return request<T>({ ...config, method: 'PUT' })
  },
  del<T>(config: ExtendedAxiosRequestConfig) {
    return request<T>({ ...config, method: 'DELETE' })
  },
  request<T>(config: ExtendedAxiosRequestConfig) {
    return request<T>(config)
  }
}

export default api
