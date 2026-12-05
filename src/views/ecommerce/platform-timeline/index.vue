<!-- 电商数据：平台销售对比时间轴（各平台同维度逐日对比） -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.ecommercePlatformTimeline.dimensionLabel')">
          <ElRadioGroup v-model="dimension">
            <ElRadioButton v-for="item in dimensionOptions" :key="item.key" :value="item.key">
              {{ item.label }}
            </ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommercePlatformTimeline.monthLabel')">
          <ElDatePicker
            v-model="selectedMonth"
            type="month"
            value-format="YYYY-MM"
            clearable
            style="width: 160px"
            :placeholder="$t('page.ecommercePlatformTimeline.monthPlaceholder')"
            @change="load"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommercePlatformTimeline.platformLabel')">
          <ElSelect
            v-model="platforms"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 220px"
            :placeholder="$t('page.ecommercePlatformTimeline.selectPlatforms')"
            @change="onPlatformChange"
          >
            <ElOption
              v-for="item in platformOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommercePlatformTimeline.shopLabel')">
          <ElSelect
            v-model="shops"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 240px"
            :placeholder="$t('page.ecommercePlatformTimeline.selectShops')"
            @change="load"
          >
            <ElOption
              v-for="item in shopOptions"
              :key="item.key"
              :label="seriesLabel(item.platform, item.shop)"
              :value="item.key"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElCheckbox v-model="showLastYear">{{
            $t('page.ecommercePlatformTimeline.showLastYear')
          }}</ElCheckbox>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="load">{{
            $t('page.common.refresh')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton
            v-if="canExport"
            :loading="exporting"
            :disabled="!data || loading"
            @click="onExport"
          >{{
            $t('page.ecommercePlatformTimeline.exportExcel')
          }}</ElButton>
        </ElFormItem>
      </ElForm>
      <div class="scope-tip">{{ $t('page.ecommercePlatformTimeline.scopeTip') }}</div>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.ecommercePlatformTimeline.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.ecommercePlatformTimeline.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <ElCard shadow="never" class="heat-card">
          <div class="card-head">
            <div>
              <h3>
                {{
                  $t('page.ecommercePlatformTimeline.timelineTitle', {
                    dimension: currentDimLabel
                  })
                }}
              </h3>
              <span>
                {{
                  monthMode
                    ? $t('page.ecommercePlatformTimeline.loadedRangeMonth', {
                        start: data.startDate,
                        end: data.endDate,
                        days: data.days
                      })
                    : $t('page.ecommercePlatformTimeline.loadedRange', {
                        start: data.startDate,
                        end: data.endDate,
                        days: data.days
                      })
                }}
              </span>
            </div>
            <div class="head-actions">
              <span v-if="!hasMoreOlder && !monthMode" class="older-tip">{{
                $t('page.ecommercePlatformTimeline.allLoaded')
              }}</span>
              <ElButton size="small" text @click="scrollHeatToLatest()">{{
                $t('page.ecommercePlatformTimeline.backToLatest')
              }}</ElButton>
              <div class="heat-legend">
                <span>{{ $t('page.ecommercePlatformTimeline.legendLow') }}</span>
                <span class="heat-bar" :style="{ backgroundImage: heatLegendGradient }"></span>
                <span>{{ $t('page.ecommercePlatformTimeline.legendHigh') }}</span>
                <span class="heat-max">
                  {{ $t('page.ecommercePlatformTimeline.legendMax', { value: heatMaxText }) }}
                </span>
              </div>
            </div>
          </div>
          <div ref="heatWrapRef" class="heat-wrap" @scroll.capture="onHeatScroll">
            <div v-if="loadingOlder" class="older-loading">
              <ElIcon class="is-loading"><Loading /></ElIcon>
              <span>{{ $t('page.ecommercePlatformTimeline.loadingOlder') }}</span>
            </div>
            <div v-if="loadingNewer" class="newer-loading">
              <ElIcon class="is-loading"><Loading /></ElIcon>
              <span>{{ $t('page.ecommercePlatformTimeline.loadingNewer') }}</span>
            </div>
            <ElTable
              :data="heatRows"
              class="heat-table"
              border
              size="small"
              :span-method="heatSpanMethod"
              :cell-style="heatCellStyle"
            >
              <ElTableColumn
                :label="$t('page.ecommercePlatformTimeline.platformLabel')"
                width="118"
                fixed="left"
                show-overflow-tooltip
              >
                <template #default="{ row }">
                  <span class="platform-name">{{ platformLabel(row.platform) }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.ecommercePlatformTimeline.shopLabel')"
                width="210"
                fixed="left"
                show-overflow-tooltip
              >
                <template #default="{ row }">
                  <span class="series-name">{{ row.seriesLabel }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.ecommercePlatformTimeline.basis')"
                width="82"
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
                :label="$t('page.ecommercePlatformTimeline.monthTotal')"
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

        <ElCard shadow="never" class="chart-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.ecommercePlatformTimeline.chartTitle') }}</h3>
              <span>{{ $t('page.ecommercePlatformTimeline.chartSubtitle') }}</span>
            </div>
          </div>
          <div ref="chartRef" class="trend-chart"></div>
        </ElCard>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { Loading } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import type { EChartsOption } from '@/plugins/echarts'
  import { compactNumber, getCssVar, hexToRgba, isEnglishLocale } from '@/utils/ui'
  import { useChart } from '@/hooks/core/useChart'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    exportTimeText,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import {
    fetchPlatformTimeline,
    type PlatformCode,
    type PlatformTimelineOption,
    type PlatformTimelinePoint,
    type PlatformTimelineResponse,
    type PlatformTimelineSeries
  } from '@/api/ecommerce'

  import { usePermission } from '@/hooks/core/usePermission'

  defineOptions({ name: 'EcommercePlatformTimeline' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('ecommerce:platform-timeline:export'))

  const DIMENSION_KEYS = [
    'exposureUv',
    'detailUv',
    'salesAmount',
    'salesQty',
    'customerCount',
    'conversionRate'
  ] as const

  type DimensionKey = (typeof DIMENSION_KEYS)[number]
  type RowKind = 'current' | 'lastYear' | 'change'

  const PLATFORM_CODES: PlatformCode[] = ['vip', 'tmall', 'pdd', 'aikucun']

  /** 各平台提供同一维度的字段能力，不支持的维度不参与对比 */
  const SUPPORTED: Record<PlatformCode, DimensionKey[]> = {
    vip: [...DIMENSION_KEYS],
    tmall: [...DIMENSION_KEYS],
    pdd: ['detailUv', 'salesAmount', 'salesQty', 'customerCount', 'conversionRate'],
    aikucun: ['salesAmount', 'salesQty']
  }

  const CHART_COLORS = [
    '#409eff',
    '#67c23a',
    '#e6a23c',
    '#f56c6c',
    '#8e44ad',
    '#14b8a6',
    '#fb7185',
    '#3b82f6',
    '#f59e0b',
    '#10b981'
  ]

  /** 每次向前加载的天数，与后端日期索引快速路径上限一致 */
  const CHUNK_DAYS = 31
  /** 首屏在昨天右侧预留的未来天数，保证打开后仍能向右拖动并触发加载 */
  const INITIAL_FUTURE_DAYS = 7
  /** 右侧最多向前加载到今天之后的天数，避免无限生成空日期列 */
  const FUTURE_DAYS = 31
  /** 单个日期列宽，用于滚动位置补偿兜底 */
  const DATE_WIDTH = 76
  /** 趋势曲线默认展示的窗口天数，超出的历史通过选区条拖动查看 */
  const CHART_WINDOW_DAYS = 31
  /** 距离左边缘该像素内即预取更早数据 */
  const LOAD_TRIGGER_OFFSET = 900
  /** 距离右边缘该像素内即预取更新数据 */
  const RIGHT_TRIGGER_OFFSET = 300
  const EDGE_LOAD_DELAY = 40

  interface HeatCell {
    current: number
    lastYear: number
    change: number | null
    currentAlpha: number
    lastAlpha: number
  }

  interface HeatRow {
    key: string
    platform: PlatformCode
    seriesLabel: string
    kind: RowKind
    cells: Record<string, HeatCell>
    /** 月份模式下整行区间合计 */
    total: HeatCell
  }

  interface HeatColumn {
    date: string
  }

  interface SeriesMeta {
    key: string
    platform: PlatformCode
    shop: string
  }

  interface SeriesBucket {
    current: Map<string, PlatformTimelinePoint>
    lastYear: Map<string, PlatformTimelinePoint>
  }

  const dimension = ref<DimensionKey>('salesAmount')
  /** 选择月份后整月加载：一次性取完整月（含未来日期），关闭左右无限加载 */
  const selectedMonth = ref('')
  const platforms = ref<string[]>([])
  const shops = ref<string[]>([])
  const showLastYear = ref(true)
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
  const options = ref<PlatformTimelineOption[]>([])
  const data = ref<PlatformTimelineResponse | null>(null)

  const { exporting, exportExcel } = useAnalysisExport()
  const { chartRef, initChart, getChartInstance } = useChart()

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

  const platformOptions = computed(() =>
    PLATFORM_CODES.map((code) => ({ value: code, label: platformLabel(code) }))
  )

  const shopOptions = computed(() =>
    options.value.filter((item) => item.platform === 'vip' || item.platform === 'tmall')
  )

  const dimensionOptions = computed(() =>
    DIMENSION_KEYS.map((key) => ({
      key,
      label: t(`page.ecommercePlatformTimeline.dimension.${key}`)
    }))
  )

  const currentDimLabel = computed(() =>
    t(`page.ecommercePlatformTimeline.dimension.${dimension.value}`)
  )

  const seriesList = computed(() => data.value?.series ?? [])
  const heatColumns = computed<HeatColumn[]>(() =>
    (data.value?.dates ?? []).map((date) => ({ date }))
  )

  function platformLabel(platform: PlatformCode | string) {
    return t(`page.ecommercePlatformTimeline.platforms.${platform}`)
  }

  function shopDimensionLabel(platform: PlatformCode | string, shop: string) {
    if (platform === 'vip') {
      if (shop === 'main') return t('page.ecommercePlatformTimeline.vipMain')
      return t('page.ecommercePlatformTimeline.vipAll')
    }
    if (platform === 'tmall') return shop
    return t('page.ecommercePlatformTimeline.allShops')
  }

  function seriesLabel(platform: PlatformCode | string, shop: string) {
    return `${platformLabel(platform)} · ${shopDimensionLabel(platform, shop)}`
  }

  function seriesDisplayLabel(series: SeriesMeta) {
    return seriesLabel(series.platform, series.shop)
  }

  const isSupported = (platform: PlatformCode, dim: DimensionKey) =>
    SUPPORTED[platform]?.includes(dim) ?? false

  const hasData = computed(() => {
    const hasValue = (point?: PlatformTimelinePoint) =>
      !!point &&
      (Number(point.exposureUv) > 0 ||
        Number(point.detailUv) > 0 ||
        Number(point.salesAmount) > 0 ||
        Number(point.salesQty) > 0 ||
        Number(point.customerCount) > 0)
    return seriesList.value.some(
      (item) => item.current.some(hasValue) || item.lastYear.some(hasValue)
    )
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

  const zeroPoint = (statDate: string): PlatformTimelinePoint => ({
    statDate,
    exposureUv: 0,
    detailUv: 0,
    salesAmount: 0,
    salesQty: 0,
    customerCount: 0,
    conversionRate: 0
  })

  const changePct = (current: number, previous: number): number | null => {
    if (!Number(previous)) return null
    return ((Number(current) - Number(previous)) / Number(previous)) * 100
  }

  let loadedDates = new Set<string>()
  let seriesBuckets = new Map<string, SeriesBucket>()
  let seriesMeta = new Map<string, SeriesMeta>()
  let metaOrder: string[] = []
  let baseResponse: PlatformTimelineResponse | null = null
  let timelineVersion = 0

  const resetTimelineState = () => {
    timelineVersion++
    loadedDates = new Set<string>()
    seriesBuckets = new Map<string, SeriesBucket>()
    seriesMeta = new Map<string, SeriesMeta>()
    metaOrder = []
    baseResponse = null
    olderExhausted.value = false
    olderError.value = false
    newerExhausted.value = false
    newerError.value = false
  }

  const ingest = (response: PlatformTimelineResponse) => {
    const dates = response.dates ?? []
    dates.forEach((date) => loadedDates.add(date))
    for (const item of response.series ?? []) {
      if (!seriesMeta.has(item.key)) {
        seriesMeta.set(item.key, {
          key: item.key,
          platform: item.platform,
          shop: item.shop
        })
        metaOrder.push(item.key)
      }
      let bucket = seriesBuckets.get(item.key)
      if (!bucket) {
        bucket = { current: new Map(), lastYear: new Map() }
        seriesBuckets.set(item.key, bucket)
      }
      dates.forEach((date, index) => {
        const currentPoint = item.current[index]
        if (currentPoint) bucket!.current.set(date, currentPoint)
        const lastPoint = item.lastYear[index]
        if (lastPoint) bucket!.lastYear.set(date, lastPoint)
      })
    }
  }

  const rebuildResponse = () => {
    const dates = Array.from(loadedDates).sort()
    const series: PlatformTimelineSeries[] = metaOrder.map((key) => {
      const meta = seriesMeta.get(key)!
      const bucket = seriesBuckets.get(key)!
      return {
        ...meta,
        current: dates.map((date) => bucket.current.get(date) ?? zeroPoint(date)),
        lastYear: dates.map((date) => bucket.lastYear.get(date) ?? zeroPoint(shiftYearBack(date)))
      }
    })
    const startDate = dates[0] ?? null
    const endDate = dates[dates.length - 1] ?? null
    data.value = {
      ...(baseResponse as PlatformTimelineResponse),
      startDate,
      endDate,
      lastYearStartDate: startDate ? shiftYearBack(startDate) : null,
      lastYearEndDate: endDate ? shiftYearBack(endDate) : null,
      earliestDate: earliestDate.value,
      days: dates.length,
      dates,
      series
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

  /**
   * 默认落点停到昨天：今天及更晚日期（各平台数据末端不一）的列保留在右侧，
   * 但不作为初始可见列，昨天的列正好贴在最右边。
   */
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
      const response = await fetchPlatformTimeline({
        startDate,
        endDate,
        platforms: platforms.value,
        shops: shops.value
      })
      baseResponse = response
      options.value = response.options ?? []
      if (response.earliestDate) earliestDate.value = response.earliestDate
      ingest(response)
      rebuildResponse()
      await nextTick()
      bindScroll()
      scrollHeatToLatest()
      renderChart()
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) {
        forbidden.value = true
      } else {
        errorText.value = e?.message || t('page.ecommercePlatformTimeline.loadFailed')
      }
    } finally {
      loading.value = false
    }
  }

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
      const response = await fetchPlatformTimeline({
        startDate,
        endDate,
        platforms: platforms.value,
        shops: shops.value
      })
      if (version !== timelineVersion) return
      if (response.earliestDate) earliestDate.value = response.earliestDate
      const addedDates = (response.dates ?? []).filter((date) => !loadedDates.has(date))
      if (!addedDates.length) {
        olderExhausted.value = true
        return
      }
      const anchor = getHeatScrollEl()
      const beforeScroll = anchor?.scrollLeft ?? 0
      const beforeWidth = anchor?.scrollWidth ?? 0
      ingest(response)
      rebuildResponse()
      await nextTick()
      bindScroll()
      renderChart()
      restoreScrollAnchor(beforeScroll, beforeWidth, addedDates.length * DATE_WIDTH)
    } catch (e: any) {
      if (version === timelineVersion) {
        olderError.value = true
        ElMessage.warning(e?.message || t('page.ecommercePlatformTimeline.loadOlderFailed'))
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
      const response = await fetchPlatformTimeline({
        startDate,
        endDate,
        platforms: platforms.value,
        shops: shops.value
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
      rebuildResponse()
      await nextTick()
      bindScroll()
      renderChart()
      restoreAppendAnchor(beforeScroll)
    } catch (e: any) {
      if (version === timelineVersion) {
        newerError.value = true
        ElMessage.warning(e?.message || t('page.ecommercePlatformTimeline.loadNewerFailed'))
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
    if (!target) return
    scheduleChartSync()
    if (isPinning() || isAnchoring()) return
    handleEdgeScroll(target)
  }

  const onHeatScroll = (event: Event) => {
    const target = event.target as HTMLElement | null
    if (!target || !target.classList?.contains('el-scrollbar__wrap')) return
    scheduleChartSync()
    if (isPinning() || isAnchoring()) return
    handleEdgeScroll(target)
  }

  const onPlatformChange = () => {
    const allowed = new Set(
      shopOptions.value
        .filter((item) => !platforms.value.length || platforms.value.includes(item.platform))
        .map((item) => item.key)
    )
    shops.value = shops.value.filter((key) => allowed.has(key))
    load()
  }

  const onReset = () => {
    dimension.value = 'salesAmount'
    selectedMonth.value = ''
    platforms.value = []
    shops.value = []
    showLastYear.value = true
    load()
  }

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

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

  const metricText = (dim: DimensionKey, value?: number | null) => {
    if (dim === 'salesAmount') return `¥${amountText(value)}`
    if (dim === 'conversionRate') return `${percentText(value)}%`
    return numberText(value)
  }

  const heatFormat = (dim: DimensionKey, value: number) => {
    if (dim === 'salesAmount') return salesAmountText(value)
    if (dim === 'conversionRate') return `${percentText(value)}%`
    return compactNumber(value)
  }

  const heatValueText = (cell: HeatCell | undefined, key: RowKind) => {
    if (!cell) return '–'
    const value = key === 'lastYear' ? cell.lastYear : cell.current
    if (!value) return '–'
    return heatFormat(dimension.value, value)
  }

  const heatChangeText = (cell?: HeatCell) => {
    if (!cell || cell.change === null) return '--'
    return `${cell.change > 0 ? '+' : ''}${cell.change.toFixed(1)}%`
  }

  const deltaClass = (value?: number | null) => {
    if (value === null || value === undefined || Number(value) === 0) return 'flat'
    return Number(value) > 0 ? 'up' : 'down'
  }

  const periodLabel = (kind: RowKind) => t(`page.ecommercePlatformTimeline.period.${kind}`)

  /** 隐藏去年同期时，对比百分比没有比较基准，一并关闭，每个平台只保留本期 */
  const visibleKinds = computed<RowKind[]>(() =>
    showLastYear.value ? ['current', 'lastYear', 'change'] : ['current']
  )

  /** 区间合计：累加各日原始量，转化率按合计客户数/商详UV 重算 */
  const totalPoint = (points: PlatformTimelinePoint[]): PlatformTimelinePoint => {
    const acc = { exposureUv: 0, detailUv: 0, salesAmount: 0, salesQty: 0, customerCount: 0 }
    points.forEach((point) => {
      acc.exposureUv += Number(point.exposureUv ?? 0)
      acc.detailUv += Number(point.detailUv ?? 0)
      acc.salesAmount += Number(point.salesAmount ?? 0)
      acc.salesQty += Number(point.salesQty ?? 0)
      acc.customerCount += Number(point.customerCount ?? 0)
    })
    return {
      statDate: '',
      ...acc,
      conversionRate: acc.detailUv > 0 ? (acc.customerCount / acc.detailUv) * 100 : 0
    }
  }

  const heatData = computed(() => {
    const dim = dimension.value
    const dateList = data.value?.dates ?? []
    const items = seriesList.value.filter((item) => isSupported(item.platform, dim))
    const field = (point: PlatformTimelinePoint | undefined) => Number(point?.[dim] ?? 0)

    const rows: HeatRow[] = []
    let max = 0
    items.forEach((item) => {
      const cells: Record<string, HeatCell> = {}
      dateList.forEach((date, index) => {
        const current = field(item.current[index])
        const lastYear = field(item.lastYear[index])
        max = Math.max(max, current, showLastYear.value ? lastYear : 0)
        cells[date] = {
          current,
          lastYear,
          change: changePct(current, lastYear),
          currentAlpha: 0,
          lastAlpha: 0
        }
      })
      const totalCurrent = field(totalPoint(item.current))
      const totalLastYear = field(totalPoint(item.lastYear))
      const total: HeatCell = {
        current: totalCurrent,
        lastYear: totalLastYear,
        change: changePct(totalCurrent, totalLastYear),
        currentAlpha: 0,
        lastAlpha: 0
      }
      visibleKinds.value.forEach((kind) => {
        rows.push({
          key: `${item.key}|${kind}`,
          platform: item.platform,
          seriesLabel: seriesDisplayLabel(item),
          kind,
          cells,
          total
        })
      })
    })
    rows.forEach((row) => {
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

  const heatTitle = (row: HeatRow, col: HeatColumn) => {
    const cell = row.cells[col.date]
    if (!cell) return `${col.date} · ${row.seriesLabel}`
    const change =
      cell.change === null ? '--' : `${cell.change > 0 ? '+' : ''}${cell.change.toFixed(1)}%`
    const lines = [
      t('page.ecommercePlatformTimeline.heatTitle', {
        date: col.date,
        series: row.seriesLabel,
        period: periodLabel(row.kind)
      }),
      t('page.ecommercePlatformTimeline.heatCurrent', {
        value: metricText(dimension.value, cell.current)
      })
    ]
    if (showLastYear.value) {
      lines.push(
        t('page.ecommercePlatformTimeline.heatLastYear', {
          date: shiftYearBack(col.date),
          value: metricText(dimension.value, cell.lastYear)
        }),
        t('page.ecommercePlatformTimeline.heatChange', { value: change })
      )
    }
    return lines.join('\n')
  }

  const heatSpanMethod = ({ rowIndex, columnIndex }: { rowIndex: number; columnIndex: number }) => {
    if (columnIndex > 1) return
    const size = visibleKinds.value.length
    if (rowIndex % size === 0) return { rowspan: size, colspan: 1 }
    return { rowspan: 0, colspan: 0 }
  }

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

  /** 表格左侧固定列宽：平台 118 + 店铺 210 + 口径 82 */
  const FIXED_LEFT_WIDTH = 410
  /** 整月合计固定列宽，月份模式下遮挡右侧视口的同宽区域 */
  const FIXED_RIGHT_WIDTH = 96

  const clampIndex = (value: number, last: number) => Math.min(last, Math.max(0, value))

  /** 表格当前可视日期窗口：横向滚动位置换算成日期列下标，与曲线选区保持同屏 */
  const tableWindow = () => {
    const dates = data.value?.dates ?? []
    if (!dates.length) return null
    const wrap = getHeatScrollEl()
    if (!wrap) {
      return {
        startDate: dates[0],
        endDate: dates[Math.min(dates.length - 1, CHART_WINDOW_DAYS - 1)]
      }
    }
    const startIndex = clampIndex(Math.round(wrap.scrollLeft / DATE_WIDTH), dates.length - 1)
    const fixedRight = monthMode.value ? FIXED_RIGHT_WIDTH : 0
    const visibleCount = Math.max(
      1,
      Math.floor((wrap.clientWidth - FIXED_LEFT_WIDTH - fixedRight) / DATE_WIDTH)
    )
    const endIndex = clampIndex(startIndex + visibleCount - 1, dates.length - 1)
    return { startDate: dates[startIndex], endDate: dates[endIndex] }
  }

  /** 表格滚到图表选区，或图表跟随表格时，短时间内忽略反向事件，避免互相触发 */
  let chartSyncingUntil = 0
  let tableSyncingUntil = 0

  const applyChartWindow = (window: { startDate: string; endDate: string } | null) => {
    const instance = getChartInstance()
    const dates = data.value?.dates ?? []
    if (!instance || !dates.length || !window) return
    const lastIndex = dates.length - 1
    const startIndex = dates.indexOf(window.startDate)
    const endIndex = dates.indexOf(window.endDate)
    if (startIndex < 0 || endIndex < 0 || endIndex <= startIndex) return
    chartSyncingUntil = performance.now() + 200
    instance.dispatchAction({
      type: 'dataZoom',
      start: (startIndex / lastIndex) * 100,
      end: (endIndex / lastIndex) * 100
    })
  }

  const syncChartToTable = () => {
    if (performance.now() < tableSyncingUntil) return
    applyChartWindow(tableWindow())
  }

  const syncTableToChart = (window: { startDate: string; endDate: string } | null) => {
    const wrap = getHeatScrollEl()
    const dates = data.value?.dates ?? []
    if (!wrap || !dates.length || !window) return
    const startIndex = dates.indexOf(window.startDate)
    if (startIndex < 0) return
    tableSyncingUntil = performance.now() + 200
    const maxScroll = Math.max(0, wrap.scrollWidth - wrap.clientWidth)
    wrap.scrollLeft = Math.min(maxScroll, startIndex * DATE_WIDTH)
  }

  /** 用户拖动曲线选区后反向同步表格横向滚动 */
  const handleChartZoom = () => {
    if (performance.now() < chartSyncingUntil) return
    const instance = getChartInstance()
    const dates = data.value?.dates ?? []
    if (!instance || !dates.length) return
    const option = instance.getOption() as { dataZoom?: Array<{ start?: number; end?: number }> }
    const zoom = Array.isArray(option.dataZoom) ? option.dataZoom[0] : undefined
    if (!zoom || typeof zoom.start !== 'number' || typeof zoom.end !== 'number') return
    const lastIndex = dates.length - 1
    const startIndex = clampIndex(Math.round((zoom.start / 100) * lastIndex), lastIndex)
    const endIndex = clampIndex(Math.round((zoom.end / 100) * lastIndex), lastIndex)
    if (endIndex <= startIndex) return
    syncTableToChart({ startDate: dates[startIndex], endDate: dates[endIndex] })
  }

  let chartZoomBoundChart: object | null = null

  const bindChartZoom = () => {
    const instance = getChartInstance()
    if (!instance || instance === chartZoomBoundChart) return
    chartZoomBoundChart = instance
    instance.on('dataZoom', handleChartZoom)
  }

  /** 图表延迟初始化后补绑事件，并让选区与当前表格窗口对齐 */
  const onChartVisible = () => {
    bindChartZoom()
    window.setTimeout(() => {
      syncChartToTable()
      bindChartZoom()
    }, 0)
  }

  let chartSyncFrame = 0

  const scheduleChartSync = () => {
    if (chartSyncFrame) return
    chartSyncFrame = requestAnimationFrame(() => {
      chartSyncFrame = 0
      syncChartToTable()
    })
  }

  const buildChartOption = (): EChartsOption => {
    const dates = data.value?.dates ?? []
    const dim = dimension.value
    const text = getCssVar('--art-gray-600') || '#7987a1'
    const split = getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
    const items = seriesList.value.filter((item) => isSupported(item.platform, dim))
    const field = (point: PlatformTimelinePoint | undefined) => Number(point?.[dim] ?? 0)
    /** 本期实线 + 去年同期虚线（同色低透明度），两条曲线同图对比 */
    const seriesData: Array<Record<string, unknown>> = []
    items.forEach((item, index) => {
      const color = CHART_COLORS[index % CHART_COLORS.length]
      seriesData.push({
        name: seriesDisplayLabel(item),
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { width: 2, color },
        itemStyle: { color },
        emphasis: { focus: 'series' },
        data: dates.map((_, i) => field(item.current[i]))
      })
      if (showLastYear.value) {
        seriesData.push({
          name: `${seriesDisplayLabel(item)} · ${t('page.ecommercePlatformTimeline.chartLastYear')}`,
          type: 'line',
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, type: 'dashed', color, opacity: 0.5 },
          itemStyle: { color, opacity: 0.5 },
          emphasis: { focus: 'series' },
          data: dates.map((_, i) => field(item.lastYear[i]))
        })
      }
    })
    const showPercent = dim === 'conversionRate'
    const zoomWindow = tableWindow()
    const primary = heatPrimary()

    return {
      animationDuration: 500,
      grid: { top: 48, right: 24, bottom: 58, left: 68 },
      legend: {
        top: 4,
        type: 'scroll',
        itemWidth: 12,
        itemHeight: 10,
        textStyle: { color: text, fontSize: 11 }
      },
      dataZoom: [
        {
          type: 'inside',
          xAxisIndex: 0,
          startValue: zoomWindow?.startDate,
          endValue: zoomWindow?.endDate,
          minValueSpan: 6,
          zoomOnMouseWheel: false,
          moveOnMouseMove: true,
          moveOnMouseWheel: false
        },
        {
          type: 'slider',
          xAxisIndex: 0,
          height: 18,
          bottom: 8,
          left: 68,
          right: 24,
          startValue: zoomWindow?.startDate,
          endValue: zoomWindow?.endDate,
          minValueSpan: 6,
          showDetail: false,
          brushSelect: false,
          borderColor: 'transparent',
          backgroundColor: hexToRgba(primary, 0.04).rgba,
          fillerColor: hexToRgba(primary, 0.14).rgba,
          handleStyle: { color: '#ffffff', borderColor: primary, borderWidth: 1 },
          moveHandleStyle: { color: primary },
          dataBackground: {
            lineStyle: { color: text, opacity: 0.35 },
            areaStyle: { color: hexToRgba(primary, 0.08).rgba }
          },
          selectedDataBackground: {
            lineStyle: { color: primary, opacity: 0.6 },
            areaStyle: { color: hexToRgba(primary, 0.16).rgba }
          }
        }
      ],
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        borderColor: split,
        borderWidth: 1,
        padding: [8, 12],
        textStyle: { color: getCssVar('--art-gray-800') || '#333', fontSize: 12 },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const index = (list[0] as { dataIndex?: number } | undefined)?.dataIndex
          const date = index === undefined ? undefined : dates[index]
          if (!date) return ''
          const lines = list.map(
            (item) =>
              `${item.marker}${item.seriesName}：${metricText(dim, Number(item.value ?? 0))}`
          )
          return [`<div style="font-weight:600;margin-bottom:4px">${date}</div>`, ...lines].join(
            '<br/>'
          )
        }
      },
      xAxis: {
        type: 'category',
        data: dates,
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: {
          color: text,
          fontSize: 11,
          formatter: (value: string) => value.slice(5)
        }
      },
      yAxis: {
        type: 'value',
        name: currentDimLabel.value,
        nameTextStyle: { color: text, fontSize: 11 },
        splitLine: { lineStyle: { color: split, type: 'dashed' } },
        axisLabel: {
          color: text,
          fontSize: 11,
          formatter: (value: number) => (showPercent ? `${value}%` : compactNumber(value))
        }
      },
      series: seriesData
    }
  }

  const renderChart = () => {
    if (!data.value) return
    initChart(buildChartOption())
    bindChartZoom()
  }

  const buildExportSheets = (): AnalysisSheet[] => {
    const result = data.value
    if (!result) return []
    const itemLabel = (item: PlatformTimelineSeries) => shopDimensionLabel(item.platform, item.shop)
    const detailRows = (key: 'current' | 'lastYear') =>
      result.series.flatMap((item) =>
        item[key].map((point) => [
          point.statDate,
          platformLabel(item.platform),
          itemLabel(item),
          analysisNumber(point.exposureUv, 0),
          analysisNumber(point.detailUv, 0),
          analysisNumber(point.salesAmount),
          analysisNumber(point.salesQty, 0),
          analysisNumber(point.customerCount, 0),
          analysisNumber(point.conversionRate)
        ])
      )
    const detailHeader = [
      t('page.ecommercePlatformTimeline.colDate'),
      t('page.ecommercePlatformTimeline.colPlatform'),
      t('page.ecommercePlatformTimeline.colShop'),
      t('page.ecommercePlatformTimeline.colExposureUv'),
      t('page.ecommercePlatformTimeline.colDetailUv'),
      t('page.ecommercePlatformTimeline.colSalesAmount'),
      t('page.ecommercePlatformTimeline.colSalesQty'),
      t('page.ecommercePlatformTimeline.colCustomerCount'),
      t('page.ecommercePlatformTimeline.colConversionRate')
    ]
    const detailFormats = {
      3: ANALYSIS_FORMATS.integer,
      4: ANALYSIS_FORMATS.integer,
      5: ANALYSIS_FORMATS.amount,
      6: ANALYSIS_FORMATS.integer,
      7: ANALYSIS_FORMATS.integer,
      8: ANALYSIS_FORMATS.percent
    }
    return [
      {
        name: t('page.ecommercePlatformTimeline.exportOverview'),
        rows: [
          [t('page.ecommercePlatformTimeline.exportPrefix')],
          [t('page.ecommercePlatformTimeline.exportTime'), exportTimeText()],
          [
            t('page.ecommercePlatformTimeline.exportRange'),
            `${result.startDate ?? '-'} ~ ${result.endDate ?? '-'}`
          ],
          ...(showLastYear.value
            ? [
                [
                  t('page.ecommercePlatformTimeline.exportLastRange'),
                  `${result.lastYearStartDate ?? '-'} ~ ${result.lastYearEndDate ?? '-'}`
                ]
              ]
            : []),
          [
            t('page.ecommercePlatformTimeline.exportPlatforms'),
            platforms.value.map((code) => platformLabel(code)).join('、') ||
              platformOptions.value.map((item) => item.label).join('、')
          ],
          [
            t('page.ecommercePlatformTimeline.exportShops'),
            result.series.map((item) => itemLabel(item)).join('、') ||
              t('page.ecommercePlatformTimeline.selectShops')
          ],
          [t('page.ecommercePlatformTimeline.exportDimension'), currentDimLabel.value]
        ]
      },
      {
        name: t('page.ecommercePlatformTimeline.exportCurrent'),
        rows: [detailHeader, ...detailRows('current')],
        formats: detailFormats
      },
      ...(showLastYear.value
        ? [
            {
              name: t('page.ecommercePlatformTimeline.exportLastYear'),
              rows: [detailHeader, ...detailRows('lastYear')],
              formats: detailFormats
            }
          ]
        : [])
    ]
  }

  const onExport = () => {
    const result = data.value
    if (!result) return
    exportExcel(
      `${t('page.ecommercePlatformTimeline.exportPrefix')}_${result.startDate ?? 'unknown'}_${
        result.endDate ?? 'unknown'
      }`,
      buildExportSheets
    )
  }

  watch(dimension, async () => {
    const before = getHeatScrollEl()?.scrollLeft ?? 0
    await nextTick()
    renderChart()
    window.setTimeout(() => {
      const wrap = getHeatScrollEl()
      if (!wrap) return
      anchorUntil = performance.now() + 200
      wrap.scrollLeft = before
      syncChartToTable()
    }, 30)
  })

  /** 隐藏去年同期时曲线同步去掉虚线，切回时重新叠加 */
  watch(showLastYear, async () => {
    const before = getHeatScrollEl()?.scrollLeft ?? 0
    await nextTick()
    renderChart()
    window.setTimeout(() => {
      const wrap = getHeatScrollEl()
      if (!wrap) return
      anchorUntil = performance.now() + 200
      wrap.scrollLeft = before
      syncChartToTable()
    }, 30)
  })

  onMounted(() => {
    load()
    // 图表延迟到进入视口才初始化，初始化完成后补绑选区监听
    chartRef.value?.addEventListener('chartVisible', onChartVisible)
    // 兜底轮询：滚动容器被表格重建、或滚动事件丢失时仍能继续无感加载
    edgeMonitor = window.setInterval(() => {
      if (!data.value || !heatWrapRef.value?.isConnected) return
      bindScroll()
      maybeLoadOlder()
    }, 300)
  })

  onBeforeUnmount(() => {
    chartRef.value?.removeEventListener('chartVisible', onChartVisible)
    if (edgeTimer) window.clearTimeout(edgeTimer)
    if (newerTimer) window.clearTimeout(newerTimer)
    if (edgeMonitor) window.clearInterval(edgeMonitor)
    if (chartSyncFrame) cancelAnimationFrame(chartSyncFrame)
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
    left: 358px;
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

  .platform-name {
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .series-name {
    color: var(--art-gray-700);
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

  .chart-card {
    min-width: 0;
  }

  .trend-chart {
    width: 100%;
    height: 380px;
    margin-top: 8px;
  }
</style>
