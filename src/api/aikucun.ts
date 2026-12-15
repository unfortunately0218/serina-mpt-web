import request from '@/utils/http'
import type { MybatisPage } from './product'

/**
 * 爱库存（aikucun）管理端 API
 *
 * 与后端 /api/admin/aikucun/** 严格对齐：
 * - GET/PUT /api/admin/aikucun/config            配置读写（敏感字段脱敏）
 * - POST    /api/admin/aikucun/connection-test   测试连接
 * - POST    /api/admin/aikucun/auth/token?code=  ISV 授权码换 Token
 * - GET     /api/admin/aikucun/catalog           平台下拉数据（品牌/类目/商品类型/属性）
 * - POST    /api/admin/aikucun/product/preflight | publish | publish-batch | retry/{id}
 * - GET     /api/admin/aikucun/product/status/{productId} | records | records/{id}
 */

// ====================== 类型定义 ======================

/** 发布覆盖参数（默认取系统配置，对话框可编辑） */
export interface AikucunOverrides {
  brandId?: string
  categoryCode?: string
  productTypeCode?: string
  shopCode?: string
  sevenDayReturn?: number
  exchangeGoods?: boolean
  price?: {
    supplyRatio?: number
    crossedRatio?: number
    lowRatio?: number
    crossedUseMarket?: boolean
  }
  /** 颜色 -> 色号（merchantMainPropertyNo）覆盖 */
  colorMsn?: Record<string, string>
  /** 本次上传的颜色（空 = 全部颜色） */
  colors?: string[]
  /** 材质（与 basicProperties 中材质项一致，前后端必填 + ≤30 校验） */
  material?: string
  /** 必填基本属性（性别/季节/单位/原产国等类目属性） */
  basicProperties?: Array<{ code: string; value: string }>
  /** 尺码图：二选一（已有详情图 imageId 或手动上传后的 key） */
  sizeImage?: { imageId?: number; key?: string }
}

/** 图片校验/上传明细 */
export interface AikucunImageResult {
  localUrl: string
  sceneName?: string
  fileId?: string
  /** 详情图等平台已识别图片的 id（尺码图单选时使用） */
  id?: number
  ok: boolean
  error?: string
  /** 图片归属货号（null/undefined 表示款级图） */
  msn?: string | null
}

/** SKU 校验/发布明细 */
export interface AikucunSkuResult {
  barcode: string
  color: string
  size: string
  ok: boolean
  error?: string
}

/** 颜色组（colorMsn 映射）校验明细 */
export interface AikucunGroupResult {
  color: string
  merchantMainPropertyNo: string
  propertyPicCount: number
  skuCount: number
  warnings: string[]
}

/** 文本违禁词命中 */
export interface AikucunForbiddenTextHit {
  word: string
  field: string
  value: string
}

/** 单张将上传图片的违禁词检查结果（hits 为空表示通过） */
export interface AikucunForbiddenImageHit {
  localUrl: string
  sceneName?: string | null
  msn?: string | null
  hits: string[]
}

/** 发布前违禁词检查结果 */
export interface AikucunForbiddenCheckResult {
  passed: boolean
  checkedWords: number
  textHits: AikucunForbiddenTextHit[]
  imageHits: AikucunForbiddenImageHit[]
}

/** 发布弹窗预览：将上传的图片 + 即时违禁词检查 */
export interface AikucunUploadPlan {
  images: AikucunImageResult[]
  forbiddenCheck: AikucunForbiddenCheckResult
}

/** 违禁词配置行 */
export interface AikucunForbiddenWord {
  id: number
  word: string
  category: string
  remark: string
  enabled: boolean
  createTime?: string
  updateTime?: string
}

/** 违禁词新增/编辑 */
export interface AikucunForbiddenWordInput {
  word?: string
  category?: string
  remark?: string
  enabled?: boolean
}

/** preflight / publish / retry 统一结果 */
export interface AikucunPublishResult {
  success: boolean
  productId: number
  osn: string
  itemCode?: string | null
  recordId?: number
  status: string
  env: string
  productName?: string
  groupCount: number
  imageCount: number
  skuCount: number
  imageResults: AikucunImageResult[]
  skuResults: AikucunSkuResult[]
  groupResults: AikucunGroupResult[]
  warnings: string[]
  errors: string[]
  message?: string
  /** 违禁词检查结果（正式发布时返回） */
  forbiddenCheck?: AikucunForbiddenCheckResult | null
}

/** 商品发布状态（无记录时后端返回 null） */
export interface AikucunStatusView {
  recordId: number
  status: string
  itemCode: string | null
  env: string
  createTime: string
  message?: string
}

/** 发布记录分页行 */
export interface AikucunRecordItem {
  id: number
  productId: number
  osn: string
  productName: string
  itemCode: string | null
  status: string
  channelEnv: string
  imageCount: number
  skuCount: number
  errorMessage: string | null
  createdBy: string
  createTime: string
}

/** 配置：key -> value（敏感字段已被后端脱敏） */
export type AikucunConfigMap = Record<string, string>

// ====================== 常量 ======================

/** 敏感凭证 key：GET 时后端脱敏，保存时若值仍为脱敏占位则不回传 */
export const SENSITIVE_AIKUCUN_KEYS = [
  'aikucun.app_secret',
  'aikucun.access_token',
  'aikucun.refresh_token'
] as const

/** 后端脱敏占位符特征 */
export const MASK_AIKUCUN = '****'

// ====================== 配置 ======================

/** 读取爱库存配置（敏感字段已脱敏） */
export function fetchAikucunConfig() {
  return request.get<AikucunConfigMap>({
    url: '/api/admin/aikucun/config'
  })
}

/** 保存爱库存配置（敏感字段为脱敏占位时不要回传） */
export function updateAikucunConfig(data: AikucunConfigMap) {
  return request.put<boolean>({
    url: '/api/admin/aikucun/config',
    data
  })
}

/** 测试连接 */
export function testAikucunConnection() {
  return request.post<{ ok: boolean; message: string }>({
    url: '/api/admin/aikucun/connection-test'
  })
}

/** ISV：用授权码换取 Token（后端落库后刷新配置即可看到脱敏 token） */
export function exchangeAikucunToken(code: string) {
  return request.post<unknown>({
    url: `/api/admin/aikucun/auth/token?code=${encodeURIComponent(code)}`
  })
}

/**
 * 平台下拉数据（数组或树直接透传）：
 * - brands / categories：后端处理落库，前端按 GET catalog 调用
 * - descendant（三级叶子类目，带二级 categoryCode）/ productTypes（带三级 categoryCode）/
 *   properties（类目属性，带三级 categoryCode）：GET 且必须带 categoryCode
 */
export function fetchAikucunCatalog(
  type: 'brands' | 'categories' | 'descendant' | 'productTypes' | 'properties',
  extra?: { categoryCode?: string; parentCode?: string }
) {
  return request.get<unknown>({
    url: '/api/admin/aikucun/catalog',
    params: { type, ...(extra || {}) }
  })
}

/** 爱库存总开关状态（仅登录、非 admin 也可访问） */
export interface AikucunStatus {
  enabled: boolean
  configured: boolean
  env: string
}

/** 查询爱库存总开关/配置状态（用于商品列表入口显隐） */
export function fetchAikucunStatus() {
  return request.get<AikucunStatus>({
    url: '/api/aikucun/status'
  })
}

// ====================== 违禁词 ======================

/** 违禁词分页 */
export function fetchAikucunForbiddenWords(params: {
  pageNum: number
  pageSize: number
  keyword?: string
}) {
  return request.get<{ total: number; records: AikucunForbiddenWord[] }>({
    url: '/api/admin/aikucun/forbidden-words',
    params
  })
}

export function createAikucunForbiddenWord(data: AikucunForbiddenWordInput) {
  return request.post<number>({
    url: '/api/admin/aikucun/forbidden-words',
    data
  })
}

export function updateAikucunForbiddenWord(id: number, data: AikucunForbiddenWordInput) {
  return request.put<boolean>({
    url: `/api/admin/aikucun/forbidden-words/${id}`,
    data
  })
}

export function deleteAikucunForbiddenWord(id: number) {
  return request.del<boolean>({
    url: `/api/admin/aikucun/forbidden-words/${id}`
  })
}

/** 批量新增（每行/逗号/顿号分隔由前端拆分） */
export function batchCreateAikucunForbiddenWords(data: {
  words: string[]
  category?: string
  remark?: string
}) {
  return request.post<number>({
    url: '/api/admin/aikucun/forbidden-words/batch',
    data
  })
}

// ====================== 商品发布 ======================

/** 计算将上传的图片清单 + 即时违禁词检查（不触发平台上传/发布） */
export function fetchAikucunUploadPlan(data: { productId: number; overrides?: AikucunOverrides }) {
  return request.post<AikucunUploadPlan>({
    url: '/api/admin/aikucun/product/upload-plan',
    data
  })
}

/** 发布前校验（不落库） */
export function preflightAikucun(data: { productId: number; overrides?: AikucunOverrides }) {
  return request.post<AikucunPublishResult>({
    url: '/api/admin/aikucun/product/preflight',
    data
  })
}

/** 单个发布 */
export function publishAikucun(data: { productId: number; overrides?: AikucunOverrides }) {
  return request.post<AikucunPublishResult>({
    url: '/api/admin/aikucun/product/publish',
    data,
    timeout: 120000
  })
}

/** 批量发布（按顺序逐个执行，返回逐条结果） */
export function publishAikucunBatch(data: { productIds: number[]; overrides?: AikucunOverrides }) {
  return request.post<AikucunPublishResult[]>({
    url: '/api/admin/aikucun/product/publish-batch',
    data,
    timeout: 300000
  })
}

/** 按发布记录重试（失败图片/SKU 补传） */
export function retryAikucun(recordId: number) {
  return request.post<AikucunPublishResult>({
    url: `/api/admin/aikucun/product/retry/${recordId}`,
    timeout: 120000
  })
}

/** 单个商品的爱库存发布状态（无记录返回 null） */
export function fetchAikucunPublishStatus(productId: number) {
  return request.get<AikucunStatusView | null>({
    url: `/api/admin/aikucun/product/status/${productId}`
  })
}

/** @deprecated 旧名别名，统一使用 fetchAikucunPublishStatus */
export const fetchAikucunProductStatus = fetchAikucunPublishStatus

/** 发布记录分页 */
export function fetchAikucunRecords(params: { pageNum?: number; pageSize?: number }) {
  return request.get<MybatisPage<AikucunRecordItem>>({
    url: '/api/admin/aikucun/product/records',
    params
  })
}

/** 发布记录详情 */
export function fetchAikucunRecord(id: number) {
  return request.get<AikucunPublishResult>({
    url: `/api/admin/aikucun/product/records/${id}`
  })
}
