<!-- 罗盘数据分析：拒退分析（拒退数量 / 拒退金额 / 拒退率） -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassReject.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="prev12to18">{{
              $t('page.compassReject.prev12to18')
            }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.compassReject.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.compassReject.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="lastMonth">{{
              $t('page.compassReject.lastMonth')
            }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.compassReject.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.compassReject.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.compassReject.to')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="shortcuts"
            :disabled-date="isAfterCutoff"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassReject.warehouse')">
          <ElSelect
            v-model="warehouses"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 220px"
            :placeholder="$t('page.compassReject.allWarehouses')"
            @change="load"
          >
            <ElOption v-for="w in warehouseOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">{{
            $t('page.common.search')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton v-if="canExport" :loading="exporting" :disabled="!data || loading" @click="onExport">{{
            $t('page.compassReject.exportExcel')
          }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.startDate" class="range-item">
          <span class="range-tip">
            {{
              $t('page.compassReject.dataRange', {
                start: data.startDate,
                end: data.endDate
              })
            }}
          </span>
        </ElFormItem>
      </ElForm>
      <div class="scope-tip">{{ $t('page.compassReject.scopeTip') }}</div>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.compassReject.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.compassReject.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <div class="kpi-grid">
          <div class="kpi-card kpi-highlight">
            <div class="kpi-label">{{ $t('page.compassReject.rejectRate') }}</div>
            <div class="kpi-value">{{ percentText(summary.rejectRate) }}%</div>
            <div class="kpi-sub">{{ $t('page.compassReject.rejectQtyFormula') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassReject.rejectQty') }}</div>
            <div class="kpi-value">{{ numberText(summary.rejectQty) }}</div>
            <div class="kpi-sub">
              {{ $t('page.compassReject.rejectQtySub', { value: numberText(summary.salesQty) }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassReject.rejectAmount') }}</div>
            <div class="kpi-value">¥{{ amountText(summary.rejectAmount) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.compassReject.rejectAmountSub', {
                  value: amountText(summary.salesAmount)
                })
              }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassReject.rejectAmountRate') }}</div>
            <div class="kpi-value">{{ percentText(summary.rejectAmountRate) }}%</div>
            <div class="kpi-sub">{{ $t('page.compassReject.rejectAmountFormula') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassReject.salesQty') }}</div>
            <div class="kpi-value">{{ numberText(summary.salesQty) }}</div>
            <div class="kpi-sub">{{ data.startDate }} ~ {{ data.endDate }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassReject.salesAmount') }}</div>
            <div class="kpi-value">¥{{ amountText(summary.salesAmount) }}</div>
            <div class="kpi-sub">{{ data.startDate }} ~ {{ data.endDate }}</div>
          </div>
        </div>

        <ElCard shadow="never" class="chart-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.compassReject.trendTitle') }}</h3>
              <span>{{ $t('page.compassReject.trendSub') }}</span>
            </div>
          </div>
          <div ref="trendChartRef" class="trend-chart"></div>
        </ElCard>

        <ElCard shadow="never" class="table-card">
          <ElTabs v-model="activeTab" @tab-change="onTabChange">
            <ElTabPane :label="$t('page.compassReject.tabWarehouse')" name="warehouse" lazy>
              <div ref="warehouseWrapRef">
                <ElTable
                  :data="byWarehouse"
                  border
                  stripe
                  row-key="warehouse"
                  :max-height="warehouseMaxHeight"
                >
                  <ElTableColumn
                    prop="warehouse"
                    :label="$t('page.compassReject.warehouseCol')"
                    min-width="150"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="salesQty"
                    :label="$t('page.compassReject.salesQtyCol')"
                    min-width="110"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">{{ numberText(row.salesQty) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="salesAmount"
                    :label="$t('page.compassReject.salesAmountCol')"
                    min-width="130"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">¥{{ amountText(row.salesAmount) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="rejectQty"
                    :label="$t('page.compassReject.rejectQtyCol')"
                    min-width="110"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">{{ numberText(row.rejectQty) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="rejectAmount"
                    :label="$t('page.compassReject.rejectAmountCol')"
                    min-width="130"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">¥{{ amountText(row.rejectAmount) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="rejectRate"
                    :label="$t('page.compassReject.rejectRateCol')"
                    min-width="110"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">
                      <span class="rate-value">{{ percentText(row.rejectRate) }}%</span>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="rejectAmountRate"
                    :label="$t('page.compassReject.rejectAmountRateCol')"
                    min-width="120"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">
                      <span class="rate-value">{{ percentText(row.rejectAmountRate) }}%</span>
                    </template>
                  </ElTableColumn>
                </ElTable>
              </div>
            </ElTabPane>

            <ElTabPane :label="$t('page.compassReject.tabMsn')" name="msn" lazy>
              <div class="table-tip">{{ $t('page.compassReject.topMsnTip') }}</div>
              <div ref="msnWrapRef">
                <ElTable
                  :data="topMsns"
                  border
                  stripe
                  row-key="msn"
                  :max-height="msnMaxHeight"
                  :default-sort="{ prop: 'rejectRate', order: 'descending' }"
                >
                  <ElTableColumn :label="$t('page.compassReject.productName')" min-width="220">
                    <template #default="{ row }">
                      <div class="product-cell">
                        <CompressedImage
                          v-if="row.imageUrl"
                          :src="row.imageUrl"
                          :preview-src-list="[row.imageUrl]"
                          fit="cover"
                          class="product-thumb"
                        />
                        <span class="product-name">{{ row.productName || '-' }}</span>
                      </div>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="msn"
                    :label="$t('page.compassReject.msn')"
                    min-width="140"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="osn"
                    :label="$t('page.compassReject.osn')"
                    min-width="130"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="warehouse"
                    :label="$t('page.compassReject.warehouseCol')"
                    min-width="130"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="categoryName"
                    :label="$t('page.compassReject.category')"
                    min-width="160"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="salesQty"
                    :label="$t('page.compassReject.salesQtyCol')"
                    min-width="100"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">{{ numberText(row.salesQty) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="rejectQty"
                    :label="$t('page.compassReject.rejectQtyCol')"
                    min-width="110"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">{{ numberText(row.rejectQty) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="rejectAmount"
                    :label="$t('page.compassReject.rejectAmountCol')"
                    min-width="130"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">¥{{ amountText(row.rejectAmount) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="rejectRate"
                    :label="$t('page.compassReject.rejectRateCol')"
                    min-width="110"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">
                      <span class="rate-value">{{ percentText(row.rejectRate) }}%</span>
                    </template>
                  </ElTableColumn>
                </ElTable>
              </div>
            </ElTabPane>
          </ElTabs>
        </ElCard>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onActivated, onMounted, ref } from 'vue'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { useI18n } from 'vue-i18n'
  import { ElMessage } from 'element-plus'
  import { graphic, type EChartsOption } from '@/plugins/echarts'
  import { getCssVar } from '@/utils/ui'
  import { useChart } from '@/hooks/core/useChart'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import {
    fetchCompassAnalysisWarehouses,
    fetchCompassRejectAnalysis,
    type AnalysisRangeParams,
    type CompassRejectAnalysisResponse,
    type CompassRejectSummary
  } from '@/api/compass-analysis'
  import { useQuickDateRange } from '@/hooks/core/useQuickDateRange'
  import {
    formatDateValue,
    resolveQuickRange,
    type DateQuickKey,
    type DateRangeShortcut,
    type DateRangeValue
  } from '@/utils/date-range'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    exportTimeText,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'

  defineOptions({ name: 'CompassAnalysisRejectReturn' })

  const { t } = useI18n()

  const EMPTY_SUMMARY: CompassRejectSummary = {
    salesQty: 0,
    salesAmount: 0,
    rejectQty: 0,
    rejectAmount: 0,
    rejectRate: 0,
    rejectAmountRate: 0
  }

  /** 拒退回传存在滞后：所有区间截止到 12 天前，默认取前 12-18 天 */
  const REJECT_CUTOFF_DAYS = 12
  const { quickKey, customRange, isCustom } = useQuickDateRange('prev12to18')

  const cutoffDate = () => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - REJECT_CUTOFF_DAYS)
    return date
  }

  const cutoffText = () => formatDateValue(cutoffDate())

  const shiftDaysRange = (days: number): DateRangeValue => {
    const end = cutoffDate()
    const start = new Date(end)
    start.setDate(end.getDate() - (days - 1))
    return { startDate: formatDateValue(start), endDate: formatDateValue(end) }
  }

  const resolveRejectRange = (key: DateQuickKey): DateRangeValue | null => {
    const now = new Date()
    const cap = cutoffText()
    switch (key) {
      case 'prev12to18':
        return resolveQuickRange(key)
      case '7':
      case '30':
        return shiftDaysRange(Number(key))
      case 'currentMonth': {
        const startDate = formatDateValue(new Date(now.getFullYear(), now.getMonth(), 1))
        return startDate > cap ? null : { startDate, endDate: cap }
      }
      case 'lastMonth': {
        const startDate = formatDateValue(new Date(now.getFullYear(), now.getMonth() - 1, 1))
        const monthEnd = formatDateValue(new Date(now.getFullYear(), now.getMonth(), 0))
        const endDate = monthEnd > cap ? cap : monthEnd
        return startDate > endDate ? null : { startDate, endDate }
      }
      default:
        return null
    }
  }

  const range = computed<DateRangeValue | null>(() => {
    if (!isCustom.value) return resolveRejectRange(quickKey.value)
    const [startDate, endDate] = customRange.value ?? []
    if (!startDate || !endDate) return null
    const cap = cutoffText()
    const cappedEnd = endDate > cap ? cap : endDate
    return startDate > cappedEnd ? null : { startDate, endDate: cappedEnd }
  })

  const isAfterCutoff = (date: Date) => date.getTime() > cutoffDate().getTime()

  const toDate = (value: string): Date => {
    const [year, month, day] = value.split('-').map(Number)
    return new Date(year, month - 1, day)
  }

  const shortcutOf = (text: string, resolve: () => DateRangeValue | null): DateRangeShortcut => ({
    text,
    value: () => {
      const preset = resolve() ?? shiftDaysRange(1)
      return [toDate(preset.startDate), toDate(preset.endDate)]
    }
  })

  const shortcuts: DateRangeShortcut[] = [
    shortcutOf('前 12-18 天', () => resolveRejectRange('prev12to18')),
    shortcutOf('近 30 天', () => resolveRejectRange('30')),
    shortcutOf('当月', () => resolveRejectRange('currentMonth')),
    shortcutOf('上月', () => resolveRejectRange('lastMonth')),
    shortcutOf('今年', () => ({
      startDate: `${new Date().getFullYear()}-01-01`,
      endDate: cutoffText()
    })),
    shortcutOf('去年', () => {
      const year = new Date().getFullYear() - 1
      return { startDate: `${year}-01-01`, endDate: `${year}-12-31` }
    })
  ]

  const validate = () => {
    if (isCustom.value && !range.value) {
      ElMessage.warning(t('page.shared.selectCustomDateRange'))
      return false
    }
    return true
  }
  const warehouses = ref<string[]>(['主仓'])
  const warehouseOptions = ref<string[]>([])
  const activeTab = ref<'warehouse' | 'msn'>('warehouse')
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<CompassRejectAnalysisResponse | null>(null)

  const pageStaleStore = usePageStaleStore()
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('compass:analysis:reject-return:export'))

  const warehouseWrapRef = ref<HTMLElement>()
  const msnWrapRef = ref<HTMLElement>()
  const { maxHeight: warehouseMaxHeight, recompute: recomputeWarehouseTable } =
    useTableAutoHeight(warehouseWrapRef)
  const { maxHeight: msnMaxHeight, recompute: recomputeMsnTable } = useTableAutoHeight(msnWrapRef)
  const { chartRef: trendChartRef, initChart: initTrendChart } = useChart()

  const summary = computed(() => data.value?.summary ?? EMPTY_SUMMARY)
  const trend = computed(() => data.value?.trend ?? [])
  const byWarehouse = computed(() => data.value?.byWarehouse ?? [])
  const topMsns = computed(() => data.value?.topMsns ?? [])

  const hasData = computed(
    () =>
      summary.value.salesQty > 0 || summary.value.salesAmount > 0 || byWarehouse.value.length > 0
  )

  const params = computed<AnalysisRangeParams>(() => ({
    startDate: range.value?.startDate,
    endDate: range.value?.endDate,
    warehouses: warehouses.value
  }))

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const percentText = (value?: number | null, digits = 2) => Number(value ?? 0).toFixed(digits)

  const chartTheme = () => ({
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

  const buildChartOption = (): EChartsOption => {
    const points = trend.value
    const { text, split } = chartTheme()
    return {
      animationDuration: 600,
      grid: { top: 42, right: 60, bottom: 24, left: 64 },
      legend: {
        top: 4,
        left: 'center',
        itemWidth: 12,
        itemHeight: 10,
        textStyle: { color: text, fontSize: 11 }
      },
      tooltip: {
        trigger: 'axis',
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const index = (list[0] as { dataIndex?: number } | undefined)?.dataIndex
          const point = index === undefined ? undefined : points[index]
          if (!point) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${point.statDate}</div>`,
            `<div>${t('page.compassReject.tooltipQty', {
              reject: numberText(point.rejectQty),
              sales: numberText(point.salesQty),
              rate: percentText(point.rejectRate)
            })}</div>`,
            `<div>${t('page.compassReject.tooltipAmount', {
              reject: amountText(point.rejectAmount),
              sales: amountText(point.salesAmount)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: points.map((point) => point.statDate.slice(5)),
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 11 }
      },
      yAxis: [
        {
          type: 'value',
          name: t('page.compassReject.chartRejectQty'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { lineStyle: { color: split, type: 'dashed' } },
          axisLabel: { color: text, fontSize: 11 }
        },
        {
          type: 'value',
          name: t('page.compassReject.chartRejectRate'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: text, fontSize: 11, formatter: '{value}%' }
        }
      ],
      series: [
        {
          name: t('page.compassReject.chartRejectQty'),
          type: 'bar',
          barMaxWidth: 18,
          data: points.map((point) => point.rejectQty),
          itemStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#f56c6c' },
              { offset: 1, color: 'rgba(245, 108, 108, 0.35)' }
            ]),
            borderRadius: [4, 4, 0, 0]
          }
        },
        {
          name: t('page.compassReject.chartRejectRate'),
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbolSize: 5,
          data: points.map((point) => Number(point.rejectRate)),
          lineStyle: { width: 2, color: '#409eff' },
          itemStyle: { color: '#409eff' },
          areaStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(64, 158, 255, 0.22)' },
              { offset: 1, color: 'rgba(64, 158, 255, 0.02)' }
            ])
          }
        }
      ]
    }
  }

  const renderChart = () => {
    if (!data.value) return
    initTrendChart(buildChartOption())
  }

  const recomputeTables = () => {
    recomputeWarehouseTable()
    recomputeMsnTable()
  }

  const load = async () => {
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      data.value = await fetchCompassRejectAnalysis(params.value)
      await nextTick()
      renderChart()
      recomputeTables()
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) {
        forbidden.value = true
      } else {
        errorText.value = e?.message || t('page.compassReject.loadFailed')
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

  const onQuickChange = () => {
    if (!isCustom.value) load()
  }

  const onSearch = () => {
    if (!validate()) return
    load()
  }

  const onReset = () => {
    quickKey.value = 'prev12to18'
    customRange.value = null
    warehouses.value = defaultWarehouses()
    activeTab.value = 'warehouse'
    load()
  }

  const onTabChange = () => {
    nextTick(recomputeTables)
  }

  const buildExportSheets = (): AnalysisSheet[] => {
    const result = data.value
    if (!result) return []
    const s = result.summary
    return [
      {
        name: '概览',
        rows: [
          ['唯品会拒退分析'],
          ['导出时间', exportTimeText()],
          ['数据区间', `${result.startDate ?? '-'} ~ ${result.endDate ?? '-'}`],
          ['仓库', warehouses.value.join('、') || '全部仓库'],
          [],
          ['指标', '数值'],
          ['销售量', analysisNumber(s.salesQty, 0)],
          ['销售额(元)', analysisNumber(s.salesAmount)],
          ['拒退数量', analysisNumber(s.rejectQty, 0)],
          ['拒退金额(元)', analysisNumber(s.rejectAmount)],
          ['拒退率(%)', analysisNumber(s.rejectRate)],
          ['拒退金额率(%)', analysisNumber(s.rejectAmountRate)],
          ['拒退率口径', '拒退数量 / 销售量'],
          ['拒退金额率口径', '拒退金额 / 销售额']
        ]
      },
      {
        name: '分仓分析',
        rows: [
          [
            '仓库',
            '销售量',
            '销售额(元)',
            '拒退数量',
            '拒退金额(元)',
            '拒退率(%)',
            '拒退金额率(%)'
          ],
          ...result.byWarehouse.map((item) => [
            item.warehouse,
            analysisNumber(item.salesQty, 0),
            analysisNumber(item.salesAmount),
            analysisNumber(item.rejectQty, 0),
            analysisNumber(item.rejectAmount),
            analysisNumber(item.rejectRate),
            analysisNumber(item.rejectAmountRate)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.integer,
          2: ANALYSIS_FORMATS.amount,
          3: ANALYSIS_FORMATS.integer,
          4: ANALYSIS_FORMATS.amount,
          5: ANALYSIS_FORMATS.percent,
          6: ANALYSIS_FORMATS.percent
        }
      },
      {
        name: '货号明细',
        rows: [
          [
            '货号',
            '款号',
            '商品名称',
            '仓库',
            '三级分类',
            '销售量',
            '销售额(元)',
            '拒退数量',
            '拒退金额(元)',
            '拒退率(%)'
          ],
          ...result.topMsns.map((item) => [
            item.msn,
            item.osn ?? '',
            item.productName ?? '',
            item.warehouse,
            item.categoryName ?? '',
            analysisNumber(item.salesQty, 0),
            analysisNumber(item.salesAmount),
            analysisNumber(item.rejectQty, 0),
            analysisNumber(item.rejectAmount),
            analysisNumber(item.rejectRate)
          ])
        ],
        formats: {
          5: ANALYSIS_FORMATS.integer,
          6: ANALYSIS_FORMATS.amount,
          7: ANALYSIS_FORMATS.integer,
          8: ANALYSIS_FORMATS.amount,
          9: ANALYSIS_FORMATS.percent
        }
      },
      {
        name: '拒退趋势',
        rows: [
          [
            '日期',
            '销售量',
            '销售额(元)',
            '拒退数量',
            '拒退金额(元)',
            '拒退率(%)',
            '拒退金额率(%)'
          ],
          ...result.trend.map((item) => [
            item.statDate,
            analysisNumber(item.salesQty, 0),
            analysisNumber(item.salesAmount),
            analysisNumber(item.rejectQty, 0),
            analysisNumber(item.rejectAmount),
            analysisNumber(item.rejectRate),
            analysisNumber(item.rejectAmountRate)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.integer,
          2: ANALYSIS_FORMATS.amount,
          3: ANALYSIS_FORMATS.integer,
          4: ANALYSIS_FORMATS.amount,
          5: ANALYSIS_FORMATS.percent,
          6: ANALYSIS_FORMATS.percent
        }
      }
    ]
  }

  const onExport = () => {
    if (!data.value) return
    exportExcel(
      `唯品会拒退分析_${data.value.startDate || ''}_${data.value.endDate || ''}`,
      buildExportSheets
    )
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

  .scope-tip {
    margin-top: 10px;
    padding-top: 10px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--art-gray-600);
    border-top: 1px dashed var(--art-card-border, var(--el-border-color-lighter));
  }

  .analysis-body {
    min-height: 240px;
  }

  .empty-card {
    padding: 40px;
  }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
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

  .kpi-highlight {
    background: var(--el-color-danger-light-9, #fef0f0);
  }

  .kpi-highlight .kpi-value {
    color: var(--el-color-danger);
  }

  .kpi-sub {
    overflow: hidden;
    font-size: 11px;
    color: var(--art-gray-600);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chart-card {
    min-width: 0;
    padding: 16px 18px 8px;
    margin-bottom: 12px;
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

  .trend-chart {
    width: 100%;
    height: 300px;
    margin-top: 6px;
  }

  .table-card {
    min-width: 0;

    :deep(.el-tabs__header) {
      margin-bottom: 10px;
    }
  }

  .table-tip {
    margin-bottom: 8px;
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .rate-value {
    color: var(--el-color-danger);
    font-weight: 600;
  }

  .product-cell {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .product-thumb {
    flex-shrink: 0;
    width: 36px;
    height: 44px;
    border-radius: var(--art-radius-xs);
  }

  .product-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
