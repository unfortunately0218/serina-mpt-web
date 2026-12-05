<template>
  <div class="jst-order-page">
    <ElCard class="search-card" shadow="never">
      <ElForm :model="mainForm" label-width="84px" class="search-form" @submit.prevent>
        <ElFormItem :label="$t('page.orderJst.internalOrderNo')">
          <BatchSearchInput
            v-model="mainForm.internalOrderNo"
            :title="$t('page.orderJst.internalOrderNo')"
            :placeholder="$t('page.orderJst.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.orderJst.onlineOrderNo')">
          <BatchSearchInput
            v-model="mainForm.onlineOrderNo"
            :title="$t('page.orderJst.onlineOrderNo')"
            :placeholder="$t('page.orderJst.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.orderJst.shopName')">
          <ElSelect
            v-model="mainForm.shopName"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.orderJst.multiPlaceholder')"
            style="width: 100%"
          >
            <ElOption v-for="name in filterOptions.shopNames" :key="name" :label="name" :value="name" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.orderJst.status')">
          <ElSelect
            v-model="mainForm.status"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.orderJst.multiPlaceholder')"
            style="width: 100%"
          >
            <ElOption
              v-for="status in filterOptions.statuses"
              :key="status"
              :label="status"
              :value="status"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.orderJst.platformSite')">
          <ElSelect
            v-model="mainForm.platformSite"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.orderJst.multiPlaceholder')"
            style="width: 100%"
          >
            <ElOption
              v-for="site in filterOptions.platformSites"
              :key="site"
              :label="site"
              :value="site"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.orderJst.osn')">
          <BatchSearchInput
            v-model="mainForm.osn"
            :title="$t('page.orderJst.osn')"
            :placeholder="$t('page.orderJst.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.orderJst.productCode')">
          <BatchSearchInput
            v-model="mainForm.productCode"
            :title="$t('page.orderJst.productCode')"
            :placeholder="$t('page.orderJst.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.orderJst.orderTime')" class="span-2">
          <ElDatePicker
            v-model="mainForm.orderTime"
            type="datetimerange"
            value-format="YYYY-MM-DD HH:mm:ss"
            :range-separator="$t('page.orderJst.to')"
            :start-placeholder="$t('page.orderJst.startTime')"
            :end-placeholder="$t('page.orderJst.endTime')"
            class="w-full"
          />
        </ElFormItem>
        <ElFormItem class="actions">
          <ElButton type="primary" @click="onSearch">{{ $t('page.orderJst.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.orderJst.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElCard shadow="never" class="table-card">
      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="loadList"
      >
        <template #left>
          <div class="toolbar">
            <ElButton v-if="canImport" type="primary" @click="importVisible = true">
              {{ $t('page.orderJst.import') }}
            </ElButton>
            <ElButton @click="importTasksVisible = true">
              {{ $t('page.orderJst.importTasks') }}
            </ElButton>
          </div>
        </template>
      </ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable
          v-loading="loading"
          :data="rows"
          border
          stripe
          row-key="id"
          :max-height="maxHeight"
          :empty-text="$t('page.orderJst.empty')"
          @sort-change="onSortChange"
        >
          <ElTableColumn
            v-for="col in columns"
            :key="col.field"
            :prop="col.field"
            :label="$t(`page.orderJst.${col.field}`)"
            :width="col.width"
            :min-width="col.minWidth"
            :fixed="col.fixed"
            :align="col.align || 'left'"
            :sortable="col.sortable === false ? false : 'custom'"
            show-overflow-tooltip
          >
            <template #default="{ row }">
              <span :class="{ 'money-text': col.type === 'number' }">
                {{ displayValue(row[col.field], col.type) }}
              </span>
            </template>
          </ElTableColumn>
        </ElTable>

        <ElPagination
          class="pager"
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          :current-page="pageNum"
          :page-size="pageSize"
          :page-sizes="[20, 50, 100, 200]"
          @current-change="onPageChange"
          @size-change="onSizeChange"
        />
      </div>
    </ElCard>

    <JstImportDialog v-model:visible="importVisible" @task-submitted="onTaskSubmitted" />
    <JstImportTaskPanel v-model:visible="importTasksVisible" @finished="loadList" />
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCard,
    ElDatePicker,
    ElForm,
    ElFormItem,
    ElMessage,
    ElOption,
    ElPagination,
    ElSelect,
    ElTable,
    ElTableColumn
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import JstImportDialog from './modules/import-dialog.vue'
  import JstImportTaskPanel from './modules/import-task-panel.vue'
  import {
    fetchJstOrderOptions,
    fetchJstOrderPage,
    type JstOrderFilter,
    type JstOrderFilterOptions,
    type JstOrderRow
  } from '@/api/order'

  defineOptions({ name: 'JstOrderList' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canImport = computed(() => hasPermission('order:jst:import'))

  type FieldType = 'text' | 'datetime' | 'number'
  interface FieldConfig {
    field: string
    type: FieldType
    width?: number
    minWidth?: number
    fixed?: 'left' | 'right'
    align?: 'left' | 'right' | 'center'
    sortable?: boolean
  }

  const FIELDS: FieldConfig[] = [
    { field: 'internalOrderNo', type: 'text', width: 130, fixed: 'left' },
    { field: 'onlineOrderNo', type: 'text', minWidth: 230 },
    { field: 'shopCode', type: 'text', width: 100 },
    { field: 'shopName', type: 'text', minWidth: 170 },
    { field: 'shopShortName', type: 'text', width: 110 },
    { field: 'orderTime', type: 'datetime', width: 165 },
    { field: 'buyerAccount', type: 'text', minWidth: 140 },
    { field: 'status', type: 'text', width: 90 },
    { field: 'platformSite', type: 'text', width: 100 },
    { field: 'paymentTime', type: 'datetime', width: 165 },
    { field: 'osn', type: 'text', width: 150 },
    { field: 'shipTime', type: 'datetime', width: 165 },
    { field: 'productCode', type: 'text', width: 160 },
    { field: 'quantity', type: 'number', width: 80, align: 'right' },
    { field: 'unitPrice', type: 'number', width: 110, align: 'right' },
    { field: 'storeName', type: 'text', width: 110 },
    { field: 'productAmount', type: 'number', width: 110, align: 'right' },
    { field: 'subOrderNo', type: 'text', width: 130 },
    { field: 'nationalCode', type: 'text', width: 140 },
    { field: 'onlineSubOrderNo', type: 'text', width: 160 },
    { field: 'supplier', type: 'text', minWidth: 150 },
    { field: 'originalOnlineOrderNo', type: 'text', minWidth: 230 },
    { field: 'brand', type: 'text', width: 120 },
    { field: 'productName', type: 'text', minWidth: 230 },
    { field: 'colorSpec', type: 'text', width: 170 },
    { field: 'originalPrice', type: 'number', width: 100, align: 'right' }
  ]
  const columns = FIELDS

  const loading = ref(false)
  const rows = ref<JstOrderRow[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const sortField = ref<string>()
  const sortOrder = ref<'asc' | 'desc'>()
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight, recompute } = useTableAutoHeight(tableWrapRef)

  const mainForm = reactive({
    internalOrderNo: [] as string[],
    onlineOrderNo: [] as string[],
    shopName: [] as string[],
    status: [] as string[],
    platformSite: [] as string[],
    osn: [] as string[],
    productCode: [] as string[],
    orderTime: [] as string[]
  })

  const filterOptions = reactive<JstOrderFilterOptions>({
    platformSites: [],
    statuses: [],
    shopNames: []
  })

  const importVisible = ref(false)
  const importTasksVisible = ref(false)

  const displayValue = (value: any, type: FieldType) => {
    if (value === null || value === undefined || value === '') return '-'
    if (type === 'number') return String(value)
    return String(value)
  }

  const buildFilters = (): JstOrderFilter[] => {
    const filters: JstOrderFilter[] = []
    const add = (field: string, op: JstOrderFilter['op'], values: string[]) => {
      const cleaned = values.map((v) => String(v ?? '').trim()).filter(Boolean)
      if (cleaned.length) filters.push({ field, op, values: cleaned })
    }

    add('internalOrderNo', 'contains', mainForm.internalOrderNo)
    add('onlineOrderNo', 'contains', mainForm.onlineOrderNo)
    add('shopName', 'in', mainForm.shopName)
    add('status', 'in', mainForm.status)
    add('platformSite', 'in', mainForm.platformSite)
    add('osn', 'contains', mainForm.osn)
    add('productCode', 'contains', mainForm.productCode)
    if (mainForm.orderTime?.length === 2) {
      add('orderTime', 'between', mainForm.orderTime)
    }
    return filters
  }

  const loadList = async () => {
    loading.value = true
    try {
      const res = await fetchJstOrderPage({
        page: pageNum.value,
        pageSize: pageSize.value,
        sortField: sortField.value,
        sortOrder: sortOrder.value,
        filters: buildFilters()
      })
      rows.value = res.records || []
      total.value = res.total || 0
      await nextTick()
      recompute()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.orderJst.queryFailed'))
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    Object.assign(mainForm, {
      internalOrderNo: [],
      onlineOrderNo: [],
      shopName: [],
      status: [],
      platformSite: [],
      osn: [],
      productCode: [],
      orderTime: []
    })
    sortField.value = undefined
    sortOrder.value = undefined
    pageNum.value = 1
    loadList()
  }

  const onPageChange = (p: number) => {
    pageNum.value = p
    loadList()
  }

  const onSizeChange = (s: number) => {
    pageSize.value = s
    pageNum.value = 1
    loadList()
  }

  const onSortChange = ({ prop, order }: { prop: string; order: string | null }) => {
    if (!prop || !order) {
      sortField.value = undefined
      sortOrder.value = undefined
    } else {
      sortField.value = prop
      sortOrder.value = order === 'ascending' ? 'asc' : 'desc'
    }
    pageNum.value = 1
    loadList()
  }

  const onTaskSubmitted = () => {
    ElMessage.success(t('page.orderJst.taskSubmitted'))
    importTasksVisible.value = true
  }

  const loadOptions = async () => {
    try {
      const options = await fetchJstOrderOptions()
      filterOptions.platformSites = options.platformSites || []
      filterOptions.statuses = options.statuses || []
      filterOptions.shopNames = options.shopNames || []
    } catch {
      // 下拉选项失败不阻断列表查询，仍可手动输入批量值
    }
  }

  onMounted(() => {
    loadOptions()
    loadList()
  })
</script>

<style lang="scss" scoped>
  .jst-order-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .search-card {
    :deep(.el-card__body) {
      padding: 18px 20px;
    }

    .search-form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 14px 20px;
      align-items: end;
    }

    :deep(.el-form-item) {
      display: flex;
      align-items: center;
      margin: 0;
      min-width: 0;
    }

    :deep(.el-form-item__label) {
      flex: 0 0 auto;
      padding-right: 10px;
      color: var(--el-text-color-regular);
    }

    :deep(.el-form-item__content) {
      flex: 1;
      min-width: 0;
      margin-left: 0 !important;
    }

    :deep(.el-input),
    :deep(.el-date-editor),
    :deep(.batch-search) {
      width: 100% !important;
    }

    .span-2 {
      grid-column: span 2;
    }

    .actions {
      justify-content: flex-start;
    }
  }

  @media (max-width: 900px) {
    .search-card .span-2 {
      grid-column: span 1;
    }
  }

  .table-card {
    :deep(.el-card__body) {
      padding-top: 12px;
    }
  }

  .toolbar {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .pager {
    margin-top: 16px;
    justify-content: flex-end;
  }

  .money-text {
    font-variant-numeric: tabular-nums;
  }
</style>
