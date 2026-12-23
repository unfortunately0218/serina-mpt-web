import request from '@/utils/http'
import type { StorageDownloadFile } from '@/utils/download'

/**
 * 平台款式重复度 API
 *
 * 与后端 /api/product/style-duplicate/** 对齐：
 * - GET /details  两平台对比汇总 + 明细分页（权限 product:style-duplicate:view）
 * - GET /export   导出当前筛选口径明细 xlsx（权限 product:style-duplicate:export）
 */

export type StyleDuplicatePlatform = 'vip' | 'tmall' | 'jd' | 'pdd' | 'pdd_non_regular' | 'aikucun'

export type StyleDuplicateScope = 'all' | 'duplicate' | 'onlineDuplicate'

export interface StyleDuplicatePlatformInfo {
  code: StyleDuplicatePlatform | string
  name: string
  styleCount: number
  onlineCount: number
}

export interface StyleDuplicateSummary {
  platformA: StyleDuplicatePlatformInfo
  platformB: StyleDuplicatePlatformInfo
  totalUnion: number
  totalIntersection: number
  totalDuplicateRate: number
  onlineUnion: number
  onlineIntersection: number
  onlineDuplicateRate: number
  onlyACount: number
  onlyBCount: number
  onlineOnlyACount: number
  onlineOnlyBCount: number
}

export interface StyleDuplicateDetail {
  productId: number | null
  osn: string
  name: string
  category: string
  brandName: string
  inA: boolean
  inB: boolean
  statusA: string | null
  onlineA: boolean
  statusB: string | null
  onlineB: boolean
  duplicate: boolean
  onlineDuplicate: boolean
}

export interface StyleDuplicatePage {
  summary: StyleDuplicateSummary
  total: number
  records: StyleDuplicateDetail[]
}

export interface StyleDuplicateQuery {
  platformA: StyleDuplicatePlatform
  platformB: StyleDuplicatePlatform
  scope?: StyleDuplicateScope
  keyword?: string
  pageNum?: number
  pageSize?: number
}

export interface StyleDuplicateExportQuery {
  platformA: StyleDuplicatePlatform
  platformB: StyleDuplicatePlatform
  scope?: StyleDuplicateScope
  keyword?: string
}

/** 查询两平台款式重复度汇总与明细分页 */
export function fetchStyleDuplicateDetails(params: StyleDuplicateQuery) {
  return request.get<StyleDuplicatePage>({
    url: '/api/product/style-duplicate/details',
    params
  })
}

/** 导出当前筛选口径的重复度明细（后端生成 xlsx 并落存储，返回下载地址） */
export function exportStyleDuplicateDetails(params: StyleDuplicateExportQuery) {
  return request.get<StorageDownloadFile>({
    url: '/api/product/style-duplicate/export',
    params
  })
}
