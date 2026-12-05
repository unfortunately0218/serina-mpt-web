<!-- 罗盘数据分析：唯品会第三方销售渠道分析 -->
<template>
  <div class="analysis-page channel-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassChannel.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.compassChannel.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.compassChannel.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.compassChannel.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.compassChannel.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.compassChannel.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.compassChannel.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.compassChannel.to')"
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
        </ElFormItem>
        <ElFormItem v-if="overview?.startDate" class="range-item">
          <span class="range-tip">
            {{
              $t('page.compassChannel.dataRange', {
                start: overview.startDate,
                end: overview.endDate
              })
            }}
          </span>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="!canView" shadow="never" class="empty-card">
        <ElEmpty :description="$t('page.compassChannel.forbiddenTip')" />
      </ElCard>
      <ElCard v-else-if="errorText" shadow="never" class="empty-card">
        <ElEmpty :description="errorText" />
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="$t('page.compassChannel.emptyText')" />
      </ElCard>
      <template v-else-if="overview">
        <div class="kpi-grid">
          <div class="kpi-card kpi-amount">
            <div class="kpi-label">{{ $t('page.compassChannel.salesAmount') }}</div>
            <div class="kpi-value">¥{{ compactAmount(overview.totalAmount) }}</div>
            <div class="kpi-sub">
              {{ $t('page.compassChannel.netSales') }}：¥{{ compactAmount(totalNetAmount) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassChannel.salesQty') }}</div>
            <div class="kpi-value">{{ compactNumber(overview.totalQty) }}</div>
            <div class="kpi-sub">{{ $t('page.compassChannel.unitPrice') }}：¥{{ compactAmount(avgPrice) }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassChannel.customerCount') }}</div>
            <div class="kpi-value">{{ compactNumber(overview.totalCustomers) }}</div>
            <div class="kpi-sub">{{ $t('page.compassChannel.customerSub') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassChannel.channelCount') }}</div>
            <div class="kpi-value">{{ compactNumber(channelRows.length) }}</div>
            <div class="kpi-sub">{{ $t('page.compassChannel.channelSub') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassChannel.topChannel') }}</div>
            <div class="kpi-value top-channel">{{ topChannelName }}</div>
            <div class="kpi-sub" v-if="topChannel">
              ¥{{ compactAmount(topChannel.salesAmount) }} · {{ percentText(topChannel.share, 1) }}%
            </div>
          </div>
        </div>

        <div class="chart-grid">
          <ElCard shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassChannel.shareTitle') }}</h3>
                <span>{{ $t('page.compassChannel.shareSub') }}</span>
              </div>
              <span class="card-total">
                {{ $t('page.compassChannel.cardTotal', { amount: compactAmount(overview.totalAmount) }) }}
              </span>
            </div>
            <div ref="shareChartRef" class="sub-chart"></div>
          </ElCard>

          <ElCard shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassChannel.trendTitle') }}</h3>
                <span>{{ $t('page.compassChannel.trendSub') }}</span>
              </div>
            </div>
            <div ref="trendChartRef" class="sub-chart"></div>
          </ElCard>
        </div>

        <ElCard shadow="never" class="table-card">
          <div class="table-head">
            <div>
              <h3>{{ $t('page.compassChannel.tableTitle') }}</h3>
              <span>{{ $t('page.compassChannel.tableSub', { total: channelRows.length }) }}</span>
            </div>
          </div>
          <ElTable :data="channelRows" stripe border max-height="460">
            <ElTableColumn type="index" width="58" align="center" label="#" />
            <ElTableColumn
              prop="channelName"
              :label="$t('page.compassChannel.channelName')"
              min-width="180"
              show-overflow-tooltip
            />
            <ElTableColumn
              prop="salesAmount"
              :label="$t('page.compassChannel.salesAmount')"
              min-width="130"
              align="right"
              sortable
            >
              <template #default="{ row }">¥{{ amountText(row.salesAmount) }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="share"
              :label="$t('page.compassChannel.share')"
              min-width="150"
              align="right"
              sortable
            >
              <template #default="{ row }">
                <div class="share-cell">
                  <span>{{ percentText(row.share, 1) }}%</span>
                  <ElProgress
                    :percentage="Math.min(100, Number(row.share) || 0)"
                    :show-text="false"
                    :stroke-width="4"
                  />
                </div>
              </template>
            </ElTableColumn>
            <ElTableColumn
              prop="salesQty"
              :label="$t('page.compassChannel.salesQty')"
              min-width="100"
              align="right"
              sortable
            >
              <template #default="{ row }">{{ numberText(row.salesQty) }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="customerCount"
              :label="$t('page.compassChannel.customerCount')"
              min-width="100"
              align="right"
              sortable
            >
              <template #default="{ row }">{{ numberText(row.customerCount) }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="activeMsns"
              :label="$t('page.compassChannel.activeMsns')"
              min-width="100"
              align="right"
              sortable
            >
              <template #default="{ row }">{{ numberText(row.activeMsns) }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="avgPrice"
              :label="$t('page.compassChannel.unitPrice')"
              min-width="110"
              align="right"
              sortable
            >
              <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
            </ElTableColumn>
          </ElTable>
        </ElCard>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onMounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { type EChartsOption } from '@/plugins/echarts'
  import { getCssVar, compactAmount, compactNumber } from '@/utils/ui'
  import { useChart } from '@/hooks/core/useChart'
  import { useQuickDateRange } from '@/hooks/core/useQuickDateRange'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    fetchVipExternalChannelDaily,
    fetchVipExternalOverview,
    type VipExternalChannelDailyRow,
    type VipExternalOverview
  } from '@/api/ecommerce'

  defineOptions({ name: 'CompassAnalysisChannel' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canView = computed(() => hasPermission('compass:analysis:channel:view'))
  const { quickKey, customRange, isCustom, range, shortcuts, validate } =
    useQuickDateRange('30')

  const loading = ref(false)
  const errorText = ref('')
  const overview = ref<VipExternalOverview | null>(null)
  const channelDaily = ref<VipExternalChannelDailyRow[]>([])

  const { chartRef: shareChartRef, initChart: initShareChart } = useChart()
  const { chartRef: trendChartRef, initChart: initTrendChart } = useChart()

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })
  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  const percentText = (value?: number | null, digits = 1) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    })

  const totalNetAmount = computed(() =>
    (overview.value?.daily ?? []).reduce(
      (sum, row) => sum + Number(row.netSalesAmount ?? 0),
      0
    )
  )
  const avgPrice = computed(() => {
    const data = overview.value
    if (!data || !data.totalQty) return 0
    return Number(data.totalAmount) / Number(data.totalQty)
  })

  const channelRows = computed(() => {
    const data = overview.value
    if (!data) return []
    const total = Number(data.totalAmount || 0)
    return [...(data.channels ?? [])]
      .map((row) => ({
        ...row,
        share: total > 0 ? (Number(row.salesAmount) / total) * 100 : 0,
        avgPrice: row.salesQty > 0 ? Number(row.salesAmount) / Number(row.salesQty) : 0
      }))
      .sort((a, b) => Number(b.salesAmount) - Number(a.salesAmount))
  })

  const topChannel = computed(() => channelRows.value[0])
  const topChannelName = computed(() => topChannel.value?.channelName || '-')
  const hasData = computed(
    () => Boolean(overview.value) && channelRows.value.length > 0
  )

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

  const palette = ['#409EFF', '#14DEBA', '#FFAF20', '#FA8A6C', '#7B61FF', '#4ABEFF']

  const buildShareOption = (): EChartsOption => {
    const { primary, text } = chartTheme()
    const items = channelRows.value
    return {
      animationDuration: 600,
      color: [primary, ...palette.slice(1)],
      tooltip: {
        trigger: 'item',
        ...tooltipStyle(),
        formatter: (params: any) => {
          const value = Number(params?.value ?? 0)
          return [
            `<div style="font-weight:600;margin-bottom:4px">${params?.name ?? ''}</div>`,
            `<div>${t('page.compassChannel.tooltipAmount', { value: amountText(value) })}</div>`,
            `<div>${t('page.compassChannel.tooltipShare', {
              share: percentText(params?.percent ?? 0, 1)
            })}</div>`
          ].join('')
        }
      },
      legend: {
        orient: 'vertical',
        right: 0,
        top: 'middle',
        itemWidth: 10,
        itemHeight: 10,
        itemGap: 10,
        type: 'scroll',
        textStyle: { color: text, fontSize: 11 },
        formatter: (name: string) => (name.length > 9 ? `${name.slice(0, 9)}…` : name)
      },
      series: [
        {
          type: 'pie',
          radius: ['46%', '70%'],
          center: ['38%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: 'transparent', borderWidth: 2 },
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 12,
              fontWeight: 600,
              formatter: (params: any) => `${params?.name ?? ''}\n${percentText(params?.percent, 1)}%`
            }
          },
          data: items.map((item) => ({
            name: item.channelName,
            value: Number(item.salesAmount)
          }))
        }
      ]
    }
  }

  const dateList = () => {
    const start = overview.value?.startDate
    const end = overview.value?.endDate
    if (!start || !end) return []
    const dates: string[] = []
    const current = new Date(`${start}T00:00:00Z`)
    const stop = new Date(`${end}T00:00:00Z`)
    while (current.getTime() <= stop.getTime()) {
      dates.push(current.toISOString().slice(0, 10))
      current.setUTCDate(current.getUTCDate() + 1)
    }
    return dates
  }

  const buildTrendOption = (): EChartsOption => {
    const dates = dateList()
    const channels = channelRows.value.slice(0, 6)
    const byChannel = new Map<string, Map<string, number>>()
    channelDaily.value.forEach((row) => {
      if (!byChannel.has(row.channelName)) byChannel.set(row.channelName, new Map())
      byChannel.get(row.channelName)!.set(row.statDate, Number(row.salesAmount ?? 0))
    })
    const { text, split } = chartTheme()
    return {
      animationDuration: 500,
      grid: { top: 38, left: 8, right: 8, bottom: 8, containLabel: true },
      legend: {
        top: 0,
        left: 'center',
        itemWidth: 10,
        itemHeight: 10,
        itemGap: 14,
        type: 'scroll',
        textStyle: { color: text, fontSize: 11 }
      },
      tooltip: {
        trigger: 'axis',
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const date = (list[0] as { axisValue?: string })?.axisValue ?? ''
          const rows = list
            .map(
              (item: any) =>
                `<div>${item.marker ?? ''}${item.seriesName}：¥${amountText(item.value)}</div>`
            )
            .join('')
          return `<div style="font-weight:600;margin-bottom:4px">${date}</div>${rows}`
        }
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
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
        splitLine: { lineStyle: { color: split, type: 'dashed' } },
        axisLabel: {
          color: text,
          fontSize: 11,
          formatter: (value: number) => compactAmount(value)
        }
      },
      series: channels.map((channel, index) => ({
        name: channel.channelName,
        type: 'line',
        smooth: true,
        symbolSize: 4,
        data: dates.map((date) => byChannel.get(channel.channelName)?.get(date) ?? 0),
        itemStyle: { color: palette[index % palette.length] },
        lineStyle: { width: 2 }
      }))
    }
  }

  const renderCharts = () => {
    if (!overview.value) return
    if (channelRows.value.length) {
      initShareChart(buildShareOption())
      initTrendChart(buildTrendOption(), dateList().length === 0)
    }
  }

  const load = async () => {
    if (!canView.value) return
    if (!range.value?.startDate || !range.value?.endDate) return
    loading.value = true
    errorText.value = ''
    try {
      const [overviewData, dailyData] = await Promise.all([
        fetchVipExternalOverview(range.value.startDate, range.value.endDate, 50),
        fetchVipExternalChannelDaily(range.value.startDate, range.value.endDate)
      ])
      overview.value = overviewData
      channelDaily.value = dailyData
      await nextTick()
      renderCharts()
    } catch (error) {
      overview.value = null
      channelDaily.value = []
      errorText.value =
        (error as Error)?.message || t('page.compassChannel.loadFailed')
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

  onMounted(() => {
    if (canView.value) load()
  })
</script>

<style lang="scss" scoped src="./channel.scss"></style>
