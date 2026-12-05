/** 服务监控通用格式化工具 */

/** 字节数转可读大小 */
export function fmtBytes(bytes?: number | null): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return '-'
  if (bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[index]}`
}

/** 秒数转「x天x小时x分」 */
export function fmtDuration(seconds?: number | null): string {
  if (seconds === null || seconds === undefined || seconds < 0) return '-'
  const total = Math.floor(seconds)
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  if (days > 0) return `${days} 天 ${hours} 小时`
  if (hours > 0) return `${hours} 小时 ${minutes} 分`
  if (minutes > 0) return `${minutes} 分`
  return `${total} 秒`
}

/** 0~1 的比例转百分比（保留小数） */
export function fmtLoad(load?: number | null, digits = 1): string {
  if (load === null || load === undefined || load < 0) return '-'
  return `${(load * 100).toFixed(digits)}%`
}

/** 百分数（已是 0~100）*/
export function fmtPercent(value?: number | null, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  return `${value.toFixed(digits)}%`
}

/** 毫秒数 */
export function fmtMs(ms?: number | null): string {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return '-'
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`
  return `${ms.toFixed(ms >= 10 ? 0 : 1)} ms`
}

/** 时间戳转本地时间文本 */
export function fmtTime(timestamp?: number | null): string {
  if (!timestamp || timestamp <= 0) return '-'
  const date = new Date(timestamp)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** 整数千分位 */
export function fmtInt(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  return value.toLocaleString('zh-CN')
}

/** 使用率对应颜色：<70 正常，<90 警告，其余危险 */
export function usageColor(percent?: number | null): string {
  if (percent === null || percent === undefined) return 'var(--el-text-color-secondary)'
  if (percent >= 90) return 'var(--el-color-danger)'
  if (percent >= 70) return 'var(--el-color-warning)'
  return 'var(--el-color-success)'
}

/** 使用率对应进度条状态 */
export function usageStatus(percent?: number | null): 'success' | 'warning' | 'exception' {
  if (percent === null || percent === undefined) return 'success'
  if (percent >= 90) return 'exception'
  if (percent >= 70) return 'warning'
  return 'success'
}
