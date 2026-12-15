<!-- 唯品会销售 / 数据分析：价格变化分析（按区间内每日成交均价计算变化） -->
<template>
  <div class="price-change-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassPriceChange.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.compassPriceChange.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.compassPriceChange.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.compassPriceChange.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.compassPriceChange.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="lastMonth">{{
              $t('page.compassPriceChange.lastMonth')
            }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.compassPriceChange.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.compassPriceChange.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            unlink-panels
            :range-separator="$t('page.compassPriceChange.to')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="dateRangeShortcuts"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassPriceChange.warehouse')">
          <ElSelect
            v-model="warehouses"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 210px"
            :placeholder="$t('page.compassPriceChange.allWarehouses')"
          >
            <ElOption v-for="w in warehouseOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassPriceChange.category')">
          <ElSelect
            v-model="categories"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            filterable
            style="width: 200px"
            :placeholder="$t('page.compassPriceChange.categoryPlaceholder')"
          >
            <ElOption v-for="c in categoryOptions" :key="c" :label="c" :value="c" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassPriceChange.direction')">
          <ElSelect v-model="direction" style="width: 130px">
            <ElOption :label="$t('page.compassPriceChange.directionAll')" value="" />
            <ElOption :label="$t('page.compassPriceChange.directionUp')" value="up" />
            <ElOption :label="$t('page.compassPriceChange.directionDown')" value="down" />
            <ElOption :label="$t('page.compassPriceChange.directionFlat')" value="flat" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassPriceChange.sortBy')">
          <ElSelect v-model="sortBy" style="width: 150px" @change="onSearch">
            <ElOption :label="$t('page.compassPriceChange.sortChangeRate')" value="changeRate" />
            <ElOption
              :label="$t('page.compassPriceChange.sortChangeAmount')"
              value="changeAmount"
            />
            <ElOption :label="$t('page.compassPriceChange.sortChangeCount')" value="changeCount" />
            <ElOption :label="$t('page.compassPriceChange.sortSalesQty')" value="salesQty" />
            <ElOption :label="$t('page.compassPriceChange.sortSalesAmount')" value="salesAmount" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassPriceChange.keyword')">
          <ElInput
            v-model="keyword"
            clearable
            :placeholder="$t('page.compassPriceChange.keywordPlaceholder')"
            style="width: 220px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">
            {{ $t('page.common.search') }}
          </ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
      <div v-if="data?.statStart" class="range-text">
        {{
          $t('page.compassPriceChange.rangeText', {
            start: data.statStart,
            end: data.statEnd
          })
        }}
      </div>
    </ElCard>

    <div class="summary-row">
      <div class="summary-item is-up">
        <div class="summary-value">{{ summary.upCount }}</div>
        <div class="summary-label">{{ $t('page.compassPriceChange.summaryUp') }}</div>
      </div>
      <div class="summary-item is-down">
        <div class="summary-value">{{ summary.downCount }}</div>
        <div class="summary-label">{{ $t('page.compassPriceChange.summaryDown') }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">{{ summary.flatCount }}</div>
        <div class="summary-label">{{ $t('page.compassPriceChange.summaryFlat') }}</div>
      </div>
      <div class="summary-item is-danger">
        <div class="summary-value">{{ summary.belowFloorCount }}</div>
        <div class="summary-label">{{ $t('page.compassPriceChange.summaryBelowFloor') }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">{{ formatRate(summary.avgChangeRate) }}</div>
        <div class="summary-label">{{ $t('page.compassPriceChange.summaryAvgRate') }}</div>
      </div>
    </div>

    <ElCard class="table-card" shadow="never">
      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="loadData"
      />
      <ElTable
        v-loading="loading"
        :data="records"
        border
        stripe
        row-key="msn"
        max-height="600"
        @row-click="openTrend"
      >
        <ElTableColumn
          :label="$t('page.compassPriceChange.msn')"
          width="130"
          fixed="left"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.msn }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.osn')" width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.osn || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.compassPriceChange.productName')"
          min-width="200"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.productName || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.compassPriceChange.warehouse')"
          width="120"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.warehouse || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.firstPrice')" width="120" align="right">
          <template #default="{ row }">
            {{ formatMoney(row.firstPrice) }}
            <div class="date-hint">{{ row.firstDate || '-' }}</div>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.lastPrice')" width="120" align="right">
          <template #default="{ row }">
            <strong>{{ formatMoney(row.lastPrice) }}</strong>
            <div class="date-hint">{{ row.lastDate || '-' }}</div>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.minPrice')" width="110" align="right">
          <template #default="{ row }">{{ formatMoney(row.minPrice) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.maxPrice')" width="110" align="right">
          <template #default="{ row }">{{ formatMoney(row.maxPrice) }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.compassPriceChange.changeAmount')"
          width="110"
          align="right"
        >
          <template #default="{ row }">
            <span :class="rateClass(row.changeAmount)">
              {{
                row.changeAmount == null
                  ? '-'
                  : `${row.changeAmount > 0 ? '+' : ''}${formatMoney(row.changeAmount)}`
              }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.changeRate')" width="110" align="right">
          <template #default="{ row }">
            <span :class="rateClass(row.changeRate)">
              {{
                row.changeRate == null
                  ? '-'
                  : `${row.changeRate > 0 ? '+' : ''}${Number(row.changeRate).toFixed(1)}%`
              }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.changeCount')" width="100" align="right">
          <template #default="{ row }">{{ row.changeCount }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.salesQty')" width="90" align="right">
          <template #default="{ row }">{{ formatInt(row.salesQty) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.salesAmount')" width="120" align="right">
          <template #default="{ row }">¥{{ formatMoney(row.salesAmount) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.floorPrice')" width="110" align="right">
          <template #default="{ row }">{{ formatMoney(row.floorPrice) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.compassPriceChange.status')" width="110" align="center">
          <template #default="{ row }">
            <ElTag v-if="row.belowFloor" type="danger" effect="light">
              {{ $t('page.compassPriceChange.belowFloor') }}
            </ElTag>
            <ElTag v-else-if="(row.changeRate ?? 0) > 0" type="warning" effect="plain">
              {{ $t('page.compassPriceChange.up') }}
            </ElTag>
            <ElTag v-else-if="(row.changeRate ?? 0) < 0" type="success" effect="plain">
              {{ $t('page.compassPriceChange.down') }}
            </ElTag>
            <ElTag v-else type="info" effect="plain">
              {{ $t('page.compassPriceChange.flat') }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.compassPriceChange.trend')"
          width="100"
          align="center"
          fixed="right"
        >
          <template #default="{ row }">
            <ElLink type="primary" :underline="false" @click.stop="openTrend(row)">
              {{ $t('page.compassPriceChange.trend') }}
            </ElLink>
          </template>
        </ElTableColumn>
        <template #empty>
          <ElEmpty :description="$t('page.compassPriceChange.empty')" :image-size="110" />
        </template>
      </ElTable>
      <div class="pager">
        <ElPagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          :page-size="pageSize"
          :current-page="pageNum"
          :page-sizes="[20, 50, 100, 200]"
          @size-change="onSizeChange"
          @current-change="onCurrentChange"
        />
      </div>
      <div class="page-hint">{{ $t('page.compassPriceChange.hint') }}</div>
    </ElCard>

    <ElDialog
      v-model="trendState.visible"
      :title="$t('page.compassPriceChange.trendTitle', { msn: trendState.msn })"
      width="860px"
      destroy-on-close
      @opened="renderTrend"
    >
      <div v-loading="trendState.loading" ref="trendChartRef" class="trend-chart"></div>
      <ElEmpty
        v-if="!trendState.loading && !trendState.points.length"
        :description="$t('page.compassPriceChange.empty')"
        :image-size="90"
      />
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onMounted, reactive, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import {
    ElButton,
    ElCard,
    ElDatePicker,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElLink,
    ElMessage,
    ElOption,
    ElPagination,
    ElRadioButton,
    ElRadioGroup,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import {
    fetchCompassAnalysisWarehouses,
    fetchCompassPriceChange,
    fetchCompassPriceChangeTrend,
    type CompassPriceChangeItem,
    type CompassPriceChangeSummary,
    type CompassPriceChangeTrendPoint
  } from '@/api/compass-analysis'
  import { useChart } from '@/hooks/core/useChart'
  import { dateRangeShortcuts } from '@/utils/date-range'

  defineOptions({ name: 'CompassAnalysisPriceChange' })

  const { t } = useI18n()

  const loading = ref(false)
  const records = ref<CompassPriceChangeItem[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const categoryOptions = ref<string[]>([])
  const warehouseOptions = ref<string[]>([])
  const warehouses = ref<string[]>([])
  const categories = ref<string[]>([])
  const keyword = ref('')
  const direction = ref<'' | 'up' | 'down' | 'flat'>('')
  const sortBy = ref('changeRate')
  const summary = ref<CompassPriceChangeSummary>({
    upCount: 0,
    downCount: 0,
    flatCount: 0,
    belowFloorCount: 0,
    avgChangeRate: null
  })
  const statStart = ref<string | null>(null)
  const statEnd = ref<string | null>(null)
  const data = computed(() => ({ statStart: statStart.value, statEnd: statEnd.value }))

  type QuickKey = '7' | '14' | '30' | 'currentMonth' | 'lastMonth' | 'custom'
  const quickKey = ref<QuickKey>('30')
  const customRange = ref<[string, string] | null>(null)
  const isCustom = computed(() => quickKey.value === 'custom')

  const formatDate = (date: Date) => {
    const year = date.getFullYear()
    const month = `${date.getMonth() + 1}`.padStart(2, '0')
    const day = `${date.getDate()}`.padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const quickRange = computed<[string, string] | null>(() => {
    if (isCustom.value) return customRange.value
    const end = new Date()
    end.setHours(0, 0, 0, 0)
    const start = new Date(end)
    if (quickKey.value === 'currentMonth') {
      start.setDate(1)
    } else if (quickKey.value === 'lastMonth') {
      start.setMonth(start.getMonth() - 1, 1)
      end.setDate(0)
    } else {
      start.setDate(end.getDate() - (Number(quickKey.value) - 1))
    }
    return [formatDate(start), formatDate(end)]
  })

  const formatInt = (value?: number | null) =>
    value == null ? '-' : Number(value).toLocaleString('zh-CN')
  const formatMoney = (value?: number | null) =>
    value == null
      ? '-'
      : Number(value).toLocaleString('zh-CN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })
  const formatRate = (value?: number | null) =>
    value == null ? '-' : `${Number(value).toFixed(1)}%`

  /** 涨价红、降价绿（国内习惯） */
  const rateClass = (value?: number | null) => {
    if (value == null || value === 0) return 'rate-flat'
    return value > 0 ? 'rate-up' : 'rate-down'
  }

  const buildParams = () => {
    const range = quickRange.value
    return {
      startDate: range?.[0],
      endDate: range?.[1],
      warehouses: warehouses.value.length ? warehouses.value : undefined,
      categories: categories.value.length ? categories.value : undefined,
      keyword: keyword.value.trim() || undefined,
      direction: direction.value || undefined,
      sortBy: sortBy.value,
      sortOrder: 'desc',
      pageNum: pageNum.value,
      pageSize: pageSize.value
    }
  }

  const loadData = async () => {
    loading.value = true
    try {
      const page = await fetchCompassPriceChange(buildParams())
      records.value = page.records
      total.value = page.total
      summary.value = page.summary
      categoryOptions.value = page.categories
      statStart.value = page.statStart ?? null
      statEnd.value = page.statEnd ?? null
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.compassPriceChange.loadFailed'))
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadData()
  }

  const onQuickChange = () => {
    if (!isCustom.value) loadData()
  }

  const onReset = () => {
    quickKey.value = '30'
    customRange.value = null
    warehouses.value = []
    categories.value = []
    keyword.value = ''
    direction.value = ''
    sortBy.value = 'changeRate'
    onSearch()
  }

  const onSizeChange = (size: number) => {
    pageSize.value = size
    pageNum.value = 1
    loadData()
  }

  const onCurrentChange = (page: number) => {
    pageNum.value = page
    loadData()
  }

  // ---------------------------------------------------------------- 趋势

  const { chartRef: trendChartRef, initChart: initTrendChart } = useChart()

  const trendState = reactive({
    visible: false,
    loading: false,
    msn: '',
    points: [] as CompassPriceChangeTrendPoint[]
  })

  const renderTrend = async () => {
    await nextTick()
    if (!trendState.points.length) {
      initTrendChart({}, true)
      return
    }
    const dates = trendState.points.map((point) => point.date)
    const prices = trendState.points.map((point) => Number(point.avgPrice ?? 0))
    const qty = trendState.points.map((point) => Number(point.salesQty ?? 0))
    initTrendChart({
      tooltip: { trigger: 'axis' },
      legend: {
        data: [t('page.compassPriceChange.trendPrice'), t('page.compassPriceChange.trendQty')],
        top: 0
      },
      grid: { left: 56, right: 56, top: 44, bottom: 44 },
      xAxis: { type: 'category', data: dates, boundaryGap: false },
      yAxis: [
        { type: 'value', name: t('page.compassPriceChange.trendPrice'), scale: true },
        { type: 'value', name: t('page.compassPriceChange.trendQty'), splitLine: { show: false } }
      ],
      series: [
        {
          name: t('page.compassPriceChange.trendPrice'),
          type: 'line',
          smooth: true,
          symbolSize: 5,
          data: prices,
          areaStyle: { opacity: 0.12 }
        },
        {
          name: t('page.compassPriceChange.trendQty'),
          type: 'bar',
          yAxisIndex: 1,
          barMaxWidth: 18,
          data: qty
        }
      ]
    })
  }

  const openTrend = async (row: CompassPriceChangeItem) => {
    const range = quickRange.value
    trendState.visible = true
    trendState.loading = true
    trendState.msn = row.msn
    trendState.points = []
    try {
      const result = await fetchCompassPriceChangeTrend({
        msn: row.msn,
        startDate: range?.[0],
        endDate: range?.[1],
        warehouses: warehouses.value.length ? warehouses.value : undefined
      })
      trendState.points = result.points
    } finally {
      trendState.loading = false
    }
    await renderTrend()
  }

  onMounted(async () => {
    try {
      warehouseOptions.value = await fetchCompassAnalysisWarehouses()
    } catch {
      warehouseOptions.value = []
    }
    await loadData()
  })
</script>

<style scoped lang="scss">
  .price-change-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .filter-card :deep(.el-form-item) {
    margin-bottom: 8px;
  }

  .range-text {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .summary-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 12px;
  }

  .summary-item {
    padding: 12px 16px;
    border-radius: 8px;
    background: var(--el-bg-color-overlay);
    border: 1px solid var(--el-border-color-lighter);

    &.is-up {
      border-color: var(--el-color-danger-light-5);
    }

    &.is-down {
      border-color: var(--el-color-success-light-5);
    }

    &.is-danger {
      border-color: var(--el-color-danger-light-7);
    }
  }

  .summary-value {
    font-size: 20px;
    font-weight: 600;
  }

  .summary-label {
    margin-top: 2px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .table-card {
    flex: 1;
    min-height: 0;
  }

  .pager {
    display: flex;
    justify-content: flex-end;
    padding-top: 12px;
  }

  .page-hint {
    padding-top: 6px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .date-hint {
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }

  :deep(.rate-up) {
    color: var(--el-color-danger);
  }

  :deep(.rate-down) {
    color: var(--el-color-success);
  }

  :deep(.rate-flat) {
    color: var(--el-text-color-secondary);
  }

  .trend-chart {
    width: 100%;
    height: 420px;
  }
</style>
