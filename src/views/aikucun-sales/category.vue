<!-- 爱库存销售：销售品类分析 -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.aikucunCategory.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.aikucunCategory.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.aikucunCategory.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.aikucunCategory.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.aikucunCategory.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="lastMonth">{{
              $t('page.aikucunCategory.lastMonth')
            }}</ElRadioButton>
            <ElRadioButton value="currentYear">{{
              $t('page.aikucunCategory.thisYear')
            }}</ElRadioButton>
            <ElRadioButton value="lastYear">{{
              $t('page.aikucunCategory.lastYear')
            }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.aikucunCategory.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.aikucunCategory.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.aikucunCategory.to')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="shortcuts"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.aikucunCategory.dimension')">
          <ElRadioGroup v-model="dimension" @change="load">
            <ElRadioButton value="category">{{
              $t('page.aikucunCategory.byCategory')
            }}</ElRadioButton>
            <ElRadioButton value="brand">{{ $t('page.aikucunCategory.byBrand') }}</ElRadioButton>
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
            $t('page.aikucunCategory.exportExcel')
          }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.startDate" class="range-item">
          <span class="range-tip">{{
            $t('page.aikucunCategory.dataRange', { start: data.startDate, end: data.endDate })
          }}</span>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.aikucunCategory.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.aikucunCategory.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <div class="kpi-grid">
          <div class="kpi-card kpi-amount">
            <div class="kpi-label">{{ $t('page.aikucunCategory.salesAmount') }}</div>
            <div class="kpi-value">¥{{ amountText(data.totalSalesAmount) }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunCategory.salesQty') }}</div>
            <div class="kpi-value">{{ numberText(data.totalQuantity) }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunCategory.orderCount') }}</div>
            <div class="kpi-value">{{ numberText(data.totalOrderCount) }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">
              {{ $t('page.aikucunCategory.dimensionCount', { label: dimensionLabel }) }}
            </div>
            <div class="kpi-value">{{ numberText(data.rows.length) }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunCategory.unitPrice') }}</div>
            <div class="kpi-value">¥{{ amountText(overallAvgPrice) }}</div>
            <div class="kpi-sub">{{ $t('page.aikucunCategory.unitPriceFormula') }}</div>
          </div>
        </div>

        <ElCard shadow="never" class="chart-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.aikucunCategory.titleTop', { label: dimensionLabel }) }}</h3>
              <span v-if="dimension === 'category'">
                {{ $t('page.aikucunCategory.categoryHint') }}
              </span>
              <span v-else>{{ $t('page.aikucunCategory.brandHint') }}</span>
            </div>
            <span class="card-total">{{
              $t('page.aikucunCategory.total', { amount: amountText(data.totalSalesAmount) })
            }}</span>
          </div>
          <div ref="barChartRef" class="bar-chart"></div>
        </ElCard>

        <ElCard shadow="never" class="table-card">
          <div class="table-head">
            <div>
              <h3>{{ $t('page.aikucunCategory.detailTitle', { label: dimensionLabel }) }}</h3>
              <span>{{ $t('page.aikucunCategory.tableHint', { count: data.rows.length }) }}</span>
            </div>
          </div>
          <div ref="tableWrapRef">
            <ElTable :data="data.rows" border stripe :max-height="maxHeight" row-key="name">
              <ElTableColumn
                prop="name"
                :label="dimensionLabel"
                min-width="140"
                fixed="left"
                show-overflow-tooltip
              />
              <ElTableColumn
                v-if="dimension === 'category'"
                :label="$t('page.aikucunCategory.fullCategory')"
                min-width="200"
                show-overflow-tooltip
              >
                <template #default="{ row }">
                  <span :class="{ 'sub-text': !row.fullName || row.fullName === row.name }">
                    {{ row.fullName && row.fullName !== row.name ? row.fullName : '-' }}
                  </span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                prop="salesAmount"
                :label="$t('page.aikucunCategory.salesAmount')"
                min-width="120"
                align="right"
                sortable
              >
                <template #default="{ row }">¥{{ amountText(row.salesAmount) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="share"
                :label="$t('page.aikucunCategory.shareCol')"
                min-width="110"
                align="right"
                sortable
              >
                <template #default="{ row }">{{ percentText(row.share) }}%</template>
              </ElTableColumn>
              <ElTableColumn
                prop="quantity"
                :label="$t('page.aikucunCategory.salesQty')"
                min-width="90"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="orderCount"
                :label="$t('page.aikucunCategory.orderCount')"
                min-width="90"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="avgPrice"
                :label="$t('page.aikucunCategory.unitPrice')"
                min-width="100"
                align="right"
                sortable
              >
                <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="refundAmount"
                :label="$t('page.aikucunCategory.refundAmount')"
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
    fetchAikucunSalesCategories,
    type AikucunSalesDimensionResponse,
    type AikucunSalesRangeParams
  } from '@/api/aikucun-sales'
  import {
    amountText,
    chartTheme,
    compactNumber,
    numberText,
    percentText,
    tooltipStyle
  } from './modules/sales-chart'

  defineOptions({ name: 'AikucunSalesCategory' })

  const { t } = useI18n()

  const { quickKey, customRange, isCustom, range, shortcuts, validate } = useQuickDateRange('30')
  const dimension = ref<'category' | 'brand'>('category')
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<AikucunSalesDimensionResponse | null>(null)
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('aikucun-sales:category:export'))

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)
  const { chartRef: barChartRef, initChart: initBarChart } = useChart()

  const params = computed<AikucunSalesRangeParams>(() => ({
    startDate: range.value?.startDate,
    endDate: range.value?.endDate
  }))

  const dimensionLabel = computed(() =>
    dimension.value === 'brand'
      ? t('page.aikucunCategory.brand')
      : t('page.aikucunCategory.category')
  )

  const hasData = computed(() => (data.value?.rows.length ?? 0) > 0)

  const overallAvgPrice = computed(() => {
    const total = Number(data.value?.totalSalesAmount ?? 0)
    const qty = Number(data.value?.totalQuantity ?? 0)
    return qty > 0 ? total / qty : 0
  })

  const buildExportSheets = (): AnalysisSheet[] => {
    const categoryData = data.value
    if (!categoryData) return []
    const label = dimensionLabel.value
    const isCategory = dimension.value === 'category'
    const detailHeader = isCategory
      ? [
          t('page.aikucunCategory.category'),
          t('page.aikucunCategory.fullCategory'),
          t('page.aikucunCategory.salesAmountYuan'),
          t('page.aikucunCategory.sharePercent'),
          t('page.aikucunCategory.salesQtyPieces'),
          t('page.aikucunCategory.orderCount'),
          t('page.aikucunCategory.unitPriceYuan'),
          t('page.aikucunCategory.refundYuan')
        ]
      : [
          t('page.aikucunCategory.brand'),
          t('page.aikucunCategory.salesAmountYuan'),
          t('page.aikucunCategory.sharePercent'),
          t('page.aikucunCategory.salesQtyPieces'),
          t('page.aikucunCategory.orderCount'),
          t('page.aikucunCategory.unitPriceYuan'),
          t('page.aikucunCategory.refundYuan')
        ]
    const detailRows = categoryData.rows.map((row) =>
      isCategory
        ? [
            row.name,
            row.fullName && row.fullName !== row.name ? row.fullName : '-',
            analysisNumber(row.salesAmount),
            analysisNumber(row.share),
            analysisNumber(row.quantity, 0),
            analysisNumber(row.orderCount, 0),
            analysisNumber(row.avgPrice),
            analysisNumber(row.refundAmount)
          ]
        : [
            row.name,
            analysisNumber(row.salesAmount),
            analysisNumber(row.share),
            analysisNumber(row.quantity, 0),
            analysisNumber(row.orderCount, 0),
            analysisNumber(row.avgPrice),
            analysisNumber(row.refundAmount)
          ]
    )
    return [
      {
        name: t('page.aikucunCategory.sheetOverview'),
        rows: [
          [t('page.aikucunCategory.exportTitle', { label })],
          [t('page.aikucunCategory.exportTime'), exportTimeText()],
          [
            t('page.aikucunCategory.dataRange', {
              start: categoryData.startDate,
              end: categoryData.endDate
            })
          ],
          [t('page.aikucunCategory.statDimension'), label],
          [],
          [t('page.aikucunCategory.metricCol'), t('page.aikucunCategory.valueCol')],
          [
            t('page.aikucunCategory.salesAmountYuan'),
            analysisNumber(categoryData.totalSalesAmount)
          ],
          [t('page.aikucunCategory.salesQtyPieces'), analysisNumber(categoryData.totalQuantity, 0)],
          [t('page.aikucunCategory.orderCount'), analysisNumber(categoryData.totalOrderCount, 0)],
          [t('page.aikucunCategory.dimensionCount', { label }), categoryData.rows.length],
          [t('page.aikucunCategory.unitPriceYuan'), analysisNumber(overallAvgPrice.value)]
        ]
      },
      {
        name: t('page.aikucunCategory.detailTitle', { label }),
        rows: [detailHeader, ...detailRows],
        formats: isCategory
          ? {
              2: ANALYSIS_FORMATS.amount,
              3: ANALYSIS_FORMATS.percent,
              4: ANALYSIS_FORMATS.integer,
              5: ANALYSIS_FORMATS.integer,
              6: ANALYSIS_FORMATS.amount,
              7: ANALYSIS_FORMATS.amount
            }
          : {
              1: ANALYSIS_FORMATS.amount,
              2: ANALYSIS_FORMATS.percent,
              3: ANALYSIS_FORMATS.integer,
              4: ANALYSIS_FORMATS.integer,
              5: ANALYSIS_FORMATS.amount,
              6: ANALYSIS_FORMATS.amount
            }
      }
    ]
  }

  const onExport = () => {
    const categoryData = data.value
    if (!categoryData) return
    exportExcel(
      t('page.aikucunCategory.exportFileName', {
        label: dimensionLabel.value,
        start: categoryData.startDate,
        end: categoryData.endDate
      }),
      buildExportSheets
    )
  }

  const buildBarOption = (): EChartsOption => {
    const items = [...(data.value?.rows ?? []).slice(0, 15)].reverse()
    const { primary, text, split } = chartTheme()
    return {
      animationDuration: 600,
      grid: { top: 10, right: 64, bottom: 8, left: 130 },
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
            `<div>${t('page.aikucunCategory.chartSalesShare', {
              amount: amountText(row.salesAmount),
              share: percentText(row.share, 1)
            })}</div>`,
            `<div>${t('page.aikucunCategory.chartQty', {
              count: numberText(row.quantity)
            })}</div>`,
            `<div>${t('page.aikucunCategory.chartOrders', {
              count: numberText(row.orderCount)
            })}</div>`,
            `<div>${t('page.aikucunCategory.chartUnitPrice', {
              amount: amountText(row.avgPrice)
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
        axisLabel: { color: text, fontSize: 12, width: 96, overflow: 'truncate' }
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

  const load = async () => {
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      data.value = await fetchAikucunSalesCategories({
        ...params.value,
        dimension: dimension.value
      })
      await nextTick()
      if (data.value.rows.length) initBarChart(buildBarOption())
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) forbidden.value = true
      else errorText.value = e?.message || t('page.aikucunCategory.loadFailed')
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
    dimension.value = 'category'
    load()
  }

  onMounted(load)
</script>

<style lang="scss" scoped src="./category.scss"></style>
