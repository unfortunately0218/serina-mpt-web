/** 日销数据展示格式化 */
export function formatInt(value: unknown): string {
  if (value === null || value === undefined || value === '') return '-'
  const num = Number(value)
  if (!Number.isFinite(num)) return String(value)
  return Math.round(num).toLocaleString('zh-CN')
}

export function formatDecimal(value: unknown, digits = 2): string {
  if (value === null || value === undefined || value === '') return '-'
  const num = Number(value)
  if (!Number.isFinite(num)) return String(value)
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })
}

/** 比率已按百分比存储（65.53 表示 65.53%） */
export function formatPercent(value: unknown, digits = 2): string {
  if (value === null || value === undefined || value === '') return '-'
  const num = Number(value)
  if (!Number.isFinite(num)) return String(value)
  return `${num.toFixed(digits)}%`
}

export function formatDateTime(value: unknown): string {
  if (value === null || value === undefined || value === '') return '-'
  return String(value).replace('T', ' ').slice(0, 19)
}
