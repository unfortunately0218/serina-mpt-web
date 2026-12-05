import request from '@/utils/http'
import type { MybatisPage } from './product'

/**
 * 系统操作日志（/api/admin/operation-logs）
 * 由后端 AOP 自动记录后台写操作、登录/退出与前端页面访问埋点。
 */

export type OperationLogType = 'OPERATION' | 'AUTH' | 'PAGE_VIEW'

export interface OperationLogItem {
  id: number
  userId?: number | null
  username?: string | null
  module: string
  action: string
  logType: OperationLogType | string
  requestMethod?: string | null
  requestUri?: string | null
  controllerMethod?: string | null
  params?: string | null
  ip?: string | null
  userAgent?: string | null
  status: number
  errorMsg?: string | null
  durationMs: number
  createTime?: string | null
}

export interface OperationLogPageParams {
  pageNum: number
  pageSize: number
  username?: string
  module?: string
  action?: string
  logType?: string
  status?: number | ''
  keyword?: string
  startDate?: string
  endDate?: string
}

/** 分页查询操作日志 */
export function fetchOperationLogPage(params: OperationLogPageParams) {
  return request.get<MybatisPage<OperationLogItem>>({
    url: '/api/admin/operation-logs/page',
    params
  })
}

/** 已记录过的模块（筛选下拉） */
export function fetchOperationLogModules() {
  return request.get<string[]>({
    url: '/api/admin/operation-logs/modules'
  })
}

/** 页面访问埋点（失败静默，不提示用户） */
export function reportPageView(data: { path: string; title?: string }) {
  return request.post<boolean>({
    url: '/api/admin/operation-logs/page-view',
    data,
    showErrorMessage: false
  })
}
