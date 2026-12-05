<!-- 爱库存销售：销售地域分析 -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.aikucunRegion.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.aikucunRegion.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.aikucunRegion.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.aikucunRegion.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.aikucunRegion.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="lastMonth">{{
              $t('page.aikucunRegion.lastMonth')
            }}</ElRadioButton>
            <ElRadioButton value="currentYear">{{
              $t('page.aikucunRegion.thisYear')
            }}</ElRadioButton>
            <ElRadioButton value="lastYear">{{ $t('page.aikucunRegion.lastYear') }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.aikucunRegion.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.aikucunRegion.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.aikucunRegion.to')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="shortcuts"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.aikucunRegion.dimension')">
          <ElRadioGroup v-model="dimension" @change="load">
            <ElRadioButton value="province">{{
              $t('page.aikucunRegion.byProvince')
            }}</ElRadioButton>
            <ElRadioButton value="city">{{ $t('page.aikucunRegion.byCity') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">{{
            $t('page.common.search')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton
            v-if="canExport"
            :loading="exporting"
            :disabled="!data || loading"
            @click="onExport"
          >{{
            $t('page.aikucunRegion.exportExcel')
          }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.startDate" class="range-item">
          <span class="range-tip">{{
            $t('page.aikucunRegion.dataRange', { start: data.startDate, end: data.endDate })
          }}</span>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.aikucunRegion.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.aikucunRegion.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <div class="kpi-grid">
          <div class="kpi-card kpi-amount">
            <div class="kpi-label">{{ $t('page.aikucunRegion.salesAmount') }}</div>
            <div class="kpi-value">¥{{ amountText(data.totalSalesAmount) }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunRegion.salesQty') }}</div>
            <div class="kpi-value">{{ numberText(data.totalQuantity) }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunRegion.orderCount') }}</div>
            <div class="kpi-value">{{ numberText(data.totalOrderCount) }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">
              {{ $t('page.aikucunRegion.coverageCount', { label: dimensionLabel }) }}
            </div>
            <div class="kpi-value">{{ numberText(data.rows.length) }}</div>
          </div>
        </div>

        <ElCard shadow="never" class="chart-card">
          <div class="card-head">
            <div>
              <h3>{{ chartTitle }}</h3>
              <span>{{ chartHint }}</span>
            </div>
            <div class="card-actions">
              <ElRadioGroup
                v-if="dimension === 'province'"
                v-model="chartType"
                size="small"
                @change="renderChart"
              >
                <ElRadioButton value="map">{{
                  $t('page.aikucunRegion.chartTypeMap')
                }}</ElRadioButton>
                <ElRadioButton value="bar">{{
                  $t('page.aikucunRegion.chartTypeBar')
                }}</ElRadioButton>
              </ElRadioGroup>
              <span class="card-total">{{
                $t('page.aikucunRegion.total', { amount: amountText(data.totalSalesAmount) })
              }}</span>
            </div>
          </div>
          <div ref="barChartRef" class="region-chart"></div>
        </ElCard>

        <ElCard shadow="never" class="table-card">
          <div class="table-head">
            <div>
              <h3>{{ $t('page.aikucunRegion.detailTitle', { label: dimensionLabel }) }}</h3>
              <span>{{ $t('page.aikucunRegion.tableHint', { count: data.rows.length }) }}</span>
            </div>
          </div>
          <div ref="tableWrapRef">
            <ElTable :data="data.rows" border stripe :max-height="maxHeight" row-key="name">
              <ElTableColumn
                prop="name"
                :label="dimensionLabel"
                min-width="160"
                fixed="left"
                show-overflow-tooltip
              />
              <ElTableColumn
                prop="salesAmount"
                :label="$t('page.aikucunRegion.salesAmount')"
                min-width="120"
                align="right"
                sortable
              >
                <template #default="{ row }">¥{{ amountText(row.salesAmount) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="share"
                :label="$t('page.aikucunRegion.shareCol')"
                min-width="110"
                align="right"
                sortable
              >
                <template #default="{ row }">{{ percentText(row.share) }}%</template>
              </ElTableColumn>
              <ElTableColumn
                prop="quantity"
                :label="$t('page.aikucunRegion.salesQty')"
                min-width="90"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="orderCount"
                :label="$t('page.aikucunRegion.orderCount')"
                min-width="90"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="refundAmount"
                :label="$t('page.aikucunRegion.refundAmount')"
                min-width="110"
                align="right"
                sortable
              >
                <template #default="{ row }">¥{{ amountText(row.refundAmount) }}</template>
              </ElTableColumn>
            </ElTable>
          </div>
        </ElCard>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onMounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { ElMessage } from 'element-plus'
  import { graphic, type EChartsOption } from '@/plugins/echarts'
  import { hexToRgba } from '@/utils/ui'
  import { useChart } from '@/hooks/core/useChart'
  import { useQuickDateRange } from '@/hooks/core/useQuickDateRange'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    exportTimeText,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import {
    fetchAikucunSalesRegions,
    type AikucunSalesRangeParams,
    type AikucunSalesRegionResponse
  } from '@/api/aikucun-sales'
  import {
    amountText,
    chartTheme,
    compactNumber,
    numberText,
    percentText,
    tooltipStyle
  } from './modules/sales-chart'
  import { ensureChinaMap, normalizeProvinceName } from './modules/china-map'

  defineOptions({ name: 'AikucunSalesRegion' })

  const { t } = useI18n()

  const { quickKey, customRange, isCustom, range, shortcuts, validate } = useQuickDateRange('30')
  const dimension = ref<'province' | 'city'>('province')
  const chartType = ref<'map' | 'bar'>('map')
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<AikucunSalesRegionResponse | null>(null)
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('aikucun-sales:region:export'))

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)
  const { chartRef: barChartRef, initChart: initBarChart, getChartInstance, isDark } = useChart()

  const params = computed<AikucunSalesRangeParams>(() => ({
    startDate: range.value?.startDate,
    endDate: range.value?.endDate
  }))

  const dimensionLabel = computed(() =>
    dimension.value === 'city' ? t('page.aikucunRegion.city') : t('page.aikucunRegion.province')
  )
  const hasData = computed(() => (data.value?.rows.length ?? 0) > 0)
  const showMap = computed(() => dimension.value === 'province' && chartType.value === 'map')
  const chartTitle = computed(() =>
    showMap.value
      ? t('page.aikucunRegion.chartTitleMap')
      : t('page.aikucunRegion.chartTopTitle', { label: dimensionLabel.value })
  )
  const chartHint = computed(() =>
    showMap.value
      ? t('page.aikucunRegion.chartHintMap')
      : dimension.value === 'city'
        ? t('page.aikucunRegion.chartHintBarCity')
        : t('page.aikucunRegion.chartHintBarProvince')
  )

  const buildExportSheets = (): AnalysisSheet[] => {
    const regionData = data.value
    if (!regionData) return []
    const label = dimensionLabel.value
    return [
      {
        name: t('page.aikucunRegion.sheetOverview'),
        rows: [
          [t('page.aikucunRegion.exportTitle')],
          [t('page.aikucunRegion.exportTime'), exportTimeText()],
          [
            t('page.aikucunRegion.dataRange', {
              start: regionData.startDate,
              end: regionData.endDate
            })
          ],
          [t('page.aikucunRegion.statDimension'), label],
          [],
          [t('page.aikucunRegion.metricCol'), t('page.aikucunRegion.valueCol')],
          [t('page.aikucunRegion.salesAmountYuan'), analysisNumber(regionData.totalSalesAmount)],
          [t('page.aikucunRegion.salesQtyPieces'), analysisNumber(regionData.totalQuantity, 0)],
          [t('page.aikucunRegion.orderCount'), analysisNumber(regionData.totalOrderCount, 0)],
          [t('page.aikucunRegion.coverageCount', { label }), regionData.rows.length]
        ]
      },
      {
        name: t('page.aikucunRegion.detailTitle', { label }),
        rows: [
          [
            t('page.aikucunRegion.province'),
            t('page.aikucunRegion.city'),
            t('page.aikucunRegion.salesAmountYuan'),
            t('page.aikucunRegion.sharePercent'),
            t('page.aikucunRegion.salesQtyPieces'),
            t('page.aikucunRegion.orderCount'),
            t('page.aikucunRegion.refundYuan')
          ],
          ...regionData.rows.map((row) => [
            row.province || '-',
            row.city || '-',
            analysisNumber(row.salesAmount),
            analysisNumber(row.share),
            analysisNumber(row.quantity, 0),
            analysisNumber(row.orderCount, 0),
            analysisNumber(row.refundAmount)
          ])
        ],
        formats: {
          2: ANALYSIS_FORMATS.amount,
          3: ANALYSIS_FORMATS.percent,
          4: ANALYSIS_FORMATS.integer,
          5: ANALYSIS_FORMATS.integer,
          6: ANALYSIS_FORMATS.amount
        }
      }
    ]
  }

  const onExport = () => {
    const regionData = data.value
    if (!regionData) return
    exportExcel(
      t('page.aikucunRegion.exportFileName', {
        start: regionData.startDate,
        end: regionData.endDate
      }),
      buildExportSheets
    )
  }

  const buildBarOption = (): EChartsOption => {
    const items = [...(data.value?.rows ?? []).slice(0, 15)].reverse()
    const { primary, text, split } = chartTheme()
    return {
      animationDuration: 600,
      grid: { top: 10, right: 64, bottom: 8, left: 150 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(),
        formatter: (p: unknown) => {
          const list = Array.isArray(p) ? p : [p]
          const item = list[0] as { dataIndex?: number } | undefined
          const row = item?.dataIndex === undefined ? null : items[item.dataIndex]
          if (!row) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${row.name}</div>`,
            `<div>${t('page.aikucunRegion.chartSalesShare', {
              amount: amountText(row.salesAmount),
              share: percentText(row.share, 1)
            })}</div>`,
            `<div>${t('page.aikucunRegion.chartQty', {
              count: numberText(row.quantity)
            })}</div>`,
            `<div>${t('page.aikucunRegion.chartOrders', {
              count: numberText(row.orderCount)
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
          formatter: (v: number) => compactNumber(v)
        }
      },
      yAxis: {
        type: 'category',
        data: items.map((r) => r.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 12, width: 136, overflow: 'truncate' }
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          data: items.map((r) => ({
            value: Number(r.salesAmount),
            itemStyle: {
              color: new graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: hexToRgba(primary, 0.45).rgba },
                { offset: 1, color: hexToRgba(primary, 0.9).rgba }
              ]),
              borderRadius: [0, 4, 4, 0]
            }
          })),
          label: {
            show: true,
            position: 'right',
            color: text,
            fontSize: 11,
            formatter: (p: unknown) => {
              const item = p as { dataIndex?: number }
              const row = item.dataIndex === undefined ? null : items[item.dataIndex]
              return row ? `${percentText(row.share, 1)}%` : ''
            }
          }
        }
      ]
    }
  }

  const buildMapOption = (): EChartsOption => {
    const rows = data.value?.rows ?? []
    const { primary, text } = chartTheme()
    const rowMap = new Map<string, (typeof rows)[number]>()
    const values: Array<{ name: string; value: number }> = []
    rows.forEach((row) => {
      const name = normalizeProvinceName(row.province)
      if (!name) return
      rowMap.set(name, row)
      values.push({ name, value: Number(row.salesAmount) })
    })
    const max = Math.max(...values.map((item) => item.value), 1)
    const dark = isDark.value
    return {
      animationDuration: 600,
      tooltip: {
        trigger: 'item',
        ...tooltipStyle(),
        formatter: (p: unknown) => {
          const name = (p as { name?: string })?.name ?? ''
          const row = rowMap.get(name)
          if (!row)
            return `<div style="font-weight:600">${name}</div><div>${t(
              'page.aikucunRegion.noSales'
            )}</div>`
          return [
            `<div style="font-weight:600;margin-bottom:4px">${row.province}</div>`,
            `<div>${t('page.aikucunRegion.chartSalesShare', {
              amount: amountText(row.salesAmount),
              share: percentText(row.share, 1)
            })}</div>`,
            `<div>${t('page.aikucunRegion.chartQty', {
              count: numberText(row.quantity)
            })}</div>`,
            `<div>${t('page.aikucunRegion.chartOrders', {
              count: numberText(row.orderCount)
            })}</div>`
          ].join('')
        }
      },
      visualMap: {
        min: 0,
        max,
        left: 16,
        bottom: 16,
        text: [t('page.aikucunRegion.high'), t('page.aikucunRegion.low')],
        calculable: true,
        itemWidth: 12,
        itemHeight: 100,
        textStyle: { color: text, fontSize: 11 },
        inRange: {
          color: dark ? ['#16324f', '#2f6fb3', primary] : ['#e8f1ff', '#9cc4ff', primary]
        }
      },
      series: [
        {
          type: 'map',
          map: 'china',
          roam: false,
          zoom: 1,
          layoutCenter: ['50%', '50%'],
          layoutSize: '120%',
          label: { show: false },
          itemStyle: {
            areaColor: dark ? '#1f2a3a' : '#f2f5fa',
            borderColor: dark ? '#3a4250' : '#d8dee8',
            borderWidth: 0.7
          },
          emphasis: {
            label: { show: true, color: '#ffffff', fontSize: 11 },
            itemStyle: { areaColor: primary }
          },
          data: values
        }
      ]
    }
  }

  const renderChart = async () => {
    if (!data.value?.rows.length) return
    if (showMap.value) {
      try {
        await ensureChinaMap()
      } catch (e) {
        ElMessage.error(e instanceof Error ? e.message : t('page.aikucunRegion.mapFallback'))
        chartType.value = 'bar'
      }
    }
    getChartInstance()?.clear()
    initBarChart(showMap.value ? buildMapOption() : buildBarOption())
  }

  const load = async () => {
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      data.value = await fetchAikucunSalesRegions({
        ...params.value,
        dimension: dimension.value
      })
      await nextTick()
      if (data.value.rows.length) await renderChart()
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) forbidden.value = true
      else errorText.value = e?.message || t('page.aikucunRegion.loadFailed')
    } finally {
      loading.value = false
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
    quickKey.value = '30'
    customRange.value = null
    dimension.value = 'province'
    load()
  }

  onMounted(load)
</script>

<style lang="scss" scoped src="./region.scss"></style>
