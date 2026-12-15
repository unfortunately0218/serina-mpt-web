import CryptoJS from 'crypto-js'
import { useUserStore } from '@/store/modules/user'
import { $t } from '@/locales'

const APP_ID = 'VEV%SMog0P)#JBzl'
const APP_SECRET = 'MPUz7tuAN5UA(7SvvmJO!#ACwO#T)I1('
const X_HEADER_A = 'SFA'

const { VITE_API_URL } = import.meta.env

function todayString(): string {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

function generateNonce(): string {
  return `${Date.now().toString(36)}${Math.random().toString(16).slice(2, 10)}`
}

function buildAuthHeaders(
  method: string,
  path: string,
  body: string,
  query: string = ''
): Record<string, string> {
  const timestamp = String(Date.now())
  const nonce = generateNonce()
  const signString = [method.toUpperCase(), path, query, body, timestamp, nonce].join('\n')
  const sign = CryptoJS.HmacSHA256(signString, APP_SECRET).toString()

  const userStore = useUserStore()
  return {
    appId: APP_ID,
    timestamp,
    nonce,
    sign,
    'X-Header-A': X_HEADER_A,
    'X-Header-Key': CryptoJS.MD5(todayString()).toString(),
    Authorization: `Bearer ${userStore.accessToken}`,
    'Content-Type': 'application/json'
  }
}

export interface AiChatAttachment {
  key: string
  name?: string
  size?: number
  type?: string
  kind?: 'image' | 'document'
  url?: string
}

export interface AiChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  attachments?: AiChatAttachment[]
}

export interface AiChatSearchStep {
  /** search/source/done 为当前事件；start/query/unavailable 兼容旧记录 */
  type: 'search' | 'source' | 'done' | 'start' | 'query' | 'unavailable'
  query?: string
  title?: string
  url?: string
}

export interface AiChatToolStep {
  id: string
  name?: string
  /** read / edit / execute / search / fetch / other */
  kind?: string
  /** pending / in_progress / completed / failed */
  status?: string
  title?: string
  query?: string
}

export interface AiChatArtifact {
  /** agent:///artifacts/xxx，产物唯一标识 */
  uri: string
  /** media / plan / tasks / overview */
  type?: string
  name?: string
  title?: string
  description?: string
  mimeType?: string
  size?: number
  createdAt?: string | null
  messageId?: number | null
}

export interface AiChatArtifactEvent {
  event: 'created' | 'updated' | 'deleted'
  artifact: AiChatArtifact
}

export interface AiChatHistoryItem {
  id: number
  role: 'user' | 'assistant'
  content: string
  reasoning?: string | null
  searchSteps?: AiChatSearchStep[] | null
  toolSteps?: AiChatToolStep[] | null
  artifacts?: AiChatArtifact[] | null
  attachments: AiChatAttachment[]
  status: 'done' | 'stopped' | 'error' | 'streaming'
  createTime?: string | null
}

export interface AiChatMeta {
  userMessageId?: number
  assistantMessageId?: number
}

export interface AiChatDonePayload {
  assistantMessageId?: number
  status?: string
  stopped?: boolean
}

export interface AiConfig {
  'ai.tencent.secretId': string
  'ai.tencent.secretKey': string
  'ai.tencent.region': string
  'ai.tencent.enterpriseId': string
  'ai.tencent.agentId': string
  'ai.tencent.versionId': string
}

export interface AiConfigTestPayload {
  secretId?: string
  secretKey?: string
  region?: string
  enterpriseId?: string
  agentId?: string
  versionId?: string
}

/** 判断 accessToken 是否即将过期（剩余不足 10 秒） */
function tokenExpiresSoon(token: string): boolean {
  try {
    const seg = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = seg + '='.repeat((4 - (seg.length % 4)) % 4)
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
    const payload = JSON.parse(new TextDecoder().decode(bytes))
    return payload.exp * 1000 - Date.now() < 10_000
  } catch {
    return true
  }
}

let refreshPromise: Promise<string> | null = null

/** 用 refresh_token cookie 静默换新 accessToken（fetch 版，与 utils/http 的 401 刷新逻辑一致） */
async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    try {
      const path = '/api/login/refresh'
      const headers = buildAuthHeaders('GET', path, '', '')
      delete headers['Authorization']
      const res = await fetch(`${(VITE_API_URL || '').replace(/\/$/, '')}${path}`, {
        method: 'GET',
        headers,
        credentials: 'include'
      })
      if (!res.ok) throw new Error(`refresh failed (${res.status})`)
      const body = await res.json()
      const token = body?.data?.accessToken as string | undefined
      if (!token) throw new Error('refresh token missing')
      useUserStore().setToken(token)
      return token
    } catch (err) {
      useUserStore().logOut()
      throw err
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

/** 确保 accessToken 有效：缺失或即将过期时先刷新（访问令牌有效期仅 1 分钟） */
async function ensureFreshToken(): Promise<void> {
  const userStore = useUserStore()
  const token = userStore.accessToken
  if (token && !tokenExpiresSoon(token)) return
  await refreshAccessToken()
}

export interface AiChatStreamOptions {
  messages: AiChatMessage[]
  thinking?: boolean
  webSearch?: boolean
  /** 编辑重发：被编辑的用户消息 id（其后消息由后端软删除） */
  replaceFromId?: number | null
  /** 请求标识：同一轮发送的自动重连复用，后端据此覆盖上一轮残留消息 */
  requestId?: string
  /** 流中断后的自动重连次数，默认 2 */
  maxRetries?: number
  signal?: AbortSignal
  onToken: (token: string) => void
  onReasoning?: (token: string) => void
  onSearch?: (step: AiChatSearchStep) => void
  onTool?: (tool: AiChatToolStep) => void
  onArtifact?: (payload: AiChatArtifactEvent) => void
  onStatus?: (status: string) => void
  onMeta?: (meta: AiChatMeta) => void
  onDone: (payload: AiChatDonePayload) => void
  onError: (error: string) => void
}

/** 超过该时长没有收到任何数据（后端每 10 秒心跳）即判定连接已断 */
const STREAM_IDLE_TIMEOUT_MS = 45_000
const STREAM_MAX_RETRIES = 2
const STREAM_RETRY_DELAY_MS = 800

class StreamInterruptedError extends Error {
  constructor(
    message: string,
    readonly kind: 'idle' | 'network' | 'incomplete' = 'network'
  ) {
    super(message)
    this.name = 'StreamInterruptedError'
  }
}

function newRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}${Math.random().toString(16).slice(2, 10)}`
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** 读取一帧数据；超时则主动断开并抛错，避免连接悬挂后浏览器报读取失败 */
async function readWithIdleTimeout(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  controller: AbortController
): Promise<ReadableStreamReadResult<Uint8Array>> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new StreamInterruptedError('idle timeout', 'idle'))
    }, STREAM_IDLE_TIMEOUT_MS)
  })
  try {
    return await Promise.race([reader.read(), timeout])
  } finally {
    clearTimeout(timer)
  }
}

type StreamOutcome = 'done' | 'stopped' | 'interrupted'

/** 发起一次流式请求并消费到结束；网络类故障统一抛 StreamInterruptedError */
async function openChatStream(
  opts: AiChatStreamOptions,
  requestId: string,
  state: { sawOutput: boolean }
): Promise<StreamOutcome> {
  const { messages, thinking = true, webSearch = true, replaceFromId = null, signal } = opts
  const controller = new AbortController()
  const onCallerAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', onCallerAbort, { once: true })
  }

  try {
    const path = '/api/ai/chat/stream'
    const body = JSON.stringify({ messages, thinking, webSearch, replaceFromId, requestId })
    const headers = buildAuthHeaders('POST', path, body, '')
    const baseUrl = (VITE_API_URL || '').replace(/\/$/, '')

    let response: Response
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers,
        body,
        signal: controller.signal
      })
    } catch (e: any) {
      if (signal?.aborted) return 'stopped'
      throw new StreamInterruptedError(e?.message || 'network error')
    }

    if (!response.ok) {
      // 4xx 重试无意义（鉴权/权限问题），直接提示
      if (response.status < 500) {
        opts.onError(`${$t('page.shared.aiRequestFailed')} (${response.status})`)
        opts.onDone({ status: 'error' })
        return 'done'
      }
      throw new StreamInterruptedError(`HTTP ${response.status}`)
    }

    const reader = response.body?.getReader()
    if (!reader) throw new StreamInterruptedError('response body is not readable')

    const decoder = new TextDecoder()
    let buffer = ''
    let finished = false
    let hasError = false
    let event = 'message'

    const finish = (payload: AiChatDonePayload) => {
      if (finished) return
      finished = true
      opts.onDone(payload)
    }

    try {
      while (!finished) {
        let chunk: ReadableStreamReadResult<Uint8Array>
        try {
          chunk = await readWithIdleTimeout(reader, controller)
        } catch (e: any) {
          if (signal?.aborted) return 'stopped'
          if (e instanceof StreamInterruptedError) throw e
          throw new StreamInterruptedError(e?.message || 'read failed')
        }
        if (chunk.done) break

        buffer += decoder.decode(chunk.value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const rawLine of lines) {
          // 兼容 CRLF 换行
          const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
          if (line.startsWith('event:')) {
            event = line.slice(6).trim()
            continue
          }
          if (!line.startsWith('data:')) {
            if (!line.trim()) event = 'message'
            continue
          }

          const raw = line.slice(5)
          if (!raw.trim()) continue
          let data: any
          try {
            data = JSON.parse(raw)
          } catch {
            data = raw
          }

          switch (event) {
            case 'meta':
              opts.onMeta?.(typeof data === 'object' && data ? data : {})
              break
            case 'reasoning':
              if (data) {
                state.sawOutput = true
                opts.onReasoning?.(String(data))
              }
              break
            case 'search':
              if (data && typeof data === 'object') opts.onSearch?.(data as AiChatSearchStep)
              break
            case 'tool':
              if (data && typeof data === 'object') opts.onTool?.(data as AiChatToolStep)
              break
            case 'artifact':
              if (data && typeof data === 'object') opts.onArtifact?.(data as AiChatArtifactEvent)
              break
            case 'status':
              if (data) opts.onStatus?.(String(data))
              break
            case 'error':
              hasError = true
              opts.onError(String(data ?? $t('page.shared.aiUnknownError')))
              break
            case 'done':
              finish(typeof data === 'object' && data ? data : {})
              return 'done'
            default:
              if (typeof data === 'string' && data) {
                state.sawOutput = true
                opts.onToken(data)
              }
          }
          event = 'message'
        }
      }

      // 连接被对端关闭却没收到 done：按中断处理，避免把半截回复标成完成
      if (finished) return 'done'
      if (signal?.aborted) return 'stopped'
      if (hasError) {
        finish({ status: 'error' })
        return 'done'
      }
      throw new StreamInterruptedError('stream closed before done', 'incomplete')
    } finally {
      try {
        reader.releaseLock()
      } catch {
        // 已中断的流可能不允许释放，忽略
      }
    }
  } finally {
    signal?.removeEventListener('abort', onCallerAbort)
  }
}

/**
 * 流式 AI 聊天：使用 fetch + ReadableStream 消费 SSE。
 *
 * 网络中断时自动重连（默认 2 次），重连复用 requestId，后端会覆盖上一轮残留消息；
 * 已收到正文后不再整轮重试，避免回复重复。
 *
 * 后端事件：默认 data=正文增量，另含 reasoning / status / meta / error / done。
 */
export async function streamChat(opts: AiChatStreamOptions): Promise<void> {
  try {
    await ensureFreshToken()
  } catch {
    opts.onError($t('page.shared.aiLoginExpired'))
    return
  }

  const requestId = opts.requestId || newRequestId()
  const maxRetries = opts.maxRetries ?? STREAM_MAX_RETRIES
  const state = { sawOutput: false }

  for (let attempt = 0; ; attempt++) {
    if (opts.signal?.aborted) {
      opts.onDone({ status: 'stopped', stopped: true })
      return
    }
    if (attempt > 0) {
      opts.onStatus?.($t('page.shared.aiStreamRetrying', { attempt, max: maxRetries }))
      await delay(STREAM_RETRY_DELAY_MS * attempt)
      if (opts.signal?.aborted) {
        opts.onDone({ status: 'stopped', stopped: true })
        return
      }
    }

    try {
      const outcome = await openChatStream(opts, requestId, state)
      if (outcome === 'done') return
      if (outcome === 'stopped') {
        opts.onDone({ status: 'stopped', stopped: true })
        return
      }
      throw new StreamInterruptedError('stream interrupted')
    } catch (e: any) {
      const interrupted = e instanceof StreamInterruptedError
      if (interrupted && !state.sawOutput && attempt < maxRetries) {
        continue
      }
      const message = interrupted
        ? $t('page.shared.aiStreamInterrupted')
        : `${$t('page.shared.aiStreamFailed')}${e?.message ? `: ${e.message}` : ''}`
      opts.onError(message)
      opts.onDone({ status: 'error' })
      return
    }
  }
}

/** 历史消息（自动保存，清空为软删除） */
export async function fetchChatHistory(): Promise<AiChatHistoryItem[]> {
  const { default: request } = await import('@/utils/http')
  const res = await request.get<AiChatHistoryItem[]>({ url: '/api/ai/chat/history' })
  return (res as unknown as AiChatHistoryItem[]) ?? []
}

/** 清空聊天记录（后端软删除） */
export async function clearChatHistory(): Promise<boolean> {
  const { default: request } = await import('@/utils/http')
  return request.post<boolean>({ url: '/api/ai/chat/clear' }) as unknown as boolean
}

/** 本次会话的全部产物（后端会合并本地记录与沙箱列表） */
export async function fetchSessionArtifacts(): Promise<AiChatArtifact[]> {
  const { default: request } = await import('@/utils/http')
  const res = await request.get<AiChatArtifact[]>({
    url: '/api/ai/chat/artifacts',
    showErrorMessage: false
  })
  return (res as unknown as AiChatArtifact[]) ?? []
}

function filenameFromDisposition(header: string | null): string | null {
  if (!header) return null
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)?.[1]
  if (encoded) {
    try {
      return decodeURIComponent(encoded)
    } catch {
      return encoded
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header)?.[1]
  return plain ? plain.trim() : null
}

/**
 * 下载会话产物：由后端携带沙箱凭证代取，前端只拿文件流。
 * 失败时抛出带后端提示的 Error。
 */
export async function downloadChatArtifact(
  uri: string,
  name?: string
): Promise<{ blob: Blob; filename: string }> {
  await ensureFreshToken()
  const path = '/api/ai/chat/artifact/download'
  const body = JSON.stringify({ uri })
  const headers = buildAuthHeaders('POST', path, body, '')
  const baseUrl = (VITE_API_URL || '').replace(/\/$/, '')
  const response = await fetch(`${baseUrl}${path}`, { method: 'POST', headers, body })
  if (!response.ok) {
    let message = ''
    try {
      const data = await response.json()
      message = data?.msg || data?.message || ''
    } catch {
      // 非 JSON 错误响应
    }
    throw new Error(message || `HTTP ${response.status}`)
  }
  const filename =
    filenameFromDisposition(response.headers.get('Content-Disposition')) ||
    name ||
    decodeURIComponent(uri.slice(uri.lastIndexOf('/') + 1)) ||
    'artifact'
  return { blob: await response.blob(), filename }
}

/** 上传聊天附件（图片/文档）：直传对象存储后按 key 登记 */
export async function uploadChatAttachment(file: File): Promise<AiChatAttachment> {
  const { default: request } = await import('@/utils/http')
  const { uploadFileToStorage } = await import('@/utils/chunkUpload')
  const key = await uploadFileToStorage(file, { bizType: 'ai-attachment' })
  return request.post<AiChatAttachment>({
    url: `/api/ai/chat/upload/key?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(file.name)}`,
    timeout: 60_000
  }) as unknown as AiChatAttachment
}

/** 获取 AI 配置（脱敏） */
export async function fetchAiConfig(): Promise<AiConfig> {
  const { default: request } = await import('@/utils/http')
  const res = await request.get<AiConfig>({ url: '/api/ai/config' })
  return res as unknown as AiConfig
}

/** 保存 AI 配置 */
export async function saveAiConfig(config: Partial<AiConfig>): Promise<boolean> {
  const { default: request } = await import('@/utils/http')
  return request.put<boolean>({
    url: '/api/ai/config',
    data: config,
    showSuccessMessage: true
  }) as unknown as boolean
}

/** 测试 WorkBuddy 接入（未填或脱敏的字段由后端用已保存值补齐） */
export async function testAiConfig(payload: AiConfigTestPayload): Promise<string> {
  const { default: request } = await import('@/utils/http')
  const res = await request.post<string>({
    url: '/api/ai/config/test',
    data: payload,
    showErrorMessage: false
  })
  return res as unknown as string
}

/** 获取 Managed Agents 系统提示词（只读，供复制到 WorkBuddy 控制台） */
export async function fetchAiPrompt(): Promise<string> {
  const { default: request } = await import('@/utils/http')
  const res = await request.get<{ content: string }>({ url: '/api/ai/prompt' })
  return (res as unknown as { content: string })?.content ?? ''
}
