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

      <section class="art-card-sm panel supplier-panel">
        <div class="panel-head">
          <h2>{{ $t('page.inventoryBoard.supplierTitle') }}</h2>
          <div class="panel-head-side">
            <span class="panel-sub">{{ $t('page.inventoryBoard.supplierSub') }}</span>
            <ElButton
              v-if="hasUnsetSupplier"
              text
              type="primary"
              size="small"
              @click="openUnsetDetail"
            >
              {{ $t('page.inventoryBoard.unsetDetailAction') }}
            </ElButton>
          </div>
        </div>
        <div ref="supplierRef" class="chart supplier-chart"></div>
      </section>

      <section class="art-card-sm panel vip-panel">
        <div class="panel-head">
          <h2>{{ $t('page.inventoryBoard.vipBranchTitle') }}</h2>
          <span class="panel-sub">{{ $t('page.inventoryBoard.unit') }}</span>
        </div>
        <div class="vip-list">
          <div v-for="(item, index) in vipRows" :key="item.branchName" class="vip-row">
            <div class="vip-meta">
              <span class="vip-name">
                <i class="vip-dot" :style="{ background: VIP_COLORS[index % VIP_COLORS.length] }"></i>
                {{ item.branchName }}
              </span>
              <span class="vip-value">{{ formatInt(item.stock) }}</span>
            </div>
            <div class="vip-bar">
              <i
                :style="{
                  width: `${item.pct}%`,
                  background: VIP_COLORS[index % VIP_COLORS.length]
                }"
              ></i>
            </div>
            <span class="vip-pct">{{ item.pct.toFixed(1) }}%</span>
          </div>
          <div v-if="!vipRows.length" class="empty-risk">
            {{ $t('page.inventoryBoard.emptyRisk') }}
          </div>
        </div>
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

    <ElDialog
      v-model="unsetVisible"
      :title="$t('page.inventoryBoard.unsetDetailTitle')"
      width="min(1080px, 94vw)"
      append-to-body
      destroy-on-close
    >
      <div class="unset-dialog-head">
        <span class="panel-sub">
          {{ $t('page.inventoryBoard.unsetDetailSub', { total: unsetRows.length }) }}
        </span>
        <ElButton
          size="small"
          :disabled="unsetLoading || !unsetRows.length"
          @click="exportUnsetDetail"
        >
          {{ $t('page.inventoryBoard.exportDetail') }}
        </ElButton>
      </div>
      <ElTable
        v-loading="unsetLoading"
        :data="unsetRows"
        border
        stripe
        row-key="msn"
        max-height="60vh"
        size="default"
      >
        <ElTableColumn prop="msn" :label="$t('page.inventoryBoard.msnCode')" width="140" />
        <ElTableColumn prop="osn" :label="$t('page.inventoryBoard.detailOsn')" width="120" />
        <ElTableColumn
          prop="productName"
          :label="$t('page.inventoryBoard.productName')"
          min-width="240"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.productName || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="categoryName"
          :label="$t('page.inventoryBoard.detailCategory')"
          min-width="160"
          show-overflow-tooltip
        />
        <ElTableColumn :label="$t('page.inventoryBoard.detailWarehouse')" width="140">
          <template #default="{ row }">{{ row.warehouseName || row.warehouse || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="totalStock"
          :label="$t('page.inventoryBoard.stock')"
          width="110"
          align="right"
        >
          <template #default="{ row }">{{ formatInt(row.totalStock) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="salesQty"
          :label="$t('page.inventoryBoard.detailSalesQty')"
          width="110"
          align="right"
        >
          <template #default="{ row }">{{ formatInt(row.salesQty) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="dailySales"
          :label="$t('page.inventoryBoard.detailDailySales')"
          width="110"
          align="right"
        >
          <template #default="{ row }">{{ formatNumber(row.dailySales) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="sellableDays"
          :label="$t('page.inventoryBoard.sellableDays')"
          width="110"
          align="right"
        >
          <template #default="{ row }">
            <span :class="['days', statusClass(row.status)]">
              {{ formatNumber(row.sellableDays) }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.inventoryBoard.status')" width="100" align="center">
          <template #default="{ row }">
            <ElTag :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</ElTag>
          </template>
        </ElTableColumn>
      </ElTable>
      <div v-if="!unsetLoading && !unsetRows.length" class="empty-risk">
        {{ $t('page.inventoryBoard.detailEmpty') }}
      </div>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ElButton, ElDialog, ElMessage, ElTable, ElTableColumn, ElTag } from 'element-plus'
  import { useChart } from '@/hooks/core/useChart'
  import type { EChartsOption } from '@/plugins/echarts'
  import { useI18n } from 'vue-i18n'
  import {
    getDashboardUnsetSuppliers,
    getStockoutDashboard,
    type StockoutDashboard,
    type StockoutMsnRow,
    type StockoutStatus
  } from '@/api/stockout-forecast'
  import { ANALYSIS_FORMATS, analysisNumber, exportAnalysisSheets } from '@/utils/analysis-export'

  defineOptions({ name: 'DashboardInventory' })

  const { t } = useI18n()
  const loading = ref(false)
  const data = ref<StockoutDashboard | null>(null)
  const riskRows = computed(() => data.value?.topRisk ?? [])

  const UNKNOWN_SUPPLIER = '未设置供应商'
  const hasUnsetSupplier = computed(() =>
    (data.value?.supplierStocks ?? []).some(
      (item) => item.supplierName === UNKNOWN_SUPPLIER && Number(item.msnCount) > 0
    )
  )

  const unsetVisible = ref(false)
  const unsetLoading = ref(false)
  const unsetRows = ref<StockoutMsnRow[]>([])

  const openUnsetDetail = async () => {
    unsetVisible.value = true
    unsetLoading.value = true
    try {
      unsetRows.value = await getDashboardUnsetSuppliers()
    } catch {
      unsetRows.value = []
    } finally {
      unsetLoading.value = false
    }
  }

  const { chartRef: compositionRef, initChart: initComposition } = useChart()
  const { chartRef: supplierRef, initChart: initSupplier } = useChart()

  const VIP_COLORS = ['#3B82F6', '#93C5FD']

  const vipRows = computed(() => {
    const list = (data.value?.vipBranches ?? []).filter((item) => Number(item.stock) > 0)
    const sum = list.reduce((acc, item) => acc + Number(item.stock), 0)
    return list.map((item) => ({
      branchName: item.branchName,
      stock: item.stock,
      pct: sum > 0 ? (Number(item.stock) / sum) * 100 : 0
    }))
  })

  /** 供应商分布只展示前 8 名，其余合并为「其他供应商」 */
  const supplierRows = computed(() => {
    const list = (data.value?.supplierStocks ?? []).filter((item) => Number(item.stock) > 0)
    if (list.length <= 8) return list
    const top = list.slice(0, 8)
    const rest = list.slice(8)
    return [
      ...top,
      {
        supplierName: t('page.inventoryBoard.otherSuppliers'),
        stock: rest.reduce((acc, item) => acc + Number(item.stock), 0),
        msnCount: rest.reduce((acc, item) => acc + Number(item.msnCount), 0)
      }
    ]
  })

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

  const exportUnsetDetail = async () => {
    if (!unsetRows.value.length) return
    try {
      await exportAnalysisSheets(
        `库存看板-未设置供应商明细-${new Date().toISOString().slice(0, 10)}`,
        [
          {
            name: '未设置供应商明细',
            rows: [
              [
                t('page.inventoryBoard.msnCode'),
                t('page.inventoryBoard.detailOsn'),
                t('page.inventoryBoard.productName'),
                t('page.inventoryBoard.detailCategory'),
                t('page.inventoryBoard.detailWarehouse'),
                t('page.inventoryBoard.stock'),
                t('page.inventoryBoard.detailSalesQty'),
                t('page.inventoryBoard.detailDailySales'),
                t('page.inventoryBoard.sellableDays'),
                t('page.inventoryBoard.status')
              ],
              ...unsetRows.value.map((row) => [
                row.msn,
                row.osn,
                row.productName,
                row.categoryName,
                row.warehouseName || row.warehouse || '',
                analysisNumber(row.totalStock, 0),
                analysisNumber(row.salesQty, 0),
                analysisNumber(row.dailySales, 2),
                analysisNumber(row.sellableDays, 2),
                statusLabel(row.status)
              ])
            ],
            formats: {
              5: ANALYSIS_FORMATS.integer,
              6: ANALYSIS_FORMATS.integer,
              7: ANALYSIS_FORMATS.amount,
              8: ANALYSIS_FORMATS.amount
            }
          }
        ]
      )
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.shared.exportFailed'))
    }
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

  const buildSupplierOption = (): EChartsOption => {
    const list = supplierRows.value.slice().reverse()
    return {
      grid: { top: 8, right: 56, bottom: 8, left: 8, containLabel: true },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any) => {
          const item = Array.isArray(params) ? params[0] : params
          const row = list[item.dataIndex]
          return `${row?.supplierName ?? ''}<br/>库存 ${formatInt(row?.stock)} 件<br/>货号 ${formatInt(row?.msnCount)} 个`
        }
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { type: 'dashed', color: 'rgba(144,147,153,0.25)' } },
        axisLabel: { color: '#909399', fontSize: 11 }
      },
      yAxis: {
        type: 'category',
        data: list.map((item) => item.supplierName),
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: '#606266',
          fontSize: 12,
          width: 96,
          overflow: 'truncate'
        }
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
                { offset: 0, color: '#A7F3D0' },
                { offset: 1, color: '#10B981' }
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
    initSupplier(buildSupplierOption(), !supplierRows.value.length)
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
  .unset-dialog-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;

    .panel-sub {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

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
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.5fr) minmax(0, 0.8fr);
      gap: 12px;
      margin-bottom: 12px;
      align-items: stretch;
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

    .panel-head-side {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 2px;

      :deep(.el-button) {
        height: auto;
        padding: 0;
        font-size: 12px;
      }
    }

    .chart {
      width: 100%;
    }

    .composition-chart {
      height: 264px;
    }

    .supplier-chart {
      height: 264px;
    }

    .vip-panel {
      display: flex;
      flex-direction: column;
    }

    .vip-list {
      display: flex;
      flex-direction: column;
      gap: 18px;
      padding: 10px 2px;
    }

    .vip-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        'meta pct'
        'bar bar';
      align-items: center;
      row-gap: 8px;
      column-gap: 8px;
    }

    .vip-meta {
      grid-area: meta;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
      font-size: 13px;
      color: var(--el-text-color-regular);
    }

    .vip-name {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .vip-dot {
      flex: none;
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .vip-value {
      flex: none;
      font-family: 'DIN', 'PingFang SC', sans-serif;
      font-size: 18px;
      font-weight: 700;
      color: var(--el-text-color-primary);
    }

    .vip-bar {
      grid-area: bar;
      height: 6px;
      border-radius: 3px;
      background: var(--el-fill-color-light);
      overflow: hidden;

      i {
        display: block;
        height: 100%;
        border-radius: 3px;
        transition: width 0.3s ease;
      }
    }

    .vip-pct {
      grid-area: pct;
      font-size: 12px;
      color: var(--el-text-color-secondary);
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

  @media (width <= 1440px) {
    .inventory-board {
      .chart-grid {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      }

      .supplier-panel {
        grid-column: 1 / -1;
      }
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
