import { getCssVar } from '@/utils/ui'
import i18n from '@/locales'

/** 模块级函数使用：带插值的翻译 */
const translate = (key: string, named: Record<string, string | number>): string =>
  (i18n.global.t as unknown as (key: string, named: Record<string, string | number>) => string)(
    key,
    named
  )

export const chartTheme = () => ({
  primary: getCssVar('--el-color-primary') || '#409eff',
  text: getCssVar('--art-gray-600') || '#7987a1',
  split: getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
})

export const tooltipStyle = () => ({
  backgroundColor: 'rgba(255, 255, 255, 0.96)',
  borderColor: getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)',
  borderWidth: 1,
  padding: [8, 12],
  textStyle: {
    color: getCssVar('--art-gray-800') || '#333',
    fontSize: 12
  }
})

export const numberText = (value?: number | null) =>
  Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

export const amountText = (value?: number | null) =>
  Number(value ?? 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })

export const percentText = (value?: number | null, digits = 2) => Number(value ?? 0).toFixed(digits)

export const compactNumber = (value: number) => {
  if (value >= 100000000)
    return translate('page.aikucunChart.hundredMillion', {
      n: (value / 100000000).toFixed(1)
    })
  if (value >= 10000)
    return translate('page.aikucunChart.tenThousand', { n: (value / 10000).toFixed(1) })
  return String(Math.round(value))
}
