import i18n from '@/locales'

/** 模块级函数使用：无插值的翻译 */
const translate = (key: string): string =>
  (i18n.global.t as unknown as (key: string, named: Record<string, string | number>) => string)(
    key,
    {}
  )

/** 金额格式化：千分位 + 两位小数 */
export function money(value?: number | string | null): string {
  const num = Number(value ?? 0)
  if (!Number.isFinite(num)) return '0.00'
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function intText(value?: number | null): string {
  return (value ?? 0).toLocaleString('zh-CN')
}

/** 提成比例（0~1）显示为百分数 */
export function rateText(value?: number | null): string {
  return `${((value ?? 0) * 100).toFixed(2)}%`
}

/** 占比 */
export function shareText(part?: number | null, total?: number | null): string {
  const t = Number(total ?? 0)
  if (!t) return '0.00%'
  return `${((Number(part ?? 0) / t) * 100).toFixed(2)}%`
}

export function platformLabel(platform: string): string {
  const t = translate
  if (platform === 'TMALL') return t('page.offlineRecon.tmall')
  if (platform === 'VIP') return t('page.offlineRecon.vip')
  return t('page.offlineRecon.otherPlatform')
}

export function refundLabel(status: string): string {
  const t = translate
  const map: Record<string, string> = {
    NONE: t('page.offlineRecon.refundNone'),
    PARTIAL: t('page.offlineRecon.refundPartial'),
    REFUNDED: t('page.offlineRecon.refunded'),
    UNPAID: t('page.offlineRecon.unpaid'),
    UNKNOWN: t('page.offlineRecon.unknown')
  }
  return map[status] || status || '-'
}

export function refundTagType(status: string): 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'NONE') return 'success'
  if (status === 'PARTIAL') return 'warning'
  if (status === 'REFUNDED') return 'danger'
  return 'info'
}

export function matchLabel(status: string): string {
  const t = translate
  const map: Record<string, string> = {
    MATCHED: t('page.offlineRecon.matched'),
    NOT_FOUND: t('page.offlineRecon.notFound'),
    DUPLICATE: t('page.offlineRecon.duplicate'),
    EXCLUDED: t('page.offlineRecon.excluded')
  }
  return map[status] || status || '-'
}

export function matchTagType(status: string): 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'MATCHED') return 'success'
  if (status === 'NOT_FOUND') return 'danger'
  if (status === 'DUPLICATE') return 'warning'
  return 'info'
}

export function sourceLabel(sourceType: string): string {
  const t = translate
  return sourceType === 'MANUAL' ? t('page.offlineRecon.sourceManual') : t('page.offlineRecon.sourceShop')
}

/** 门店分组表合计行：只对单量与金额求和，提点、门店名等列不参与合计 */
export function reconStoreSummary({ columns, data }: { columns: any[]; data: any[] }): string[] {
  const sumOf = (prop: string) => data.reduce((acc, row) => acc + Number(row[prop] ?? 0), 0)
  return columns.map((column, index) => {
    if (index === 0) return translate('page.common.total')
    switch (column.property) {
      case 'orderCount':
      case 'refundCount':
        return intText(sumOf(column.property))
      case 'payableTotal':
      case 'paidTotal':
      case 'finalPaidTotal':
      case 'commissionTotal':
        return money(sumOf(column.property))
      default:
        return ''
    }
  })
}
