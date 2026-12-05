<!-- 爱库存销售：销售总览 -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.aikucunOverview.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.aikucunOverview.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.aikucunOverview.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.aikucunOverview.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.aikucunOverview.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="lastMonth">{{
              $t('page.aikucunOverview.lastMonth')
            }}</ElRadioButton>
            <ElRadioButton value="currentYear">{{
              $t('page.aikucunOverview.thisYear')
            }}</ElRadioButton>
            <ElRadioButton value="lastYear">{{
              $t('page.aikucunOverview.lastYear')
            }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.aikucunOverview.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.aikucunOverview.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.aikucunOverview.to')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="shortcuts"
            style="width: 260px"
          />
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
            $t('page.aikucunOverview.exportExcel')
          }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.startDate" class="range-item">
          <span class="range-tip">{{
            $t('page.aikucunOverview.dataRange', { start: data.startDate, end: data.endDate })
          }}</span>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.aikucunOverview.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.aikucunOverview.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <div class="kpi-grid">
          <div class="kpi-card kpi-amount">
            <div class="kpi-label">{{ $t('page.aikucunOverview.salesAmount') }}</div>
            <div class="kpi-value">¥{{ amountText(data.salesAmount) }}</div>
            <div class="kpi-sub" :title="$t('page.aikucunOverview.grossTitle')">
              {{
                $t('page.aikucunOverview.grossBeforeCancel', {
                  amount: amountText(data.grossSalesAmount)
                })
              }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunOverview.orderCount') }}</div>
            <div class="kpi-value">{{ numberText(data.orderCount) }}</div>
            <div class="kpi-sub">
              {{ $t('page.aikucunOverview.buyerCountSub', { count: numberText(data.buyerCount) }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunOverview.salesQty') }}</div>
            <div class="kpi-value">{{ numberText(data.quantity) }}</div>
            <div class="kpi-sub" :title="$t('page.aikucunOverview.grossTitle')">
              {{
                $t('page.aikucunOverview.grossQtyBeforeCancel', {
                  count: numberText(data.grossQuantity)
                })
              }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunOverview.avgOrderAmount') }}</div>
            <div class="kpi-value">¥{{ amountText(data.avgOrderAmount) }}</div>
            <div class="kpi-sub">{{ $t('page.aikucunOverview.avgOrderFormula') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunOverview.unitPrice') }}</div>
            <div class="kpi-value">¥{{ amountText(data.avgItemPrice) }}</div>
            <div class="kpi-sub">{{ $t('page.aikucunOverview.unitPriceFormula') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunOverview.refundAmount') }}</div>
            <div class="kpi-value">¥{{ amountText(data.refundAmount) }}</div>
            <div class="kpi-sub">{{ $t('page.aikucunOverview.refundSub') }}</div>
          </div>
        </div>

        <ElCard shadow="never" class="chart-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.aikucunOverview.trendTitle') }}</h3>
              <span>{{ data.startDate }} ~ {{ data.endDate }}</span>
            </div>
            <span class="card-total">{{
              $t('page.aikucunOverview.rangeSalesTotal', {
                amount: amountText(data.salesAmount)
              })
            }}</span>
          </div>
          <div ref="trendChartRef" class="trend-chart"></div>
        </ElCard>

        <ElCard shadow="never" class="activity-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.aikucunOverview.activityTitle') }}</h3>
              <span>
                {{ $t('page.aikucunOverview.activityHint') }}
              </span>
            </div>
            <div v-if="activityData" class="activity-summary">
              <span
                >{{ $t('page.aikucunOverview.activitySales') }}
                <b>¥{{ amountText(activityData.activitySalesAmount) }}</b></span
              >
              <span
                >{{ $t('page.aikucunOverview.activityOrders') }}
                <b>{{ numberText(activityData.activityOrderCount) }}</b></span
              >
              <span
                >{{ $t('page.aikucunOverview.activityCount') }}
                <b>{{ numberText(activityData.activityCount) }}</b></span
              >
              <span
                >{{ $t('page.aikucunOverview.activityShare') }}
                <b>{{ percentText(activityShare, 1) }}%</b></span
              >
            </div>
          </div>
          <ElTable
            v-if="activityRows.length"
            :data="activityRows"
            size="small"
            class="activity-table"
          >
            <ElTableColumn :label="$t('page.aikucunOverview.activityName')" min-width="230">
              <template #default="{ row }">
                <div
                  class="activity-name"
                  :title="row.activityName || $t('page.aikucunOverview.unnamedActivity')"
                >
                  {{ row.activityName || $t('page.aikucunOverview.unnamedActivity') }}
                </div>
                <div class="activity-id">
                  {{ $t('page.aikucunOverview.activityIdLabel', { id: row.activityId }) }}
                </div>
              </template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.aikucunOverview.activityRange')" width="190">
              <template #default="{ row }">
                <div class="activity-time">{{ formatTime(row.firstOrderTime) }}</div>
                <div class="activity-time sub">~ {{ formatTime(row.lastOrderTime) }}</div>
              </template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.aikucunOverview.orderCount')" width="88" align="right">
              <template #default="{ row }">{{ numberText(row.orderCount) }}</template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.aikucunOverview.buyerCountCol')"
              width="88"
              align="right"
            >
              <template #default="{ row }">{{ numberText(row.buyerCount) }}</template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.aikucunOverview.activeSkuCol')"
              width="96"
              align="right"
            >
              <template #default="{ row }">{{ numberText(row.productCount) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.aikucunOverview.salesQty')" width="80" align="right">
              <template #default="{ row }">{{ numberText(row.quantity) }}</template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.aikucunOverview.salesAmount')"
              width="120"
              align="right"
            >
              <template #default="{ row }">
                <span class="activity-amount">¥{{ amountText(row.salesAmount) }}</span>
              </template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.aikucunOverview.avgOrderCol')"
              width="110"
              align="right"
            >
              <template #default="{ row }">¥{{ amountText(row.avgOrderAmount) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.aikucunOverview.refundCol')" width="110" align="right">
              <template #default="{ row }">¥{{ amountText(row.refundAmount) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.aikucunOverview.shareCol')" width="150">
              <template #default="{ row }">
                <div class="share-cell">
                  <ElProgress
                    :percentage="Math.min(Number(row.share), 100)"
                    :show-text="false"
                    :stroke-width="6"
                    class="share-bar"
                  />
                  <span class="share-text">{{ percentText(row.share, 1) }}%</span>
                </div>
              </template>
            </ElTableColumn>
          </ElTable>
          <ElEmpty
            v-else
            :image-size="64"
            :description="$t('page.aikucunOverview.emptyActivity')"
          />
        </ElCard>

        <div class="chart-grid">
          <ElCard v-if="data.topCategories.length" shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.aikucunOverview.topCategoryTitle') }}</h3>
                <span>{{ $t('page.aikucunOverview.topCategoryHint') }}</span>
              </div>
            </div>
            <div ref="categoryChartRef" class="sub-chart"></div>
          </ElCard>

          <ElCard v-if="data.topProvinces.length" shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.aikucunOverview.topProvinceTitle') }}</h3>
                <span>{{ $t('page.aikucunOverview.topProvinceHint') }}</span>
              </div>
            </div>
            <div ref="provinceChartRef" class="sub-chart"></div>
          </ElCard>

          <ElCard v-if="data.statusDistribution.length" shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.aikucunOverview.statusTitle') }}</h3>
                <span>{{ $t('page.aikucunOverview.statusHint') }}</span>
              </div>
            </div>
            <div ref="statusChartRef" class="sub-chart"></div>
          </ElCard>
        </div>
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
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    exportTimeText,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import {
    fetchAikucunSalesActivities,
    fetchAikucunSalesOverview,
    type AikucunSalesActivityResponse,
    type AikucunSalesOverview,
    type AikucunSalesRangeParams
  } from '@/api/aikucun-sales'
  import { AIKUCUN_ORDER_STATUS_MAP } from '@/api/aikucun-order'
  import {
    amountText,
    chartTheme,
    compactNumber,
    numberText,
    percentText,
    tooltipStyle
  } from './modules/sales-chart'

  defineOptions({ name: 'AikucunSalesOverview' })

  const { t } = useI18n()

  const { quickKey, customRange, isCustom, range, shortcuts, validate } = useQuickDateRange('30')
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<AikucunSalesOverview | null>(null)
  const activityData = ref<AikucunSalesActivityResponse | null>(null)
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('aikucun-sales:overview:export'))

  const { chartRef: trendChartRef, initChart: initTrendChart } = useChart()
  const { chartRef: categoryChartRef, initChart: initCategoryChart } = useChart()
  const { chartRef: provinceChartRef, initChart: initProvinceChart } = useChart()
  const { chartRef: statusChartRef, initChart: initStatusChart } = useChart()

  const params = computed<AikucunSalesRangeParams>(() => ({
    startDate: range.value?.startDate,
    endDate: range.value?.endDate
  }))

  const hasData = computed(() => {
    if (!data.value) return false
    return Number(data.value.salesAmount) > 0 || data.value.trend.some((p) => p.orderCount > 0)
  })

  const activityRows = computed(() => activityData.value?.rows ?? [])

  /** 订单状态分布：status=6 为售后退款（平台侧同样落到已取消，接口已拆出） */
  const statusLabel = (status: number): string =>
    status === 6
      ? t('page.aikucunOverview.afterSaleRefund')
      : (AIKUCUN_ORDER_STATUS_MAP[status]?.label ??
        t('page.aikucunOverview.statusFallback', { status }))

  const activityShare = computed(() => {
    const total = Number(data.value?.salesAmount ?? 0)
    if (!total) return 0
    return (Number(activityData.value?.activitySalesAmount ?? 0) / total) * 100
  })

  const formatTime = (value?: string | null) => {
    if (!value) return '-'
    return value.replace('T', ' ').slice(0, 16)
  }

  const buildExportSheets = (): AnalysisSheet[] => {
    const overview = data.value
    if (!overview) return []
    const sheets: AnalysisSheet[] = [
      {
        name: t('page.aikucunOverview.sheetOverview'),
        rows: [
          [t('page.aikucunOverview.exportTitle')],
          [t('page.aikucunOverview.exportTime'), exportTimeText()],
          [
            t('page.aikucunOverview.dataRange', {
              start: overview.startDate,
              end: overview.endDate
            })
          ],
          [],
          [t('page.aikucunOverview.metricCol'), t('page.aikucunOverview.valueCol')],
          [t('page.aikucunOverview.salesAmountYuan'), analysisNumber(overview.salesAmount)],
          [
            t('page.aikucunOverview.grossSalesAmountYuan'),
            analysisNumber(overview.grossSalesAmount)
          ],
          [t('page.aikucunOverview.orderCount'), analysisNumber(overview.orderCount, 0)],
          [t('page.aikucunOverview.buyerCount'), analysisNumber(overview.buyerCount, 0)],
          [t('page.aikucunOverview.salesQtyPieces'), analysisNumber(overview.quantity, 0)],
          [t('page.aikucunOverview.grossQtyPieces'), analysisNumber(overview.grossQuantity, 0)],
          [t('page.aikucunOverview.activeSkuCount'), analysisNumber(overview.productCount, 0)],
          [t('page.aikucunOverview.avgOrderYuan'), analysisNumber(overview.avgOrderAmount)],
          [t('page.aikucunOverview.unitPriceYuan'), analysisNumber(overview.avgItemPrice)],
          [t('page.aikucunOverview.refundYuan'), analysisNumber(overview.refundAmount)],
          [],
          [
            t('page.aikucunOverview.activitySalesYuan'),
            analysisNumber(activityData.value?.activitySalesAmount)
          ],
          [
            t('page.aikucunOverview.activityOrderCount'),
            analysisNumber(activityData.value?.activityOrderCount, 0)
          ],
          [
            t('page.aikucunOverview.activityCountLabel'),
            analysisNumber(activityData.value?.activityCount, 0)
          ],
          [t('page.aikucunOverview.activitySharePercent'), analysisNumber(activityShare.value)]
        ]
      },
      {
        name: t('page.aikucunOverview.dailyTrend'),
        rows: [
          [
            t('page.aikucunOverview.dateCol'),
            t('page.aikucunOverview.salesAmountYuan'),
            t('page.aikucunOverview.orderCount'),
            t('page.aikucunOverview.salesQtyPieces')
          ],
          ...overview.trend.map((point) => [
            point.statDate,
            analysisNumber(point.salesAmount),
            analysisNumber(point.orderCount, 0),
            analysisNumber(point.quantity, 0)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.amount,
          2: ANALYSIS_FORMATS.integer,
          3: ANALYSIS_FORMATS.integer
        }
      }
    ]

    if (activityRows.value.length) {
      sheets.push({
        name: t('page.aikucunOverview.activitySheet'),
        rows: [
          [
            t('page.aikucunOverview.activityName'),
            t('page.aikucunOverview.activityIdCol'),
            t('page.aikucunOverview.firstOrderTime'),
            t('page.aikucunOverview.lastOrderTime'),
            t('page.aikucunOverview.orderCount'),
            t('page.aikucunOverview.buyerCountCol'),
            t('page.aikucunOverview.activeSku'),
            t('page.aikucunOverview.salesQtyPieces'),
            t('page.aikucunOverview.salesAmountYuan'),
            t('page.aikucunOverview.avgOrderYuan'),
            t('page.aikucunOverview.refundYuan'),
            t('page.aikucunOverview.sharePercent')
          ],
          ...activityRows.value.map((row) => [
            row.activityName || t('page.aikucunOverview.unnamedActivity'),
            row.activityId,
            formatTime(row.firstOrderTime),
            formatTime(row.lastOrderTime),
            analysisNumber(row.orderCount, 0),
            analysisNumber(row.buyerCount, 0),
            analysisNumber(row.productCount, 0),
            analysisNumber(row.quantity, 0),
            analysisNumber(row.salesAmount),
            analysisNumber(row.avgOrderAmount),
            analysisNumber(row.refundAmount),
            analysisNumber(row.share)
          ])
        ],
        formats: {
          4: ANALYSIS_FORMATS.integer,
          5: ANALYSIS_FORMATS.integer,
          6: ANALYSIS_FORMATS.integer,
          7: ANALYSIS_FORMATS.integer,
          8: ANALYSIS_FORMATS.amount,
          9: ANALYSIS_FORMATS.amount,
          10: ANALYSIS_FORMATS.amount,
          11: ANALYSIS_FORMATS.percent1
        }
      })
    }

    if (overview.topCategories.length) {
      sheets.push({
        name: t('page.aikucunOverview.categoryTopSheet'),
        rows: [
          [
            t('page.aikucunOverview.categoryCol'),
            t('page.aikucunOverview.salesAmountYuan'),
            t('page.aikucunOverview.sharePercent'),
            t('page.aikucunOverview.salesQtyPieces'),
            t('page.aikucunOverview.orderCount'),
            t('page.aikucunOverview.unitPriceYuan'),
            t('page.aikucunOverview.refundYuan')
          ],
          ...overview.topCategories.map((row) => [
            row.name,
            analysisNumber(row.salesAmount),
            analysisNumber(row.share),
            analysisNumber(row.quantity, 0),
            analysisNumber(row.orderCount, 0),
            analysisNumber(row.avgPrice),
            analysisNumber(row.refundAmount)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.amount,
          2: ANALYSIS_FORMATS.percent1,
          3: ANALYSIS_FORMATS.integer,
          4: ANALYSIS_FORMATS.integer,
          5: ANALYSIS_FORMATS.amount,
          6: ANALYSIS_FORMATS.amount
        }
      })
    }

    if (overview.topProvinces.length) {
      sheets.push({
        name: t('page.aikucunOverview.provinceTopSheet'),
        rows: [
          [
            t('page.aikucunOverview.provinceCol'),
            t('page.aikucunOverview.cityCol'),
            t('page.aikucunOverview.salesAmountYuan'),
            t('page.aikucunOverview.sharePercent'),
            t('page.aikucunOverview.salesQtyPieces'),
            t('page.aikucunOverview.orderCount'),
            t('page.aikucunOverview.refundYuan')
          ],
          ...overview.topProvinces.map((row) => [
            row.name,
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
          3: ANALYSIS_FORMATS.percent1,
          4: ANALYSIS_FORMATS.integer,
          5: ANALYSIS_FORMATS.integer,
          6: ANALYSIS_FORMATS.amount
        }
      })
    }

    if (overview.statusDistribution.length) {
      sheets.push({
        name: t('page.aikucunOverview.orderStatusCol'),
        rows: [
          [
            t('page.aikucunOverview.orderStatusCol'),
            t('page.aikucunOverview.orderCount'),
            t('page.aikucunOverview.orderAmountYuan')
          ],
          ...overview.statusDistribution.map((row) => [
            statusLabel(row.status),
            analysisNumber(row.orderCount, 0),
            analysisNumber(row.salesAmount)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.integer,
          2: ANALYSIS_FORMATS.amount
        }
      })
    }

    return sheets
  }

  const onExport = () => {
    const overview = data.value
    if (!overview) return
    exportExcel(
      t('page.aikucunOverview.exportFileName', {
        start: overview.startDate,
        end: overview.endDate
      }),
      buildExportSheets
    )
  }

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
        formatter: (p: unknown) => {
          const list = Array.isArray(p) ? p : [p]
          const item = list[0] as { dataIndex?: number } | undefined
          const point = item?.dataIndex === undefined ? null : trend[item.dataIndex]
          if (!point) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${point.statDate}</div>`,
            `<div>${t('page.aikucunOverview.chartSales', {
              amount: amountText(point.salesAmount)
            })}</div>`,
            `<div>${t('page.aikucunOverview.chartOrders', {
              count: numberText(point.orderCount)
            })}</div>`,
            `<div>${t('page.aikucunOverview.chartQty', {
              count: numberText(point.quantity)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: trend.map((p) => p.statDate.slice(5)),
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 11 }
      },
      yAxis: [
        {
          type: 'value',
          name: t('page.aikucunOverview.salesAmount'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { lineStyle: { color: split, type: 'dashed' } },
          axisLabel: {
            color: text,
            fontSize: 11,
            formatter: (v: number) => compactNumber(v)
          }
        },
        {
          type: 'value',
          name: t('page.aikucunOverview.salesQty'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: {
            color: text,
            fontSize: 11,
            formatter: (v: number) => compactNumber(v)
          }
        }
      ],
      series: [
        {
          name: t('page.aikucunOverview.salesAmount'),
          type: 'bar',
          barMaxWidth: 26,
          data: trend.map((p) => Number(p.salesAmount)),
          itemStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: hexToRgba(primary, 0.85).rgba },
              { offset: 1, color: hexToRgba(primary, 0.25).rgba }
            ]),
            borderRadius: [4, 4, 0, 0]
          }
        },
        {
          name: t('page.aikucunOverview.salesQty'),
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 5,
          data: trend.map((p) => Number(p.quantity)),
          lineStyle: { width: 2.5, color: qtyColor },
          itemStyle: { color: qtyColor }
        }
      ]
    }
  }

  const buildRankOption = (
    rows: Array<{ name: string; salesAmount: number; share: number; orderCount: number }>
  ): EChartsOption => {
    const items = [...rows].reverse()
    const { primary, text, split } = chartTheme()
    return {
      animationDuration: 600,
      grid: { top: 10, right: 64, bottom: 8, left: 110 },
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
            `<div>${t('page.aikucunOverview.chartSalesShare', {
              amount: amountText(row.salesAmount),
              share: percentText(row.share, 1)
            })}</div>`,
            `<div>${t('page.aikucunOverview.chartOrders', {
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
        axisLabel: { color: text, fontSize: 12, width: 96, overflow: 'truncate' }
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 14,
          data: items.map((r) => ({
            value: Number(r.salesAmount),
            itemStyle: { color: primary, borderRadius: [0, 4, 4, 0] }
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

  const buildStatusOption = (): EChartsOption => {
    const rows = data.value?.statusDistribution ?? []
    const { text } = chartTheme()
    const colors: Record<number, string> = {
      1: '#e6a23c',
      2: '#67c23a',
      3: '#909399',
      6: '#f56c6c'
    }
    return {
      animationDuration: 600,
      tooltip: {
        trigger: 'item',
        ...tooltipStyle(),
        formatter: (p: unknown) => {
          const item = p as { dataIndex?: number }
          const row = item.dataIndex === undefined ? null : rows[item.dataIndex]
          if (!row) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${statusLabel(row.status)}</div>`,
            `<div>${t('page.aikucunOverview.chartOrders', {
              count: numberText(row.orderCount)
            })}</div>`,
            `<div>${t('page.aikucunOverview.chartOrderAmount', {
              amount: amountText(row.salesAmount)
            })}</div>`
          ].join('')
        }
      },
      legend: { bottom: 0, textStyle: { color: text, fontSize: 11 } },
      series: [
        {
          type: 'pie',
          radius: ['46%', '68%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#ffffff', borderWidth: 2 },
          label: { color: text, fontSize: 11, formatter: '{b}\n{d}%' },
          data: rows.map((r) => ({
            name: statusLabel(r.status),
            value: r.orderCount,
            itemStyle: { color: colors[r.status] ?? '#409eff' }
          }))
        }
      ]
    }
  }

  const renderCharts = () => {
    if (!data.value) return
    initTrendChart(buildTrendOption())
    if (data.value.topCategories.length) {
      initCategoryChart(
        buildRankOption(
          data.value.topCategories.map((r) => ({
            name: r.name,
            salesAmount: Number(r.salesAmount),
            share: Number(r.share),
            orderCount: r.orderCount
          }))
        )
      )
    }
    if (data.value.topProvinces.length) {
      initProvinceChart(
        buildRankOption(
          data.value.topProvinces.map((r) => ({
            name: r.name,
            salesAmount: Number(r.salesAmount),
            share: Number(r.share),
            orderCount: r.orderCount
          }))
        )
      )
    }
    if (data.value.statusDistribution.length) initStatusChart(buildStatusOption())
  }

  const load = async () => {
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      const [overview, activities] = await Promise.all([
        fetchAikucunSalesOverview(params.value),
        fetchAikucunSalesActivities(params.value).catch(() => null)
      ])
      data.value = overview
      activityData.value = activities
      await nextTick()
      renderCharts()
    } catch (e: any) {
      data.value = null
      activityData.value = null
      if (e?.code === 403) forbidden.value = true
      else errorText.value = e?.message || t('page.aikucunOverview.loadFailed')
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
    load()
  }

  onMounted(load)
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
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 240px;
  }

  .empty-card {
    padding: 40px;
  }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(158px, 1fr));
    gap: 10px;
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

  .chart-card {
    padding: 16px 18px 8px;
  }

  .activity-card {
    padding: 16px 18px 14px;
  }

  .activity-summary {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    font-size: 12px;
    color: var(--art-gray-600);

    b {
      font-weight: 600;
      color: var(--art-gray-800);
    }
  }

  .activity-table {
    margin-top: 12px;
  }

  .activity-name {
    overflow: hidden;
    font-size: 13px;
    font-weight: 500;
    color: var(--art-gray-800);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .activity-id {
    margin-top: 2px;
    font-size: 11px;
    color: var(--art-gray-500);
  }

  .activity-time {
    font-size: 12px;
    line-height: 18px;
    color: var(--art-gray-700);

    &.sub {
      color: var(--art-gray-500);
    }
  }

  .activity-amount {
    font-weight: 600;
    color: var(--el-color-primary);
  }

  .share-cell {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .share-bar {
    flex: 1;
    min-width: 40px;
  }

  .share-text {
    flex-shrink: 0;
    font-size: 11px;
    color: var(--art-gray-600);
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
    grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
    gap: 12px;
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
