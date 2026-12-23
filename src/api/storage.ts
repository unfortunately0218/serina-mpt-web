import request from '@/utils/http'

/**
 * 分片上传 / 存储相关接口
 *
 * 与后端 /api/storage/upload 对齐（需登录 + 签名，http 已处理）。
 */

/** 初始化上传请求体 */
export interface UploadInitRequest {
  /** 整文件 MD5（前端逐片增量计算） */
  hash: string
  /** 原始文件名（含扩展名） */
  fileName: string
  /** 文件总大小（字节） */
  fileSize: number
  /** 每片大小（字节） */
  chunkSize: number
  /** 业务类型：archive/excel、archive/zip、product-image 等 */
  bizType?: string | null
  /** 内容类型 */
  contentType?: string | null
  /**
   * 是否允许云端直传（默认 true）；
   * 直传因跨域/签名不可用时前端回传 false 重新初始化，走服务端分片
   */
  direct?: boolean
}

/** 初始化上传响应 */
export interface UploadInitResponse {
  /** true 即秒传，uploadId 为空，直接用 url/key */
  instant: boolean
  uploadId?: string | null
  url?: string | null
  key?: string | null
  fileName: string
  fileSize: number
  chunkSize: number
  totalChunks: number
  /** 已上传分片下标（断点续传） */
  uploadedChunks: number[]
  /** true 表示云端存储直传：把文件 PUT 到 uploadUrl 后再回传 direct-complete */
  direct?: boolean
  uploadUrl?: string | null
  /** 直传时必须原样携带的请求头（参与签名） */
  uploadHeaders?: Record<string, string>
  /** 预签名有效秒数 */
  expiresIn?: number
}

/** 直传完成回传请求 */
export interface DirectUploadCompleteRequest {
  hash: string
  fileName: string
  fileSize: number
  contentType?: string | null
  bizType?: string | null
}

/** 单片上传响应 */
export interface ChunkUploadResponse {
  uploadId: string
  index: number
  uploadedChunks: number[]
  finished: boolean
}

/** 合并完成响应 */
export interface UploadCompleteResponse {
  key: string
  url: string
  hash: string
  fileName: string
  fileSize: number
  provider: string
  contentType?: string | null
}

/** 初始化上传会话（秒传判断 + 恢复断点） */
export function initUpload(data: UploadInitRequest) {
  return request.post<UploadInitResponse>({
    url: '/api/storage/upload/init',
    data,
    timeout: 30_000
  })
}

/**
 * 上传单个分片（multipart）
 *
 * uploadId / index / chunkHash 作为表单字段随 file 一起提交，与后端 @RequestParam 对齐。
 * 默认 15s 超时对 5MB 分片在弱网/服务端落盘慢时偏紧，这里放宽到 120s。
 */
export function uploadChunk(params: {
  uploadId: string
  index: number
  chunkHash?: string
  chunk: Blob
}) {
  const form = new FormData()
  form.append('uploadId', params.uploadId)
  form.append('index', String(params.index))
  if (params.chunkHash) form.append('chunkHash', params.chunkHash)
  form.append('file', params.chunk)
  return request.post<ChunkUploadResponse>({
    url: '/api/storage/upload/chunk',
    data: form,
    timeout: 120_000
  })
}

/** 合并分片（uploadId 走 query，避免被 http 客户端误并入 body）；大文件合并且云存储上传耗时长 */
export function completeUpload(uploadId: string) {
  return request.post<UploadCompleteResponse>({
    url: `/api/storage/upload/complete?uploadId=${encodeURIComponent(uploadId)}`,
    timeout: 300_000
  })
}

/** 直传完成回传：服务端校验对象已落地后登记去重记录 */
export function completeDirectUpload(data: DirectUploadCompleteRequest) {
  return request.post<UploadCompleteResponse>({
    url: '/api/storage/upload/direct-complete',
    data,
    timeout: 30_000
  })
}

/** 取消上传会话 */
export function abortUpload(uploadId: string) {
  return request.post<boolean>({
    url: `/api/storage/upload/abort?uploadId=${encodeURIComponent(uploadId)}`
  })
}

/** 查询上传会话状态（已上传分片） */
export function getUploadStatus(uploadId: string) {
  return request.get<UploadInitResponse>({
    url: '/api/storage/upload/status',
    params: { uploadId }
  })
}

// ====================== 存储迁移 ======================

/** 迁移请求 */
export interface StorageMigrationRequest {
  /** auto / local / aliyun / tencent；不传或 auto 表示自动识别 */
  sourceProvider?: string | null
  /** 目标存储；不传表示当前配置的存储 */
  targetProvider?: string | null
  deleteSource?: boolean
  switchProvider?: boolean
}

/** 按源存储分组的预览统计 */
export interface MigrationProviderStat {
  provider: string
  label: string
  files: number
  refs: number
}

/** 迁移预览 */
export interface StorageMigrationPreview {
  targetProvider: string
  targetLabel: string
  currentProvider: string
  totalFiles: number
  totalRefs: number
  alreadyTarget: number
  externalRefs: number
  sources: MigrationProviderStat[]
}

/** 迁移任务进度 */
export interface StorageMigrationStatus {
  id: string
  status: 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
  /** 已请求中止、等待当前文件处理结束 */
  cancelling: boolean
  targetProvider: string
  targetLabel: string
  currentProvider: string
  percent: number
  total: number
  processed: number
  migrated: number
  skipped: number
  failed: number
  message: string
  switched: boolean
  startedAt: number
  finishedAt?: number | null
  errors: string[]
}

/** 扫描待迁移文件（只读） */
export function previewStorageMigration(data: StorageMigrationRequest) {
  return request.post<StorageMigrationPreview>({
    url: '/api/storage/migration/preview',
    data
  })
}

/** 启动异步迁移 */
export function startStorageMigration(data: StorageMigrationRequest) {
  return request.post<StorageMigrationStatus>({
    url: '/api/storage/migration/start',
    data
  })
}

/** 请求中止正在运行的迁移 */
export function cancelStorageMigration(id: string) {
  return request.post<StorageMigrationStatus>({
    url: `/api/storage/migration/cancel?id=${encodeURIComponent(id)}`
  })
}

/** 查询迁移进度 */
export function getStorageMigrationStatus(id: string) {
  return request.get<StorageMigrationStatus>({
    url: '/api/storage/migration/status',
    params: { id }
  })
}

/** 最近一次迁移任务（页面刷新后恢复） */
export function getLatestStorageMigration() {
  return request.get<StorageMigrationStatus | null>({
    url: '/api/storage/migration/latest'
  })
}
