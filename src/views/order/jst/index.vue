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

          <ElTableColumn
            :label="$t('page.orderJst.action')"
            width="96"
            fixed="right"
            align="center"
          >
            <template #default="{ row }">
              <ElButton link type="primary" @click="openDetail(row)">
                {{ $t('page.orderJst.viewDetail') }}
              </ElButton>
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

    <ElDialog
      v-model="detailVisible"
      :title="$t('page.orderJst.detailTitle')"
      width="720px"
      append-to-body
    >
      <div class="jst-detail">
        <div
          v-for="item in detailItems"
          :key="item.field"
          class="jst-detail__row"
          :class="{ 'is-empty': item.value === '-' }"
        >
          <span class="jst-detail__label">{{ $t(`page.orderJst.${item.field}`) }}</span>
          <span class="jst-detail__value" :title="item.value">{{ item.value }}</span>
          <ElTooltip :content="$t('page.orderJst.copyValue')" placement="top" :show-after="300">
            <button
              class="jst-detail__copy"
              type="button"
              :disabled="item.value === '-'"
              :aria-label="$t('page.orderJst.copyValue')"
              @click="copyValue(item.value)"
            >
              <Icon icon="ri:file-copy-line" width="15" />
            </button>
          </ElTooltip>
        </div>
      </div>
      <template #footer>
        <ElButton @click="detailVisible = false">{{ $t('page.orderJst.close') }}</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCard,
    ElDatePicker,
    ElDialog,
    ElForm,
    ElFormItem,
    ElMessage,
    ElOption,
    ElPagination,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTooltip
  } from 'element-plus'
  import { Icon } from '@iconify/vue'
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
    { field: 'onlineOrderNo', type: 'text', minWidth: 210 },
    { field: 'shopName', type: 'text', minWidth: 150 },
    { field: 'orderTime', type: 'datetime', width: 165 },
    { field: 'status', type: 'text', width: 90 },
    { field: 'osn', type: 'text', width: 140 },
    { field: 'productCode', type: 'text', width: 150 },
    { field: 'productName', type: 'text', minWidth: 220 },
    { field: 'colorSpec', type: 'text', width: 150 },
    { field: 'quantity', type: 'number', width: 70, align: 'right' },
    { field: 'unitPrice', type: 'number', width: 100, align: 'right' },
    { field: 'productAmount', type: 'number', width: 100, align: 'right' },
    { field: 'subOrderNo', type: 'text', width: 130 }
  ]
  const columns = FIELDS

  /** 弹窗中展示的全部 33 个维度，顺序与聚水潭导出原表一致 */
  const DETAIL_FIELDS: FieldConfig[] = [
    { field: 'internalOrderNo', type: 'text' },
    { field: 'onlineOrderNo', type: 'text' },
    { field: 'shopCode', type: 'text' },
    { field: 'shopName', type: 'text' },
    { field: 'shopShortName', type: 'text' },
    { field: 'orderTime', type: 'datetime' },
    { field: 'buyerAccount', type: 'text' },
    { field: 'status', type: 'text' },
    { field: 'payableAmount', type: 'number' },
    { field: 'platformSite', type: 'text' },
    { field: 'paymentTime', type: 'datetime' },
    { field: 'paidAmount', type: 'number' },
    { field: 'deductionAmount', type: 'number' },
    { field: 'province', type: 'text' },
    { field: 'osn', type: 'text' },
    { field: 'shipTime', type: 'datetime' },
    { field: 'city', type: 'text' },
    { field: 'district', type: 'text' },
    { field: 'productCode', type: 'text' },
    { field: 'street', type: 'text' },
    { field: 'quantity', type: 'number' },
    { field: 'unitPrice', type: 'number' },
    { field: 'storeName', type: 'text' },
    { field: 'productAmount', type: 'number' },
    { field: 'subOrderNo', type: 'text' },
    { field: 'nationalCode', type: 'text' },
    { field: 'onlineSubOrderNo', type: 'text' },
    { field: 'supplier', type: 'text' },
    { field: 'originalOnlineOrderNo', type: 'text' },
    { field: 'brand', type: 'text' },
    { field: 'productName', type: 'text' },
    { field: 'colorSpec', type: 'text' },
    { field: 'originalPrice', type: 'number' }
  ]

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

  const detailVisible = ref(false)
  const detailRow = ref<JstOrderRow>()

  const detailItems = computed(() =>
    DETAIL_FIELDS.map((field) => ({
      field: field.field,
      value: detailRow.value
        ? displayValue(
            (detailRow.value as unknown as Record<string, unknown>)[field.field],
            field.type
          )
        : '-'
    }))
  )

  const openDetail = (row: JstOrderRow) => {
    detailRow.value = row
    detailVisible.value = true
  }

  const copyValue = async (value: string) => {
    if (!value || value === '-') return

    const copyByTextarea = () => {
      const textarea = document.createElement('textarea')
      textarea.value = value
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(textarea)
      return ok
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value)
      } else if (!copyByTextarea()) {
        throw new Error('copy failed')
      }
      ElMessage.success(t('page.orderJst.copied'))
    } catch {
      if (copyByTextarea()) {
        ElMessage.success(t('page.orderJst.copied'))
      } else {
        ElMessage.error(t('page.orderJst.copyFailed'))
      }
    }
  }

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

  .jst-detail {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2px 20px;
    max-height: 62vh;
    overflow-y: auto;
    padding-right: 4px;
  }

  .jst-detail__row {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: 6px 8px;
    font-size: 13px;
    border-radius: 6px;

    &:hover {
      background: var(--el-fill-color-lighter);

      .jst-detail__copy {
        opacity: 1;
      }
    }
  }

  .jst-detail__label {
    flex: 0 0 108px;
    color: var(--el-text-color-secondary);
  }

  .jst-detail__value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--el-text-color-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .jst-detail__row.is-empty .jst-detail__value {
    color: var(--el-text-color-placeholder);
  }

  .jst-detail__copy {
    display: inline-grid;
    flex: 0 0 24px;
    place-items: center;
    width: 24px;
    height: 24px;
    padding: 0;
    color: var(--el-text-color-secondary);
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: 6px;
    opacity: 0;
    transition: opacity 0.15s ease;

    &:hover {
      color: var(--el-color-primary);
      background: var(--el-fill-color);
    }

    &:disabled {
      cursor: default;
      opacity: 0 !important;
    }
  }

  @media (max-width: 720px) {
    .jst-detail {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
