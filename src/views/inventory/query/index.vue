<template>
  <div class="inventory-query">
    <SupplierPickerDialog
      v-model:visible="supplierPickerVisible"
      :model-value="searchForm.supplier"
      :options="supplierOptions"
      @update:model-value="searchForm.supplier = $event"
    />

    <ElCard class="filter-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.inventoryForecast.warehouse')">
          <ElSelect
            v-model="searchForm.warehouse"
            style="width: 280px"
            filterable
            @change="onSearch"
          >
            <ElOption
              v-for="item in warehouseOptions"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.salesWindow')">
          <ElSelect v-model="searchForm.windowDays" style="width: 120px" @change="onSearch">
            <ElOption
              v-for="d in WINDOW_OPTIONS"
              :key="d"
              :label="$t('page.inventoryForecast.windowDays', { days: d })"
              :value="d"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryQuery.barcode')">
          <BatchSearchInput
            v-model="searchForm.barcode"
            :title="$t('page.inventoryQuery.barcode')"
            :placeholder="$t('page.inventoryForecast.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.osn')">
          <BatchSearchInput
            v-model="searchForm.osn"
            :title="$t('page.inventoryForecast.osn')"
            :placeholder="$t('page.inventoryForecast.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.msn')">
          <BatchSearchInput
            v-model="searchForm.msn"
            :title="$t('page.inventoryForecast.msn')"
            :placeholder="$t('page.inventoryForecast.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.productName')">
          <ElInput
            v-model="searchForm.name"
            :placeholder="$t('page.inventoryForecast.productNamePlaceholder')"
            clearable
            style="width: 150px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.category')">
          <ElSelect
            v-model="searchForm.category"
            :placeholder="$t('page.inventoryForecast.categoryPlaceholder')"
            clearable
            filterable
            multiple
            collapse-tags
            collapse-tags-tooltip
            style="width: 200px"
            @change="onSearch"
          >
            <ElOption v-for="c in categories" :key="c" :label="c" :value="c" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.supplier')">
          <div class="supplier-filter-trigger" @click="supplierPickerVisible = true">
            <ElInput
              :model-value="supplierFilterText"
              readonly
              :placeholder="$t('page.inventoryForecast.allSuppliers')"
              style="width: 170px"
            >
              <template #suffix>
                <ElIcon
                  v-if="supplierFilterText"
                  class="supplier-filter-clear"
                  @click.stop="clearSupplierFilter"
                >
                  <CircleClose />
                </ElIcon>
              </template>
            </ElInput>
          </div>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.supplierCode')">
          <BatchSearchInput
            v-model="searchForm.supplierCode"
            :title="$t('page.inventoryForecast.supplierCode')"
            :placeholder="$t('page.inventoryForecast.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.salesTierFilter')">
          <ElSelect
            v-model="searchForm.salesTier"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.inventoryForecast.allTiers')"
            style="width: 170px"
            @change="onSearch"
          >
            <ElOptionGroup :label="$t('page.inventoryForecast.tierGroupLevel')">
              <ElOption :label="$t('page.productList.tier1')" value="1" />
              <ElOption :label="$t('page.productList.tier2')" value="2" />
              <ElOption :label="$t('page.productList.tier3')" value="3" />
              <ElOption :label="$t('page.productList.tier4')" value="4" />
              <ElOption :label="$t('page.productList.tier5')" value="5" />
              <ElOption :label="$t('page.productList.tier6')" value="6" />
              <ElOption :label="$t('page.productList.tierUncalculated')" value="0" />
            </ElOptionGroup>
            <ElOptionGroup :label="$t('page.inventoryForecast.tierGroupTag')">
              <ElOption :label="$t('page.productList.tierOffSeason')" value="过季下架款" />
              <ElOption :label="$t('page.productList.tierOffSeasonHot')" value="非应季爆款" />
              <ElOption :label="$t('page.productList.tierInSeason')" value="应季款" />
            </ElOptionGroup>
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.clearanceFilter')">
          <ElSelect
            v-model="searchForm.clearance"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 120px"
            @change="onSearch"
          >
            <ElOption :label="$t('page.productList.clearanceOnly')" :value="true" />
            <ElOption :label="$t('page.productList.clearanceExclude')" :value="false" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.tags')">
          <ElSelect
            v-model="searchForm.tags"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.inventoryForecast.allTags')"
            style="width: 170px"
            @change="onSearch"
          >
            <ElOption v-for="item in tagOptions" :key="item" :label="item" :value="item" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.remark')">
          <ElInput
            v-model="searchForm.remark"
            :placeholder="$t('page.inventoryForecast.remarkPlaceholder')"
            clearable
            style="width: 150px"
            @keyup.enter="onSearch"
            @clear="onSearch"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>

      <div class="meta-line">
        <span v-if="statStart && statEnd">
          {{
            $t('page.inventoryForecast.salesRange', {
              start: statStart,
              end: statEnd,
              days: searchForm.windowDays
            })
          }}
        </span>
        <span v-else>{{ $t('page.inventoryForecast.noSalesData') }}</span>
        <span>
          {{
            $t('page.inventoryForecast.stockScope', {
              name: page?.warehouseName || searchForm.warehouse
            })
          }}
        </span>
      </div>
    </ElCard>

    <ElCard class="main-card" shadow="never">
      <div class="summary-cards">
        <div class="stat-card">
          <div class="stat-value">{{ formatInt(summary.totalCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryQuery.totalBarcode') }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ formatInt(summary.totalStock) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.totalStockSum') }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ formatInt(summary.inTransitQty) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.inTransit') }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ formatInt(summary.salesQty) }}</div>
          <div class="stat-label">{{ $t('page.inventoryQuery.salesQty') }}</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-value">{{ formatInt(summary.outOfStockCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryQuery.outOfStockBarcode') }}</div>
        </div>
      </div>

      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch"
      >
        <template #left>
          <ElButton
            v-if="canExport"
            type="primary"
            plain
            :loading="exporting"
            @click="exportItems"
          >
            {{ $t('page.inventoryQuery.export') }}
          </ElButton>
        </template>
      </ArtTableHeader>

      <div class="table-wrap">
        <ElTable
          v-loading="loading"
          :data="rows"
          border
          stripe
          row-key="barcode"
          height="100%"
          :default-sort="{ prop: 'totalStock', order: 'descending' }"
          @sort-change="onSortChange"
        >
          <ElTableColumn
            prop="barcode"
            :label="$t('page.inventoryQuery.barcode')"
            min-width="150"
            sortable="custom"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="size"
            :label="$t('page.inventoryForecast.size')"
            min-width="64"
            align="center"
          />
          <ElTableColumn
            prop="warehouseName"
            :label="$t('page.inventoryForecast.warehouse')"
            min-width="104"
          >
            <template #default="{ row }">
              <ElTag v-if="row.warehouseName" size="small" effect="plain">
                {{ row.warehouseName }}
              </ElTag>
              <span v-else>-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.inventoryForecast.imageColumn')"
            min-width="58"
            align="center"
            class-name="image-col"
          >
            <template #default="{ row }">
              <CompressedImage
                v-if="row.imageUrl"
                :src="row.imageUrl"
                :preview-src-list="[resolveAssetUrl(row.imageUrl)]"
                fit="cover"
                class="msn-thumb"
              />
              <div v-else class="msn-thumb no-img">
                {{ $t('page.inventoryForecast.noImage') }}
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="msn"
            :label="$t('page.inventoryForecast.msn')"
            min-width="116"
            sortable="custom"
          >
            <template #default="{ row }">
              <span class="msn-code">{{ row.msn || '-' }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="osn"
            :label="$t('page.inventoryForecast.osn')"
            min-width="86"
            sortable="custom"
          >
            <template #default="{ row }">{{ row.osn || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.inventoryForecast.productNameColumn')"
            min-width="168"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ row.productName || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="categoryName"
            :label="$t('page.inventoryForecast.categoryL3')"
            min-width="76"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="supplier"
            :label="$t('page.inventoryForecast.supplier')"
            min-width="120"
            show-overflow-tooltip
          />
          <ElTableColumn :label="$t('page.inventoryForecast.tags')" min-width="190">
            <template #default="{ row }">
              <div v-if="row.tags?.length" class="tags-cell">
                <ElTag
                  v-for="tag in row.tags.slice(0, 4)"
                  :key="tag"
                  size="small"
                  type="info"
                  effect="plain"
                >
                  {{ tag }}
                </ElTag>
                <ElTooltip
                  v-if="row.tags.length > 4"
                  :content="row.tags.join('、')"
                  placement="top"
                >
                  <ElTag size="small" type="info" effect="plain">
                    +{{ row.tags.length - 4 }}
                  </ElTag>
                </ElTooltip>
              </div>
              <span v-else>-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="mainStock"
            :label="$t('page.inventoryForecast.mainStock')"
            min-width="84"
            align="right"
            sortable="custom"
          />
          <ElTableColumn
            prop="purchaseStock"
            :label="$t('page.inventoryForecast.purchaseStock')"
            min-width="84"
            align="right"
          />
          <ElTableColumn
            prop="tmallStock"
            :label="$t('page.inventoryForecast.tmallStock')"
            min-width="84"
            align="right"
          />
          <ElTableColumn
            prop="cloudStock"
            :label="$t('page.inventoryForecast.cloudStock')"
            min-width="84"
            align="right"
            sortable="custom"
          />
          <ElTableColumn
            prop="totalStock"
            :label="$t('page.inventoryForecast.totalStockSum')"
            min-width="96"
            align="right"
            sortable="custom"
          >
            <template #header>
              <ElTooltip
                :content="$t('page.inventoryForecast.totalStockSumHint')"
                placement="top"
                effect="dark"
              >
                <span>{{ $t('page.inventoryForecast.totalStockSum') }}</span>
              </ElTooltip>
            </template>
            <template #default="{ row }">
              <strong class="sum-stock" :class="{ 'stock-zero': row.totalStock <= 0 }">
                {{ row.totalStock }}
              </strong>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="inTransitQty"
            :label="$t('page.inventoryForecast.inTransit')"
            min-width="76"
            align="right"
            sortable="custom"
          />
          <ElTableColumn
            prop="salesQty"
            :label="$t('page.inventoryForecast.salesQtyColumn')"
            min-width="76"
            align="right"
            sortable="custom"
          />
          <ElTableColumn
            prop="dailySales"
            :label="$t('page.inventoryForecast.dailySales')"
            min-width="80"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">{{ fmt(row.dailySales) }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="sellableDays"
            :label="$t('page.inventoryForecast.sellableDays')"
            min-width="90"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">{{ fmt(row.sellableDays) }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="remark"
            :label="$t('page.inventoryForecast.remark')"
            min-width="200"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ row.remark || '-' }}</template>
          </ElTableColumn>
        </ElTable>
      </div>

      <ElPagination
        class="pager"
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        :current-page="pageNum"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import {
    ElCard,
    ElForm,
    ElFormItem,
    ElSelect,
    ElOption,
    ElOptionGroup,
    ElInput,
    ElIcon,
    ElButton,
    ElMessage,
    ElTable,
    ElTableColumn,
    ElTag,
    ElTooltip,
    ElPagination
  } from 'element-plus'
  import { CircleClose } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import SupplierPickerDialog from '@/components/business/supplier-picker-dialog.vue'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { resolveAssetUrl } from '@/utils/asset'
  import {
    pageInventoryQuery,
    exportInventoryQuery,
    getInventoryQueryWarehouses,
    getInventoryQueryFilterOptions,
    type InventoryBarcodePage,
    type InventoryBarcodeSummary,
    type WarehouseOption
  } from '@/api/inventory-query'
  import { SUPPLIER_UNSET, type ProductSupplierOption } from '@/api/product'
  import { usePermission } from '@/hooks/core/usePermission'

  defineOptions({ name: 'InventoryQuery' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('inventory:query:export'))
  const WINDOW_OPTIONS = [7, 15, 30, 60, 90]
  const DEFAULT_WAREHOUSE = 'VIP:主仓'
  const EMPTY_SUMMARY: InventoryBarcodeSummary = {
    totalCount: 0,
    totalStock: 0,
    inTransitQty: 0,
    salesQty: 0,
    outOfStockCount: 0
  }

  const loading = ref(false)
  const exporting = ref(false)
  const page = ref<InventoryBarcodePage>()
  const rows = computed(() => page.value?.records ?? [])
  const total = computed(() => page.value?.total ?? 0)
  const categories = computed(() => page.value?.categories ?? [])
  const summary = computed(() => page.value?.summary ?? EMPTY_SUMMARY)
  const statStart = computed(() => page.value?.statStart || '')
  const statEnd = computed(() => page.value?.statEnd || '')

  const pageNum = ref(1)
  const pageSize = ref(20)
  const sortBy = ref('totalStock')
  const sortOrder = ref<'asc' | 'desc'>('desc')

  const warehouseOptions = ref<WarehouseOption[]>([])
  const supplierOptions = ref<ProductSupplierOption[]>([])
  const supplierPickerVisible = ref(false)
  const tagOptions = ref<string[]>([])

  const searchForm = ref<{
    windowDays: number
    osn: string[]
    msn: string[]
    barcode: string[]
    name: string
    category: string[]
    warehouse: string
    remark: string
    supplier: string[]
    supplierCode: string[]
    salesTier: string[]
    clearance?: boolean
    tags: string[]
  }>({
    windowDays: 7,
    osn: [],
    msn: [],
    barcode: [],
    name: '',
    category: [],
    warehouse: DEFAULT_WAREHOUSE,
    remark: '',
    supplier: [],
    supplierCode: [],
    salesTier: [],
    clearance: undefined,
    tags: []
  })

  const supplierFilterText = computed(() =>
    searchForm.value.supplier
      .map((name) => (name === SUPPLIER_UNSET ? t('page.productList.supplierUnset') : name))
      .join('、')
  )

  const clearSupplierFilter = () => {
    searchForm.value.supplier = []
    onSearch()
  }

  const formatInt = (v?: number | null) =>
    Number.isFinite(Number(v)) ? Number(v).toLocaleString('zh-CN') : '0'
  const fmt = (v?: number | string | null) => {
    const n = Number(v)
    if (!Number.isFinite(n)) return '0'
    return n
      .toFixed(2)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '')
  }

  const loadWarehouses = async () => {
    try {
      warehouseOptions.value = (await getInventoryQueryWarehouses()) || []
    } catch {
      warehouseOptions.value = []
    }
  }

  const loadFilterOptions = async () => {
    try {
      const options = await getInventoryQueryFilterOptions()
      supplierOptions.value = options?.suppliers || []
      tagOptions.value = options?.tags || []
    } catch {
      supplierOptions.value = []
      tagOptions.value = []
    }
  }

  const buildFilterParams = () => ({
    windowDays: searchForm.value.windowDays,
    keyword: searchForm.value.name.trim() || undefined,
    osn: searchForm.value.osn.length ? searchForm.value.osn : undefined,
    msn: searchForm.value.msn.length ? searchForm.value.msn : undefined,
    barcode: searchForm.value.barcode.length ? searchForm.value.barcode : undefined,
    category: searchForm.value.category.length ? searchForm.value.category.join(',') : undefined,
    sortBy: sortBy.value,
    sortOrder: sortOrder.value,
    warehouse: searchForm.value.warehouse || DEFAULT_WAREHOUSE,
    remark: searchForm.value.remark.trim() || undefined,
    supplier: searchForm.value.supplier.length ? searchForm.value.supplier : undefined,
    supplierCode: searchForm.value.supplierCode.length ? searchForm.value.supplierCode : undefined,
    salesTier: searchForm.value.salesTier.length ? searchForm.value.salesTier : undefined,
    clearance: searchForm.value.clearance,
    tags: searchForm.value.tags.length ? searchForm.value.tags : undefined
  })

  const exportItems = async () => {
    if (!total.value) {
      ElMessage.warning(t('page.inventoryQuery.exportEmpty'))
      return
    }
    exporting.value = true
    try {
      const blob = await exportInventoryQuery(buildFilterParams())
      const d = new Date()
      const p = (n: number) => String(n).padStart(2, '0')
      const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `库存查询_${stamp}.xlsx`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      ElMessage.success(t('page.inventoryQuery.exportSuccess'))
    } catch {
      // 拦截器已提示
    } finally {
      exporting.value = false
    }
  }

  const loadList = async () => {
    loading.value = true
    try {
      const params = {
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        ...buildFilterParams()
      }
      let result = await pageInventoryQuery(params).catch(() => null)
      if (!result || !result.summary) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        result = await pageInventoryQuery(params).catch(() => null)
      }
      if (!result) {
        ElMessage.error(t('page.inventoryQuery.queryFailed'))
        return
      }
      page.value = result
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    searchForm.value = {
      windowDays: 7,
      osn: [],
      msn: [],
      barcode: [],
      name: '',
      category: [],
      warehouse: DEFAULT_WAREHOUSE,
      remark: '',
      supplier: [],
      supplierCode: [],
      salesTier: [],
      clearance: undefined,
      tags: []
    }
    sortBy.value = 'totalStock'
    sortOrder.value = 'desc'
    onSearch()
  }

  const onPageChange = (value: number) => {
    pageNum.value = value
    loadList()
  }

  const onSizeChange = (value: number) => {
    pageSize.value = value
    pageNum.value = 1
    loadList()
  }

  const onSortChange = (payload: { prop?: string; order?: 'ascending' | 'descending' | null }) => {
    if (!payload.prop || !payload.order) return
    sortBy.value = payload.prop
    sortOrder.value = payload.order === 'ascending' ? 'asc' : 'desc'
    pageNum.value = 1
    loadList()
  }

  onMounted(() => {
    loadWarehouses()
    loadFilterOptions()
    loadList()
  })
</script>

<style lang="scss" scoped>
  .inventory-query {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;

    .filter-card {
      flex-shrink: 0;
      margin-bottom: 12px;
    }

    .main-card {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;

      :deep(.el-card__body) {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-height: 0;
      }
    }

    .table-wrap {
      flex: 1;
      min-height: 0;
    }

    :deep(#art-table-header) {
      flex-shrink: 0;
    }

    .meta-line {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .summary-cards {
      display: flex;
      flex-shrink: 0;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 10px;
    }

    .stat-card {
      min-width: 130px;
      padding: 12px 16px;
      border: 1px solid var(--el-border-color-lighter);
      border-radius: var(--art-radius-md);

      &.warning .stat-value {
        color: var(--el-color-warning);
      }
    }

    .stat-value {
      font-size: 22px;
      font-weight: 600;
      line-height: 1.2;
    }

    .stat-label {
      margin-top: 4px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .supplier-filter-trigger {
      cursor: pointer;
    }

    .supplier-filter-clear {
      cursor: pointer;
    }

    .tags-cell {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .msn-thumb {
      width: 46px;
      height: 58px;
      object-fit: cover;
      border-radius: var(--art-radius-sm);
    }

    .msn-thumb.no-img {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      color: var(--el-text-color-placeholder);
      background: var(--el-fill-color-light);
    }

    .msn-code {
      font-weight: 500;
    }

    .stock-zero {
      color: var(--el-color-danger);
    }

    .sum-stock {
      font-weight: 600;
    }

    .pager {
      flex-shrink: 0;
      margin-top: 12px;
      justify-content: flex-end;
    }
  }
</style>
