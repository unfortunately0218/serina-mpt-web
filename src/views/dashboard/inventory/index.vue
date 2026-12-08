<!-- 首页 / 库存看板：主仓 + 进货仓 + 天猫仓 + 云仓库存与断货风险 -->
<template>
  <div v-loading="loading" class="inventory-board">
    <header class="board-head">
      <div class="head-main">
        <h1 class="board-title">{{ $t('page.inventoryBoard.title') }}</h1>
        <p class="board-sub">{{ $t('page.inventoryBoard.subtitle') }}</p>
      </div>
      <div class="head-side">
        <span v-if="data?.statStart && data?.statEnd" class="range-text">
          {{
            $t('page.inventoryBoard.salesRange', {
              start: data.statStart,
              end: data.statEnd
            })
          }}
        </span>
        <ElButton :loading="loading" @click="loadData">
          {{ $t('page.inventoryBoard.refresh') }}
        </ElButton>
        <RouterLink to="/inventory/stockout-forecast">
          <ElButton type="primary">{{ $t('page.inventoryBoard.viewForecast') }}</ElButton>
        </RouterLink>
      </div>
    </header>

    <div class="kpi-grid">
      <div class="kpi-card total">
        <span class="kpi-label">{{ $t('page.inventoryBoard.totalStock') }}</span>
        <strong class="kpi-value">{{ formatInt(data?.totalStock) }}</strong>
        <span class="kpi-foot">
          {{ $t('page.inventoryBoard.totalMsn') }}：{{ formatInt(data?.totalMsnCount) }}
        </span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">{{ $t('page.inventoryBoard.mainStock') }}</span>
        <strong class="kpi-value">{{ formatInt(data?.mainStock) }}</strong>
        <span class="kpi-foot">{{ shareText(data?.mainStock) }}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">{{ $t('page.inventoryBoard.purchaseStock') }}</span>
        <strong class="kpi-value">{{ formatInt(data?.purchaseStock) }}</strong>
        <span class="kpi-foot">{{ shareText(data?.purchaseStock) }}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">{{ $t('page.inventoryBoard.tmallStock') }}</span>
        <strong class="kpi-value">{{ formatInt(data?.tmallStock) }}</strong>
        <span class="kpi-foot">{{ shareText(data?.tmallStock) }}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">{{ $t('page.inventoryBoard.cloudStock') }}</span>
        <strong class="kpi-value">{{ formatInt(data?.cloudStock) }}</strong>
        <span class="kpi-foot">{{ shareText(data?.cloudStock) }}</span>
      </div>
    </div>

    <div class="chart-grid">
      <section class="art-card-sm panel">
        <div class="panel-head">
          <h2>{{ $t('page.inventoryBoard.compositionTitle') }}</h2>
        </div>
        <div ref="compositionRef" class="chart composition-chart"></div>
      </section>

      <section class="art-card-sm panel">
        <div class="panel-head">
          <h2>{{ $t('page.inventoryBoard.vipBranchTitle') }}</h2>
          <span class="panel-sub">{{ $t('page.inventoryBoard.unit') }}</span>
        </div>
        <div ref="branchRef" class="chart branch-chart"></div>
      </section>
    </div>

    <section class="art-card-sm risk-panel">
      <div class="panel-head">
        <div>
          <h2>{{ $t('page.inventoryBoard.riskTitle') }}</h2>
          <span class="panel-sub">{{ $t('page.inventoryBoard.riskSubtitle') }}</span>
        </div>
        <div class="risk-strip">
          <div class="risk-item danger">
            <strong>{{ formatInt(data?.outOfStockCount) }}</strong>
            <span>{{ $t('page.inventoryBoard.outOfStock') }}</span>
          </div>
          <div class="risk-item warning">
            <strong>{{ formatInt(data?.lowStockCount) }}</strong>
            <span>{{ $t('page.inventoryBoard.lowStock') }}</span>
          </div>
          <div class="risk-item success">
            <strong>{{ formatInt(data?.normalCount) }}</strong>
            <span>{{ $t('page.inventoryBoard.normal') }}</span>
          </div>
        </div>
      </div>

      <ElTable v-if="riskRows.length" :data="riskRows" border stripe row-key="msn" size="default">
        <ElTableColumn prop="msn" :label="$t('page.inventoryBoard.msnCode')" width="140" />
        <ElTableColumn
          prop="productName"
          :label="$t('page.inventoryBoard.productName')"
          min-width="260"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.productName || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn prop="osn" :label="$t('page.inventoryForecast.osn')" width="120" />
        <ElTableColumn
          prop="totalStock"
          :label="$t('page.inventoryBoard.stock')"
          width="120"
          align="right"
        >
          <template #default="{ row }">{{ formatInt(row.totalStock) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="dailySales"
          :label="$t('page.inventoryForecast.dailySales')"
          width="120"
          align="right"
        >
          <template #default="{ row }">{{ formatNumber(row.dailySales) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="sellableDays"
          :label="$t('page.inventoryBoard.sellableDays')"
          width="120"
          align="right"
        >
          <template #default="{ row }">
            <span :class="['days', statusClass(row.status)]">
              {{ formatNumber(row.sellableDays) }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.inventoryBoard.status')" width="110" align="center">
          <template #default="{ row }">
            <ElTag :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</ElTag>
          </template>
        </ElTableColumn>
      </ElTable>
      <div v-else class="empty-risk">{{ $t('page.inventoryBoard.emptyRisk') }}</div>
    </section>
  </div>
</template>

<script setup lang="ts">
  import { ElButton, ElTable, ElTableColumn, ElTag } from 'element-plus'
  import { useChart } from '@/hooks/core/useChart'
  import type { EChartsOption } from '@/plugins/echarts'
  import { useI18n } from 'vue-i18n'
  import {
    getStockoutDashboard,
    type StockoutDashboard,
    type StockoutStatus
  } from '@/api/stockout-forecast'

  defineOptions({ name: 'DashboardInventory' })

  const { t } = useI18n()
  const loading = ref(false)
  const data = ref<StockoutDashboard | null>(null)
  const riskRows = computed(() => data.value?.topRisk ?? [])

  const { chartRef: compositionRef, initChart: initComposition } = useChart()
  const { chartRef: branchRef, initChart: initBranch } = useChart()

  const formatInt = (v?: number | null) =>
    Number.isFinite(Number(v)) ? Number(v).toLocaleString('zh-CN') : '0'
  const formatNumber = (v?: number | null) => {
    const n = Number(v)
    if (!Number.isFinite(n)) return '0'
    return n
      .toFixed(2)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '')
  }

  const shareText = (value?: number | null) => {
    const total = Number(data.value?.totalStock || 0)
    if (!total) return '0%'
    return `${(((Number(value) || 0) / total) * 100).toFixed(1)}%`
  }

  const statusLabel = (status: StockoutStatus) => {
    if (status === 'OUT_OF_STOCK') return t('page.inventoryBoard.outOfStock')
    if (status === 'LOW_STOCK') return t('page.inventoryBoard.lowStock')
    return t('page.inventoryBoard.normal')
  }
  const statusType = (status: StockoutStatus) => {
    if (status === 'OUT_OF_STOCK') return 'danger'
    if (status === 'LOW_STOCK') return 'warning'
    return 'success'
  }
  const statusClass = (status: StockoutStatus) => {
    if (status === 'OUT_OF_STOCK') return 'danger'
    if (status === 'LOW_STOCK') return 'warning'
    return 'normal'
  }

  const buildCompositionOption = (): EChartsOption => {
    const list = (data.value?.composition ?? []).filter((item) => Number(item.stock) > 0)
    return {
      color: ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B'],
      tooltip: {
        trigger: 'item',
        formatter: '{b}<br/>{c}（{d}%）'
      },
      legend: {
        bottom: 0,
        left: 'center',
        itemWidth: 10,
        itemHeight: 10,
        icon: 'roundRect',
        textStyle: { fontSize: 12 }
      },
      series: [
        {
          type: 'pie',
          radius: ['52%', '72%'],
          center: ['50%', '45%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: 'transparent',
            borderWidth: 2
          },
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 600,
              formatter: '{c|{c}}\n{b|{b}}',
              rich: {
                c: { fontSize: 20, fontWeight: 700, lineHeight: 28 },
                b: { fontSize: 12, color: '#909399', lineHeight: 18 }
              }
            }
          },
          data: list.map((item) => ({ name: item.branchName, value: item.stock }))
        }
      ]
    }
  }

  const buildBranchOption = (): EChartsOption => {
    const list = (data.value?.vipBranches ?? [])
      .filter((item) => Number(item.stock) > 0)
      .slice(0, 12)
      .slice()
      .reverse()
    return {
      grid: { top: 8, right: 48, bottom: 8, left: 8, containLabel: true },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { type: 'dashed', color: 'rgba(144,147,153,0.25)' } },
        axisLabel: { color: '#909399', fontSize: 11 }
      },
      yAxis: {
        type: 'category',
        data: list.map((item) => item.branchName),
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { color: '#606266', fontSize: 12 }
      },
      series: [
        {
          type: 'bar',
          data: list.map((item) => item.stock),
          barWidth: 12,
          itemStyle: {
            borderRadius: [0, 6, 6, 0],
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 1,
              y2: 0,
              colorStops: [
                { offset: 0, color: '#93C5FD' },
                { offset: 1, color: '#3B82F6' }
              ]
            }
          },
          label: {
            show: true,
            position: 'right',
            color: '#606266',
            fontSize: 11,
            formatter: (params: any) => formatInt(Number(params.value))
          }
        }
      ]
    }
  }

  const renderCharts = async () => {
    await nextTick()
    const hasComposition = (data.value?.composition ?? []).some((item) => Number(item.stock) > 0)
    initComposition(buildCompositionOption(), !hasComposition)
    const hasBranch = (data.value?.vipBranches ?? []).some((item) => Number(item.stock) > 0)
    initBranch(buildBranchOption(), !hasBranch)
  }

  const loadData = async () => {
    loading.value = true
    try {
      data.value = await getStockoutDashboard()
      await renderCharts()
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  onMounted(loadData)
</script>

<style lang="scss" scoped>
  .inventory-board {
    .board-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 14px;
    }

    .board-title {
      margin: 0;
      font-size: 22px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    .board-sub {
      margin: 6px 0 0;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .head-side {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      padding-top: 4px;
    }

    .range-text {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 12px;
    }

    .kpi-card {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 16px 18px;
      border: 1px solid var(--el-border-color-lighter);
      border-radius: var(--art-radius-md);
      background: var(--el-bg-color);

      &.total {
        background: linear-gradient(
          135deg,
          var(--el-color-primary-light-9),
          var(--el-bg-color) 70%
        );
        border-color: var(--el-color-primary-light-7);
      }
    }

    .kpi-label {
      font-size: 13px;
      color: var(--el-text-color-secondary);
    }

    .kpi-value {
      font-family: 'DIN', 'PingFang SC', sans-serif;
      font-size: 30px;
      line-height: 1.15;
      font-weight: 700;
      color: var(--el-text-color-primary);
    }

    .kpi-foot {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .chart-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 12px;
      margin-bottom: 12px;
    }

    .panel {
      min-width: 0;
      padding: 16px 18px 8px;
    }

    .panel-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 8px;

      h2 {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
        color: var(--el-text-color-primary);
      }
    }

    .panel-sub {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .chart {
      width: 100%;
    }

    .composition-chart {
      height: 300px;
    }

    .branch-chart {
      height: 300px;
    }

    .risk-panel {
      padding: 16px 18px 18px;
    }

    .risk-strip {
      display: flex;
      gap: 18px;
    }

    .risk-item {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      min-width: 74px;

      strong {
        font-family: 'DIN', 'PingFang SC', sans-serif;
        font-size: 20px;
        line-height: 1.2;
      }

      span {
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }

      &.danger strong {
        color: var(--el-color-danger);
      }

      &.warning strong {
        color: var(--el-color-warning);
      }

      &.success strong {
        color: var(--el-color-success);
      }
    }


    .days {
      font-weight: 600;

      &.danger {
        color: var(--el-color-danger);
      }

      &.warning {
        color: var(--el-color-warning);
      }

      &.normal {
        color: var(--el-color-success);
      }
    }

    .empty-risk {
      padding: 26px 0;
      text-align: center;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  @media (width <= 1200px) {
    .inventory-board {
      .kpi-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .chart-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  }

  @media (width <= 720px) {
    .inventory-board {
      .board-head {
        flex-direction: column;
        gap: 8px;
      }

      .head-side {
        width: 100%;
        padding-top: 0;

        .range-text {
          flex: 1 1 100%;
          line-height: 18px;
        }

        > a {
          flex: 1;
        }

        :deep(.el-button) {
          width: 100%;
          margin-left: 0;
        }
      }
    }
  }
</style>
