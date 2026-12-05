import i18n from '@/locales'

const trimTrailingZero = (text: string) =>
  text.includes('.') ? text.replace(/0+$/, '').replace(/\.$/, '') : text

/** 当前语言是否为英文：英文使用 K/M/B，中文保留万/亿 */
export const isEnglishLocale = (): boolean =>
  String((i18n.global.locale as unknown as { value: string }).value)
    .toLowerCase()
    .startsWith('en')

/**
 * 非明细数据缩写：中文 ≥1亿用「亿」、≥1万用「万」；英文用 K/M/B。按量级保留 0-3 位小数。
 * 万以下保持千分位整数，便于 KPI/图表轴与明细表区分。
 */
export const compactNumber = (value?: number | null): string => {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n)) return '0'
  const abs = Math.abs(n)
  const en = isEnglishLocale()
  const locale = en ? 'en-US' : 'zh-CN'
  if (abs < 1e4) return n.toLocaleString(locale, { maximumFractionDigits: 0 })

  let unit: string
  let scale: number
  if (en) {
    unit = abs >= 1e9 ? 'B' : abs >= 1e6 ? 'M' : 'K'
    scale = unit === 'B' ? 1e9 : unit === 'M' ? 1e6 : 1e3
  } else {
    unit = abs >= 1e8 ? '亿' : '万'
    scale = unit === '亿' ? 1e8 : 1e4
  }
  let scaled = n / scale
  const magnitude = Math.abs(scaled)
  const digits = en ? (magnitude < 10 ? 1 : 0) : magnitude < 10 ? 3 : magnitude < 100 ? 2 : 1
  let text = trimTrailingZero(scaled.toFixed(digits))

  if (Math.abs(Number(text)) >= (en ? 1000 : 1e4)) {
    if (en) {
      unit = unit === 'K' ? 'M' : 'B'
      scale = unit === 'M' ? 1e6 : 1e9
    } else {
      unit = '亿'
      scale = 1e8
    }
    scaled = n / scale
    text = trimTrailingZero(scaled.toFixed(en ? 1 : 3))
  }
  return `${text}${unit}`
}

/** 金额版缩写：万以下保留两位小数，万以上按 compactNumber 规则。 */
export const compactAmount = (value?: number | null): string => {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n)) return '0.00'
  if (Math.abs(n) < 1e4) {
    return n.toLocaleString(isEnglishLocale() ? 'en-US' : 'zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }
  return compactNumber(n)
}
