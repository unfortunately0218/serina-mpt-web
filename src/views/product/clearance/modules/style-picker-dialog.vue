<!-- 清仓计划选款弹窗：支持按款号/款名/货号与品类筛选，独占/保留款展示但不可选 -->
<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.productClearance.pickerTitle')"
    width="1200px"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
  >
    <div class="picker-filters">
      <BatchSearchInput
        v-model="filter.osn"
        :title="$t('page.productList.osn')"
        :placeholder="`${$t('page.productList.osn')} · ${$t('page.productList.batchPlaceholder')}`"
        @search="onSearch"
      />
      <BatchSearchInput
        v-model="filter.msn"
        :title="$t('page.productList.msn')"
        :placeholder="`${$t('page.productList.msn')} · ${$t('page.productList.batchPlaceholder')}`"
        @search="onSearch"
      />
      <ElSelect
        v-model="filter.category"
        multiple
        filterable
        clearable
        collapse-tags
        collapse-tags-tooltip
        :placeholder="$t('page.productList.category')"
        style="width: 180px"
      >
        <ElOption v-for="item in categoryOptions" :key="item" :label="item" :value="item" />
      </ElSelect>
      <ElSelect
        v-model="filter.brandSn"
        multiple
        filterable
        clearable
        collapse-tags
        collapse-tags-tooltip
        :placeholder="$t('page.productList.brand')"
        style="width: 170px"
      >
        <ElOption
          v-for="item in brandOptions"
          :key="item.brandSn"
          :label="item.brandName"
          :value="item.brandSn"
        />
      </ElSelect>
      <div class="supplier-filter-trigger" @click="openSupplierPicker">
        <ElInput
          :model-value="supplierFilterText"
          readonly
          :placeholder="$t('page.productList.allSuppliers')"
          style="width: 170px"
        />
      </div>
      <BatchSearchInput
        v-model="filter.supplierCode"
        :title="$t('page.productList.supplierCode')"
        :placeholder="`${$t('page.productList.supplierCode')} · ${$t('page.productList.batchPlaceholder')}`"
        @search="onSearch"
      />
      <ElSelect
        v-model="filter.tags"
        multiple
        filterable
        clearable
        collapse-tags
        collapse-tags-tooltip
        :placeholder="$t('page.productList.tags')"
        style="width: 160px"
      >
        <ElOption v-for="item in tagOptions" :key="item" :label="item" :value="item" />
      </ElSelect>
      <ElSelect
        v-model="filter.seasons"
        multiple
        filterable
        clearable
        collapse-tags
        collapse-tags-tooltip
        :placeholder="$t('page.productList.season')"
        style="width: 150px"
      >
        <ElOption v-for="item in seasonOptions" :key="item" :label="item" :value="item" />
      </ElSelect>
      <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
      <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
      <span class="spacer"></span>
      <span class="selected-count">
        {{ $t('page.productClearance.pickerSelected', { count: selectedList.length }) }}
      </span>
    </div>

    <SupplierPickerDialog
      v-model:visible="supplierPickerVisible"
      :model-value="filter.supplier"
      :options="supplierOptions"
      @update:model-value="filter.supplier = $event"
    />

    <div v-if="selectedList.length" class="selected-panel">
      <ElTag
        v-for="item in visibleSelected"
        :key="optionKey(item)"
        closable
        size="small"
        class="selected-tag"
        :title="`${item.styleName}（${item.osn} / ${item.color || '-'}）`"
        @close="remove(optionKey(item))"
      >
        {{ item.color ? `${item.color} · ${item.msn || item.osn}` : (item.msn || item.osn) }}
      </ElTag>
      <ElTag v-if="selectedList.length > MAX_VISIBLE_SELECTED" type="info" size="small">
        +{{ selectedList.length - MAX_VISIBLE_SELECTED }}
      </ElTag>
      <ElButton link type="danger" class="clear-btn" @click="clearAll">
        {{ $t('page.productClearance.pickerClear') }}
      </ElButton>
    </div>

    <ElTable v-loading="loading" :data="rows" border stripe height="420">
      <ElTableColumn width="56" align="center">
        <template #header>
          <ElCheckbox
            :model-value="pageAllSelected"
            :indeterminate="pageIndeterminate"
            @change="togglePage"
          />
        </template>
        <template #default="{ row }">
          <ElTooltip
            :content="row.disabledReason"
            :disabled="row.selectable"
            placement="top"
          >
            <span>
              <ElCheckbox
                :model-value="selectedMap.has(optionKey(row))"
                :disabled="!row.selectable"
                @change="toggleRow(row)"
              />
            </span>
          </ElTooltip>
        </template>
      </ElTableColumn>
      <ElTableColumn :label="$t('page.productClearance.pickerStyle')" min-width="280">
        <template #default="{ row }">
          <div class="style-cell">
            <CompressedImage
              v-if="row.thumbUrl || row.imageUrl"
              :src="row.thumbUrl || row.imageUrl"
              fit="cover"
              class="style-thumb"
            />
            <div v-else class="style-thumb no-img">
              {{ $t('page.productClearance.pickerNoImage') }}
            </div>
            <div class="style-meta">
              <div class="style-name" :title="row.styleName">{{ row.styleName || '-' }}</div>
              <div class="style-osn">
                <span>{{ row.osn }}</span>
                <ElTag v-if="row.color" size="small" effect="plain">{{ row.color }}</ElTag>
                <span v-if="row.msn" class="style-msn">{{ row.msn }}</span>
              </div>
            </div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="category" :label="$t('page.productClearance.pickerCategory')" width="140" show-overflow-tooltip />
      <ElTableColumn :label="$t('page.productClearance.pickerLockState')" min-width="200">
        <template #default="{ row }">
          <div class="lock-state">
            <ElTag v-if="row.exclusivePlatform" type="danger" size="small" effect="plain">
              {{ $t('page.productClearance.pickerExclusive', { platform: row.exclusivePlatform }) }}
            </ElTag>
            <ElTag v-if="row.reservedPlatforms?.length" type="warning" size="small" effect="plain">
              {{ $t('page.productClearance.pickerReserved') }}
            </ElTag>
            <ElTag v-if="row.activePlanName" type="info" size="small" effect="plain">
              {{ $t('page.productClearance.pickerActivePlan', { name: row.activePlanName }) }}
            </ElTag>
            <span v-if="row.selectable" class="selectable-text">
              {{ $t('page.productClearance.pickerSelectable') }}
            </span>
          </div>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElPagination
      class="pager"
      background
      layout="total, sizes, prev, pager, next"
      :total="total"
      :current-page="pageNum"
      :page-size="pageSize"
      :page-sizes="[20, 50, 100]"
      @current-change="onPageChange"
      @size-change="onSizeChange"
    />

    <template #footer>
      <div class="footer">
        <span class="footer-tip">
          {{ $t('page.productClearance.pickerTip') }}
        </span>
        <div>
          <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
          <ElButton type="primary" @click="confirm">{{ $t('page.common.confirm') }}</ElButton>
        </div>
      </div>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElDialog,
    ElButton,
    ElInput,
    ElSelect,
    ElOption,
    ElTable,
    ElTableColumn,
    ElCheckbox,
    ElTag,
    ElPagination,
    ElTooltip
  } from 'element-plus'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import {
    fetchClearanceStyleOptions,
    type ClearanceStyleOption
  } from '@/api/clearance'
  import {
    fetchProductBrands,
    fetchProductCategories,
    fetchProductSeasons,
    fetchProductSuppliers,
    fetchProductTags,
    type ProductBrand,
    type ProductSupplierOption
  } from '@/api/product'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import SupplierPickerDialog from '@/components/business/supplier-picker-dialog.vue'

  const MAX_VISIBLE_SELECTED = 10

  const props = withDefaults(
    defineProps<{
      selected?: ClearanceStyleOption[]
      excludePlanId?: number
    }>(),
    {
      selected: () => [],
      excludePlanId: undefined
    }
  )

  const emit = defineEmits<{
    (e: 'confirm', styles: ClearanceStyleOption[]): void
  }>()

  const visible = defineModel<boolean>('visible', { default: false })

  const loading = ref(false)
  const rows = ref<ClearanceStyleOption[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const filter = reactive({
    osn: [] as string[],
    msn: [] as string[],
    category: [] as string[],
    brandSn: [] as string[],
    supplier: [] as string[],
    supplierCode: [] as string[],
    tags: [] as string[],
    seasons: [] as string[]
  })
  const categoryOptions = ref<string[]>([])
  const brandOptions = ref<ProductBrand[]>([])
  const supplierOptions = ref<ProductSupplierOption[]>([])
  const tagOptions = ref<string[]>([])
  const seasonOptions = ref<string[]>([])
  const supplierPickerVisible = ref(false)
  const selectedMap = ref<Map<string, ClearanceStyleOption>>(new Map())

  const supplierFilterText = computed(() => {
    const selected = filter.supplier
    if (!selected.length) return ''
    return selected.length <= 2
      ? selected.join('、')
      : `${selected.slice(0, 2).join('、')} 等 ${selected.length} 个`
  })

  const optionKey = (row: ClearanceStyleOption) => row.msn || row.osn

  const selectedList = computed(() => Array.from(selectedMap.value.values()))
  const visibleSelected = computed(() => selectedList.value.slice(0, MAX_VISIBLE_SELECTED))
  const selectableRows = computed(() => rows.value.filter((row) => row.selectable))
  const pageAllSelected = computed(
    () =>
      selectableRows.value.length > 0 &&
      selectableRows.value.every((row) => selectedMap.value.has(optionKey(row)))
  )
  const pageIndeterminate = computed(
    () =>
      !pageAllSelected.value &&
      selectableRows.value.some((row) => selectedMap.value.has(optionKey(row)))
  )

  const toggleRow = (row: ClearanceStyleOption) => {
    if (!row.selectable) return
    const map = new Map(selectedMap.value)
    const key = optionKey(row)
    if (map.has(key)) {
      map.delete(key)
    } else {
      map.set(key, row)
    }
    selectedMap.value = map
  }

  const togglePage = (value: string | number | boolean) => {
    const checked = Boolean(value)
    const map = new Map(selectedMap.value)
    selectableRows.value.forEach((row) => {
      const key = optionKey(row)
      if (checked) {
        map.set(key, row)
      } else {
        map.delete(key)
      }
    })
    selectedMap.value = map
  }

  const remove = (key: string) => {
    const map = new Map(selectedMap.value)
    map.delete(key)
    selectedMap.value = map
  }

  const clearAll = () => {
    selectedMap.value = new Map()
  }

  const loadRows = async () => {
    loading.value = true
    try {
      const res = await fetchClearanceStyleOptions({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        osn: filter.osn.length ? filter.osn : undefined,
        msn: filter.msn.length ? filter.msn : undefined,
        category: filter.category.length ? filter.category : undefined,
        brandSn: filter.brandSn.length ? filter.brandSn : undefined,
        supplier: filter.supplier.length ? filter.supplier : undefined,
        supplierCode: filter.supplierCode.length ? filter.supplierCode : undefined,
        tags: filter.tags.length ? filter.tags : undefined,
        seasons: filter.seasons.length ? filter.seasons : undefined,
        excludePlanId: props.excludePlanId
      })
      rows.value = res.records || []
      total.value = res.total || 0
    } finally {
      loading.value = false
    }
  }

  const loadFilterOptions = async () => {
    const [categories, brands, suppliers, tags, seasons] = await Promise.allSettled([
      fetchProductCategories(),
      fetchProductBrands(),
      fetchProductSuppliers(),
      fetchProductTags(),
      fetchProductSeasons()
    ])
    if (categories.status === 'fulfilled') categoryOptions.value = categories.value || []
    if (brands.status === 'fulfilled') brandOptions.value = brands.value || []
    if (suppliers.status === 'fulfilled') supplierOptions.value = suppliers.value || []
    if (tags.status === 'fulfilled') tagOptions.value = tags.value || []
    if (seasons.status === 'fulfilled') seasonOptions.value = seasons.value || []
  }

  const openSupplierPicker = async () => {
    try {
      supplierOptions.value = (await fetchProductSuppliers()) || []
    } catch {
      // 保留上次选项，弹窗仍可展示已有供应商
    }
    supplierPickerVisible.value = true
  }

  const resetFilter = () => {
    filter.osn = []
    filter.msn = []
    filter.category = []
    filter.brandSn = []
    filter.supplier = []
    filter.supplierCode = []
    filter.tags = []
    filter.seasons = []
  }

  const onSearch = () => {
    pageNum.value = 1
    loadRows()
  }

  const onReset = () => {
    resetFilter()
    pageNum.value = 1
    loadRows()
  }

  const onPageChange = (page: number) => {
    pageNum.value = page
    loadRows()
  }

  const onSizeChange = (size: number) => {
    pageSize.value = size
    pageNum.value = 1
    loadRows()
  }

  const confirm = () => {
    emit('confirm', selectedList.value)
    visible.value = false
  }

  watch(
    visible,
    (open) => {
      if (!open) return
      pageNum.value = 1
      resetFilter()
      selectedMap.value = new Map((props.selected ?? []).map((item) => [optionKey(item), item]))
      loadFilterOptions().catch(() => undefined)
      loadRows()
    },
    { immediate: true }
  )
</script>

<style lang="scss" scoped>
  .picker-filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;

    .spacer {
      flex: 1;
    }

    .selected-count {
      font-size: 13px;
      color: var(--el-color-primary);
      font-weight: 600;
    }
  }

  .supplier-filter-trigger {
    cursor: pointer;
  }

  .selected-panel {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    max-height: 74px;
    overflow-y: auto;
    padding: 6px 8px;
    margin-bottom: 12px;
    background: var(--el-fill-color-lighter);
    border-radius: var(--art-radius-sm);

    .selected-tag {
      max-width: 240px;
      padding: 0 6px;
    }

    .clear-btn {
      margin-left: auto;
    }
  }

  .style-cell {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .style-thumb {
    width: 36px;
    height: 46px;
    flex: none;
    border-radius: var(--art-radius-xs);
  }

  .no-img {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--el-fill-color-light);
    color: var(--el-text-color-secondary);
    font-size: 11px;
  }

  .style-meta {
    min-width: 0;
  }

  .style-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 500;
  }

  .style-osn {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 2px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .style-msn {
    font-family: var(--el-font-family-mono, monospace);
    color: var(--el-text-color-regular);
  }

  .lock-state {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;

    .selectable-text {
      font-size: 12px;
      color: var(--el-text-color-placeholder);
    }
  }

  .pager {
    margin-top: 12px;
    justify-content: flex-end;
  }

  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .footer-tip {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }
</style>
