import type { WorkBook } from 'xlsx'

export type AnalysisCell = string | number | boolean | null | undefined

export interface AnalysisSheet {
  /** 工作表名称，超过 31 字会截断，非法字符会被替换 */
  name: string
  /** 行数据，第一行通常为表头 */
  rows: AnalysisCell[][]
  /** 数字格式，键为列下标（从 0 开始） */
  formats?: Record<number, string>
}

export const ANALYSIS_FORMATS = {
  integer: '#,##0',
  amount: '#,##0.00',
  percent: '0.00"%"',
  percent1: '0.0"%"'
}

const COMPARE_MODE_LABELS: Record<string, string> = {
  prev: '前一周期',
  lastMonth: '上月同期',
  lastYear: '去年同期',
  none: '不对比'
}

export function compareModeLabel(mode?: string | null) {
  if (!mode) return '-'
  return COMPARE_MODE_LABELS[mode] ?? mode
}

/** 数值四舍五入，避免浮点尾差直接写入 Excel */
export function analysisNumber(value?: number | null, digits = 2) {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n)) return 0
  const factor = 10 ** digits
  return Math.round(n * factor) / factor
}

export function exportTimeText(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function textWidth(text: string) {
  let width = 0
  for (const char of text) {
    width += char.charCodeAt(0) > 255 ? 2 : 1
  }
  return width
}

function buildColumns(sheet: AnalysisSheet) {
  const colCount = sheet.rows.reduce((max, row) => Math.max(max, row.length), 0)
  return Array.from({ length: colCount }, (_, col) => {
    let max = 8
    for (const row of sheet.rows) {
      const value = row[col]
      if (value === null || value === undefined) continue
      const suffix = typeof value === 'number' && sheet.formats?.[col]?.includes('"%"') ? '%' : ''
      max = Math.max(max, textWidth(`${value}${suffix}`))
    }
    return { wch: Math.min(Math.max(max + 2, 10), 40) }
  })
}

function sheetName(name: string, used: Set<string>) {
  const base =
    (name || 'Sheet')
      .replace(/[[\]:*?/\\]/g, ' ')
      .trim()
      .slice(0, 31) || 'Sheet'
  let candidate = base
  let index = 2
  while (used.has(candidate)) {
    const suffix = `(${index})`
    candidate = `${base.slice(0, 31 - suffix.length)}${suffix}`
    index += 1
  }
  used.add(candidate)
  return candidate
}

function fileName(name: string) {
  const base = (name || '导出数据').replace(/[\\/:*?"<>|]/g, '_').trim() || '导出数据'
  return base.toLowerCase().endsWith('.xlsx') ? base : `${base}.xlsx`
}

/**
 * 图表数据工作表：首列为分类轴 / 图例项，其后每列对应一个系列。
 * 分析页的图表统一按此结构随主表一起导出，便于在 Excel 中直接复原图表。
 */
export function seriesSheet(
  name: string,
  axisHeader: string,
  axisValues: AnalysisCell[],
  series: { name: string; values: AnalysisCell[]; format?: string }[]
): AnalysisSheet {
  const formats: Record<number, string> = {}
  series.forEach((item, index) => {
    if (item.format) formats[index + 1] = item.format
  })
  return {
    name,
    rows: [
      [axisHeader, ...series.map((item) => item.name)],
      ...axisValues.map((axisValue, index) => [
        axisValue,
        ...series.map((item) => item.values[index] ?? null)
      ])
    ],
    formats: Object.keys(formats).length ? formats : undefined
  }
}

/** 浏览器端生成多 Sheet Excel 并下载；xlsx / file-saver 按需加载 */
export async function exportAnalysisSheets(filename: string, sheets: AnalysisSheet[]) {
  const usable = sheets.filter((sheet) => sheet.rows.length > 0)
  if (!usable.length) throw new Error('暂无可导出的数据')

  const XLSX = await import('xlsx')
  const fileSaver = await import('file-saver')
  const saveAs = fileSaver.default || fileSaver.saveAs

  const workbook: WorkBook = XLSX.utils.book_new()
  const usedNames = new Set<string>()

  usable.forEach((sheet) => {
    const worksheet = XLSX.utils.aoa_to_sheet(sheet.rows)
    worksheet['!cols'] = buildColumns(sheet)
    if (sheet.formats) {
      const range = XLSX.utils.decode_range(worksheet['!ref'] ?? 'A1')
      for (let row = range.s.r; row <= range.e.r; row += 1) {
        Object.entries(sheet.formats).forEach(([col, format]) => {
          const cell = worksheet[XLSX.utils.encode_cell({ r: row, c: Number(col) })]
          if (cell?.t === 'n') cell.z = format
        })
      }
    }
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName(sheet.name, usedNames))
  })

  const buffer = XLSX.write(workbook, {
    bookType: 'xlsx',
    type: 'array',
    compression: true
  }) as ArrayBuffer

  saveAs(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }),
    fileName(filename)
  )
}
