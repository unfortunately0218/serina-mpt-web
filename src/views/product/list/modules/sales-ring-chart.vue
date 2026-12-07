<!-- 销量气泡圆环图：按平台占比 -->
<template>
  <div class="sales-ring-chart">
    <div class="ring-wrap">
      <svg viewBox="0 0 42 42" role="img">
        <circle class="ring__track" cx="21" cy="21" r="15.9155" />
        <circle
          v-for="seg in segments"
          :key="seg.key"
          class="ring__seg"
          cx="21"
          cy="21"
          r="15.9155"
          :stroke="seg.color"
          :stroke-dasharray="`${seg.percent} ${Math.max(0, 100 - seg.percent)}`"
          :stroke-dashoffset="-seg.start"
          transform="rotate(-90 21 21)"
        >
          <title>{{ seg.label || seg.key }} · {{ seg.qty }}（{{ Math.round(seg.percent) }}%）</title>
        </circle>
      </svg>
      <div class="ring-center">
        <strong>{{ total }}</strong>
        <span>{{ label }}</span>
      </div>
    </div>
    <div class="ring-legend">
      <div v-for="seg in segments" :key="seg.key" class="legend-item">
        <i :style="{ background: seg.color }"></i>
        <span class="legend-name" :title="seg.label || seg.key">{{ seg.label || seg.key }}</span>
        <span class="legend-qty">{{ seg.qty }}</span>
        <span class="legend-pct">{{ Math.round(seg.percent) }}%</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  interface RingSegment {
    key: string
    /** 展示名称：有店铺时为店铺名，否则平台名 */
    label?: string
    qty: number
    percent: number
    start: number
    color: string
  }

  defineProps<{
    total: number
    label: string
    segments: RingSegment[]
  }>()
</script>

<style lang="scss" scoped>
  .sales-ring-chart {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .ring-wrap {
    position: relative;
    width: 96px;
    height: 96px;
    flex: none;

    svg {
      width: 100%;
      height: 100%;
    }
  }

  .ring__track {
    fill: none;
    stroke: var(--el-fill-color);
    stroke-width: 5;
  }

  .ring__seg {
    fill: none;
    stroke-width: 5;
    transition: stroke-dashoffset 0.2s ease;
  }

  .ring-center {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    pointer-events: none;

    strong {
      font-size: 16px;
      font-variant-numeric: tabular-nums;
      color: var(--el-text-color-primary);
      line-height: 1.2;
    }

    span {
      font-size: 11px;
      color: var(--el-text-color-secondary);
    }
  }

  .ring-legend {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    flex: 1;
  }

  .legend-item {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--el-text-color-regular);

    i {
      width: 8px;
      height: 8px;
      flex: none;
      border-radius: 2px;
    }
  }

  .legend-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .legend-qty,
  .legend-pct {
    flex: none;
    font-variant-numeric: tabular-nums;
    color: var(--el-text-color-primary);
  }

  .legend-pct {
    width: 36px;
    text-align: right;
    color: var(--el-text-color-secondary);
  }
</style>
