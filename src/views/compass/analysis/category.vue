<!-- 罗盘数据分析：销售三级品类分析 -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassCategory.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.compassCategory.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.compassCategory.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.compassCategory.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.compassCategory.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="lastMonth">{{
              $t('page.compassCategory.lastMonth')
            }}</ElRadioButton>
            <ElRadioButton value="currentYear">{{
              $t('page.compassCategory.thisYear')
            }}</ElRadioButton>
            <ElRadioButton value="lastYear">{{
              $t('page.compassCategory.lastYear')
            }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.compassCategory.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.compassCategory.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.compassCategory.to')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="shortcuts"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassCategory.warehouse')">
          <ElSelect
            v-model="warehouses"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 220px"
            :placeholder="$t('page.compassCategory.allWarehouses')"
            @change="onWarehouseChange"
          >
            <ElOption v-for="w in warehouseOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassCategory.compare')">
          <ElSelect v-model="compareMode" style="width: 130px" @change="onCompareChange">
            <ElOption :label="$t('page.compassCategory.comparePrev')" value="prev" />
            <ElOption :label="$t('page.compassCategory.compareLastMonth')" value="lastMonth" />
            <ElOption :label="$t('page.compassCategory.compareLastYear')" value="lastYear" />
            <ElOption :label="$t('page.compassCategory.compareNone')" value="none" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">{{
            $t('page.common.search')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton v-if="canExport" :loading="exporting" :disabled="!data || loading" @click="onExport">{{
            $t('page.compassCategory.exportExcel')
          }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.startDate" class="range-item">
          <span class="range-tip">
            {{
              $t('page.compassCategory.dataRange', {
                start: data.startDate,
                end: data.endDate
              })
            }}
            <template v-if="data.prevStartDate">
              ·
              {{
                $t('page.compassCategory.vsRange', {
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
        {{ $t('page.compassCategory.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.compassCategory.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <div class="kpi-grid">
          <div class="kpi-card kpi-amount">
            <div class="kpi-label">{{ $t('page.compassCategory.salesAmount') }}</div>
            <div class="kpi-value">¥{{ compactAmount(total.salesAmount) }}</div>
            <div class="kpi-sub" :class="deltaClass(changes.salesAmount)">
              {{ $t('page.compassCategory.vsValue', { value: changeText(changes.salesAmount) }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassCategory.salesQty') }}</div>
            <div class="kpi-value">{{ compactNumber(total.salesQty) }}</div>
            <div class="kpi-sub" :class="deltaClass(changes.salesQty)">
              {{ $t('page.compassCategory.vsValue', { value: changeText(changes.salesQty) }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassCategory.unitPrice') }}</div>
            <div class="kpi-value">¥{{ compactAmount(total.avgPrice) }}</div>
            <div class="kpi-sub" :class="deltaClass(changes.avgPrice)">
              {{ $t('page.compassCategory.vsValue', { value: changeText(changes.avgPrice) }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassCategory.categoryCount') }}</div>
            <div class="kpi-value">{{ compactNumber(categories.length) }}</div>
            <div class="kpi-sub">{{ $t('page.compassCategory.categoryCountSub') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassCategory.onlineMsns') }}</div>
            <div class="kpi-value">{{ compactNumber(total.onlineMsns) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.compassCategory.activeCountSub', {
                  count: compactNumber(total.activeMsns)
                })
              }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassCategory.sellThroughRate') }}</div>
            <div class="kpi-value">{{ percentText(total.sellThroughRate, 1) }}%</div>
            <div class="kpi-sub">{{ $t('page.compassCategory.sellThroughFormula') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassCategory.clickRate') }}</div>
            <div class="kpi-value">{{ percentText(total.clickRate) }}%</div>
            <div class="kpi-sub">{{ $t('page.compassCategory.clickRateFormula') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassCategory.conversionRate') }}</div>
            <div class="kpi-value">{{ percentText(total.conversionRate) }}%</div>
            <div class="kpi-sub">{{ $t('page.compassCategory.conversionFormula') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassCategory.uvValue') }}</div>
            <div class="kpi-value">¥{{ compactAmount(total.uvValue) }}</div>
            <div class="kpi-sub">{{ $t('page.compassCategory.uvValueFormula') }}</div>
          </div>
        </div>

        <div class="chart-grid">
          <ElCard shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassCategory.topChartTitle') }}</h3>
                <span>{{ $t('page.compassCategory.topChartSub') }}</span>
                <span class="click-hint">{{ $t('page.compassCategory.trendHint') }}</span>
              </div>
              <span class="card-total">{{
                $t('page.compassCategory.cardTotal', { amount: compactAmount(total.salesAmount) })
              }}</span>
            </div>
            <div ref="barChartRef" class="sub-chart"></div>
          </ElCard>

          <ElCard shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassCategory.compositionTitle') }}</h3>
                <span>{{ $t('page.compassCategory.compositionSub') }}</span>
                <span class="click-hint">{{ $t('page.compassCategory.topMsnHint') }}</span>
              </div>
            </div>
            <div ref="pieChartRef" class="sub-chart"></div>
          </ElCard>
        </div>

        <ElCard shadow="never" class="table-card">
          <div class="table-head">
            <div>
              <h3>{{ $t('page.compassCategory.tableTitle') }}</h3>
              <span>{{ $t('page.compassCategory.tableSub', { total: categories.length }) }}</span>
            </div>
            <ElInput
              v-model="keyword"
              :placeholder="$t('page.compassCategory.searchCategory')"
              clearable
              style="width: 200px"
            />
          </div>

          <div ref="tableWrapRef">
            <ElTable :data="filteredRows" border stripe :max-height="maxHeight" row-key="name">
              <ElTableColumn
                prop="name"
                :label="$t('page.compassCategory.level3Category')"
                min-width="180"
                show-overflow-tooltip
              />
              <ElTableColumn
                prop="salesAmount"
                :label="$t('page.compassCategory.salesAmount')"
                min-width="130"
                align="right"
                sortable
              >
                <template #default="{ row }">¥{{ amountText(row.salesAmount) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="salesAmountShare"
                :label="$t('page.compassCategory.salesAmountShare')"
                min-width="130"
                align="right"
                sortable
              >
                <template #default="{ row }">{{ percentText(row.salesAmountShare, 1) }}%</template>
              </ElTableColumn>
              <ElTableColumn
                prop="salesQty"
                :label="$t('page.compassCategory.salesQty')"
                min-width="100"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="avgPrice"
                :label="$t('page.compassCategory.unitPrice')"
                min-width="110"
                align="right"
                sortable
              >
                <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="onlineMsns"
                :label="$t('page.compassCategory.onlineMsns')"
                min-width="110"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="activeMsns"
                :label="$t('page.compassCategory.activeMsns')"
                min-width="110"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="sellThroughRate"
                :label="$t('page.compassCategory.sellThroughRate')"
                min-width="110"
                align="right"
                sortable
              >
                <template #default="{ row }">{{ percentText(row.sellThroughRate, 1) }}%</template>
              </ElTableColumn>
              <ElTableColumn
                prop="activeStyles"
                :label="$t('page.compassCategory.activeStyles')"
                min-width="110"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="exposureUv"
                :label="$t('page.compassCategory.exposureUv')"
                min-width="110"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="detailUv"
                :label="$t('page.compassCategory.detailUv')"
                min-width="110"
                align="right"
                sortable
              />
              <ElTableColumn
                prop="clickRate"
                :label="$t('page.compassCategory.clickRate')"
                min-width="100"
                align="right"
                sortable
              >
                <template #default="{ row }">{{ percentText(row.clickRate) }}%</template>
              </ElTableColumn>
              <ElTableColumn
                prop="conversionRate"
                :label="$t('page.compassCategory.conversionRate')"
                min-width="110"
                align="right"
                sortable
              >
                <template #default="{ row }">{{ percentText(row.conversionRate) }}%</template>
              </ElTableColumn>
              <ElTableColumn
                prop="change"
                :label="$t('page.compassCategory.salesAmountCompare')"
                min-width="120"
                align="right"
                sortable
              >
                <template #default="{ row }">
                  <span :class="deltaClass(row.change)">{{ changeText(row.change) }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.compassCategory.trendButton')"
                width="86"
                align="center"
                fixed="right"
              >
                <template #default="{ row }">
                  <ElButton link type="primary" @click="openTrend(row.name)">
                    {{ $t('page.compassCategory.trendButton') }}
                  </ElButton>
                </template>
              </ElTableColumn>
            </ElTable>
          </div>
        </ElCard>
      </template>
    </div>

    <ElDialog
      v-model="trendVisible"
      :title="$t('page.compassCategory.trendDialogTitle', { name: trendCategory })"
      width="860px"
      append-to-body
      destroy-on-close
    >
      <div v-loading="trendLoading" class="trend-body">
        <div class="trend-meta">
          <span>{{ trendCategory }}</span>
          <span v-if="trendData?.startDate">
            {{
              $t('page.compassCategory.trendRange', {
                start: trendData.startDate,
                end: trendData.endDate
              })
            }}
          </span>
          <span v-if="trendData">
            {{
              $t('page.compassCategory.trendTotal', {
                amount: amountText(trendData.totalAmount),
                qty: numberText(trendData.totalQty)
              })
            }}
          </span>
        </div>
        <div ref="trendChartRef" class="trend-chart"></div>
      </div>
    </ElDialog>

    <TopMsnDialog
      v-model="topVisible"
      :loading="topLoading"
      :name="topName"
      :data="topData"
    />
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
    fetchCompassCategoryAnalysis,
    fetchCompassCategoryTrend,
    fetchCompassCategoryTopMsns,
    fetchCompassAnalysisWarehouses,
    type AnalysisRangeParams,
    type CompassAnalysisChanges,
    type CompassAnalysisMetrics,
    type CompassCategoryAnalysisResponse,
    type CompassCategoryTrendResponse,
    type CompassCompareMode,
    type CompassTopMsnResponse
  } from '@/api/compass-analysis'
  import TopMsnDialog from './modules/top-msn-dialog.vue'
  import { ElMessage } from 'element-plus'
  import { useQuickDateRange } from '@/hooks/core/useQuickDateRange'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    compareModeLabel,
    exportTimeText,
    seriesSheet,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'

  defineOptions({ name: 'CompassAnalysisCategory' })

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
  const data = ref<CompassCategoryAnalysisResponse | null>(null)
  const trendVisible = ref(false)
  const trendLoading = ref(false)
  const trendCategory = ref('')
  const trendData = ref<CompassCategoryTrendResponse | null>(null)
  const topVisible = ref(false)
  const topLoading = ref(false)
  const topName = ref('')
  const topData = ref<CompassTopMsnResponse | null>(null)
  const pageStaleStore = usePageStaleStore()
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('compass:analysis:category:export'))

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
  const categories = computed(() => data.value?.categories ?? [])
  /** 柱状图与导出共用的 Top15 口径 */
  const barItems = computed(() => categories.value.slice(0, 15))
  const hasData = computed(() => Number(total.value.salesAmount) > 0 || categories.value.length > 0)

  const tableRows = computed(() =>
    categories.value.map((item) => ({
      name: item.name,
      salesAmount: Number(item.metrics.salesAmount),
      salesAmountShare: Number(item.salesAmountShare),
      salesQty: item.metrics.salesQty,
      salesQtyShare: Number(item.salesQtyShare),
      avgPrice: Number(item.metrics.avgPrice),
      onlineMsns: item.metrics.onlineMsns,
      activeMsns: item.metrics.activeMsns,
      sellThroughRate: Number(item.metrics.sellThroughRate),
      activeStyles: item.metrics.activeStyles,
      exposureUv: item.metrics.exposureUv,
      detailUv: item.metrics.detailUv,
      clickRate: Number(item.metrics.clickRate),
      conversionRate: Number(item.metrics.conversionRate),
      change: item.changes.salesAmount
    }))
  )

  const filteredRows = computed(() => {
    const k = keyword.value.trim().toLowerCase()
    if (!k) return tableRows.value
    return tableRows.value.filter((row) => row.name.toLowerCase().includes(k))
  })

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const percentText = (value?: number | null, digits = 2) => Number(value ?? 0).toFixed(digits)

  const changeText = (value?: number | null) => {
    if (value === null || value === undefined) {
      return compareMode.value === 'none' ? t('page.compassCategory.compareOff') : '--'
    }
    return `${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(1)}%`
  }

  const deltaClass = (value?: number | null) => {
    if (value === null || value === undefined || Number(value) === 0) return 'flat'
    return Number(value) > 0 ? 'up' : 'down'
  }

  const buildExportSheets = (): AnalysisSheet[] => {
    const categoryData = data.value
    if (!categoryData) return []
    const m = categoryData.total
    const c = categoryData.changes
    return [
      {
        name: '概览',
        rows: [
          ['唯品会三级品类分析'],
          ['导出时间', exportTimeText()],
          ['数据区间', `${categoryData.startDate ?? '-'} ~ ${categoryData.endDate ?? '-'}`],
          ['仓库', warehouses.value.join('、') || '全部仓库'],
          ['对比周期', compareModeLabel(categoryData.compareMode)],
          [
            '对比区间',
            categoryData.prevStartDate
              ? `${categoryData.prevStartDate} ~ ${categoryData.prevEndDate}`
              : '-'
          ],
          ['分类筛选', keyword.value.trim() || '全部'],
          [],
          ['指标', '数值', '对比'],
          ['销售额(元)', analysisNumber(m.salesAmount), changeText(c.salesAmount)],
          ['销量(件)', analysisNumber(m.salesQty, 0), changeText(c.salesQty)],
          ['件单价(元)', analysisNumber(m.avgPrice), changeText(c.avgPrice)],
          ['三级分类数', categories.value.length],
          ['在线货号', analysisNumber(m.onlineMsns, 0)],
          ['动销货号', analysisNumber(m.activeMsns, 0), changeText(c.activeMsns)],
          ['动销率(%)', analysisNumber(m.sellThroughRate)],
          ['动销款数', analysisNumber(m.activeStyles, 0)],
          ['曝光UV', analysisNumber(m.exposureUv, 0), changeText(c.exposureUv)],
          ['商详UV', analysisNumber(m.detailUv, 0), changeText(c.detailUv)],
          ['点击率(%)', analysisNumber(m.clickRate), changeText(c.clickRate)],
          ['成交转化(%)', analysisNumber(m.conversionRate), changeText(c.conversionRate)],
          ['曝光UV价值(元)', analysisNumber(m.uvValue)]
        ]
      },
      {
        name: '三级分类明细',
        rows: [
          [
            '三级分类',
            '销售额(元)',
            '销售额占比(%)',
            '销量(件)',
            '销量占比(%)',
            '件单价(元)',
            '在线货号',
            '动销货号',
            '动销率(%)',
            '动销款数',
            '曝光UV',
            '商详UV',
            '点击率(%)',
            '成交转化(%)',
            '销售额对比'
          ],
          ...filteredRows.value.map((row) => [
            row.name,
            analysisNumber(row.salesAmount),
            analysisNumber(row.salesAmountShare),
            analysisNumber(row.salesQty, 0),
            analysisNumber(row.salesQtyShare),
            analysisNumber(row.avgPrice),
            analysisNumber(row.onlineMsns, 0),
            analysisNumber(row.activeMsns, 0),
            analysisNumber(row.sellThroughRate),
            analysisNumber(row.activeStyles, 0),
            analysisNumber(row.exposureUv, 0),
            analysisNumber(row.detailUv, 0),
            analysisNumber(row.clickRate),
            analysisNumber(row.conversionRate),
            changeText(row.change)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.amount,
          2: ANALYSIS_FORMATS.percent1,
          3: ANALYSIS_FORMATS.integer,
          4: ANALYSIS_FORMATS.percent1,
          5: ANALYSIS_FORMATS.amount,
          6: ANALYSIS_FORMATS.integer,
          7: ANALYSIS_FORMATS.integer,
          8: ANALYSIS_FORMATS.percent,
          9: ANALYSIS_FORMATS.integer,
          10: ANALYSIS_FORMATS.integer,
          11: ANALYSIS_FORMATS.integer,
          12: ANALYSIS_FORMATS.percent,
          13: ANALYSIS_FORMATS.percent
        }
      },
      seriesSheet(
        '销售额构成',
        '三级分类',
        pieItems.value.map((item) => item.name),
        [
          {
            name: '销售额(元)',
            values: pieItems.value.map((item) => analysisNumber(item.value)),
            format: ANALYSIS_FORMATS.amount
          },
          {
            name: '销售额占比(%)',
            values: pieItems.value.map((item) => analysisNumber(item.share)),
            format: ANALYSIS_FORMATS.percent1
          }
        ]
      ),
      seriesSheet(
        '销售额Top15对比',
        '三级分类',
        barItems.value.map((item) => item.name),
        [
          {
            name: '销售额(元)',
            values: barItems.value.map((item) => analysisNumber(item.metrics.salesAmount)),
            format: ANALYSIS_FORMATS.amount
          },
          {
            name: '销售额占比(%)',
            values: barItems.value.map((item) => analysisNumber(item.salesAmountShare)),
            format: ANALYSIS_FORMATS.percent1
          },
          {
            name: '销量(件)',
            values: barItems.value.map((item) => analysisNumber(item.metrics.salesQty, 0)),
            format: ANALYSIS_FORMATS.integer
          },
          {
            name: '在线货号',
            values: barItems.value.map((item) => analysisNumber(item.metrics.onlineMsns, 0)),
            format: ANALYSIS_FORMATS.integer
          },
          {
            name: '动销货号',
            values: barItems.value.map((item) => analysisNumber(item.metrics.activeMsns, 0)),
            format: ANALYSIS_FORMATS.integer
          }
        ]
      )
    ]
  }

  const onExport = () => {
    const categoryData = data.value
    if (!categoryData) return
    exportExcel(
      `唯品会三级品类分析_${categoryData.startDate ?? '未知'}_${categoryData.endDate ?? '未知'}`,
      buildExportSheets
    )
  }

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

  const buildBarOption = (): EChartsOption => {
    const items = [...barItems.value].reverse()
    const { primary, text, split } = chartTheme()
    return {
      animationDuration: 600,
      grid: { top: 10, right: 64, bottom: 8, left: 120 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const row = item?.dataIndex === undefined ? null : items[item.dataIndex]
          if (!row) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${row.name}</div>`,
            `<div>${t('page.compassCategory.tooltipSales', {
              value: amountText(row.metrics.salesAmount),
              share: percentText(row.salesAmountShare, 1)
            })}</div>`,
            `<div>${t('page.compassCategory.tooltipQty', {
              value: numberText(row.metrics.salesQty),
              share: percentText(row.salesQtyShare, 1)
            })}</div>`,
            `<div>${t('page.compassCategory.tooltipOnlineMsns', {
              value: numberText(row.metrics.onlineMsns)
            })}</div>`,
            `<div>${t('page.compassCategory.tooltipActiveMsns', {
              value: numberText(row.metrics.activeMsns),
              rate: percentText(row.metrics.sellThroughRate, 1)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: split, type: 'dashed' } },
        axisLabel: {
          color: text,
          fontSize: 11,
          formatter: (value: number) => compactNumber(value)
        }
      },
      yAxis: {
        type: 'category',
        data: items.map((item) => item.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 12, width: 108, overflow: 'truncate' }
      },
      series: [
        {
          type: 'bar',
          cursor: 'pointer',
          barMaxWidth: 14,
          data: items.map((item) => ({
            value: Number(item.metrics.salesAmount),
            itemStyle: { color: primary, borderRadius: [0, 4, 4, 0] }
          })),
          label: {
            show: true,
            position: 'right',
            color: text,
            fontSize: 11,
            formatter: (params: unknown) => {
              const item = params as { dataIndex?: number }
              const row = item.dataIndex === undefined ? null : items[item.dataIndex]
              return row ? `${percentText(row.salesAmountShare, 1)}%` : ''
            }
          }
        }
      ]
    }
  }

  const pieItems = computed(() => {
    const items = categories.value
    if (items.length <= 8) {
      return items.map((item) => ({
        name: item.name,
        value: Number(item.metrics.salesAmount),
        share: Number(item.salesAmountShare)
      }))
    }
    const head = items.slice(0, 8)
    const rest = items.slice(8)
    const restAmount = rest.reduce((sum, item) => sum + Number(item.metrics.salesAmount), 0)
    const restShare = rest.reduce((sum, item) => sum + Number(item.salesAmountShare), 0)
    return [
      ...head.map((item) => ({
        name: item.name,
        value: Number(item.metrics.salesAmount),
        share: Number(item.salesAmountShare)
      })),
      { name: t('page.compassCategory.other'), value: restAmount, share: restShare }
    ]
  })

  const buildPieOption = (): EChartsOption => {
    const items = pieItems.value
    const { primary, text } = chartTheme()
    const palette = [
      '#4ABEFF',
      '#FFAF20',
      '#14DEBA',
      '#FA8A6C',
      '#7C6CFF',
      '#43C7F4',
      '#F5A3C7',
      '#9ED36A',
      '#B9B9B9'
    ]
    return {
      animationDuration: 600,
      color: palette,
      tooltip: {
        trigger: 'item',
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const item = params as { dataIndex?: number }
          const row = item?.dataIndex === undefined ? null : items[item.dataIndex]
          if (!row) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${row.name}</div>`,
            `<div>${t('page.compassCategory.tooltipPieSales', { value: amountText(row.value) })}</div>`,
            `<div>${t('page.compassCategory.tooltipPieShare', {
              share: percentText(row.share, 1)
            })}</div>`
          ].join('')
        }
      },
      legend: {
        type: 'scroll',
        orient: 'vertical',
        right: 8,
        top: 'center',
        itemWidth: 10,
        itemHeight: 10,
        itemGap: 10,
        textStyle: { color: text, fontSize: 11 },
        pageIconColor: primary,
        pageIconInactiveColor: '#c0c4cc',
        pageTextStyle: { color: text, fontSize: 10 },
        formatter: (name: string) => (name.length > 10 ? `${name.slice(0, 10)}…` : name)
      },
      series: [
        {
          type: 'pie',
          cursor: 'pointer',
          radius: ['42%', '68%'],
          center: ['36%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: 'transparent', borderWidth: 2 },
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 12,
              fontWeight: 600,
              formatter: (params: unknown) => {
                const item = params as { name?: string; percent?: number }
                return `${item.name ?? ''}\n${Number(item.percent ?? 0).toFixed(1)}%`
              }
            }
          },
          data: items.map((item) => ({ name: item.name, value: item.value }))
        }
      ]
    }
  }

  const renderCharts = () => {
    if (!data.value) return
    if (categories.value.length) {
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
          if (params?.name && params.name !== t('page.compassCategory.other')) {
            openTopMsns(String(params.name))
          }
        })
      }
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
                const text =
                  item.seriesIndex === 0
                    ? `¥${amountText(value)}`
                    : item.seriesIndex === 2
                      ? `${value.toFixed(2)}%`
                      : `${numberText(value)}（${Number(point?.salesQtyShare ?? 0).toFixed(2)}%）`
                return `<div>${name}：${text}</div>`
              })
              .join('')
            return `<div style="font-weight:600;margin-bottom:4px">${date}</div>${rows}`
          }
        },
        xAxis: {
          type: 'category',
          data: dates,
          boundaryGap: false,
          axisLine: { lineStyle: { color: chartTheme().split } },
          axisTick: { show: false },
          axisLabel: {
            color: chartTheme().text,
            fontSize: 11,
            formatter: (value: string) => value.slice(5)
          }
        },
        yAxis: [
          {
            type: 'value',
            name: t('page.compassCategory.salesAmount'),
            nameTextStyle: { color: chartTheme().text, fontSize: 11 },
            splitLine: {
              lineStyle: { color: chartTheme().split, type: 'dashed' }
            },
            axisLabel: {
              color: chartTheme().text,
              fontSize: 11,
              formatter: (value: number) => compactAmount(value)
            }
          },
          {
            type: 'value',
            name: t('page.compassCategory.salesQty'),
            nameTextStyle: { color: chartTheme().text, fontSize: 11 },
            splitLine: { show: false },
            axisLabel: {
              color: chartTheme().text,
              fontSize: 11,
              formatter: (value: number) => compactNumber(value)
            }
          },
          {
            type: 'value',
            name: t('page.compassCategory.salesAmountShare'),
            position: 'right',
            offset: 52,
            min: 0,
            nameTextStyle: { color: chartTheme().text, fontSize: 11 },
            splitLine: { show: false },
            axisLabel: {
              color: chartTheme().text,
              fontSize: 11,
              formatter: (value: number) =>
                value === 0 ? '0%' : `${value.toFixed(value >= 10 ? 0 : 2)}%`
            }
          }
        ],
        series: [
          {
            name: t('page.compassCategory.salesAmount'),
            type: 'line',
            smooth: true,
            symbolSize: 5,
            data: amounts,
            itemStyle: { color: chartTheme().primary },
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
            name: t('page.compassCategory.salesQty'),
            type: 'line',
            yAxisIndex: 1,
            smooth: true,
            symbolSize: 4,
            data: quantities,
            itemStyle: { color: '#14DEBA' },
            lineStyle: { type: 'dashed', width: 2 }
          },
          {
            name: t('page.compassCategory.salesAmountShare'),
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
    if (!name || name === t('page.compassCategory.other')) return
    trendCategory.value = name
    trendVisible.value = true
    trendLoading.value = true
    trendData.value = null
    try {
      trendData.value = await fetchCompassCategoryTrend({
        ...params.value,
        categoryName: name
      })
      await nextTick()
      renderTrendChart()
    } catch (error) {
      trendVisible.value = false
      ElMessage.error(
        (error as Error)?.message || t('page.compassCategory.trendLoadFailed')
      )
    } finally {
      trendLoading.value = false
    }
  }

  const openTopMsns = async (name: string) => {
    if (!name || name === t('page.compassCategory.other')) return
    topName.value = name
    topVisible.value = true
    topLoading.value = true
    topData.value = null
    try {
      topData.value = await fetchCompassCategoryTopMsns({
        ...params.value,
        categoryName: name,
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
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      data.value = await fetchCompassCategoryAnalysis(params.value)
      await nextTick()
      renderCharts()
      recompute()
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) {
        forbidden.value = true
      } else {
        errorText.value = e?.message || t('page.compassCategory.loadFailed')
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

  const onWarehouseChange = () => {
    load()
  }

  const onQuickChange = () => {
    if (!isCustom.value) load()
  }

  const onCompareChange = () => {
    load()
  }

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
    height: 280px;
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

    span {
      display: block;
      margin-top: 4px;
      font-size: 12px;
      color: var(--art-gray-600);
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
