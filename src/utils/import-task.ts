import request from '@/utils/http'

/**
 * 通用异步导入任务轮询
 *
 * 所有导入接口现在都只做「落文件 + 入队」后返回 taskId，
 * 解析由后端 MQ worker 完成，前端拿到 taskId 后轮询本模块，
 * 任务完成时把 result_json 解析成原来的业务结果返回，
 * 因此页面无需感知异步细节（仍按 await importXxx(file) 拿结果）。
 */
export interface ImportTaskInfo {
  id: number
  taskType: string
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  fileName?: string
  resultJson?: string | null
  errorMessage?: string | null
  createTime?: string
  updateTime?: string
}

export function fetchImportTask(id: number) {
  return request.get<ImportTaskInfo>({ url: `/api/import-tasks/${id}` })
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * 等待异步导入完成
 *
 * @param taskId 提交导入时返回的任务ID
 * @param options intervalMs 初始轮询间隔；timeoutMs 最长等待时间
 * @returns result_json 解析后的业务结果（与原同步接口返回结构一致）
 */
export async function awaitImportResult<T>(
  taskId: number,
  options: { intervalMs?: number; timeoutMs?: number } = {}
): Promise<T> {
  let interval = options.intervalMs ?? 1000
  const timeoutMs = options.timeoutMs ?? 30 * 60 * 1000
  const startedAt = Date.now()

  // eslint-disable-next-line no-constant-condition
  while (true) {
    await sleep(interval)
    const task = await fetchImportTask(taskId)
    if (task.status === 'COMPLETED') {
      if (!task.resultJson) throw new Error('导入任务已完成，但未返回结果')
      return JSON.parse(task.resultJson) as T
    }
    if (task.status === 'FAILED') {
      throw new Error(task.errorMessage || '导入执行失败')
    }
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error('导入任务执行超时，请稍后在导入任务中查看结果')
    }
    // 长任务逐步放慢轮询，避免频繁请求
    interval = Math.min(interval + 400, 5000)
  }
}
