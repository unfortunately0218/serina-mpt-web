<!-- 罗盘数据分析：供应商销售分析 -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassSupplier.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.compassSupplier.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.compassSupplier.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.compassSupplier.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.compassSupplier.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="lastMonth">{{
              $t('page.compassSupplier.lastMonth')
            }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.compassSupplier.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.compassSupplier.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.compassSupplier.to')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="shortcuts"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassSupplier.warehouse')">
          <ElSelect
            v-model="warehouses"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 220px"
            :placeholder="$t('page.compassSupplier.allWarehouses')"
            @change="onWarehouseChange"
          >
            <ElOption v-for="w in warehouseOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassSupplier.compare')">
          <ElSelect v-model="compareMode" style="width: 130px" @change="onCompareChange">
            <ElOption :label="$t('page.compassSupplier.comparePrev')" value="prev" />
            <ElOption :label="$t('page.compassSupplier.compareLastMonth')" value="lastMonth" />
            <ElOption :label="$t('page.compassSupplier.compareLastYear')" value="lastYear" />
            <ElOption :label="$t('page.compassSupplier.compareNone')" value="none" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">{{
            $t('page.common.search')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.startDate" class="range-item">
          <span class="range-tip">
            {{
              $t('page.compassSupplier.dataRange', {
                start: data.startDate,
                end: data.endDate
              })
            }}
            <template v-if="data.prevStartDate">
              ·
              {{
                $t('page.compassSupplier.vsRange', {
                  start: data.prevStartDate,
                  end: data.prevEndDate
                })
              }}
            </template>
          </span>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.compassSupplier.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.compassSupplier.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <div class="kpi-grid">
          <div class="kpi-card kpi-amount">
            <div class="kpi-label">{{ $t('page.compassSupplier.salesAmount') }}</div>
            <div class="kpi-value">¥{{ compactAmount(total.salesAmount) }}</div>
            <div class="kpi-sub" :class="deltaClass(changes.salesAmount)">
              {{ $t('page.compassSupplier.vsValue', { value: changeText(changes.salesAmount) }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassSupplier.salesQty') }}</div>
            <div class="kpi-value">{{ compactNumber(total.salesQty) }}</div>
            <div class="kpi-sub" :class="deltaClass(changes.salesQty)">
              {{ $t('page.compassSupplier.vsValue', { value: changeText(changes.salesQty) }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassSupplier.unitPrice') }}</div>
            <div class="kpi-value">¥{{ compactAmount(total.avgPrice) }}</div>
            <div class="kpi-sub" :class="deltaClass(changes.avgPrice)">
              {{ $t('page.compassSupplier.vsValue', { value: changeText(changes.avgPrice) }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassSupplier.activeMsns') }}</div>
            <div class="kpi-value">{{ compactNumber(total.activeMsns) }}</div>
            <div class="kpi-sub" :class="deltaClass(changes.activeMsns)">
              {{ $t('page.compassSupplier.vsValue', { value: changeText(changes.activeMsns) }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassSupplier.supplierCount') }}</div>
            <div class="kpi-value">{{ compactNumber(supplierRows.length) }}</div>
            <div class="kpi-sub">{{ $t('page.compassSupplier.supplierCountSub') }}</div>
          </div>
        </div>

        <div class="chart-grid">
          <ElCard shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassSupplier.topChartTitle') }}</h3>
                <span>{{ $t('page.compassSupplier.topChartSub') }}</span>
                <span class="click-hint">{{ $t('page.compassSupplier.trendHint') }}</span>
              </div>
              <span class="card-total">{{
                $t('page.compassSupplier.cardTotal', { amount: compactAmount(total.salesAmount) })
              }}</span>
            </div>
            <div ref="barChartRef" class="sub-chart"></div>
          </ElCard>

          <ElCard shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassSupplier.compositionTitle') }}</h3>
                <span>{{ $t('page.compassSupplier.compositionSub') }}</span>
                <span class="click-hint">{{ $t('page.compassSupplier.topMsnHint') }}</span>
              </div>
            </div>
            <div ref="pieChartRef" class="sub-chart"></div>
          </ElCard>
        </div>

        <ElCard shadow="never" class="table-card">
          <div class="table-head">
            <div>
              <h3>{{ $t('page.compassSupplier.tableTitle') }}</h3>
              <span class="table-sub">{{
                $t('page.compassSupplier.tableSub', { total: supplierRows.length })
              }}</span>
            </div>
            <div class="table-head__tools">
              <ElButton
                v-if="hasUnsetSupplier"
                text
                type="primary"
                @click="openUnsetDetail"
              >
                {{ $t('page.compassSupplier.unsetDetailAction') }}
              </ElButton>
              <ElInput
                v-model="keyword"
                :placeholder="$t('page.compassSupplier.searchSupplier')"
                clearable
                style="width: 200px"
              />
            </div>
          </div>

          <div ref="tableWrapRef">
            <ElTable :data="filteredRows" border stripe :max-height="maxHeight" row-key="name">
              <ElTableColumn
                prop="name"
                :label="$t('page.compassSupplier.supplierName')"
                min-width="200"
                show-overflow-tooltip
              />
              <ElTableColumn
                prop="salesAmount"
                :label="$t('page.compassSupplier.salesAmount')"
                min-width="130"
                align="right"
                sortable
              >
                <template #default="{ row }">¥{{ amountText(row.salesAmount) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="salesAmountShare"
                :label="$t('page.compassSupplier.salesAmountShare')"
                min-width="160"
                align="right"
                sortable
              >
                <template #default="{ row }">
                  <div class="share-cell">
                    <span>{{ percentText(row.salesAmountShare, 1) }}%</span>
                    <ElProgress
                      :percentage="Math.min(100, Number(row.salesAmountShare) || 0)"
                      :show-text="false"
                      :stroke-width="4"
                    />
                  </div>
                </template>
              </ElTableColumn>
              <ElTableColumn
                prop="salesQty"
                :label="$t('page.compassSupplier.salesQty')"
                min-width="100"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="avgPrice"
                :label="$t('page.compassSupplier.unitPrice')"
                min-width="110"
                align="right"
                sortable
              >
                <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="activeMsns"
                :label="$t('page.compassSupplier.activeMsns')"
                min-width="110"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="activeStyles"
                :label="$t('page.compassSupplier.activeStyles')"
                min-width="110"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="customerCount"
                :label="$t('page.compassSupplier.customerCount')"
                min-width="110"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="change"
                :label="$t('page.compassSupplier.change')"
                min-width="120"
                align="right"
                sortable
              >
                <template #default="{ row }">
                  <span :class="deltaClass(row.change)">{{ changeText(row.change) }}</span>
                </template>
              </ElTableColumn>
            </ElTable>
          </div>
        </ElCard>
      </template>
    </div>

    <ElDialog
      v-model="unsetVisible"
      :title="$t('page.compassSupplier.unsetDetailTitle')"
      width="min(1000px, 94vw)"
      append-to-body
      destroy-on-close
    >
      <div class="unset-dialog-head">
        <span class="unset-sub">
          {{ $t('page.compassSupplier.unsetDetailSub', { total: unsetRows.length }) }}
        </span>
        <ElButton
          size="small"
          :disabled="unsetLoading || !unsetRows.length"
          @click="exportUnsetDetail"
        >
          {{ $t('page.compassSupplier.exportDetail') }}
        </ElButton>
      </div>
      <ElTable
        v-loading="unsetLoading"
        :data="unsetRows"
        border
        stripe
        row-key="msn"
        max-height="55vh"
      >
        <ElTableColumn prop="msn" :label="$t('page.compassSupplier.msn')" width="140" />
        <ElTableColumn prop="osn" :label="$t('page.compassSupplier.osn')" width="110" />
        <ElTableColumn
          prop="productName"
          :label="$t('page.compassSupplier.productName')"
          min-width="180"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="categoryName"
          :label="$t('page.compassSupplier.categoryName')"
          min-width="140"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="salesQty"
          :label="$t('page.compassSupplier.salesQty')"
          width="100"
          align="right"
          sortable
        >
          <template #default="{ row }">{{ numberText(row.salesQty) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="salesAmount"
          :label="$t('page.compassSupplier.salesAmount')"
          width="130"
          align="right"
          sortable
        >
          <template #default="{ row }">¥{{ amountText(row.salesAmount) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="avgPrice"
          :label="$t('page.compassSupplier.unitPrice')"
          width="110"
          align="right"
          sortable
        >
          <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="exposureUv"
          :label="$t('page.compassSupplier.exposureUv')"
          width="110"
          align="right"
          sortable
        >
          <template #default="{ row }">{{ numberText(row.exposureUv) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="detailUv"
          :label="$t('page.compassSupplier.detailUv')"
          width="110"
          align="right"
          sortable
        >
          <template #default="{ row }">{{ numberText(row.detailUv) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="customerCount"
          :label="$t('page.compassSupplier.customerCount')"
          width="100"
          align="right"
          sortable
        >
          <template #default="{ row }">{{ numberText(row.customerCount) }}</template>
        </ElTableColumn>
      </ElTable>
      <div v-if="!unsetLoading && !unsetRows.length" class="unset-empty">
        {{ $t('page.compassSupplier.emptyDetail') }}
      </div>
    </ElDialog>

    <ElDialog
      v-model="trendVisible"
      :title="$t('page.compassSupplier.trendDialogTitle', { name: trendName })"
      width="860px"
      append-to-body
      destroy-on-close
    >
      <div v-loading="trendLoading" class="trend-body">
        <div class="trend-meta">
          <span>{{ trendName }}</span>
          <span v-if="trendData?.startDate">
            {{ $t('page.compassSupplier.trendRange', { start: trendData.startDate, end: trendData.endDate }) }}
          </span>
          <span v-if="trendData">
            {{
              $t('page.compassSupplier.trendTotal', {
                amount: amountText(trendData.totalAmount),
                qty: numberText(trendData.totalQty)
              })
            }}
          </span>
        </div>
        <div ref="trendChartRef" class="trend-chart"></div>
      </div>
    </ElDialog>

    <TopMsnDialog v-model="topVisible" :loading="topLoading" :name="topName" :data="topData" />
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onActivated, onMounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { type EChartsOption } from '@/plugins/echarts'
  import { getCssVar, compactAmount, compactNumber } from '@/utils/ui'
  import { useChart } from '@/hooks/core/useChart'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import {
    fetchCompassAnalysisWarehouses,
    fetchCompassSupplierAnalysis,
    fetchCompassSupplierTopMsns,
    fetchCompassSupplierTrend,
    fetchCompassUnsetSupplierMsns,
    type AnalysisRangeParams,
    type CompassAnalysisChanges,
    type CompassAnalysisMetrics,
    type CompassCompareMode,
    type CompassSupplierAnalysisResponse,
    type CompassSupplierTrendResponse,
    type CompassTopMsnResponse,
    type CompassSupplierUnsetMsnRow
  } from '@/api/compass-analysis'
  import TopMsnDialog from './modules/top-msn-dialog.vue'
  import { ElMessage } from 'element-plus'
  import { ANALYSIS_FORMATS, analysisNumber, exportAnalysisSheets } from '@/utils/analysis-export'
  import { useQuickDateRange } from '@/hooks/core/useQuickDateRange'
  import { usePermission } from '@/hooks/core/usePermission'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'

  defineOptions({ name: 'CompassAnalysisSupplier' })

  const { t } = useI18n()

  const EMPTY_METRICS: CompassAnalysisMetrics = {
    salesQty: 0,
    salesAmount: 0,
    avgPrice: 0,
    exposureUv: 0,
    detailUv: 0,
    favoriteCount: 0,
    cartUv: 0,
    customerCount: 0,
    brandNewCustomerCount: 0,
    activeStyles: 0,
    activeMsns: 0,
    onlineMsns: 0,
    sellThroughRate: 0,
    clickRate: 0,
    conversionRate: 0,
    uvValue: 0,
    customerPrice: 0
  }

  const EMPTY_CHANGES: CompassAnalysisChanges = {
    salesQty: null,
    salesAmount: null,
    avgPrice: null,
    exposureUv: null,
    detailUv: null,
    customerCount: null,
    activeMsns: null,
    clickRate: null,
    conversionRate: null
  }

  const { quickKey, customRange, isCustom, range, days, shortcuts, validate } =
    useQuickDateRange('14')
  const compareMode = ref<CompassCompareMode>('prev')
  const warehouses = ref<string[]>(['主仓'])
  const warehouseOptions = ref<string[]>([])
  const keyword = ref('')
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<CompassSupplierAnalysisResponse | null>(null)
  const trendVisible = ref(false)
  const trendLoading = ref(false)
  const trendName = ref('')
  const trendData = ref<CompassSupplierTrendResponse | null>(null)
  const topVisible = ref(false)
  const topLoading = ref(false)
  const topName = ref('')
  const topData = ref<CompassTopMsnResponse | null>(null)
  const pageStaleStore = usePageStaleStore()
  const { hasPermission } = usePermission()
  const canView = computed(() => hasPermission('compass:analysis:supplier:view'))

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight, recompute } = useTableAutoHeight(tableWrapRef)

  const {
    chartRef: barChartRef,
    initChart: initBarChart,
    getChartInstance: getBarChart
  } = useChart()
  const {
    chartRef: pieChartRef,
    initChart: initPieChart,
    getChartInstance: getPieChart
  } = useChart()
  const { chartRef: trendChartRef, initChart: initTrendChart } = useChart()

  const params = computed<AnalysisRangeParams>(() => {
    const rangeParam: AnalysisRangeParams =
      days.value !== null
        ? { days: days.value }
        : { startDate: range.value?.startDate, endDate: range.value?.endDate }
    return {
      ...rangeParam,
      warehouses: warehouses.value,
      compare: compareMode.value
    }
  })

  const total = computed(() => data.value?.total ?? EMPTY_METRICS)
  const changes = computed<CompassAnalysisChanges>(() => data.value?.changes ?? EMPTY_CHANGES)
  const supplierItems = computed(() => data.value?.suppliers ?? [])
  const hasData = computed(
    () => Number(total.value.salesAmount) > 0 || supplierItems.value.length > 0
  )

  const UNKNOWN_SUPPLIER = '未设置供应商'

  const supplierRows = computed(() =>
    supplierItems.value.map((item) => ({
      name: item.name,
      salesAmount: Number(item.metrics.salesAmount),
      salesAmountShare: Number(item.salesAmountShare),
      salesQty: item.metrics.salesQty,
      avgPrice: Number(item.metrics.avgPrice),
      activeMsns: item.metrics.activeMsns,
      activeStyles: item.metrics.activeStyles,
      customerCount: item.metrics.customerCount,
      change: item.changes.salesAmount
    }))
  )

  const filteredRows = computed(() => {
    const k = keyword.value.trim().toLowerCase()
    if (!k) return supplierRows.value
    return supplierRows.value.filter((row) => row.name.toLowerCase().includes(k))
  })

  const hasUnsetSupplier = computed(() =>
    supplierRows.value.some((row) => row.name === UNKNOWN_SUPPLIER)
  )

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })
  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  const percentText = (value?: number | null, digits = 1) => Number(value ?? 0).toFixed(digits)

  const changeText = (value?: number | null) => {
    if (value === null || value === undefined) {
      return compareMode.value === 'none' ? t('page.compassSupplier.compareOff') : '--'
    }
    return `${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(1)}%`
  }

  const deltaClass = (value?: number | null) => {
    if (value === null || value === undefined || Number(value) === 0) return 'flat'
    return Number(value) > 0 ? 'up' : 'down'
  }

  const unsetVisible = ref(false)
  const unsetLoading = ref(false)
  const unsetRows = ref<CompassSupplierUnsetMsnRow[]>([])

  const openUnsetDetail = async () => {
    unsetVisible.value = true
    unsetLoading.value = true
    try {
      unsetRows.value = await fetchCompassUnsetSupplierMsns(params.value)
    } catch {
      unsetRows.value = []
    } finally {
      unsetLoading.value = false
    }
  }

  const exportUnsetDetail = async () => {
    if (!unsetRows.value.length) return
    try {
      await exportAnalysisSheets(
        `供应商销售分析-未设置供应商明细-${new Date().toISOString().slice(0, 10)}`,
        [
          {
            name: '未设置供应商明细',
            rows: [
              [
                t('page.compassSupplier.msn'),
                t('page.compassSupplier.osn'),
                t('page.compassSupplier.productName'),
                t('page.compassSupplier.categoryName'),
                t('page.compassSupplier.salesQty'),
                t('page.compassSupplier.salesAmount'),
                t('page.compassSupplier.unitPrice'),
                t('page.compassSupplier.exposureUv'),
                t('page.compassSupplier.detailUv'),
                t('page.compassSupplier.customerCount')
              ],
              ...unsetRows.value.map((row) => [
                row.msn,
                row.osn,
                row.productName,
                row.categoryName,
                analysisNumber(row.salesQty, 0),
                analysisNumber(row.salesAmount, 2),
                analysisNumber(row.avgPrice, 2),
                analysisNumber(row.exposureUv, 0),
                analysisNumber(row.detailUv, 0),
                analysisNumber(row.customerCount, 0)
              ])
            ],
            formats: {
              4: ANALYSIS_FORMATS.integer,
              5: ANALYSIS_FORMATS.amount,
              6: ANALYSIS_FORMATS.amount,
              7: ANALYSIS_FORMATS.integer,
              8: ANALYSIS_FORMATS.integer,
              9: ANALYSIS_FORMATS.integer
            }
          }
        ]
      )
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.shared.exportFailed'))
    }
  }

  const palette = ['#409EFF', '#14DEBA', '#FFAF20', '#FA8A6C', '#7B61FF', '#4ABEFF']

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

  const buildBarOption = (): EChartsOption => {
    const text = getCssVar('--art-gray-600') || '#7987a1'
    const list = supplierRows.value.slice(0, 12).slice().reverse()
    return {
      animationDuration: 500,
      grid: { top: 8, right: 64, bottom: 8, left: 8, containLabel: true },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(),
        formatter: (params: any) => {
          const item = Array.isArray(params) ? params[0] : params
          const row = list[item.dataIndex]
          return [
            `<div style="font-weight:600;margin-bottom:4px">${row?.name ?? ''}</div>`,
            `<div>销售额：¥${amountText(row?.salesAmount)}</div>`,
            `<div>销量：${numberText(row?.salesQty)} 件</div>`,
            `<div>占比：${percentText(row?.salesAmountShare)}%</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { type: 'dashed', color: 'rgba(144,147,153,0.25)' } },
        axisLabel: {
          color: text,
          fontSize: 11,
          formatter: (value: number) => compactAmount(value)
        }
      },
      yAxis: {
        type: 'category',
        data: list.map((item) => item.name),
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: getCssVar('--art-gray-700') || '#606266',
          fontSize: 12,
          width: 110,
          overflow: 'truncate'
        }
      },
      series: [
        {
          type: 'bar',
          cursor: 'pointer',
          data: list.map((item) => item.salesAmount),
          barWidth: 14,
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
          }
        }
      ]
    }
  }

  const buildPieOption = (): EChartsOption => {
    const text = getCssVar('--art-gray-600') || '#7987a1'
    const list = supplierRows.value
    const top = list.slice(0, 8)
    const restAmount = list.slice(8).reduce((acc, item) => acc + Number(item.salesAmount), 0)
    const pieData = top.map((item) => ({ name: item.name, value: Number(item.salesAmount) }))
    if (restAmount > 0) {
      pieData.push({ name: t('page.compassSupplier.otherSuppliers'), value: restAmount })
    }
    return {
      animationDuration: 600,
      color: palette,
      tooltip: {
        trigger: 'item',
        ...tooltipStyle(),
        formatter: (params: any) =>
          `${params?.name ?? ''}<br/>¥${amountText(params?.value)}（${percentText(params?.percent)}%）`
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
        formatter: (name: string) => (name.length > 10 ? `${name.slice(0, 10)}…` : name)
      },
      series: [
        {
          type: 'pie',
          cursor: 'pointer',
          radius: ['46%', '70%'],
          center: ['36%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: 'transparent', borderWidth: 2 },
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 12,
              fontWeight: 600,
              formatter: (params: any) =>
                `${params?.name ?? ''}\n${percentText(params?.percent)}%`
            }
          },
          data: pieData
        }
      ]
    }
  }

  const renderCharts = () => {
    if (!supplierRows.value.length) return
    initBarChart(buildBarOption())
    initPieChart(buildPieOption())

    const bar = getBarChart()
    if (bar) {
      bar.off('click')
      bar.on('click', (params: any) => {
        if (params?.name) openTrend(String(params.name))
      })
    }
    const pie = getPieChart()
    if (pie) {
      pie.off('click')
      pie.on('click', (params: any) => {
        if (params?.name && params.name !== t('page.compassSupplier.otherSuppliers')) {
          openTopMsns(String(params.name))
        }
      })
    }
  }

  const trendDateList = () => {
    const start = trendData.value?.startDate
    const end = trendData.value?.endDate
    if (!start || !end) {
      return (trendData.value?.points ?? []).map((point) => point.statDate)
    }
    const dates: string[] = []
    const current = new Date(`${start}T00:00:00Z`)
    const stop = new Date(`${end}T00:00:00Z`)
    while (current.getTime() <= stop.getTime()) {
      dates.push(current.toISOString().slice(0, 10))
      current.setUTCDate(current.getUTCDate() + 1)
    }
    return dates
  }

  const renderTrendChart = () => {
    const dates = trendDateList()
    const pointMap = new Map((trendData.value?.points ?? []).map((point) => [point.statDate, point]))
    const amounts = dates.map((date) => Number(pointMap.get(date)?.salesAmount ?? 0))
    const quantities = dates.map((date) => Number(pointMap.get(date)?.salesQty ?? 0))
    const amountShares = dates.map((date) => Number(pointMap.get(date)?.salesAmountShare ?? 0))
    const text = getCssVar('--art-gray-600') || '#7987a1'
    const split = getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
    const primary = getCssVar('--el-color-primary') || '#409eff'

    initTrendChart(
      {
        animationDuration: 500,
        grid: { top: 34, left: 8, right: 78, bottom: 8, containLabel: true },
        legend: {
          top: 0,
          left: 'center',
          itemWidth: 12,
          itemHeight: 12,
          itemGap: 18,
          textStyle: { fontSize: 11 }
        },
        tooltip: {
          trigger: 'axis',
          ...tooltipStyle(),
          formatter: (params: unknown) => {
            const list = Array.isArray(params) ? params : [params]
            const date = (list[0] as { axisValue?: string })?.axisValue ?? ''
            const point = pointMap.get(date)
            const rows = list
              .map((item: any) => {
                const name = item.seriesName ?? ''
                const value = Number(item.value ?? 0)
                const valueText =
                  item.seriesIndex === 0
                    ? `¥${amountText(value)}`
                    : item.seriesIndex === 2
                      ? `${value.toFixed(2)}%`
                      : `${numberText(value)}（${Number(point?.salesQtyShare ?? 0).toFixed(2)}%）`
                return `<div>${name}：${valueText}</div>`
              })
              .join('')
            return `<div style="font-weight:600;margin-bottom:4px">${date}</div>${rows}`
          }
        },
        xAxis: {
          type: 'category',
          data: dates,
          boundaryGap: false,
          axisLine: { lineStyle: { color: split } },
          axisTick: { show: false },
          axisLabel: {
            color: text,
            fontSize: 11,
            formatter: (value: string) => value.slice(5)
          }
        },
        yAxis: [
          {
            type: 'value',
            name: t('page.compassSupplier.salesAmount'),
            nameTextStyle: { color: text, fontSize: 11 },
            splitLine: { lineStyle: { color: split, type: 'dashed' } },
            axisLabel: {
              color: text,
              fontSize: 11,
              formatter: (value: number) => compactAmount(value)
            }
          },
          {
            type: 'value',
            name: t('page.compassSupplier.salesQty'),
            nameTextStyle: { color: text, fontSize: 11 },
            splitLine: { show: false },
            axisLabel: {
              color: text,
              fontSize: 11,
              formatter: (value: number) => compactNumber(value)
            }
          },
          {
            type: 'value',
            name: t('page.compassSupplier.salesAmountShare'),
            position: 'right',
            offset: 52,
            min: 0,
            nameTextStyle: { color: text, fontSize: 11 },
            splitLine: { show: false },
            axisLabel: {
              color: text,
              fontSize: 11,
              formatter: (value: number) =>
                value === 0 ? '0%' : `${value.toFixed(value >= 10 ? 0 : 2)}%`
            }
          }
        ],
        series: [
          {
            name: t('page.compassSupplier.salesAmount'),
            type: 'line',
            smooth: true,
            symbolSize: 5,
            data: amounts,
            itemStyle: { color: primary },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(64,158,255,0.22)' },
                  { offset: 1, color: 'rgba(64,158,255,0.02)' }
                ]
              }
            }
          },
          {
            name: t('page.compassSupplier.salesQty'),
            type: 'line',
            yAxisIndex: 1,
            smooth: true,
            symbolSize: 4,
            data: quantities,
            itemStyle: { color: '#14DEBA' },
            lineStyle: { type: 'dashed', width: 2 }
          },
          {
            name: t('page.compassSupplier.salesAmountShare'),
            type: 'line',
            yAxisIndex: 2,
            smooth: true,
            symbolSize: 4,
            data: amountShares,
            itemStyle: { color: '#FF9F43' },
            lineStyle: { width: 2 }
          }
        ]
      },
      dates.length === 0
    )
  }

  const openTrend = async (name: string) => {
    if (!name) return
    trendName.value = name
    trendVisible.value = true
    trendLoading.value = true
    trendData.value = null
    try {
      trendData.value = await fetchCompassSupplierTrend({
        ...params.value,
        supplierName: name
      })
      await nextTick()
      renderTrendChart()
    } catch (error) {
      trendVisible.value = false
      ElMessage.error((error as Error)?.message || t('page.compassSupplier.trendLoadFailed'))
    } finally {
      trendLoading.value = false
    }
  }

  const openTopMsns = async (name: string) => {
    if (!name) return
    topName.value = name
    topVisible.value = true
    topLoading.value = true
    topData.value = null
    try {
      topData.value = await fetchCompassSupplierTopMsns({
        ...params.value,
        supplierName: name,
        limit: 50
      })
    } catch (error) {
      topVisible.value = false
      ElMessage.error((error as Error)?.message || t('page.compassTopMsn.loadFailed'))
    } finally {
      topLoading.value = false
    }
  }

  const load = async () => {
    if (!canView.value) {
      forbidden.value = true
      return
    }
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      data.value = await fetchCompassSupplierAnalysis(params.value)
      await nextTick()
      renderCharts()
      recompute()
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) {
        forbidden.value = true
      } else {
        errorText.value = e?.message || t('page.compassSupplier.loadFailed')
      }
    } finally {
      loading.value = false
    }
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

  const onWarehouseChange = () => load()

  const onQuickChange = () => {
    if (!isCustom.value) load()
  }

  const onCompareChange = () => load()

  const onSearch = () => {
    if (!validate()) return
    load()
  }

  const onReset = () => {
    quickKey.value = '14'
    customRange.value = null
    compareMode.value = 'prev'
    warehouses.value = defaultWarehouses()
    keyword.value = ''
    load()
  }

  onMounted(async () => {
    pageStaleStore.clear(PAGE_STALE_KEYS.compassAnalysis)
    await loadWarehouseOptions()
    load()
  })

  onActivated(() => {
    if (pageStaleStore.consume(PAGE_STALE_KEYS.compassAnalysis)) load()
  })
</script>

<style lang="scss" scoped>
  .unset-dialog-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
  }

  .unset-sub {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .unset-empty {
    padding: 24px 0;
    text-align: center;
    font-size: 12px;
    color: var(--art-gray-600);
  }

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

  .range-item {
    margin-left: auto;
  }

  .range-tip {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .analysis-body {
    min-height: 240px;
  }

  .empty-card {
    padding: 40px;
  }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px;
    margin-bottom: 12px;
  }

  .kpi-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    padding: 12px 14px;
    background: var(--art-card-bg, var(--el-bg-color));
    border: 1px solid var(--art-card-border, var(--el-border-color-lighter));
    border-radius: var(--art-radius-md);
  }

  .kpi-label {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .kpi-value {
    overflow: hidden;
    font-size: 19px;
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

  .kpi-sub.up {
    color: var(--el-color-danger, #f56c6c);
  }

  .kpi-sub.down {
    color: var(--el-color-success, #67c23a);
  }

  .chart-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    gap: 12px;
    margin-bottom: 12px;
  }

  .chart-card {
    min-width: 0;
    padding: 16px 18px 8px;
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

  .card-total {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-color-primary);
    white-space: nowrap;
  }

  .click-hint {
    margin-top: 2px !important;
    font-size: 11px !important;
    color: var(--el-color-primary) !important;
  }

  .trend-body {
    min-height: 360px;
  }

  .trend-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    margin-bottom: 8px;
    font-size: 12px;
    color: var(--art-gray-600);

    span:first-child {
      font-weight: 600;
      color: var(--art-gray-800);
    }
  }

  .trend-chart {
    width: 100%;
    height: 330px;
  }

  .sub-chart {
    width: 100%;
    height: 300px;
    margin-top: 6px;
  }

  .table-card {
    min-width: 0;
  }

  .table-head {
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

    .table-sub {
      display: block;
      margin-top: 4px;
      font-size: 12px;
      color: var(--art-gray-600);
    }

    &__tools {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-shrink: 0;
    }
  }

  .share-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;

    :deep(.el-progress) {
      width: 100%;
    }
  }

  .up {
    color: var(--el-color-danger, #f56c6c);
  }

  .down {
    color: var(--el-color-success, #67c23a);
  }

  .flat {
    color: var(--art-gray-600);
  }

  @media (max-width: 1100px) {
    .chart-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 720px) {
    .range-item {
      margin-left: 0;
    }
  }
</style>
