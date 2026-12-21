import request from '@/utils/http'
import type { StorageDownloadFile } from '@/utils/download'
import { awaitImportResult } from '@/utils/import-task'
import { uploadFileToStorage } from '@/utils/chunkUpload'

/**
 * 唯品会活动计划（/api/compass/activity-plan）
 * 一行对应一个子计划；主计划字段在导入时由合并单元格向下填充。
 */
export interface VipActivityPlan {
  id?: number
  mainPlanId: string
  mainPlanName: string
  activityDesc?: string | null
  subPlanId?: string | null
  subPlanName: string
  /** 价格等级（活动等级）：超白金new / 白金等级 / 黄金等级 / 特批活动；"-" 表示未分级 */
  priceLevel: string
  activityType: string
  /** 活动开始时间，精确到秒（ISO：2026-09-20T20:00:00） */
  startDate: string
  /** 活动结束时间，精确到秒（ISO） */
  endDate: string
  remark: string
  source?: 'IMPORT' | 'MANUAL'
  createTime?: string | null
  updateTime?: string | null
}

export interface VipActivityPlanPage {
  records: VipActivityPlan[]
  total: number
  current: number
  size: number
  pages: number
}

export interface VipActivityPlanParams {
  pageNum?: number
  pageSize?: number
  keyword?: string
  activityType?: string
  priceLevel?: string
  /** UPCOMING 未开始 / ONGOING 进行中 / ENDED 已结束 */
  status?: string
  startDate?: string
  endDate?: string
  mainPlanIds?: string[]
  subPlanIds?: string[]
}

export interface VipActivityPlanOptionItem {
  id: string
  name: string
}

export interface VipActivityPlanOptions {
  activityTypes: string[]
  priceLevels: string[]
  mainPlans: VipActivityPlanOptionItem[]
  subPlans: VipActivityPlanOptionItem[]
}

export interface VipActivityPlanGanttData extends VipActivityPlanOptions {
  plans: VipActivityPlan[]
}

export interface VipActivityPlanImportResult {
  success: boolean
  message: string
  totalRows: number
  inserted: number
  updated: number
  errors: string[]
}

export function fetchActivityPlanPage(params: VipActivityPlanParams) {
  return request.get<VipActivityPlanPage>({
    url: '/api/compass/activity-plan/page',
    params,
    paramsSerializer: { indexes: null }
  })
}

export function fetchActivityPlanOptions() {
  return request.get<VipActivityPlanOptions>({ url: '/api/compass/activity-plan/options' })
}

export function fetchActivityPlanGantt(params: VipActivityPlanParams) {
  return request.get<VipActivityPlanGanttData>({
    url: '/api/compass/activity-plan/gantt',
    params,
    paramsSerializer: { indexes: null }
  })
}

/** 导出甘特图 Excel（甘特图色块 + 活动明细两个 sheet） */
export function exportActivityPlanGantt(params: VipActivityPlanParams) {
  return request.get<StorageDownloadFile>({
    url: '/api/compass/activity-plan/gantt/export',
    params,
    paramsSerializer: { indexes: null }
  })
}

export function createActivityPlan(data: VipActivityPlan) {
  return request.post<number>({ url: '/api/compass/activity-plan', data })
}

export function updateActivityPlan(data: VipActivityPlan) {
  return request.put<boolean>({ url: '/api/compass/activity-plan', data })
}

export function updateActivityPlanRemark(id: number, remark: string) {
  return request.put<boolean>({
    url: '/api/compass/activity-plan/remark',
    data: { id, remark }
  })
}

export function deleteActivityPlan(id: number) {
  return request.del<boolean>({ url: `/api/compass/activity-plan/${id}` })
}

export async function importActivityPlan(file: File) {
  const key = await uploadFileToStorage(file, { bizType: 'import/vip-activity-plan' })
  const taskId = await request.post<number>({
    url: `/api/compass/activity-plan/import/key?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(file.name)}`,
    timeout: 120000
  })
  return awaitImportResult<VipActivityPlanImportResult>(taskId)
}

/** 下载导入模板（表头与导入解析字段一致） */
export function downloadActivityPlanTemplate() {
  return request.getBlob({ url: '/api/compass/activity-plan/import/template' })
}
