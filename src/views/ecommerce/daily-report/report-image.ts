/** 电商日报表：Canvas 渲染完整表格，供复制/下载图片使用 */

export interface DailyReportImageRow {
  rowType: 'shop' | 'total'
  groupName: string
  shopCode: string
  daySales: number
  groupDay: number | null
  monthSales: number
  groupMonth: number | null
  monthTarget: number | null
  monthRate: number | null
  yearTarget: number | null
  yearRate: number | null
  lastWeekSales: number
  lastWeekRate: number | null
  lastYearSales: number
  lastYearRate: number | null
  groupFirst: boolean
  groupSize: number
}

export interface DailyReportImageHeaders {
  groupName: string
  channel: string
  daySales: string
  dayGroup: string
  monthSales: string
  monthGroup: string
  monthTarget: string
  monthRate: string
  yearTarget: string
  yearRate: string
  lastWeekSales: string
  lastWeekRate: string
  lastYearSales: string
  lastYearRate: string
  total: string
}

export interface DailyReportImageBanner {
  dateLabel: string
  dateText: string
  monthEndText: string
  monthProgressLabel: string
  monthProgressText: string
  yearProgressLabel: string
  yearProgressText: string
}

const COL_WIDTH = 110
const BANNER_HEIGHT = 32
const HEADER_HEIGHT = 32
const ROW_HEIGHT = 34
const COLS = 14
const YELLOW_COLS = new Set([3, 5, 11, 13])

const BORDER_COLOR = '#000000'
const WHITE_BG = '#ffffff'
const YELLOW_DATE = '#ffff00'
const YELLOW_BG = '#ffe699'
const TEXT_COLOR = '#000000'
/** 与页面一致：数字用 DIN，中文回退苹方 */
const FONT_STACK = '"DIN", "PingFang", "PingFang SC", "Microsoft YaHei", Arial, sans-serif'

const formatMoney = (value?: number | null) => {
  if (value == null) return '-'
  const num = Number(value)
  const text = (num / (Math.abs(num) > 10000 ? 10000 : 1)).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  return Math.abs(num) > 10000 ? `${text}万` : text
}

const formatRate = (value?: number | null) => (value == null ? '-' : `${Number(value).toFixed(2)}%`)

interface CellOptions {
  align?: 'left' | 'center' | 'right'
  bold?: boolean
  bg?: string
  header?: boolean
  border?: boolean
}

const drawCell = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  text: string,
  options: CellOptions = {}
) => {
  const { align = 'center', bold = false, bg, header = false, border = true } = options
  if (bg) {
    ctx.fillStyle = bg
    ctx.fillRect(x, y, width, height)
  }

  if (border) {
    // 每个单元格只画右/下边线，相邻单元格共用一条 1px 线，避免边框变粗
    ctx.strokeStyle = BORDER_COLOR
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x + width - 0.5, y)
    ctx.lineTo(x + width - 0.5, y + height)
    ctx.moveTo(x, y + height - 0.5)
    ctx.lineTo(x + width, y + height - 0.5)
    ctx.stroke()
  }

  if (!text) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, width, height)
  ctx.clip()
  ctx.fillStyle = TEXT_COLOR
  ctx.font = `${bold ? 'bold ' : ''}${header ? 12 : 13}px ${FONT_STACK}`
  ctx.textBaseline = 'middle'
  const padding = 8
  if (align === 'right') {
    ctx.textAlign = 'right'
    ctx.fillText(text, x + width - padding, y + height / 2 + 1)
  } else if (align === 'left') {
    ctx.textAlign = 'left'
    ctx.fillText(text, x + padding, y + height / 2 + 1)
  } else {
    ctx.textAlign = 'center'
    ctx.fillText(text, x + width / 2, y + height / 2 + 1)
  }
  ctx.restore()
}

export const renderDailyReportImage = (
  rows: DailyReportImageRow[],
  headers: DailyReportImageHeaders,
  banner: DailyReportImageBanner
): HTMLCanvasElement => {
  const tableTop = BANNER_HEIGHT + HEADER_HEIGHT
  const totalHeight = tableTop + rows.length * ROW_HEIGHT
  const tableWidth = COLS * COL_WIDTH

  const scale = 1
  const canvas = document.createElement('canvas')
  canvas.width = tableWidth * scale
  canvas.height = totalHeight * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unavailable')
  ctx.scale(scale, scale)
  // 先铺纯白底色，避免透明区域在部分场景被合成成灰色
  ctx.fillStyle = WHITE_BG
  ctx.fillRect(0, 0, tableWidth, totalHeight)

  const bannerCells: Array<{ col: number; span: number; text: string; align?: 'left' | 'center' }> =
    [
      { col: 0, span: 1, text: banner.dateLabel },
      { col: 1, span: 1, text: banner.dateText },
      { col: 3, span: 2, text: banner.monthEndText, align: 'left' },
      { col: 5, span: 1, text: '' },
      { col: 6, span: 1, text: banner.monthProgressLabel },
      { col: 7, span: 1, text: banner.monthProgressText },
      { col: 8, span: 1, text: banner.yearProgressLabel },
      { col: 9, span: 1, text: banner.yearProgressText },
      { col: 10, span: 1, text: '' },
      { col: 11, span: 1, text: '' },
      { col: 12, span: 1, text: '' },
      { col: 13, span: 1, text: '' }
    ]
  bannerCells.forEach(({ col, span, text, align }) => {
    // 仅“日期”标题和日期值保留浅黄色，其余单元格纯白；时间行不画边框
    drawCell(ctx, col * COL_WIDTH, 0, span * COL_WIDTH, BANNER_HEIGHT, text, {
      bg: col <= 1 ? YELLOW_DATE : WHITE_BG,
      align,
      border: false
    })
  })

  const headerTexts = [
    headers.groupName,
    headers.channel,
    headers.daySales,
    headers.dayGroup,
    headers.monthSales,
    headers.monthGroup,
    headers.monthTarget,
    headers.monthRate,
    headers.yearTarget,
    headers.yearRate,
    headers.lastWeekSales,
    headers.lastWeekRate,
    headers.lastYearSales,
    headers.lastYearRate
  ]
  headerTexts.forEach((text, col) => {
    const yellow = YELLOW_COLS.has(col)
    drawCell(ctx, col * COL_WIDTH, BANNER_HEIGHT, COL_WIDTH, HEADER_HEIGHT, text, {
      header: true,
      bg: yellow ? YELLOW_BG : WHITE_BG
    })
  })

  rows.forEach((row, index) => {
    const top = tableTop + index * ROW_HEIGHT

    if (row.rowType === 'total') {
      drawCell(ctx, 0, top, COL_WIDTH * 2, ROW_HEIGHT, headers.total, { bg: WHITE_BG })
      const values: Array<[number, string]> = [
        [2, formatMoney(row.daySales)],
        [3, formatMoney(row.groupDay)],
        [4, formatMoney(row.monthSales)],
        [5, formatMoney(row.groupMonth)],
        [6, formatMoney(row.monthTarget)],
        [7, formatRate(row.monthRate)],
        [8, formatMoney(row.yearTarget)],
        [9, formatRate(row.yearRate)],
        [10, formatMoney(row.lastWeekSales)],
        [11, formatRate(row.lastWeekRate)],
        [12, formatMoney(row.lastYearSales)],
        [13, formatRate(row.lastYearRate)]
      ]
      values.forEach(([col, text]) => {
        drawCell(ctx, col * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, text, {
          bg: YELLOW_COLS.has(col) ? YELLOW_BG : undefined
        })
      })
      return
    }

    if (row.groupFirst) {
      const mergedHeight = ROW_HEIGHT * row.groupSize
      drawCell(ctx, 0, top, COL_WIDTH, mergedHeight, row.groupName)
      drawCell(ctx, 3 * COL_WIDTH, top, COL_WIDTH, mergedHeight, formatMoney(row.groupDay), {
        bg: YELLOW_BG
      })
      drawCell(ctx, 5 * COL_WIDTH, top, COL_WIDTH, mergedHeight, formatMoney(row.groupMonth), {
        bg: YELLOW_BG
      })
    }
    // 图片保持纯白：页面上的浅灰底色只作为可编辑提示，不进入导出图
    drawCell(ctx, COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, row.shopCode)
    drawCell(ctx, 2 * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, formatMoney(row.daySales))
    drawCell(ctx, 4 * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, formatMoney(row.monthSales))
    drawCell(ctx, 6 * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, formatMoney(row.monthTarget))
    drawCell(ctx, 7 * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, formatRate(row.monthRate))
    drawCell(ctx, 8 * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, formatMoney(row.yearTarget))
    drawCell(ctx, 9 * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, formatRate(row.yearRate))
    drawCell(ctx, 10 * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, formatMoney(row.lastWeekSales))
    drawCell(ctx, 11 * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, formatRate(row.lastWeekRate), {
      bg: YELLOW_BG
    })
    drawCell(ctx, 12 * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, formatMoney(row.lastYearSales))
    drawCell(ctx, 13 * COL_WIDTH, top, COL_WIDTH, ROW_HEIGHT, formatRate(row.lastYearRate), {
      bg: YELLOW_BG
    })
  })

  // 表格外框左/上边线从表头行开始（时间行不画边框）
  ctx.strokeStyle = BORDER_COLOR
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0.5, BANNER_HEIGHT)
  ctx.lineTo(0.5, totalHeight)
  ctx.moveTo(0, BANNER_HEIGHT + 0.5)
  ctx.lineTo(tableWidth, BANNER_HEIGHT + 0.5)
  ctx.stroke()

  return canvas
}
