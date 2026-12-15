<!-- 罗盘数据分析：货号销售对比（首次上架后14天 / 峰值销售14天 / 所选年份近14天） -->
<template>
  <div class="analysis-page">
    <ElCard class="target-card" shadow="never">
      <div class="target-head">
        <div>
          <h3>{{ $t('page.compassOsnCompare.editorTitle') }}</h3>
          <span>{{ $t('page.compassOsnCompare.editorHint') }}</span>
        </div>
        <div class="target-head__actions">
          <ElButton :disabled="!rows.length" @click="saveQuickQuery">
            <ArtSvgIcon icon="ri:bookmark-line" class="mr-1" />
            {{ $t('page.compassOsnCompare.saveQuick') }}
          </ElButton>
          <ElButton
            v-if="canExport"
            :loading="exporting"
            :disabled="!data?.items.length || loading"
            @click="onExport"
          >
            {{ $t('page.compassOsnCompare.exportExcel') }}
          </ElButton>
          <ElButton type="primary" :loading="loading" @click="onSearch">
            {{ $t('page.common.search') }}
          </ElButton>
        </div>
      </div>

      <div class="target-list">
        <div v-for="row in rows" :key="row.key" class="target-row">
          <ElInput
            v-model="row.msn"
            class="target-row__msn"
            clearable
            :placeholder="$t('page.compassOsnCompare.msnPlaceholder')"
            @keydown.enter.prevent="onSearch"
          />
          <ElTooltip :content="$t('page.compassOsnCompare.yearLabel')" placement="top">
            <ElSelect v-model="row.year" class="target-row__year" @change="onRowYearChange">
              <ElOption
                v-for="option in yearOptions"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </ElSelect>
          </ElTooltip>
        </div>
      </div>

      <div class="target-foot">
        <BatchSearchInput
          v-model="batchMsns"
          :title="$t('page.compassOsnCompare.msn')"
          :placeholder="$t('page.compassOsnCompare.batchAddPlaceholder')"
          @search="addBatch"
        />
        <span class="target-count">
          {{ $t('page.compassOsnCompare.rowCount', { count: rows.length, max: MSN_COMPARE_MAX }) }}
        </span>
      </div>

      <div v-if="quickQueries.length" class="quick-list">
        <span class="quick-list__label">
          {{ $t('page.compassOsnCompare.quickTitle') }}
        </span>
        <ElTag
          v-for="query in quickQueries"
          :key="query.id"
          class="quick-tag"
          closable
          @click="applyQuickQuery(query)"
          @close="removeQuickQuery(query)"
        >
          {{ query.name }}
          <span class="quick-tag__count">{{ query.msns.length }}</span>
        </ElTag>
      </div>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.compassOsnCompare.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!pairReady" shadow="never" class="empty-card">
        <ElEmpty :description="$t('page.compassOsnCompare.emptyTip')" />
      </ElCard>
      <ElCard v-else-if="!loading && !data" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.compassOsnCompare.emptyData')" />
      </ElCard>
      <ElCard v-else-if="data" shadow="never" class="table-card">
        <div class="table-head">
          <div>
            <h3>{{ $t('page.compassOsnCompare.detailTitle') }}</h3>
            <span>
              {{ $t('page.compassOsnCompare.detailSummary', { total: data.items.length }) }}
            </span>
          </div>
        </div>

        <div ref="tableWrapRef">
          <ElTable
            :key="tableKey"
            :data="segmentRows"
            row-key="key"
            border
            :max-height="maxHeight"
            :span-method="spanMethod"
            :row-class-name="rowClassName"
          >
            <ElTableColumn width="160" fixed="left" class-name="segment-col">
              <template #header>{{ $t('page.compassOsnCompare.segment') }}</template>
              <template #default="{ row }">
                <div class="segment-cell">
                  <span class="segment-cell__title">{{ segmentLabel(row.group) }}</span>
                  <span v-if="segmentHint(row.group)" class="segment-cell__hint">{{
                    segmentHint(row.group)
                  }}</span>
                </div>
              </template>
            </ElTableColumn>
            <ElTableColumn width="140" fixed="left">
              <template #header>{{ $t('page.compassOsnCompare.metric') }}</template>
              <template #default="{ row }">
                <ElTooltip v-if="row.metric.tip" :content="row.metric.tip" placement="right">
                  <span class="metric-label metric-label--tip">{{ row.metric.label }}</span>
                </ElTooltip>
                <span v-else class="metric-label">{{ row.metric.label }}</span>
              </template>
            </ElTableColumn>
            <ElTableColumn
              v-for="col in productColumns"
              :key="col.key"
              :width="col.isDelta ? 120 : 180"
              fixed="left"
              align="center"
              :label-class-name="col.isDelta ? 'delta-col' : ''"
              :class-name="col.isDelta ? 'delta-col' : ''"
            >
              <template #header>
                <span v-if="col.isDelta" class="delta-head">
                  {{ $t('page.compassOsnCompare.compare') }}
                </span>
                <div v-else class="msn-head">
                  <CompressedImage
                    v-if="col.item.imageUrl"
                    :src="col.item.imageUrl"
                    :preview-src-list="[col.item.imageUrl]"
                    fit="cover"
                    class="thumb"
                  />
                  <span v-else class="thumb thumb--empty">
                    {{ $t('page.compassOsnCompare.noImage') }}
                  </span>
                  <div class="msn-head__row">
                    <i class="msn-head__dot" :style="{ background: col.color }" />
                    <a
                      v-if="col.item.productUrl"
                      :href="col.item.productUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="msn-head__msn product-link"
                      :title="col.item.productName || col.item.msn"
                      >{{ col.item.msn }}</a
                    >
                    <span
                      v-else
                      class="msn-head__msn"
                      :title="col.item.productName || col.item.msn"
                    >
                      {{ col.item.msn }}
                    </span>
                  </div>
                </div>
              </template>
              <template #default="{ row }">
                <div v-if="col.isDelta" class="metric-delta">
                  <template v-if="deltaOf(row, col) !== null">
                    <span class="metric-delta__abs">{{ deltaAbsText(row, col) }}</span>
                    <span class="metric-delta__pct" :class="deltaClass(row, col)">{{
                      deltaText(row, col)
                    }}</span>
                  </template>
                  <span v-else class="metric-delta__pct delta--flat">—</span>
                </div>
                <span
                  v-else
                  class="metric-cell"
                  :class="{
                    'pay-amount': row.metric.key === 'salesAmount',
                    'metric-cell--ellipsis': row.metric.key === 'productName'
                  }"
                  :title="row.metric.key === 'productName' ? metricValueText(row, col) : undefined"
                >
                  {{ metricValueText(row, col) }}
                </span>
              </template>
            </ElTableColumn>
            <ElTableColumn width="480" class-name="trend-col">
              <template #header>
                <div class="trend-head">
                  <span class="trend-head__title">
                    {{ $t('page.compassOsnCompare.trendTitle') }}
                  </span>
                  <span class="trend-head__hint">{{ $t('page.compassOsnCompare.trendHint') }}</span>
                </div>
              </template>
              <template #default="{ row }">
                <div v-if="hasTrend(row)" class="trend-cell">
                  <MetricSparkline
                    :series="trendSeries(row)"
                    :format-value="trendFormat(row)"
                  />
                </div>
                <span v-else class="trend-empty">—</span>
              </template>
            </ElTableColumn>
          </ElTable>
        </div>
      </ElCard>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onActivated, onMounted, ref } from 'vue'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { useI18n } from 'vue-i18n'
  import {
    ElButton,
    ElCard,
    ElEmpty,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag,
    ElTooltip
  } from 'element-plus'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { compactAmount, compactNumber } from '@/utils/ui'
  import { formatDateValue } from '@/utils/date-range'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import { ANALYSIS_FORMATS, analysisNumber, type AnalysisSheet } from '@/utils/analysis-export'
  import {
    fetchCompassAnalysisWarehouses,
    fetchCompassOsnCompare,
    type CompassOsnCompareItem,
    type CompassOsnCompareResponse,
    type CompassOsnCompareSegment,
    type CompassOsnCompareTrendPoint
  } from '@/api/compass-analysis'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'
  import { useUserStore } from '@/store/modules/user'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import MetricSparkline from '@/views/compass/analysis/modules/metric-sparkline.vue'

  defineOptions({ name: 'CompassAnalysisOsnCompare' })

  const { t } = useI18n()

  /** 固定对比两个货号 */
  const MSN_COMPARE_MAX = 2
  const QUICK_QUERY_MAX = 20
  /** 与货号列一一对应的曲线颜色 */
  const PRODUCT_COLORS = ['var(--el-color-primary)', 'var(--el-color-warning)']
  const SEGMENT_TYPES = ['first14', 'peak14', 'year14'] as const
  type SegmentType = (typeof SEGMENT_TYPES)[number]
  /** 通用信息不属于任何分段，单独成组显示一次 */
  type RowGroup = SegmentType | 'common'

  interface TargetRow {
    key: number
    msn: string
    /** 该货号「近14天」分段使用的年份 */
    year: number
  }

  interface QuickQuery {
    id: string
    name: string
    msns: string[]
    /** 与 msns 一一对应的年份；旧数据只有全局 year */
    years?: number[]
    year?: number
    createdAt: number
  }

  interface TableColumn {
    key: string
    item: CompassOsnCompareItem
    itemIndex: number
    type: RowGroup
    segment: CompassOsnCompareSegment | undefined
    isDelta: boolean
  }

  interface ProductColumn {
    key: string
    item: CompassOsnCompareItem
    itemIndex: number
    isDelta: boolean
    color: string
  }

  interface SparkSeries {
    name: string
    color: string
    values: (number | null)[]
    dates: string[]
  }

  interface SegmentRow {
    key: string
    group: RowGroup
    isFirst: boolean
    rowSpan: number
    metric: MetricRow
  }

  type MetricFormat = 'text' | 'number' | 'amount' | 'price' | 'compact' | 'percent'

  interface MetricRow {
    key: string
    label: string
    format: MetricFormat
    /** 是否参与对比列（仅数值行） */
    numeric: boolean
    tip?: string
    value: (col: TableColumn) => number | string
  }

  const currentYear = new Date().getFullYear()

  const yearOptions = computed(() =>
    Array.from({ length: 6 }, (_, index) => {
      const value = currentYear - index
      const suffix =
        value === currentYear
          ? t('page.compassOsnCompare.yearThis')
          : value === currentYear - 1
            ? t('page.compassOsnCompare.yearLast')
            : ''
      return { value, label: suffix ? `${value}（${suffix}）` : String(value) }
    })
  )

  const userStore = useUserStore()
  const quickQueries = ref<QuickQuery[]>([])

  const quickStorageKey = () =>
    `mpt:compassOsnCompare:quick:${userStore.info?.userName || 'default'}`

  const loadQuickQueries = () => {
    try {
      const raw = localStorage.getItem(quickStorageKey())
      const parsed = raw ? JSON.parse(raw) : []
      quickQueries.value = Array.isArray(parsed) ? parsed : []
    } catch {
      quickQueries.value = []
    }
  }

  const persistQuickQueries = () => {
    try {
      localStorage.setItem(quickStorageKey(), JSON.stringify(quickQueries.value))
    } catch {
      // 本地存储不可用时不影响查询本身
    }
  }

  let rowKey = 0
  const rows = ref<TargetRow[]>([])
  const batchMsns = ref<string[]>([])
  const warehouses = ref<string[]>(['主仓'])
  const warehouseOptions = ref<string[]>([])
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<CompassOsnCompareResponse | null>(null)
  // ElTable 会缓存列与单元格插槽，仅数据/标签变化时不会重渲染，重建表格保证结果同步
  const tableKey = ref(0)
  const pageStaleStore = usePageStaleStore()
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('compass:analysis:osn-compare:export'))

  const tableWrapRef = ref<HTMLElement>()
  // 本页无分页器，底部只留少量间距
  const { maxHeight, recompute: recomputeTable } = useTableAutoHeight(tableWrapRef, {
    bottomOffset: 40
  })

  const detailItems = computed(() => data.value?.items ?? [])
  /** 两个货号都填好才允许查询 */
  const pairReady = computed(
    () => rows.value.filter((row) => row.msn.trim()).length === MSN_COMPARE_MAX
  )
  /** 只有两个货号时才展示对比列，超过两个不展示 */
  const showDelta = computed(() => detailItems.value.length === 2)

  const segmentLabel = (group: RowGroup) =>
    group === 'common'
      ? t('page.compassOsnCompare.commonInfo')
      : group === 'first14'
        ? t('page.compassOsnCompare.segmentFirst')
        : group === 'peak14'
          ? t('page.compassOsnCompare.segmentPeak')
          : t('page.compassOsnCompare.segmentRecent')

  const segmentHint = (group: RowGroup) => {
    if (group === 'common') return ''
    if (group === 'first14') return t('page.compassOsnCompare.segmentFirstHint')
    if (group === 'peak14') return t('page.compassOsnCompare.segmentPeakHint')
    const years = Array.from(new Set(detailItems.value.map((item) => item.year)))
    const fallback = data.value?.year ?? currentYear
    if (!years.length || years.some((value) => !value)) {
      return t('page.compassOsnCompare.segmentRecentHint', { year: fallback })
    }
    return years.length === 1
      ? t('page.compassOsnCompare.segmentRecentHint', { year: years[0] })
      : t('page.compassOsnCompare.segmentRecentHintMixed')
  }

  const productColumns = computed<ProductColumn[]>(() => {
    const items = detailItems.value
    const columns: ProductColumn[] = items.map((item, index) => ({
      key: `p-${index}`,
      item,
      itemIndex: index,
      isDelta: false,
      color: PRODUCT_COLORS[index % PRODUCT_COLORS.length]
    }))
    if (showDelta.value) {
      columns.push({
        key: 'delta',
        item: items[1],
        itemIndex: 1,
        isDelta: true,
        color: ''
      })
    }
    return columns
  })

  /** 通用信息一组 + 三个分段各自一组；首列用跨行单元格做组标题 */
  const segmentRows = computed<SegmentRow[]>(() => {
    const buildBlock = (group: RowGroup, metrics: MetricRow[]): SegmentRow[] =>
      metrics.map((metric, index) => ({
        key: `${group}-${metric.key}`,
        group,
        isFirst: index === 0,
        rowSpan: metrics.length,
        metric
      }))
    return [
      ...buildBlock('common', commonMetrics.value),
      ...SEGMENT_TYPES.flatMap((type) => buildBlock(type, segmentMetrics.value))
    ]
  })

  /** 分段类型来自行，商品与分段日期来自列 */
  const cellColumn = (row: SegmentRow, col: ProductColumn): TableColumn => ({
    key: `${row.key}-${col.key}`,
    item: col.item,
    itemIndex: col.itemIndex,
    type: row.group,
    segment:
      row.group === 'common'
        ? undefined
        : col.item.segments?.find((segment) => segment.type === row.group),
    isDelta: col.isDelta
  })

  const baseColumnOf = (row: SegmentRow): TableColumn | undefined => {
    const first = productColumns.value.find((col) => !col.isDelta)
    return first ? cellColumn(row, first) : undefined
  }

  const spanMethod = ({ row, columnIndex }: { row: SegmentRow; columnIndex: number }) => {
    if (columnIndex !== 0) return [1, 1]
    return row.isFirst ? [row.rowSpan, 1] : [0, 0]
  }

  const rowClassName = ({ row }: { row: SegmentRow }) => (row.isFirst ? 'segment-start' : '')

  const textRow = (
    key: string,
    label: string,
    pick: (item: CompassOsnCompareItem) => string
  ): MetricRow => ({
    key,
    label,
    format: 'text',
    numeric: false,
    value: (col) => pick(col.item)?.trim() || '-'
  })

  const segmentNumberRow = (
    key: string,
    label: string,
    format: MetricFormat,
    pick: (segment: CompassOsnCompareSegment) => number,
    tip?: string
  ): MetricRow => ({
    key,
    label,
    format,
    numeric: true,
    tip,
    value: (col) => {
      const segment = col.segment
      if (!segment || !segment.startDate) return 0
      return Number(pick(segment) ?? 0)
    }
  })

  /** 通用信息：与分段无关，整表只显示一次 */
  const commonMetrics = computed<MetricRow[]>(() => [
    textRow('osn', t('page.compassOsnCompare.styleNo'), (item) => item.osn ?? ''),
    textRow('productName', t('page.compassOsnCompare.productName'), (item) => item.productName ?? ''),
    textRow('warehouse', t('page.compassOsnCompare.warehouse'), (item) => {
      const value = item.warehouse?.trim()
      return !value || value === '未配置' ? t('page.compassOsnCompare.notConfigured') : value
    }),
    textRow(
      'category',
      t('page.compassOsnCompare.category'),
      (item) => item.categoryName || t('page.compassOsnCompare.uncategorized')
    ),
    {
      key: 'firstShelfDate',
      label: t('page.compassOsnCompare.firstShelfDate'),
      format: 'text',
      numeric: false,
      value: (col) => {
        const date = col.item.firstShelfDate
        if (!date) return '-'
        return col.item.firstShelfFromExport
          ? date
          : `${date}（${t('page.compassOsnCompare.estimated')}）`
      }
    }
  ])

  /** 分段指标：每段重复显示 */
  const segmentMetrics = computed<MetricRow[]>(() => [
    {
      key: 'dateRange',
      label: t('page.compassOsnCompare.dateRange'),
      format: 'text',
      numeric: false,
      value: (col) => {
        const segment = col.segment
        return segment?.startDate && segment?.endDate
          ? `${segment.startDate} ~ ${segment.endDate}`
          : '-'
      }
    },
    segmentNumberRow(
      'salesAmount',
      t('page.compassOsnCompare.salesAmount'),
      'amount',
      (s) => s.metrics.salesAmount
    ),
    {
      key: 'dailyAmount',
      label: t('page.compassOsnCompare.dailyAmount'),
      format: 'amount',
      numeric: true,
      value: (col) => {
        const segment = col.segment
        if (!segment || !segment.startDate || !segment.days) return 0
        return Number(segment.metrics.salesAmount) / segment.days
      }
    },
    segmentNumberRow(
      'salesQty',
      t('page.compassOsnCompare.salesQty'),
      'number',
      (s) => s.metrics.salesQty
    ),
    segmentNumberRow(
      'avgPrice',
      t('page.compassOsnCompare.unitPrice'),
      'price',
      (s) => s.metrics.avgPrice
    ),
    segmentNumberRow(
      'exposureUv',
      t('page.compassOsnCompare.exposureUvShort'),
      'compact',
      (s) => s.metrics.exposureUv
    ),
    segmentNumberRow(
      'detailUv',
      t('page.compassOsnCompare.detailUvShort'),
      'number',
      (s) => s.metrics.detailUv
    ),
    segmentNumberRow(
      'cartUv',
      t('page.compassOsnCompare.cartUvShort'),
      'number',
      (s) => s.metrics.cartUv
    ),
    segmentNumberRow(
      'clickRate',
      t('page.compassOsnCompare.clickRate'),
      'percent',
      (s) => s.metrics.clickRate,
      t('page.compassOsnCompare.clickRateTip')
    ),
    segmentNumberRow(
      'cartRate',
      t('page.compassOsnCompare.cartRate'),
      'percent',
      (s) => s.metrics.cartRate,
      t('page.compassOsnCompare.cartRateTip')
    ),
    segmentNumberRow(
      'conversionRate',
      t('page.compassOsnCompare.conversionRate'),
      'percent',
      (s) => s.metrics.conversionRate,
      t('page.compassOsnCompare.conversionRateTip')
    ),
    segmentNumberRow(
      'activeDays',
      t('page.compassOsnCompare.activeDays'),
      'number',
      (s) => s.metrics.activeDays
    )
  ])

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const metricValueText = (row: SegmentRow, col: ProductColumn) => {
    const cell = cellColumn(row, col)
    if (!row.metric.numeric) return String(row.metric.value(cell) ?? '-')
    if (!cell.segment || !cell.segment.startDate) return '-'
    const value = Number(row.metric.value(cell) ?? 0)
    if (row.metric.format === 'amount') return `¥${compactAmount(value)}`
    if (row.metric.format === 'price') return `¥${amountText(value)}`
    if (row.metric.format === 'compact') return compactNumber(value)
    if (row.metric.format === 'percent') return `${value.toFixed(2)}%`
    return numberText(value)
  }

  /** 该指标是否支持趋势曲线（文本行不画） */
  const TREND_METRICS = new Set([
    'salesAmount',
    'dailyAmount',
    'salesQty',
    'avgPrice',
    'exposureUv',
    'detailUv',
    'cartUv',
    'clickRate',
    'cartRate',
    'conversionRate',
    'activeDays'
  ])

  const trendSegment = (row: SegmentRow, item: CompassOsnCompareItem) =>
    row.group === 'common'
      ? undefined
      : item.segments?.find((segment) => segment.type === row.group)

  const trendValues = (
    row: SegmentRow,
    trend: CompassOsnCompareTrendPoint[]
  ): (number | null)[] => {
    if (row.metric.key === 'activeDays') {
      let count = 0
      return trend.map((point) => {
        if (point.sold) count += 1
        return count
      })
    }
    return trend.map((point) => {
      switch (row.metric.key) {
        case 'salesAmount':
        case 'dailyAmount':
          return point.salesAmount
        case 'salesQty':
          return point.salesQty
        case 'avgPrice':
          return point.avgPrice
        case 'exposureUv':
          return point.exposureUv
        case 'detailUv':
          return point.detailUv
        case 'cartUv':
          return point.cartUv
        case 'clickRate':
          return point.clickRate
        case 'cartRate':
          return point.cartRate
        case 'conversionRate':
          return point.conversionRate
        default:
          return null
      }
    })
  }

  const trendSeries = (row: SegmentRow): SparkSeries[] =>
    detailItems.value.map((item, index) => {
      const trend = trendSegment(row, item)?.trend ?? []
      return {
        name: item.msn,
        color: PRODUCT_COLORS[index % PRODUCT_COLORS.length],
        values: trendValues(row, trend),
        dates: trend.map((point) => point.statDate)
      }
    })

  const hasTrend = (row: SegmentRow) =>
    row.group !== 'common' &&
    TREND_METRICS.has(row.metric.key) &&
    trendSeries(row).some((series) =>
      series.values.some((value) => value !== null && Number.isFinite(value))
    )

  const trendFormat =
    (row: SegmentRow) =>
    (value: number | null): string => {
      if (value === null || !Number.isFinite(value)) return '—'
      if (row.metric.format === 'amount') return `¥${compactAmount(value)}`
      if (row.metric.format === 'price') return `¥${amountText(value)}`
      if (row.metric.format === 'percent') return `${value.toFixed(2)}%`
      if (row.metric.format === 'compact') return compactNumber(value)
      return numberText(value)
    }

  /** 对比列：同一分段内第二个货号相对第一个货号的差异 */
  const deltaOf = (row: SegmentRow, col: ProductColumn) => {
    if (!col.isDelta || !row.metric.numeric) return null
    const cell = cellColumn(row, col)
    if (!cell.segment || !cell.segment.startDate) return null
    const base = baseColumnOf(row)
    if (!base || !base.segment || !base.segment.startDate) return null
    const prev = Number(row.metric.value(base))
    const curr = Number(row.metric.value(cell))
    if (!Number.isFinite(prev) || !Number.isFinite(curr) || prev === 0) return null
    return ((curr - prev) / Math.abs(prev)) * 100
  }

  const deltaDiff = (row: SegmentRow, col: ProductColumn): number | null => {
    const base = baseColumnOf(row)
    const cell = cellColumn(row, col)
    if (!base || !cell.segment || !cell.segment.startDate) return null
    const prev = Number(row.metric.value(base))
    const curr = Number(row.metric.value(cell))
    if (!Number.isFinite(prev) || !Number.isFinite(curr)) return null
    return curr - prev
  }

  const deltaText = (row: SegmentRow, col: ProductColumn) => {
    const delta = deltaOf(row, col)
    if (delta === null) return ''
    if (Math.abs(delta) < 0.05) return '0%'
    return `${delta > 0 ? '↑' : '↓'}${Math.abs(delta).toFixed(1)}%`
  }

  /** 实际差异值：金额/件数/UV 为绝对差，比率行是百分点差 */
  const deltaAbsText = (row: SegmentRow, col: ProductColumn) => {
    const diff = deltaDiff(row, col)
    if (diff === null) return ''
    const abs = Math.abs(diff)
    const sign = diff > 0 ? '+' : diff < 0 ? '-' : ''
    const format = row.metric.format
    if (abs < 1e-9) {
      if (format === 'percent') return '0.00pp'
      if (format === 'amount' || format === 'price') return '¥0.00'
      return '0'
    }
    if (format === 'amount' || format === 'price') return `${sign}¥${compactAmount(abs)}`
    if (format === 'percent') return `${sign}${abs.toFixed(2)}pp`
    if (format === 'compact') return `${sign}${compactNumber(abs)}`
    return `${sign}${numberText(abs)}`
  }

  const deltaClass = (row: SegmentRow, col: ProductColumn) => {
    const delta = deltaOf(row, col)
    if (delta === null) return ''
    if (Math.abs(delta) < 0.05) return 'delta--flat'
    return delta > 0 ? 'delta--up' : 'delta--down'
  }

  const emptyRow = (): TargetRow => ({ key: ++rowKey, msn: '', year: currentYear })

  /** 页面固定保持两个货号输入行 */
  const ensureRows = () => {
    while (rows.value.length < MSN_COMPARE_MAX) rows.value.push(emptyRow())
  }

  /** 批量粘贴：必须正好两个不同货号，直接替换当前两行并查询 */
  const addBatch = () => {
    const raw = batchMsns.value.map((item) => item.trim()).filter(Boolean)
    const tokens = Array.from(new Set(raw))
    batchMsns.value = []
    if (raw.length !== MSN_COMPARE_MAX) {
      ElMessage.warning(t('page.compassOsnCompare.msnPairRequired', { count: MSN_COMPARE_MAX }))
      return
    }
    if (tokens.length !== MSN_COMPARE_MAX) {
      ElMessage.warning(t('page.compassOsnCompare.msnDuplicate'))
      return
    }
    rows.value = tokens.map((msn) => ({ key: ++rowKey, msn, year: currentYear }))
    onSearch()
  }

  const filledRows = () => rows.value.filter((row) => row.msn.trim())

  /** 读取两行货号；数量不对或重复时提示并返回 null */
  const pairMsns = (): string[] | null => {
    const filled = filledRows()
    if (filled.length !== MSN_COMPARE_MAX) {
      ElMessage.warning(t('page.compassOsnCompare.msnPairRequired', { count: MSN_COMPARE_MAX }))
      return null
    }
    const msns = filled.map((row) => row.msn.trim())
    if (new Set(msns).size !== MSN_COMPARE_MAX) {
      ElMessage.warning(t('page.compassOsnCompare.msnDuplicate'))
      return null
    }
    return msns
  }

  const defaultQuickName = () => {
    const filled = filledRows()
    const first = filled[0]?.msn.trim() ?? ''
    return filled.length > 1
      ? t('page.compassOsnCompare.quickDefaultName', { msn: first, count: filled.length })
      : first
  }

  const saveQuickQuery = async () => {
    const msns = pairMsns()
    if (!msns) return
    const filled = filledRows()
    try {
      const result = (await ElMessageBox.prompt(
        t('page.compassOsnCompare.quickNameTip'),
        t('page.compassOsnCompare.saveQuick'),
        {
          confirmButtonText: t('page.common.confirm'),
          cancelButtonText: t('page.common.cancel'),
          inputValue: defaultQuickName(),
          inputPlaceholder: t('page.compassOsnCompare.quickNamePlaceholder'),
          inputValidator: (input: string) =>
            Boolean(input?.trim()) || t('page.compassOsnCompare.quickNameRequired')
        }
      )) as { value?: string }
      const name = String(result.value ?? '').trim()
      if (!name) return
      const existing = quickQueries.value.find((item) => item.name === name)
      const entry: QuickQuery = {
        id: existing?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        msns,
        years: filled.map((row) => row.year),
        createdAt: Date.now()
      }
      quickQueries.value = existing
        ? quickQueries.value.map((item) => (item.id === existing.id ? entry : item))
        : [entry, ...quickQueries.value].slice(0, QUICK_QUERY_MAX)
      persistQuickQueries()
      ElMessage.success(t('page.compassOsnCompare.quickSaved', { name }))
    } catch {
      // 取消保存
    }
  }

  const applyQuickQuery = (query: QuickQuery) => {
    rows.value = query.msns.slice(0, MSN_COMPARE_MAX).map((msn, index) => ({
      key: ++rowKey,
      msn,
      year: query.years?.[index] ?? query.year ?? currentYear
    }))
    ensureRows()
    if (filledRows().length === MSN_COMPARE_MAX) load()
    else data.value = null
  }

  const removeQuickQuery = (query: QuickQuery) => {
    quickQueries.value = quickQueries.value.filter((item) => item.id !== query.id)
    persistQuickQueries()
    ElMessage.success(t('page.compassOsnCompare.quickRemoved', { name: query.name }))
  }

  const exportItems = computed(() => data.value?.items ?? [])

  const exportValue = (row: SegmentRow, col: ProductColumn): string | number => {
    const cell = cellColumn(row, col)
    if (!row.metric.numeric) return String(row.metric.value(cell))
    if (!cell.segment || !cell.segment.startDate) return ''
    const value = Number(row.metric.value(cell))
    if (row.metric.format === 'text') return String(value)
    return row.metric.format === 'number' || row.metric.format === 'compact'
      ? analysisNumber(value, 0)
      : analysisNumber(value, 2)
  }

  const buildDetailSheet = (): AnalysisSheet => {
    const columns = productColumns.value.filter((col) => !col.isDelta)
    return {
      name: t('page.compassOsnCompare.detailTitle'),
      rows: [
        [
          t('page.compassOsnCompare.segment'),
          t('page.compassOsnCompare.metric'),
          ...columns.map((col) => col.item.msn)
        ],
        ...segmentRows.value.map((row) => [
          segmentLabel(row.group),
          row.metric.label,
          ...columns.map((col) => exportValue(row, col))
        ])
      ]
    }
  }

  const buildDeltaSheet = (): AnalysisSheet => {
    const column = productColumns.value.find((col) => col.isDelta)
    if (!showDelta.value || !column) {
      return { name: t('page.compassOsnCompare.deltaTitle'), rows: [] }
    }
    const rows = segmentRows.value
      .filter((row) => row.metric.numeric)
      .map((row) => {
        const delta = deltaOf(row, column)
        return [
          segmentLabel(row.group),
          `${row.metric.label} · ${t('page.compassOsnCompare.compare')}`,
          delta === null ? '' : analysisNumber(delta, 1)
        ]
      })
    return {
      name: t('page.compassOsnCompare.deltaTitle'),
      rows: [
        [
          t('page.compassOsnCompare.segment'),
          t('page.compassOsnCompare.metric'),
          `${t('page.compassOsnCompare.compare')} · ${column.item.msn}`
        ],
        ...rows
      ],
      formats: { 2: ANALYSIS_FORMATS.percent1 }
    }
  }

  const buildExportSheets = (): AnalysisSheet[] => [buildDetailSheet(), buildDeltaSheet()]

  const onExport = () => {
    if (!exportItems.value.length) return
    exportExcel(`${t('page.compassOsnCompare.detailTitle')}_${formatDateValue(new Date())}`, buildExportSheets)
  }

  const load = async () => {
    const filled = filledRows()
    const msns = filled.map((row) => row.msn.trim())
    if (msns.length !== MSN_COMPARE_MAX || new Set(msns).size !== MSN_COMPARE_MAX) {
      data.value = null
      errorText.value = ''
      forbidden.value = false
      return
    }
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      data.value = await fetchCompassOsnCompare({
        msns,
        years: Object.fromEntries(filled.map((row) => [row.msn.trim(), row.year])),
        warehouses: warehouses.value
      })
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) forbidden.value = true
      else errorText.value = e?.message || t('page.compassOsnCompare.loadFailed')
    } finally {
      loading.value = false
      tableKey.value += 1
      await nextTick()
      recomputeTable()
    }
  }

  const onRowYearChange = () => {
    if (data.value && filledRows().length) load()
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

  const onSearch = () => {
    if (!pairMsns()) return
    load()
  }

  onMounted(async () => {
    pageStaleStore.clear(PAGE_STALE_KEYS.compassAnalysis)
    loadQuickQueries()
    ensureRows()
    await loadWarehouseOptions()
  })

  onActivated(() => {
    if (pageStaleStore.consume(PAGE_STALE_KEYS.compassAnalysis) && rows.value.length) load()
  })
</script>

<style lang="scss" scoped>
  .analysis-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .target-card {
    padding: 14px 18px;
  }

  .target-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;

    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: var(--art-gray-800);
    }

    span {
      display: block;
      margin-top: 4px;
      font-size: 12px;
      color: var(--art-gray-600);
    }
  }

  .target-head__actions {
    display: flex;
    flex-shrink: 0;
    gap: 8px;
  }

  .target-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .target-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .target-row__msn {
    width: 240px;
    flex-shrink: 0;
  }

  .target-row__year {
    width: 140px;
    flex-shrink: 0;
  }

  .target-foot {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 12px;
  }

  .target-count {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .quick-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px dashed var(--el-border-color-lighter);
  }

  .quick-list__label {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .quick-tag {
    cursor: pointer;

    &:hover {
      opacity: 0.85;
    }
  }

  .quick-tag__count {
    margin-left: 4px;
    font-size: 11px;
    opacity: 0.7;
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

  .table-card {
    min-width: 0;
    padding: 16px 18px;
  }

  .table-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;

    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: var(--art-gray-800);
    }

    span {
      display: block;
      margin-top: 4px;
      font-size: 12px;
      color: var(--art-gray-600);
    }
  }

  .segment-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: flex-start;
    line-height: 1.35;
    white-space: normal;
  }

  .segment-cell__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .segment-cell__hint {
    font-size: 11px;
    font-weight: 400;
    color: var(--el-text-color-secondary);
  }

  :deep(.segment-col) {
    vertical-align: middle;
  }

  :deep(.segment-start td) {
    border-top: 2px solid var(--el-border-color-darker);
  }

  .msn-head {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 2px 0;
    line-height: 1.3;
  }

  .thumb {
    /* 唯品会主图为 950×1200，按 79:100 展示避免裁切变形 */
    width: 48px;
    height: 60px;
    border-radius: var(--art-radius-xs);
  }

  .thumb--empty {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-light);
  }

  .msn-head__row {
    display: flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
  }

  .msn-head__dot {
    flex-shrink: 0;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .msn-head__msn {
    max-width: 100%;
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-800);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .product-link {
    color: var(--el-color-primary);
    text-decoration: none;
    word-break: break-word;

    &:hover {
      text-decoration: underline;
    }
  }

  .metric-label {
    color: var(--art-gray-800);
  }

  .metric-label--tip {
    border-bottom: 1px dashed var(--el-border-color);
    cursor: help;
  }

  .metric-cell {
    display: flex;
    justify-content: center;
    line-height: 1.4;
    word-break: break-word;
  }

  /* 商品名称通常很长，收成一行省略，完整名称通过 title 查看 */
  .metric-cell--ellipsis {
    display: block;
    overflow: hidden;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .delta-head {
    font-size: 12px;
    font-weight: 500;
    color: var(--el-text-color-secondary);
  }

  :deep(.delta-col) {
    background: var(--el-fill-color-lighter);
  }

  .metric-delta {
    display: flex;
    flex-direction: column;
    gap: 2px;
    align-items: center;
    line-height: 1.25;
    white-space: nowrap;
  }

  .metric-delta__pct {
    font-size: 11px;
    font-weight: 500;
  }

  .metric-delta__abs {
    font-size: 13px;
    font-weight: 600;
  }

  .trend-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    justify-content: center;
  }

  .trend-head__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .trend-head__hint {
    font-size: 11px;
    font-weight: 400;
    color: var(--el-text-color-secondary);
  }

  .trend-cell {
    padding: 2px 4px;
  }

  .trend-empty {
    display: block;
    text-align: center;
    color: var(--el-text-color-secondary);
  }

  :deep(.trend-col) {
    vertical-align: middle;
  }

  .delta--up {
    color: var(--el-color-danger);
  }

  .delta--down {
    color: var(--el-color-success);
  }

  .delta--flat {
    color: var(--el-text-color-secondary);
  }

  .pay-amount {
    color: var(--el-color-danger);
    font-weight: 600;
  }

  @media (max-width: 720px) {
    /* 头部标题与按钮同行会被按钮挤成一字一行，改为上下排列 */
    .target-head {
      flex-direction: column;
    }

    .target-head__actions {
      flex-wrap: wrap;
      width: 100%;
    }

    .target-row {
      flex-wrap: wrap;
    }

    .target-row__msn {
      width: 100%;
    }

    .target-row__year {
      width: 100%;
    }

    .target-foot {
      flex-wrap: wrap;
    }
  }
</style>
