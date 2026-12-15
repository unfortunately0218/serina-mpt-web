<!-- 单品详情抽屉：价格体系等页面直接打开，不跳转罗盘单品分析页 -->
<template>
  <ElDrawer
    v-model="visible"
    :title="$t('page.compassProduct.detailTitle')"
    :size="size || '72%'"
    class="product-detail-drawer"
    @opened="onOpened"
    @closed="onClosed"
  >
    <div v-loading="loading" class="detail-body">
      <ElEmpty
        v-if="!loading && !detail"
        :description="error || $t('page.compassProduct.detailEmptyText')"
      />
      <template v-else-if="detail">
        <div class="detail-head">
          <CompressedImage
            v-if="detail.imageUrl"
            :src="detail.imageUrl"
            :preview-src-list="[detail.imageUrl]"
            fit="cover"
            class="detail-thumb"
          />
          <div class="detail-info">
            <div class="detail-name">
              <a
                v-if="detail.productUrl"
                :href="detail.productUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="product-link"
                >{{ detail.productName || detail.msn }}</a
              >
              <template v-else>{{ detail.productName || detail.msn }}</template>
            </div>
            <div class="detail-codes">
              <ElTag v-if="detail.msn" size="small" effect="plain">{{
                $t('page.compassProduct.msnCode', { msn: detail.msn })
              }}</ElTag>
              <ElTag v-if="detail.osn" size="small" effect="plain">{{
                $t('page.compassProduct.osnCode', { osn: detail.osn })
              }}</ElTag>
              <span v-if="detail.msnCount > 1" class="sub-text">{{
                $t('page.compassProduct.styleMsnCount', { count: detail.msnCount })
              }}</span>
              <span class="sub-text">{{
                detail.warehouse || $t('page.compassProduct.warehouseNotConfigured')
              }}</span>
              <span class="sub-text">{{
                detail.categoryName || $t('page.compassProduct.uncategorized')
              }}</span>
            </div>
            <div class="sub-text">
              {{
                $t('page.compassProduct.detailRange', {
                  start: detail.startDate || '-',
                  end: detail.endDate || '-'
                })
              }}
            </div>
          </div>
        </div>

        <div class="kpi-grid">
          <div
            v-for="kpi in detailKpis"
            :key="kpi.label"
            class="kpi-card"
            :class="{ 'kpi-amount': kpi.primary }"
          >
            <div class="kpi-label">{{ kpi.label }}</div>
            <div class="kpi-value">{{ kpi.value }}</div>
            <div class="kpi-sub">{{ kpi.sub }}</div>
          </div>
        </div>

        <ElCard v-if="!detail.rows.length" shadow="never" class="empty-card">
          <ElEmpty :description="$t('page.compassProduct.detailEmptyText')" />
        </ElCard>

        <ElCard v-show="detail.rows.length > 0" shadow="never" class="chart-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.compassProduct.trendTitle') }}</h3>
              <span>{{ detail.startDate }} ~ {{ detail.endDate }}</span>
            </div>
            <span class="card-total">{{
              $t('page.compassProduct.cardTotal', {
                amount: compactAmount(detail.summary.salesAmount)
              })
            }}</span>
          </div>
          <div ref="salesChartRef" class="detail-chart"></div>
        </ElCard>

        <ElCard v-show="detail.rows.length > 0" shadow="never" class="chart-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.compassProduct.trafficTitle') }}</h3>
              <span>{{ $t('page.compassProduct.trafficSub') }}</span>
            </div>
          </div>
          <div ref="trafficChartRef" class="detail-chart"></div>
        </ElCard>

        <ElCard v-if="detail.rows.length" shadow="never" class="chart-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.compassProduct.dailyTitle') }}</h3>
              <span>{{ $t('page.compassProduct.dailySub') }}</span>
            </div>
          </div>
          <ElTable :data="detail.rows" border stripe max-height="320">
            <ElTableColumn :label="$t('page.compassProduct.dateColumn')" width="110" fixed="left">
              <template #default="{ row }">{{ row.statDate || '-' }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.compassProduct.salesAmount')" width="120" align="right">
              <template #default="{ row }">
                <span class="pay-amount">¥{{ compactAmount(row.salesAmount) }}</span>
              </template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.compassProduct.salesQty')" width="80" align="right">
              <template #default="{ row }">{{ numberText(row.salesQty) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.compassProduct.unitPrice')" width="100" align="right">
              <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.compassProduct.exposureUv')" width="100" align="right">
              <template #default="{ row }">{{ compactNumber(row.exposureUv) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.compassProduct.detailUv')" width="100" align="right">
              <template #default="{ row }">{{ numberText(row.detailUv) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.compassProduct.clickRate')" width="90" align="right">
              <template #default="{ row }">{{ percentText(row.clickRate) }}%</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.compassProduct.conversionRate')" width="100" align="right">
              <template #default="{ row }">{{ percentText(row.conversionRate) }}%</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.compassProduct.cartUv')" width="90" align="right">
              <template #default="{ row }">{{ numberText(row.cartUv) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.compassProduct.favoriteCount')" width="90" align="right">
              <template #default="{ row }">{{ numberText(row.favoriteCount) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.compassProduct.customerCount')" width="90" align="right">
              <template #default="{ row }">{{ numberText(row.customerCount) }}</template>
            </ElTableColumn>
          </ElTable>
        </ElCard>
      </template>
    </div>
  </ElDrawer>
</template>

<script setup lang="ts">
  import { computed, nextTick, ref, watch } from 'vue'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { useI18n } from 'vue-i18n'
  import {
    ElCard,
    ElDrawer,
    ElEmpty,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { graphic, type EChartsOption } from '@/plugins/echarts'
  import { useChart } from '@/hooks/core/useChart'
  import { compactAmount, compactNumber, getCssVar, hexToRgba } from '@/utils/ui'
  import {
    fetchCompassProductDaily,
    type CompassProductDailyResponse
  } from '@/api/compass-analysis'

  defineOptions({ name: 'ProductDetailDrawer' })

  const props = defineProps<{
    modelValue: boolean
    /** 款号：按整款查看 */
    msn?: string
    /** 货号：款号为空时按货号查看 */
    osn?: string
    /** 近 N 天，优先于起止日期 */
    days?: number | null
    startDate?: string
    endDate?: string
    warehouses?: string[]
    /** 抽屉宽度 */
    size?: string
  }>()

  const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>()

  const { t } = useI18n()

  const visible = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value)
  })

  const loading = ref(false)
  const error = ref('')
  const detail = ref<CompassProductDailyResponse | null>(null)
  const opened = ref(false)
  const { chartRef: salesChartRef, initChart: initSalesChart } = useChart()
  const { chartRef: trafficChartRef, initChart: initTrafficChart } = useChart()

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const percentText = (value?: number | null) => Number(value ?? 0).toFixed(2)

  const detailKpis = computed(() => {
    const s = detail.value?.summary
    if (!s) return []
    return [
      {
        label: t('page.compassProduct.salesAmount'),
        value: `¥${compactAmount(s.salesAmount)}`,
        sub: t('page.compassProduct.activeDaysSub', { days: s.activeDays }),
        primary: true
      },
      {
        label: t('page.compassProduct.salesQty'),
        value: compactNumber(s.salesQty),
        sub: t('page.compassProduct.unitPriceSub', { value: amountText(s.avgPrice) })
      },
      {
        label: t('page.compassProduct.exposureUv'),
        value: compactNumber(s.exposureUv),
        sub: t('page.compassProduct.uvValueSub', { value: amountText(s.exposureUvValue) })
      },
      {
        label: t('page.compassProduct.detailUv'),
        value: compactNumber(s.detailUv),
        sub: t('page.compassProduct.clickRateSub', { rate: percentText(s.clickRate) })
      },
      {
        label: t('page.compassProduct.conversionRate'),
        value: `${percentText(s.conversionRate)}%`,
        sub: t('page.compassProduct.customerCountSub', { count: numberText(s.customerCount) })
      },
      {
        label: t('page.compassProduct.cartFavorite'),
        value: `${numberText(s.cartUv)} / ${numberText(s.favoriteCount)}`,
        sub: t('page.compassProduct.cartRateSub', { rate: percentText(s.cartRate) })
      }
    ]
  })

  const loadDetail = async () => {
    loading.value = true
    error.value = ''
    detail.value = null
    const range =
      props.days !== null && props.days !== undefined
        ? { days: props.days }
        : { startDate: props.startDate, endDate: props.endDate }
    try {
      detail.value = await fetchCompassProductDaily({
        ...range,
        warehouses: props.warehouses?.length ? props.warehouses : ['主仓'],
        msn: props.msn || undefined,
        osn: props.msn ? undefined : props.osn || undefined
      })
    } catch (e: any) {
      error.value = e?.message || t('page.compassProduct.detailLoadFailed')
    } finally {
      loading.value = false
      await nextTick()
      if (opened.value) renderCharts()
    }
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

  const buildSalesOption = (): EChartsOption => {
    const points = detail.value?.rows ?? []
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
          const point = item?.dataIndex === undefined ? null : points[item.dataIndex]
          if (!point) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${point.statDate || ''}</div>`,
            `<div>${t('page.compassProduct.tooltipSales', {
              value: amountText(point.salesAmount)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipQty', {
              value: numberText(point.salesQty)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipUnitPrice', {
              value: amountText(point.avgPrice)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: points.map((point) => point.statDate?.slice(5) ?? ''),
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 11 }
      },
      yAxis: [
        {
          type: 'value',
          name: t('page.compassProduct.salesAmount'),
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
          name: t('page.compassProduct.salesQty'),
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
          name: t('page.compassProduct.salesAmount'),
          type: 'bar',
          barMaxWidth: 26,
          data: points.map((point) => Number(point.salesAmount)),
          itemStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: hexToRgba(primary, 0.85).rgba },
              { offset: 1, color: hexToRgba(primary, 0.25).rgba }
            ]),
            borderRadius: [4, 4, 0, 0]
          }
        },
        {
          name: t('page.compassProduct.salesQty'),
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 5,
          data: points.map((point) => Number(point.salesQty)),
          lineStyle: { width: 2.5, color: qtyColor },
          itemStyle: { color: qtyColor }
        }
      ]
    }
  }

  const buildTrafficOption = (): EChartsOption => {
    const points = detail.value?.rows ?? []
    const { primary, text, split } = chartTheme()
    const detailColor = '#14DEBA'
    const rateColor = '#FFAF20'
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
          const point = item?.dataIndex === undefined ? null : points[item.dataIndex]
          if (!point) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${point.statDate || ''}</div>`,
            `<div>${t('page.compassProduct.tooltipExposure', {
              value: numberText(point.exposureUv)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipDetail', {
              value: numberText(point.detailUv)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipClickRate', {
              rate: percentText(point.clickRate)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipConversion', {
              rate: percentText(point.conversionRate)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipCartFavorite', {
              cart: numberText(point.cartUv),
              favorite: numberText(point.favoriteCount)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: points.map((point) => point.statDate?.slice(5) ?? ''),
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 11 }
      },
      yAxis: [
        {
          type: 'value',
          name: 'UV',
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
          name: t('page.compassProduct.axisRate'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: {
            color: text,
            fontSize: 11,
            formatter: (value: number) => `${value}%`
          }
        }
      ],
      series: [
        {
          name: t('page.compassProduct.exposureUv'),
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          data: points.map((point) => Number(point.exposureUv)),
          lineStyle: { width: 2, color: primary },
          itemStyle: { color: primary },
          areaStyle: { color: hexToRgba(primary, 0.14).rgba }
        },
        {
          name: t('page.compassProduct.detailUv'),
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          data: points.map((point) => Number(point.detailUv)),
          lineStyle: { width: 2, color: detailColor },
          itemStyle: { color: detailColor }
        },
        {
          name: t('page.compassProduct.clickRate'),
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          data: points.map((point) => Number(point.clickRate)),
          lineStyle: { width: 2, color: rateColor, type: 'dashed' },
          itemStyle: { color: rateColor }
        }
      ]
    }
  }

  const renderCharts = () => {
    if (!detail.value?.rows.length) return
    initSalesChart(buildSalesOption())
    initTrafficChart(buildTrafficOption())
  }

  const onOpened = () => {
    opened.value = true
    renderCharts()
  }

  const onClosed = () => {
    opened.value = false
    detail.value = null
    error.value = ''
  }

  watch(
    () => props.modelValue,
    (value) => {
      if (value) void loadDetail()
    }
  )

  watch(
    () => [props.msn, props.osn],
    () => {
      if (props.modelValue) void loadDetail()
    }
  )
</script>

<style lang="scss" scoped src="./product-detail-drawer.scss"></style>
