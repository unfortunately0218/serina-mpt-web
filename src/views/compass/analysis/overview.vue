<!-- 罗盘数据分析：销售数据总览 -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassOverview.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.compassOverview.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.compassOverview.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.compassOverview.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.compassOverview.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="lastMonth">{{
              $t('page.compassOverview.lastMonth')
            }}</ElRadioButton>
            <ElRadioButton value="currentYear">{{
              $t('page.compassOverview.thisYear')
            }}</ElRadioButton>
            <ElRadioButton value="lastYear">{{
              $t('page.compassOverview.lastYear')
            }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.compassOverview.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.compassOverview.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.compassOverview.to')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="shortcuts"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassOverview.warehouse')">
          <ElSelect
            v-model="warehouses"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 220px"
            :placeholder="$t('page.compassOverview.allWarehouses')"
            @change="onWarehouseChange"
          >
            <ElOption v-for="w in warehouseOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassOverview.compare')">
          <ElSelect v-model="compareMode" style="width: 130px" @change="onCompareChange">
            <ElOption :label="$t('page.compassOverview.comparePrev')" value="prev" />
            <ElOption :label="$t('page.compassOverview.compareLastMonth')" value="lastMonth" />
            <ElOption :label="$t('page.compassOverview.compareLastYear')" value="lastYear" />
            <ElOption :label="$t('page.compassOverview.compareNone')" value="none" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">{{
            $t('page.common.search')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton v-if="canExport" :loading="exporting" :disabled="!data || loading" @click="onExport">{{
            $t('page.compassOverview.exportExcel')
          }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.startDate" class="range-item">
          <span class="range-tip">
            {{
              $t('page.compassOverview.dataRange', {
                start: data.startDate,
                end: data.endDate
              })
            }}
            <template v-if="data.prevStartDate">
              ·
              {{
                $t('page.compassOverview.vsRange', {
                  start: data.prevStartDate,
                  end: data.prevEndDate
                })
              }}
            </template>
          </span>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.compassOverview.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.compassOverview.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <div class="kpi-grid">
          <div
            v-for="kpi in kpis"
            :key="kpi.label"
            class="kpi-card"
            :class="{ 'kpi-amount': kpi.primary }"
          >
            <div class="kpi-label">{{ kpi.label }}</div>
            <div class="kpi-value">{{ kpi.value }}</div>
            <div class="kpi-sub" :class="deltaClass(kpi.change)">{{ kpi.sub }}</div>
          </div>
        </div>

        <ElCard shadow="never" class="chart-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.compassOverview.trendTitle') }}</h3>
              <span
                >{{ data.startDate }} ~ {{ data.endDate
                }}{{
                  data.trendGranularity === 'month'
                    ? $t('page.compassOverview.monthlyAggSuffix')
                    : ''
                }}</span
              >
            </div>
            <span class="card-total">{{
              $t('page.compassOverview.cardTotal', {
                amount: compactAmount(data.current.salesAmount)
              })
            }}</span>
          </div>
          <div ref="trendChartRef" class="trend-chart"></div>
        </ElCard>

        <div class="chart-grid">
          <ElCard v-if="data.topCategories.length" shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassOverview.topChartTitle') }}</h3>
                <span>{{ $t('page.compassOverview.topChartSub') }}</span>
              </div>
            </div>
            <div ref="categoryChartRef" class="sub-chart"></div>
          </ElCard>

          <ElCard v-if="data.priceBands.length" shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassOverview.priceTitle') }}</h3>
                <span>{{ $t('page.compassOverview.priceSub') }}</span>
              </div>
            </div>
            <div ref="priceChartRef" class="sub-chart"></div>
          </ElCard>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onActivated, onMounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { graphic, type EChartsOption } from '@/plugins/echarts'
  import { getCssVar, hexToRgba, compactAmount, compactNumber } from '@/utils/ui'
  import { useChart } from '@/hooks/core/useChart'
  import {
    fetchCompassAnalysisOverview,
    fetchCompassAnalysisWarehouses,
    type AnalysisRangeParams,
    type CompassAnalysisChanges,
    type CompassCompareMode,
    type CompassSalesOverviewResponse
  } from '@/api/compass-analysis'
  import { useQuickDateRange } from '@/hooks/core/useQuickDateRange'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    compareModeLabel,
    exportTimeText,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'

  defineOptions({ name: 'CompassAnalysisOverview' })

  const { t } = useI18n()

  const { quickKey, customRange, isCustom, range, days, shortcuts, validate } =
    useQuickDateRange('14')
  const compareMode = ref<CompassCompareMode>('prev')
  const warehouses = ref<string[]>(['主仓'])
  const warehouseOptions = ref<string[]>([])
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<CompassSalesOverviewResponse | null>(null)
  const pageStaleStore = usePageStaleStore()
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('compass:analysis:overview:export'))

  const { chartRef: trendChartRef, initChart: initTrendChart } = useChart()
  const { chartRef: categoryChartRef, initChart: initCategoryChart } = useChart()
  const { chartRef: priceChartRef, initChart: initPriceChart } = useChart()

  const params = computed<AnalysisRangeParams>(() => {
    const rangeParam: AnalysisRangeParams =
      days.value !== null
        ? { days: days.value }
        : { startDate: range.value?.startDate, endDate: range.value?.endDate }
    return {
      ...rangeParam,
      warehouses: warehouses.value,
      compare: compareMode.value
    }
  })

  const current = computed(() => data.value?.current)
  const changes = computed(() => data.value?.changes)
  const isMonthlyTrend = computed(() => data.value?.trendGranularity === 'month')
  const hasData = computed(() => {
    if (!data.value) return false
    return Number(data.value.current.salesAmount) > 0 || data.value.trend.length > 0
  })

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const percentText = (value?: number | null, digits = 2) => Number(value ?? 0).toFixed(digits)

  const changeText = (value?: number | null) => {
    if (value === null || value === undefined) {
      return compareMode.value === 'none' ? t('page.compassOverview.compareOff') : '--'
    }
    return `${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(1)}%`
  }

  const deltaClass = (value?: number | null) => {
    if (value === null || value === undefined || Number(value) === 0) return 'flat'
    return Number(value) > 0 ? 'up' : 'down'
  }

  const kpis = computed(() => {
    const m = current.value
    if (!m) return []
    const c: CompassAnalysisChanges = changes.value ?? ({} as CompassAnalysisChanges)
    return [
      {
        label: t('page.compassOverview.salesAmount'),
        value: `¥${compactAmount(m.salesAmount)}`,
        sub: t('page.compassOverview.vsValue', { value: changeText(c.salesAmount) }),
        change: c.salesAmount,
        primary: true
      },
      {
        label: t('page.compassOverview.salesQty'),
        value: compactNumber(m.salesQty),
        sub: t('page.compassOverview.vsValue', { value: changeText(c.salesQty) }),
        change: c.salesQty
      },
      {
        label: t('page.compassOverview.unitPrice'),
        value: `¥${compactAmount(m.avgPrice)}`,
        sub: t('page.compassOverview.vsValue', { value: changeText(c.avgPrice) }),
        change: c.avgPrice
      },
      {
        label: t('page.compassOverview.customerCount'),
        value: compactNumber(m.customerCount),
        sub: t('page.compassOverview.brandNewCustomers', {
          count: compactNumber(m.brandNewCustomerCount)
        }),
        change: c.customerCount
      },
      {
        label: t('page.compassOverview.exposureUv'),
        value: compactNumber(m.exposureUv),
        sub: t('page.compassOverview.vsValue', { value: changeText(c.exposureUv) }),
        change: c.exposureUv
      },
      {
        label: t('page.compassOverview.detailUv'),
        value: compactNumber(m.detailUv),
        sub: t('page.compassOverview.vsValue', { value: changeText(c.detailUv) }),
        change: c.detailUv
      },
      {
        label: t('page.compassOverview.clickRate'),
        value: `${percentText(m.clickRate)}%`,
        sub: t('page.compassOverview.vsValue', { value: changeText(c.clickRate) }),
        change: c.clickRate
      },
      {
        label: t('page.compassOverview.conversionRate'),
        value: `${percentText(m.conversionRate)}%`,
        sub: t('page.compassOverview.conversionFormula'),
        change: c.conversionRate
      },
      {
        label: t('page.compassOverview.activeMsns'),
        value: compactNumber(m.activeMsns),
        sub: t('page.compassOverview.activeStylesSub', {
          count: compactNumber(m.activeStyles),
          change: changeText(c.activeMsns)
        }),
        change: c.activeMsns
      },
      {
        label: t('page.compassOverview.uvValue'),
        value: `¥${compactAmount(m.uvValue)}`,
        sub: t('page.compassOverview.customerPrice', {
          amount: compactAmount(m.customerPrice)
        })
      }
    ]
  })

  const buildExportSheets = (): AnalysisSheet[] => {
    const overview = data.value
    if (!overview) return []
    const m = overview.current
    const c = overview.changes
    const sheets: AnalysisSheet[] = [
      {
        name: '概览',
        rows: [
          ['唯品会销售总览'],
          ['导出时间', exportTimeText()],
          ['数据区间', `${overview.startDate ?? '-'} ~ ${overview.endDate ?? '-'}`],
          ['仓库', warehouses.value.join('、') || '全部仓库'],
          ['对比周期', compareModeLabel(overview.compareMode)],
          [
            '对比区间',
            overview.prevStartDate ? `${overview.prevStartDate} ~ ${overview.prevEndDate}` : '-'
          ],
          [],
          ['指标', '数值', '对比'],
          ['销售额(元)', analysisNumber(m.salesAmount), changeText(c.salesAmount)],
          ['销量(件)', analysisNumber(m.salesQty, 0), changeText(c.salesQty)],
          ['件单价(元)', analysisNumber(m.avgPrice), changeText(c.avgPrice)],
          ['客户数(人)', analysisNumber(m.customerCount, 0), changeText(c.customerCount)],
          ['品牌新客数(人)', analysisNumber(m.brandNewCustomerCount, 0)],
          ['曝光UV', analysisNumber(m.exposureUv, 0), changeText(c.exposureUv)],
          ['商详UV', analysisNumber(m.detailUv, 0), changeText(c.detailUv)],
          ['点击率(%)', analysisNumber(m.clickRate), changeText(c.clickRate)],
          ['成交转化(%)', analysisNumber(m.conversionRate), changeText(c.conversionRate)],
          ['动销货号', analysisNumber(m.activeMsns, 0), changeText(c.activeMsns)],
          ['动销款数', analysisNumber(m.activeStyles, 0)],
          ['曝光UV价值(元)', analysisNumber(m.uvValue)],
          ['客单价(元)', analysisNumber(m.customerPrice)]
        ]
      },
      {
        name: overview.trendGranularity === 'month' ? '月度趋势' : '每日趋势',
        rows: [
          [
            overview.trendGranularity === 'month' ? '月份' : '日期',
            '销售额(元)',
            '销量(件)',
            '曝光UV',
            '商详UV',
            '客户数',
            '点击率(%)'
          ],
          ...overview.trend.map((point) => [
            point.statDate,
            analysisNumber(point.salesAmount),
            analysisNumber(point.salesQty, 0),
            analysisNumber(point.exposureUv, 0),
            analysisNumber(point.detailUv, 0),
            analysisNumber(point.customerCount, 0),
            analysisNumber(point.clickRate)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.amount,
          2: ANALYSIS_FORMATS.integer,
          3: ANALYSIS_FORMATS.integer,
          4: ANALYSIS_FORMATS.integer,
          5: ANALYSIS_FORMATS.integer,
          6: ANALYSIS_FORMATS.percent
        }
      }
    ]
    if (overview.topCategories.length) {
      sheets.push({
        name: '品类Top',
        rows: [
          [
            '三级分类',
            '销售额(元)',
            '销售额占比(%)',
            '销量(件)',
            '销量占比(%)',
            '件单价(元)',
            '动销货号',
            '动销款数'
          ],
          ...overview.topCategories.map((item) => [
            item.name,
            analysisNumber(item.metrics.salesAmount),
            analysisNumber(item.salesAmountShare),
            analysisNumber(item.metrics.salesQty, 0),
            analysisNumber(item.salesQtyShare),
            analysisNumber(item.metrics.avgPrice),
            analysisNumber(item.metrics.activeMsns, 0),
            analysisNumber(item.metrics.activeStyles, 0)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.amount,
          2: ANALYSIS_FORMATS.percent1,
          3: ANALYSIS_FORMATS.integer,
          4: ANALYSIS_FORMATS.percent1,
          5: ANALYSIS_FORMATS.amount,
          6: ANALYSIS_FORMATS.integer,
          7: ANALYSIS_FORMATS.integer
        }
      })
    }
    if (overview.priceBands.length) {
      sheets.push({
        name: '价格段',
        rows: [
          ['价格段(元)', '销售额(元)', '销售额占比(%)', '销量(件)', '销量占比(%)', '件单价(元)'],
          ...overview.priceBands.map((item) => [
            item.name,
            analysisNumber(item.salesAmount),
            analysisNumber(item.salesAmountShare),
            analysisNumber(item.salesQty, 0),
            analysisNumber(item.salesQtyShare),
            analysisNumber(item.avgPrice)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.amount,
          2: ANALYSIS_FORMATS.percent1,
          3: ANALYSIS_FORMATS.integer,
          4: ANALYSIS_FORMATS.percent1,
          5: ANALYSIS_FORMATS.amount
        }
      })
    }
    return sheets
  }

  const onExport = () => {
    const overview = data.value
    if (!overview) return
    exportExcel(
      `唯品会销售总览_${overview.startDate ?? '未知'}_${overview.endDate ?? '未知'}`,
      buildExportSheets
    )
  }

  const chartTheme = () => ({
    primary: getCssVar('--el-color-primary') || '#409eff',
    text: getCssVar('--art-gray-600') || '#7987a1',
    split: getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
  })

  const tooltipStyle = () => ({
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderColor: getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)',
    borderWidth: 1,
    padding: [8, 12],
    textStyle: {
      color: getCssVar('--art-gray-800') || '#333',
      fontSize: 12
    }
  })

  const buildTrendOption = (): EChartsOption => {
    const trend = data.value?.trend ?? []
    const { primary, text, split } = chartTheme()
    const qtyColor = '#14DEBA'
    return {
      animationDuration: 600,
      grid: { top: 48, right: 56, bottom: 26, left: 64 },
      legend: {
        top: 0,
        left: 'center',
        itemWidth: 14,
        itemHeight: 8,
        itemGap: 16,
        textStyle: { color: text, fontSize: 11 }
      },
      tooltip: {
        trigger: 'axis',
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const point = item?.dataIndex === undefined ? null : trend[item.dataIndex]
          if (!point) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${
              isMonthlyTrend.value ? point.statDate.slice(0, 7) : point.statDate
            }</div>`,
            `<div>${t('page.compassOverview.tooltipSales', {
              value: amountText(point.salesAmount)
            })}</div>`,
            `<div>${t('page.compassOverview.tooltipQty', {
              value: numberText(point.salesQty)
            })}</div>`,
            `<div>${t('page.compassOverview.tooltipExposure', {
              value: numberText(point.exposureUv)
            })}</div>`,
            `<div>${t('page.compassOverview.tooltipDetail', {
              value: numberText(point.detailUv),
              rate: percentText(point.clickRate)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: trend.map((point) =>
          isMonthlyTrend.value ? point.statDate.slice(0, 7) : point.statDate.slice(5)
        ),
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 11 }
      },
      yAxis: [
        {
          type: 'value',
          name: t('page.compassOverview.salesAmount'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { lineStyle: { color: split, type: 'dashed' } },
          axisLabel: {
            color: text,
            fontSize: 11,
            formatter: (value: number) => compactNumber(value)
          }
        },
        {
          type: 'value',
          name: t('page.compassOverview.salesQty'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: {
            color: text,
            fontSize: 11,
            formatter: (value: number) => compactNumber(value)
          }
        }
      ],
      series: [
        {
          name: t('page.compassOverview.salesAmount'),
          type: 'bar',
          barMaxWidth: 26,
          data: trend.map((point) => Number(point.salesAmount)),
          itemStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: hexToRgba(primary, 0.85).rgba },
              { offset: 1, color: hexToRgba(primary, 0.25).rgba }
            ]),
            borderRadius: [4, 4, 0, 0]
          }
        },
        {
          name: t('page.compassOverview.salesQty'),
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 5,
          data: trend.map((point) => Number(point.salesQty)),
          lineStyle: { width: 2.5, color: qtyColor },
          itemStyle: { color: qtyColor }
        }
      ]
    }
  }

  const buildCategoryOption = (): EChartsOption => {
    const items = [...(data.value?.topCategories ?? [])].reverse()
    const { primary, text, split } = chartTheme()
    return {
      animationDuration: 600,
      grid: { top: 10, right: 64, bottom: 8, left: 120 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const row = item?.dataIndex === undefined ? null : items[item.dataIndex]
          if (!row) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${row.name}</div>`,
            `<div>${t('page.compassOverview.tooltipSalesShare', {
              value: amountText(row.metrics.salesAmount),
              share: percentText(row.salesAmountShare, 1)
            })}</div>`,
            `<div>${t('page.compassOverview.tooltipQtyShare', {
              value: numberText(row.metrics.salesQty),
              share: percentText(row.salesQtyShare, 1)
            })}</div>`,
            `<div>${t('page.compassOverview.tooltipUnitPrice', {
              value: amountText(row.metrics.avgPrice)
            })}</div>`,
            `<div>${t('page.compassOverview.tooltipActiveMsns', {
              value: numberText(row.metrics.activeMsns)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: split, type: 'dashed' } },
        axisLabel: {
          color: text,
          fontSize: 11,
          formatter: (value: number) => compactNumber(value)
        }
      },
      yAxis: {
        type: 'category',
        data: items.map((item) => item.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 12, width: 108, overflow: 'truncate' }
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 14,
          data: items.map((item) => ({
            value: Number(item.metrics.salesAmount),
            itemStyle: { color: primary, borderRadius: [0, 4, 4, 0] }
          })),
          label: {
            show: true,
            position: 'right',
            color: text,
            fontSize: 11,
            formatter: (params: unknown) => {
              const item = params as { dataIndex?: number }
              const row = item.dataIndex === undefined ? null : items[item.dataIndex]
              return row ? `${percentText(row.salesAmountShare, 1)}%` : ''
            }
          }
        }
      ]
    }
  }

  const buildPriceOption = (): EChartsOption => {
    const items = data.value?.priceBands ?? []
    const { primary, text, split } = chartTheme()
    return {
      animationDuration: 600,
      grid: { top: 32, right: 16, bottom: 24, left: 58 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const row = item?.dataIndex === undefined ? null : items[item.dataIndex]
          if (!row) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${t(
              'page.compassOverview.tooltipPriceBand',
              { band: row.name }
            )}</div>`,
            `<div>${t('page.compassOverview.tooltipSalesShare', {
              value: amountText(row.salesAmount),
              share: percentText(row.salesAmountShare, 1)
            })}</div>`,
            `<div>${t('page.compassOverview.tooltipQtyShare', {
              value: numberText(row.salesQty),
              share: percentText(row.salesQtyShare, 1)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: items.map((item) => `¥${item.name}`),
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 11 }
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: split, type: 'dashed' } },
        axisLabel: {
          color: text,
          fontSize: 11,
          formatter: (value: number) => compactNumber(value)
        }
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 38,
          data: items.map((item) => ({
            value: Number(item.salesAmount),
            itemStyle: {
              color: new graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: hexToRgba(primary, 0.85).rgba },
                { offset: 1, color: hexToRgba(primary, 0.2).rgba }
              ]),
              borderRadius: [6, 6, 0, 0]
            }
          })),
          label: {
            show: true,
            position: 'top',
            color: text,
            fontSize: 11,
            formatter: (params: unknown) => {
              const item = params as { dataIndex?: number }
              const row = item.dataIndex === undefined ? null : items[item.dataIndex]
              return row ? `${percentText(row.salesAmountShare, 1)}%` : ''
            }
          }
        }
      ]
    }
  }

  const renderCharts = () => {
    if (!data.value) return
    if (data.value.trend.length) initTrendChart(buildTrendOption())
    if (data.value.topCategories.length) initCategoryChart(buildCategoryOption())
    if (data.value.priceBands.length) initPriceChart(buildPriceOption())
  }

  const load = async () => {
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      data.value = await fetchCompassAnalysisOverview(params.value)
      await nextTick()
      renderCharts()
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) {
        forbidden.value = true
      } else {
        errorText.value = e?.message || t('page.compassOverview.loadFailed')
      }
    } finally {
      loading.value = false
    }
  }

  const defaultWarehouses = () => {
    const offline = warehouseOptions.value.find((w) => w.startsWith('主仓') && w.includes('线下'))
    return offline ? ['主仓', offline] : ['主仓']
  }

  const loadWarehouseOptions = async () => {
    try {
      warehouseOptions.value = await fetchCompassAnalysisWarehouses()
      warehouses.value = defaultWarehouses()
    } catch {
      // 选项加载失败不阻断分析数据
    }
  }

  const onWarehouseChange = () => {
    load()
  }

  const onQuickChange = () => {
    if (!isCustom.value) load()
  }

  const onCompareChange = () => {
    load()
  }

  const onSearch = () => {
    if (!validate()) return
    load()
  }

  const onReset = () => {
    quickKey.value = '14'
    customRange.value = null
    compareMode.value = 'prev'
    warehouses.value = defaultWarehouses()
    load()
  }

  onMounted(async () => {
    pageStaleStore.clear(PAGE_STALE_KEYS.compassAnalysis)
    await loadWarehouseOptions()
    load()
  })

  onActivated(() => {
    if (pageStaleStore.consume(PAGE_STALE_KEYS.compassAnalysis)) load()
  })
</script>

<style lang="scss" scoped>
  .analysis-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .filter-card {
    :deep(.el-form) {
      display: flex;
      flex-wrap: wrap;
      row-gap: 10px;
    }

    :deep(.el-form-item) {
      margin-bottom: 0;
    }
  }

  .range-item {
    margin-left: auto;
  }

  .range-tip {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .analysis-body {
    min-height: 240px;
  }

  .empty-card {
    padding: 40px;
  }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(158px, 1fr));
    gap: 10px;
    margin-bottom: 12px;
  }

  .kpi-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    padding: 12px 14px;
    background: var(--art-card-bg, var(--el-bg-color));
    border: 1px solid var(--art-card-border, var(--el-border-color-lighter));
    border-radius: var(--art-radius-md);
  }

  .kpi-label {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .kpi-value {
    overflow: hidden;
    font-size: 19px;
    font-weight: 600;
    color: var(--art-gray-800);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .kpi-amount .kpi-value {
    color: var(--el-color-primary);
  }

  .kpi-sub {
    overflow: hidden;
    font-size: 11px;
    color: var(--art-gray-600);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .kpi-sub.up {
    color: var(--el-color-danger, #f56c6c);
  }

  .kpi-sub.down {
    color: var(--el-color-success, #67c23a);
  }

  .kpi-sub.flat {
    color: var(--art-gray-600);
  }

  .chart-card {
    padding: 16px 18px 8px;

    & + & {
      margin-top: 0;
    }
  }

  .card-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;

    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: var(--art-gray-800);
    }

    > div span {
      display: block;
      margin-top: 4px;
      font-size: 12px;
      color: var(--art-gray-600);
    }
  }

  .card-total {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-color-primary);
    white-space: nowrap;
  }

  .trend-chart {
    width: 100%;
    height: 320px;
    margin-top: 6px;
  }

  .chart-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
    gap: 12px;
    margin-top: 12px;
  }

  .sub-chart {
    width: 100%;
    height: 300px;
    margin-top: 6px;
  }

  @media (max-width: 720px) {
    .range-item {
      margin-left: 0;
    }

    .chart-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
