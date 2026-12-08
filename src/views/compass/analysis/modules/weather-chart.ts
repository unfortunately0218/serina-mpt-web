import type { EChartsOption } from '@/plugins/echarts'
import { getCssVar } from '@/utils/ui'
import type { WeatherMetric, WeatherTrendDay } from '@/api/weather-sales-trend'

/** 可选的销售指标顺序，决定图表配色与图例顺序 */
export const WEATHER_METRIC_KEYS: WeatherMetric[] = [
  'salesAmount',
  'salesQty',
  'exposureUv',
  'detailUv',
  'clickRate',
  'conversionRate'
]

export const WEATHER_METRIC_META: Record<
  WeatherMetric,
  { axis: 'amount' | 'count' | 'rate'; type: 'bar' | 'line'; color: string }
> = {
  salesAmount: { axis: 'amount', type: 'bar', color: '#B8A6F8' },
  salesQty: { axis: 'count', type: 'bar', color: '#7EDDB0' },
  exposureUv: { axis: 'count', type: 'bar', color: '#F6D365' },
  detailUv: { axis: 'count', type: 'bar', color: '#F7A8C4' },
  clickRate: { axis: 'rate', type: 'bar', color: '#F472B6' },
  conversionRate: { axis: 'rate', type: 'bar', color: '#FCA5A5' }
}

const BAR_COLORS = ['#FB628B', '#FFD10A']

export const formatInt = (value?: number | null) =>
  Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

export const formatAmount = (value?: number | null) =>
  `¥${Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`

export const formatRate = (value?: number | null) => `${(Number(value ?? 0) * 100).toFixed(2)}%`

/** 温度展示：负数写成「零下 N」，如 -5 → 零下5 */
export const formatTempValue = (value?: number | null) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '-'
  const n = Number(value)
  return n < 0 ? `零下${Math.abs(n)}` : `${n}`
}

export const formatTemp = (row: WeatherTrendDay) => {
  if (
    row.tempMin === null ||
    row.tempMin === undefined ||
    row.tempMax === null ||
    row.tempMax === undefined
  ) {
    return '-'
  }
  return `${formatTempValue(row.tempMin)} ~ ${formatTempValue(row.tempMax)} ℃`
}

export const compactNumber = (value: number) => {
  const abs = Math.abs(Number(value) || 0)
  if (abs >= 100000000) return `${(value / 100000000).toFixed(1)}亿`
  if (abs >= 10000) return `${(value / 10000).toFixed(1)}万`
  return formatInt(value)
}

export const weatherChartTheme = () => ({
  text: getCssVar('--art-gray-600') || '#7987a1',
  split: getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
})

type Translate = (key: string) => string

/**
 * 同一个坐标图：销售指标与天气叠加，共享日期轴和悬浮提示。
 * 抽离到独立模块，避免单文件组件超出 600 行。
 */
export const buildWeatherCombinedOption = (
  days: WeatherTrendDay[],
  selectedMetrics: WeatherMetric[],
  t: Translate
): EChartsOption => {
  const selected = selectedMetrics.filter((metric) => WEATHER_METRIC_KEYS.includes(metric))
  /** 每个点都带上自己的日期，避免分类轴标签与 series 下标错位 */
  const datePoints = (getter: (day: WeatherTrendDay) => number | null | undefined) =>
    days.map((day) => [day.date, getter(day) ?? null] as [string, number | null])
  const colorOf = (metric: WeatherMetric) => {
    const index = selected.indexOf(metric)
    return index >= 0 ? BAR_COLORS[index % BAR_COLORS.length] : '#94A3B8'
  }
  const firstCountMetric = selected.find((metric) => WEATHER_METRIC_META[metric].axis === 'count')
  const firstRateMetric = selected.find((metric) => WEATHER_METRIC_META[metric].axis === 'rate')
  const amountColor = colorOf('salesAmount')
  const countColor = firstCountMetric ? colorOf(firstCountMetric) : '#94A3B8'
  const rateColor = firstRateMetric ? colorOf(firstRateMetric) : '#94A3B8'
  const axisColor = (color: string) => (color === '#FFD10A' ? '#B45309' : color)
  const amountAxisColor = axisColor(amountColor)
  const countAxisColor = axisColor(countColor)
  const rateAxisColor = axisColor(rateColor)
  const { text, split } = weatherChartTheme()
  const hasAmount = selected.includes('salesAmount')
  const hasCount = selected.some((metric) => WEATHER_METRIC_META[metric].axis === 'count')
  const hasRate = selected.some((metric) => WEATHER_METRIC_META[metric].axis === 'rate')
  const countOnRight = hasCount && hasAmount
  const rightAxisCount = (countOnRight ? 1 : 0) + (hasRate ? 1 : 0)

  /** 固定轴数量，避免指标增减时 ECharts 合并旧配置导致轴错位 */
  const yAxis: any[] = [
    {
      type: 'value',
      show: hasAmount,
      name: t('page.productPricePlan.weatherMetric.salesAmount'),
      position: 'left',
      nameTextStyle: { color: amountAxisColor, fontSize: 11 },
      axisLine: { show: hasAmount, lineStyle: { color: amountAxisColor } },
      splitLine: { show: hasAmount, lineStyle: { color: split, type: 'dashed' } },
      axisLabel: { show: hasAmount, color: amountAxisColor, fontSize: 11, formatter: compactNumber }
    },
    {
      type: 'value',
      show: hasCount,
      name: `${t('page.productPricePlan.weatherMetric.salesQty')} / UV`,
      position: countOnRight ? 'right' : 'left',
      nameTextStyle: { color: countAxisColor, fontSize: 11 },
      axisLine: { show: hasCount, lineStyle: { color: countAxisColor } },
      splitLine: {
        show: hasCount && !hasAmount,
        lineStyle: { color: split, type: 'dashed' }
      },
      axisLabel: { show: hasCount, color: countAxisColor, fontSize: 11, formatter: compactNumber }
    },
    {
      type: 'value',
      show: hasRate,
      name: t('page.productPricePlan.weatherMetric.clickRate'),
      position: 'right',
      offset: countOnRight ? 54 : 0,
      nameTextStyle: { color: rateAxisColor, fontSize: 11 },
      axisLine: { show: hasRate, lineStyle: { color: rateAxisColor } },
      splitLine: { show: false },
      axisLabel: {
        show: hasRate,
        color: rateAxisColor,
        fontSize: 11,
        formatter: (value: number) => `${(Number(value) * 100).toFixed(1)}%`
      }
    },
    {
      type: 'value',
      name: `${t('page.productPricePlan.weatherTableTemp')}(℃)`,
      position: 'right',
      offset: rightAxisCount * 54,
      nameTextStyle: { color: '#FA8A6C', fontSize: 11 },
      axisLine: { show: true, lineStyle: { color: '#FA8A6C' } },
      splitLine: { show: false },
      axisLabel: {
        color: '#FA8A6C',
        fontSize: 11,
        formatter: (value: number) => formatTempValue(value)
      }
    },
    {
      type: 'value',
      show: false,
      min: 0,
      max: Math.max(...days.map((day) => Number(day.rain ?? 0)), 1) * 1.15
    }
  ]

  /**
   * 销售额与销售量/UV/转化率单位不同，不能共用一根数值轴直接比柱高。
   * 选中销售额时，销售额保留柱状图，其余指标改为折线，避免“销售额更高但柱子更矮”的误读；
   * 未选销售额时，同单位的销售量/UV 仍用柱状图。
   */
  const barMetricCount = selected.filter((metric) => {
    if (metric === 'salesAmount') return true
    if (WEATHER_METRIC_META[metric].axis === 'rate') return false
    return !hasAmount
  }).length
  /** 时间轴下柱宽用百分比，让 7/14/30 天和不同屏宽都能自动铺开 */
  const barWidth = barMetricCount > 1 ? '34%' : '68%'
  const salesSeries = WEATHER_METRIC_KEYS.map((metric) => {
    const meta = WEATHER_METRIC_META[metric]
    const active = selected.includes(metric)
    const forceLine = metric !== 'salesAmount' && (hasAmount || meta.axis === 'rate')
    const seriesType = (forceLine ? 'line' : 'bar') as 'bar' | 'line'
    return {
      id: metric,
      name: t(`page.productPricePlan.weatherMetric.${metric}`),
      type: seriesType,
      yAxisIndex: meta.axis === 'amount' ? 0 : meta.axis === 'count' ? 1 : 2,
      z: forceLine ? 3 : 2,
      data: active ? datePoints((day) => Number(day[metric] ?? 0)) : [],
      ...(forceLine
        ? {
            smooth: true,
            symbol: 'circle' as const,
            symbolSize: 4,
            lineStyle: { width: 2, color: colorOf(metric) },
            itemStyle: { color: colorOf(metric) }
          }
        : {
            barWidth,
            barGap: '12%',
            itemStyle: { color: colorOf(metric), borderRadius: [8, 8, 0, 0] }
          })
    }
  })

  const weatherSeries = [
    {
      name: t('page.productPricePlan.weatherTableRain'),
      type: 'line' as const,
      yAxisIndex: 4,
      z: 5,
      silent: true,
      smooth: true,
      symbol: 'none',
      data: datePoints((day) => Number(day.rain ?? 0)),
      lineStyle: { width: 1.8, color: 'rgba(14, 165, 233, 0.78)' },
      areaStyle: {
        color: {
          type: 'linear' as const,
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(56, 189, 248, 0.28)' },
            { offset: 1, color: 'rgba(56, 189, 248, 0.04)' }
          ]
        }
      }
    },
    {
      name: t('page.productPricePlan.weatherTempMax'),
      type: 'line' as const,
      yAxisIndex: 3,
      z: 6,
      smooth: true,
      symbol: 'none',
      data: datePoints((day) => day.tempMax),
      lineStyle: {
        width: 3,
        color: {
          type: 'linear' as const,
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: '#DC2626' },
            { offset: 0.45, color: '#F97316' },
            { offset: 1, color: '#FACC15' }
          ]
        }
      },
      itemStyle: { color: '#F97316' }
    },
    {
      name: t('page.productPricePlan.weatherTempMin'),
      type: 'line' as const,
      yAxisIndex: 3,
      z: 6,
      smooth: true,
      symbol: 'none',
      data: datePoints((day) => day.tempMin),
      lineStyle: {
        width: 3,
        color: {
          type: 'linear' as const,
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: '#2563EB' },
            { offset: 0.5, color: '#60A5FA' },
            { offset: 1, color: '#DBEAFE' }
          ]
        }
      },
      itemStyle: { color: '#3B82F6' }
    }
  ]

  return {
    animation: false,
    grid: {
      left: 64,
      right: 42 + (rightAxisCount + 1) * 54,
      // 窄屏图例改为换行后占两行，给轴标题多留高度
      top: typeof window !== 'undefined' && window.innerWidth <= 640 ? 86 : 54,
      bottom: 44
    },
    legend: {
      type: 'scroll',
      top: 0,
      left: 'center',
      itemWidth: 14,
      itemHeight: 8,
      itemGap: typeof window !== 'undefined' && window.innerWidth <= 640 ? 10 : 14,
      textStyle: { color: text, fontSize: 11 },
      data: [
        ...selected.map((metric) => t(`page.productPricePlan.weatherMetric.${metric}`)),
        t('page.productPricePlan.weatherTableRain'),
        t('page.productPricePlan.weatherTempMax'),
        t('page.productPricePlan.weatherTempMin')
      ]
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line', snap: true },
      backgroundColor: 'rgba(255, 255, 255, 0.96)',
      borderColor: split,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: '#333', fontSize: 12 },
      formatter: (params: unknown) => {
        const list = (Array.isArray(params) ? params : [params]) as any[]
        const first = list[0]
        const rawValue = first?.value
        const pointDate = Array.isArray(rawValue) ? String(rawValue[0]) : ''
        const day = days.find((item) => item.date === pointDate) ?? days[first?.dataIndex ?? 0]
        if (!day) return ''
        const head = `<div style="font-weight:600;margin-bottom:4px">${day.date} ${day.weather || ''}</div>`
        const lines = selected.map((metric) => {
          const value = Number(day[metric] ?? 0)
          const formatted =
            metric === 'salesAmount'
              ? formatAmount(value)
              : metric === 'clickRate' || metric === 'conversionRate'
                ? formatRate(value)
                : formatInt(value)
          return `<div>${t(`page.productPricePlan.weatherMetric.${metric}`)}：${formatted}</div>`
        })
        const weatherLine =
          day.tempMax === null || day.tempMax === undefined
            ? ''
            : `<div style="margin-top:4px;color:#999">${t('page.productPricePlan.weatherTableRain')} ${day.rain} mm · ${formatTempValue(day.tempMin)} ~ ${formatTempValue(day.tempMax)} ℃</div>`
        return head + lines.join('') + weatherLine
      }
    },
    xAxis: {
      type: 'time',
      boundaryGap: ['2%', '2%'],
      splitNumber: Math.max(6, days.length),
      minInterval: 24 * 60 * 60 * 1000,
      axisLine: { lineStyle: { color: split } },
      axisTick: { show: false },
      axisLabel: {
        color: text,
        fontSize: 11,
        hideOverlap: true,
        formatter: (value: number) => {
          const date = new Date(value)
          return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
        }
      }
    },
    yAxis,
    series: [...weatherSeries, ...salesSeries]
  }
}
