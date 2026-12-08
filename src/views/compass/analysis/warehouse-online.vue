<!-- 罗盘数据分析：各仓在线货号分析（单日 / 货号维度） -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassWarehouseOnline.date')">
          <ElDatePicker
            v-model="snapshotDate"
            type="date"
            value-format="YYYY-MM-DD"
            :placeholder="$t('page.compassWarehouseOnline.latestDataDay')"
            clearable
            :disabled-date="disableFutureDate"
            style="width: 150px"
            @change="load"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassWarehouseOnline.warehouse')">
          <ElSelect
            v-model="warehouses"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 220px"
            :placeholder="$t('page.compassWarehouseOnline.allWarehouses')"
            @change="load"
          >
            <ElOption v-for="w in warehouseOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="load">{{
            $t('page.common.search')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton v-if="canExport" :loading="exporting" :disabled="!data || loading" @click="onExport">{{
            $t('page.compassWarehouseOnline.exportExcel')
          }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.statDate" class="range-item">
          <span class="range-tip">{{
            $t('page.compassWarehouseOnline.snapshotSingle', { date: data.statDate })
          }}</span>
        </ElFormItem>
      </ElForm>
      <div class="scope-tip">{{ $t('page.compassWarehouseOnline.scopeTip') }}</div>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.compassWarehouseOnline.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.compassWarehouseOnline.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <div class="kpi-grid">
          <div class="kpi-card kpi-highlight">
            <div class="kpi-label">{{ $t('page.compassWarehouseOnline.onlineMsns') }}</div>
            <div class="kpi-value">{{ compactNumber(summary.onlineMsns) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.compassWarehouseOnline.involvedStyles', {
                  count: compactNumber(summary.styleCount)
                })
              }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassWarehouseOnline.monthNewMsns') }}</div>
            <div class="kpi-value">{{ compactNumber(summary.monthNewMsns) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.compassWarehouseOnline.shareOfOnline', {
                  value: percentText(monthNewShare)
                })
              }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassWarehouseOnline.categoryCoverage') }}</div>
            <div class="kpi-value">{{ compactNumber(categoryCount) }}</div>
            <div class="kpi-sub">{{ $t('page.compassWarehouseOnline.categoryCoverageSub') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassWarehouseOnline.warehouseCoverage') }}</div>
            <div class="kpi-value">{{ compactNumber(byWarehouse.length) }}</div>
            <div class="kpi-sub">
              {{ $t('page.compassWarehouseOnline.snapshotValue', { date: data.statDate }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassWarehouseOnline.activeMsns') }}</div>
            <div class="kpi-value">{{ compactNumber(activeCount) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.compassWarehouseOnline.activeRate', {
                  value: percentText(activeRate)
                })
              }}
            </div>
          </div>
        </div>

        <ElCard shadow="never" class="chart-card">
          <div class="card-head">
            <div>
              <h3>{{ $t('page.compassWarehouseOnline.chartTitle') }}</h3>
              <span>{{ $t('page.compassWarehouseOnline.chartSub') }}</span>
            </div>
          </div>
          <div ref="compareChartRef" class="sub-chart"></div>
        </ElCard>

        <ElCard shadow="never" class="table-card">
          <ElTabs v-model="activeTab" @tab-change="onTabChange">
            <ElTabPane
              :label="$t('page.compassWarehouseOnline.tabWarehouse')"
              name="warehouse"
              lazy
            >
              <div ref="warehouseWrapRef">
                <ElTable
                  :data="filteredByWarehouse"
                  border
                  stripe
                  row-key="warehouse"
                  :max-height="warehouseMaxHeight"
                  @filter-change="onWarehouseFilterChange"
                >
                  <ElTableColumn
                    prop="warehouse"
                    :label="$t('page.compassWarehouseOnline.warehouse')"
                    min-width="150"
                    show-overflow-tooltip
                    column-key="warehouse"
                    :filters="warehouseFilterOptions"
                    :filtered-value="whSelWarehouse"
                  />
                  <ElTableColumn
                    prop="onlineMsns"
                    :label="$t('page.compassWarehouseOnline.onlineMsns')"
                    min-width="140"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="styleCount"
                    :label="$t('page.compassWarehouseOnline.styleCount')"
                    min-width="140"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="activeMsns"
                    :label="$t('page.compassWarehouseOnline.activeMsns')"
                    min-width="120"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="activeRate"
                    :label="$t('page.compassWarehouseOnline.activeRateCol')"
                    min-width="110"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">
                      <span class="rate-value">{{ percentText(row.activeRate) }}%</span>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="monthNewMsns"
                    :label="$t('page.compassWarehouseOnline.monthNewMsnsCol')"
                    min-width="120"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="monthNewShare"
                    :label="$t('page.compassWarehouseOnline.monthNewShare')"
                    min-width="120"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">
                      <span class="rate-value">{{ percentText(row.monthNewShare) }}%</span>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="msnShare"
                    :label="$t('page.compassWarehouseOnline.msnShare')"
                    min-width="120"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">
                      <span class="rate-value">{{ percentText(row.msnShare) }}%</span>
                    </template>
                  </ElTableColumn>
                </ElTable>
              </div>
            </ElTabPane>

            <ElTabPane :label="$t('page.compassWarehouseOnline.tabCategory')" name="category" lazy>
              <div ref="categoryWrapRef">
                <ElTable
                  :data="pagedByCategory"
                  border
                  stripe
                  row-key="rowKey"
                  :max-height="categoryMaxHeight"
                  @sort-change="onSortChange('category')"
                  @filter-change="onWarehouseFilterChange"
                >
                  <ElTableColumn
                    prop="warehouse"
                    :label="$t('page.compassWarehouseOnline.warehouse')"
                    min-width="160"
                    show-overflow-tooltip
                    column-key="warehouse"
                    :filters="warehouseFilterOptions"
                    :filtered-value="whSelCategory"
                  />
                  <ElTableColumn
                    prop="name"
                    :label="$t('page.compassWarehouseOnline.category')"
                    min-width="200"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="onlineMsns"
                    :label="$t('page.compassWarehouseOnline.msnCount')"
                    min-width="130"
                    align="right"
                    sortable="custom"
                  />
                  <ElTableColumn
                    prop="msnShare"
                    :label="$t('page.compassWarehouseOnline.warehouseShare')"
                    min-width="130"
                    align="right"
                    sortable="custom"
                  >
                    <template #default="{ row }">
                      <span class="rate-value">{{ percentText(row.msnShare) }}%</span>
                    </template>
                  </ElTableColumn>
                </ElTable>
              </div>
              <ElPagination
                v-model:current-page="categoryPage"
                v-model:page-size="pageSize"
                class="pager"
                background
                layout="total, sizes, prev, pager, next, jumper"
                :page-sizes="[50, 100, 200, 500]"
                :total="filteredByCategory.length"
                @size-change="resetPages"
              />
            </ElTabPane>

            <ElTabPane
              :label="$t('page.compassWarehouseOnline.tabPriceBand')"
              name="priceBand"
              lazy
            >
              <div class="table-tip">
                {{ $t('page.compassWarehouseOnline.priceBandTip') }}
              </div>
              <div ref="priceBandWrapRef">
                <ElTable
                  :data="pagedByPriceBand"
                  border
                  stripe
                  row-key="rowKey"
                  :max-height="priceBandMaxHeight"
                  @sort-change="onSortChange('priceBand')"
                  @filter-change="onWarehouseFilterChange"
                >
                  <ElTableColumn
                    prop="warehouse"
                    :label="$t('page.compassWarehouseOnline.warehouse')"
                    min-width="160"
                    show-overflow-tooltip
                    column-key="warehouse"
                    :filters="warehouseFilterOptions"
                    :filtered-value="whSelPriceBand"
                  />
                  <ElTableColumn
                    prop="name"
                    :label="$t('page.compassWarehouseOnline.priceBand')"
                    min-width="150"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="onlineMsns"
                    :label="$t('page.compassWarehouseOnline.msnCount')"
                    min-width="130"
                    align="right"
                    sortable="custom"
                  />
                  <ElTableColumn
                    prop="msnShare"
                    :label="$t('page.compassWarehouseOnline.warehouseShare')"
                    min-width="130"
                    align="right"
                    sortable="custom"
                  >
                    <template #default="{ row }">
                      <span class="rate-value">{{ percentText(row.msnShare) }}%</span>
                    </template>
                  </ElTableColumn>
                </ElTable>
              </div>
              <ElPagination
                v-model:current-page="priceBandPage"
                v-model:page-size="pageSize"
                class="pager"
                background
                layout="total, sizes, prev, pager, next, jumper"
                :page-sizes="[50, 100, 200, 500]"
                :total="filteredByPriceBand.length"
                @size-change="resetPages"
              />
            </ElTabPane>

            <ElTabPane :label="$t('page.compassWarehouseOnline.tabMsn')" name="msn" lazy>
              <div class="table-tip">
                {{ $t('page.compassWarehouseOnline.msnTip') }}
              </div>
              <div ref="msnWrapRef">
                <ElTable
                  :data="pagedByMsn"
                  border
                  stripe
                  row-key="rowKey"
                  :max-height="msnMaxHeight"
                  @filter-change="onWarehouseFilterChange"
                >
                  <ElTableColumn
                    prop="warehouse"
                    :label="$t('page.compassWarehouseOnline.warehouse')"
                    min-width="160"
                    show-overflow-tooltip
                    column-key="warehouse"
                    :filters="warehouseFilterOptions"
                    :filtered-value="whSelMsn"
                  />
                  <ElTableColumn
                    prop="msn"
                    :label="$t('page.compassWarehouseOnline.msn')"
                    min-width="170"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="osn"
                    :label="$t('page.compassWarehouseOnline.styleNo')"
                    min-width="160"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="categoryName"
                    :label="$t('page.compassWarehouseOnline.category')"
                    min-width="200"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="priceBand"
                    :label="$t('page.compassWarehouseOnline.priceBand')"
                    min-width="130"
                  />
                  <ElTableColumn
                    prop="salesQty"
                    :label="$t('page.compassWarehouseOnline.salesQtyCol')"
                    min-width="110"
                    align="right"
                  >
                    <template #default="{ row }">{{ numberText(row.salesQty) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="isActive"
                    :label="$t('page.compassWarehouseOnline.activeFlagCol')"
                    min-width="90"
                    align="center"
                  >
                    <template #default="{ row }">
                      <ElTag :type="row.isActive ? 'success' : 'info'" size="small">
                        {{
                          row.isActive
                            ? $t('page.compassWarehouseOnline.activeYes')
                            : $t('page.compassWarehouseOnline.activeNo')
                        }}
                      </ElTag>
                    </template>
                  </ElTableColumn>
                </ElTable>
              </div>
              <ElPagination
                v-model:current-page="msnPage"
                v-model:page-size="pageSize"
                class="pager"
                background
                layout="total, sizes, prev, pager, next, jumper"
                :page-sizes="[50, 100, 200, 500]"
                :total="filteredByMsn.length"
                @size-change="resetPages"
              />
            </ElTabPane>
          </ElTabs>
        </ElCard>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onActivated, onMounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { graphic, type EChartsOption } from '@/plugins/echarts'
  import { compactNumber, getCssVar } from '@/utils/ui'
  import { useChart } from '@/hooks/core/useChart'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import {
    fetchCompassAnalysisWarehouses,
    fetchCompassWarehouseOnlineAnalysis,
    type CompassWarehouseOnlineItem,
    type CompassWarehouseOnlineResponse
  } from '@/api/compass-analysis'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    exportTimeText,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'

  defineOptions({ name: 'CompassAnalysisWarehouseOnline' })

  const { t } = useI18n()

  const snapshotDate = ref('')
  const warehouses = ref<string[]>([])
  const warehouseOptions = ref<string[]>([])
  const activeTab = ref<'warehouse' | 'category' | 'priceBand' | 'msn'>('warehouse')
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<CompassWarehouseOnlineResponse | null>(null)
  const pageSize = ref(100)
  const categoryPage = ref(1)
  const priceBandPage = ref(1)
  const msnPage = ref(1)
  type SortOrder = 'ascending' | 'descending'
  type SortState = { prop: string; order: SortOrder } | null
  const categorySort = ref<SortState>(null)
  const priceBandSort = ref<SortState>(null)
  const pageStaleStore = usePageStaleStore()
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('compass:analysis:warehouse-online:export'))

  const warehouseWrapRef = ref<HTMLElement>()
  const categoryWrapRef = ref<HTMLElement>()
  const priceBandWrapRef = ref<HTMLElement>()
  const msnWrapRef = ref<HTMLElement>()
  const { maxHeight: warehouseMaxHeight, recompute: recomputeWarehouseTable } =
    useTableAutoHeight(warehouseWrapRef)
  const { maxHeight: categoryMaxHeight, recompute: recomputeCategoryTable } =
    useTableAutoHeight(categoryWrapRef)
  const { maxHeight: priceBandMaxHeight, recompute: recomputePriceBandTable } =
    useTableAutoHeight(priceBandWrapRef)
  const { maxHeight: msnMaxHeight, recompute: recomputeMsnTable } = useTableAutoHeight(msnWrapRef)

  const { chartRef: compareChartRef, initChart: initCompareChart } = useChart()

  const EMPTY_ITEM: CompassWarehouseOnlineItem = {
    warehouse: '',
    onlineMsns: 0,
    styleCount: 0,
    msnShare: 0,
    activeMsns: 0,
    activeRate: 0,
    monthNewMsns: 0,
    monthNewShare: 0
  }

  const summary = computed(() => data.value?.summary ?? EMPTY_ITEM)
  const byWarehouse = computed(() => data.value?.byWarehouse ?? [])
  const byCategory = computed(() =>
    (data.value?.byCategory ?? []).map((item) => ({
      ...item,
      rowKey: `${item.warehouse}__${item.name}`
    }))
  )
  const byPriceBand = computed(() =>
    (data.value?.byPriceBand ?? []).map((item) => ({
      ...item,
      rowKey: `${item.warehouse}__${item.name}`
    }))
  )
  const byMsn = computed(() =>
    (data.value?.byMsn ?? []).map((item) => ({
      ...item,
      rowKey: `${item.warehouse}__${item.msn}`
    }))
  )

  /** 各表格表头「仓库」筛选，默认不筛选；只作用于表格，不重新请求接口 */
  const whSelWarehouse = ref<string[]>([])
  const whSelCategory = ref<string[]>([])
  const whSelPriceBand = ref<string[]>([])
  const whSelMsn = ref<string[]>([])
  const warehouseFilterOptions = computed(() =>
    byWarehouse.value.map((item) => ({ text: item.warehouse, value: item.warehouse }))
  )

  const filterByWarehouse = <T extends { warehouse: string }>(rows: T[], selected: string[]) =>
    selected.length ? rows.filter((row) => selected.includes(row.warehouse)) : rows

  const filteredByWarehouse = computed(() =>
    filterByWarehouse(byWarehouse.value, whSelWarehouse.value)
  )
  const filteredByCategory = computed(() =>
    filterByWarehouse(byCategory.value, whSelCategory.value)
  )
  const filteredByPriceBand = computed(() =>
    filterByWarehouse(byPriceBand.value, whSelPriceBand.value)
  )
  const filteredByMsn = computed(() => filterByWarehouse(byMsn.value, whSelMsn.value))

  const onWarehouseFilterChange = (filters: Record<string, string[]>) => {
    if (!('warehouse' in filters)) return
    const target = {
      warehouse: whSelWarehouse,
      category: whSelCategory,
      priceBand: whSelPriceBand,
      msn: whSelMsn
    }[activeTab.value]
    target.value = filters.warehouse ?? []
    resetPages()
  }

  const sortRows = <T,>(rows: T[], sort: SortState): T[] => {
    if (!sort) return rows
    const factor = sort.order === 'ascending' ? 1 : -1
    return [...rows].sort((a, b) => {
      const left = (a as Record<string, unknown>)[sort.prop]
      const right = (b as Record<string, unknown>)[sort.prop]
      if (typeof left === 'number' && typeof right === 'number') return (left - right) * factor
      return String(left ?? '').localeCompare(String(right ?? ''), 'zh-CN') * factor
    })
  }

  const paginate = <T,>(rows: T[], page: number) => {
    const start = (page - 1) * pageSize.value
    return rows.slice(start, start + pageSize.value)
  }

  const pagedByCategory = computed(() =>
    paginate(sortRows(filteredByCategory.value, categorySort.value), categoryPage.value)
  )
  const pagedByPriceBand = computed(() =>
    paginate(sortRows(filteredByPriceBand.value, priceBandSort.value), priceBandPage.value)
  )
  const pagedByMsn = computed(() => paginate(filteredByMsn.value, msnPage.value))

  const resetPages = () => {
    categoryPage.value = 1
    priceBandPage.value = 1
    msnPage.value = 1
  }

  const onSortChange =
    (kind: 'category' | 'priceBand') =>
    (payload: { prop?: string | null; order?: string | null }) => {
      const target = kind === 'category' ? categorySort : priceBandSort
      const page = kind === 'category' ? categoryPage : priceBandPage
      target.value =
        payload.prop && payload.order
          ? { prop: payload.prop, order: payload.order as SortOrder }
          : null
      page.value = 1
    }

  const hasData = computed(() => summary.value.onlineMsns > 0)
  const categoryCount = computed(() => new Set(byCategory.value.map((i) => i.name)).size)
  const noPriceCount = computed(() =>
    byPriceBand.value.filter((i) => i.name === '无成交价').reduce((sum, i) => sum + i.onlineMsns, 0)
  )
  const activeCount = computed(() => summary.value.activeMsns)
  const activeRate = computed(() =>
    summary.value.onlineMsns > 0 ? (activeCount.value / summary.value.onlineMsns) * 100 : 0
  )
  const noPriceShare = computed(() =>
    summary.value.onlineMsns > 0 ? (noPriceCount.value / summary.value.onlineMsns) * 100 : 0
  )
  const monthNewShare = computed(() =>
    summary.value.onlineMsns > 0 ? (summary.value.monthNewMsns / summary.value.onlineMsns) * 100 : 0
  )

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const percentText = (value?: number | null, digits = 2) => Number(value ?? 0).toFixed(digits)

  const disableFutureDate = (time: Date) => time.getTime() > Date.now()

  const renderChart = () => {
    if (!data.value) return
    initCompareChart(buildChartOption())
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

  const buildChartOption = (): EChartsOption => {
    const rows = byWarehouse.value
    const { primary, text, split } = chartTheme()
    return {
      animationDuration: 600,
      grid: { top: 40, right: 48, bottom: 20, left: 92 },
      legend: {
        top: 4,
        right: 12,
        itemWidth: 12,
        itemHeight: 10,
        textStyle: { color: text, fontSize: 11 }
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const index = (list[0] as { dataIndex?: number } | undefined)?.dataIndex
          const row = index === undefined ? undefined : rows[index]
          if (!row) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${row.warehouse}</div>`,
            `<div>${t('page.compassWarehouseOnline.tooltipOnline', {
              value: numberText(row.onlineMsns)
            })}</div>`,
            `<div>${t('page.compassWarehouseOnline.tooltipMonthNew', {
              value: numberText(row.monthNewMsns),
              share: percentText(row.monthNewShare)
            })}</div>`,
            `<div>${t('page.compassWarehouseOnline.tooltipStyles', {
              value: numberText(row.styleCount)
            })}</div>`,
            `<div>${t('page.compassWarehouseOnline.tooltipMsnShare', {
              value: percentText(row.msnShare)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: split, type: 'dashed' } },
        axisLabel: { color: text, fontSize: 11 }
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: rows.map((row) => row.warehouse),
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 11 }
      },
      series: [
        {
          name: t('page.compassWarehouseOnline.onlineMsns'),
          type: 'bar',
          barMaxWidth: 14,
          data: rows.map((row) => row.onlineMsns),
          itemStyle: {
            color: new graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: primary },
              { offset: 1, color: 'rgba(64, 158, 255, 0.55)' }
            ]),
            borderRadius: [0, 4, 4, 0]
          },
          label: {
            show: true,
            position: 'right',
            color: text,
            fontSize: 11
          }
        },
        {
          name: t('page.compassWarehouseOnline.monthNewMsns'),
          type: 'bar',
          barMaxWidth: 14,
          data: rows.map((row) => row.monthNewMsns),
          itemStyle: {
            color: new graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#67c23a' },
              { offset: 1, color: 'rgba(103, 194, 58, 0.5)' }
            ]),
            borderRadius: [0, 4, 4, 0]
          }
        }
      ]
    }
  }

  const recomputeTables = () => {
    recomputeWarehouseTable()
    recomputeCategoryTable()
    recomputePriceBandTable()
    recomputeMsnTable()
  }

  const load = async () => {
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    whSelWarehouse.value = []
    whSelCategory.value = []
    whSelPriceBand.value = []
    whSelMsn.value = []
    resetPages()
    try {
      data.value = await fetchCompassWarehouseOnlineAnalysis({
        date: snapshotDate.value || undefined,
        warehouses: warehouses.value
      })
      await nextTick()
      renderChart()
      recomputeTables()
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) {
        forbidden.value = true
      } else {
        errorText.value = e?.message || t('page.compassWarehouseOnline.loadFailed')
      }
    } finally {
      loading.value = false
    }
  }

  const loadWarehouseOptions = async () => {
    try {
      warehouseOptions.value = await fetchCompassAnalysisWarehouses()
    } catch {
      // 选项加载失败不阻断分析数据
    }
  }

  const onTabChange = () => {
    nextTick(recomputeTables)
  }

  const onReset = () => {
    snapshotDate.value = ''
    warehouses.value = []
    activeTab.value = 'warehouse'
    load()
  }

  const buildExportSheets = (): AnalysisSheet[] => {
    const result = data.value
    if (!result) return []
    const s = result.summary
    const warehouseRows = result.byWarehouse.map((item) => [
      item.warehouse,
      analysisNumber(item.onlineMsns, 0),
      analysisNumber(item.styleCount, 0),
      analysisNumber(item.activeMsns, 0),
      analysisNumber(item.activeRate),
      analysisNumber(item.monthNewMsns, 0),
      analysisNumber(item.monthNewShare),
      analysisNumber(item.msnShare)
    ])
    const dimensionRows = (
      items: Array<{ warehouse: string; name: string; onlineMsns: number; msnShare: number }>
    ) =>
      items.map((item) => [
        item.warehouse,
        item.name,
        analysisNumber(item.onlineMsns, 0),
        analysisNumber(item.msnShare)
      ])
    return [
      {
        name: '概览',
        rows: [
          ['唯品会各仓在线货号分析'],
          ['导出时间', exportTimeText()],
          ['快照日期（单日）', result.statDate || '-'],
          ['仓库', warehouses.value.join('、') || '全部仓库'],
          [],
          ['指标', '数值'],
          ['在线货号数', analysisNumber(s.onlineMsns, 0)],
          ['涉及款号数', analysisNumber(s.styleCount, 0)],
          ['动销货号数', analysisNumber(s.activeMsns, 0)],
          ['动销率(%)', analysisNumber(activeRate.value)],
          ['当月新品数', analysisNumber(s.monthNewMsns, 0)],
          ['当月新品占比(%)', analysisNumber(monthNewShare.value)],
          ['覆盖三级分类', analysisNumber(categoryCount.value, 0)],
          ['覆盖仓库', analysisNumber(result.byWarehouse.length, 0)],
          ['无成交价货号', analysisNumber(noPriceCount.value, 0)],
          ['无成交价占比(%)', analysisNumber(noPriceShare.value)],
          ['动销口径', '所选单日报表销量大于 0 的在线货号'],
          ['无成交价口径', '截至快照日没有成交记录，仅用于价格段划分']
        ]
      },
      {
        name: '分仓汇总',
        rows: [
          [
            '仓库',
            '在线货号数',
            '涉及款号数',
            '动销货号数',
            '动销率(%)',
            '当月新品',
            '新品占比(%)',
            '货号占比(%)'
          ],
          ...warehouseRows
        ],
        formats: {
          1: ANALYSIS_FORMATS.integer,
          2: ANALYSIS_FORMATS.integer,
          3: ANALYSIS_FORMATS.integer,
          4: ANALYSIS_FORMATS.percent,
          5: ANALYSIS_FORMATS.integer,
          6: ANALYSIS_FORMATS.percent,
          7: ANALYSIS_FORMATS.percent
        }
      },
      {
        name: '按品类',
        rows: [
          ['仓库', '三级分类', '货号数', '占该仓比例(%)'],
          ...dimensionRows(result.byCategory)
        ],
        formats: {
          2: ANALYSIS_FORMATS.integer,
          3: ANALYSIS_FORMATS.percent
        }
      },
      {
        name: '按价格段',
        rows: [['仓库', '价格段', '货号数', '占该仓比例(%)'], ...dimensionRows(result.byPriceBand)],
        formats: {
          2: ANALYSIS_FORMATS.integer,
          3: ANALYSIS_FORMATS.percent
        }
      },
      {
        name: '按货号',
        rows: [
          ['仓库', '货号', '款号', '三级分类', '价格段', '当日销量', '是否动销'],
          ...result.byMsn.map((item) => [
            item.warehouse,
            item.msn,
            item.osn,
            item.categoryName,
            item.priceBand,
            analysisNumber(item.salesQty, 0),
            item.isActive ? '是' : '否'
          ])
        ],
        formats: {
          5: ANALYSIS_FORMATS.integer
        }
      }
    ]
  }

  const onExport = () => {
    if (!data.value) return
    exportExcel(`唯品会各仓在线货号_${data.value.statDate || '最新'}`, buildExportSheets)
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

  .scope-tip {
    margin-top: 10px;
    padding-top: 10px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--art-gray-600);
    border-top: 1px dashed var(--art-card-border, var(--el-border-color-lighter));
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

  .kpi-highlight {
    background: var(--el-color-primary-light-9, #ecf5ff);
  }

  .kpi-highlight .kpi-value,
  .kpi-rate {
    color: var(--el-color-primary);
  }

  .kpi-sub {
    overflow: hidden;
    font-size: 11px;
    color: var(--art-gray-600);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chart-card {
    min-width: 0;
    padding: 16px 18px 8px;
    margin-bottom: 12px;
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

  .sub-chart {
    width: 100%;
    height: 240px;
    margin-top: 6px;
  }

  .table-card {
    min-width: 0;

    :deep(.el-tabs__header) {
      margin-bottom: 10px;
    }
  }

  .table-tip {
    margin-bottom: 8px;
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .pager {
    justify-content: flex-end;
    margin-top: 12px;
  }

  .rate-value {
    color: var(--el-color-primary);
    font-weight: 600;
  }
</style>
