<!-- 首页 / 唯品会看板：主仓（含线下款）维度销售看板 -->
<template>
  <div class="vip-board-page">
    <div v-loading="loading" class="board-body">
      <div v-if="!loading && forbidden" class="art-card-sm empty-card">
        {{ $t('page.dashboardConsole.vipForbidden') }}
      </div>
      <div v-else-if="!loading && !hasData" class="art-card-sm empty-card">
        {{ $t('page.dashboardConsole.vipEmpty') }}
      </div>
      <template v-else>
        <section class="art-card-sm board-head" aria-labelledby="vip-board-title">
          <div class="board-head-main">
            <div class="board-title-row">
              <h2 id="vip-board-title">{{ $t('page.dashboardConsole.board.title') }}</h2>
              <ElTag size="small" effect="plain" type="info">
                {{ $t('page.dashboardConsole.board.scope') }}
              </ElTag>
            </div>
            <p class="board-meta">
              <span v-if="overview?.statDate">
                {{ $t('page.dashboardConsole.dataDate', { date: overview.statDate }) }}
              </span>
              <span v-if="overview?.importedAt">
                {{
                  $t('page.dashboardConsole.lastImported', {
                    time: formatDateTime(overview.importedAt)
                  })
                }}
              </span>
            </p>
          </div>
          <RouterLink to="/compass/sales" class="detail-link">
            <ElButton link type="primary">{{ $t('page.dashboardConsole.viewMsnDetail') }}</ElButton>
          </RouterLink>
        </section>

        <div v-if="main" class="kpi-row">
          <article
            v-for="kpi in kpiCards"
            :key="kpi.key"
            class="art-card-sm kpi-card"
            :class="{ 'is-primary': kpi.key === 'salesAmount' }"
          >
            <header class="kpi-head">
              <span class="kpi-label">{{ kpi.label }}</span>
              <span class="kpi-chip" :class="changeClass(kpi.change)">
                {{
                  $t('page.dashboardConsole.board.dayOverDay', {
                    value: changeText(kpi.change)
                  })
                }}
              </span>
            </header>
            <div class="kpi-value-row">
              <strong class="kpi-value">{{ kpi.value }}</strong>
            </div>
            <div class="kpi-spark-wrap" @mouseleave="clearSparkHover">
              <svg
                class="kpi-spark"
                viewBox="0 0 240 56"
                preserveAspectRatio="none"
                aria-hidden="true"
                @mousemove="onSparkMove($event, kpi)"
              >
                <defs>
                  <linearGradient :id="`spark-grad-${kpi.key}`" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      :style="{ stopColor: 'var(--el-color-primary)', stopOpacity: 0.28 }"
                    />
                    <stop
                      offset="100%"
                      :style="{ stopColor: 'var(--el-color-primary)', stopOpacity: 0.02 }"
                    />
                  </linearGradient>
                </defs>
                <path
                  v-if="kpi.area"
                  :d="kpi.area"
                  :fill="`url(#spark-grad-${kpi.key})`"
                />
                <polyline
                  v-if="kpi.line"
                  :points="kpi.line"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  vector-effect="non-scaling-stroke"
                />
                <line
                  v-if="kpi.active"
                  class="spark-guide"
                  :x1="kpi.active.x"
                  :x2="kpi.active.x"
                  y1="4"
                  y2="52"
                />
              </svg>
              <template v-if="kpi.active">
                <i class="spark-dot" :style="sparkDotStyle(kpi)"></i>
                <div class="spark-tip" :style="sparkTipStyle(kpi)">
                  <span class="spark-tip-date">{{ kpi.active.date }}</span>
                  <strong class="spark-tip-value">
                    {{ kpi.label }}：{{ formatSparkValue(kpi.key, kpi.active.value) }}
                  </strong>
                </div>
              </template>
            </div>
          </article>
        </div>

        <div class="board-row">
          <section class="art-card-sm board-card monthly-card" aria-labelledby="monthly-title">
            <header class="card-head">
              <div>
                <h3 id="monthly-title">{{ $t('page.dashboardConsole.board.monthlyTitle') }}</h3>
                <p>
                  {{
                    $t('page.dashboardConsole.board.monthlySub', {
                      scope: $t('page.dashboardConsole.board.scope'),
                      year: latestYear
                    })
                  }}
                </p>
              </div>
              <div class="card-tools">
                <span class="card-note">{{ $t('page.dashboardConsole.unitYuan') }}</span>
                <div
                  class="mode-switch"
                  role="tablist"
                  :aria-label="$t('page.dashboardConsole.board.monthlyTitle')"
                >
                  <button
                    type="button"
                    role="tab"
                    class="mode-btn"
                    :class="{ 'is-active': monthlyMode === 'trend' }"
                    :aria-selected="monthlyMode === 'trend'"
                    @click="monthlyMode = 'trend'"
                  >
                    {{ $t('page.dashboardConsole.board.modeTrend') }}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    class="mode-btn"
                    :class="{ 'is-active': monthlyMode === 'cumulative' }"
                    :aria-selected="monthlyMode === 'cumulative'"
                    @click="monthlyMode = 'cumulative'"
                  >
                    {{ $t('page.dashboardConsole.board.modeCumulative') }}
                  </button>
                </div>
              </div>
            </header>
            <div
              v-if="monthlySales.length"
              ref="monthlyChartRef"
              class="monthly-chart"
              role="img"
              :aria-label="$t('page.dashboardConsole.board.monthlyTitle')"
            ></div>
            <div v-else class="board-empty">{{ $t('page.dashboardConsole.vipEmpty') }}</div>
          </section>

          <section
            class="art-card-sm board-card performance-card"
            aria-labelledby="performance-title"
          >
            <header class="card-head">
              <div>
                <h3 id="performance-title">
                  {{ $t('page.dashboardConsole.board.performanceTitle') }}
                </h3>
                <p>
                  {{
                    $t('page.dashboardConsole.board.performanceSub', {
                      scope: $t('page.dashboardConsole.board.scope'),
                      month: performance?.month || overview?.statDate?.slice(0, 7) || '-'
                    })
                  }}
                </p>
              </div>
            </header>

            <div
              v-if="performance && performance.targetAmount && performance.targetAmount > 0"
              class="performance-body"
            >
              <div
                class="performance-gauge"
                role="progressbar"
                :aria-valuenow="ringPercent"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-label="$t('page.dashboardConsole.board.performanceTitle')"
              >
                <svg viewBox="0 0 200 112" aria-hidden="true">
                  <path
                    class="performance-gauge__track"
                    d="M 18 100 A 82 82 0 0 1 182 100"
                    pathLength="100"
                  />
                  <path
                    class="performance-gauge__fill"
                    d="M 18 100 A 82 82 0 0 1 182 100"
                    pathLength="100"
                    :style="{ strokeDashoffset: ringDashOffset }"
                  />
                </svg>
                <div class="performance-gauge__value">
                  <strong>{{ completionText }}</strong>
                  <span>{{ $t('page.dashboardConsole.board.completion') }}</span>
                </div>
              </div>
              <div class="performance-detail">
                <div class="performance-metrics">
                  <div class="metric-tile">
                    <span>{{ $t('page.dashboardConsole.board.actualSales') }}</span>
                    <strong>¥{{ amountText(performance.actualAmount) }}</strong>
                  </div>
                  <div class="metric-tile">
                    <span>{{ $t('page.dashboardConsole.board.targetSales') }}</span>
                    <strong>¥{{ amountText(performance.targetAmount) }}</strong>
                  </div>
                </div>
                <div class="performance-progress">
                  <div class="progress-head">
                    <span>{{ $t('page.dashboardConsole.board.monthProgress') }}</span>
                    <strong>
                      {{
                        $t('page.dashboardConsole.board.monthProgressValue', {
                          day: performance.elapsedDays,
                          total: performance.daysInMonth
                        })
                      }}
                    </strong>
                  </div>
                  <div class="progress-track">
                    <i :style="{ width: monthProgressWidth }"></i>
                  </div>
                </div>
                <div class="performance-gap">
                  <span>{{ performanceGapLabel }}</span>
                  <strong :class="{ 'is-over': performanceGap >= 0 }">
                    {{ performanceGapText }}
                  </strong>
                </div>
              </div>
            </div>
            <div v-else class="board-empty">{{ $t('page.dashboardConsole.board.noTarget') }}</div>
          </section>
        </div>

        <div class="bottom-row">
          <section class="art-card-sm board-card ranking-card" aria-labelledby="ranking-title">
            <header class="card-head">
              <div>
                <h3 id="ranking-title">{{ $t('page.dashboardConsole.board.rankingTitle') }}</h3>
                <p>
                  {{
                    $t('page.dashboardConsole.board.rankingSub', {
                      scope: $t('page.dashboardConsole.board.scope'),
                      start: rankingStart,
                      end: overview?.statDate || '-'
                    })
                  }}
                </p>
              </div>
              <span class="card-note">{{ $t('page.dashboardConsole.unitYuan') }}</span>
            </header>

            <ol v-if="ranking.length" class="ranking-list">
              <li v-for="(item, index) in ranking" :key="item.msn" class="ranking-item">
                <span class="ranking-no" :class="{ 'is-top': index < 3 }">{{ index + 1 }}</span>
                <CompressedImage
                  v-if="item.imageUrl"
                  class="ranking-thumb"
                  :src="item.imageUrl"
                  :width="40"
                  :height="50"
                  fit="cover"
                  :preview-src-list="rankingPreviewUrls"
                  :initial-index="rankingPreviewIndex(item.msn)"
                />
                <span v-else class="ranking-thumb ranking-thumb--placeholder" aria-hidden="true">
                  {{ item.msn.slice(0, 2) }}
                </span>
                <component
                  :is="vipDetailUrl(item) ? 'a' : 'div'"
                  class="ranking-info"
                  :class="{ 'is-link': !!vipDetailUrl(item) }"
                  v-bind="
                    vipDetailUrl(item)
                      ? {
                          href: vipDetailUrl(item),
                          target: '_blank',
                          rel: 'noopener noreferrer'
                        }
                      : {}
                  "
                  :title="
                    vipDetailUrl(item) ? $t('page.dashboardConsole.board.openInVip') : undefined
                  "
                >
                  <span class="ranking-name" :title="item.productName || item.msn">
                    {{ item.productName || item.msn }}
                  </span>
                  <span class="ranking-meta">
                    <span>{{ item.msn }}</span>
                    <span v-if="item.osn">
                      {{ $t('page.dashboardConsole.board.osnValue', { osn: item.osn }) }}
                    </span>
                    <span v-if="item.categoryName" class="ranking-cat">
                      {{ item.categoryName }}
                    </span>
                  </span>
                </component>
                <div
                  class="ranking-status"
                  :title="$t('page.dashboardConsole.board.vipStatus')"
                >
                  <ElTag :type="vipStatusTag(item.vipStatus).type" effect="light" size="small">
                    {{ vipStatusTag(item.vipStatus).label }}
                  </ElTag>
                </div>
                <div
                  class="ranking-share"
                  :title="
                    $t('page.dashboardConsole.board.shareOfRange', {
                      percent: percentText(item.salesAmountShare, 1)
                    })
                  "
                >
                  <span class="ranking-share-value">
                    {{ percentText(item.salesAmountShare, 1) }}%
                  </span>
                  <span class="ranking-share-bar">
                    <i :style="{ width: shareBarWidth(item.salesAmountShare) }"></i>
                  </span>
                </div>
                <div class="ranking-num">
                  <strong>¥{{ amountText(item.salesAmount) }}</strong>
                  <span>
                    {{
                      $t('page.dashboardConsole.board.qtyValue', {
                        qty: numberText(item.salesQty)
                      })
                    }}
                  </span>
                </div>
              </li>
            </ol>
            <div v-else class="board-empty">
              {{ $t('page.dashboardConsole.board.rankingEmpty') }}
            </div>
          </section>

          <section class="art-card-sm board-card share-card" aria-labelledby="warehouse-share-title">
            <header class="card-head">
              <div>
                <h3 id="warehouse-share-title">
                  {{ $t('page.dashboardConsole.board.warehouseShareTitle') }}
                </h3>
                <p>{{ $t('page.dashboardConsole.board.warehouseShareSub') }}</p>
              </div>
              <span class="card-note">{{ $t('page.dashboardConsole.unitYuan') }}</span>
            </header>

            <div v-if="warehouseShareItems.length" ref="shareBodyRef" class="share-body">
              <div
                class="share-chart-wrap"
                :style="{ width: `${shareDonutSize}px`, height: `${shareDonutSize}px` }"
              >
                <div
                  ref="shareChartRef"
                  class="share-chart"
                  role="img"
                  :aria-label="$t('page.dashboardConsole.board.warehouseShareTitle')"
                ></div>
                <div class="share-center">
                  <span>{{ $t('page.dashboardConsole.board.warehouseShareTotal') }}</span>
                  <strong :title="`¥${amountText(warehouseShareTotal)}`">
                    ¥{{ compactNumber(warehouseShareTotal) }}
                  </strong>
                </div>
              </div>
              <ul class="share-legend">
                <li v-for="item in warehouseShareItems" :key="item.name" class="share-legend-item">
                  <i class="share-dot" :style="{ backgroundColor: item.color }"></i>
                  <span class="share-name" :title="item.displayName">{{ item.displayName }}</span>
                  <strong class="share-percent">{{ percentText(item.share, 1) }}%</strong>
                  <span class="share-amount" :title="`¥${amountText(item.amount)}`">
                    ¥{{ compactNumber(item.amount) }}
                  </span>
                </li>
              </ul>
            </div>
            <div v-else class="board-empty">
              {{ $t('page.dashboardConsole.board.warehouseShareEmpty') }}
            </div>
          </section>
        </div>
      </template>
    </div>
  </div>
</template>
<script setup lang="ts">
  import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { graphic, type EChartsOption } from '@/plugins/echarts'
  import { getCssVar, hexToRgba } from '@/utils/ui'
  import { useChart } from '@/hooks/core/useChart'
  import {
    fetchCompassDashboard,
    type CompassDashboardOverview,
    type CompassDashboardRankingItem
  } from '@/api/dashboard'
  import CompressedImage from '@/components/business/compressed-image.vue'

  defineOptions({ name: 'VipBoard' })

  const { t, locale } = useI18n()

  const formatDate = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate()
    ).padStart(2, '0')}`

  const loading = ref(false)
  const forbidden = ref(false)
  const overview = ref<CompassDashboardOverview | null>(null)
  const trendDays = 14
  const monthlyMode = ref<'trend' | 'cumulative'>('trend')

  const main = computed(() => overview.value?.main ?? null)
  const branches = computed(() => overview.value?.branches ?? [])
  const monthlySales = computed(() => overview.value?.monthlySales ?? [])
  const performance = computed(() => overview.value?.performance ?? null)
  const ranking = computed(() => overview.value?.ranking7d ?? [])
  const latestYear = computed(
    () => Number(overview.value?.statDate?.slice(0, 4)) || new Date().getFullYear()
  )
  const rankingStart = computed(() => {
    const value = overview.value?.statDate
    if (!value) return '-'
    const [year, month, day] = value.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    date.setDate(date.getDate() - 6)
    return formatDate(date)
  })
  const hasData = computed(
    () => !!main.value || monthlySales.value.length > 0 || ranking.value.length > 0
  )

  const { chartRef: monthlyChartRef, initChart: initMonthlyChart, updateChart: updateMonthlyChart } =
    useChart()
  const {
    chartRef: shareChartRef,
    initChart: initShareChart,
    handleResize: resizeShareChart
  } = useChart()

  const shareBodyRef = ref<HTMLElement | null>(null)
  const shareDonutSize = ref(148)
  let shareObserver: ResizeObserver | null = null

  const cleanupSizeObservers = () => {
    shareObserver?.disconnect()
    shareObserver = null
  }

  const setupSizeObservers = () => {
    cleanupSizeObservers()
    if (typeof ResizeObserver === 'undefined') return

    if (shareBodyRef.value) {
      shareObserver = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect
        if (!rect) return
        const next = Math.round(
          Math.max(112, Math.min(rect.height, rect.width * 0.42, 260))
        )
        if (next !== shareDonutSize.value) {
          shareDonutSize.value = next
          nextTick(() => resizeShareChart())
        }
      })
      shareObserver.observe(shareBodyRef.value)
    }
  }

  const formatDateTime = (value?: string | null) =>
    value ? value.replace('T', ' ').slice(0, 16) : '-'

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const percentText = (value?: number | null, digits = 2) => Number(value ?? 0).toFixed(digits)

  const compactNumberFormat = computed(
    () =>
      new Intl.NumberFormat(locale.value === 'en' ? 'en-US' : 'zh-CN', {
        notation: 'compact',
        maximumFractionDigits: 1
      })
  )
  const compactNumber = (value: number) => compactNumberFormat.value.format(value)

  const changeText = (value?: number | null) => {
    if (value === null || value === undefined) return '--'
    return `${value > 0 ? '+' : ''}${Number(value).toFixed(1)}%`
  }

  const changeClass = (value?: number | null) => {
    if (value === null || value === undefined || Number(value) === 0) return 'flat'
    return Number(value) > 0 ? 'up' : 'down'
  }

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  type KpiMetricKey = 'salesAmount' | 'salesQty' | 'detailUv' | 'activeMsns'

  interface SparkPoint {
    x: number
    y: number
    date: string
    value: number
  }

  interface KpiCard {
    key: KpiMetricKey
    label: string
    value: string
    change: number | null
    points: SparkPoint[]
    line: string
    area: string
    active: SparkPoint | null
  }

  const SPARK_WIDTH = 240
  const SPARK_HEIGHT = 56
  const SPARK_PAD_X = 8
  const SPARK_PAD_Y = 8

  const hoveredSpark = ref<{ key: KpiMetricKey; index: number } | null>(null)

  const metricChange = (key: KpiMetricKey) => {
    const trend = main.value?.trend ?? []
    if (!trend.length) return null
    const current = Number(trend[trend.length - 1][key] ?? 0)
    const prevDate = overview.value?.prevDate
    const previous = prevDate
      ? trend.find((point) => point.statDate === prevDate)
      : trend[trend.length - 2]
    if (!previous) return null
    const prevValue = Number(previous[key] ?? 0)
    if (prevValue === 0) return null
    return ((current - prevValue) / prevValue) * 100
  }

  const buildSpark = (key: KpiMetricKey) => {
    const trend = main.value?.trend ?? []
    const values = trend.map((point) => ({
      date: point.statDate,
      value: Number(point[key] ?? 0)
    }))
    if (!values.length) return { points: [] as SparkPoint[], line: '', area: '' }

    const max = Math.max(...values.map((item) => item.value))
    const min = Math.min(...values.map((item) => item.value))
    const span = max - min || 1
    const usableW = SPARK_WIDTH - SPARK_PAD_X * 2
    const usableH = SPARK_HEIGHT - SPARK_PAD_Y * 2
    const points: SparkPoint[] = values.map((item, index) => {
      const x =
        values.length > 1
          ? SPARK_PAD_X + (index / (values.length - 1)) * usableW
          : SPARK_WIDTH / 2
      const ratio = (item.value - min) / span
      const y = SPARK_PAD_Y + (1 - ratio) * usableH
      return { x, y, date: item.date, value: item.value }
    })
    const line = points
      .map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`)
      .join(' ')
    const bottom = SPARK_HEIGHT - 2
    const coordinateLine = points
      .map((point) => `L ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
      .join(' ')
    const first = points[0]
    const last = points[points.length - 1]
    const area = `M ${first.x.toFixed(1)} ${bottom} ${coordinateLine} L ${last.x.toFixed(
      1
    )} ${bottom} Z`
    return { points, line, area }
  }

  const formatSparkValue = (key: KpiMetricKey, value: number) =>
    key === 'salesAmount' ? `¥${amountText(value)}` : numberText(value)

  const kpiCards = computed<KpiCard[]>(() => {
    const definitions: Array<{
      key: KpiMetricKey
      label: string
      value: string
    }> = [
      {
        key: 'salesAmount',
        label: t('page.dashboardConsole.board.latestSalesAmount'),
        value: `¥${amountText(main.value?.salesAmount)}`
      },
      {
        key: 'salesQty',
        label: t('page.dashboardConsole.board.latestSalesQty'),
        value: numberText(main.value?.salesQty)
      },
      {
        key: 'detailUv',
        label: t('page.dashboardConsole.board.detailUv'),
        value: numberText(main.value?.detailUv)
      },
      {
        key: 'activeMsns',
        label: t('page.dashboardConsole.board.activeSkc'),
        value: numberText(main.value?.activeMsns)
      }
    ]
    return definitions.map((definition) => {
      const spark = buildSpark(definition.key)
      const hover = hoveredSpark.value
      const active =
        hover && hover.key === definition.key ? spark.points[hover.index] ?? null : null
      return {
        ...definition,
        change: metricChange(definition.key),
        ...spark,
        active
      }
    })
  })

  const onSparkMove = (event: MouseEvent, kpi: KpiCard) => {
    if (!kpi.points.length) return
    const target = event.currentTarget as SVGElement | null
    if (!target) return
    const rect = target.getBoundingClientRect()
    const ratio = rect.width
      ? Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
      : 0
    const index = Math.round(ratio * (kpi.points.length - 1))
    hoveredSpark.value = { key: kpi.key, index }
  }

  const clearSparkHover = () => {
    hoveredSpark.value = null
  }

  const sparkDotStyle = (kpi: KpiCard) => {
    if (!kpi.active) return {}
    return {
      left: `${(kpi.active.x / SPARK_WIDTH) * 100}%`,
      top: `${(kpi.active.y / SPARK_HEIGHT) * 100}%`
    }
  }

  const sparkTipStyle = (kpi: KpiCard) => {
    if (!kpi.active) return {}
    const percent = (kpi.active.x / SPARK_WIDTH) * 100
    const shift =
      percent < 22 ? '10px' : percent > 78 ? 'calc(-100% - 10px)' : '-50%'
    return {
      left: `${percent}%`,
      top: '50%',
      transform: `translate(${shift}, -50%)`
    }
  }

  const ringPercent = computed(() =>
    Math.round(Math.max(0, Math.min(100, Number(performance.value?.completionRate ?? 0))))
  )
  const completionText = computed(
    () => `${percentText(performance.value?.completionRate, 1)}%`
  )
  const ringDashOffset = computed(() => 100 - ringPercent.value)
  const monthProgressWidth = computed(() => {
    const current = performance.value
    if (!current || !current.daysInMonth) return '0%'
    const percent = Math.min(100, Math.max(0, (current.elapsedDays / current.daysInMonth) * 100))
    return `${percent.toFixed(1)}%`
  })
  const performanceGap = computed(() => {
    const current = performance.value
    if (!current || !current.targetAmount) return 0
    return Number(current.actualAmount) - Number(current.targetAmount)
  })
  const performanceGapLabel = computed(() =>
    performanceGap.value >= 0
      ? t('page.dashboardConsole.board.exceededTarget')
      : t('page.dashboardConsole.board.gapToTarget')
  )
  const performanceGapText = computed(
    () =>
      `${performanceGap.value >= 0 ? '+' : '-'}¥${amountText(Math.abs(performanceGap.value))}`
  )

  const shareBarWidth = (share?: number | null) =>
    `${Math.max(2, Math.min(100, Number(share ?? 0))).toFixed(1)}%`
  const rankingPreviewUrls = computed(() =>
    ranking.value
      .map((item) => item.imageUrl)
      .filter((url): url is string => !!url)
  )
  const rankingPreviewIndex = (msn: string) =>
    Math.max(
      0,
      ranking.value.filter((item) => !!item.imageUrl).findIndex((item) => item.msn === msn)
    )
  const vipDetailUrl = (item: CompassDashboardRankingItem) =>
    item.vipMid ? `https://detail.vip.com/detail-1234-${item.vipMid}.html` : undefined

  const vipStatusTag = (
    status?: number | null
  ): { label: string; type: 'success' | 'warning' | 'info' } => {
    if (status === 1) {
      return { label: t('page.dashboardConsole.board.vipStatusOn'), type: 'success' }
    }
    if (status === 2) {
      return { label: t('page.dashboardConsole.board.vipStatusPartial'), type: 'warning' }
    }
    if (status === 0) {
      return { label: t('page.dashboardConsole.board.vipStatusOff'), type: 'info' }
    }
    return { label: t('page.dashboardConsole.board.vipStatusUnknown'), type: 'info' }
  }

  const BRANCH_COLORS = [
    '#4ABEFF',
    '#FFAF20',
    '#14DEBA',
    '#FA8A6C',
    '#8B7CF6',
    '#F472B6',
    '#22C3AA',
    '#F59E0B'
  ]

  const warehouseShareItems = computed(() => {
    const entries = [...(main.value ? [main.value] : []), ...branches.value].filter(
      (item) => Number(item.salesAmount) > 0
    )
    const total = entries.reduce((sum, item) => sum + Number(item.salesAmount), 0)
    const primary = getCssVar('--el-color-primary') || '#409eff'
    let branchIndex = 0
    return entries.map((item) => {
      const isMain = item.name === main.value?.name
      const color = isMain
        ? primary
        : BRANCH_COLORS[branchIndex++ % BRANCH_COLORS.length]
      const amount = Number(item.salesAmount)
      return {
        name: item.name,
        displayName: isMain ? t('page.dashboardConsole.board.scope') : item.name,
        amount,
        share: total > 0 ? (amount / total) * 100 : 0,
        color
      }
    })
  })
  const warehouseShareTotal = computed(() =>
    warehouseShareItems.value.reduce((sum, item) => sum + item.amount, 0)
  )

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

  const buildMonthlyChartOption = (): EChartsOption => {
    const points = monthlySales.value
    const isCumulative = monthlyMode.value === 'cumulative'
    let running = 0
    const values = points.map((point) => {
      const amount = Number(point.salesAmount)
      const value = isCumulative ? (running += amount) : amount
      return { ...point, value }
    })
    const seriesName = isCumulative
      ? t('page.dashboardConsole.board.monthlySeriesCumulative')
      : t('page.dashboardConsole.board.monthlySeriesTrend')
    const primary = getCssVar('--el-color-primary') || '#409eff'
    const textColor = getCssVar('--art-gray-600') || '#7987a1'
    const splitColor = getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
    const reduced = prefersReducedMotion()
    return {
      animation: !reduced,
      animationDuration: 500,
      grid: { top: 30, right: 16, bottom: 24, left: 56 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'line', lineStyle: { color: primary, type: 'dashed' } },
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const data = item?.dataIndex === undefined ? null : values[item.dataIndex]
          if (!data) return ''
          const month = Number(data.month.slice(5))
          return [
            `<div style="font-weight:600;margin-bottom:4px">${t(
              'page.dashboardConsole.board.tooltipMonthlyTitle',
              { month }
            )}</div>`,
            `<div>${seriesName}：¥${amountText(data.value)}</div>`,
            `<div>${t('page.dashboardConsole.board.qtyValue', {
              qty: numberText(data.salesQty)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: values.map((point) =>
          t('page.dashboardConsole.board.monthLabel', { month: Number(point.month.slice(5)) })
        ),
        axisLine: { lineStyle: { color: splitColor } },
        axisTick: { show: false },
        axisLabel: { color: textColor, fontSize: 11 }
      },
      yAxis: {
        type: 'value',
        min: 0,
        splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
        axisLabel: {
          color: textColor,
          fontSize: 11,
          formatter: (value: number) => compactNumber(value)
        }
      },
      series: [
        {
          name: seriesName,
          type: 'line',
          smooth: true,
          showSymbol: false,
          symbol: 'circle',
          symbolSize: 7,
          lineStyle: { width: 2.5, color: primary },
          itemStyle: { color: primary, borderColor: '#fff', borderWidth: 2 },
          emphasis: { focus: 'series', scale: 1.4 },
          areaStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: hexToRgba(primary, 0.3).rgba },
              { offset: 1, color: hexToRgba(primary, 0.02).rgba }
            ])
          },
          data: values.map((point, index) => ({
            value: point.value,
            label: {
              show: index === values.length - 1,
              position: 'top',
              color: textColor,
              fontSize: 11,
              formatter: () => compactNumber(point.value)
            }
          }))
        }
      ]
    }
  }

  const buildShareChartOption = (): EChartsOption => {
    const items = warehouseShareItems.value
    const reduced = prefersReducedMotion()
    return {
      animation: !reduced,
      animationDuration: 500,
      tooltip: {
        trigger: 'item',
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const point = list[0] as { dataIndex?: number } | undefined
          const item = point?.dataIndex === undefined ? null : items[point.dataIndex]
          if (!item) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${item.displayName}</div>`,
            `<div>销售额：¥${amountText(item.amount)}</div>`,
            `<div>占比：${percentText(item.share, 1)}%</div>`
          ].join('')
        }
      },
      series: [
        {
          type: 'pie',
          radius: ['62%', '86%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderColor: getCssVar('--default-box-color') || '#fff',
            borderWidth: 2,
            borderRadius: 4
          },
          label: { show: false },
          labelLine: { show: false },
          emphasis: { scale: true, scaleSize: 4 },
          data: items.map((item) => ({
            name: item.displayName,
            value: item.amount,
            itemStyle: { color: item.color }
          }))
        }
      ]
    }
  }

  const loadDashboard = async () => {
    loading.value = true
    forbidden.value = false
    try {
      overview.value = await fetchCompassDashboard(trendDays)
      await nextTick()
      setupSizeObservers()
      if (monthlySales.value.length) {
        initMonthlyChart(buildMonthlyChartOption())
      }
      if (warehouseShareItems.value.length) {
        initShareChart(buildShareChartOption())
      }
    } catch (e: any) {
      overview.value = null
      if (e?.code === 403) {
        forbidden.value = true
      }
    } finally {
      loading.value = false
    }
  }

  watch(monthlyMode, async () => {
    await nextTick()
    if (monthlySales.value.length) {
      updateMonthlyChart(buildMonthlyChartOption())
    }
  })

  onMounted(() => {
    loadDashboard()
  })

  onUnmounted(() => {
    cleanupSizeObservers()
  })
</script>

<style lang="scss" scoped>
  .vip-board-page {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .board-body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: clamp(12px, 1.2vh, 16px);
    min-height: 0;
  }

  .board-head,
  .kpi-row {
    flex: none;
  }

  .detail-link {
    flex-shrink: 0;
    text-decoration: none;
  }

  .empty-card {
    padding: 48px;
    text-align: center;
    color: var(--art-gray-600);
  }

  .board-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 16px 24px;
  }

  .board-head-main {
    min-width: 0;
  }

  .board-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;

    h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 600;
      color: var(--art-gray-800);
    }
  }

  .board-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    margin: 4px 0 0;
    font-size: 12px;
    color: var(--art-gray-600);
    font-variant-numeric: tabular-nums;
  }

  .kpi-row {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
  }

  .kpi-row .kpi-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    padding: 16px 20px 14px;
    background: var(--default-box-color);
    border-radius: 16px;
  }

  .kpi-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .kpi-label {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .kpi-chip {
    flex-shrink: 0;
    padding: 2px 7px;
    font-size: 11px;
    font-weight: 600;
    line-height: 16px;
    white-space: nowrap;
    background: var(--el-fill-color-lighter);
    border-radius: 999px;
    font-variant-numeric: tabular-nums;

    &.up {
      color: var(--el-color-danger);
      background: var(--el-color-danger-light-9);
    }

    &.down {
      color: var(--el-color-success);
      background: var(--el-color-success-light-9);
    }

    &.flat {
      color: var(--art-gray-600);
    }
  }

  .kpi-value-row {
    display: flex;
    align-items: flex-end;
    min-height: 34px;
  }

  .kpi-row .kpi-value {
    min-width: 0;
    font-size: 24px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.02em;
    color: var(--art-gray-800);
    font-variant-numeric: tabular-nums;
  }

  .kpi-row .kpi-card.is-primary .kpi-value {
    color: var(--el-color-primary);
  }

  .kpi-spark-wrap {
    position: relative;
    height: clamp(46px, 5vh, 58px);
    margin-top: 2px;
  }

  .kpi-spark {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    color: var(--el-color-primary);
    cursor: crosshair;
  }

  .spark-guide {
    stroke: var(--art-gray-400, #c0c4cc);
    stroke-width: 1;
    stroke-dasharray: 3 3;
    vector-effect: non-scaling-stroke;
  }

  .spark-dot {
    position: absolute;
    z-index: 2;
    width: 8px;
    height: 8px;
    margin: -4px 0 0 -4px;
    pointer-events: none;
    background: var(--el-color-primary);
    border-radius: 50%;
    box-shadow: 0 0 0 3px var(--el-color-primary-light-8, rgba(64, 158, 255, 0.2));
  }

  .spark-tip {
    position: absolute;
    z-index: 5;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 9px;
    font-size: 11px;
    line-height: 1.35;
    color: #fff;
    white-space: nowrap;
    pointer-events: none;
    background: rgba(20, 24, 33, 0.92);
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
  }

  .spark-tip-date {
    font-size: 10px;
    opacity: 0.72;
  }

  .spark-tip-value {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .board-row {
    display: grid;
    flex: 1 1 0;
    grid-template-columns: minmax(0, 1.55fr) minmax(320px, 0.85fr);
    gap: 16px;
    align-items: stretch;
    min-height: 0;
  }

  .board-card {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding: 18px 24px 16px;
  }

  .card-head {
    display: flex;
    flex: none;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;

    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: var(--art-gray-800);
    }

    p {
      margin: 4px 0 0;
      font-size: 12px;
      color: var(--art-gray-600);
    }
  }

  .card-note {
    flex-shrink: 0;
    padding-top: 2px;
    font-size: 11px;
    color: var(--art-gray-600);
  }

  .card-tools {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 10px;
  }

  .mode-switch {
    display: inline-flex;
    gap: 2px;
    padding: 2px;
    background: var(--el-fill-color-lighter);
    border-radius: 8px;
  }

  .mode-btn {
    padding: 4px 10px;
    font-family: inherit;
    font-size: 12px;
    line-height: 18px;
    color: var(--art-gray-600);
    cursor: pointer;
    background: transparent;
    border: none;
    border-radius: 6px;
    transition:
      background-color 0.15s ease,
      color 0.15s ease;

    &:hover {
      color: var(--art-gray-800);
    }

    &.is-active {
      font-weight: 600;
      color: var(--el-color-primary);
      background: var(--default-box-color);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }

    &:focus-visible {
      outline: 2px solid var(--el-color-primary);
      outline-offset: 1px;
    }
  }

  .monthly-chart {
    flex: 1;
    width: 100%;
    min-height: 0;
  }

  .performance-body {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 18px;
    min-height: 0;
    padding: 0 2px 2px;
    overflow: hidden;
  }

  .performance-gauge {
    position: relative;
    flex: none;
    width: clamp(180px, 19vh, 210px);
    aspect-ratio: 200 / 112;

    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
  }

  .performance-gauge__track,
  .performance-gauge__fill {
    fill: none;
    stroke-width: 12;
    stroke-linecap: round;
  }

  .performance-gauge__track {
    stroke: var(--el-fill-color);
  }

  .performance-gauge__fill {
    stroke: var(--el-color-primary);
    stroke-dasharray: 100;
    transition: stroke-dashoffset 0.5s ease;
  }

  .performance-gauge__value {
    position: absolute;
    right: 0;
    bottom: 2px;
    left: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    text-align: center;

    strong {
      font-size: clamp(20px, 2.4vh, 28px);
      font-weight: 600;
      line-height: 1.15;
      color: var(--art-gray-800);
      font-variant-numeric: tabular-nums;
    }

    span {
      font-size: 12px;
      color: var(--art-gray-600);
    }
  }

  .performance-detail {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: 6px;
    min-width: 0;
  }

  .performance-metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 6px;
  }

  .metric-tile {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: 7px 12px;
    background: var(--el-fill-color-lighter);
    border-radius: 10px;

    span {
      font-size: 13px;
      color: var(--art-gray-600);
    }

    strong {
      overflow: hidden;
      font-size: 18px;
      font-weight: 600;
      line-height: 1.25;
      color: var(--art-gray-800);
      text-overflow: ellipsis;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
  }

  .performance-progress {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .progress-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    font-size: 12px;
    color: var(--art-gray-600);

    strong {
      font-weight: 600;
      color: var(--art-gray-800);
      font-variant-numeric: tabular-nums;
    }
  }

  .progress-track {
    height: 10px;
    overflow: hidden;
    background: var(--el-fill-color);
    border-radius: 999px;

    i {
      display: block;
      height: 100%;
      background: var(--el-color-primary);
      border-radius: 999px;
      transition: width 0.4s ease;
    }
  }

  .performance-gap {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    color: var(--art-gray-600);
    white-space: nowrap;

    strong {
      font-size: 13px;
      font-weight: 600;
      color: var(--art-gray-800);
      font-variant-numeric: tabular-nums;

      &.is-over {
        color: var(--el-color-success);
      }
    }
  }

  .board-empty {
    padding: 28px 12px;
    font-size: 12px;
    color: var(--art-gray-600);
    text-align: center;
  }

  .bottom-row {
    display: grid;
    flex: 1 1 0;
    grid-template-columns: minmax(0, 1.55fr) minmax(320px, 0.85fr);
    gap: 16px;
    align-items: stretch;
    min-height: 0;
  }

  .ranking-card,
  .share-card {
    display: flex;
    flex-direction: column;
    min-height: 0;
    padding: 18px 24px 16px;
  }

  .ranking-list {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    margin: 0;
    padding: 0 4px 0 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
  }

  .ranking-item {
    display: grid;
    flex: none;
    grid-template-columns: auto 40px minmax(0, 1fr) auto auto auto;
    align-items: center;
    gap: 10px;
    padding: 7px 4px;
    border-top: 1px solid var(--el-border-color-lighter, var(--art-gray-200));

    &:first-child {
      border-top: none;
    }
  }

  .ranking-no {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    font-size: 12px;
    font-weight: 600;
    color: var(--art-gray-600);
    background: var(--el-fill-color-lighter);
    border-radius: 50%;
    font-variant-numeric: tabular-nums;

    &.is-top {
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
    }
  }

  .ranking-thumb {
    display: block;
    width: 40px;
    height: 50px;
    overflow: hidden;
    background: var(--el-fill-color-lighter);
    border-radius: 6px;
    object-fit: cover;
  }

  .ranking-thumb--placeholder {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    letter-spacing: 0.02em;
    color: var(--art-gray-600);
  }

  .ranking-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;

    &.is-link {
      color: inherit;
      text-decoration: none;
      cursor: pointer;

      .ranking-name {
        transition: color 0.15s ease;
      }

      &:hover .ranking-name,
      &:focus-visible .ranking-name {
        color: var(--el-color-primary);
      }

      &:focus-visible {
        outline: 2px solid var(--el-color-primary);
        outline-offset: 2px;
        border-radius: 4px;
      }
    }
  }

  .ranking-name {
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-800);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ranking-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    font-size: 11px;
    color: var(--art-gray-600);
    font-variant-numeric: tabular-nums;
  }

  .ranking-cat {
    padding: 1px 5px;
    background: var(--el-fill-color-lighter);
    border-radius: 4px;
  }

  .ranking-status {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 68px;
  }

  .ranking-share {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    width: clamp(72px, 8vw, 120px);
    min-width: 0;
    margin-left: 8px;
  }

  .ranking-share-value {
    font-size: 11px;
    font-weight: 600;
    color: var(--art-gray-600);
    font-variant-numeric: tabular-nums;
  }

  .ranking-share-bar {
    display: block;
    width: 100%;
    height: 4px;
    overflow: hidden;
    background: var(--el-fill-color);
    border-radius: 999px;

    i {
      display: block;
      height: 100%;
      background: var(--el-color-primary);
      border-radius: 999px;
    }
  }

  .ranking-num {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    margin-left: 8px;
    white-space: nowrap;

    strong {
      font-size: 13px;
      font-weight: 600;
      color: var(--art-gray-800);
      font-variant-numeric: tabular-nums;
    }

    span {
      font-size: 11px;
      color: var(--art-gray-600);
      font-variant-numeric: tabular-nums;
    }
  }

  .share-body {
    display: flex;
    flex: 1;
    align-items: center;
    gap: clamp(12px, 2vw, 24px);
    min-width: 0;
    min-height: 0;
    padding: 2px 0;
  }

  .share-chart-wrap {
    position: relative;
    flex: none;
    width: 148px;
    height: 148px;
  }

  .share-chart {
    width: 100%;
    height: 100%;
  }

  .share-center {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 0 20%;
    text-align: center;
    pointer-events: none;

    span {
      font-size: clamp(10px, 1.1vh, 12px);
      color: var(--art-gray-600);
    }

    strong {
      font-size: clamp(14px, 1.7vh, 20px);
      font-weight: 600;
      color: var(--art-gray-800);
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
  }

  .share-legend {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    min-width: 0;
    height: 100%;
    max-height: 100%;
    margin: 0;
    padding: 0 2px 0 0;
    overflow-y: auto;
    list-style: none;
  }

  .share-legend-item {
    display: grid;
    flex: none;
    grid-template-columns: 8px minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    font-size: 12px;
    background: var(--el-fill-color-lighter);
    border-radius: 8px;
  }

  .share-dot {
    width: 8px;
    height: 8px;
    border-radius: 2px;
  }

  .share-name {
    overflow: hidden;
    color: var(--art-gray-800);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .share-percent {
    font-weight: 600;
    color: var(--art-gray-800);
    font-variant-numeric: tabular-nums;
  }

  .share-amount {
    min-width: 54px;
    color: var(--art-gray-600);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .ranking-list::-webkit-scrollbar,
  .share-legend::-webkit-scrollbar {
    width: 6px;
  }

  .ranking-list::-webkit-scrollbar-thumb,
  .share-legend::-webkit-scrollbar-thumb {
    background: var(--el-border-color-lighter);
    border-radius: 999px;
  }

  @media (max-height: 860px) {
    .vip-board-page {
      overflow-x: hidden;
      overflow-y: auto;
    }

    .board-body {
      flex: 1 0 auto;
      min-height: 760px;
    }
  }

  @media (max-width: 1100px) {
    .vip-board-page {
      overflow-y: auto;
    }

    .board-body {
      flex: 1 0 auto;
      min-height: 0;
    }

    .kpi-row {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .board-row,
    .bottom-row {
      flex: none;
      grid-template-columns: 1fr;
    }

    .monthly-chart {
      flex: none;
      height: 260px;
    }

    .ranking-card {
      max-height: 440px;
    }

    .share-card {
      min-height: 230px;
    }
  }

  @media (max-width: 720px) {
    .board-head {
      flex-direction: column;
      align-items: flex-start;
    }

    .kpi-row {
      grid-template-columns: 1fr;
    }

    .card-head {
      flex-wrap: wrap;
    }

    .ranking-item {
      grid-template-columns: 24px 40px minmax(0, 1fr) auto auto;
    }

    .ranking-thumb {
      width: 40px;
      height: 50px;
    }

    .ranking-status {
      justify-content: flex-end;
      min-width: 0;
    }

    .ranking-share {
      display: none;
    }

    .performance-body {
      flex-direction: column;
      align-items: stretch;
    }

    .performance-gauge {
      margin: 0 auto;
    }

    .share-body {
      flex-direction: column;
      align-items: stretch;
    }

    .share-chart-wrap {
      margin: 0 auto;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .kpi-chip,
    .ranking-share-bar i,
    .progress-track i,
    .performance-gauge__fill {
      transition: none;
    }
  }
</style>
