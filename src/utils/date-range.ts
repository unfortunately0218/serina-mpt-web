export type DateQuickKey =
  | '7'
  | '14'
  | '30'
  | 'prev12to18'
  | 'currentMonth'
  | 'lastMonth'
  | 'currentYear'
  | 'lastYear'
  | 'custom'

export interface DateRangeValue {
  startDate: string
  endDate: string
}

export interface DateRangeShortcut {
  text: string
  value: () => [Date, Date]
}

const pad = (value: number) => String(value).padStart(2, '0')

export const formatDateValue = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** 快捷区间以自然日为界：当月/今年截止今天，上月/去年取完整区间。 */
export function resolveQuickRange(key: DateQuickKey, now = new Date()): DateRangeValue | null {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const year = today.getFullYear()
  const month = today.getMonth()
  switch (key) {
    case '7':
    case '14':
    case '30': {
      const start = new Date(today)
      start.setDate(today.getDate() - (Number(key) - 1))
      return { startDate: formatDateValue(start), endDate: formatDateValue(today) }
    }
    /** 前 12-18 天：截至 12 天前的 7 天窗口，避开回传未完成的近期拒退数据 */
    case 'prev12to18': {
      const start = new Date(today)
      start.setDate(today.getDate() - 18)
      const end = new Date(today)
      end.setDate(today.getDate() - 12)
      return { startDate: formatDateValue(start), endDate: formatDateValue(end) }
    }
    case 'currentMonth':
      return {
        startDate: formatDateValue(new Date(year, month, 1)),
        endDate: formatDateValue(today)
      }
    case 'lastMonth':
      return {
        startDate: formatDateValue(new Date(year, month - 1, 1)),
        endDate: formatDateValue(new Date(year, month, 0))
      }
    case 'currentYear':
      return { startDate: `${year}-01-01`, endDate: formatDateValue(today) }
    case 'lastYear':
      return { startDate: `${year - 1}-01-01`, endDate: `${year - 1}-12-31` }
    default:
      return null
  }
}

export function quickDaysOf(key: DateQuickKey): number | null {
  return key === '7' || key === '14' || key === '30' ? Number(key) : null
}

function toDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function shortcutDates(key: DateQuickKey): [Date, Date] {
  const range = resolveQuickRange(key)
  if (!range) return [new Date(), new Date()]
  return [toDate(range.startDate), toDate(range.endDate)]
}

/** Element Plus 日期范围选择器快捷选项 */
export const dateRangeShortcuts: DateRangeShortcut[] = [
  { text: '近 7 天', value: () => shortcutDates('7') },
  { text: '近 14 天', value: () => shortcutDates('14') },
  { text: '近 30 天', value: () => shortcutDates('30') },
  { text: '当月', value: () => shortcutDates('currentMonth') },
  { text: '上月', value: () => shortcutDates('lastMonth') },
  { text: '今年', value: () => shortcutDates('currentYear') },
  { text: '去年', value: () => shortcutDates('lastYear') }
]
