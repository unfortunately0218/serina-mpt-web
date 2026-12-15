import CryptoJS from 'crypto-js'
import { preflightRefreshToken } from '@/utils/http'
import {
  completeUpload,
  completeDirectUpload,
  initUpload,
  uploadChunk,
  abortUpload,
  type UploadCompleteResponse,
  type UploadInitResponse
} from '@/api/storage'

/**
 * 通用分片上传编排器
 *
 * - 切片的同时增量计算整文件 MD5（CryptoJS.algo.MD5 逐片 update），并计算每片 chunkHash；
 * - 走 /api/storage/upload 的 init / chunk / complete，支持：
 *   - 秒传（instant=true，直接命中已存在文件）
 *   - 断点续传（跳过 init 返回的 uploadedChunks）
 *   - 进度回调、取消
 * - 以 Promise 返回最终 { key, url, ... }，可复用于图片 / zip / excel（bizType 可配置）。
 */

/** 默认分片大小 5MB */
export const DEFAULT_CHUNK_SIZE = 5 * 1024 * 1024
/** 单分片上限 50MB */
export const MAX_CHUNK_SIZE = 50 * 1024 * 1024
/** 并发上传分片数 */
const CONCURRENCY = 3

/** 上传完成结果（统一对外） */
export interface ChunkUploadResult {
  key: string
  url: string
  hash: string
  fileName: string
  fileSize: number
  provider: string
  contentType?: string | null
  /** 是否命中秒传 */
  instant: boolean
}

/** 上传阶段：切片计算整文件 MD5 → 传分片 → 服务端合并校验 */
export type ChunkUploadPhase = 'hashing' | 'uploading' | 'merging'

export interface ChunkUploadOptions {
  /** 业务类型：archive/excel、archive/zip、product-image 等 */
  bizType?: string
  /** 分片大小，默认 5MB；单片不得超过 50MB */
  chunkSize?: number
  /** 进度回调（0~100） */
  onProgress?: (percent: number) => void
  /** 阶段回调：hashing 带哈希进度，uploading 带上传进度，merging 无进度 */
  onPhase?: (phase: ChunkUploadPhase, percent?: number) => void
  /** 取消信号：返回 true 时中止上传 */
  signal?: { aborted: boolean }
}

/** Blob/ArrayBuffer → CryptoJS WordArray（逐字节大端组装，避免 Latin1 编码损伤二进制） */
function arrayBufferToWordArray(buf: ArrayBuffer) {
  const u8 = new Uint8Array(buf)
  const words: number[] = []
  for (let i = 0; i < u8.length; i += 1) {
    const idx = i >>> 2
    words[idx] = (words[idx] || 0) | (u8[i] << (24 - (i % 4) * 8))
  }
  return CryptoJS.lib.WordArray.create(words, u8.length)
}

/** 读取 Blob 为 ArrayBuffer */
function readAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = () => reject(reader.error || new Error('读取分片失败'))
    reader.readAsArrayBuffer(blob)
  })
}

export class ChunkAbortedError extends Error {
  constructor() {
    super('上传已取消')
    this.name = 'ChunkAbortedError'
  }
}

/**
 * 云端直传：把文件 PUT 到预签名地址。
 * uploadHeaders 为参与签名的请求头（如 Content-Type），必须原样携带。
 */
function putDirect(
  url: string,
  headers: Record<string, string> | undefined,
  file: File,
  onProgress: (percent: number) => void,
  signal?: { aborted: boolean }
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url, true)
    Object.entries(headers || {}).forEach(([name, value]) => xhr.setRequestHeader(name, value))
    xhr.upload.onprogress = (event) => {
      if (signal?.aborted) {
        xhr.abort()
        return
      }
      if (event.lengthComputable) {
        onProgress(Math.min(99, Math.round((event.loaded / Math.max(1, event.total)) * 100)))
      }
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve()
      else reject(new Error(`直传失败（HTTP ${xhr.status}）`))
    }
    xhr.onerror = () => reject(new Error('直传失败：网络错误'))
    xhr.onabort = () => reject(new ChunkAbortedError())
    xhr.send(file)
  })
}

/**
 * 把文件上传到对象存储并返回存储 key。
 *
 * 云端存储下会先按 MD5 秒传判断、再走预签名直传；本地存储回落分片上传。
 * 业务接口随后只传 key，不再经后端回传文件字节。
 */
export async function uploadFileToStorage(
  file: File | Blob,
  options: { bizType?: string; fileName?: string; onProgress?: (percent: number) => void } = {}
): Promise<string> {
  const target = file instanceof File
    ? file
    : new File([file], options.fileName || 'upload.bin', { type: file.type || 'application/octet-stream' })
  const result = await uploadByChunks(target, {
    bizType: options.bizType,
    onProgress: options.onProgress
  })
  return result.key
}

/**
 * 分片上传一个文件
 *
 * @param file 待上传文件（图片 / zip / excel 均可）
 */
export async function uploadByChunks(
  file: File,
  options: ChunkUploadOptions = {}
): Promise<ChunkUploadResult> {
  const { bizType, onProgress, onPhase, signal } = options
  let chunkSize = options.chunkSize || DEFAULT_CHUNK_SIZE
  if (chunkSize > MAX_CHUNK_SIZE) chunkSize = MAX_CHUNK_SIZE

  const fileSize = file.size
  const totalChunks = Math.max(1, Math.ceil(fileSize / chunkSize))

  // 1. 切片 + 增量计算整文件 MD5，同时记录每片 chunkHash
  const chunks: Blob[] = []
  const chunkHashes: string[] = []
  const md5Algo = CryptoJS.algo.MD5.create()
  let hashedBytes = 0
  onPhase?.('hashing', 0)

  for (let i = 0; i < totalChunks; i += 1) {
    if (signal?.aborted) throw new ChunkAbortedError()
    const start = i * chunkSize
    const end = Math.min(fileSize, start + chunkSize)
    const blob = file.slice(start, end)
    chunks.push(blob)
    const buf = await readAsArrayBuffer(blob)
    const wordArray = arrayBufferToWordArray(buf)
    md5Algo.update(wordArray)
    chunkHashes.push(CryptoJS.MD5(wordArray).toString())
    hashedBytes += blob.size
    onPhase?.('hashing', Math.min(100, Math.round((hashedBytes / Math.max(1, fileSize)) * 100)))
  }
  const hash = md5Algo.finalize().toString()

  // 大文件上传前先刷新 accessToken：服务端鉴权失败会在读完 body 前断开连接，
  // 浏览器只会报「网络连接异常」，401 刷新重放拿不到响应
  await preflightRefreshToken()

  // 2. init：秒传判断 + 云端直传授权 + 恢复断点
  let initRes: UploadInitResponse = await initUpload({
    hash,
    fileName: file.name,
    fileSize,
    chunkSize,
    bizType: bizType ?? null,
    contentType: file.type || null
  })

  const instantResult = (res: UploadInitResponse): ChunkUploadResult => {
    onPhase?.('uploading', 100)
    onProgress?.(100)
    return {
      key: res.key || '',
      url: res.url || '',
      hash,
      fileName: file.name,
      fileSize,
      provider: 'instant',
      contentType: file.type || null,
      instant: true
    }
  }

  // 秒传命中：直接返回
  if (initRes.instant) return instantResult(initRes)

  // 2.1 云端存储直传：浏览器按预签名地址直接 PUT，完成后后端校验落地并登记记录。
  //     跨域未配置等导致直传失败时回退服务端分片，保证上传可用。
  if (initRes.direct && initRes.uploadUrl) {
    try {
      const contentType = file.type || null
      await putDirect(
        initRes.uploadUrl,
        initRes.uploadHeaders,
        file,
        (percent) => {
          onPhase?.('uploading', percent)
          onProgress?.(percent)
        },
        signal
      )
      onPhase?.('merging')
      const registered = await completeDirectUpload({
        hash,
        fileName: file.name,
        fileSize,
        contentType,
        bizType: bizType ?? null
      })
      onPhase?.('uploading', 100)
      onProgress?.(100)
      return {
        key: registered.key,
        url: registered.url,
        hash: registered.hash,
        fileName: registered.fileName,
        fileSize: registered.fileSize,
        provider: registered.provider,
        contentType: registered.contentType,
        instant: false
      }
    } catch (error) {
      if (error instanceof ChunkAbortedError || signal?.aborted) throw error
      // 直传不可用：重新初始化并禁止直传，走下面的服务端分片流程
      initRes = await initUpload({
        hash,
        fileName: file.name,
        fileSize,
        chunkSize,
        bizType: bizType ?? null,
        contentType: file.type || null,
        direct: false
      })
      if (initRes.instant) return instantResult(initRes)
    }
  }

  const uploadId = initRes.uploadId
  if (!uploadId) throw new Error('上传会话创建失败：uploadId 为空')

  const uploaded = new Set<number>(initRes.uploadedChunks || [])
  let uploadedBytes = uploaded.size * chunkSize
  const safeTotalBytes = Math.max(1, fileSize)

  // 进度按已完成字节数估算（断点续传已含部分字节）
  const emitProgress = () => {
    const percent = Math.min(99, Math.round((uploadedBytes / safeTotalBytes) * 100))
    onPhase?.('uploading', percent)
    onProgress?.(percent)
  }
  emitProgress()

  // 3. 并发上传未完成的分片（网络抖动 / token 过期失败时刷新后重试）
  const uploadChunkWithRetry = async (
    params: Parameters<typeof uploadChunk>[0],
    attempt = 0
  ): Promise<Awaited<ReturnType<typeof uploadChunk>>> => {
    try {
      return await uploadChunk(params)
    } catch (error) {
      if (attempt >= 2 || signal?.aborted) throw error
      await preflightRefreshToken()
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)))
      return uploadChunkWithRetry(params, attempt + 1)
    }
  }

  const pending = chunks.map((_, i) => i).filter((i) => !uploaded.has(i))
  let cursor = 0

  const worker = async (): Promise<void> => {
    while (cursor < pending.length) {
      if (signal?.aborted) {
        await abortUpload(uploadId).catch(() => undefined)
        throw new ChunkAbortedError()
      }
      const index = pending[cursor]
      cursor += 1
      const res = await uploadChunkWithRetry({
        uploadId,
        index,
        chunkHash: chunkHashes[index],
        chunk: chunks[index]
      })
      uploadedBytes = Math.min(fileSize, res.uploadedChunks.length * chunkSize)
      emitProgress()
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, pending.length) }, () => worker())
  await Promise.all(workers)

  // 4. 合并：服务端拼分片并复核整文件 MD5，大文件需要一点时间
  if (signal?.aborted) {
    await abortUpload(uploadId).catch(() => undefined)
    throw new ChunkAbortedError()
  }
  onPhase?.('merging')
  const complete: UploadCompleteResponse = await completeUpload(uploadId)
  onPhase?.('uploading', 100)
  onProgress?.(100)

  return {
    key: complete.key,
    url: complete.url,
    hash: complete.hash,
    fileName: complete.fileName,
    fileSize: complete.fileSize,
    provider: complete.provider,
    contentType: complete.contentType,
    instant: false
  }
}
