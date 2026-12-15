<!-- 库存管理 / 补货商品列表：多个补货单的商品同页展示 -->
<template>
  <div class="replenish-item-page art-full-height">
    <SupplierPickerDialog
      v-model:visible="supplierPickerVisible"
      :model-value="searchForm.supplier"
      :options="supplierOptions"
      @update:model-value="onSupplierChange"
    />

    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.replenishItem.orderNo')">
          <ElInput
            v-model="searchForm.orderNo"
            clearable
            :placeholder="$t('page.replenishItem.orderNoPlaceholder')"
            style="width: 170px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.itemOsn')">
          <BatchSearchInput
            v-model="searchForm.osn"
            :title="$t('page.replenishOrder.itemOsn')"
            :placeholder="$t('page.replenishItem.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.itemMsn')">
          <BatchSearchInput
            v-model="searchForm.msn"
            :title="$t('page.replenishOrder.itemMsn')"
            :placeholder="$t('page.replenishItem.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.colBarcode')">
          <BatchSearchInput
            v-model="searchForm.barcode"
            :title="$t('page.replenishOrder.colBarcode')"
            :placeholder="$t('page.replenishItem.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishItem.category')">
          <ElSelect
            v-model="searchForm.category"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.replenishItem.categoryPlaceholder')"
            style="width: 190px"
          >
            <ElOption v-for="c in categoryOptions" :key="c" :label="c" :value="c" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishItem.supplier')">
          <div class="supplier-filter-trigger" @click="supplierPickerVisible = true">
            <ElInput
              :model-value="supplierFilterText"
              readonly
              :placeholder="$t('page.replenishItem.supplierPlaceholder')"
              style="width: 190px"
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
        <ElFormItem :label="$t('page.replenishItem.status')">
          <ElSelect
            v-model="searchForm.status"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            :placeholder="$t('page.replenishOrder.statusPlaceholder')"
            style="width: 190px"
          >
            <ElOption
              v-for="option in statusOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishItem.creator')">
          <ElInput
            v-model="searchForm.createdBy"
            clearable
            :placeholder="$t('page.replenishItem.creatorPlaceholder')"
            style="width: 150px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishItem.dateRange')">
          <ElDatePicker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            unlink-panels
            :start-placeholder="$t('page.replenishOrder.startDate')"
            :end-placeholder="$t('page.replenishOrder.endDate')"
            style="width: 240px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishItem.keyword')">
          <ElInput
            v-model="searchForm.keyword"
            clearable
            :placeholder="$t('page.replenishItem.keywordPlaceholder')"
            style="width: 200px"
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
    </ElCard>

    <ElAlert :title="$t('page.replenishItem.hint')" type="info" :closable="false" />

    <div class="summary-row">
      <div class="summary-item">
        <div class="summary-value">{{ summary.orderCount }}</div>
        <div class="summary-label">{{ $t('page.replenishItem.orderCount') }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">{{ summary.itemCount }}</div>
        <div class="summary-label">{{ $t('page.replenishItem.itemCount') }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">{{ formatInt(summary.totalQty) }}</div>
        <div class="summary-label">{{ $t('page.replenishItem.totalQty') }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">¥{{ formatMoney(summary.totalAmount) }}</div>
        <div class="summary-label">{{ $t('page.replenishItem.totalAmount') }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">{{ formatInt(summary.suggestQty) }}</div>
        <div class="summary-label">{{ $t('page.replenishItem.suggestQty') }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">{{ formatDecimal(summary.avgSellableDaysAfterReplenish) }}</div>
        <div class="summary-label">{{ $t('page.replenishItem.avgDays') }}</div>
      </div>
    </div>

    <ElCard class="table-card" shadow="never">
      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="loadData"
      >
        <template #left>
          <ElButton
            v-if="canExport"
            type="primary"
            plain
            :loading="exporting"
            @click="exportItems"
          >
            {{ $t('page.replenishItem.export') }}
          </ElButton>
        </template>
      </ArtTableHeader>
      <ElTable v-loading="loading" :data="rows" border stripe row-key="id" max-height="560">
        <ElTableColumn :label="$t('page.replenishItem.orderNo')" width="160" fixed="left">
          <template #default="{ row }">
            <ElLink type="primary" :underline="false" @click="goOrder(row)">
              {{ row.orderNo }}
            </ElLink>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemStatus')" width="110" align="center">
          <template #default="{ row }">
            <ElTag :type="statusTagType(row.orderStatus)" effect="light">
              {{ statusLabel(row.orderStatus) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemMsn')" width="130" show-overflow-tooltip>
          <template #default="{ row }">{{ row.msn }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemOsn')" width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.osn || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.colColor')" width="90">
          <template #default="{ row }">{{ row.color || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.colSize')" width="78">
          <template #default="{ row }">{{ row.size || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.replenishOrder.colBarcode')"
          width="150"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.barcode || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.replenishOrder.itemName')"
          min-width="220"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.productName || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.replenishOrder.warehouse')"
          width="120"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.warehouseName || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemStock')" width="90" align="right">
          <template #default="{ row }">{{ formatInt(row.totalStock) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemSuggest')" width="100" align="right">
          <template #default="{ row }">{{ formatInt(row.suggestQty) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemQty')" width="100" align="right">
          <template #default="{ row }"
            ><strong>{{ formatInt(row.qty) }}</strong></template
          >
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemCost')" width="100" align="right">
          <template #default="{ row }">{{
            row.costPrice == null ? '-' : `¥${formatMoney(row.costPrice)}`
          }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemAmount')" width="120" align="right">
          <template #default="{ row }">¥{{ formatMoney(row.amount) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemDays')" width="100" align="right">
          <template #default="{ row }">{{ formatDecimal(row.sellableDays) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemDaysAfter')" width="130" align="right">
          <template #default="{ row }">{{
            formatDecimal(row.sellableDaysAfterReplenish)
          }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.replenishItem.itemRemark')"
          min-width="160"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.remark || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.auditStatus')" width="110" align="center">
          <template #default="{ row }">
            <ElTag :type="auditTagType(row.auditStatus)" effect="light">
              {{ auditLabel(row.auditStatus) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishItem.arrivalStatus')" width="120" align="center">
          <template #default="{ row }">
            <ElTag :type="arrivalTagType(row.arrivalStatus)" effect="light">
              {{ arrivalLabel(row.arrivalStatus) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishItem.arrivalQty')" width="100" align="right">
          <template #default="{ row }">{{ formatInt(row.arrivalQty) }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="canEditItem"
          :label="$t('page.replenishOrder.actions')"
          width="180"
          fixed="right"
        >
          <template #default="{ row }">
            <ElButton link type="primary" @click="openRemark(row)">
              {{ $t('page.replenishItem.editRemark') }}
            </ElButton>
            <ElButton v-if="canSetArrival(row)" link type="primary" @click="openArrival(row)">
              {{ $t('page.replenishItem.editArrival') }}
            </ElButton>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.creator')" width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ row.createdByName || row.createdBy || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.createTime')" width="170">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </ElTableColumn>
        <template #empty>
          <ElEmpty :description="$t('page.replenishItem.empty')" :image-size="100" />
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
    </ElCard>

    <!-- 修改补货备注 -->
    <ElDialog
      v-model="remarkVisible"
      :title="$t('page.replenishItem.remarkDialogTitle')"
      width="460px"
      destroy-on-close
    >
      <div class="dialog-target">{{ remarkTarget }}</div>
      <ElInput
        v-model="remarkForm.remark"
        type="textarea"
        :rows="4"
        maxlength="255"
        show-word-limit
        :placeholder="$t('page.replenishOrder.remarkPlaceholder')"
      />
      <template #footer>
        <ElButton @click="remarkVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="remarkSaving" @click="saveRemark">
          {{ $t('page.common.confirm') }}
        </ElButton>
      </template>
    </ElDialog>

    <!-- 修改到货信息：状态以用户选择为准，不按到货数量推导 -->
    <ElDialog
      v-model="arrivalVisible"
      :title="$t('page.replenishItem.arrivalDialogTitle')"
      width="480px"
      destroy-on-close
    >
      <ElAlert
        :title="$t('page.replenishItem.arrivalHint')"
        type="info"
        :closable="false"
        class="dialog-alert"
      />
      <div class="dialog-target">{{ arrivalTarget }}</div>
      <ElForm label-width="96px">
        <ElFormItem :label="$t('page.replenishItem.replenishQty')">
          <span>{{ formatInt(arrivalForm.qty) }}</span>
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishItem.arrivalStatus')" required>
          <ElSelect v-model="arrivalForm.arrivalStatus" style="width: 100%">
            <ElOption
              v-for="option in arrivalOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishItem.arrivalQty')">
          <ElInputNumber
            v-model="arrivalForm.arrivalQty"
            :min="0"
            :max="99999"
            :precision="0"
            style="width: 100%"
          />
        </ElFormItem>
        <ElFormItem
          v-if="arrivalForm.arrivalStatus === 'CANCELLED'"
          :label="$t('page.replenishItem.arrivalReason')"
          required
        >
          <ElInput
            v-model="arrivalForm.arrivalReason"
            type="textarea"
            :rows="3"
            maxlength="255"
            show-word-limit
            :placeholder="$t('page.replenishItem.arrivalReasonPlaceholder')"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="arrivalVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="arrivalSaving" @click="saveArrival">
          {{ $t('page.common.confirm') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useI18n } from 'vue-i18n'
  import {
    ElAlert,
    ElButton,
    ElCard,
    ElDatePicker,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElIcon,
    ElInput,
    ElInputNumber,
    ElLink,
    ElMessage,
    ElOption,
    ElPagination,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { CircleClose } from '@element-plus/icons-vue'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import SupplierPickerDialog from '@/components/business/supplier-picker-dialog.vue'
  import type { ProductSupplierOption } from '@/api/product'
  import {
    exportReplenishItems,
    getReplenishItemFilters,
    pageReplenishItems,
    updateReplenishItemArrival,
    updateReplenishItemRemark,
    type ReplenishArrivalStatus,
    type ReplenishItemParams,
    type ReplenishItemRow,
    type ReplenishOrderSummary,
    type ReplenishStatus
  } from '@/api/replenish'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useUserStore } from '@/store/modules/user'

  defineOptions({ name: 'InventoryReplenishItem' })

  const { t } = useI18n()
  const router = useRouter()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('inventory:replenish-items:export'))

  const rows = ref<ReplenishItemRow[]>([])
  const loading = ref(false)
  const exporting = ref(false)
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const dateRange = ref<[string, string] | null>(null)
  const categoryOptions = ref<string[]>([])
  const supplierOptions = ref<ProductSupplierOption[]>([])
  const supplierPickerVisible = ref(false)
  const summary = ref<ReplenishOrderSummary>({
    orderCount: 0,
    itemCount: 0,
    totalQty: 0,
    totalAmount: 0,
    suggestQty: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
    avgSellableDaysAfterReplenish: 0,
    toFirstCount: 0,
    toFinalCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    pendingRepayCount: 0
  })

  const searchForm = reactive({
    orderNo: '',
    osn: [] as string[],
    msn: [] as string[],
    barcode: [] as string[],
    category: [] as string[],
    supplier: [] as string[],
    keyword: '',
    createdBy: '',
    status: [] as ReplenishStatus[]
  })

  /** 供应商选择框的回显文案 */
  const supplierFilterText = computed(() => searchForm.supplier.join('、'))

  const statusOptions = computed(() => [
    { value: 'DRAFT' as ReplenishStatus, label: t('page.replenishOrder.statusDraft') },
    {
      value: 'PENDING_FIRST' as ReplenishStatus,
      label: t('page.replenishOrder.statusPendingFirst')
    },
    {
      value: 'PENDING_FINAL' as ReplenishStatus,
      label: t('page.replenishOrder.statusPendingFinal')
    },
    { value: 'APPROVED' as ReplenishStatus, label: t('page.replenishOrder.statusApproved') },
    { value: 'REJECTED' as ReplenishStatus, label: t('page.replenishOrder.statusRejected') },
    { value: 'CANCELLED' as ReplenishStatus, label: t('page.replenishOrder.statusCancelled') }
  ])

  const statusLabel = (status: string) =>
    statusOptions.value.find((item) => item.value === status)?.label ??
    t('page.replenishOrder.statusUnknown')
  const statusTagType = (status: string) => {
    if (status === 'APPROVED') return 'success'
    if (status === 'REJECTED') return 'danger'
    if (status === 'PENDING_FIRST' || status === 'PENDING_FINAL') return 'warning'
    return 'info'
  }

  const formatInt = (value?: number | null) =>
    value == null ? '-' : Number(value).toLocaleString('zh-CN')
  const formatMoney = (value?: number | null) =>
    value == null
      ? '-'
      : Number(value).toLocaleString('zh-CN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })
  const formatDecimal = (value?: number | null) => (value == null ? '-' : Number(value).toFixed(2))
  const formatDateTime = (value?: string | null) =>
    value ? value.replace('T', ' ').slice(0, 19) : '-'

  const buildFilterParams = () => ({
    orderNo: searchForm.orderNo.trim() || undefined,
    osn: searchForm.osn.length ? searchForm.osn : undefined,
    msn: searchForm.msn.length ? searchForm.msn : undefined,
    barcode: searchForm.barcode.length ? searchForm.barcode : undefined,
    category: searchForm.category.length ? searchForm.category : undefined,
    supplier: searchForm.supplier.length ? searchForm.supplier : undefined,
    keyword: searchForm.keyword.trim() || undefined,
    createdBy: searchForm.createdBy.trim() || undefined,
    status: searchForm.status,
    startDate: dateRange.value?.[0],
    endDate: dateRange.value?.[1]
  })

  const exportItems = async () => {
    if (!total.value) {
      ElMessage.warning(t('page.replenishItem.exportEmpty'))
      return
    }
    exporting.value = true
    try {
      const blob = await exportReplenishItems(buildFilterParams())
      const d = new Date()
      const p = (n: number) => String(n).padStart(2, '0')
      const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `补货商品_${stamp}.xlsx`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      ElMessage.success(t('page.replenishItem.exportSuccess'))
    } catch {
      // 拦截器已提示
    } finally {
      exporting.value = false
    }
  }

  const loadData = async () => {
    loading.value = true
    try {
      const params: ReplenishItemParams = {
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        ...buildFilterParams()
      }
      const page = await pageReplenishItems(params)
      rows.value = page.records
      total.value = page.total
      summary.value = page.summary
    } finally {
      loading.value = false
    }
  }

  /** 三级类目 / 供应商选项：与商品列表同源，本页无需商品列表权限 */
  const loadFilterOptions = async () => {
    try {
      const options = await getReplenishItemFilters()
      categoryOptions.value = options?.categories || []
      supplierOptions.value = options?.suppliers || []
    } catch {
      categoryOptions.value = []
      supplierOptions.value = []
    }
  }

  const onSupplierChange = (names: string[]) => {
    searchForm.supplier = names
    onSearch()
  }

  const clearSupplierFilter = () => {
    searchForm.supplier = []
    onSearch()
  }

  const onSearch = () => {
    pageNum.value = 1
    loadData()
  }

  const onReset = () => {
    searchForm.orderNo = ''
    searchForm.osn = []
    searchForm.msn = []
    searchForm.barcode = []
    searchForm.category = []
    searchForm.supplier = []
    searchForm.keyword = ''
    searchForm.createdBy = ''
    searchForm.status = []
    dateRange.value = null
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

  const goOrder = (row: ReplenishItemRow) => {
    router.push(`/inventory/replenish-order/${row.orderId}`)
  }

  // ====================== 补货备注 / 到货信息 ======================

  const userStore = useUserStore()
  const canEditItem = computed(() => {
    const permissions = userStore.info.permissions || []
    return (
      permissions.includes('inventory:replenish-items:edit') ||
      permissions.includes('inventory:replenish:edit')
    )
  })

  const arrivalAllOptions = computed<{ value: ReplenishArrivalStatus; label: string }[]>(() => [
    { value: 'PENDING_AUDIT', label: t('page.replenishItem.arrivalPendingAudit') },
    { value: 'REJECTED', label: t('page.replenishItem.arrivalRejected') },
    { value: 'REPLENISHING', label: t('page.replenishItem.arrivalReplenishing') },
    { value: 'PARTIAL', label: t('page.replenishItem.arrivalPartial') },
    { value: 'FULL', label: t('page.replenishItem.arrivalFull') },
    { value: 'CANCELLED', label: t('page.replenishItem.arrivalCancelled') }
  ])

  /** 可选到货状态：不能改回「待审核」（未维护过的条码展示仍是待审核） */
  const arrivalOptions = computed(() =>
    arrivalAllOptions.value.filter((item) => item.value !== 'PENDING_AUDIT')
  )

  const arrivalLabel = (status?: string) =>
    arrivalAllOptions.value.find((item) => item.value === status)?.label ??
    t('page.replenishItem.arrivalPendingAudit')

  const arrivalTagType = (status?: string) => {
    if (status === 'FULL') return 'success'
    if (status === 'REPLENISHING') return 'primary'
    if (status === 'PARTIAL') return 'warning'
    if (status === 'REJECTED' || status === 'CANCELLED') return 'danger'
    return 'info'
  }

  const rowTarget = (row: ReplenishItemRow) =>
    [row.msn, row.color, row.size, row.barcode].filter(Boolean).join(' / ')

  const remarkVisible = ref(false)
  const remarkSaving = ref(false)
  const remarkTarget = ref('')
  const remarkForm = reactive({ id: 0, remark: '' })

  const openRemark = (row: ReplenishItemRow) => {
    remarkForm.id = row.id
    remarkForm.remark = row.remark || ''
    remarkTarget.value = rowTarget(row)
    remarkVisible.value = true
  }

  const saveRemark = async () => {
    remarkSaving.value = true
    try {
      await updateReplenishItemRemark(remarkForm.id, remarkForm.remark)
      ElMessage.success(t('page.replenishItem.remarkSaved'))
      remarkVisible.value = false
      await loadData()
    } finally {
      remarkSaving.value = false
    }
  }

  const arrivalVisible = ref(false)
  const arrivalSaving = ref(false)
  const arrivalTarget = ref('')
  const arrivalForm = reactive({
    id: 0,
    qty: 0,
    arrivalStatus: 'PENDING_AUDIT' as ReplenishArrivalStatus,
    arrivalQty: 0,
    arrivalReason: ''
  })

  /** 只有终审通过的条码才能维护到货信息，仍在待审核的条码不允许设置 */
  const canSetArrival = (row: ReplenishItemRow) => row.auditStatus === 'APPROVED'

  const auditLabel = (status?: string) => {
    switch (status) {
      case 'PENDING_FINAL':
        return t('page.replenishOrder.auditPendingFinal')
      case 'APPROVED':
        return t('page.replenishOrder.auditApproved')
      case 'REJECTED':
        return t('page.replenishOrder.auditRejected')
      default:
        return t('page.replenishOrder.auditPendingFirst')
    }
  }

  const auditTagType = (status?: string) => {
    if (status === 'APPROVED') return 'success'
    if (status === 'REJECTED') return 'danger'
    if (status === 'PENDING_FINAL') return 'warning'
    return 'info'
  }

  const openArrival = (row: ReplenishItemRow) => {
    if (!canSetArrival(row)) {
      ElMessage.warning(t('page.replenishOrder.arrivalNeedApproved'))
      return
    }
    arrivalForm.id = row.id
    arrivalForm.qty = row.qty
    // 「待审核」不可选：未维护过的条码打开时默认落到「补货中」
    arrivalForm.arrivalStatus = (
      row.arrivalStatus && row.arrivalStatus !== 'PENDING_AUDIT'
        ? row.arrivalStatus
        : 'REPLENISHING'
    ) as ReplenishArrivalStatus
    // 到货数量默认取补货数量
    arrivalForm.arrivalQty = row.qty
    arrivalForm.arrivalReason = row.arrivalReason || ''
    arrivalTarget.value = rowTarget(row)
    arrivalVisible.value = true
  }

  const saveArrival = async () => {
    if (arrivalForm.arrivalStatus === 'CANCELLED' && !arrivalForm.arrivalReason.trim()) {
      ElMessage.warning(t('page.replenishItem.arrivalReasonRequired'))
      return
    }
    arrivalSaving.value = true
    try {
      await updateReplenishItemArrival(arrivalForm.id, {
        arrivalStatus: arrivalForm.arrivalStatus,
        arrivalQty: arrivalForm.arrivalQty || 0,
        arrivalReason: arrivalForm.arrivalReason.trim()
      })
      ElMessage.success(t('page.replenishItem.arrivalSaved'))
      arrivalVisible.value = false
      await loadData()
    } finally {
      arrivalSaving.value = false
    }
  }

  onMounted(() => {
    void loadFilterOptions()
    void loadData()
  })
</script>

<style scoped lang="scss">
  .replenish-item-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .search-card :deep(.el-form-item) {
    margin-bottom: 8px;
  }

  .supplier-filter-trigger {
    cursor: pointer;

    :deep(.el-input__inner) {
      cursor: pointer;
    }
  }

  .supplier-filter-clear {
    color: var(--el-text-color-placeholder);
    cursor: pointer;

    &:hover {
      color: var(--el-color-primary);
    }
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

  .dialog-target {
    margin-bottom: 10px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    word-break: break-all;
  }

  .dialog-alert {
    margin-bottom: 10px;
  }
</style>
