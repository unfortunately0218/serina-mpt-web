import request from '@/utils/http'

/** 自动化流程 API */

export interface AutomationScriptItem {
  id: number
  name: string
  description: string
  scriptType: 'FLOW' | 'JS'
  owner: string
  visibility: 'PRIVATE' | 'PUBLIC'
  libraryId?: number | null
  libraryName?: string | null
  tags: string
  inputsJson?: string | null
  createTime?: string | null
  updateTime?: string | null
}

export interface AutomationScriptDetail extends AutomationScriptItem {
  flowJson?: string | null
  jsCode?: string | null
}

export interface AutomationScriptSaveBody {
  name: string
  description?: string
  scriptType: 'FLOW' | 'JS'
  flowJson?: string | null
  jsCode?: string | null
  inputsJson?: string | null
  tags?: string
  libraryId?: number | null
}

export interface AutomationLibraryItem {
  id: number
  name: string
  description: string
  owner: string
  scriptCount: number
  createTime?: string | null
}

export interface AutomationShareItem {
  id: number
  shareType: 'SCRIPT' | 'SCHEDULE'
  scriptId: number
  scriptName: string
  fromUser: string
  toUser: string
  message: string
  scheduleJson?: string | null
  status: string
  createTime?: string | null
}

export interface AutomationScheduleItem {
  id: number
  name: string
  scriptId: number
  scriptName: string
  cron: string
  enabled: number
  paramsJson?: string | null
  lastRunAt?: string | null
  lastStatus?: string | null
  lastError?: string | null
  nextRunAt?: string | null
  createTime?: string | null
}

export interface AutomationRunLogItem {
  id: number
  scriptId: number
  scriptName: string
  scheduleId?: number | null
  owner: string
  triggerType: 'MANUAL' | 'SCHEDULE'
  status: 'RUNNING' | 'SUCCESS' | 'FAILED'
  inputJson?: string | null
  outputJson?: string | null
  errorMessage?: string | null
  startedAt?: string | null
  finishedAt?: string | null
  durationMs?: number | null
}

export interface AutomationDatasetFilter {
  key: string
  label: string
  type: string
  ops: string[]
  options: string[]
  placeholder: string
}

export interface AutomationDatasetField {
  key: string
  label: string
}

export interface AutomationDatasetInfo {
  key: string
  name: string
  description: string
  fields: AutomationDatasetField[]
  filters: AutomationDatasetFilter[]
}

export function fetchMyScripts() {
  return request.get<AutomationScriptItem[]>({ url: '/api/automation/scripts' })
}

/** 定时任务选择脚本用：只返回本人脚本的精简字段 */
export function fetchOwnedScripts() {
  return request.get<Array<{ id: number; name: string; scriptType: string; inputsJson?: string | null }>>({
    url: '/api/automation/scripts/own'
  })
}

export function fetchPublicScripts(params: { keyword?: string; libraryId?: number }) {
  return request.get<AutomationScriptItem[]>({ url: '/api/automation/scripts/public', params })
}

export function fetchScriptDetail(id: number) {
  return request.get<AutomationScriptDetail>({ url: `/api/automation/scripts/${id}` })
}

export function createScript(data: AutomationScriptSaveBody) {
  return request.post<number>({ url: '/api/automation/scripts', data, showSuccessMessage: true })
}

export function updateScript(id: number, data: AutomationScriptSaveBody) {
  return request.put<boolean>({ url: `/api/automation/scripts/${id}`, data, showSuccessMessage: true })
}

export function deleteScript(id: number) {
  return request.del<boolean>({ url: `/api/automation/scripts/${id}` })
}

export function copyPublicScript(id: number) {
  return request.post<number>({ url: `/api/automation/scripts/${id}/copy`, showSuccessMessage: true })
}

export function runScript(id: number, inputs: Record<string, any> = {}) {
  return request.post<number>({ url: `/api/automation/scripts/${id}/run`, data: { inputs } })
}

export function fetchLibraries() {
  return request.get<AutomationLibraryItem[]>({ url: '/api/automation/libraries' })
}

export function createLibrary(data: { name: string; description?: string }) {
  return request.post<number>({ url: '/api/automation/libraries', data, showSuccessMessage: true })
}

export function deleteLibrary(id: number) {
  return request.del<boolean>({ url: `/api/automation/libraries/${id}` })
}

export function fetchShareInbox() {
  return request.get<AutomationShareItem[]>({ url: '/api/automation/shares/inbox' })
}

export interface AutomationShareUser {
  username: string
  nickname?: string | null
}

export function fetchShareUsers(keyword?: string) {
  return request.get<AutomationShareUser[]>({
    url: '/api/automation/shares/users',
    params: keyword ? { keyword } : undefined
  })
}

export function shareAutomation(data: {
  scriptId: number
  shareType: 'SCRIPT' | 'SCHEDULE'
  scheduleId?: number
  toUsers: string[]
  message?: string
}) {
  return request.post<number>({ url: '/api/automation/shares', data, showSuccessMessage: true })
}

export function acceptShare(id: number) {
  return request.post<number>({ url: `/api/automation/shares/${id}/accept`, showSuccessMessage: true })
}

export function rejectShare(id: number) {
  return request.post<boolean>({ url: `/api/automation/shares/${id}/reject`, showSuccessMessage: true })
}

export function fetchSchedules() {
  return request.get<AutomationScheduleItem[]>({ url: '/api/automation/schedules' })
}

export function createSchedule(data: {
  name: string
  scriptId: number
  cron: string
  enabled: number
  paramsJson?: string | null
}) {
  return request.post<number>({ url: '/api/automation/schedules', data, showSuccessMessage: true })
}

export function updateSchedule(id: number, data: {
  name: string
  scriptId: number
  cron: string
  enabled: number
  paramsJson?: string | null
}) {
  return request.put<boolean>({ url: `/api/automation/schedules/${id}`, data, showSuccessMessage: true })
}

export function deleteSchedule(id: number) {
  return request.del<boolean>({ url: `/api/automation/schedules/${id}` })
}

export function toggleSchedule(id: number, enabled: boolean) {
  return request.post<boolean>({ url: `/api/automation/schedules/${id}/toggle?enabled=${enabled}` })
}

export function runScheduleNow(id: number) {
  return request.post<number>({ url: `/api/automation/schedules/${id}/run` })
}

export function fetchCronNext(cron: string) {
  return request.get<string[]>({ url: '/api/automation/schedules/cron/next', params: { cron } })
}

export function fetchRunLogs(params: {
  pageNum: number
  pageSize: number
  status?: string
  scriptId?: number
}) {
  return request.get<Api.Common.PaginatedResponse<AutomationRunLogItem>>({
    url: '/api/automation/logs',
    params
  })
}

export function fetchRunLogDetail(id: number) {
  return request.get<AutomationRunLogItem>({ url: `/api/automation/logs/${id}` })
}

export function fetchDatasets() {
  return request.get<AutomationDatasetInfo[]>({ url: '/api/automation/datasets' })
}
