<!-- 罗盘数据分析：各仓销售对比时间轴（本期 vs 去年同期） -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassWarehouseTimeline.dimensionLabel')">
          <ElRadioGroup v-model="dimension">
            <ElRadioButton v-for="item in dimensionOptions" :key="item.key" :value="item.key">
              {{ item.label }}
            </ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassWarehouseTimeline.monthLabel')">
          <ElDatePicker
            v-model="selectedMonth"
            type="month"
            value-format="YYYY-MM"
            clearable
            style="width: 160px"
            :placeholder="$t('page.compassWarehouseTimeline.monthPlaceholder')"
            @change="load"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassWarehouseTimeline.warehouse')">
          <ElSelect
            v-model="warehouses"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 220px"
            :placeholder="$t('page.compassWarehouseTimeline.allWarehouses')"
            @change="onWarehouseChange"
          >
            <ElOption v-for="w in warehouseOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElCheckbox v-model="showLastYear">{{
            $t('page.compassWarehouseTimeline.showLastYear')
          }}</ElCheckbox>
          <ElCheckbox v-model="mergeWarehouses">{{
            $t('page.compassWarehouseTimeline.mergeWarehouses')
          }}</ElCheckbox>
        </ElFormItem>
        <ElFormItem
          v-if="mergeWarehouses"
          :label="$t('page.compassWarehouseTimeline.mergeSelectLabel')"
        >
          <ElSelect
            v-model="mergeTargets"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 240px"
            :placeholder="$t('page.compassWarehouseTimeline.mergePlaceholder')"
          >
            <ElOption v-for="w in mergeOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="load">{{
            $t('page.common.refresh')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton v-if="canExport" :loading="exporting" :disabled="!data || loading" @click="onExport">{{
            $t('page.compassWarehouseTimeline.exportExcel')
          }}</ElButton>
        </ElFormItem>
      </ElForm>
      <div class="scope-tip">{{ $t('page.compassWarehouseTimeline.scopeTip') }}</div>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.compassWarehouseTimeline.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.compassWarehouseTimeline.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <ElCard shadow="never" class="heat-card">
          <div class="card-head">
            <div>
              <h3>
                {{
                  $t('page.compassWarehouseTimeline.timelineTitle', { dimension: currentDimLabel })
                }}
              </h3>
              <span>
                {{
                  monthMode
                    ? $t('page.compassWarehouseTimeline.loadedRangeMonth', {
                        start: data.startDate,
                        end: data.endDate,
                        days: data.days
                      })
                    : $t('page.compassWarehouseTimeline.loadedRange', {
                        start: data.startDate,
                        end: data.endDate,
                        days: data.days
                      })
                }}
              </span>
            </div>
            <div class="head-actions">
              <span v-if="!hasMoreOlder && !monthMode" class="older-tip">{{
                $t('page.compassWarehouseTimeline.allLoaded')
              }}</span>
              <ElButton size="small" text @click="scrollHeatToLatest()">{{
                $t('page.compassWarehouseTimeline.backToLatest')
              }}</ElButton>
              <div class="heat-legend">
                <span>{{ $t('page.compassWarehouseTimeline.legendLow') }}</span>
                <span class="heat-bar" :style="{ backgroundImage: heatLegendGradient }"></span>
                <span>{{ $t('page.compassWarehouseTimeline.legendHigh') }}</span>
                <span class="heat-max">{{
                  $t('page.compassWarehouseTimeline.legendMax', { value: heatMaxText })
                }}</span>
              </div>
            </div>
          </div>
          <div ref="heatWrapRef" class="heat-wrap" @scroll.capture="onHeatScroll">
            <div v-if="loadingOlder" class="older-loading">
              <ElIcon class="is-loading"><Loading /></ElIcon>
              <span>{{ $t('page.compassWarehouseTimeline.loadingOlder') }}</span>
            </div>
            <div v-if="loadingNewer" class="newer-loading">
              <ElIcon class="is-loading"><Loading /></ElIcon>
              <span>{{ $t('page.compassWarehouseTimeline.loadingNewer') }}</span>
            </div>
            <ElTable
              :data="heatRows"
              class="heat-table"
              border
              size="small"
              :span-method="heatSpanMethod"
              :cell-style="heatCellStyle"
              :row-class-name="heatRowClass"
            >
              <ElTableColumn
                prop="warehouse"
                :label="$t('page.compassWarehouseTimeline.warehouse')"
                width="132"
                fixed="left"
                show-overflow-tooltip
              />
              <ElTableColumn
                :label="$t('page.compassWarehouseTimeline.basis')"
                width="88"
                fixed="left"
                align="center"
              >
                <template #default="{ row }">
                  <span class="period-label" :class="row.kind">{{ periodLabel(row.kind) }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                v-for="col in heatColumns"
                :key="col.date"
                :prop="`heat:${col.date}`"
                :label="col.date.slice(5)"
                width="76"
                align="center"
              >
                <template #default="{ row }">
                  <div class="heat-cell" :title="heatTitle(row, col)">
                    <span
                      v-if="row.kind === 'change'"
                      class="heat-change"
                      :class="deltaClass(row.cells[col.date]?.change)"
                    >
                      {{ heatChangeText(row.cells[col.date]) }}
                    </span>
                    <span v-else class="heat-value">
                      {{ heatValueText(row.cells[col.date], row.kind) }}
                    </span>
                  </div>
                </template>
              </ElTableColumn>
              <ElTableColumn
                v-if="monthMode"
                :label="$t('page.compassWarehouseTimeline.monthTotal')"
                width="96"
                fixed="right"
                align="center"
              >
                <template #default="{ row }">
                  <span
                    v-if="row.kind === 'change'"
                    class="heat-change"
                    :class="deltaClass(row.total?.change)"
                  >
                    {{ heatChangeText(row.total) }}
                  </span>
                  <span v-else class="heat-value total-value">
                    {{ heatValueText(row.total, row.kind) }}
                  </span>
                </template>
              </ElTableColumn>
            </ElTable>
          </div>
        </ElCard>

        <ElCard shadow="never" class="table-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.compassWarehouseTimeline.warehouseSummary') }}</h3>
              <span>{{ $t('page.compassWarehouseTimeline.summaryTip') }}</span>
            </div>
          </div>
          <div ref="tableWrapRef">
            <ElTable
              :data="tableRows"
              border
              stripe
              row-key="warehouse"
              :max-height="tableMaxHeight"
              :row-class-name="tableRowClass"
            >
              <ElTableColumn
                prop="warehouse"
                :label="$t('page.compassWarehouseTimeline.warehouse')"
                min-width="150"
                fixed="left"
                show-overflow-tooltip
              />
              <ElTableColumn
                v-for="col in summaryColumns"
                :key="col.key"
                :label="col.label"
                :min-width="col.minWidth"
                align="right"
              >
                <template #default="{ row }">
                  <div class="metric-cell">
                    <span class="metric-value" :class="{ 'rate-value': col.percent }">
                      {{ summaryValueText(col.key, row.currentSummary[col.key]) }}
                    </span>
                    <span
                      v-if="showLastYear"
                      class="metric-change"
                      :class="deltaClass(row.changes[col.key])"
                    >
                      {{ changeText(row.changes[col.key]) }}
                    </span>
                  </div>
                </template>
              </ElTableColumn>
            </ElTable>
          </div>
        </ElCard>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onActivated, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { Loading } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import { compactNumber, getCssVar, hexToRgba, isEnglishLocale } from '@/utils/ui'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import {
    fetchCompassAnalysisWarehouses,
    fetchCompassWarehouseTimeline,
    type CompassWarehouseTimelinePoint,
    type CompassWarehouseTimelineResponse,
    type CompassWarehouseTimelineSeries,
    type CompassWarehouseTimelineSummary
  } from '@/api/compass-analysis'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    exportTimeText,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'

  defineOptions({ name: 'CompassAnalysisWarehouseTimeline' })

  const { t } = useI18n()

  /** 维度字段，展示名随语言切换，键名与接口字段一致 */
  const DIMENSION_KEYS = [
    'salesAmount',
    'salesQty',
    'onlineMsns',
    'onlineStyles',
    'clickRate',
    'cartRate',
    'conversionRate',
    'exposureValue',
    'detailValue',
    'rejectRate'
  ] as const

  type DimensionKey = (typeof DIMENSION_KEYS)[number]

  const PERCENT_DIMENSIONS: DimensionKey[] = [
    'clickRate',
    'cartRate',
    'conversionRate',
    'rejectRate'
  ]

  const isPercentDim = (dim: DimensionKey) => PERCENT_DIMENSIONS.includes(dim)
  const isSalesAmount = (dim: DimensionKey) => dim === 'salesAmount'
  const isUvValue = (dim: DimensionKey) => dim === 'exposureValue' || dim === 'detailValue'

  /** 每次向前加载的天数，与后端日期索引快速路径上限一致 */
  const CHUNK_DAYS = 31
  /** 首屏在昨天右侧预留的未来天数，保证打开后仍能向右拖动并触发加载 */
  const INITIAL_FUTURE_DAYS = 7
  /** 右侧最多向前加载到今天之后的天数，避免无限生成空日期列 */
  const FUTURE_DAYS = 31
  /** 单个日期列宽，用于滚动位置补偿兜底 */
  const DATE_WIDTH = 76
  /** 整月合计固定列宽，月份模式下遮挡右侧视口的同宽区域 */
  const FIXED_RIGHT_WIDTH = 96
  /** 距离左边缘该像素内即预取更早数据，预留一屏多缓冲，滑到尽头前数据已就位 */
  const LOAD_TRIGGER_OFFSET = 900
  /** 距离右边缘该像素内即预取更新数据 */
  const RIGHT_TRIGGER_OFFSET = 300
  /** 滚动停顿后立即预取的防抖时长，尽量让加载无感 */
  const EDGE_LOAD_DELAY = 40

  interface HeatCell {
    current: number
    lastYear: number
    change: number | null
    currentAlpha: number
    lastAlpha: number
  }

  type RowKind = 'current' | 'lastYear' | 'change'
  type ValueKey = 'current' | 'lastYear'

  interface HeatRow {
    key: string
    warehouse: string
    kind: RowKind
    cells: Record<string, HeatCell>
    /** 月份模式下整行区间合计 */
    total: HeatCell
  }

  interface HeatColumn {
    date: string
    lastDate: string
  }

  interface TimelineBucket {
    current: Map<string, CompassWarehouseTimelinePoint>
    lastYear: Map<string, CompassWarehouseTimelinePoint>
  }

  interface SummaryColumn {
    key: DimensionKey
    label: string
    percent: boolean
    minWidth: number
  }

  const dimensionOptions = computed<Array<{ key: DimensionKey; label: string }>>(() => {
    const labels: Record<DimensionKey, string> = {
      salesAmount: t('page.compassWarehouseTimeline.dimension.salesAmount'),
      salesQty: t('page.compassWarehouseTimeline.dimension.salesQty'),
      onlineMsns: t('page.compassWarehouseTimeline.dimension.onlineMsns'),
      onlineStyles: t('page.compassWarehouseTimeline.dimension.onlineStyles'),
      clickRate: t('page.compassWarehouseTimeline.dimension.clickRate'),
      cartRate: t('page.compassWarehouseTimeline.dimension.cartRate'),
      conversionRate: t('page.compassWarehouseTimeline.dimension.conversionRate'),
      exposureValue: t('page.compassWarehouseTimeline.dimension.exposureValue'),
      detailValue: t('page.compassWarehouseTimeline.dimension.detailValue'),
      rejectRate: t('page.compassWarehouseTimeline.dimension.rejectRate')
    }
    return DIMENSION_KEYS.map((key) => ({ key, label: labels[key] }))
  })

  /** 合计行展示名同时作为行标识，语言切换会刷新页面，值在会话内保持稳定 */
  const totalLabel = computed(() => t('page.compassWarehouseTimeline.totalRow'))

  const dimension = ref<DimensionKey>('salesAmount')
  /** 选择月份后整月加载：一次性取完整月（含未来日期），关闭左右无限加载 */
  const selectedMonth = ref('')
  const warehouses = ref<string[]>([])
  const warehouseOptions = ref<string[]>([])
  const showLastYear = ref(true)
  const mergeWarehouses = ref(false)
  /** 参与合并的仓库，未选中的仓库仍按单仓展示 */
  const mergeTargets = ref<string[]>([])
  /** 合并候选：已筛选仓库优先，未筛选时可选全部仓库 */
  const mergeOptions = computed(() =>
    warehouses.value.length ? warehouses.value : warehouseOptions.value
  )
  const loading = ref(false)
  const loadingOlder = ref(false)
  const loadingNewer = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const olderExhausted = ref(false)
  const olderError = ref(false)
  const newerExhausted = ref(false)
  const newerError = ref(false)
  const earliestDate = ref<string | null>(null)
  const data = ref<CompassWarehouseTimelineResponse | null>(null)
  const pageStaleStore = usePageStaleStore()
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('compass:analysis:warehouse-timeline:export'))

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight: tableMaxHeight, recompute: recomputeTable } = useTableAutoHeight(tableWrapRef)

  const heatWrapRef = ref<HTMLElement>()

  const monthMode = computed(() => !!selectedMonth.value)

  /** 所选自然月完整区间，包含尚未到来的日期 */
  const monthRange = computed(() => {
    if (!selectedMonth.value) return null
    const [year, month] = selectedMonth.value.split('-').map(Number)
    const lastDay = new Date(year, month, 0).getDate()
    return {
      startDate: `${selectedMonth.value}-01`,
      endDate: `${selectedMonth.value}-${String(lastDay).padStart(2, '0')}`
    }
  })

  const series = computed(() => data.value?.series ?? [])
  const currentDimLabel = computed(
    () =>
      dimensionOptions.value.find((item) => item.key === dimension.value)?.label ??
      t('page.compassWarehouseTimeline.dimension.salesAmount')
  )

  const pct = (numerator: number, denominator: number) =>
    denominator > 0 ? (Number(numerator) / Number(denominator)) * 100 : 0

  const uvValue = (amount: number, uv: number) =>
    uv > 0 ? Math.round((Number(amount) / Number(uv)) * 100) / 100 : 0

  const zeroPoint = (statDate: string): CompassWarehouseTimelinePoint => ({
    statDate,
    salesQty: 0,
    salesAmount: 0,
    onlineMsns: 0,
    onlineStyles: 0,
    exposureUv: 0,
    detailUv: 0,
    cartUv: 0,
    customerCount: 0,
    rejectQty: 0,
    clickRate: 0,
    cartRate: 0,
    conversionRate: 0,
    exposureValue: 0,
    detailValue: 0,
    rejectRate: 0
  })

  const sumPoints = (points: CompassWarehouseTimelinePoint[]): CompassWarehouseTimelinePoint => {
    const base = points[0] ?? zeroPoint('')
    const acc = {
      salesQty: 0,
      salesAmount: 0,
      onlineMsns: 0,
      onlineStyles: 0,
      exposureUv: 0,
      detailUv: 0,
      cartUv: 0,
      customerCount: 0,
      rejectQty: 0
    }
    points.forEach((point) => {
      acc.salesQty += Number(point.salesQty ?? 0)
      acc.salesAmount += Number(point.salesAmount ?? 0)
      acc.onlineMsns += Number(point.onlineMsns ?? 0)
      acc.onlineStyles += Number(point.onlineStyles ?? 0)
      acc.exposureUv += Number(point.exposureUv ?? 0)
      acc.detailUv += Number(point.detailUv ?? 0)
      acc.cartUv += Number(point.cartUv ?? 0)
      acc.customerCount += Number(point.customerCount ?? 0)
      acc.rejectQty += Number(point.rejectQty ?? 0)
    })
    return {
      statDate: base.statDate,
      ...acc,
      clickRate: pct(acc.detailUv, acc.exposureUv),
      cartRate: pct(acc.cartUv, acc.detailUv),
      conversionRate: pct(acc.customerCount, acc.detailUv),
      exposureValue: uvValue(acc.salesAmount, acc.exposureUv),
      detailValue: uvValue(acc.salesAmount, acc.detailUv),
      rejectRate: pct(acc.rejectQty, acc.salesQty)
    }
  }

  const changePct = (current: number, previous: number): number | null => {
    if (!Number(previous)) return null
    return ((Number(current) - Number(previous)) / Number(previous)) * 100
  }

  const summarizePoints = (
    points: CompassWarehouseTimelinePoint[],
    days = points.length
  ): CompassWarehouseTimelineSummary => {
    // 未来日期只是占位补 -，不参与日均计算
    const divisor = Math.max(days, 1)
    const total = sumPoints(points)
    return {
      salesQty: total.salesQty,
      salesAmount: total.salesAmount,
      onlineMsns: Math.round(total.onlineMsns / divisor),
      onlineStyles: Math.round(total.onlineStyles / divisor),
      exposureUv: total.exposureUv,
      detailUv: total.detailUv,
      cartUv: total.cartUv,
      customerCount: total.customerCount,
      rejectQty: total.rejectQty,
      clickRate: total.clickRate,
      cartRate: total.cartRate,
      conversionRate: total.conversionRate,
      exposureValue: total.exposureValue,
      detailValue: total.detailValue,
      rejectRate: total.rejectRate
    }
  }

  const buildChanges = (
    current: CompassWarehouseTimelineSummary,
    lastYear: CompassWarehouseTimelineSummary
  ) => ({
    salesQty: changePct(current.salesQty, lastYear.salesQty),
    salesAmount: changePct(current.salesAmount, lastYear.salesAmount),
    onlineMsns: changePct(current.onlineMsns, lastYear.onlineMsns),
    onlineStyles: changePct(current.onlineStyles, lastYear.onlineStyles),
    clickRate: changePct(current.clickRate, lastYear.clickRate),
    cartRate: changePct(current.cartRate, lastYear.cartRate),
    conversionRate: changePct(current.conversionRate, lastYear.conversionRate),
    exposureValue: changePct(current.exposureValue, lastYear.exposureValue),
    detailValue: changePct(current.detailValue, lastYear.detailValue),
    rejectRate: changePct(current.rejectRate, lastYear.rejectRate)
  })

  /** 去年同日，2 月 29 日回落到 2 月 28 日 */
  const parseDate = (value: string) => {
    const [year, month, day] = value.split('-').map(Number)
    return new Date(year, month - 1, day)
  }

  const formatDate = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const addDays = (value: string, amount: number) => {
    const date = parseDate(value)
    date.setDate(date.getDate() + amount)
    return formatDate(date)
  }

  const shiftYearBack = (value: string) => {
    const date = parseDate(value)
    const target = new Date(date.getFullYear() - 1, date.getMonth(), date.getDate())
    if (target.getMonth() !== date.getMonth()) target.setDate(0)
    return formatDate(target)
  }

  /** 多仓合并：按日把选中仓库逐项相加，比率按合计重新计算 */
  const buildMergedSeries = (
    items: CompassWarehouseTimelineSeries[],
    label: string
  ): CompassWarehouseTimelineSeries | null => {
    const dateList = data.value?.dates ?? []
    if (!items.length || !dateList.length) return null
    const current = dateList.map((date, index) =>
      sumPoints(items.map((item) => item.current[index] ?? zeroPoint(date)))
    )
    const lastYear = dateList.map((date, index) =>
      sumPoints(items.map((item) => item.lastYear[index] ?? zeroPoint(shiftYearBack(date))))
    )
    const currentSummary = summarizePoints(current)
    const lastYearSummary = summarizePoints(lastYear)
    return {
      warehouse: label,
      current,
      lastYear,
      currentSummary,
      lastYearSummary,
      changes: buildChanges(currentSummary, lastYearSummary)
    }
  }

  /**
   * 当前维度下本期/去年同期均无数据的仓库不展示，避免整行「-」。
   * 合并时只合并用户勾选的仓库，其余仓库仍按单仓展示。
   */
  const displaySeries = computed<CompassWarehouseTimelineSeries[]>(() => {
    const all = series.value
    if (!all.length) return all
    const dim = dimension.value
    const hasDimValue = (item: CompassWarehouseTimelineSeries) =>
      item.current.some(
        (point, index) =>
          Number(point?.[dim] ?? 0) !== 0 || Number(item.lastYear[index]?.[dim] ?? 0) !== 0
      )
    const targets = mergeWarehouses.value
      ? mergeTargets.value.filter((name) => all.some((item) => item.warehouse === name))
      : []

    if (targets.length < 2) {
      const visible = all.filter(hasDimValue)
      return visible.length ? visible : all
    }

    const separator = isEnglishLocale() ? ', ' : '、'
    const merged = buildMergedSeries(
      all.filter((item) => targets.includes(item.warehouse)),
      t('page.compassWarehouseTimeline.mergedLabelWithNames', {
        names: targets.join(separator)
      })
    )
    if (!merged) return all

    const result: CompassWarehouseTimelineSeries[] = []
    let inserted = false
    for (const item of all) {
      if (targets.includes(item.warehouse)) {
        if (!inserted) {
          result.push(merged)
          inserted = true
        }
        continue
      }
      if (hasDimValue(item)) result.push(item)
    }
    return result
  })

  const hasMoreOlder = computed(() => {
    if (monthMode.value) return false
    const start = data.value?.startDate
    if (!start || olderExhausted.value) return false
    return earliestDate.value ? start > earliestDate.value : true
  })

  /** 右侧最多加载到今天之后一个月，避免无限生成空日期列 */
  const hasMoreNewer = computed(() => {
    if (monthMode.value) return false
    const end = data.value?.endDate
    if (!end || newerExhausted.value) return false
    return end < addDays(formatDate(new Date()), FUTURE_DAYS)
  })

  const hasData = computed(() => {
    const hasValue = (summary: CompassWarehouseTimelineSummary) =>
      Number(summary.salesQty) > 0 ||
      Number(summary.salesAmount) > 0 ||
      Number(summary.onlineMsns) > 0 ||
      Number(summary.onlineStyles) > 0 ||
      Number(summary.exposureUv) > 0 ||
      Number(summary.detailUv) > 0
    return series.value.some(
      (item) => hasValue(item.currentSummary) || hasValue(item.lastYearSummary)
    )
  })

  /** 分块加载的原始数据：按本期日期归档，去年同日按同一日期键对齐 */
  let loadedDates = new Set<string>()
  let warehouseBuckets = new Map<string, TimelineBucket>()
  /** 刷新后遗留在途的旧分块不再回填 */
  let timelineVersion = 0

  const resetTimelineState = () => {
    timelineVersion++
    loadedDates = new Set<string>()
    warehouseBuckets = new Map<string, TimelineBucket>()
    olderExhausted.value = false
    olderError.value = false
    newerExhausted.value = false
    newerError.value = false
  }

  const ingest = (response: CompassWarehouseTimelineResponse) => {
    const dates = response.dates ?? []
    dates.forEach((date) => loadedDates.add(date))
    for (const item of response.series ?? []) {
      let bucket = warehouseBuckets.get(item.warehouse)
      if (!bucket) {
        bucket = { current: new Map(), lastYear: new Map() }
        warehouseBuckets.set(item.warehouse, bucket)
      }
      dates.forEach((date, index) => {
        const currentPoint = item.current[index]
        if (currentPoint) bucket!.current.set(date, currentPoint)
        const lastPoint = item.lastYear[index]
        if (lastPoint) bucket!.lastYear.set(date, lastPoint)
      })
    }
  }

  const warehouseOrder = (name: string) => {
    const index = warehouseOptions.value.indexOf(name)
    return index < 0 ? Number.MAX_SAFE_INTEGER : index
  }

  /** 合并已加载分块后重建响应，汇总与同比按当前已加载区间重算 */
  const rebuildResponse = (): CompassWarehouseTimelineResponse => {
    const dates = Array.from(loadedDates).sort()
    const names = Array.from(warehouseBuckets.keys()).sort(
      (a, b) => warehouseOrder(a) - warehouseOrder(b) || a.localeCompare(b, 'zh-CN')
    )
    const today = formatDate(new Date())
    const effectiveDays = Math.max(dates.filter((date) => date <= today).length, 1)
    const builtSeries: CompassWarehouseTimelineSeries[] = names.map((warehouse) => {
      const bucket = warehouseBuckets.get(warehouse)!
      const current = dates.map((date) => bucket.current.get(date) ?? zeroPoint(date))
      const lastYear = dates.map(
        (date) => bucket.lastYear.get(date) ?? zeroPoint(shiftYearBack(date))
      )
      const currentSummary = summarizePoints(current, effectiveDays)
      const lastYearSummary = summarizePoints(lastYear, effectiveDays)
      return {
        warehouse,
        current,
        lastYear,
        currentSummary,
        lastYearSummary,
        changes: buildChanges(currentSummary, lastYearSummary)
      }
    })
    const startDate = dates[0] ?? null
    const endDate = dates[dates.length - 1] ?? null
    return {
      startDate,
      endDate,
      lastYearStartDate: startDate ? shiftYearBack(startDate) : null,
      lastYearEndDate: endDate ? shiftYearBack(endDate) : null,
      earliestDate: earliestDate.value,
      days: dates.length,
      dates,
      warehouses: names,
      series: builtSeries
    }
  }

  const getHeatScrollEl = (): HTMLElement | null => {
    const root = heatWrapRef.value
    if (!root) return null
    return (
      root.querySelector<HTMLElement>('.el-table__body-wrapper .el-scrollbar__wrap') ??
      root.querySelector<HTMLElement>('.el-scrollbar__wrap')
    )
  }

  /** 定位到最新日期 / 前插补列期间的时间窗，用时间戳而不是布尔标记，异常路径也不会把状态卡死 */
  let pinUntil = 0
  let anchorUntil = 0

  const isPinning = () => performance.now() < pinUntil
  const isAnchoring = () => performance.now() < anchorUntil

  /** 默认落点停到昨天：今天（数据未出）的列保留在右侧，但不作为初始可见列 */
  const latestScrollLeft = (wrap: HTMLElement) => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayText = formatDate(yesterday)
    const laterCount = (data.value?.dates ?? []).filter((date) => date > yesterdayText).length
    const fixedRight = monthMode.value ? FIXED_RIGHT_WIDTH : 0
    return Math.max(0, wrap.scrollWidth - wrap.clientWidth - fixedRight - laterCount * DATE_WIDTH)
  }

  const scrollHeatToLatest = (retries = 8) => {
    pinUntil = performance.now() + 2000
    const apply = (attempt: number) => {
      const wrap = getHeatScrollEl()
      if (!wrap) {
        pinUntil = 0
        return
      }
      // 表格列宽尚未计算完成时 scrollWidth 等于容器宽度，需等布局完成后再滚动
      if (wrap.scrollWidth <= wrap.clientWidth && attempt > 0) {
        window.setTimeout(() => apply(attempt - 1), 150)
        return
      }
      wrap.scrollLeft = latestScrollLeft(wrap)
      window.setTimeout(() => {
        const target = getHeatScrollEl()
        if (!target) return
        target.scrollLeft = latestScrollLeft(target)
      }, 60)
      window.setTimeout(() => {
        pinUntil = 0
      }, 180)
    }
    window.setTimeout(() => apply(retries), 30)
  }

  const load = async () => {
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    resetTimelineState()
    // 月份模式一次取整月；否则首屏窗口以昨天为锚点，右侧预留少量未来列，向右还能继续加载
    const yesterday = addDays(formatDate(new Date()), -1)
    const startDate = monthRange.value?.startDate ?? addDays(yesterday, -(CHUNK_DAYS - 1))
    const endDate = monthRange.value?.endDate ?? addDays(yesterday, INITIAL_FUTURE_DAYS)
    try {
      const response = await fetchCompassWarehouseTimeline({
        startDate,
        endDate,
        warehouses: warehouses.value
      })
      if (response.earliestDate) earliestDate.value = response.earliestDate
      ingest(response)
      data.value = rebuildResponse()
      await nextTick()
      bindScroll()
      scrollHeatToLatest()
      recomputeTable()
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) {
        forbidden.value = true
      } else {
        errorText.value = e?.message || t('page.compassWarehouseTimeline.loadFailed')
      }
    } finally {
      loading.value = false
    }
  }

  /**
   * 向左（更早日期）加载一块数据。
   * 前插后按新增列宽补偿 scrollLeft，视口内容保持不动，用户不会看到跳动；
   * 加载过程不再加遮罩，滚动可以连续进行。
   */
  const loadOlder = async () => {
    const current = data.value
    if (
      !current?.startDate ||
      loading.value ||
      loadingOlder.value ||
      loadingNewer.value ||
      olderError.value ||
      !hasMoreOlder.value
    ) {
      return
    }
    const endDate = addDays(current.startDate, -1)
    let startDate = addDays(endDate, -(CHUNK_DAYS - 1))
    if (earliestDate.value && startDate < earliestDate.value) startDate = earliestDate.value
    if (startDate > endDate) {
      olderExhausted.value = true
      return
    }
    const version = timelineVersion
    loadingOlder.value = true
    try {
      const response = await fetchCompassWarehouseTimeline({
        startDate,
        endDate,
        warehouses: warehouses.value
      })
      if (version !== timelineVersion) return
      if (response.earliestDate) earliestDate.value = response.earliestDate
      const addedDates = (response.dates ?? []).filter((date) => !loadedDates.has(date))
      if (!addedDates.length) {
        olderExhausted.value = true
        return
      }
      // 以渲染前一刻的位置为准，用户等待期间继续拖动也不会被拉回旧位置
      const anchor = getHeatScrollEl()
      const beforeScroll = anchor?.scrollLeft ?? 0
      const beforeWidth = anchor?.scrollWidth ?? 0
      ingest(response)
      data.value = rebuildResponse()
      await nextTick()
      bindScroll()
      restoreScrollAnchor(beforeScroll, beforeWidth, addedDates.length * DATE_WIDTH)
      recomputeTable()
      // 补偿后仍停在左侧触发区内（例如快速拖到最左）就继续取，直到补足可视宽度
      scheduleEdgeLoad()
    } catch (e: any) {
      if (version === timelineVersion) {
        olderError.value = true
        ElMessage.warning(e?.message || t('page.compassWarehouseTimeline.loadOlderFailed'))
      }
    } finally {
      loadingOlder.value = false
    }
  }

  /**
   * 向右（更新/未来日期）加载一块数据。
   * 新列追加在表格右侧，已有列位置不变，无需补偿滚动位置。
   */
  const loadNewer = async () => {
    const current = data.value
    if (
      !current?.endDate ||
      loading.value ||
      loadingNewer.value ||
      loadingOlder.value ||
      newerError.value ||
      !hasMoreNewer.value
    ) {
      return
    }
    const startDate = addDays(current.endDate, 1)
    const horizon = addDays(formatDate(new Date()), FUTURE_DAYS)
    let endDate = addDays(startDate, CHUNK_DAYS - 1)
    if (endDate > horizon) endDate = horizon
    if (startDate > endDate) {
      newerExhausted.value = true
      return
    }
    const version = timelineVersion
    loadingNewer.value = true
    try {
      const response = await fetchCompassWarehouseTimeline({
        startDate,
        endDate,
        warehouses: warehouses.value
      })
      if (version !== timelineVersion) return
      const addedDates = (response.dates ?? []).filter((date) => !loadedDates.has(date))
      if (!addedDates.length) {
        newerExhausted.value = true
        return
      }
      const anchor = getHeatScrollEl()
      const beforeScroll = anchor?.scrollLeft ?? 0
      ingest(response)
      data.value = rebuildResponse()
      await nextTick()
      bindScroll()
      restoreAppendAnchor(beforeScroll)
      recomputeTable()
    } catch (e: any) {
      if (version === timelineVersion) {
        newerError.value = true
        ElMessage.warning(e?.message || t('page.compassWarehouseTimeline.loadNewerFailed'))
      }
    } finally {
      loadingNewer.value = false
    }
  }

  let edgeTimer = 0
  let newerTimer = 0
  let edgeMonitor = 0

  /** 停在左侧预取区就继续取更早数据，直到补足可视宽度 */
  const maybeLoadOlder = () => {
    if (
      isPinning() ||
      isAnchoring() ||
      loading.value ||
      loadingOlder.value ||
      loadingNewer.value ||
      olderError.value ||
      !hasMoreOlder.value
    ) {
      return
    }
    const wrap = getHeatScrollEl()
    if (!wrap || wrap.scrollWidth <= wrap.clientWidth) return
    if (wrap.scrollLeft > LOAD_TRIGGER_OFFSET) return
    loadOlder()
  }

  const scheduleEdgeLoad = () => {
    if (edgeTimer) return
    edgeTimer = window.setTimeout(() => {
      edgeTimer = 0
      maybeLoadOlder()
    }, EDGE_LOAD_DELAY)
  }

  const atRightEdge = (wrap: HTMLElement) =>
    wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - RIGHT_TRIGGER_OFFSET

  /** 滚到右侧预取区就取更晚/未来日期，空日期由后端补零、表格显示 - */
  const maybeLoadNewer = () => {
    if (
      isPinning() ||
      isAnchoring() ||
      loading.value ||
      loadingOlder.value ||
      loadingNewer.value ||
      newerError.value ||
      !hasMoreNewer.value
    ) {
      return
    }
    const wrap = getHeatScrollEl()
    if (!wrap || wrap.scrollWidth <= wrap.clientWidth) return
    if (!atRightEdge(wrap)) return
    loadNewer()
  }

  const scheduleNewerLoad = () => {
    if (newerTimer) return
    newerTimer = window.setTimeout(() => {
      newerTimer = 0
      maybeLoadNewer()
    }, EDGE_LOAD_DELAY)
  }

  /**
   * 前插列后保持视口内容不动：按新增列宽补偿 scrollLeft。
   * 表格重排后可能把位置重置回 0，这里在短时间内反复校正，然后解除锁定。
   */
  const restoreScrollAnchor = (
    beforeScroll: number,
    beforeWidth: number,
    fallbackWidth: number
  ) => {
    const first = getHeatScrollEl()
    const addedWidth = first ? first.scrollWidth - beforeWidth : 0
    const targetScroll = beforeScroll + (addedWidth > 0 ? addedWidth : fallbackWidth)
    const deadline = performance.now() + 400
    anchorUntil = deadline

    const settle = () => {
      const target = getHeatScrollEl()
      if (target && Math.abs(target.scrollLeft - targetScroll) > 1) {
        target.scrollLeft = targetScroll
      }
      if (performance.now() >= deadline) {
        anchorUntil = 0
        scheduleEdgeLoad()
        return
      }
      window.setTimeout(settle, 30)
    }
    settle()
  }

  /** 右侧追加列后保持滚动位置：表格重建若把位置清零，短时间内校正回来 */
  const restoreAppendAnchor = (beforeScroll: number) => {
    const deadline = performance.now() + 300
    anchorUntil = deadline

    const settle = () => {
      const target = getHeatScrollEl()
      if (target && Math.abs(target.scrollLeft - beforeScroll) > 1) {
        target.scrollLeft = beforeScroll
      }
      if (performance.now() >= deadline) {
        anchorUntil = 0
        return
      }
      window.setTimeout(settle, 30)
    }
    settle()
  }

  let boundScrollEl: HTMLElement | null = null

  /** 直接绑定到实际横向滚动容器：模板级 capture 在表格内部结构变化时可能收不到事件 */
  const bindScroll = () => {
    const wrap = getHeatScrollEl()
    if (!wrap || wrap === boundScrollEl) return
    boundScrollEl?.removeEventListener('scroll', onHeatScrollEl)
    wrap.addEventListener('scroll', onHeatScrollEl, { passive: true })
    boundScrollEl = wrap
  }

  const handleEdgeScroll = (target: HTMLElement) => {
    if (target.scrollLeft <= LOAD_TRIGGER_OFFSET) {
      scheduleEdgeLoad()
    } else if (atRightEdge(target)) {
      scheduleNewerLoad()
    }
  }

  function onHeatScrollEl(event: Event) {
    const target = event.target as HTMLElement | null
    if (!target || isPinning() || isAnchoring()) return
    handleEdgeScroll(target)
  }

  const onHeatScroll = (event: Event) => {
    const target = event.target as HTMLElement | null
    if (!target || !target.classList?.contains('el-scrollbar__wrap')) return
    if (isPinning() || isAnchoring()) return
    handleEdgeScroll(target)
  }

  const loadWarehouseOptions = async () => {
    try {
      warehouseOptions.value = await fetchCompassAnalysisWarehouses()
    } catch {
      // 选项加载失败不阻断分析数据
    }
  }

  /** 仓库筛选变化后，剔除已不在候选内的合并目标 */
  const onWarehouseChange = () => {
    const available = mergeOptions.value
    mergeTargets.value = mergeTargets.value.filter((name) => available.includes(name))
    load()
  }

  /** 勾选合并时若还没有有效的合并目标，默认取前两个仓库 */
  watch(mergeWarehouses, (enabled) => {
    if (!enabled) return
    const available = mergeOptions.value
    const valid = mergeTargets.value.filter((name) => available.includes(name))
    mergeTargets.value = valid.length >= 2 ? valid : available.slice(0, 2)
  })

  const onReset = () => {
    dimension.value = 'salesAmount'
    selectedMonth.value = ''
    warehouses.value = []
    showLastYear.value = true
    mergeWarehouses.value = false
    mergeTargets.value = []
    load()
  }

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  /** 销售额展示：中文 万/亿，英文 K/M/B；万以下取整，万/亿保留 1 位小数 */
  const salesAmountText = (value?: number | null) => {
    const n = Number(value ?? 0)
    if (!Number.isFinite(n) || n === 0) return '0'
    const abs = Math.abs(n)
    if (abs < 1e4) return Math.round(n).toLocaleString(isEnglishLocale() ? 'en-US' : 'zh-CN')
    const en = isEnglishLocale()
    const unit = en ? (abs >= 1e9 ? 'B' : abs >= 1e6 ? 'M' : 'K') : abs >= 1e8 ? '亿' : '万'
    const scale = en ? (unit === 'B' ? 1e9 : unit === 'M' ? 1e6 : 1e3) : unit === '亿' ? 1e8 : 1e4
    const scaled = n / scale
    return `${scaled.toFixed(1).replace(/\.0$/, '')}${unit}`
  }

  const percentText = (value?: number | null, digits = 2) => Number(value ?? 0).toFixed(digits)

  const uvValueText = (value?: number | null) => Number(value ?? 0).toFixed(2)

  const metricText = (key: DimensionKey, value?: number | null) => {
    if (isSalesAmount(key)) return `¥${amountText(value)}`
    if (isUvValue(key)) return `¥${uvValueText(value)}`
    if (isPercentDim(key)) return `${percentText(value)}%`
    return numberText(value)
  }

  /** 热力格不带货币符号，避免密集网格过于杂乱 */
  const heatFormat = (key: DimensionKey, value: number) => {
    if (isSalesAmount(key)) return salesAmountText(value)
    if (isUvValue(key)) return uvValueText(value)
    if (isPercentDim(key)) return `${percentText(value)}%`
    return compactNumber(value)
  }

  const changeText = (value?: number | null) => {
    if (value === null || value === undefined) return t('page.compassWarehouseTimeline.changeEmpty')
    const n = Number(value)
    return t('page.compassWarehouseTimeline.change', {
      value: `${n > 0 ? '+' : ''}${n.toFixed(1)}%`
    })
  }

  const deltaClass = (value?: number | null) => {
    if (value === null || value === undefined || Number(value) === 0) return 'flat'
    return Number(value) > 0 ? 'up' : 'down'
  }

  /** 后端各仓在线货号/款号已是区间日均，合计直接相加，避免再次除以天数。 */
  const sumSummaries = (
    items: CompassWarehouseTimelineSummary[]
  ): CompassWarehouseTimelineSummary => {
    const total = items.reduce(
      (acc, item) => {
        acc.salesQty += Number(item.salesQty ?? 0)
        acc.salesAmount += Number(item.salesAmount ?? 0)
        acc.onlineMsns += Number(item.onlineMsns ?? 0)
        acc.onlineStyles += Number(item.onlineStyles ?? 0)
        acc.exposureUv += Number(item.exposureUv ?? 0)
        acc.detailUv += Number(item.detailUv ?? 0)
        acc.cartUv += Number(item.cartUv ?? 0)
        acc.customerCount += Number(item.customerCount ?? 0)
        acc.rejectQty += Number(item.rejectQty ?? 0)
        return acc
      },
      {
        salesQty: 0,
        salesAmount: 0,
        onlineMsns: 0,
        onlineStyles: 0,
        exposureUv: 0,
        detailUv: 0,
        cartUv: 0,
        customerCount: 0,
        rejectQty: 0
      }
    )
    return {
      ...total,
      clickRate: pct(total.detailUv, total.exposureUv),
      cartRate: pct(total.cartUv, total.detailUv),
      conversionRate: pct(total.customerCount, total.detailUv),
      exposureValue: uvValue(total.salesAmount, total.exposureUv),
      detailValue: uvValue(total.salesAmount, total.detailUv),
      rejectRate: pct(total.rejectQty, total.salesQty)
    }
  }

  const totalCurrent = computed(() =>
    sumSummaries(displaySeries.value.map((item) => item.currentSummary))
  )
  const totalLastYear = computed(() =>
    sumSummaries(displaySeries.value.map((item) => item.lastYearSummary))
  )

  const summaryColumns = computed<SummaryColumn[]>(() => [
    {
      key: 'salesAmount',
      label: t('page.compassWarehouseTimeline.metric.salesAmount'),
      percent: false,
      minWidth: 150
    },
    {
      key: 'salesQty',
      label: t('page.compassWarehouseTimeline.metric.salesQty'),
      percent: false,
      minWidth: 130
    },
    {
      key: 'onlineMsns',
      label: t('page.compassWarehouseTimeline.metric.onlineMsnsDaily'),
      percent: false,
      minWidth: 160
    },
    {
      key: 'onlineStyles',
      label: t('page.compassWarehouseTimeline.metric.onlineStylesDaily'),
      percent: false,
      minWidth: 160
    },
    {
      key: 'clickRate',
      label: t('page.compassWarehouseTimeline.metric.clickRate'),
      percent: true,
      minWidth: 130
    },
    {
      key: 'cartRate',
      label: t('page.compassWarehouseTimeline.metric.cartRate'),
      percent: true,
      minWidth: 130
    },
    {
      key: 'conversionRate',
      label: t('page.compassWarehouseTimeline.metric.conversionRate'),
      percent: true,
      minWidth: 130
    },
    {
      key: 'exposureValue',
      label: t('page.compassWarehouseTimeline.metric.exposureValue'),
      percent: false,
      minWidth: 140
    },
    {
      key: 'detailValue',
      label: t('page.compassWarehouseTimeline.metric.detailValue'),
      percent: false,
      minWidth: 140
    },
    {
      key: 'rejectRate',
      label: t('page.compassWarehouseTimeline.metric.rejectRate'),
      percent: true,
      minWidth: 130
    }
  ])

  const summaryValueText = (key: DimensionKey, value?: number | null) => {
    if (!Number(value ?? 0)) return '-'
    return metricText(key, value)
  }

  const tableRows = computed(() => {
    const rows = displaySeries.value.map((item) => ({
      warehouse: item.warehouse,
      currentSummary: item.currentSummary,
      lastYearSummary: item.lastYearSummary,
      changes: item.changes
    }))
    // 只剩一行时该行已是合计，不再追加合计行
    if (rows.length < 2) return rows
    const cur = totalCurrent.value
    const last = totalLastYear.value
    rows.push({
      warehouse: totalLabel.value,
      currentSummary: cur,
      lastYearSummary: last,
      changes: buildChanges(cur, last)
    })
    return rows
  })

  const tableRowClass = ({ row }: { row: { warehouse: string } }) =>
    row.warehouse === totalLabel.value ? 'total-row' : ''

  const heatColumns = computed<HeatColumn[]>(() =>
    (data.value?.dates ?? []).map((date) => ({ date, lastDate: shiftYearBack(date) }))
  )

  const heatPrimary = () => {
    const value = getCssVar('--el-color-primary').trim()
    return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : '#409eff'
  }

  const heatLegendGradient = computed(
    () =>
      `linear-gradient(90deg, ${hexToRgba(heatPrimary(), 0.06).rgba}, ${
        hexToRgba(heatPrimary(), 0.68).rgba
      })`
  )

  const periodLabels = computed<Record<RowKind, string>>(() => ({
    current: t('page.compassWarehouseTimeline.period.current'),
    lastYear: t('page.compassWarehouseTimeline.period.lastYear'),
    change: t('page.compassWarehouseTimeline.period.change')
  }))

  const periodLabel = (kind: RowKind) => periodLabels.value[kind]

  /** 隐藏去年同期时，对比百分比没有比较基准，一并关闭，每个仓库只保留本期 */
  const visibleKinds = computed<RowKind[]>(() =>
    showLastYear.value ? ['current', 'lastYear', 'change'] : ['current']
  )

  /** 每个仓库三行（本期 / 去年同期 / 对比），横轴为本期日期；去年同期按去年同日对齐。 */
  const heatData = computed(() => {
    const dim = dimension.value
    const items = displaySeries.value
    const dateList = data.value?.dates ?? []
    const kinds = visibleKinds.value
    const field = (point: CompassWarehouseTimelinePoint | undefined) => Number(point?.[dim] ?? 0)

    const buildCells = (read: (index: number) => { current: number; lastYear: number }) => {
      const cells: Record<string, HeatCell> = {}
      dateList.forEach((date, index) => {
        const { current, lastYear } = read(index)
        cells[date] = {
          current,
          lastYear,
          change: changePct(current, lastYear),
          currentAlpha: 0,
          lastAlpha: 0
        }
      })
      return cells
    }

    const rows: HeatRow[] = []
    const pushGroup = (warehouse: string, cells: Record<string, HeatCell>, total: HeatCell) => {
      kinds.forEach((kind) => {
        rows.push({ key: `${warehouse}|${kind}`, warehouse, kind, cells, total })
      })
    }

    /** 区间合计按汇总口径重算比率，未来日期只作占位，不计入日均 */
    const today = formatDate(new Date())
    const effectiveDays = Math.max(dateList.filter((date) => date <= today).length, 1)
    const summaryCell = (
      current: CompassWarehouseTimelinePoint[],
      lastYear: CompassWarehouseTimelinePoint[]
    ): HeatCell => {
      const currentValue = Number(summarizePoints(current, effectiveDays)[dim] ?? 0)
      const lastValue = Number(summarizePoints(lastYear, effectiveDays)[dim] ?? 0)
      return {
        current: currentValue,
        lastYear: lastValue,
        change: changePct(currentValue, lastValue),
        currentAlpha: 0,
        lastAlpha: 0
      }
    }

    items.forEach((item) => {
      pushGroup(
        item.warehouse,
        buildCells((index) => ({
          current: field(item.current[index]),
          lastYear: field(item.lastYear[index])
        })),
        summaryCell(item.current, item.lastYear)
      )
    })

    if (items.length > 1) {
      const currentPoints = dateList.map((_, index) =>
        sumPoints(items.map((item) => item.current[index] ?? zeroPoint('')))
      )
      const lastPoints = dateList.map((_, index) =>
        sumPoints(items.map((item) => item.lastYear[index] ?? zeroPoint('')))
      )
      pushGroup(
        totalLabel.value,
        buildCells((index) => {
          const currentAcc = currentPoints[index] ?? zeroPoint('')
          const lastAcc = lastPoints[index] ?? zeroPoint('')
          return { current: Number(currentAcc[dim] ?? 0), lastYear: Number(lastAcc[dim] ?? 0) }
        }),
        summaryCell(currentPoints, lastPoints)
      )
    }

    let max = 0
    items.forEach((item) => {
      dateList.forEach((_, index) => {
        const lastValue = showLastYear.value ? field(item.lastYear[index]) : 0
        max = Math.max(max, field(item.current[index]), lastValue)
      })
    })
    rows.forEach((row) => {
      if (row.warehouse === totalLabel.value) return
      Object.values(row.cells).forEach((cell) => {
        cell.currentAlpha = max > 0 && cell.current > 0 ? 0.06 + 0.62 * (cell.current / max) : 0
        cell.lastAlpha = max > 0 && cell.lastYear > 0 ? 0.06 + 0.62 * (cell.lastYear / max) : 0
      })
    })
    return { rows, max }
  })

  const heatRows = computed(() => heatData.value.rows)

  const heatMaxText = computed(() =>
    heatData.value.max > 0 ? heatFormat(dimension.value, heatData.value.max) : '--'
  )

  /** 无销售数据的日期显示 - */
  const heatValueText = (cell: HeatCell | undefined, key: ValueKey) => {
    const value = cell?.[key] ?? 0
    if (!value) return '-'
    return heatFormat(dimension.value, value)
  }

  const heatChangeText = (cell?: HeatCell) => {
    if (!cell || cell.change === null) return '--'
    return `${cell.change > 0 ? '+' : ''}${cell.change.toFixed(1)}%`
  }

  const heatTitle = (row: HeatRow, col: HeatColumn) => {
    const cell = row.cells[col.date]
    if (!cell) return `${col.date} · ${row.warehouse}`
    const change =
      cell.change === null ? '--' : `${cell.change > 0 ? '+' : ''}${cell.change.toFixed(1)}%`
    const lines = [
      t('page.compassWarehouseTimeline.heatTitle', {
        date: col.date,
        warehouse: row.warehouse,
        period: periodLabel(row.kind)
      }),
      t('page.compassWarehouseTimeline.heatCurrent', {
        value: metricText(dimension.value, cell.current)
      })
    ]
    if (showLastYear.value) {
      lines.push(
        t('page.compassWarehouseTimeline.heatLastYear', {
          date: col.lastDate,
          value: metricText(dimension.value, cell.lastYear)
        }),
        t('page.compassWarehouseTimeline.heatChange', { value: change })
      )
    }
    return lines.join('\n')
  }

  /** 仓库列按「本期 / 去年同期 / 对比」行数合并 */
  const heatSpanMethod = ({ rowIndex, columnIndex }: { rowIndex: number; columnIndex: number }) => {
    if (columnIndex !== 0) return
    const size = visibleKinds.value.length
    if (rowIndex % size === 0) return { rowspan: size, colspan: 1 }
    return { rowspan: 0, colspan: 0 }
  }

  const heatCellStyle = ({ row, column }: { row: HeatRow; column: { property?: string } }) => {
    const prop = column.property ?? ''
    const date = prop.startsWith('heat:') ? prop.slice('heat:'.length) : ''
    if (!date) return {}
    const cell = row.cells[date]
    if (!cell) return {}
    if (row.kind === 'current' && cell.currentAlpha > 0) {
      return { backgroundColor: hexToRgba(heatPrimary(), cell.currentAlpha).rgba }
    }
    if (row.kind === 'lastYear' && cell.lastAlpha > 0) {
      return { backgroundColor: hexToRgba(heatPrimary(), cell.lastAlpha).rgba }
    }
    return {}
  }

  const heatRowClass = ({ row }: { row: HeatRow }) =>
    row.warehouse === totalLabel.value ? 'total-row' : ''

  /** 切换维度/去年/合并只重算数值，保持当前横向滚动位置 */
  watch([dimension, showLastYear, mergeWarehouses, mergeTargets], async () => {
    const before = getHeatScrollEl()?.scrollLeft ?? 0
    await nextTick()
    bindScroll()
    window.setTimeout(() => {
      const wrap = getHeatScrollEl()
      if (!wrap) return
      anchorUntil = performance.now() + 200
      wrap.scrollLeft = before
    }, 30)
  })

  const changeExportText = (value?: number | null) =>
    value === null || value === undefined
      ? '--'
      : `${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(1)}`

  /** 每日明细列：本期与去年同期合并到同一 sheet，用「期间」区分 */
  const detailHeader = [
    '期间',
    '日期',
    '仓库',
    '销售额(元)',
    '销量(件)',
    '在线货号数',
    '在线款号数',
    '曝光UV',
    '商详UV',
    '加购UV',
    '客户数',
    '拒退数量',
    '点击率(%)',
    '加购率(%)',
    '转化率(%)',
    '曝光UV价值(元)',
    '商详UV价值(元)',
    '拒退率(%)'
  ]

  const detailRow = (
    period: string,
    warehouse: string,
    point: CompassWarehouseTimelinePoint,
    fallbackDate: string
  ) => [
    period,
    point.statDate || fallbackDate,
    warehouse,
    analysisNumber(point.salesAmount),
    analysisNumber(point.salesQty, 0),
    analysisNumber(point.onlineMsns, 0),
    analysisNumber(point.onlineStyles, 0),
    analysisNumber(point.exposureUv, 0),
    analysisNumber(point.detailUv, 0),
    analysisNumber(point.cartUv, 0),
    analysisNumber(point.customerCount, 0),
    analysisNumber(point.rejectQty, 0),
    analysisNumber(point.clickRate),
    analysisNumber(point.cartRate),
    analysisNumber(point.conversionRate),
    analysisNumber(point.exposureValue),
    analysisNumber(point.detailValue),
    analysisNumber(point.rejectRate)
  ]

  const buildExportSheets = (): AnalysisSheet[] => {
    const result = data.value
    if (!result) return []
    const summaryHeader = [
      '仓库',
      ...summaryColumns.value.flatMap((col) => [col.label, `${col.label}同比(%)`])
    ]
    const summaryRows = tableRows.value.map((row) => {
      const cur = row.currentSummary
      const changes = row.changes
      return [
        row.warehouse,
        ...summaryColumns.value.flatMap((col) => [
          analysisNumber(cur[col.key]),
          changeExportText(changes[col.key])
        ])
      ]
    })

    const periodCurrent = t('page.compassWarehouseTimeline.period.current')
    const periodLastYear = t('page.compassWarehouseTimeline.period.lastYear')
    const detailRows = displaySeries.value.flatMap((item) => [
      ...item.current.map((point, index) =>
        detailRow(periodCurrent, item.warehouse, point, result.dates[index] ?? '')
      ),
      ...item.lastYear.map((point, index) =>
        detailRow(periodLastYear, item.warehouse, point, result.dates[index] ?? '')
      )
    ])

    const totalAt = (key: 'current' | 'lastYear', index: number) => {
      const point = sumPoints(
        result.series.map((item) => item[key][index] ?? zeroPoint(result.dates[index] ?? ''))
      )
      return point
    }

    /** 热力图「合计」分组：每个日期本期 / 去年同期 / 同比，与各仓求和口径一致 */
    const heatTotalRows = result.dates.map((date, index) => {
      const current = totalAt('current', index)
      const lastYear = totalAt('lastYear', index)
      const pair = (field: DimensionKey) => [
        analysisNumber(current[field]),
        analysisNumber(lastYear[field]),
        changeExportText(changePct(Number(current[field]), Number(lastYear[field])))
      ]
      return [
        date,
        ...pair('salesAmount'),
        ...pair('salesQty'),
        ...pair('onlineMsns'),
        ...pair('onlineStyles'),
        ...pair('clickRate'),
        ...pair('cartRate'),
        ...pair('conversionRate'),
        ...pair('exposureValue'),
        ...pair('detailValue'),
        ...pair('rejectRate')
      ]
    })

    const summaryFormats: Record<number, string> = {}
    summaryColumns.value.forEach((col, index) => {
      const column = index * 2 + 1
      summaryFormats[column] = col.percent
        ? ANALYSIS_FORMATS.percent
        : col.key === 'salesAmount' || isUvValue(col.key)
          ? ANALYSIS_FORMATS.amount
          : ANALYSIS_FORMATS.integer
    })

    const detailFormats: Record<number, string> = {
      3: ANALYSIS_FORMATS.amount,
      4: ANALYSIS_FORMATS.integer,
      5: ANALYSIS_FORMATS.integer,
      6: ANALYSIS_FORMATS.integer,
      7: ANALYSIS_FORMATS.integer,
      8: ANALYSIS_FORMATS.integer,
      9: ANALYSIS_FORMATS.integer,
      10: ANALYSIS_FORMATS.integer,
      11: ANALYSIS_FORMATS.integer,
      12: ANALYSIS_FORMATS.percent,
      13: ANALYSIS_FORMATS.percent,
      14: ANALYSIS_FORMATS.percent,
      15: ANALYSIS_FORMATS.amount,
      16: ANALYSIS_FORMATS.amount,
      17: ANALYSIS_FORMATS.percent
    }

    const heatTotalHeader = [
      '日期',
      ...summaryColumns.value.flatMap((col) => [
        `本期${col.label}`,
        `去年${col.label}`,
        `${col.label}同比(%)`
      ])
    ]
    const heatTotalFormats: Record<number, string> = {}
    summaryColumns.value.forEach((col, index) => {
      const start = index * 3 + 1
      const format = col.percent
        ? ANALYSIS_FORMATS.percent
        : col.key === 'salesAmount' || isUvValue(col.key)
          ? ANALYSIS_FORMATS.amount
          : ANALYSIS_FORMATS.integer
      heatTotalFormats[start] = format
      heatTotalFormats[start + 1] = format
    })

    return [
      {
        name: '概览',
        rows: [
          ['唯品会各仓销售对比时间轴'],
          ['导出时间', exportTimeText()],
          ['本期区间', `${result.startDate ?? '-'} ~ ${result.endDate ?? '-'}`],
          ['同比区间', `${result.lastYearStartDate ?? '-'} ~ ${result.lastYearEndDate ?? '-'}`],
          ['仓库', displaySeries.value.map((item) => item.warehouse).join('、') || '全部仓库'],
          ['当前维度', currentDimLabel.value],
          ['显示去年同期', showLastYear.value ? '是' : '否'],
          ['多仓合并', mergeWarehouses.value ? '是' : '否'],
          ['合并仓库', mergeWarehouses.value ? mergeTargets.value.join('、') || '-' : '-'],
          ['合计口径', '每日合计为各仓数值相加，同一货号跨仓会重复计数；比率按合计分子分母重算'],
          [],
          ['指标', '本期合计', '去年合计', '同比(%)'],
          ...summaryColumns.value.map((col) => [
            col.label,
            analysisNumber(totalCurrent.value[col.key]),
            analysisNumber(totalLastYear.value[col.key]),
            changeExportText(changePct(totalCurrent.value[col.key], totalLastYear.value[col.key]))
          ])
        ]
      },
      {
        name: '分仓汇总',
        rows: [summaryHeader, ...summaryRows],
        formats: summaryFormats
      },
      {
        name: '每日明细',
        rows: [detailHeader, ...detailRows],
        formats: detailFormats
      },
      {
        name: '每日合计',
        rows: [heatTotalHeader, ...heatTotalRows],
        formats: heatTotalFormats
      }
    ]
  }

  const onExport = () => {
    const result = data.value
    if (!result) return
    exportExcel(
      `唯品会各仓销售对比时间轴_${result.startDate ?? '未知'}_${result.endDate ?? '未知'}`,
      buildExportSheets
    )
  }

  onMounted(async () => {
    pageStaleStore.clear(PAGE_STALE_KEYS.compassAnalysis)
    await loadWarehouseOptions()
    load()
    // 兜底轮询：滚动容器被表格重建、或滚动事件丢失时仍能继续无感加载
    edgeMonitor = window.setInterval(() => {
      if (!data.value || !heatWrapRef.value?.isConnected) return
      bindScroll()
      maybeLoadOlder()
    }, 300)
  })

  onActivated(() => {
    if (pageStaleStore.consume(PAGE_STALE_KEYS.compassAnalysis)) load()
  })

  onBeforeUnmount(() => {
    if (edgeTimer) window.clearTimeout(edgeTimer)
    if (newerTimer) window.clearTimeout(newerTimer)
    if (edgeMonitor) window.clearInterval(edgeMonitor)
    boundScrollEl?.removeEventListener('scroll', onHeatScrollEl)
    boundScrollEl = null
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

  .heat-card {
    min-width: 0;
    margin-bottom: 12px;
  }

  .head-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
  }

  .heat-legend {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--art-gray-600);
    white-space: nowrap;
  }

  .heat-bar {
    width: 84px;
    height: 8px;
    border-radius: var(--art-radius-xs);
  }

  .heat-max {
    margin-left: 6px;
  }

  .heat-wrap {
    position: relative;
    margin-top: 10px;
    overflow: hidden;
  }

  /* 补历史数据时贴着固定列显示，滚动过程中也能看到加载状态 */
  .older-loading {
    position: absolute;
    top: 8px;
    left: 228px;
    z-index: 6;
    display: inline-flex;
    gap: 6px;
    align-items: center;
    padding: 2px 10px;
    font-size: 12px;
    color: var(--el-color-primary);
    white-space: nowrap;
    pointer-events: none;
    background: rgba(255, 255, 255, 0.94);
    border: 1px solid var(--el-color-primary-light-7);
  }

  /* 补未来数据时贴着右侧显示，不遮挡固定列 */
  .newer-loading {
    position: absolute;
    top: 8px;
    right: 16px;
    z-index: 6;
    display: inline-flex;
    gap: 6px;
    align-items: center;
    padding: 2px 10px;
    font-size: 12px;
    color: var(--el-color-primary);
    white-space: nowrap;
    pointer-events: none;
    background: rgba(255, 255, 255, 0.94);
    border: 1px solid var(--el-color-primary-light-7);
  }

  .older-tip {
    font-size: 12px;
    color: var(--art-gray-600);
    white-space: nowrap;
  }

  .period-label {
    font-size: 11px;
    color: var(--art-gray-600);
    white-space: nowrap;
  }

  .period-label.current {
    font-weight: 500;
    color: var(--art-gray-800);
  }

  .period-label.change {
    color: var(--el-color-primary);
  }

  .heat-cell {
    line-height: 1.3;
  }

  .heat-value {
    font-size: 11px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    color: var(--art-gray-800);
    white-space: nowrap;
  }

  .heat-value.total-value {
    font-weight: 600;
    color: var(--el-color-primary);
  }

  .heat-change {
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .heat-change.up {
    color: var(--el-color-danger, #f56c6c);
  }

  .heat-change.down {
    color: var(--el-color-success, #67c23a);
  }

  .heat-change.flat {
    color: var(--art-gray-600);
  }

  :deep(.heat-table) {
    td.el-table__cell {
      padding: 4px 0;
    }

    th.el-table__cell {
      padding: 4px 0;
    }

    .cell {
      padding: 0 4px;
      font-size: 11px;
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

  .table-card {
    min-width: 0;
  }

  .metric-cell {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    line-height: 1.3;
  }

  .metric-value {
    font-variant-numeric: tabular-nums;
    color: var(--art-gray-800);
  }

  .metric-change {
    font-size: 11px;
  }

  .metric-change.up {
    color: var(--el-color-danger, #f56c6c);
  }

  .metric-change.down {
    color: var(--el-color-success, #67c23a);
  }

  .metric-change.flat {
    color: var(--art-gray-600);
  }

  .rate-value {
    color: var(--el-color-primary);
    font-weight: 600;
  }

  :deep(.total-row) {
    font-weight: 600;
    background: var(--el-color-primary-light-9, #ecf5ff);
  }

  /* 合计行固定在表格底部：纵向滚动时始终可见，左侧固定列同步吸附 */
  :deep(.el-table__body tr.total-row > td.el-table__cell) {
    position: sticky !important;
    bottom: 0;
    z-index: 3;
    background: var(--el-color-primary-light-9, #ecf5ff) !important;
    box-shadow: inset 0 1px 0 var(--el-border-color-lighter);
  }

  /* 合计行左固定列需高于其他 sticky 单元格，否则横向滚动时会被覆盖 */
  :deep(.el-table__body tr.total-row > td.el-table__cell.el-table-fixed-column--left) {
    z-index: 5 !important;
  }
</style>
