<!-- 罗盘数据分析：新品动销率分析 -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassNewProduct.modeLabel')">
          <ElRadioGroup v-model="mode" @change="onModeChange">
            <ElRadioButton value="range">{{
              $t('page.compassNewProduct.modeRange')
            }}</ElRadioButton>
            <ElRadioButton value="launch">{{
              $t('page.compassNewProduct.modeLaunch')
            }}</ElRadioButton>
            <ElRadioButton value="next">{{ $t('page.compassNewProduct.modeNext') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <template v-if="mode === 'range'">
          <ElFormItem :label="$t('page.compassNewProduct.period')">
            <ElRadioGroup v-model="quickKey" @change="onQuickChange">
              <ElRadioButton value="7">{{ $t('page.compassNewProduct.last7Days') }}</ElRadioButton>
              <ElRadioButton value="14">{{
                $t('page.compassNewProduct.last14Days')
              }}</ElRadioButton>
              <ElRadioButton value="30">{{
                $t('page.compassNewProduct.last30Days')
              }}</ElRadioButton>
              <ElRadioButton value="currentMonth">{{
                $t('page.compassNewProduct.thisMonth')
              }}</ElRadioButton>
              <ElRadioButton value="lastMonth">{{
                $t('page.compassNewProduct.lastMonth')
              }}</ElRadioButton>
              <ElRadioButton value="currentYear">{{
                $t('page.compassNewProduct.thisYear')
              }}</ElRadioButton>
              <ElRadioButton value="lastYear">{{
                $t('page.compassNewProduct.lastYear')
              }}</ElRadioButton>
              <ElRadioButton value="custom">{{
                $t('page.compassNewProduct.custom')
              }}</ElRadioButton>
            </ElRadioGroup>
          </ElFormItem>
          <ElFormItem v-if="isCustom" :label="$t('page.compassNewProduct.dateLabel')">
            <ElDatePicker
              v-model="customRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              :range-separator="$t('page.compassNewProduct.to')"
              :start-placeholder="$t('page.common.startDate')"
              :end-placeholder="$t('page.common.endDate')"
              :shortcuts="shortcuts"
              style="width: 260px"
            />
          </ElFormItem>
        </template>
        <ElFormItem v-else :label="$t('page.compassNewProduct.launchMonthLabel')">
          <ElDatePicker
            v-model="launchMonth"
            type="month"
            value-format="YYYY-MM"
            :placeholder="$t('page.compassNewProduct.selectMonth')"
            style="width: 150px"
            @change="onMonthChange"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassNewProduct.warehouse')">
          <ElSelect
            v-model="warehouses"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 220px"
            :placeholder="$t('page.compassNewProduct.allWarehouses')"
            @change="onWarehouseChange"
          >
            <ElOption v-for="w in warehouseOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassNewProduct.compare')">
          <ElSelect v-model="compareMode" style="width: 130px" @change="onCompareChange">
            <ElOption :label="$t('page.compassNewProduct.comparePrev')" value="prev" />
            <ElOption :label="$t('page.compassNewProduct.compareLastMonth')" value="lastMonth" />
            <ElOption :label="$t('page.compassNewProduct.compareLastYear')" value="lastYear" />
            <ElOption :label="$t('page.compassNewProduct.compareNone')" value="none" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">{{
            $t('page.common.search')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton v-if="canExport" :loading="exporting" :disabled="!data || loading" @click="onExport">{{
            $t('page.compassNewProduct.exportExcel')
          }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.startDate" class="range-item">
          <span class="range-tip">
            <template v-if="data.launchMonth">
              {{ $t('page.compassNewProduct.launchMonthTip', { month: data.launchMonth }) }} ·
            </template>
            {{
              $t('page.compassNewProduct.activeRange', { start: data.startDate, end: data.endDate })
            }}
            <template v-if="data.prevStartDate">
              ·
              {{
                $t('page.compassNewProduct.vsRange', {
                  start: data.prevStartDate,
                  end: data.prevEndDate
                })
              }}
            </template>
          </span>
        </ElFormItem>
      </ElForm>
      <div class="scope-tip">{{ scopeTip }}</div>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.compassNewProduct.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !hasData" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.compassNewProduct.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <div class="kpi-grid">
          <div class="kpi-card kpi-amount">
            <div class="kpi-label">{{ $t('page.compassNewProduct.newMsns') }}</div>
            <div class="kpi-value">{{ numberText(summary.newMsns) }}</div>
            <div class="kpi-sub" :class="deltaClass(changes.newMsns)">
              {{ $t('page.compassNewProduct.vsValue', { value: changeText(changes.newMsns) }) }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassNewProduct.activeNewMsns') }}</div>
            <div class="kpi-value">{{ numberText(summary.activeMsns) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.compassNewProduct.notActive', {
                  count: numberText(summary.newMsns - summary.activeMsns)
                })
              }}
              ·
              <span :class="deltaClass(changes.activeMsns)">
                {{
                  $t('page.compassNewProduct.vsValue', { value: changeText(changes.activeMsns) })
                }}
              </span>
            </div>
          </div>
          <div class="kpi-card kpi-highlight">
            <div class="kpi-label">{{ $t('page.compassNewProduct.msnActiveRate') }}</div>
            <div class="kpi-value">{{ percentText(summary.msnActiveRate) }}%</div>
            <div class="kpi-sub" :class="deltaClass(changes.msnActiveRate)">
              {{
                $t('page.compassNewProduct.vsValue', { value: changeText(changes.msnActiveRate) })
              }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassNewProduct.newStyles') }}</div>
            <div class="kpi-value">{{ numberText(summary.newStyles) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.compassNewProduct.activeStylesCount', {
                  count: numberText(summary.activeStyles)
                })
              }}
              ·
              <span :class="deltaClass(changes.newStyles)">
                {{ $t('page.compassNewProduct.vsValue', { value: changeText(changes.newStyles) }) }}
              </span>
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassNewProduct.styleActiveRate') }}</div>
            <div class="kpi-value">{{ percentText(summary.styleActiveRate) }}%</div>
            <div class="kpi-sub" :class="deltaClass(changes.styleActiveRate)">
              {{
                $t('page.compassNewProduct.vsValue', { value: changeText(changes.styleActiveRate) })
              }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassNewProduct.newSalesAmount') }}</div>
            <div class="kpi-value">¥{{ amountText(summary.salesAmount) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.compassNewProduct.rangeShare', {
                  share: percentText(summary.salesAmountShare, 1)
                })
              }}
              ·
              <span :class="deltaClass(changes.salesAmount)">
                {{
                  $t('page.compassNewProduct.vsValue', { value: changeText(changes.salesAmount) })
                }}
              </span>
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassNewProduct.newSalesQty') }}</div>
            <div class="kpi-value">{{ numberText(summary.salesQty) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.compassNewProduct.unitPriceValue', { value: amountText(summary.avgPrice) })
              }}
              ·
              <span :class="deltaClass(changes.salesQty)">
                {{ $t('page.compassNewProduct.vsValue', { value: changeText(changes.salesQty) }) }}
              </span>
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassNewProduct.clickRate') }}</div>
            <div class="kpi-value">{{ percentText(summary.clickRate) }}%</div>
            <div class="kpi-sub">
              {{ $t('page.compassNewProduct.clickRateFormula') }} ·
              <span :class="deltaClass(changes.clickRate)">
                {{ $t('page.compassNewProduct.vsValue', { value: changeText(changes.clickRate) }) }}
              </span>
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassNewProduct.conversionRate') }}</div>
            <div class="kpi-value">{{ percentText(summary.conversionRate) }}%</div>
            <div class="kpi-sub">
              {{ $t('page.compassNewProduct.conversionFormula') }} ·
              <span :class="deltaClass(changes.conversionRate)">
                {{
                  $t('page.compassNewProduct.vsValue', {
                    value: changeText(changes.conversionRate)
                  })
                }}
              </span>
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.compassNewProduct.newExposure') }}</div>
            <div class="kpi-value">{{ compactNumber(summary.exposureUv) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.compassNewProduct.detailUvValue', {
                  value: compactNumber(summary.detailUv)
                })
              }}
            </div>
          </div>
        </div>

        <div class="chart-grid">
          <ElCard shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassNewProduct.trendTitle') }}</h3>
                <span>{{ $t('page.compassNewProduct.trendSub') }}</span>
              </div>
            </div>
            <div ref="trendChartRef" class="sub-chart"></div>
          </ElCard>

          <ElCard shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassNewProduct.rateTitle') }}</h3>
                <span>{{ $t('page.compassNewProduct.rateSub') }}</span>
              </div>
            </div>
            <div ref="gaugeChartRef" class="sub-chart"></div>
          </ElCard>
        </div>

        <ElCard shadow="never" class="table-card">
          <ElTabs v-model="activeTab" @tab-change="onTabChange">
            <ElTabPane :label="$t('page.compassNewProduct.tabCategory')" name="category">
              <div ref="categoryWrapRef">
                <ElTable
                  :data="categories"
                  border
                  stripe
                  row-key="name"
                  :max-height="categoryMaxHeight"
                >
                  <ElTableColumn
                    prop="name"
                    :label="$t('page.compassNewProduct.level3Category')"
                    min-width="180"
                    fixed="left"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="newMsns"
                    :label="$t('page.compassNewProduct.newMsnsCol')"
                    min-width="95"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="activeMsns"
                    :label="$t('page.compassNewProduct.activeMsnsCol')"
                    min-width="95"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="activeRate"
                    :label="$t('page.compassNewProduct.msnActiveRate')"
                    min-width="110"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">
                      <span class="rate-value">{{ percentText(row.activeRate) }}%</span>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="newStyles"
                    :label="$t('page.compassNewProduct.newStyles')"
                    min-width="95"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="activeStyles"
                    :label="$t('page.compassNewProduct.activeStylesCol')"
                    min-width="95"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="salesQty"
                    :label="$t('page.compassNewProduct.salesQty')"
                    min-width="85"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="salesAmount"
                    :label="$t('page.compassNewProduct.salesAmount')"
                    min-width="115"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">¥{{ amountText(row.salesAmount) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="avgPrice"
                    :label="$t('page.compassNewProduct.unitPrice')"
                    min-width="95"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="salesAmountShare"
                    :label="$t('page.compassNewProduct.newShareCol')"
                    min-width="115"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">
                      {{ percentText(row.salesAmountShare, 1) }}%
                    </template>
                  </ElTableColumn>
                </ElTable>
              </div>
            </ElTabPane>

            <ElTabPane :label="$t('page.compassNewProduct.tabProducts')" name="product">
              <div class="product-tip">{{ productTip }}</div>
              <div ref="productWrapRef">
                <ElTable
                  :data="products"
                  border
                  stripe
                  row-key="msn"
                  :max-height="productMaxHeight"
                >
                  <ElTableColumn
                    :label="$t('page.compassNewProduct.msnCol')"
                    min-width="220"
                    fixed="left"
                  >
                    <template #default="{ row }">
                      <div class="msn-cell">
                        <CompressedImage
                          v-if="row.imageUrl"
                          :src="row.imageUrl"
                          :preview-src-list="[row.imageUrl]"
                          fit="cover"
                          class="msn-thumb"
                        />
                        <div v-else class="msn-thumb no-img">
                          {{ $t('page.compassNewProduct.noImage') }}
                        </div>
                        <div class="msn-meta">
                          <div class="msn-code">{{ row.msn }}</div>
                          <div class="msn-name" :title="row.productName || ''">
                            {{ row.productName || '-' }}
                          </div>
                        </div>
                      </div>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="osn"
                    :label="$t('page.compassNewProduct.osnCol')"
                    min-width="110"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="categoryName"
                    :label="$t('page.compassNewProduct.level3Category')"
                    min-width="140"
                    show-overflow-tooltip
                  />
                  <ElTableColumn
                    prop="firstDate"
                    :label="$t('page.compassNewProduct.firstDateCol')"
                    min-width="105"
                    sortable
                  />
                  <ElTableColumn
                    :label="$t('page.compassNewProduct.activeStatusCol')"
                    min-width="95"
                  >
                    <template #default="{ row }">
                      <ElTag :type="row.active ? 'success' : 'info'" size="small" effect="plain">
                        {{
                          row.active
                            ? $t('page.compassNewProduct.sold')
                            : $t('page.compassNewProduct.notSold')
                        }}
                      </ElTag>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="salesQty"
                    :label="$t('page.compassNewProduct.salesQty')"
                    min-width="85"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="salesAmount"
                    :label="$t('page.compassNewProduct.salesAmount')"
                    min-width="115"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">¥{{ amountText(row.salesAmount) }}</template>
                  </ElTableColumn>
                  <ElTableColumn
                    prop="exposureUv"
                    :label="$t('page.compassNewProduct.exposureUv')"
                    min-width="100"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="detailUv"
                    :label="$t('page.compassNewProduct.detailUv')"
                    min-width="100"
                    align="right"
                    sortable
                  />
                  <ElTableColumn
                    prop="clickRate"
                    :label="$t('page.compassNewProduct.clickRate')"
                    min-width="90"
                    align="right"
                    sortable
                  >
                    <template #default="{ row }">{{ percentText(row.clickRate) }}%</template>
                  </ElTableColumn>
                </ElTable>
              </div>
            </ElTabPane>
          </ElTabs>
        </ElCard>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onActivated, onMounted, ref } from 'vue'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { useI18n } from 'vue-i18n'
  import { ElMessage } from 'element-plus'
  import { graphic, type EChartsOption } from '@/plugins/echarts'
  import { getCssVar, hexToRgba } from '@/utils/ui'
  import { useChart } from '@/hooks/core/useChart'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import {
    fetchCompassAnalysisWarehouses,
    fetchCompassNewProductAnalysis,
    type CompassCompareMode,
    type CompassNewProductAnalysisResponse,
    type CompassNewProductChanges,
    type CompassNewProductMode,
    type CompassNewProductParams,
    type CompassNewProductSummary
  } from '@/api/compass-analysis'
  import { useQuickDateRange } from '@/hooks/core/useQuickDateRange'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    compareModeLabel,
    exportTimeText,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'

  defineOptions({ name: 'CompassAnalysisNewProduct' })

  const { t } = useI18n()

  const EMPTY_SUMMARY: CompassNewProductSummary = {
    newMsns: 0,
    activeMsns: 0,
    msnActiveRate: 0,
    newStyles: 0,
    activeStyles: 0,
    styleActiveRate: 0,
    salesQty: 0,
    salesAmount: 0,
    avgPrice: 0,
    exposureUv: 0,
    detailUv: 0,
    clickRate: 0,
    conversionRate: 0,
    totalSalesAmount: 0,
    salesAmountShare: 0
  }

  const EMPTY_CHANGES: CompassNewProductChanges = {
    newMsns: null,
    activeMsns: null,
    msnActiveRate: null,
    newStyles: null,
    activeStyles: null,
    styleActiveRate: null,
    salesQty: null,
    salesAmount: null,
    avgPrice: null,
    salesAmountShare: null,
    clickRate: null,
    conversionRate: null
  }

  const MODE_LABELS: Record<CompassNewProductMode, string> = {
    range: '区间动销',
    launch: '上新当月动销',
    next: '上新次月动销'
  }

  const defaultLaunchMonth = () => {
    const date = new Date()
    date.setDate(1)
    date.setMonth(date.getMonth() - 1)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  }

  const { quickKey, customRange, isCustom, range, days, shortcuts, validate } =
    useQuickDateRange('14')
  const mode = ref<CompassNewProductMode>('range')
  const launchMonth = ref(defaultLaunchMonth())
  const compareMode = ref<CompassCompareMode>('prev')
  const warehouses = ref<string[]>(['主仓'])
  const warehouseOptions = ref<string[]>([])
  const activeTab = ref<'category' | 'product'>('category')
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<CompassNewProductAnalysisResponse | null>(null)
  const pageStaleStore = usePageStaleStore()
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('compass:analysis:new-product:export'))

  const categoryWrapRef = ref<HTMLElement>()
  const productWrapRef = ref<HTMLElement>()
  const { maxHeight: categoryMaxHeight, recompute: recomputeCategoryTable } =
    useTableAutoHeight(categoryWrapRef)
  const { maxHeight: productMaxHeight, recompute: recomputeProductTable } =
    useTableAutoHeight(productWrapRef)

  const { chartRef: trendChartRef, initChart: initTrendChart } = useChart()
  const { chartRef: gaugeChartRef, initChart: initGaugeChart } = useChart()

  const params = computed<CompassNewProductParams>(() => {
    const base: CompassNewProductParams = {
      warehouses: warehouses.value,
      compare: compareMode.value
    }
    if (mode.value !== 'range') {
      return { ...base, mode: mode.value, launchMonth: launchMonth.value || undefined }
    }
    if (days.value !== null) return { ...base, mode: 'range', days: days.value }
    return {
      ...base,
      mode: 'range',
      startDate: range.value?.startDate,
      endDate: range.value?.endDate
    }
  })

  const summary = computed<CompassNewProductSummary>(() => data.value?.summary ?? EMPTY_SUMMARY)
  const changes = computed<CompassNewProductChanges>(() => data.value?.changes ?? EMPTY_CHANGES)
  const categories = computed(() => data.value?.categories ?? [])
  const products = computed(() => data.value?.products ?? [])
  const hasData = computed(() => summary.value.newMsns > 0 || categories.value.length > 0)

  const scopeTip = computed(() => {
    if (mode.value === 'launch') {
      return t('page.compassNewProduct.scopeLaunch')
    }
    if (mode.value === 'next') {
      return t('page.compassNewProduct.scopeNext')
    }
    return t('page.compassNewProduct.scopeRange')
  })

  const productTip = computed(() =>
    mode.value === 'next'
      ? t('page.compassNewProduct.tipNext')
      : mode.value === 'launch'
        ? t('page.compassNewProduct.tipLaunch')
        : t('page.compassNewProduct.tipRange')
  )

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
      return compareMode.value === 'none' ? t('page.compassNewProduct.compareOff') : '--'
    }
    return `${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(1)}%`
  }

  const deltaClass = (value?: number | null) => {
    if (value === null || value === undefined || Number(value) === 0) return 'flat'
    return Number(value) > 0 ? 'up' : 'down'
  }

  const compactNumber = (value?: number | null) => {
    const n = Number(value ?? 0)
    if (n >= 100000000) return `${(n / 100000000).toFixed(1)}亿`
    if (n >= 10000) return `${(n / 10000).toFixed(1)}万`
    return n.toLocaleString('zh-CN', { maximumFractionDigits: 0 })
  }

  const buildExportSheets = (): AnalysisSheet[] => {
    const newProduct = data.value
    if (!newProduct) return []
    const s = newProduct.summary
    const c = newProduct.changes
    return [
      {
        name: '概览',
        rows: [
          ['唯品会新品动销率分析'],
          ['导出时间', exportTimeText()],
          ['分析模式', MODE_LABELS[newProduct.mode] ?? newProduct.mode],
          ['上新月份', newProduct.launchMonth || '-'],
          [
            '上新批次区间',
            newProduct.cohortStartDate
              ? `${newProduct.cohortStartDate} ~ ${newProduct.cohortEndDate}`
              : '-'
          ],
          ['动销统计区间', `${newProduct.startDate ?? '-'} ~ ${newProduct.endDate ?? '-'}`],
          ['仓库', warehouses.value.join('、') || '全部仓库'],
          ['对比周期', compareModeLabel(newProduct.compareMode)],
          [
            '对比区间',
            newProduct.prevStartDate
              ? `${newProduct.prevStartDate} ~ ${newProduct.prevEndDate}`
              : '-'
          ],
          [],
          ['指标', '数值', '对比'],
          ['新品货号数', analysisNumber(s.newMsns, 0), changeText(c.newMsns)],
          ['动销新品货号', analysisNumber(s.activeMsns, 0), changeText(c.activeMsns)],
          ['未动销新品货号', analysisNumber(s.newMsns - s.activeMsns, 0)],
          ['货号动销率(%)', analysisNumber(s.msnActiveRate), changeText(c.msnActiveRate)],
          ['新品款数', analysisNumber(s.newStyles, 0), changeText(c.newStyles)],
          ['动销款数', analysisNumber(s.activeStyles, 0), changeText(c.activeStyles)],
          ['款号动销率(%)', analysisNumber(s.styleActiveRate), changeText(c.styleActiveRate)],
          ['新品销售额(元)', analysisNumber(s.salesAmount), changeText(c.salesAmount)],
          ['新品销售额占比(%)', analysisNumber(s.salesAmountShare), changeText(c.salesAmountShare)],
          ['新品销量(件)', analysisNumber(s.salesQty, 0), changeText(c.salesQty)],
          ['件单价(元)', analysisNumber(s.avgPrice), changeText(c.avgPrice)],
          ['点击率(%)', analysisNumber(s.clickRate), changeText(c.clickRate)],
          ['成交转化(%)', analysisNumber(s.conversionRate), changeText(c.conversionRate)],
          ['曝光UV', analysisNumber(s.exposureUv, 0)],
          ['商详UV', analysisNumber(s.detailUv, 0)],
          ['区间总销售额(元)', analysisNumber(s.totalSalesAmount)]
        ]
      },
      {
        name: '每日趋势',
        rows: [
          ['日期', '上架新品货号', '动销新品货号', '动销率(%)', '销量(件)', '销售额(元)'],
          ...newProduct.trend.map((point) => [
            point.statDate,
            analysisNumber(point.newMsns, 0),
            analysisNumber(point.activeMsns, 0),
            analysisNumber(point.activeRate),
            analysisNumber(point.salesQty, 0),
            analysisNumber(point.salesAmount)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.integer,
          2: ANALYSIS_FORMATS.integer,
          3: ANALYSIS_FORMATS.percent,
          4: ANALYSIS_FORMATS.integer,
          5: ANALYSIS_FORMATS.amount
        }
      },
      {
        name: '分类表现',
        rows: [
          [
            '三级分类',
            '新品货号',
            '动销货号',
            '货号动销率(%)',
            '新品款数',
            '动销款数',
            '销量(件)',
            '销售额(元)',
            '件单价(元)',
            '新品销售占比(%)'
          ],
          ...newProduct.categories.map((item) => [
            item.name,
            analysisNumber(item.newMsns, 0),
            analysisNumber(item.activeMsns, 0),
            analysisNumber(item.activeRate),
            analysisNumber(item.newStyles, 0),
            analysisNumber(item.activeStyles, 0),
            analysisNumber(item.salesQty, 0),
            analysisNumber(item.salesAmount),
            analysisNumber(item.avgPrice),
            analysisNumber(item.salesAmountShare)
          ])
        ],
        formats: {
          1: ANALYSIS_FORMATS.integer,
          2: ANALYSIS_FORMATS.integer,
          3: ANALYSIS_FORMATS.percent,
          4: ANALYSIS_FORMATS.integer,
          5: ANALYSIS_FORMATS.integer,
          6: ANALYSIS_FORMATS.integer,
          7: ANALYSIS_FORMATS.amount,
          8: ANALYSIS_FORMATS.amount,
          9: ANALYSIS_FORMATS.percent1
        }
      },
      {
        name: '新品明细',
        rows: [
          [
            '货号',
            '款号',
            '商品名称',
            '三级分类',
            '首次上架',
            '动销状态',
            '销量(件)',
            '销售额(元)',
            '曝光UV',
            '商详UV',
            '点击率(%)',
            '图片链接'
          ],
          ...newProduct.products.map((item) => [
            item.msn,
            item.osn || '-',
            item.productName || '-',
            item.categoryName || '-',
            item.firstDate || '-',
            item.active ? '已动销' : '未动销',
            analysisNumber(item.salesQty, 0),
            analysisNumber(item.salesAmount),
            analysisNumber(item.exposureUv, 0),
            analysisNumber(item.detailUv, 0),
            analysisNumber(item.clickRate),
            item.imageUrl || ''
          ])
        ],
        formats: {
          6: ANALYSIS_FORMATS.integer,
          7: ANALYSIS_FORMATS.amount,
          8: ANALYSIS_FORMATS.integer,
          9: ANALYSIS_FORMATS.integer,
          10: ANALYSIS_FORMATS.percent
        }
      }
    ]
  }

  const onExport = () => {
    const newProduct = data.value
    if (!newProduct) return
    const suffix =
      newProduct.mode === 'range'
        ? `${newProduct.startDate ?? '未知'}_${newProduct.endDate ?? '未知'}`
        : newProduct.launchMonth || `${newProduct.startDate ?? '未知'}`
    exportExcel(`唯品会新品动销率_${suffix}`, buildExportSheets)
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

  const buildTrendOption = (): EChartsOption => {
    const trend = data.value?.trend ?? []
    const { primary, text, split } = chartTheme()
    const activeColor = '#14DEBA'
    const rateColor = '#FFAF20'
    return {
      animationDuration: 600,
      grid: { top: 48, right: 56, bottom: 26, left: 56 },
      legend: {
        top: 0,
        left: 'center',
        itemWidth: 14,
        itemHeight: 8,
        itemGap: 16,
        textStyle: { color: text, fontSize: 11 }
      },
      tooltip: {
        trigger: 'axis',
        ...tooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const point = item?.dataIndex === undefined ? null : trend[item.dataIndex]
          if (!point) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${point.statDate}</div>`,
            `<div>${t('page.compassNewProduct.tooltipNew', {
              value: numberText(point.newMsns)
            })}</div>`,
            `<div>${t('page.compassNewProduct.tooltipActive', {
              value: numberText(point.activeMsns),
              rate: percentText(point.activeRate)
            })}</div>`,
            `<div>${t('page.compassNewProduct.tooltipQty', {
              value: numberText(point.salesQty)
            })}</div>`,
            `<div>${t('page.compassNewProduct.tooltipSales', {
              value: amountText(point.salesAmount)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: trend.map((point) => point.statDate.slice(5)),
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 11 }
      },
      yAxis: [
        {
          type: 'value',
          name: t('page.compassNewProduct.axisMsnCount'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { lineStyle: { color: split, type: 'dashed' } },
          axisLabel: { color: text, fontSize: 11 }
        },
        {
          type: 'value',
          name: t('page.compassNewProduct.axisRate'),
          min: 0,
          max: 100,
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: text, fontSize: 11, formatter: '{value}%' }
        }
      ],
      series: [
        {
          name: t('page.compassNewProduct.legendNew'),
          type: 'bar',
          barMaxWidth: 18,
          data: trend.map((point) => point.newMsns),
          itemStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: hexToRgba(primary, 0.75).rgba },
              { offset: 1, color: hexToRgba(primary, 0.2).rgba }
            ]),
            borderRadius: [4, 4, 0, 0]
          }
        },
        {
          name: t('page.compassNewProduct.legendActive'),
          type: 'bar',
          barMaxWidth: 18,
          data: trend.map((point) => point.activeMsns),
          itemStyle: { color: activeColor, borderRadius: [4, 4, 0, 0] }
        },
        {
          name: t('page.compassNewProduct.legendRate'),
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 5,
          data: trend.map((point) => Number(point.activeRate)),
          lineStyle: { width: 2.5, color: rateColor },
          itemStyle: { color: rateColor }
        }
      ]
    }
  }

  const buildGaugeOption = (): EChartsOption => {
    const { primary, text } = chartTheme()
    const msnColor = primary
    const styleColor = '#14DEBA'
    const gaugeBase = {
      type: 'gauge' as const,
      startAngle: 210,
      endAngle: -30,
      min: 0,
      max: 100,
      progress: { show: true, width: 12 },
      axisLine: { lineStyle: { width: 12 } },
      pointer: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      anchor: { show: false },
      detail: {
        valueAnimation: true,
        fontSize: 24,
        fontWeight: 600,
        offsetCenter: [0, '-4%'],
        formatter: '{value}%'
      },
      title: {
        offsetCenter: [0, '36%'],
        fontSize: 12,
        color: text
      }
    }
    return {
      animationDuration: 700,
      series: [
        {
          ...gaugeBase,
          center: ['28%', '55%'],
          radius: '72%',
          data: [
            {
              value: Number(summary.value.msnActiveRate),
              name: t('page.compassNewProduct.msnActiveRate')
            }
          ],
          progress: { show: true, width: 12, itemStyle: { color: msnColor } },
          axisLine: {
            lineStyle: { width: 12, color: [[1, hexToRgba(msnColor, 0.14).rgba]] }
          },
          detail: { ...gaugeBase.detail, color: msnColor }
        },
        {
          ...gaugeBase,
          center: ['72%', '55%'],
          radius: '72%',
          data: [
            {
              value: Number(summary.value.styleActiveRate),
              name: t('page.compassNewProduct.styleActiveRate')
            }
          ],
          progress: { show: true, width: 12, itemStyle: { color: styleColor } },
          axisLine: {
            lineStyle: { width: 12, color: [[1, hexToRgba(styleColor, 0.14).rgba]] }
          },
          detail: { ...gaugeBase.detail, color: styleColor }
        }
      ]
    }
  }

  const renderCharts = () => {
    if (!data.value) return
    initTrendChart(buildTrendOption())
    initGaugeChart(buildGaugeOption())
  }

  const recomputeTables = () => {
    recomputeCategoryTable()
    recomputeProductTable()
  }

  const load = async () => {
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      data.value = await fetchCompassNewProductAnalysis(params.value)
      await nextTick()
      renderCharts()
      recomputeTables()
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) {
        forbidden.value = true
      } else {
        errorText.value = e?.message || t('page.compassNewProduct.loadFailed')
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

  const onModeChange = () => {
    load()
  }

  const onMonthChange = () => {
    if (launchMonth.value) load()
  }

  const onQuickChange = () => {
    if (!isCustom.value) load()
  }

  const onCompareChange = () => {
    load()
  }

  const onSearch = () => {
    if (mode.value === 'range') {
      if (!validate()) return
    } else if (!launchMonth.value) {
      ElMessage.warning(
        t('page.common.selectRequired', { field: t('page.compassNewProduct.launchMonthLabel') })
      )
      return
    }
    load()
  }

  const onReset = () => {
    mode.value = 'range'
    quickKey.value = '14'
    customRange.value = null
    launchMonth.value = defaultLaunchMonth()
    compareMode.value = 'prev'
    warehouses.value = defaultWarehouses()
    activeTab.value = 'category'
    load()
  }

  const onTabChange = () => {
    nextTick(recomputeTables)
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

  .kpi-amount .kpi-value {
    color: var(--el-color-primary);
  }

  .kpi-highlight {
    background: var(--el-color-primary-light-9, #ecf5ff);
  }

  .kpi-highlight .kpi-value {
    color: var(--el-color-primary);
  }

  .kpi-sub {
    overflow: hidden;
    font-size: 11px;
    color: var(--art-gray-600);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .kpi-sub.up,
  .kpi-sub .up {
    color: var(--el-color-danger, #f56c6c);
  }

  .kpi-sub.down,
  .kpi-sub .down {
    color: var(--el-color-success, #67c23a);
  }

  .kpi-sub.flat,
  .kpi-sub .flat {
    color: var(--art-gray-600);
  }

  .chart-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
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

  .sub-chart {
    width: 100%;
    height: 280px;
    margin-top: 6px;
  }

  .table-card {
    min-width: 0;

    :deep(.el-tabs__header) {
      margin-bottom: 10px;
    }
  }

  .product-tip {
    margin-bottom: 8px;
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .rate-value {
    color: var(--el-color-primary);
    font-weight: 600;
  }

  .msn-cell {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .msn-thumb {
    flex: none;
    width: 42px;
    height: 52px;
    border-radius: var(--art-radius-xs);
  }

  .msn-thumb.no-img {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    color: var(--art-gray-600);
    background: var(--el-fill-color-light, var(--art-gray-100));
  }

  .msn-meta {
    min-width: 0;
  }

  .msn-code {
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .msn-name {
    overflow: hidden;
    font-size: 12px;
    color: var(--art-gray-600);
    text-overflow: ellipsis;
    white-space: nowrap;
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
