<!-- 指标趋势迷你折线：同一分段内对比两个货号的逐日走势 -->
<template>
  <ElTooltip placement="top" effect="dark" :show-after="120" popper-class="spark-tooltip">
    <template #content>
      <div class="spark-tip">
        <div class="spark-tip__row spark-tip__row--head">
          <span class="spark-tip__date">天</span>
          <span v-for="item in series" :key="item.name" class="spark-tip__value">
            <i class="spark-tip__dot" :style="{ background: item.color }" />
            {{ item.name }}
          </span>
        </div>
        <div class="spark-tip__row spark-tip__row--range">
          <span class="spark-tip__date" />
          <span v-for="item in series" :key="item.name" class="spark-tip__value">
            {{ dateRange(item.dates) }}
          </span>
        </div>
        <div v-for="index in rowCount" :key="index" class="spark-tip__row">
          <span class="spark-tip__date">D{{ index }}</span>
          <span
            v-for="item in series"
            :key="item.name"
            class="spark-tip__value"
            :title="item.dates[index - 1]"
          >
            {{ formatValue(item.values[index - 1] ?? null) }}
          </span>
        </div>
      </div>
    </template>

    <div class="spark">
      <svg class="spark__svg" viewBox="0 0 400 44" preserveAspectRatio="none">
        <line x1="0" y1="43" x2="400" y2="43" class="spark__baseline" />
        <polyline
          v-for="item in paths"
          :key="item.name"
          :points="item.points"
          class="spark__line"
          :style="{ stroke: item.color }"
        />
        <circle
          v-for="item in paths"
          v-show="item.last"
          :key="`${item.name}-dot`"
          :cx="item.last?.x"
          :cy="item.last?.y"
          r="2"
          :style="{ fill: item.color }"
        />
      </svg>
      <div class="spark__axis">
        <span>D1</span>
        <span>D{{ rowCount }}</span>
      </div>
    </div>
  </ElTooltip>
</template>

<script setup lang="ts">
  import { computed } from 'vue'
  import { ElTooltip } from 'element-plus'

  interface SparkSeries {
    name: string
    color: string
    values: (number | null)[]
    dates: string[]
  }

  const props = defineProps<{
    series: SparkSeries[]
    formatValue: (value: number | null) => string
  }>()

  const VIEW_WIDTH = 400
  const VIEW_HEIGHT = 44
  const PAD_Y = 4

  const rowCount = computed(() =>
    props.series.reduce((max, item) => Math.max(max, item.values.length), 0)
  )

  const dateRange = (dates: string[]) =>
    dates.length ? `${dates[0]?.slice(5)} ~ ${dates[dates.length - 1]?.slice(5)}` : '-'

  const maxValue = computed(() => {
    let max = 0
    props.series.forEach((item) => {
      item.values.forEach((value) => {
        if (value !== null && Number.isFinite(value)) max = Math.max(max, value)
      })
    })
    return max
  })

  /** 按空值断线，避免把无数据的日期错误连成 0 */
  const paths = computed(() =>
    props.series.map((item) => {
      const count = item.values.length
      const stepX = count > 1 ? VIEW_WIDTH / (count - 1) : 0
      const max = maxValue.value
      const pointAt = (index: number, value: number) => ({
        x: count > 1 ? index * stepX : VIEW_WIDTH / 2,
        y:
          VIEW_HEIGHT -
          PAD_Y -
          (max > 0 ? value / max : 0) * (VIEW_HEIGHT - PAD_Y * 2)
      })
      const segments: string[] = []
      let current: string[] = []
      item.values.forEach((value, index) => {
        if (value === null || !Number.isFinite(value)) {
          if (current.length) segments.push(current.join(' '))
          current = []
          return
        }
        const point = pointAt(index, value)
        current.push(`${point.x.toFixed(1)},${point.y.toFixed(1)}`)
      })
      if (current.length) segments.push(current.join(' '))
      const lastIndex = item.values.reduce<number>(
        (acc, value, index) => (value !== null && Number.isFinite(value) ? index : acc),
        -1
      )
      const last = lastIndex >= 0 ? pointAt(lastIndex, item.values[lastIndex] as number) : null
      return { name: item.name, color: item.color, points: segments.join(' '), last }
    })
  )
</script>

<style lang="scss" scoped>
  .spark {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
  }

  .spark__svg {
    display: block;
    width: 100%;
    height: 44px;
    overflow: visible;
  }

  .spark__baseline {
    stroke: var(--el-border-color-lighter);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }

  .spark__line {
    fill: none;
    stroke-width: 1.6;
    stroke-linejoin: round;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }

  .spark__axis {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    line-height: 1.2;
    color: var(--el-text-color-secondary);
  }
</style>

<style lang="scss">
  .spark-tooltip {
    max-height: 300px;
    overflow: auto;
  }

  .spark-tip {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    line-height: 1.5;
  }

  .spark-tip__row {
    display: flex;
    gap: 12px;
    white-space: nowrap;
  }

  .spark-tip__row--head {
    font-weight: 600;
  }

  .spark-tip__row--range {
    font-size: 11px;
    opacity: 0.75;
  }

  .spark-tip__date {
    min-width: 44px;
    opacity: 0.8;
  }

  .spark-tip__value {
    display: inline-flex;
    gap: 4px;
    align-items: center;
    min-width: 84px;
  }

  .spark-tip__dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }
</style>
