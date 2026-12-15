<!-- 罗盘数据分析：销售单品分析 -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassProduct.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.compassProduct.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.compassProduct.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.compassProduct.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.compassProduct.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="lastMonth">{{
              $t('page.compassProduct.lastMonth')
            }}</ElRadioButton>
            <ElRadioButton value="currentYear">{{
              $t('page.compassProduct.thisYear')
            }}</ElRadioButton>
            <ElRadioButton value="lastYear">{{ $t('page.compassProduct.lastYear') }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.compassProduct.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.compassProduct.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.compassProduct.to')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="shortcuts"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassProduct.granularityLabel')">
          <ElRadioGroup v-model="granularity" @change="onGranularityChange">
            <ElRadioButton value="msn">{{ $t('page.compassProduct.msn') }}</ElRadioButton>
            <ElRadioButton value="osn">{{ $t('page.compassProduct.osn') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassProduct.warehouse')">
          <ElSelect
            v-model="warehouses"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 220px"
            :placeholder="$t('page.compassProduct.allWarehouses')"
            @change="onWarehouseChange"
          >
            <ElOption v-for="w in warehouseOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassProduct.level3CategoryLabel')">
          <ElSelect
            v-model="categories"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            filterable
            style="width: 240px"
            :placeholder="$t('page.compassProduct.allCategories')"
            @change="onCategoryChange"
          >
            <ElOption v-for="c in categoryOptions" :key="c" :label="c" :value="c" />
            <template #footer>
              <div class="category-footer">
                <div v-if="categoryShortcuts.length" class="shortcut-list">
                  <div v-for="item in categoryShortcuts" :key="item.name" class="shortcut-item">
                    <button
                      type="button"
                      class="shortcut-apply"
                      :title="item.categories.join('、')"
                      @click="applyShortcut(item)"
                    >
                      <span class="shortcut-name">{{ item.name }}</span>
                      <span class="shortcut-meta">{{
                        $t('page.compassProduct.shortcutCategoryCount', {
                          count: item.categories.length
                        })
                      }}</span>
                    </button>
                    <button
                      type="button"
                      class="shortcut-remove"
                      :title="$t('page.compassProduct.removeShortcut')"
                      @click="removeShortcut(item.name)"
                    >
                      ×
                    </button>
                  </div>
                </div>
                <div class="shortcut-save">
                  <ElInput
                    v-model="shortcutName"
                    size="small"
                    maxlength="20"
                    :placeholder="$t('page.compassProduct.shortcutNamePlaceholder')"
                    @keyup.enter="saveShortcut"
                  />
                  <ElButton
                    size="small"
                    type="primary"
                    plain
                    :disabled="!canSaveShortcut"
                    @click="saveShortcut"
                    >{{ $t('page.common.save') }}</ElButton
                  >
                </div>
              </div>
            </template>
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassProduct.osn')">
          <BatchSearchInput
            v-model="osns"
            :title="$t('page.compassProduct.osn')"
            :placeholder="$t('page.compassProduct.batchSearchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassProduct.msn')">
          <BatchSearchInput
            v-model="msns"
            :title="$t('page.compassProduct.msn')"
            :placeholder="$t('page.compassProduct.batchSearchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassProduct.productNameLabel')">
          <ElInput
            v-model="keyword"
            :placeholder="$t('page.compassProduct.productNamePlaceholder')"
            clearable
            style="width: 160px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">{{
            $t('page.common.search')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton v-if="canExport" :loading="exporting" :disabled="!data || loading" @click="onExport">{{
            $t('page.compassProduct.exportExcel')
          }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.startDate" class="range-item">
          <span class="range-tip">{{
            $t('page.compassProduct.dataRange', {
              start: data.startDate,
              end: data.endDate
            })
          }}</span>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.compassProduct.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !data?.rows.length" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.compassProduct.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <ElCard shadow="never" class="table-card">
          <div class="table-head">
            <div>
              <h3>
                {{
                  isOsn
                    ? $t('page.compassProduct.osnSalesDetailTitle')
                    : $t('page.compassProduct.msnSalesDetailTitle')
                }}
              </h3>
              <span
                >{{
                  isOsn
                    ? $t('page.compassProduct.tableTotalOsn', {
                        total: numberText(data.total)
                      })
                    : $t('page.compassProduct.tableTotalMsn', {
                        total: numberText(data.total)
                      })
                }}
                · {{ $t('page.compassProduct.sortHint') }}</span
              >
            </div>
          </div>

          <div ref="tableWrapRef">
            <ElTable
              :data="rows"
              border
              stripe
              :max-height="maxHeight"
              row-key="msn"
              :default-sort="{ prop: 'salesAmount', order: 'descending' }"
              @sort-change="onSortChange"
            >
              <ElTableColumn :label="$t('page.compassProduct.image')" width="84" fixed="left">
                <template #default="{ row }">
                  <CompressedImage
                    v-if="row.imageUrl"
                    :src="row.imageUrl"
                    :preview-src-list="[row.imageUrl]"
                    fit="cover"
                    class="thumb"
                  />
                  <span v-else class="sub-text">{{ $t('page.compassProduct.noImage') }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                v-if="!isOsn"
                :label="$t('page.compassProduct.msn')"
                width="140"
                fixed="left"
                show-overflow-tooltip
              >
                <template #default="{ row }">{{ row.msn || '-' }}</template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.compassProduct.osn')"
                width="130"
                fixed="left"
                show-overflow-tooltip
              >
                <template #default="{ row }">{{ row.osn || '-' }}</template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.compassProduct.productName')" min-width="260">
                <template #default="{ row }">
                  <div class="product-name">
                    <a
                      v-if="row.productUrl"
                      :href="row.productUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="product-link"
                      >{{ row.productName || row.productUrl }}</a
                    >
                    <template v-else>{{ row.productName || '-' }}</template>
                  </div>
                  <div v-if="isOsn" class="sub-text">
                    {{ $t('page.compassProduct.subMsnCount', { count: row.msnCount }) }}
                  </div>
                </template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.compassProduct.warehouse')" width="140">
                <template #default="{ row }">
                  <ElTag
                    v-if="row.warehouse && row.warehouse !== '未配置'"
                    size="small"
                    effect="plain"
                  >
                    {{ row.warehouse }}
                  </ElTag>
                  <span v-else class="sub-text">{{
                    row.warehouse || $t('page.compassProduct.notConfigured')
                  }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.compassProduct.level3Category')"
                width="130"
                show-overflow-tooltip
              >
                <template #default="{ row }">{{
                  row.categoryName || $t('page.compassProduct.uncategorized')
                }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="salesAmount"
                :label="$t('page.compassProduct.salesAmount')"
                width="130"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">
                  <span class="pay-amount">¥{{ compactAmount(row.salesAmount) }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                prop="salesQty"
                :label="$t('page.compassProduct.salesQty')"
                width="95"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">{{ numberText(row.salesQty) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="avgPrice"
                :label="$t('page.compassProduct.unitPrice')"
                width="105"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="exposureUv"
                :label="$t('page.compassProduct.exposureUv')"
                width="105"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">{{ compactNumber(row.exposureUv) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="detailUv"
                :label="$t('page.compassProduct.detailUv')"
                width="105"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">{{ numberText(row.detailUv) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="exposureUvValue"
                :label="$t('page.compassProduct.exposureUvValue')"
                width="120"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">¥{{ amountText(row.exposureUvValue) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="detailUvValue"
                :label="$t('page.compassProduct.detailUvValue')"
                width="120"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">¥{{ amountText(row.detailUvValue) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="clickRate"
                :label="$t('page.compassProduct.clickRate')"
                width="95"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">{{ percentText(row.clickRate) }}%</template>
              </ElTableColumn>
              <ElTableColumn
                prop="conversionRate"
                :label="$t('page.compassProduct.conversionRate')"
                width="100"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">{{ percentText(row.conversionRate) }}%</template>
              </ElTableColumn>
              <ElTableColumn
                prop="cartUv"
                :label="$t('page.compassProduct.cartUv')"
                width="95"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">{{ numberText(row.cartUv) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="favoriteCount"
                :label="$t('page.compassProduct.favoriteCount')"
                width="95"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">{{ numberText(row.favoriteCount) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="cartRate"
                :label="$t('page.compassProduct.cartRate')"
                width="95"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">{{ percentText(row.cartRate) }}%</template>
              </ElTableColumn>
              <ElTableColumn
                prop="customerCount"
                :label="$t('page.compassProduct.customerCount')"
                width="95"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">{{ numberText(row.customerCount) }}</template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.compassProduct.activeDays')" width="95" align="right">
                <template #default="{ row }">{{ numberText(row.activeDays) }}</template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.common.action')"
                width="72"
                fixed="right"
                align="center"
              >
                <template #default="{ row }">
                  <ElButton link type="primary" @click="openDetail(row)">{{
                    $t('page.common.detail')
                  }}</ElButton>
                </template>
              </ElTableColumn>
            </ElTable>

            <ElPagination
              class="pager"
              background
              layout="total, sizes, prev, pager, next, jumper"
              :total="data.total"
              :current-page="pageNum"
              :page-size="pageSize"
              :page-sizes="[20, 50, 100, 200]"
              @current-change="onPageChange"
              @size-change="onSizeChange"
            />
          </div>
        </ElCard>
      </template>
    </div>

    <ElDrawer
      v-model="detailVisible"
      :title="$t('page.compassProduct.detailTitle')"
      size="72%"
      class="product-detail-drawer"
      @opened="onDetailOpened"
      @closed="onDetailClosed"
    >
      <div v-loading="detailLoading" class="detail-body">
        <ElEmpty
          v-if="!detailLoading && !detail"
          :description="detailError || $t('page.compassProduct.detailEmptyText')"
        />
        <template v-else-if="detail">
          <div class="detail-head">
            <CompressedImage
              v-if="detail.imageUrl"
              :src="detail.imageUrl"
              :preview-src-list="[detail.imageUrl]"
              fit="cover"
              class="detail-thumb"
            />
            <div class="detail-info">
              <div class="detail-name">
                <a
                  v-if="detail.productUrl"
                  :href="detail.productUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="product-link"
                  >{{ detail.productName || detail.msn }}</a
                >
                <template v-else>{{ detail.productName || detail.msn }}</template>
              </div>
              <div class="detail-codes">
                <ElTag v-if="detail.msn" size="small" effect="plain">{{
                  $t('page.compassProduct.msnCode', { msn: detail.msn })
                }}</ElTag>
                <ElTag v-if="detail.osn" size="small" effect="plain">{{
                  $t('page.compassProduct.osnCode', { osn: detail.osn })
                }}</ElTag>
                <span v-if="detail.msnCount > 1" class="sub-text">{{
                  $t('page.compassProduct.styleMsnCount', { count: detail.msnCount })
                }}</span>
                <span class="sub-text">{{
                  detail.warehouse || $t('page.compassProduct.warehouseNotConfigured')
                }}</span>
                <span class="sub-text">{{
                  detail.categoryName || $t('page.compassProduct.uncategorized')
                }}</span>
              </div>
              <div class="sub-text">
                {{
                  $t('page.compassProduct.detailRange', {
                    start: detail.startDate || '-',
                    end: detail.endDate || '-'
                  })
                }}
              </div>
            </div>
          </div>

          <div class="kpi-grid">
            <div
              v-for="kpi in detailKpis"
              :key="kpi.label"
              class="kpi-card"
              :class="{ 'kpi-amount': kpi.primary }"
            >
              <div class="kpi-label">{{ kpi.label }}</div>
              <div class="kpi-value">{{ kpi.value }}</div>
              <div class="kpi-sub">{{ kpi.sub }}</div>
            </div>
          </div>

          <ElCard v-if="!detail.rows.length" shadow="never" class="empty-card">
            <ElEmpty :description="$t('page.compassProduct.detailEmptyText')" />
          </ElCard>

          <ElCard v-show="detail.rows.length > 0" shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassProduct.trendTitle') }}</h3>
                <span>{{ detail.startDate }} ~ {{ detail.endDate }}</span>
              </div>
              <span class="card-total">{{
                $t('page.compassProduct.cardTotal', {
                  amount: compactAmount(detail.summary.salesAmount)
                })
              }}</span>
            </div>
            <div ref="detailSalesChartRef" class="detail-chart"></div>
          </ElCard>

          <ElCard v-show="detail.rows.length > 0" shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassProduct.trafficTitle') }}</h3>
                <span>{{ $t('page.compassProduct.trafficSub') }}</span>
              </div>
            </div>
            <div ref="detailTrafficChartRef" class="detail-chart"></div>
          </ElCard>

          <ElCard v-if="detail.rows.length" shadow="never" class="chart-card">
            <div class="card-head">
              <div>
                <h3>{{ $t('page.compassProduct.dailyTitle') }}</h3>
                <span>{{ $t('page.compassProduct.dailySub') }}</span>
              </div>
            </div>
            <ElTable :data="detail.rows" border stripe max-height="320">
              <ElTableColumn :label="$t('page.compassProduct.dateColumn')" width="110" fixed="left">
                <template #default="{ row }">{{ row.statDate || '-' }}</template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.compassProduct.salesAmount')"
                width="120"
                align="right"
              >
                <template #default="{ row }">
                  <span class="pay-amount">¥{{ compactAmount(row.salesAmount) }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.compassProduct.salesQty')" width="80" align="right">
                <template #default="{ row }">{{ numberText(row.salesQty) }}</template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.compassProduct.unitPrice')" width="100" align="right">
                <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.compassProduct.exposureUv')"
                width="100"
                align="right"
              >
                <template #default="{ row }">{{ compactNumber(row.exposureUv) }}</template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.compassProduct.detailUv')" width="100" align="right">
                <template #default="{ row }">{{ numberText(row.detailUv) }}</template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.compassProduct.clickRate')" width="90" align="right">
                <template #default="{ row }">{{ percentText(row.clickRate) }}%</template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.compassProduct.conversionRate')"
                width="100"
                align="right"
              >
                <template #default="{ row }">{{ percentText(row.conversionRate) }}%</template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.compassProduct.cartUv')" width="90" align="right">
                <template #default="{ row }">{{ numberText(row.cartUv) }}</template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.compassProduct.favoriteCount')"
                width="90"
                align="right"
              >
                <template #default="{ row }">{{ numberText(row.favoriteCount) }}</template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.compassProduct.customerCount')"
                width="90"
                align="right"
              >
                <template #default="{ row }">{{ numberText(row.customerCount) }}</template>
              </ElTableColumn>
            </ElTable>
          </ElCard>
        </template>
      </div>
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onActivated, onMounted, ref } from 'vue'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { useI18n } from 'vue-i18n'
  import { useRoute } from 'vue-router'
  import { useStorage } from '@vueuse/core'
  import {
    ElCard,
    ElForm,
    ElFormItem,
    ElRadioGroup,
    ElRadioButton,
    ElDatePicker,
    ElInput,
    ElButton,
    ElSelect,
    ElOption,
    ElEmpty,
    ElTable,
    ElTableColumn,
    ElTag,
    ElPagination,
    ElDrawer,
    ElMessage
  } from 'element-plus'
  import { graphic, type EChartsOption } from '@/plugins/echarts'
  import { useQuickDateRange } from '@/hooks/core/useQuickDateRange'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { useChart } from '@/hooks/core/useChart'
  import { compactAmount, compactNumber, getCssVar, hexToRgba } from '@/utils/ui'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    exportTimeText,
    seriesSheet,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import {
    fetchCompassAnalysisWarehouses,
    fetchCompassProductAnalysis,
    fetchCompassProductCategories,
    fetchCompassProductDaily,
    type CompassProductAnalysisItem,
    type CompassProductAnalysisPage,
    type CompassProductDailyResponse,
    type CompassProductGranularity,
    type CompassProductSort
  } from '@/api/compass-analysis'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'

  defineOptions({ name: 'CompassAnalysisProduct' })

  const { t } = useI18n()

  type SortOrder = 'asc' | 'desc'

  interface CategoryShortcut {
    name: string
    categories: string[]
  }

  const EXPORT_PAGE_SIZE = 200

  const SORT_LABELS: Record<CompassProductSort, string> = {
    salesAmount: '销售额',
    salesQty: '销量',
    avgPrice: '件单价',
    exposureUv: '曝光UV',
    detailUv: '商详UV',
    favoriteCount: '收藏数',
    cartUv: '加购数',
    clickRate: '点击率',
    conversionRate: '成交转化',
    cartRate: '加购率',
    exposureUvValue: '曝光UV价值',
    detailUvValue: '商详UV价值',
    customerCount: '客户数'
  }

  const { quickKey, customRange, isCustom, range, days, shortcuts, validate } =
    useQuickDateRange('30')
  const route = useRoute()
  const warehouses = ref<string[]>(['主仓'])
  const warehouseOptions = ref<string[]>([])
  const categories = ref<string[]>([])
  const categoryOptions = ref<string[]>([])
  const categoryShortcuts = useStorage<CategoryShortcut[]>('compass-product-category-shortcuts', [])
  const shortcutName = ref('')
  const canSaveShortcut = computed(
    () => categories.value.length > 0 && shortcutName.value.trim().length > 0
  )
  const granularity = ref<CompassProductGranularity>('msn')
  const isOsn = computed(() => granularity.value === 'osn')
  const keyword = ref('')
  const msns = ref<string[]>([])
  const osns = ref<string[]>([])
  const sortBy = ref<CompassProductSort>('salesAmount')
  const sortOrder = ref<SortOrder>('desc')
  const pageNum = ref(1)
  const pageSize = ref(20)
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<CompassProductAnalysisPage | null>(null)
  const pageStaleStore = usePageStaleStore()
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('compass:analysis:product:export'))

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight, recompute: recomputeTable } = useTableAutoHeight(tableWrapRef)

  const detailVisible = ref(false)
  const detailLoading = ref(false)
  const detailError = ref('')
  const detail = ref<CompassProductDailyResponse | null>(null)
  const detailDrawerOpened = ref(false)
  const { chartRef: detailSalesChartRef, initChart: initDetailSalesChart } = useChart()
  const { chartRef: detailTrafficChartRef, initChart: initDetailTrafficChart } = useChart()

  const rows = computed(() => data.value?.rows ?? [])

  const baseParams = computed(() => {
    const rangeParam =
      days.value !== null
        ? { days: days.value }
        : { startDate: range.value?.startDate, endDate: range.value?.endDate }
    return {
      ...rangeParam,
      warehouses: warehouses.value,
      categories: categories.value,
      granularity: granularity.value,
      msns: msns.value.length ? msns.value : undefined,
      osns: osns.value.length ? osns.value : undefined
    }
  })

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const percentText = (value?: number | null) => Number(value ?? 0).toFixed(2)

  const fetchAllRows = async () => {
    const exportParams = {
      ...baseParams.value,
      keyword: keyword.value.trim() || undefined,
      sortBy: sortBy.value,
      sortOrder: sortOrder.value,
      pageSize: EXPORT_PAGE_SIZE
    }
    const first = await fetchCompassProductAnalysis({ ...exportParams, pageNum: 1 })
    const list = [...first.rows]
    const totalPages = Math.ceil(first.total / EXPORT_PAGE_SIZE)
    for (let page = 2; page <= totalPages; page += 1) {
      const result = await fetchCompassProductAnalysis({ ...exportParams, pageNum: page })
      list.push(...result.rows)
    }
    return { list, first }
  }

  /** 详情抽屉里的子分析与两张趋势图，按已加载的单品导出 */
  const buildDetailSheets = (opened: CompassProductDailyResponse): AnalysisSheet[] => {
    const s = opened.summary
    return [
      {
        name: '单品摘要',
        rows: [
          ['商品名称', opened.productName || '-'],
          ['货号', opened.msn || '-'],
          ['款号', opened.osn || '-'],
          ['仓库', opened.warehouse || '-'],
          ['三级分类', opened.categoryName || '未分类'],
          ['数据区间', `${opened.startDate ?? '-'} ~ ${opened.endDate ?? '-'}`],
          [],
          ['指标', '数值'],
          ['销售额(元)', analysisNumber(s.salesAmount)],
          ['销量(件)', analysisNumber(s.salesQty, 0)],
          ['件单价(元)', analysisNumber(s.avgPrice)],
          ['动销天数', analysisNumber(s.activeDays, 0)],
          ['曝光UV', analysisNumber(s.exposureUv, 0)],
          ['商详UV', analysisNumber(s.detailUv, 0)],
          ['点击率(%)', analysisNumber(s.clickRate)],
          ['成交转化(%)', analysisNumber(s.conversionRate)],
          ['加购数', analysisNumber(s.cartUv, 0)],
          ['收藏数', analysisNumber(s.favoriteCount, 0)],
          ['加购率(%)', analysisNumber(s.cartRate)],
          ['客户数', analysisNumber(s.customerCount, 0)],
          ['客单价(元)', analysisNumber(s.customerPrice)],
          ['曝光UV价值(元)', analysisNumber(s.exposureUvValue)],
          ['商详UV价值(元)', analysisNumber(s.detailUvValue)],
          ['商品链接', opened.productUrl || '']
        ]
      },
      seriesSheet('每日明细与趋势图', '日期', opened.rows.map((row) => row.statDate ?? ''), [
        {
          name: '销售额(元)',
          values: opened.rows.map((row) => analysisNumber(row.salesAmount)),
          format: ANALYSIS_FORMATS.amount
        },
        {
          name: '销量(件)',
          values: opened.rows.map((row) => analysisNumber(row.salesQty, 0)),
          format: ANALYSIS_FORMATS.integer
        },
        {
          name: '件单价(元)',
          values: opened.rows.map((row) => analysisNumber(row.avgPrice)),
          format: ANALYSIS_FORMATS.amount
        },
        {
          name: '曝光UV',
          values: opened.rows.map((row) => analysisNumber(row.exposureUv, 0)),
          format: ANALYSIS_FORMATS.integer
        },
        {
          name: '商详UV',
          values: opened.rows.map((row) => analysisNumber(row.detailUv, 0)),
          format: ANALYSIS_FORMATS.integer
        },
        {
          name: '点击率(%)',
          values: opened.rows.map((row) => analysisNumber(row.clickRate)),
          format: ANALYSIS_FORMATS.percent
        },
        {
          name: '成交转化(%)',
          values: opened.rows.map((row) => analysisNumber(row.conversionRate)),
          format: ANALYSIS_FORMATS.percent
        },
        {
          name: '加购数',
          values: opened.rows.map((row) => analysisNumber(row.cartUv, 0)),
          format: ANALYSIS_FORMATS.integer
        },
        {
          name: '收藏数',
          values: opened.rows.map((row) => analysisNumber(row.favoriteCount, 0)),
          format: ANALYSIS_FORMATS.integer
        },
        {
          name: '客户数',
          values: opened.rows.map((row) => analysisNumber(row.customerCount, 0)),
          format: ANALYSIS_FORMATS.integer
        }
      ])
    ]
  }

  const buildExportSheets = async (): Promise<AnalysisSheet[]> => {
    const { list, first } = await fetchAllRows()
    if (!list.length) return []
    const salesAmount = list.reduce((sum, row) => sum + Number(row.salesAmount), 0)
    const salesQty = list.reduce((sum, row) => sum + Number(row.salesQty), 0)
    const exposureUv = list.reduce((sum, row) => sum + Number(row.exposureUv), 0)
    const detailUv = list.reduce((sum, row) => sum + Number(row.detailUv), 0)
    const favoriteCount = list.reduce((sum, row) => sum + Number(row.favoriteCount), 0)
    const cartUv = list.reduce((sum, row) => sum + Number(row.cartUv), 0)
    const customerCount = list.reduce((sum, row) => sum + Number(row.customerCount), 0)
    const detailLeading = isOsn.value
      ? ['款号', '商品名称', '货号数', '仓库', '三级分类']
      : ['货号', '款号', '商品名称', '仓库', '三级分类']
    const metricHeaders = [
      '销售额(元)',
      '销量(件)',
      '件单价(元)',
      '曝光UV',
      '商详UV',
      '曝光UV价值(元)',
      '商详UV价值(元)',
      '点击率(%)',
      '成交转化(%)',
      '加购数',
      '收藏数',
      '加购率(%)',
      '客户数',
      '客单价(元)',
      '动销天数'
    ]
    const leadingCount = detailLeading.length
    const detailFormats: Record<number, string> = {
      [leadingCount]: ANALYSIS_FORMATS.amount,
      [leadingCount + 1]: ANALYSIS_FORMATS.integer,
      [leadingCount + 2]: ANALYSIS_FORMATS.amount,
      [leadingCount + 3]: ANALYSIS_FORMATS.integer,
      [leadingCount + 4]: ANALYSIS_FORMATS.integer,
      [leadingCount + 5]: ANALYSIS_FORMATS.amount,
      [leadingCount + 6]: ANALYSIS_FORMATS.amount,
      [leadingCount + 7]: ANALYSIS_FORMATS.percent,
      [leadingCount + 8]: ANALYSIS_FORMATS.percent,
      [leadingCount + 9]: ANALYSIS_FORMATS.integer,
      [leadingCount + 10]: ANALYSIS_FORMATS.integer,
      [leadingCount + 11]: ANALYSIS_FORMATS.percent,
      [leadingCount + 12]: ANALYSIS_FORMATS.integer,
      [leadingCount + 13]: ANALYSIS_FORMATS.amount,
      [leadingCount + 14]: ANALYSIS_FORMATS.integer
    }
    if (isOsn.value) detailFormats[2] = ANALYSIS_FORMATS.integer
    const sheets: AnalysisSheet[] = [
      {
        name: '概览',
        rows: [
          ['唯品会销售单品分析'],
          ['导出时间', exportTimeText()],
          ['数据区间', `${first.startDate ?? '-'} ~ ${first.endDate ?? '-'}`],
          ['聚合粒度', isOsn.value ? '款号' : '货号'],
          ['仓库', warehouses.value.join('、') || '全部仓库'],
          ['三级类目', categories.value.join('、') || '全部类目'],
          ['款号筛选', osns.value.join('、') || '全部'],
          ['货号筛选', msns.value.join('、') || '全部'],
          ['商品名筛选', keyword.value.trim() || '全部'],
          [
            '排序方式',
            `${SORT_LABELS[sortBy.value]}${sortOrder.value === 'asc' ? '升序' : '降序'}`
          ],
          [],
          ['指标', '数值'],
          [isOsn.value ? '款号数' : '货号数', list.length],
          ['销售额(元)', analysisNumber(salesAmount)],
          ['销量(件)', analysisNumber(salesQty, 0)],
          ['件单价(元)', analysisNumber(salesQty > 0 ? salesAmount / salesQty : 0)],
          ['曝光UV', analysisNumber(exposureUv, 0)],
          ['商详UV', analysisNumber(detailUv, 0)],
          ['曝光UV价值(元)', analysisNumber(exposureUv > 0 ? salesAmount / exposureUv : 0)],
          ['商详UV价值(元)', analysisNumber(detailUv > 0 ? salesAmount / detailUv : 0)],
          ['点击率(%)', analysisNumber(detailUv > 0 ? (detailUv / exposureUv) * 100 : 0)],
          ['成交转化(%)', analysisNumber(detailUv > 0 ? (salesQty / detailUv) * 100 : 0)],
          ['加购数', analysisNumber(cartUv, 0)],
          ['收藏数', analysisNumber(favoriteCount, 0)],
          ['加购率(%)', analysisNumber(detailUv > 0 ? (cartUv / detailUv) * 100 : 0)],
          ['客户数', analysisNumber(customerCount, 0)],
          ['客单价(元)', analysisNumber(customerCount > 0 ? salesAmount / customerCount : 0)]
        ]
      },
      {
        name: isOsn.value ? '款号销售明细' : '货号销售明细',
        rows: [
          [...detailLeading, ...metricHeaders, '商品图片链接', '商品链接'],
          ...list.map((row) => {
            const keyCols = isOsn.value
              ? [
                  row.osn || '-',
                  row.productName || '-',
                  row.msnCount,
                  row.warehouse || '-',
                  row.categoryName || '未分类'
                ]
              : [
                  row.msn,
                  row.osn || '-',
                  row.productName || '-',
                  row.warehouse || '-',
                  row.categoryName || '未分类'
                ]
            const metrics = [
              analysisNumber(row.salesAmount),
              analysisNumber(row.salesQty, 0),
              analysisNumber(row.avgPrice),
              analysisNumber(row.exposureUv, 0),
              analysisNumber(row.detailUv, 0),
              analysisNumber(row.exposureUvValue),
              analysisNumber(row.detailUvValue),
              analysisNumber(row.clickRate),
              analysisNumber(row.conversionRate),
              analysisNumber(row.cartUv, 0),
              analysisNumber(row.favoriteCount, 0),
              analysisNumber(row.cartRate),
              analysisNumber(row.customerCount, 0),
              analysisNumber(row.customerPrice),
              analysisNumber(row.activeDays, 0)
            ]
            return [...keyCols, ...metrics, row.imageUrl || '', row.productUrl || '']
          })
        ],
        formats: detailFormats
      }
    ]
    const opened = detail.value
    if (opened) sheets.push(...buildDetailSheets(opened))
    return sheets
  }

  const onExport = () => {
    const page = data.value
    if (!page) return
    exportExcel(
      `唯品会销售单品分析_${page.startDate ?? '未知'}_${page.endDate ?? '未知'}`,
      buildExportSheets
    )
  }

  const load = async () => {
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      data.value = await fetchCompassProductAnalysis({
        ...baseParams.value,
        keyword: keyword.value.trim() || undefined,
        sortBy: sortBy.value,
        sortOrder: sortOrder.value,
        pageNum: pageNum.value,
        pageSize: pageSize.value
      })
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) forbidden.value = true
      else errorText.value = e?.message || t('page.compassProduct.loadFailed')
    } finally {
      loading.value = false
      await nextTick()
      recomputeTable()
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

  const loadCategoryOptions = async () => {
    try {
      categoryOptions.value = await fetchCompassProductCategories()
    } catch {
      // 选项加载失败不阻断分析数据
    }
  }

  const onWarehouseChange = () => {
    pageNum.value = 1
    load()
  }

  const onCategoryChange = () => {
    pageNum.value = 1
    load()
  }

  const applyShortcut = (item: CategoryShortcut) => {
    categories.value = [...item.categories]
    pageNum.value = 1
    load()
  }

  const saveShortcut = () => {
    if (!canSaveShortcut.value) return
    const name = shortcutName.value.trim()
    const exists = categoryShortcuts.value.some((item) => item.name === name)
    categoryShortcuts.value = [
      { name, categories: [...categories.value] },
      ...categoryShortcuts.value.filter((item) => item.name !== name)
    ].slice(0, 10)
    shortcutName.value = ''
    ElMessage.success(
      exists
        ? t('page.compassProduct.messageUpdated', { name })
        : t('page.compassProduct.messageSaved', { name })
    )
  }

  const removeShortcut = (name: string) => {
    categoryShortcuts.value = categoryShortcuts.value.filter((item) => item.name !== name)
  }

  const onGranularityChange = () => {
    pageNum.value = 1
    load()
  }

  const onQuickChange = () => {
    if (!isCustom.value) {
      pageNum.value = 1
      load()
    }
  }

  const onSearch = () => {
    if (!validate()) return
    pageNum.value = 1
    load()
  }

  const onReset = () => {
    quickKey.value = '30'
    customRange.value = null
    warehouses.value = defaultWarehouses()
    categories.value = []
    granularity.value = 'msn'
    keyword.value = ''
    msns.value = []
    osns.value = []
    sortBy.value = 'salesAmount'
    sortOrder.value = 'desc'
    pageNum.value = 1
    load()
  }

  const SORT_FIELDS = new Set<CompassProductSort>(Object.keys(SORT_LABELS) as CompassProductSort[])

  const onSortChange = ({ prop, order }: { prop?: string | null; order?: string | null }) => {
    if (prop && SORT_FIELDS.has(prop as CompassProductSort)) {
      sortBy.value = prop as CompassProductSort
      sortOrder.value = order === 'ascending' ? 'asc' : 'desc'
    } else {
      sortBy.value = 'salesAmount'
      sortOrder.value = 'desc'
    }
    pageNum.value = 1
    load()
  }

  const onPageChange = (p: number) => {
    pageNum.value = p
    load()
  }

  const onSizeChange = (s: number) => {
    pageSize.value = s
    pageNum.value = 1
    load()
  }

  const detailKpis = computed(() => {
    const s = detail.value?.summary
    if (!s) return []
    return [
      {
        label: t('page.compassProduct.salesAmount'),
        value: `¥${compactAmount(s.salesAmount)}`,
        sub: t('page.compassProduct.activeDaysSub', { days: s.activeDays }),
        primary: true
      },
      {
        label: t('page.compassProduct.salesQty'),
        value: compactNumber(s.salesQty),
        sub: t('page.compassProduct.unitPriceSub', { value: amountText(s.avgPrice) })
      },
      {
        label: t('page.compassProduct.exposureUv'),
        value: compactNumber(s.exposureUv),
        sub: t('page.compassProduct.uvValueSub', { value: amountText(s.exposureUvValue) })
      },
      {
        label: t('page.compassProduct.detailUv'),
        value: compactNumber(s.detailUv),
        sub: t('page.compassProduct.clickRateSub', { rate: percentText(s.clickRate) })
      },
      {
        label: t('page.compassProduct.conversionRate'),
        value: `${percentText(s.conversionRate)}%`,
        sub: t('page.compassProduct.customerCountSub', { count: numberText(s.customerCount) })
      },
      {
        label: t('page.compassProduct.cartFavorite'),
        value: `${numberText(s.cartUv)} / ${numberText(s.favoriteCount)}`,
        sub: t('page.compassProduct.cartRateSub', { rate: percentText(s.cartRate) })
      }
    ]
  })

  const openDetail = async (row: CompassProductAnalysisItem) => {
    detailVisible.value = true
    detailLoading.value = true
    detailError.value = ''
    detail.value = null
    const rangeParam =
      days.value !== null
        ? { days: days.value }
        : { startDate: range.value?.startDate, endDate: range.value?.endDate }
    // 款号粒度下按整款查看，款号缺失时退回代表货号
    const useOsn = isOsn.value && !!row.osn
    try {
      detail.value = await fetchCompassProductDaily({
        ...rangeParam,
        warehouses: warehouses.value,
        msn: useOsn ? undefined : row.msn,
        osn: useOsn ? (row.osn as string) : undefined
      })
    } catch (e: any) {
      detailError.value = e?.message || t('page.compassProduct.detailLoadFailed')
    } finally {
      detailLoading.value = false
      await nextTick()
      if (detailDrawerOpened.value) renderDetailCharts()
    }
  }

  const detailChartTheme = () => ({
    primary: getCssVar('--el-color-primary') || '#409eff',
    text: getCssVar('--art-gray-600') || '#7987a1',
    split: getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)'
  })

  const detailTooltipStyle = () => ({
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderColor: getCssVar('--art-card-border') || 'rgba(0, 0, 0, 0.08)',
    borderWidth: 1,
    padding: [8, 12],
    textStyle: {
      color: getCssVar('--art-gray-800') || '#333',
      fontSize: 12
    }
  })

  const buildDetailSalesOption = (): EChartsOption => {
    const points = detail.value?.rows ?? []
    const { primary, text, split } = detailChartTheme()
    const qtyColor = '#14DEBA'
    return {
      animationDuration: 600,
      grid: { top: 48, right: 56, bottom: 26, left: 64 },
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
        ...detailTooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const point = item?.dataIndex === undefined ? null : points[item.dataIndex]
          if (!point) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${point.statDate || ''}</div>`,
            `<div>${t('page.compassProduct.tooltipSales', {
              value: amountText(point.salesAmount)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipQty', {
              value: numberText(point.salesQty)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipUnitPrice', {
              value: amountText(point.avgPrice)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: points.map((point) => point.statDate?.slice(5) ?? ''),
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 11 }
      },
      yAxis: [
        {
          type: 'value',
          name: t('page.compassProduct.salesAmount'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { lineStyle: { color: split, type: 'dashed' } },
          axisLabel: {
            color: text,
            fontSize: 11,
            formatter: (value: number) => compactNumber(value)
          }
        },
        {
          type: 'value',
          name: t('page.compassProduct.salesQty'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: {
            color: text,
            fontSize: 11,
            formatter: (value: number) => compactNumber(value)
          }
        }
      ],
      series: [
        {
          name: t('page.compassProduct.salesAmount'),
          type: 'bar',
          barMaxWidth: 26,
          data: points.map((point) => Number(point.salesAmount)),
          itemStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: hexToRgba(primary, 0.85).rgba },
              { offset: 1, color: hexToRgba(primary, 0.25).rgba }
            ]),
            borderRadius: [4, 4, 0, 0]
          }
        },
        {
          name: t('page.compassProduct.salesQty'),
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 5,
          data: points.map((point) => Number(point.salesQty)),
          lineStyle: { width: 2.5, color: qtyColor },
          itemStyle: { color: qtyColor }
        }
      ]
    }
  }

  const buildDetailTrafficOption = (): EChartsOption => {
    const points = detail.value?.rows ?? []
    const { primary, text, split } = detailChartTheme()
    const detailColor = '#14DEBA'
    const rateColor = '#FFAF20'
    return {
      animationDuration: 600,
      grid: { top: 48, right: 56, bottom: 26, left: 64 },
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
        ...detailTooltipStyle(),
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const item = list[0] as { dataIndex?: number } | undefined
          const point = item?.dataIndex === undefined ? null : points[item.dataIndex]
          if (!point) return ''
          return [
            `<div style="font-weight:600;margin-bottom:4px">${point.statDate || ''}</div>`,
            `<div>${t('page.compassProduct.tooltipExposure', {
              value: numberText(point.exposureUv)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipDetail', {
              value: numberText(point.detailUv)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipClickRate', {
              rate: percentText(point.clickRate)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipConversion', {
              rate: percentText(point.conversionRate)
            })}</div>`,
            `<div>${t('page.compassProduct.tooltipCartFavorite', {
              cart: numberText(point.cartUv),
              favorite: numberText(point.favoriteCount)
            })}</div>`
          ].join('')
        }
      },
      xAxis: {
        type: 'category',
        data: points.map((point) => point.statDate?.slice(5) ?? ''),
        axisLine: { lineStyle: { color: split } },
        axisTick: { show: false },
        axisLabel: { color: text, fontSize: 11 }
      },
      yAxis: [
        {
          type: 'value',
          name: 'UV',
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { lineStyle: { color: split, type: 'dashed' } },
          axisLabel: {
            color: text,
            fontSize: 11,
            formatter: (value: number) => compactNumber(value)
          }
        },
        {
          type: 'value',
          name: t('page.compassProduct.axisRate'),
          nameTextStyle: { color: text, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: {
            color: text,
            fontSize: 11,
            formatter: (value: number) => `${value}%`
          }
        }
      ],
      series: [
        {
          name: t('page.compassProduct.exposureUv'),
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          data: points.map((point) => Number(point.exposureUv)),
          lineStyle: { width: 2, color: primary },
          itemStyle: { color: primary },
          areaStyle: { color: hexToRgba(primary, 0.14).rgba }
        },
        {
          name: t('page.compassProduct.detailUv'),
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          data: points.map((point) => Number(point.detailUv)),
          lineStyle: { width: 2, color: detailColor },
          itemStyle: { color: detailColor }
        },
        {
          name: t('page.compassProduct.clickRate'),
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          data: points.map((point) => Number(point.clickRate)),
          lineStyle: { width: 2, color: rateColor, type: 'dashed' },
          itemStyle: { color: rateColor }
        }
      ]
    }
  }

  const renderDetailCharts = () => {
    const points = detail.value?.rows ?? []
    if (!points.length) return
    initDetailSalesChart(buildDetailSalesOption())
    initDetailTrafficChart(buildDetailTrafficOption())
  }

  const onDetailOpened = () => {
    detailDrawerOpened.value = true
    renderDetailCharts()
  }

  const onDetailClosed = () => {
    detailDrawerOpened.value = false
  }

  onMounted(async () => {
    pageStaleStore.clear(PAGE_STALE_KEYS.compassAnalysis)
    await Promise.all([loadWarehouseOptions(), loadCategoryOptions()])
    load()
    // 从价格体系等页面带 msn 跳转过来时，自动打开该货号的单品详情
    const queryMsn = typeof route.query.msn === 'string' ? route.query.msn : ''
    const queryOsn = typeof route.query.osn === 'string' ? route.query.osn : ''
    if (queryMsn || queryOsn) {
      openDetail({ msn: queryMsn, osn: queryOsn } as CompassProductAnalysisItem)
    }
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
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 240px;
  }

  .empty-card {
    padding: 40px;
  }

  .table-card {
    min-width: 0;
    padding: 16px 18px;
  }

  .table-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;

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

  .thumb {
    /* 唯品会主图为 950×1200，按 79:100 展示避免裁切变形 */
    width: 52px;
    height: 66px;
    border-radius: var(--art-radius-xs);
  }

  .product-name {
    line-height: 1.4;
    word-break: break-word;
    white-space: normal;
  }

  .product-link {
    color: var(--el-color-primary);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  .sub-text {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .pay-amount {
    color: var(--el-color-danger);
    font-weight: 600;
  }

  .pager {
    margin-top: 16px;
    justify-content: flex-end;
  }

  .category-footer {
    padding: 6px 8px 8px;
    border-top: 1px solid var(--el-border-color-lighter);
  }

  .shortcut-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-height: 132px;
    margin-bottom: 6px;
    overflow-y: auto;
  }

  .shortcut-item {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .shortcut-apply {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: 4px 6px;
    font-size: 12px;
    color: var(--el-text-color-regular);
    text-align: left;
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: var(--art-radius-xs);

    &:hover {
      background: var(--el-fill-color-light);
    }
  }

  .shortcut-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .shortcut-meta {
    flex-shrink: 0;
    color: var(--el-text-color-placeholder);
  }

  .shortcut-remove {
    flex-shrink: 0;
    padding: 2px 4px;
    font-size: 14px;
    line-height: 1;
    color: var(--el-text-color-placeholder);
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: var(--art-radius-xs);

    &:hover {
      color: var(--el-color-danger);
      background: var(--el-fill-color-light);
    }
  }

  .shortcut-save {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .detail-body {
    min-height: 240px;
  }

  .detail-head {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .detail-thumb {
    flex-shrink: 0;
    width: 84px;
    /* 唯品会主图 950×1200，按 79:100 展示避免裁切变形 */
    height: 106px;
    border-radius: var(--art-radius-sm);
  }

  .detail-info {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .detail-name {
    font-size: 16px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--art-gray-800);
    word-break: break-word;
  }

  .detail-codes {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px;
    margin: 14px 0 2px;
  }

  .kpi-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    padding: 10px 12px;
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
    font-size: 18px;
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

  .chart-card {
    margin-top: 12px;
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

  .detail-chart {
    width: 100%;
    height: 300px;
    margin-top: 6px;
  }

  .detail-body :deep(.el-empty) {
    padding: 60px 0;
  }

  @media (max-width: 720px) {
    .range-item {
      margin-left: 0;
    }
  }
</style>
