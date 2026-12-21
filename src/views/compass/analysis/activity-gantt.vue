<template>
  <div class="activity-gantt">
    <!-- 筛选 -->
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassActivityGantt.keyword')">
          <ElInput
            v-model="keyword"
            :placeholder="$t('page.compassActivityGantt.keywordPlaceholder')"
            clearable
            style="width: 220px"
            @keyup.enter="loadData"
            @clear="loadData"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityGantt.mainPlanId')">
          <BatchSearchInput
            v-model="mainPlanIds"
            :title="$t('page.compassActivityGantt.mainPlanId')"
            :placeholder="$t('page.compassActivityGantt.batchPlaceholder')"
            @search="loadData"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityGantt.subPlanId')">
          <BatchSearchInput
            v-model="subPlanIds"
            :title="$t('page.compassActivityGantt.subPlanId')"
            :placeholder="$t('page.compassActivityGantt.batchPlaceholder')"
            @search="loadData"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityGantt.activityType')">
          <ElSelect
            v-model="activityType"
            clearable
            :placeholder="$t('page.compassActivityGantt.allTypes')"
            style="width: 150px"
            @change="loadData"
          >
            <ElOption v-for="item in options.activityTypes" :key="item" :label="item" :value="item" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityGantt.priceLevel')">
          <ElSelect
            v-model="priceLevel"
            clearable
            :placeholder="$t('page.compassActivityGantt.allLevels')"
            style="width: 150px"
            @change="loadData"
          >
            <ElOption
              v-for="item in options.priceLevels"
              :key="item"
              :label="levelLabel(item)"
              :value="item"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="loadData">
            {{ $t('page.common.search') }}
          </ElButton>
          <ElButton @click="onReset">{{ $t('page.compassActivityGantt.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElCard v-loading="loading" shadow="never" class="gantt-card">
      <div class="gantt-head">
        <div class="gantt-head__text">
          <h3>{{ $t('menus.compass.analysisActivityGantt') }}</h3>
          <p>{{ $t('page.compassActivityGantt.rowHint') }}</p>
        </div>
        <div class="gantt-meta">
          <span>
            {{
              $t('page.compassActivityGantt.total', {
                count: plans.length,
                types: typeCount
              })
            }}
          </span>
          <ElButton
            v-if="canExport"
            type="primary"
            plain
            :icon="Download"
            :loading="exporting"
            :disabled="plans.length === 0"
            @click="onExport"
          >
            {{ $t('page.compassActivityGantt.exportGantt') }}
          </ElButton>
        </div>
      </div>

      <div v-if="plans.length > 0" class="gantt-body">
        <div
          class="lane-axis"
          :style="{ width: `${LANE_AXIS_WIDTH}px`, height: `${chartMetrics.height}px` }"
        >
          <div class="lane-axis__head" :style="{ height: `${GRID_TOP}px` }"></div>
          <div
            v-for="(label, index) in layout?.laneLabels ?? []"
            :key="index"
            class="lane-axis__row"
            :style="{ height: `${LANE_HEIGHT}px` }"
          >
            <span
              v-if="label"
              class="lane-axis__badge"
              :style="laneBadgeStyle(label)"
              :title="label"
            >
              {{ label }}
            </span>
          </div>
        </div>
        <div
          ref="chartScrollRef"
          class="chart-scroll"
          @wheel="onChartWheel"
          @scroll.passive="rememberScroll"
        >
          <div
            ref="chartRef"
            class="gantt-chart"
            :style="{ width: `${chartMetrics.width}px`, height: `${chartMetrics.height}px` }"
          ></div>
        </div>
      </div>

      <ElEmpty
        v-if="!loading && plans.length === 0"
        :description="$t('page.compassActivityGantt.empty')"
        :image-size="88"
      />
    </ElCard>

    <ElDialog
      v-model="detailVisible"
      :title="$t('page.compassActivityGantt.detailTitle')"
      width="600px"
      append-to-body
      class="plan-detail-dialog"
    >
      <div v-if="detailPlan" class="detail-list">
        <div v-for="item in detailItems" :key="item.key" class="detail-row">
          <span class="detail-row__label">{{ item.label }}</span>
          <span class="detail-row__value" :title="item.value">{{ item.value }}</span>
          <ElButton
            text
            size="small"
            class="detail-row__copy"
            :title="$t('page.compassActivityGantt.copy')"
            @click="copyValue(item.value)"
          >
            <ElIcon><CopyDocument /></ElIcon>
          </ElButton>
        </div>
      </div>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onActivated, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { ElMessage } from 'element-plus'
  import { CopyDocument, Download } from '@element-plus/icons-vue'
  import { graphic, type EChartsOption } from '@/plugins/echarts'
  import { useChart } from '@/hooks/core/useChart'
  import { usePermission } from '@/hooks/core/usePermission'
  import { getCssVar } from '@/utils/ui'
  import { copyText } from '@/utils/ui/clipboard'
  import { downloadStorageFile } from '@/utils/download'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import {
    exportActivityPlanGantt,
    fetchActivityPlanGantt,
    type VipActivityPlan,
    type VipActivityPlanGanttData,
    type VipActivityPlanParams
  } from '@/api/vip-activity-plan'

  defineOptions({ name: 'CompassAnalysisActivityGantt' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('compass:analysis:activity-gantt:export'))
  const { chartRef, initChart, handleResize, getChartInstance } = useChart()

  const DAY = 86400000
  /** 每天固定 80px；时间轴置于顶部，整图横向滚动 */
  const DAY_WIDTH = 80
  const LANE_HEIGHT = 28
  const GRID_TOP = 48
  const GRID_BOTTOM = 12
  const LANE_AXIS_WIDTH = 104
  /** 相邻活动条之间的间隔 */
  const BAR_GAP = 2
  const TYPE_PRIORITY = ['快抢活动', '专享价', '优享降', '闪降红包', '折扣券', '品牌券']
  const LEVEL_ORDER = ['特批活动', '超白金new', '白金等级', '黄金等级', '-']

  const TYPE_COLORS: Record<string, string> = {
    快抢活动: '#ef4444',
    专享价: '#3b82f6',
    优享降: '#8b5cf6',
    闪降红包: '#f97316',
    折扣券: '#14b8a6',
    品牌券: '#eab308'
  }

  const LEVEL_COLORS: Record<string, string> = {
    特批活动: '#000000',
    '超白金new': '#e60012',
    白金等级: '#3b82f6',
    黄金等级: '#e6a23c',
    '-': '#94a3b8'
  }

  const loading = ref(false)
  const keyword = ref('')
  const mainPlanIds = ref<string[]>([])
  const subPlanIds = ref<string[]>([])
  const activityType = ref('')
  const priceLevel = ref('')
  const plans = ref<VipActivityPlan[]>([])
  const chartScrollRef = ref<HTMLElement>()
  const options = reactive({
    activityTypes: [] as string[],
    priceLevels: [] as string[]
  })
  const detailVisible = ref(false)
  const detailPlan = ref<VipActivityPlan | null>(null)
  const exporting = ref(false)
  /** 与图表 series / dataIndex 对齐，主题刷新后仍能定位到活动 */
  const seriesPlans: VipActivityPlan[][] = []

  const typeColor = (type: string) => TYPE_COLORS[type] || '#64748b'
  const levelColor = (level: string) => LEVEL_COLORS[level] || '#64748b'
  const levelLabel = (level?: string | null) =>
    !level || level === '-'
      ? t('page.compassActivityGantt.levelUnclassified')
      : level

  /** 活动条标题：子计划名称 · 活动等级；未分级只显示名称 */
  const barTitle = (plan: VipActivityPlan) =>
    !plan.priceLevel || plan.priceLevel === '-'
      ? plan.subPlanName
      : `${plan.subPlanName} · ${plan.priceLevel}`

  /** 活动时间存储到秒，甘特图按真实起止时刻铺排 */
  const formatPlanTime = (value?: string | null) =>
    value ? value.slice(0, 19).replace('T', ' ') : ''

  /** 活动条内的时间文案：MM-DD HH:mm */
  const barTimeLabel = (value?: string | null) =>
    value ? value.slice(5, 16).replace('T', ' ') : ''

  const dayStart = (date: string) => {
    const [y, m, d] = date.slice(0, 10).split('-').map(Number)
    return new Date(y, (m || 1) - 1, d || 1).getTime()
  }

  /** 活动时间精确到秒；解析失败返回 null，由调用方退回按自然日处理 */
  const planTime = (value?: string | null) => {
    if (!value) return null
    const text = value.length <= 10 ? `${value.slice(0, 10)}T00:00:00` : value
    const time = new Date(text).getTime()
    return Number.isNaN(time) ? null : time
  }

  const dayStartOf = (time: number) => {
    const date = new Date(time)
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  }

  const dayCount = (start: string, end: string) =>
    Math.max(1, Math.round((dayStart(end) - dayStart(start)) / DAY) + 1)

  /** 时间轴范围：以最早活动所在自然日为起点，日内偏移向上取整成整天数 */
  const axisRange = (bars: LaneBar[]) => {
    const minMs = Math.min(...bars.map((bar) => bar.startMs))
    const maxMs = Math.max(...bars.map((bar) => bar.endMs))
    const minDay = dayStartOf(minMs)
    return {
      minDay,
      days: Math.max(1, Math.ceil((maxMs - minDay) / DAY - 1e-6))
    }
  }

  const openDetail = (plan: VipActivityPlan) => {
    detailPlan.value = plan
    detailVisible.value = true
  }

  const copyValue = async (value: string) => {
    const ok = await copyText(value)
    if (ok) ElMessage.success(t('page.compassActivityGantt.copySuccess'))
    else ElMessage.error(t('page.compassActivityGantt.copyFailed'))
  }

  /** 详情弹窗逐项展示，便于复制单个属性值 */
  const detailItems = computed(() => {
    const plan = detailPlan.value
    if (!plan) return []
    const dash = '-'
    return [
      {
        key: 'mainPlanId',
        label: t('page.compassActivityGantt.mainPlanId'),
        value: plan.mainPlanId || dash
      },
      {
        key: 'mainPlanName',
        label: t('page.compassActivityGantt.fieldMainPlanName'),
        value: plan.mainPlanName || dash
      },
      {
        key: 'activityDesc',
        label: t('page.compassActivityGantt.fieldActivityDesc'),
        value: plan.activityDesc || dash
      },
      {
        key: 'subPlanId',
        label: t('page.compassActivityGantt.subPlanId'),
        value: plan.subPlanId || dash
      },
      {
        key: 'subPlanName',
        label: t('page.compassActivityGantt.fieldSubPlanName'),
        value: plan.subPlanName || dash
      },
      {
        key: 'activityType',
        label: t('page.compassActivityGantt.activityType'),
        value: plan.activityType || dash
      },
      {
        key: 'priceLevel',
        label: t('page.compassActivityGantt.priceLevel'),
        value: levelLabel(plan.priceLevel)
      },
      {
        key: 'startDate',
        label: t('page.compassActivityGantt.fieldStartTime'),
        value: formatPlanTime(plan.startDate) || dash
      },
      {
        key: 'endDate',
        label: t('page.compassActivityGantt.fieldEndTime'),
        value: formatPlanTime(plan.endDate) || dash
      },
      {
        key: 'days',
        label: t('page.compassActivityGantt.fieldDays'),
        value: String(dayCount(plan.startDate, plan.endDate))
      },
      {
        key: 'remark',
        label: t('page.compassActivityGantt.tooltipRemark'),
        value: plan.remark || dash
      }
    ]
  })

  const typeCount = computed(() => new Set(plans.value.map((p) => p.activityType)).size)

  const formatMonthDay = (value: number) => {
    const date = new Date(value)
    const month = `${date.getMonth() + 1}`.padStart(2, '0')
    const day = `${date.getDate()}`.padStart(2, '0')
    return `${month}-${day}`
  }

  const escapeHtml = (value: unknown) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')

  interface LaneBar {
    plan: VipActivityPlan
    lane: number
    startMs: number
    endMs: number
  }

  interface LaneLayout {
    bars: LaneBar[]
    laneCount: number
    /** 每条泳道对应的类型名（仅类型带的第一行有值） */
    laneLabels: string[]
    /** 每条泳道对应的类型（空串表示同类型带的后续行） */
    laneTypes: string[]
    /** 类型带区间，用于交替底色 */
    bands: { start: number; end: number }[]
  }

  /** 同一活动类型贪心排入连续泳道；放不下时自动增加行数 */
  const buildLayout = (source: VipActivityPlan[]): LaneLayout => {
    const groups = new Map<string, VipActivityPlan[]>()
    source.forEach((plan) => {
      const type = plan.activityType || '其他'
      if (!groups.has(type)) groups.set(type, [])
      groups.get(type)!.push(plan)
    })
    const types = [
      ...TYPE_PRIORITY.filter((type) => groups.has(type)),
      ...[...groups.keys()].filter((type) => !TYPE_PRIORITY.includes(type)).sort()
    ]

    const bars: LaneBar[] = []
    const laneLabels: string[] = []
    const laneTypes: string[] = []
    const bands: { start: number; end: number }[] = []
    let cursor = 0

    types.forEach((type) => {
      const items = [...groups.get(type)!].sort(
        (a, b) =>
          (planTime(a.startDate) ?? 0) - (planTime(b.startDate) ?? 0) ||
          (planTime(a.endDate) ?? 0) - (planTime(b.endDate) ?? 0) ||
          a.subPlanName.localeCompare(b.subPlanName)
      )
      const laneFreeAt: number[] = []
      const localBars: { plan: VipActivityPlan; lane: number; startMs: number; endMs: number }[] =
        []
      items.forEach((plan) => {
        const startMs = planTime(plan.startDate) ?? dayStart(plan.startDate)
        // 时间精确到秒：同一时刻开始/结束的活动条首尾相接，不额外占用一天
        const endMs = Math.max(startMs, planTime(plan.endDate) ?? startMs + DAY)
        let lane = laneFreeAt.findIndex((freeAt) => freeAt <= startMs)
        if (lane === -1) {
          lane = laneFreeAt.length
          laneFreeAt.push(endMs)
        } else {
          laneFreeAt[lane] = endMs
        }
        localBars.push({ plan, lane, startMs, endMs })
      })
      const laneTotal = Math.max(1, laneFreeAt.length)
      bands.push({ start: cursor, end: cursor + laneTotal - 1 })
      for (let i = 0; i < laneTotal; i++) {
        laneLabels.push(i === 0 ? type : '')
        laneTypes.push(i === 0 ? type : '')
      }
      localBars.forEach((bar) => bars.push({ ...bar, lane: cursor + bar.lane }))
      cursor += laneTotal
    })

    return { bars, laneCount: cursor || 1, laneLabels, laneTypes, bands }
  }

  const buildTooltip = (data: any) => {
    const plan = data?.plan as VipActivityPlan | undefined
    if (!plan) return ''
    const days = dayCount(plan.startDate, plan.endDate)
    const rows = [
      `<div style="font-weight:600;font-size:13px;margin-bottom:6px">${escapeHtml(
        plan.subPlanName
      )}</div>`,
      `<div style="color:#6b7280;font-size:12px;line-height:1.7">${escapeHtml(
        t('page.compassActivityGantt.tooltipType')
      )}：${escapeHtml(plan.activityType)} · ${escapeHtml(
        t('page.compassActivityGantt.tooltipLevel')
      )}：${escapeHtml(levelLabel(plan.priceLevel))}</div>`,
      `<div style="color:#6b7280;font-size:12px;line-height:1.7">${escapeHtml(
        t('page.compassActivityGantt.tooltipMainPlan')
      )}：${escapeHtml(plan.mainPlanName || '-')}</div>`,
      `<div style="color:#6b7280;font-size:12px;line-height:1.7">${escapeHtml(
        t('page.compassActivityGantt.tooltipDate')
      )}：${escapeHtml(formatPlanTime(plan.startDate))} ~ ${escapeHtml(
        formatPlanTime(plan.endDate)
      )}（${days}天）</div>`,
      `<div style="color:#6b7280;font-size:12px;line-height:1.7;max-width:280px">${escapeHtml(
        t('page.compassActivityGantt.tooltipRemark')
      )}：${escapeHtml(plan.remark || t('page.compassActivityGantt.noRemark'))}</div>`
    ]
    return rows.join('')
  }

  const buildOption = (layout: LaneLayout): EChartsOption => {
    const text = getCssVar('--art-gray-700') || '#4b5563'
    const muted = getCssVar('--art-gray-500') || '#9ca3af'
    const split = getCssVar('--art-gray-200') || '#e5e7eb'

    const { minDay, days } = axisRange(layout.bars)
    const dayLabels = Array.from({ length: days }, (_, index) => {
      const date = new Date(minDay)
      date.setDate(date.getDate() + index)
      return formatMonthDay(date.getTime())
    })

    const levelSeries = LEVEL_ORDER.filter((level) =>
      layout.bars.some((bar) => (bar.plan.priceLevel || '-') === level)
    )
    const extraLevels = new Set<string>()
    layout.bars.forEach((bar) => {
      const level = bar.plan.priceLevel || '-'
      if (!LEVEL_ORDER.includes(level)) extraLevels.add(level)
    })
    levelSeries.push(...extraLevels)

    const makeRenderer =
      (colorOf: (plan: VipActivityPlan) => string, bars: Array<{ plan: VipActivityPlan }>) =>
      (params: any, api: any) => {
        const plan = bars[params.dataIndex]?.plan
        const color = plan ? colorOf(plan) : '#64748b'
        const lane = api.value(0) as number
        const startDay = api.value(1) as number
        const endDay = api.value(2) as number
        const start = api.coord([0, lane])
        // 类目轴会把小数取整，日内偏移直接按网格宽度换算成像素
        const dayWidth = (params.coordSys.width as number) / days
        const lanePx = api.size([0, 1])[1] as number
        const halfGap = BAR_GAP / 2
        // 行间与时间相邻的活动条之间都留 2px 间隔
        const barHeight = Math.max(8, lanePx - BAR_GAP)
        const shape = {
          x: params.coordSys.x + startDay * dayWidth + halfGap,
          y: start[1] - barHeight / 2,
          width: Math.max(2, (endDay - startDay) * dayWidth - BAR_GAP),
          height: barHeight,
          r: 3
        }
        const rectShape = graphic.clipRectByRect(shape, params.coordSys)
        if (!rectShape) return undefined
        const children: any[] = [
          {
            type: 'rect',
            shape: rectShape,
            style: { fill: color, opacity: 0.92 }
          }
        ]
        if (plan && rectShape.width >= 56) {
          const textX = rectShape.x + 7
          const textWidth = rectShape.width - 14
          const centerY = rectShape.y + rectShape.height / 2
          // 宽度足够时补充活动时间，不足时退化为只显示开始时间
          const range = `${barTimeLabel(plan.startDate)} ~ ${barTimeLabel(plan.endDate)}`
          const rangeText =
            rectShape.width >= 132
              ? range
              : rectShape.width >= 78
                ? barTimeLabel(plan.startDate)
                : ''
          children.push({
            type: 'text',
            style: {
              x: textX,
              y: rangeText ? centerY - 6 : centerY,
              text: barTitle(plan),
              fill: '#ffffff',
              font: '600 11px DIN, PingFang SC, Microsoft YaHei, sans-serif',
              verticalAlign: 'middle',
              width: textWidth,
              overflow: 'truncate'
            }
          })
          if (rangeText) {
            children.push({
              type: 'text',
              style: {
                x: textX,
                y: centerY + 6,
                text: rangeText,
                fill: 'rgba(255,255,255,0.85)',
                font: '400 10px DIN, PingFang SC, Microsoft YaHei, sans-serif',
                verticalAlign: 'middle',
                width: textWidth,
                overflow: 'truncate'
              }
            })
          }
        }
        return { type: 'group', children }
      }

    const series: any[] = [
      {
        // 类型带交替底色，垫在活动条下方
        name: '__bands__',
        type: 'custom',
        z: 0,
        silent: true,
        animation: false,
        tooltip: { show: false },
        data: layout.bands.map((band, index) => ({
          value: [0, band.start, band.end],
          index
        })),
        renderItem: (params: any, api: any) => {
          const startRow = api.value(1) as number
          const endRow = api.value(2) as number
          const coordSys = params.coordSys
          const rowHeight = coordSys.height / layout.laneCount
          const y = coordSys.y + startRow * rowHeight
          const height = (endRow - startRow + 1) * rowHeight
          return {
            type: 'rect',
            shape: { x: coordSys.x, y, width: coordSys.width, height },
            style: {
              fill:
                api.value(0) % 2 === 0
                  ? 'rgba(127,127,127,0.055)'
                  : 'rgba(127,127,127,0.015)'
            },
            silent: true
          }
        }
      }
    ]

    // 索引 0 为类型带底色系列，其后按 levelSeries 顺序对应活动条
    seriesPlans.length = 0
    seriesPlans.push([])

    levelSeries.forEach((level) => {
      const color = levelColor(level)
      const bars = layout.bars.filter((bar) => (bar.plan.priceLevel || '-') === level)
      // 没有活动等级时按活动类型着色
      const colorOf =
        level === '-'
          ? (plan: VipActivityPlan) => typeColor(plan.activityType)
          : () => color
      seriesPlans.push(bars.map((bar) => bar.plan))
      series.push({
        name: levelLabel(level),
        type: 'custom',
        z: 3,
        cursor: 'pointer',
        data: bars.map((bar) => ({
          value: [bar.lane, (bar.startMs - minDay) / DAY, (bar.endMs - minDay) / DAY],
          plan: bar.plan
        })),
        itemStyle: { color },
        renderItem: makeRenderer(colorOf, bars),
        emphasis: { itemStyle: { opacity: 1 } }
      })
    })

    return {
      animationDuration: 500,
      textStyle: {
        fontFamily: "'DIN', 'PingFang SC', 'Microsoft YaHei', sans-serif"
      },
      grid: { top: GRID_TOP, right: 0, bottom: GRID_BOTTOM, left: 0 },
      legend: {
        top: 6,
        left: 0,
        itemWidth: 12,
        itemHeight: 8,
        itemGap: 16,
        icon: 'roundRect',
        textStyle: { color: text, fontSize: 11 },
        // 未分类活动条按活动类型着色，不在等级图例中展示
        data: levelSeries.filter((level) => level !== '-').map((level) => levelLabel(level))
      },
      tooltip: {
        trigger: 'item',
        confine: true,
        backgroundColor: getCssVar('--art-bg-color-overlay') || '#ffffff',
        borderColor: split,
        borderWidth: 1,
        padding: [8, 12],
        textStyle: { color: text, fontSize: 12 },
        formatter: (params: any) => buildTooltip(params.data)
      },
      xAxis: {
        type: 'category',
        position: 'top',
        data: dayLabels,
        boundaryGap: true,
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: true, lineStyle: { color: split } },
        splitLine: { show: true, lineStyle: { color: split, type: 'dashed' } },
        axisLabel: {
          color: muted,
          fontSize: 11,
          interval: 0
        }
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: layout.laneLabels.map((_, index) => String(index)),
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false }
      },
      series
    }
  }

  const laneBadgeStyle = (type: string) => {
    const color = typeColor(type)
    return { color, backgroundColor: `${color}1f` }
  }

  /** 左侧固定行标签与图表共用同一套泳道布局 */
  const layout = computed(() => (plans.value.length ? buildLayout(plans.value) : null))

  const chartMetrics = computed(() => {
    const current = layout.value
    if (!current) return { width: 0, height: 320 }
    const { days } = axisRange(current.bars)
    return {
      width: days * DAY_WIDTH,
      height: current.laneCount * LANE_HEIGHT + GRID_TOP + GRID_BOTTOM
    }
  })

  /** 默认将今天定位在可视区域的 1/3 处，右侧留出更多时间给后续活动 */
  const scrollToToday = (attempt = 0) => {
    const el = chartScrollRef.value
    const current = layout.value
    if (!el || !current) return
    if (el.clientWidth <= 0 && attempt < 5) {
      requestAnimationFrame(() => scrollToToday(attempt + 1))
      return
    }
    const max = Math.max(0, el.scrollWidth - el.clientWidth)
    if (max <= 0) {
      el.scrollLeft = 0
      return
    }
    const { minDay } = axisRange(current.bars)
    const todayOffset = (dayStartOf(Date.now()) - minDay) / DAY
    const todayCenterX = (todayOffset + 0.5) * DAY_WIDTH
    const target = todayCenterX - el.clientWidth / 3
    el.scrollLeft = Math.min(max, Math.max(0, target))
  }

  /** keep-alive 切页会把 DOM 移出文档，浏览器随之清空滚动偏移，需自行记住离开前的位置 */
  let savedScrollLeft = 0

  const rememberScroll = () => {
    const el = chartScrollRef.value
    // 脱离文档或容器尚未铺开时 scrollLeft 无意义，写入会污染记录
    if (!el || !el.isConnected || el.scrollWidth <= el.clientWidth) return
    savedScrollLeft = el.scrollLeft
  }

  const restoreScroll = () => {
    const el = chartScrollRef.value
    if (!el) return
    const target = Math.min(savedScrollLeft, Math.max(0, el.scrollWidth - el.clientWidth))
    if (Math.abs(el.scrollLeft - target) > 1) el.scrollLeft = target
  }

  const onChartClick = (params: any) => {
    const plan =
      (params?.data?.plan as VipActivityPlan | undefined) ??
      seriesPlans[params?.seriesIndex]?.[params?.dataIndex]
    if (plan) openDetail(plan)
  }

  const bindChartClick = () => {
    const chart = getChartInstance()
    if (!chart) return
    chart.off('click', onChartClick)
    chart.on('click', onChartClick)
  }

  /** 筛选参数：甘特图与导出共用 */
  const buildParams = (): VipActivityPlanParams => ({
    keyword: keyword.value.trim() || undefined,
    mainPlanIds: mainPlanIds.value.length ? mainPlanIds.value : undefined,
    subPlanIds: subPlanIds.value.length ? subPlanIds.value : undefined,
    activityType: activityType.value || undefined,
    priceLevel: priceLevel.value || undefined
  })

  /** 导出甘特图 Excel：日期为列、活动为对应等级的彩色条，另附活动明细 */
  const onExport = async () => {
    if (!plans.value.length) {
      ElMessage.warning(t('page.compassActivityGantt.exportEmpty'))
      return
    }
    if (exporting.value) return
    exporting.value = true
    try {
      const file = await exportActivityPlanGantt(buildParams())
      downloadStorageFile(file)
      ElMessage.success(t('page.shared.exportSuccess'))
    } catch {
      // 拦截器已提示
    } finally {
      exporting.value = false
    }
  }

  /** 鼠标滚轮纵向滚动映射为时间轴横向平移；已在两端时放行，让页面正常滚动 */
  const onChartWheel = (event: WheelEvent) => {
    const el = chartScrollRef.value
    if (!el || !event.deltaY) return
    if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
    const max = el.scrollWidth - el.clientWidth
    if (max <= 0) return
    const next = Math.min(max, Math.max(0, el.scrollLeft + event.deltaY))
    if (next === el.scrollLeft) return
    el.scrollLeft = next
    event.preventDefault()
  }

  const renderChart = () => {
    const current = layout.value
    if (!current) return
    nextTick(() => {
      // 容器不可见时图表会惰性初始化，初始化完成后需重新绑定点击事件
      chartRef.value?.addEventListener('chartVisible', bindChartClick)
      initChart(buildOption(current))
      bindChartClick()
      handleResize()
      requestAnimationFrame(() => scrollToToday())
    })
  }

  const loadData = async () => {
    loading.value = true
    try {
      const data: VipActivityPlanGanttData = await fetchActivityPlanGantt(buildParams())
      plans.value = data?.plans ?? []
      options.activityTypes = data?.activityTypes ?? options.activityTypes
      options.priceLevels = data?.priceLevels ?? options.priceLevels
      renderChart()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.compassActivityGantt.loadFailed'))
    } finally {
      loading.value = false
    }
  }

  const onReset = () => {
    keyword.value = ''
    mainPlanIds.value = []
    subPlanIds.value = []
    activityType.value = ''
    priceLevel.value = ''
    loadData()
  }

  onMounted(loadData)

  onActivated(() => {
    // 先同步恢复避免闪回最前，下一帧再校正一次（图表 resize 后宽度才稳定）
    restoreScroll()
    nextTick(() => requestAnimationFrame(restoreScroll))
  })

  onBeforeUnmount(() => {
    chartRef.value?.removeEventListener('chartVisible', bindChartClick)
  })
</script>

<style scoped>
  .filter-card {
    margin-bottom: 16px;
  }

  .gantt-card {
    min-width: 0;
  }

  .gantt-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 8px;
  }

  .gantt-head__text h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .gantt-head__text p {
    max-width: 760px;
    margin: 4px 0 0;
    font-size: 12px;
    line-height: 1.6;
    color: var(--art-gray-600);
  }

  .gantt-meta {
    display: flex;
    flex: none;
    align-items: center;
    gap: 12px;
    font-family: 'DIN', sans-serif;
    font-size: 13px;
    color: var(--art-gray-600);
    white-space: nowrap;
  }

  .gantt-body {
    display: flex;
    align-items: flex-start;
    min-width: 0;
  }

  .lane-axis {
    flex: none;
    box-sizing: border-box;
    padding-right: 8px;
    overflow: hidden;
  }

  .lane-axis__row {
    display: flex;
    align-items: center;
  }

  .lane-axis__badge {
    max-width: 100%;
    padding: 2px 7px;
    overflow: hidden;
    font-size: 11px;
    font-weight: 600;
    line-height: 16px;
    white-space: nowrap;
    text-overflow: ellipsis;
    border-radius: var(--art-radius-xs);
  }

  .chart-scroll {
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: thin;
    scrollbar-color: var(--art-gray-400) transparent;
  }

  /* 显式绘制滚动条，避免系统悬浮式滚动条在图表上不可见、无法拖动 */
  .chart-scroll::-webkit-scrollbar {
    height: 10px;
  }

  .chart-scroll::-webkit-scrollbar-track {
    background: transparent;
  }

  .chart-scroll::-webkit-scrollbar-thumb {
    background: var(--art-gray-400);
    border-radius: var(--art-radius-sm);
  }

  .chart-scroll::-webkit-scrollbar-thumb:hover {
    background: var(--art-gray-500);
  }

  .gantt-chart {
    min-width: 0;
  }

  .detail-list {
    display: flex;
    flex-direction: column;
  }

  .detail-row {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 8px 0;
    border-bottom: 1px solid var(--art-gray-200);
  }

  .detail-row:last-child {
    border-bottom: none;
  }

  .detail-row__label {
    flex: none;
    width: 84px;
    font-size: 13px;
    line-height: 24px;
    color: var(--art-gray-600);
  }

  .detail-row__value {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    line-height: 24px;
    color: var(--art-gray-900);
    word-break: break-word;
    white-space: pre-wrap;
  }

  .detail-row__copy {
    flex: none;
    height: 24px;
    padding: 0 4px;
  }

  @media (max-width: 720px) {
    .gantt-head {
      flex-direction: column;
      gap: 6px;
    }
  }
</style>