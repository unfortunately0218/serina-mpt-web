<!-- 爱库存销售：销售单品分析 -->
<template>
  <div class="analysis-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.aikucunProduct.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.aikucunProduct.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.aikucunProduct.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.aikucunProduct.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.aikucunProduct.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="lastMonth">{{
              $t('page.aikucunProduct.lastMonth')
            }}</ElRadioButton>
            <ElRadioButton value="currentYear">{{
              $t('page.aikucunProduct.thisYear')
            }}</ElRadioButton>
            <ElRadioButton value="lastYear">{{ $t('page.aikucunProduct.lastYear') }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.aikucunProduct.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.aikucunProduct.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.aikucunProduct.to')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="shortcuts"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.aikucunProduct.styleNo')">
          <BatchSearchInput
            v-model="styleNos"
            :title="$t('page.aikucunProduct.styleNo')"
            :placeholder="$t('page.aikucunProduct.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.aikucunProduct.itemCode')">
          <BatchSearchInput
            v-model="itemCodes"
            :title="$t('page.aikucunProduct.itemCode')"
            :placeholder="$t('page.aikucunProduct.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.aikucunProduct.productName')">
          <ElInput
            v-model="keyword"
            :placeholder="$t('page.aikucunProduct.keywordPlaceholder')"
            clearable
            style="width: 160px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.aikucunProduct.category')">
          <ElSelect
            v-model="categoryPaths"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :max-collapse-tags="1"
            :loading="categoryLoading"
            :placeholder="$t('page.aikucunProduct.allCategories')"
            style="width: 260px"
          >
            <ElOption
              v-for="item in categoryOptions"
              :key="item.path"
              :label="item.name"
              :value="item.path"
            >
              <div class="category-option" :title="item.path">
                <span class="category-option-name">{{ item.name }}</span>
                <span class="category-option-meta">{{
                  $t('page.aikucunProduct.categoryCount', { count: item.productCount })
                }}</span>
              </div>
            </ElOption>
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">{{
            $t('page.common.search')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton
            v-if="canExport"
            :loading="exporting"
            :disabled="!data || loading"
            @click="onExport"
          >{{
            $t('page.aikucunProduct.exportExcel')
          }}</ElButton>
        </ElFormItem>
        <ElFormItem v-if="data?.startDate" class="range-item">
          <span class="range-tip">{{
            $t('page.aikucunProduct.dataRange', { start: data.startDate, end: data.endDate })
          }}</span>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <div v-loading="loading" class="analysis-body">
      <ElCard v-if="forbidden" shadow="never" class="empty-card">
        {{ $t('page.aikucunProduct.forbiddenTip') }}
      </ElCard>
      <ElCard v-else-if="!loading && !data?.rows.length" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.aikucunProduct.emptyText')" />
      </ElCard>
      <template v-else-if="data">
        <div class="kpi-grid">
          <div class="kpi-card kpi-amount">
            <div class="kpi-label">{{ $t('page.aikucunProduct.salesAmount') }}</div>
            <div class="kpi-value">¥{{ amountText(sumSalesAmount) }}</div>
            <div class="kpi-sub">{{ $t('page.aikucunProduct.pageTotal') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunProduct.salesQty') }}</div>
            <div class="kpi-value">{{ numberText(sumQuantity) }}</div>
            <div class="kpi-sub">{{ $t('page.aikucunProduct.pageTotal') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunProduct.skuCount') }}</div>
            <div class="kpi-value">{{ numberText(data.total) }}</div>
            <div class="kpi-sub">{{ $t('page.aikucunProduct.skuCountSub') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.aikucunProduct.unitPrice') }}</div>
            <div class="kpi-value">¥{{ amountText(sumAvgPrice) }}</div>
            <div class="kpi-sub">{{ $t('page.aikucunProduct.pageUnitPriceSub') }}</div>
          </div>
        </div>

        <ElCard shadow="never" class="table-card">
          <div class="table-head">
            <div>
              <h3>{{ $t('page.aikucunProduct.tableTitle') }}</h3>
              <span>{{ $t('page.aikucunProduct.tableHint', { count: data.total }) }}</span>
            </div>
            <ElSelect v-model="sortBy" style="width: 150px" @change="onSortSelect">
              <ElOption :label="$t('page.aikucunProduct.sortSales')" value="salesAmount" />
              <ElOption :label="$t('page.aikucunProduct.sortQty')" value="quantity" />
              <ElOption :label="$t('page.aikucunProduct.sortOrders')" value="orderCount" />
            </ElSelect>
          </div>
          <div ref="tableWrapRef">
            <ElTable
              :data="rows"
              border
              stripe
              :max-height="maxHeight"
              row-key="spuKey"
              @sort-change="onSortChange"
            >
              <ElTableColumn :label="$t('page.aikucunProduct.colImage')" width="74">
                <template #default="{ row }">
                  <ProductThumb
                    :src="row.goodsImage"
                    :width="52"
                    :placeholder="$t('page.aikucunProduct.noImage')"
                  />
                </template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.aikucunProduct.colProduct')"
                min-width="240"
                show-overflow-tooltip
              >
                <template #default="{ row }">
                  <div>{{ row.goodsName || '-' }}</div>
                  <div class="sub-text">
                    {{ row.brandName || $t('page.aikucunProduct.unknownBrand') }}
                  </div>
                </template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.aikucunProduct.styleNo')"
                min-width="120"
                show-overflow-tooltip
              >
                <template #default="{ row }">{{ row.merStyleNo || '-' }}</template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.aikucunProduct.itemCode')"
                min-width="150"
                show-overflow-tooltip
              >
                <template #default="{ row }">{{ row.itemCode || '-' }}</template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.aikucunProduct.colCategory')"
                min-width="110"
                show-overflow-tooltip
              >
                <template #default="{ row }">
                  <span
                    :class="{ 'sub-text': !row.category }"
                    :title="
                      row.categoryPath && row.categoryPath !== row.category
                        ? row.categoryPath
                        : undefined
                    "
                  >
                    {{ row.category || $t('page.aikucunProduct.unmatched') }}
                  </span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                prop="salesAmount"
                :label="$t('page.aikucunProduct.salesAmount')"
                min-width="120"
                align="right"
                sortable="custom"
              >
                <template #default="{ row }">
                  <span class="pay-amount">¥{{ amountText(row.salesAmount) }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                prop="quantity"
                :label="$t('page.aikucunProduct.salesQty')"
                min-width="90"
                align="right"
                sortable="custom"
              />
              <ElTableColumn
                prop="orderCount"
                :label="$t('page.aikucunProduct.orderCount')"
                min-width="90"
                align="right"
                sortable="custom"
              />
              <ElTableColumn
                prop="avgPrice"
                :label="$t('page.aikucunProduct.unitPrice')"
                min-width="100"
                align="right"
              >
                <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
              </ElTableColumn>
              <ElTableColumn
                :label="$t('page.aikucunProduct.colRefund')"
                min-width="110"
                align="right"
              >
                <template #default="{ row }">¥{{ amountText(row.refundAmount) }}</template>
              </ElTableColumn>
            </ElTable>

            <ElPagination
              class="pager"
              background
              layout="total, sizes, prev, pager, next, jumper"
              :total="data.total"
              :current-page="pageNum"
              :page-size="pageSize"
              :page-sizes="[10, 20, 50, 100]"
              @current-change="onPageChange"
              @size-change="onSizeChange"
            />
          </div>
        </ElCard>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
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
    ElImage,
    ElPagination
  } from 'element-plus'
  import { useQuickDateRange } from '@/hooks/core/useQuickDateRange'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'
  import { usePermission } from '@/hooks/core/usePermission'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    exportTimeText,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import {
    fetchAikucunSalesProductCategories,
    fetchAikucunSalesProducts,
    type AikucunSalesCategoryOption,
    type AikucunSalesProductItem,
    type AikucunSalesProductPage,
    type AikucunSalesRangeParams
  } from '@/api/aikucun-sales'
  import { amountText, numberText } from './modules/sales-chart'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import ProductThumb from '@/components/business/product-thumb.vue'

  defineOptions({ name: 'AikucunSalesProduct' })

  const { t } = useI18n()

  type SortBy = 'salesAmount' | 'quantity' | 'orderCount'

  const EXPORT_PAGE_SIZE = 200

  const sortLabels = computed<Record<SortBy, string>>(() => ({
    salesAmount: t('page.aikucunProduct.sortSalesDesc'),
    quantity: t('page.aikucunProduct.sortQtyDesc'),
    orderCount: t('page.aikucunProduct.sortOrdersDesc')
  }))

  const { quickKey, customRange, isCustom, range, shortcuts, validate } = useQuickDateRange('30')
  const keyword = ref('')
  const styleNos = ref<string[]>([])
  const itemCodes = ref<string[]>([])
  const categoryPaths = ref<string[]>([])
  const categoryOptions = ref<AikucunSalesCategoryOption[]>([])
  const categoryLoading = ref(false)
  const sortBy = ref<SortBy>('salesAmount')
  const pageNum = ref(1)
  const pageSize = ref(20)
  const loading = ref(false)
  const forbidden = ref(false)
  const errorText = ref('')
  const data = ref<AikucunSalesProductPage | null>(null)
  const { exporting, exportExcel } = useAnalysisExport()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('aikucun-sales:product:export'))

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const rows = computed(() => data.value?.rows ?? [])
  const sumSalesAmount = computed(() => rows.value.reduce((s, r) => s + Number(r.salesAmount), 0))
  const sumQuantity = computed(() => rows.value.reduce((s, r) => s + Number(r.quantity), 0))
  const sumAvgPrice = computed(() =>
    sumQuantity.value > 0 ? sumSalesAmount.value / sumQuantity.value : 0
  )

  const params = computed<AikucunSalesRangeParams>(() => ({
    startDate: range.value?.startDate,
    endDate: range.value?.endDate
  }))

  const selectedCategories = computed(() =>
    categoryPaths.value.length ? categoryPaths.value : undefined
  )

  const loadCategoryOptions = async () => {
    categoryLoading.value = true
    try {
      categoryOptions.value = await fetchAikucunSalesProductCategories(params.value)
    } catch {
      categoryOptions.value = []
    } finally {
      categoryLoading.value = false
    }
  }

  const fetchAllRows = async () => {
    const exportParams = {
      ...params.value,
      pageSize: EXPORT_PAGE_SIZE,
      keyword: keyword.value.trim() || undefined,
      categories: selectedCategories.value,
      styleNos: styleNos.value.length ? styleNos.value : undefined,
      itemCodes: itemCodes.value.length ? itemCodes.value : undefined,
      sortBy: sortBy.value
    }
    const first = await fetchAikucunSalesProducts({ ...exportParams, pageNum: 1 })
    const list: AikucunSalesProductItem[] = [...first.rows]
    const totalPages = Math.ceil(first.total / EXPORT_PAGE_SIZE)
    for (let page = 2; page <= totalPages; page += 1) {
      const result = await fetchAikucunSalesProducts({ ...exportParams, pageNum: page })
      list.push(...result.rows)
    }
    return { list, first }
  }

  const buildExportSheets = async (): Promise<AnalysisSheet[]> => {
    const { list, first } = await fetchAllRows()
    if (!list.length) return []
    const salesAmount = list.reduce((sum, row) => sum + Number(row.salesAmount), 0)
    const quantity = list.reduce((sum, row) => sum + Number(row.quantity), 0)
    const orderCount = list.reduce((sum, row) => sum + Number(row.orderCount), 0)
    const refundAmount = list.reduce((sum, row) => sum + Number(row.refundAmount), 0)
    const separator = t('page.aikucunProduct.listSeparator')
    return [
      {
        name: t('page.aikucunProduct.sheetOverview'),
        rows: [
          [t('page.aikucunProduct.exportTitle')],
          [t('page.aikucunProduct.exportTime'), exportTimeText()],
          [
            t('page.aikucunProduct.dataRange', {
              start: first.startDate,
              end: first.endDate
            })
          ],
          [
            t('page.aikucunProduct.styleNoFilter'),
            styleNos.value.join(separator) || t('page.common.all')
          ],
          [
            t('page.aikucunProduct.itemCodeFilter'),
            itemCodes.value.join(separator) || t('page.common.all')
          ],
          [t('page.aikucunProduct.keywordFilter'), keyword.value.trim() || t('page.common.all')],
          [
            t('page.aikucunProduct.categoryFilter'),
            categoryPaths.value.length ? categoryPaths.value.join(separator) : t('page.common.all')
          ],
          [t('page.aikucunProduct.sortMode'), sortLabels.value[sortBy.value]],
          [],
          [t('page.aikucunProduct.metricCol'), t('page.aikucunProduct.valueCol')],
          [t('page.aikucunProduct.skuCount'), list.length],
          [t('page.aikucunProduct.salesAmountYuan'), analysisNumber(salesAmount)],
          [t('page.aikucunProduct.salesQtyPieces'), analysisNumber(quantity, 0)],
          [t('page.aikucunProduct.orderCount'), analysisNumber(orderCount, 0)],
          [
            t('page.aikucunProduct.unitPriceYuan'),
            analysisNumber(quantity > 0 ? salesAmount / quantity : 0)
          ],
          [t('page.aikucunProduct.refundYuan'), analysisNumber(refundAmount)]
        ]
      },
      {
        name: t('page.aikucunProduct.sheetDetail'),
        rows: [
          [
            t('page.aikucunProduct.productNameCol'),
            t('page.aikucunProduct.brand'),
            t('page.aikucunProduct.styleNo'),
            t('page.aikucunProduct.itemCode'),
            t('page.aikucunProduct.colCategory'),
            t('page.aikucunProduct.fullCategory'),
            t('page.aikucunProduct.salesAmountYuan'),
            t('page.aikucunProduct.salesQtyPieces'),
            t('page.aikucunProduct.orderCount'),
            t('page.aikucunProduct.unitPriceYuan'),
            t('page.aikucunProduct.refundYuan'),
            t('page.aikucunProduct.imageUrl')
          ],
          ...list.map((row) => [
            row.goodsName || '-',
            row.brandName || '-',
            row.merStyleNo || '-',
            row.itemCode || '-',
            row.category || t('page.aikucunProduct.unmatched'),
            row.categoryPath || '-',
            analysisNumber(row.salesAmount),
            analysisNumber(row.quantity, 0),
            analysisNumber(row.orderCount, 0),
            analysisNumber(row.avgPrice),
            analysisNumber(row.refundAmount),
            row.goodsImage || ''
          ])
        ],
        formats: {
          6: ANALYSIS_FORMATS.amount,
          7: ANALYSIS_FORMATS.integer,
          8: ANALYSIS_FORMATS.integer,
          9: ANALYSIS_FORMATS.amount,
          10: ANALYSIS_FORMATS.amount
        }
      }
    ]
  }

  const onExport = () => {
    const page = data.value
    if (!page) return
    exportExcel(
      t('page.aikucunProduct.exportFileName', { start: page.startDate, end: page.endDate }),
      buildExportSheets
    )
  }

  const load = async () => {
    loading.value = true
    forbidden.value = false
    errorText.value = ''
    try {
      data.value = await fetchAikucunSalesProducts({
        ...params.value,
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        keyword: keyword.value.trim() || undefined,
        categories: selectedCategories.value,
        styleNos: styleNos.value.length ? styleNos.value : undefined,
        itemCodes: itemCodes.value.length ? itemCodes.value : undefined,
        sortBy: sortBy.value
      })
    } catch (e: any) {
      data.value = null
      if (e?.code === 403) forbidden.value = true
      else errorText.value = e?.message || t('page.aikucunProduct.loadFailed')
    } finally {
      loading.value = false
    }
  }

  const onQuickChange = () => {
    if (!isCustom.value) {
      pageNum.value = 1
      load()
      loadCategoryOptions()
    }
  }

  const onSearch = () => {
    if (!validate()) return
    pageNum.value = 1
    load()
    loadCategoryOptions()
  }

  const onReset = () => {
    quickKey.value = '30'
    customRange.value = null
    keyword.value = ''
    styleNos.value = []
    itemCodes.value = []
    categoryPaths.value = []
    sortBy.value = 'salesAmount'
    pageNum.value = 1
    load()
    loadCategoryOptions()
  }

  const onSortSelect = () => {
    pageNum.value = 1
    load()
  }

  const onSortChange = ({ prop, order }: { prop: string; order: string | null }) => {
    if (!order) return
    if (prop === 'salesAmount' || prop === 'quantity' || prop === 'orderCount') {
      sortBy.value = prop
      pageNum.value = 1
      load()
    }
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

  onMounted(() => {
    loadCategoryOptions()
    load()
  })
</script>

<style lang="scss" scoped src="./product.scss"></style>
