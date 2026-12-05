<!-- 首页 / 工作台：欢迎区 + 唯品会/爱库存销售概览 -->
<template>
  <div class="dashboard-page" :class="{ 'single-module': !canViewAikucun }">
    <div class="art-card-sm welcome-card">
      <div class="welcome-main">
        <h1 class="welcome-title">{{ greeting }}, {{ nickname || userName }}</h1>
        <p class="welcome-sub">{{ $t('menus.dashboard.welcome.sub') }}</p>
      </div>
      <div class="welcome-side">
        <div class="today-text">{{ todayText }}</div>
        <div class="welcome-actions">
          <RouterLink to="/product/list">
            <ElButton type="primary" v-ripple>{{
              $t('menus.dashboard.welcome.goProduct')
            }}</ElButton>
          </RouterLink>
          <RouterLink to="/user-center">
            <ElButton v-ripple>{{ $t('menus.dashboard.welcome.goProfile') }}</ElButton>
          </RouterLink>
        </div>
      </div>
    </div>

    <div class="section-head">
      <div class="section-title">
        <ElTag v-if="overview?.statDate" size="small" effect="plain" type="info">
          {{ $t('page.dashboardConsole.dataDate', { date: overview.statDate }) }}
        </ElTag>
        <span v-if="overview?.importedAt" class="section-sub">
          {{
            $t('page.dashboardConsole.lastImported', {
              time: formatDateTime(overview.importedAt)
            })
          }}
        </span>
      </div>
      <div class="section-actions">
        <RouterLink to="/compass/sales" class="detail-link">
          <ElButton link type="primary">{{ $t('page.dashboardConsole.viewMsnDetail') }}</ElButton>
        </RouterLink>
      </div>
    </div>

    <div v-loading="loading" class="dashboard-body">
      <div v-if="!loading && forbidden" class="art-card-sm empty-card">
        {{ $t('page.dashboardConsole.vipForbidden') }}
      </div>
      <div v-else-if="!loading && !hasData" class="art-card-sm empty-card">
        {{ $t('page.dashboardConsole.vipEmpty') }}
      </div>
      <template v-else>
        <section class="art-card-sm main-card">
          <div v-if="main" class="main-head">
            <div class="main-title">
              {{ $t('page.dashboardConsole.mainWarehouse') }}
              <ElTag size="small" type="success" effect="plain">
                {{
                  $t('page.dashboardConsole.salesShare', {
                    percent: percentText(main.salesAmountShare, 1)
                  })
                }}
              </ElTag>
              <span class="main-sub">
                {{
                  $t('page.dashboardConsole.warehouseDaily', {
                    warehouses: main.warehouseNames.join(
                      $t('page.dashboardConsole.warehouseSeparator')
                    ),
                    date: overview?.statDate
                  })
                }}
              </span>
            </div>
            <div class="main-change" :class="changeClass(main.salesAmountChange)">
              <span class="change-label">{{ $t('page.dashboardConsole.salesMom') }}</span>
              <strong>{{ changeText(main.salesAmountChange) }}</strong>
            </div>
          </div>

          <div v-if="main" class="kpi-grid">
            <div class="kpi-card kpi-amount">
              <span class="kpi-label">{{ $t('page.dashboardConsole.kpi.salesAmount') }}</span>
              <strong class="kpi-value">¥{{ amountText(main.salesAmount) }}</strong>
              <span class="kpi-sub" :class="changeClass(main.salesAmountChange)">
                {{
                  $t('page.dashboardConsole.momValue', {
                    value: changeText(main.salesAmountChange)
                  })
                }}
              </span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">{{ $t('page.dashboardConsole.kpi.salesQty') }}</span>
              <strong class="kpi-value">{{ numberText(main.salesQty) }}</strong>
              <span class="kpi-sub" :class="changeClass(main.salesQtyChange)">
                {{
                  $t('page.dashboardConsole.momValue', { value: changeText(main.salesQtyChange) })
                }}
              </span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">{{ $t('page.dashboardConsole.kpi.exposureUv') }}</span>
              <strong class="kpi-value">{{ numberText(main.exposureUv) }}</strong>
              <span class="kpi-sub">
                {{
                  $t('page.dashboardConsole.detailClick', {
                    percent: percentText(main.clickRate, 2)
                  })
                }}
              </span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">{{ $t('page.dashboardConsole.kpi.detailUv') }}</span>
              <strong class="kpi-value">{{ numberText(main.detailUv) }}</strong>
              <span class="kpi-sub">
                {{
                  $t('page.dashboardConsole.favoritesCart', {
                    favorite: numberText(main.favoriteCount),
                    cart: numberText(main.cartUv)
                  })
                }}
              </span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">{{ $t('page.dashboardConsole.kpi.activeStyles') }}</span>
              <strong class="kpi-value">{{ numberText(main.activeStyles) }}</strong>
              <span class="kpi-sub">
                {{ $t('page.dashboardConsole.activeMsn', { count: numberText(main.activeMsns) }) }}
              </span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">{{ $t('page.dashboardConsole.kpi.clickRate') }}</span>
              <strong class="kpi-value">{{ percentText(main.clickRate, 2) }}%</strong>
              <span class="kpi-sub">{{ $t('page.dashboardConsole.clickRateFormula') }}</span>
            </div>
          </div>

          <div class="main-body" :class="{ 'single-body': !main }">
            <div v-if="main" class="chart-block">
              <div class="chart-head">
                <span>{{ $t('page.dashboardConsole.trendTitle', { days: trendDays }) }}</span>
                <span class="chart-unit">{{ $t('page.dashboardConsole.unitYuan') }}</span>
              </div>
              <div ref="mainChartRef" class="main-chart"></div>
            </div>

            <aside class="side-column">
              <div class="side-head">
                <h3>{{ $t('page.dashboardConsole.branchOverview') }}</h3>
                <span>{{ overview?.statDate || '-' }}</span>
              </div>
              <div class="branch-list">
                <div v-for="(branch, index) in branches" :key="branch.name" class="branch-card">
                  <span class="branch-name">
                    <i class="branch-dot" :style="{ background: branchColor(index) }"></i>
                    {{ branch.name }}
                  </span>
                  <span class="branch-amount">¥{{ amountText(branch.salesAmount) }}</span>
                  <span class="branch-share">
                    {{
                      $t('page.dashboardConsole.share', {
                        percent: percentText(branch.salesAmountShare, 1)
                      })
                    }}
                  </span>
                  <span class="branch-meta">
                    {{
                      $t('page.dashboardConsole.branchMeta', {
                        qty: numberText(branch.salesQty),
                        rate: percentText(branch.clickRate, 2)
                      })
                    }}
                  </span>
                  <span class="change-text" :class="changeClass(branch.salesAmountChange)">
                    {{ changeText(branch.salesAmountChange) }}
                  </span>
                </div>
              </div>

              <div v-if="total" class="total-card">
                <span class="total-head">{{ $t('page.dashboardConsole.totalWarehouse') }}</span>
                <span class="total-amount">¥{{ amountText(total.salesAmount) }}</span>
                <span class="total-meta">
                  {{
                    $t('page.dashboardConsole.totalMeta', {
                      qty: numberText(total.salesQty),
                      styles: numberText(total.activeStyles),
                      rate: percentText(total.clickRate, 2)
                    })
                  }}
                </span>
              </div>
            </aside>
          </div>
        </section>

        <div
          v-if="main && (categories.length || priceBands.length)"
          class="analysis-grid"
          :class="{ single: !categories.length || !priceBands.length }"
        >
          <section v-if="categories.length" class="art-card-sm analysis-card">
            <div class="analysis-head">
              <div>
                <h3>{{ $t('page.dashboardConsole.categoryAnalysis') }}</h3>
                <span>
                  {{ $t('page.dashboardConsole.bySales', { date: overview?.statDate }) }}
                </span>
              </div>
              <span class="analysis-total">
                {{ $t('page.dashboardConsole.totalAmount', { amount: amountText(categoryTotal) }) }}
              </span>
            </div>
            <div ref="categoryChartRef" class="analysis-chart"></div>
          </section>

          <section v-if="priceBands.length" class="art-card-sm analysis-card">
            <div class="analysis-head">
              <div>
                <h3>{{ $t('page.dashboardConsole.priceAnalysis') }}</h3>
                <span>
                  {{ $t('page.dashboardConsole.byUnitPrice', { date: overview?.statDate }) }}
                </span>
              </div>
              <span class="analysis-total">
                {{ $t('page.dashboardConsole.totalAmount', { amount: amountText(priceTotal) }) }}
              </span>
            </div>
            <div ref="priceChartRef" class="analysis-chart"></div>
          </section>
        </div>
      </template>
    </div>

    <section v-if="canViewAikucun" class="aikucun-section">
      <div class="section-head">
        <div class="section-title">
          <h2>{{ $t('page.dashboardConsole.aikucunTitle') }}</h2>
          <ElTag v-if="aikucunData" size="small" effect="plain" type="info">
            {{ $t('page.dashboardConsole.today') }}
          </ElTag>
          <span v-if="aikucunData" class="section-sub">
            {{ $t('page.dashboardConsole.syncInfo', { date: today }) }}
          </span>
        </div>
        <div class="section-actions">
          <RouterLink to="/aikucun-sales/overview" class="detail-link">
            <ElButton link type="primary">
              {{ $t('page.dashboardConsole.viewSalesAnalysis') }}
            </ElButton>
          </RouterLink>
        </div>
      </div>

      <div v-loading="aikucunLoading" class="art-card-sm aikucun-card">
        <div v-if="aikucunForbidden" class="aikucun-empty">
          {{ $t('page.dashboardConsole.aikucunForbidden') }}
        </div>
        <div v-else-if="!aikucunLoading && !hasAikucunData" class="aikucun-empty">
          {{ aikucunError || $t('page.dashboardConsole.aikucunEmpty') }}
        </div>
        <template v-else-if="aikucunData">
          <div class="aikucun-kpis">
            <div class="aikucun-kpi aikucun-kpi-amount">
              <span class="kpi-label">{{ $t('page.dashboardConsole.kpi.salesAmount') }}</span>
              <strong class="kpi-value">¥{{ amountText(aikucunData.salesAmount) }}</strong>
              <span class="kpi-sub" :title="$t('page.dashboardConsole.includesCancelled')">
                {{
                  $t('page.dashboardConsole.beforeCancel', {
                    amount: amountText(aikucunData.grossSalesAmount)
                  })
                }}
              </span>
            </div>
            <div class="aikucun-kpi">
              <span class="kpi-label">{{ $t('page.dashboardConsole.orderCount') }}</span>
              <strong class="kpi-value">{{ numberText(aikucunData.orderCount) }}</strong>
              <span class="kpi-sub">
                {{
                  $t('page.dashboardConsole.buyerCount', {
                    count: numberText(aikucunData.buyerCount)
                  })
                }}
              </span>
            </div>
            <div class="aikucun-kpi">
              <span class="kpi-label">{{ $t('page.dashboardConsole.kpi.salesQty') }}</span>
              <strong class="kpi-value">{{ numberText(aikucunData.quantity) }}</strong>
              <span class="kpi-sub" :title="$t('page.dashboardConsole.includesCancelled')">
                {{
                  $t('page.dashboardConsole.beforeCancelQty', {
                    qty: numberText(aikucunData.grossQuantity)
                  })
                }}
              </span>
            </div>
            <div class="aikucun-kpi">
              <span class="kpi-label">{{ $t('page.dashboardConsole.avgOrderAmount') }}</span>
              <strong class="kpi-value">¥{{ amountText(aikucunData.avgOrderAmount) }}</strong>
              <span class="kpi-sub">{{ $t('page.dashboardConsole.avgOrderFormula') }}</span>
            </div>
            <div class="aikucun-kpi">
              <span class="kpi-label">{{ $t('page.dashboardConsole.avgItemPrice') }}</span>
              <strong class="kpi-value">¥{{ amountText(aikucunData.avgItemPrice) }}</strong>
              <span class="kpi-sub">{{ $t('page.dashboardConsole.avgItemFormula') }}</span>
            </div>
            <div class="aikucun-kpi">
              <span class="kpi-label">{{ $t('page.dashboardConsole.refundAmount') }}</span>
              <strong class="kpi-value">¥{{ amountText(aikucunData.refundAmount) }}</strong>
              <span class="kpi-sub">{{ $t('page.dashboardConsole.refundHint') }}</span>
            </div>
          </div>

          <div class="aikucun-body">
            <div class="aikucun-chart-block">
              <div class="chart-head">
                <span>{{ $t('page.dashboardConsole.aikucunTrendTitle') }}</span>
                <span class="chart-unit">{{ $t('page.dashboardConsole.unitYuanPiece') }}</span>
              </div>
              <div ref="aikucunChartRef" class="aikucun-chart"></div>
            </div>

            <div class="aikucun-rank">
              <div class="rank-title">{{ $t('page.dashboardConsole.topCategories') }}</div>
              <div v-for="item in aikucunTopCategories" :key="item.name" class="rank-row">
                <div class="rank-line">
                  <span class="rank-name" :title="item.fullName || item.name">
                    {{ item.name }}
                  </span>
                  <span class="rank-value">¥{{ amountText(item.salesAmount) }}</span>
                </div>
                <div class="rank-bar">
                  <i :style="{ width: rankWidth(item.salesAmount, aikucunCategoryMax) }"></i>
                </div>
              </div>
              <div v-if="!aikucunTopCategories.length" class="rank-empty">
                {{ $t('page.dashboardConsole.noDataToday') }}
              </div>
            </div>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onMounted, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useUserStore } from '@/store/modules/user'
  import { graphic, type EChartsOption } from '@/plugins/echarts'
  import { getCssVar, hexToRgba } from '@/utils/ui'
  import { useChart } from '@/hooks/core/useChart'
  import {
    fetchCompassDashboard,
    type CompassDashboardBreakdownItem,
    type CompassDashboardOverview
  } from '@/api/dashboard'
  import { fetchAikucunSalesOverview, type AikucunSalesOverview } from '@/api/aikucun-sales'

  defineOptions({ name: 'Console' })

  const { t, locale } = useI18n()
  const userStore = useUserStore()

  const userName = computed(() => userStore.info?.userName ?? '')
  const nickname = computed(() => userStore.info?.nickname ?? '')
  const canViewAikucun = computed(
    () => userStore.info?.permissions?.includes('aikucun-sales:overview') === true
  )

  const greeting = computed(() => {
    const h = new Date().getHours()
    if (h >= 6 && h < 9) return t('menus.dashboard.welcome.greeting.morning')
    if (h >= 9 && h < 12) return t('menus.dashboard.welcome.greeting.forenoon')
    if (h >= 12 && h < 14) return t('menus.dashboard.welcome.greeting.noon')
    if (h >= 14 && h < 18) return t('menus.dashboard.welcome.greeting.afternoon')
    return t('menus.dashboard.welcome.greeting.night')
  })

  const todayText = computed(() =>
    new Intl.DateTimeFormat(locale.value === 'en' ? 'en-US' : 'zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    }).format(new Date())
  )

  const formatDate = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate()
    ).padStart(2, '0')}`

  const today = formatDate(new Date())
  const trendStartDate = (() => {
    const start = new Date()
    start.setDate(start.getDate() - 6)
    return formatDate(start)
  })()

  const loading = ref(false)
  const forbidden = ref(false)
  const overview = ref<CompassDashboardOverview | null>(null)
  const trendDays = 14

  const aikucunLoading = ref(false)
  const aikucunForbidden = ref(false)
  const aikucunError = ref('')
  const aikucunData = ref<AikucunSalesOverview | null>(null)
  const aikucunTrend = ref<AikucunSalesOverview | null>(null)

  const main = computed(() => overview.value?.main ?? null)
  const branches = computed(() => overview.value?.branches ?? [])
  const total = computed(() => overview.value?.total ?? null)
  const categories = computed(() => overview.value?.mainCategories ?? [])
  const priceBands = computed(() => overview.value?.mainPriceBands ?? [])
  const hasData = computed(() => !!main.value || branches.value.length > 0 || !!total.value)

  const hasAikucunData = computed(() => {
    if (!aikucunData.value) return false
    return (
      Number(aikucunData.value.salesAmount) > 0 ||
      (aikucunData.value.trend ?? []).some((point) => point.orderCount > 0)
    )
  })
  const aikucunTrendPoints = computed(
    () => aikucunTrend.value?.trend ?? aikucunData.value?.trend ?? []
  )
  const aikucunTopCategories = computed(() => aikucunData.value?.topCategories?.slice(0, 5) ?? [])
  const aikucunCategoryMax = computed(() =>
    Math.max(...aikucunTopCategories.value.map((item) => Number(item.salesAmount)), 1)
  )
  const rankWidth = (value: number, max: number) =>
    `${Math.max(4, (Number(value) / max) * 100).toFixed(1)}%`

  const breakdownTotal = (items: CompassDashboardBreakdownItem[]) =>
    items.reduce((sum, item) => sum + Number(item.salesAmount || 0), 0)
  const categoryTotal = computed(() => breakdownTotal(categories.value))
  const priceTotal = computed(() => breakdownTotal(priceBands.value))

  const { chartRef: mainChartRef, initChart } = useChart()
  const { chartRef: categoryChartRef, initChart: initCategoryChart } = useChart()
  const { chartRef: priceChartRef, initChart: initPriceChart } = useChart()
  const { chartRef: aikucunChartRef, initChart: initAikucunChart } = useChart()

  const branchColors = ['#4ABEFF', '#FFAF20', '#14DEBA', '#FA8A6C']
  const branchColor = (index: number) => branchColors[index % branchColors.length]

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

  const buildChartOption = (): EChartsOption => {
    const trend = main.value?.trend ?? []
    const primary = getCssVar('--el-color-primary') || '#409eff'
    const textColor = getCssVar('--art-gray-600') || '#7987a1'
    const splitColor = getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
    return {
      animationDuration: 600,
      grid: { top: 18, right: 18, bottom: 26, left: 58 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        borderColor: splitColor,
        borderWidth: 1,
        padding: [8, 12],
        textStyle: {
          color: getCssVar('--art-gray-800') || '#333',
          fontSize: 12
        },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const point = item?.dataIndex === undefined ? null : trend[item.dataIndex]
          if (!point) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${point.statDate}</div>`,
            `<div>${t('page.dashboardConsole.tooltipSalesAmount', {
              amount: amountText(point.salesAmount)
            })}</div>`,
            `<div>${t('page.dashboardConsole.tooltipQty', {
              qty: numberText(point.salesQty)
            })}</div>`,
            `<div>${t('page.dashboardConsole.tooltipExposureUv', {
              uv: numberText(point.exposureUv)
            })}</div>`,
            `<div>${t('page.dashboardConsole.tooltipDetailUv', {
              uv: numberText(point.detailUv)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: trend.map((point) => point.statDate.slice(5)),
        axisLine: { lineStyle: { color: splitColor } },
        axisTick: { show: false },
        axisLabel: { color: textColor, fontSize: 11 }
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
        axisLabel: {
          color: textColor,
          fontSize: 11,
          formatter: (value: number) => compactNumber(value)
        }
      },
      series: [
        {
          type: 'line',
          data: trend.map((point) => Number(point.salesAmount)),
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 2.5, color: primary },
          emphasis: { focus: 'series' },
          areaStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: hexToRgba(primary, 0.24).rgba },
              { offset: 1, color: hexToRgba(primary, 0.02).rgba }
            ])
          }
        }
      ]
    }
  }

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

  const buildCategoryChartOption = (): EChartsOption => {
    const items = [...categories.value].reverse()
    const primary = getCssVar('--el-color-primary') || '#409eff'
    const textColor = getCssVar('--art-gray-600') || '#7987a1'
    const splitColor = getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
    return {
      animationDuration: 600,
      grid: { top: 10, right: 54, bottom: 8, left: 112 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const data = item?.dataIndex === undefined ? null : items[item.dataIndex]
          if (!data) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${data.name}</div>`,
            `<div>${t('page.dashboardConsole.tooltipSalesShareLine', {
              amount: amountText(data.salesAmount),
              percent: percentText(data.salesAmountShare, 1)
            })}</div>`,
            `<div>${t('page.dashboardConsole.tooltipQtyShareLine', {
              qty: numberText(data.salesQty),
              percent: percentText(data.salesQtyShare, 1)
            })}</div>`,
            `<div>${t('page.dashboardConsole.tooltipUnitPrice', {
              price: amountText(data.avgPrice)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
        axisLabel: {
          color: textColor,
          fontSize: 11,
          formatter: (value: number) => compactNumber(value)
        }
      },
      yAxis: {
        type: 'category',
        data: items.map((item) => item.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: textColor, fontSize: 12, width: 100, overflow: 'truncate' }
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 14,
          data: items.map((item) => ({
            value: Number(item.salesAmount),
            itemStyle: {
              color: item.name === '其他' ? hexToRgba(primary, 0.35).rgba : primary,
              borderRadius: [0, 4, 4, 0]
            }
          })),
          label: {
            show: true,
            position: 'right',
            color: textColor,
            fontSize: 11,
            formatter: (params: unknown) => {
              const item = params as { dataIndex?: number }
              const data = item.dataIndex === undefined ? null : items[item.dataIndex]
              return data ? `${percentText(data.salesAmountShare, 1)}%` : ''
            }
          }
        }
      ]
    }
  }

  const buildPriceChartOption = (): EChartsOption => {
    const items = priceBands.value
    const primary = getCssVar('--el-color-primary') || '#409eff'
    const textColor = getCssVar('--art-gray-600') || '#7987a1'
    const splitColor = getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
    return {
      animationDuration: 600,
      grid: { top: 30, right: 16, bottom: 24, left: 58 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const data = item?.dataIndex === undefined ? null : items[item.dataIndex]
          if (!data) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${t(
              'page.dashboardConsole.tooltipPriceBand',
              { band: data.name }
            )}</div>`,
            `<div>${t('page.dashboardConsole.tooltipSalesShareLine', {
              amount: amountText(data.salesAmount),
              percent: percentText(data.salesAmountShare, 1)
            })}</div>`,
            `<div>${t('page.dashboardConsole.tooltipQtyShareLine', {
              qty: numberText(data.salesQty),
              percent: percentText(data.salesQtyShare, 1)
            })}</div>`,
            `<div>${t('page.dashboardConsole.tooltipAvgUnitPrice', {
              price: amountText(data.avgPrice)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: items.map((item) => `¥${item.name}`),
        axisLine: { lineStyle: { color: splitColor } },
        axisTick: { show: false },
        axisLabel: { color: textColor, fontSize: 11 }
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
        axisLabel: {
          color: textColor,
          fontSize: 11,
          formatter: (value: number) => compactNumber(value)
        }
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 38,
          data: items.map((item, index) => ({
            value: Number(item.salesAmount),
            itemStyle: {
              color: new graphic.LinearGradient(0, 0, 0, 1, [
                {
                  offset: 0,
                  color: hexToRgba(primary, Math.min(0.95, 0.45 + index * 0.08)).rgba
                },
                { offset: 1, color: hexToRgba(primary, 0.18).rgba }
              ]),
              borderRadius: [6, 6, 0, 0]
            }
          })),
          label: {
            show: true,
            position: 'top',
            color: textColor,
            fontSize: 11,
            formatter: (params: unknown) => {
              const item = params as { dataIndex?: number }
              const data = item.dataIndex === undefined ? null : items[item.dataIndex]
              return data ? `${percentText(data.salesAmountShare, 1)}%` : ''
            }
          }
        }
      ]
    }
  }

  const buildAikucunChartOption = (): EChartsOption => {
    const trend = aikucunTrendPoints.value
    const primary = getCssVar('--el-color-primary') || '#409eff'
    const qtyColor = '#14DEBA'
    const textColor = getCssVar('--art-gray-600') || '#7987a1'
    const splitColor = getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
    return {
      animationDuration: 600,
      grid: { top: 48, right: 46, bottom: 24, left: 58 },
      legend: {
        top: 0,
        left: 'center',
        itemWidth: 14,
        itemHeight: 8,
        itemGap: 16,
        textStyle: { color: textColor, fontSize: 11 }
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
            `<div style="font-weight:600;margin-bottom:4px">${point.statDate}</div>`,
            `<div>${t('page.dashboardConsole.tooltipSalesAmount', {
              amount: amountText(point.salesAmount)
            })}</div>`,
            `<div>${t('page.dashboardConsole.tooltipQty', {
              qty: numberText(point.quantity)
            })}</div>`,
            `<div>${t('page.dashboardConsole.tooltipOrderCount', {
              count: numberText(point.orderCount)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: trend.map((point) => point.statDate.slice(5)),
        axisLine: { lineStyle: { color: splitColor } },
        axisTick: { show: false },
        axisLabel: { color: textColor, fontSize: 11 }
      },
      yAxis: [
        {
          type: 'value',
          name: t('page.dashboardConsole.kpi.salesAmount'),
          nameTextStyle: { color: textColor, fontSize: 11 },
          splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
          axisLabel: {
            color: textColor,
            fontSize: 11,
            formatter: (value: number) => compactNumber(value)
          }
        },
        {
          type: 'value',
          name: t('page.dashboardConsole.kpi.salesQty'),
          nameTextStyle: { color: textColor, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: {
            color: textColor,
            fontSize: 11,
            formatter: (value: number) => compactNumber(value)
          }
        }
      ],
      series: [
        {
          name: t('page.dashboardConsole.kpi.salesAmount'),
          type: 'bar',
          barMaxWidth: 16,
          data: trend.map((point) => Number(point.salesAmount)),
          itemStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: hexToRgba(primary, 0.85).rgba },
              { offset: 1, color: hexToRgba(primary, 0.25).rgba }
            ]),
            borderRadius: [3, 3, 0, 0]
          }
        },
        {
          name: t('page.dashboardConsole.kpi.salesQty'),
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          data: trend.map((point) => Number(point.quantity)),
          lineStyle: { width: 2, color: qtyColor },
          itemStyle: { color: qtyColor }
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
      if (main.value?.trend?.length) {
        initChart(buildChartOption())
      }
      if (categories.value.length) {
        initCategoryChart(buildCategoryChartOption())
      }
      if (priceBands.value.length) {
        initPriceChart(buildPriceChartOption())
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

  const loadAikucun = async () => {
    aikucunLoading.value = true
    aikucunForbidden.value = false
    aikucunError.value = ''
    try {
      const [todayData, trendData] = await Promise.all([
        fetchAikucunSalesOverview({ startDate: today, endDate: today }),
        fetchAikucunSalesOverview({ startDate: trendStartDate, endDate: today }).catch(() => null)
      ])
      aikucunData.value = todayData
      aikucunTrend.value = trendData
      await nextTick()
      if (aikucunTrendPoints.value.length) {
        initAikucunChart(buildAikucunChartOption())
      }
    } catch (e: any) {
      aikucunData.value = null
      aikucunTrend.value = null
      if (e?.code === 403) aikucunForbidden.value = true
      else aikucunError.value = e?.message || t('page.dashboardConsole.loadFailed')
    } finally {
      aikucunLoading.value = false
    }
  }

  onMounted(() => {
    loadDashboard()
    if (canViewAikucun.value) loadAikucun()
  })

  // 用户信息晚于页面就绪时补加载爱库存数据（无权限则始终不请求、不展示）
  watch(canViewAikucun, (allowed, prev) => {
    if (allowed && !prev && !aikucunLoading.value) loadAikucun()
  })
</script>

<style lang="scss" scoped>
  .dashboard-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  /* 无爱库存模块时，唯品会销售分析占满整屏 */
  .dashboard-page.single-module {
    min-height: var(--art-full-height);

    .dashboard-body {
      flex: 1;
      min-height: 0;
    }

    .main-card {
      flex: 1;
      min-height: 0;
    }

    .main-body {
      flex: 1;
      min-height: 0;
      grid-template-rows: minmax(0, 1fr);
    }

    .main-chart {
      flex: 1;
      height: auto;
      min-height: 160px;
    }

    .analysis-grid {
      flex: 1;
      min-height: 0;
      grid-template-rows: minmax(0, 1fr);
    }

    .analysis-card {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }

    .analysis-chart {
      flex: 1;
      height: auto;
      min-height: 200px;
    }
  }

  .welcome-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding: 22px 26px;
  }

  .welcome-title {
    margin: 0;
    font-size: 22px;
    font-weight: 500;
    color: var(--art-gray-800);
  }

  .welcome-sub {
    margin: 6px 0 0;
    font-size: 13px;
    color: var(--art-gray-600);
  }

  .welcome-side {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
  }

  .today-text {
    font-size: 13px;
    color: var(--art-gray-600);
  }

  .welcome-actions {
    display: flex;
    gap: 10px;
  }

  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .section-title {
    display: flex;
    align-items: center;
    gap: 10px;

    h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      color: var(--art-gray-800);
    }
  }

  .section-sub {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .section-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .detail-link {
    text-decoration: none;
  }

  .dashboard-body {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 200px;
  }

  .main-card {
    display: flex;
    flex-direction: column;
    padding: 14px 16px 10px;
  }

  .main-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .main-title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .main-sub {
    font-size: 12px;
    font-weight: 400;
    color: var(--art-gray-600);
  }

  .main-change {
    display: flex;
    flex-shrink: 0;
    align-items: baseline;
    gap: 6px;

    .change-label {
      font-size: 12px;
      color: var(--art-gray-600);
    }

    strong {
      font-size: 16px;
    }
  }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 8px;
    margin-top: 10px;
  }

  .kpi-card {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: 7px 10px;
    background: var(--el-fill-color-lighter, #f7f8fa);
    border-radius: var(--art-radius-md);
  }

  .kpi-label {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .kpi-value {
    overflow: hidden;
    font-size: 16px;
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

  .main-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(340px, 0.55fr);
    gap: 16px;
    align-items: stretch;
    margin-top: 10px;
  }

  .main-body.single-body {
    grid-template-columns: minmax(0, 1fr);
  }

  .chart-block {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .chart-head {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .chart-unit {
    color: var(--art-gray-600);
    opacity: 0.7;
  }

  .main-chart {
    width: 100%;
    height: 140px;
    margin-top: 2px;
  }

  .side-column {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    padding-left: 16px;
    border-left: 1px solid var(--el-border-color-lighter, var(--art-gray-200));
  }

  .side-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 2px;

    h3 {
      margin: 0;
      font-size: 13px;
      font-weight: 600;
      color: var(--art-gray-800);
    }

    span {
      font-size: 11px;
      color: var(--art-gray-600);
    }
  }

  .branch-list {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: 6px;
    min-height: 0;
  }

  .branch-card {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
    padding: 5px 10px;
    overflow: hidden;
    background: var(--el-fill-color-lighter, #f7f8fa);
    border-radius: var(--art-radius-sm);
  }

  .branch-name {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 5px;
    max-width: 40%;
    overflow: hidden;
    font-size: 12px;
    font-weight: 600;
    color: var(--art-gray-800);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .branch-dot {
    display: inline-block;
    flex-shrink: 0;
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }

  .branch-share {
    flex-shrink: 0;
    font-size: 11px;
    color: var(--art-gray-600);
  }

  .branch-amount {
    flex-shrink: 0;
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-800);
    font-variant-numeric: tabular-nums;
  }

  .branch-meta {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 11px;
    color: var(--art-gray-600);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .change-text {
    flex-shrink: 0;
    font-size: 11px;
  }

  .total-card {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 8px;
    padding: 6px 10px;
    background: var(--el-fill-color-lighter, #f7f8fa);
    border-radius: var(--art-radius-sm);
  }

  .total-head {
    font-size: 11px;
    color: var(--art-gray-600);
  }

  .total-amount {
    font-size: 15px;
    font-weight: 600;
    color: var(--art-gray-800);
    font-variant-numeric: tabular-nums;
  }

  .total-meta {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 11px;
    color: var(--art-gray-600);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .analysis-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .analysis-grid.single {
    grid-template-columns: minmax(0, 1fr);
  }

  .analysis-card {
    min-width: 0;
    padding: 12px 16px 4px;
  }

  .analysis-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;

    h3 {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      color: var(--art-gray-800);
    }

    > div span {
      display: block;
      margin-top: 2px;
      font-size: 11px;
      color: var(--art-gray-600);
    }
  }

  .analysis-total {
    font-size: 12px;
    font-weight: 600;
    color: var(--el-color-primary);
    white-space: nowrap;
  }

  .analysis-chart {
    width: 100%;
    height: 180px;
    margin-top: 2px;
  }

  .change-text.up,
  .kpi-sub.up,
  .main-change.up strong {
    color: var(--el-color-danger, #f56c6c);
  }

  .change-text.down,
  .kpi-sub.down,
  .main-change.down strong {
    color: var(--el-color-success, #67c23a);
  }

  .change-text.flat,
  .kpi-sub.flat,
  .main-change.flat strong {
    color: var(--art-gray-600);
  }

  .empty-card {
    padding: 48px;
    text-align: center;
    color: var(--art-gray-600);
  }

  .aikucun-section {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .aikucun-card {
    padding: 16px 18px;
  }

  .aikucun-empty {
    padding: 24px;
    font-size: 13px;
    color: var(--art-gray-600);
    text-align: center;
  }

  .aikucun-kpis {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 8px;
  }

  .aikucun-kpi {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    padding: 8px 10px;
    background: var(--el-fill-color-lighter, #f7f8fa);
    border-radius: var(--art-radius-md);
  }

  .aikucun-kpi-amount .kpi-value {
    color: var(--el-color-primary);
  }

  .aikucun-body {
    display: grid;
    grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr);
    gap: 16px;
    margin-top: 12px;
  }

  .aikucun-chart-block {
    min-width: 0;
  }

  .aikucun-chart {
    width: 100%;
    height: 180px;
    margin-top: 4px;
  }

  .aikucun-rank {
    min-width: 0;
    padding: 10px 12px;
    background: var(--el-fill-color-lighter, #f7f8fa);
    border-radius: var(--art-radius-md);
  }

  .rank-title {
    margin-bottom: 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .rank-row + .rank-row {
    margin-top: 6px;
  }

  .rank-empty {
    padding: 10px 0 4px;
    font-size: 12px;
    color: var(--art-gray-600);
    text-align: center;
  }

  .rank-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
  }

  .rank-name {
    overflow: hidden;
    color: var(--art-gray-700, var(--art-gray-800));
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .rank-value {
    flex-shrink: 0;
    font-weight: 600;
    color: var(--art-gray-800);
    font-variant-numeric: tabular-nums;
  }

  .rank-bar {
    height: 4px;
    margin-top: 4px;
    overflow: hidden;
    background: var(--el-fill-color, var(--art-gray-200));
    border-radius: var(--art-radius-2xs);

    i {
      display: block;
      height: 100%;
      background: var(--el-color-primary);
      border-radius: var(--art-radius-2xs);
    }
  }

  @media (max-width: 1100px) {
    .analysis-grid {
      grid-template-columns: 1fr;
    }

    .kpi-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .main-body {
      grid-template-columns: 1fr;
    }

    .side-column {
      padding-top: 10px;
      padding-left: 0;
      border-top: 1px solid var(--el-border-color-lighter, var(--art-gray-200));
      border-left: none;
    }

    .branch-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      justify-content: initial;
    }

    .aikucun-kpis {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .aikucun-body {
      grid-template-columns: 1fr;
    }

    .aikucun-chart-block {
      grid-column: auto;
    }
  }

  @media (max-width: 720px) {
    .welcome-card {
      flex-direction: column;
      align-items: flex-start;
    }

    .welcome-side {
      align-items: flex-start;
    }

    .section-head {
      flex-direction: column;
      align-items: flex-start;
    }

    .main-head {
      flex-wrap: wrap;
    }

    .kpi-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .branch-list {
      grid-template-columns: 1fr;
    }

    .aikucun-kpis {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .aikucun-body {
      grid-template-columns: 1fr;
    }

    .aikucun-chart-block {
      grid-column: auto;
    }
  }
</style>
