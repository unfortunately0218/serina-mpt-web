<!-- 库存管理 / 补货单列表：任何登录用户可创建，单据经初审、到款审批、终审三级流转 -->
<template>
  <div class="replenish-page art-full-height">
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.replenishOrder.scope')">
          <ElRadioGroup v-model="searchForm.scope" @change="onSearch">
            <ElRadioButton value="ALL">{{ $t('page.replenishOrder.scopeAll') }}</ElRadioButton>
            <ElRadioButton value="MINE">{{ $t('page.replenishOrder.scopeMine') }}</ElRadioButton>
            <ElRadioButton value="TODO">{{ $t('page.replenishOrder.scopeTodo') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.status')">
          <ElSelect
            v-model="searchForm.status"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            :placeholder="$t('page.replenishOrder.statusPlaceholder')"
            style="width: 200px"
          >
            <ElOption
              v-for="option in statusOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.keyword')">
          <ElInput
            v-model="searchForm.keyword"
            clearable
            :placeholder="$t('page.replenishOrder.keywordPlaceholder')"
            style="width: 240px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.creator')">
          <ElInput
            v-model="searchForm.createdBy"
            clearable
            :placeholder="$t('page.replenishOrder.creatorPlaceholder')"
            style="width: 170px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.dateRange')">
          <ElDatePicker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            unlink-panels
            :start-placeholder="$t('page.replenishOrder.startDate')"
            :end-placeholder="$t('page.replenishOrder.endDate')"
            style="width: 260px"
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

    <div class="summary-row">
      <div class="summary-item">
        <div class="summary-value">{{ summary.orderCount }}</div>
        <div class="summary-label">{{ $t('page.replenishOrder.summaryOrderCount') }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">{{ summary.itemCount }}</div>
        <div class="summary-label">{{ $t('page.replenishOrder.summaryItemCount') }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">{{ formatInt(summary.totalQty) }}</div>
        <div class="summary-label">{{ $t('page.replenishOrder.summaryQty') }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">¥{{ formatMoney(summary.totalAmount) }}</div>
        <div class="summary-label">{{ $t('page.replenishOrder.summaryAmount') }}</div>
      </div>
      <div class="summary-item is-warn">
        <div class="summary-value">{{ summary.toFirstCount }}</div>
        <div class="summary-label">{{ $t('page.replenishOrder.summaryToFirst') }}</div>
      </div>
      <div class="summary-item is-warn">
        <div class="summary-value">{{ summary.toFinalCount }}</div>
        <div class="summary-label">{{ $t('page.replenishOrder.summaryToFinal') }}</div>
      </div>
      <div class="summary-item is-pending">
        <div class="summary-value">{{ summary.pendingRepayCount }}</div>
        <div class="summary-label">{{ $t('page.replenishOrder.summaryPendingRepay') }}</div>
      </div>
    </div>

    <ElCard class="table-card" shadow="never">
      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="loadData"
      >
        <template #left>
          <ElSpace>
            <ElButton v-if="canCreate" type="primary" @click="openCreate">
              {{ $t('page.replenishOrder.create') }}
            </ElButton>
            <ElButton v-if="canConfig" plain @click="openConfig">
              {{ $t('page.replenishOrder.configTitle') }}
            </ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <ElTable v-loading="loading" :data="rows" border stripe row-key="id">
        <ElTableColumn
          prop="orderNo"
          :label="$t('page.replenishOrder.orderNo')"
          width="160"
          fixed="left"
        >
          <template #default="{ row }">
            <ElLink type="primary" :underline="false" @click="goDetail(row)">
              {{ row.orderNo }}
            </ElLink>
          </template>
        </ElTableColumn>
        <ElTableColumn
          prop="title"
          :label="$t('page.replenishOrder.orderTitle')"
          min-width="200"
          show-overflow-tooltip
        />
        <ElTableColumn :label="$t('page.replenishOrder.status')" width="110" align="center">
          <template #default="{ row }">
            <ElTag :type="statusTagType(row.status)" effect="light">
              {{ statusLabel(row.status) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn
          prop="warehouseName"
          :label="$t('page.replenishOrder.warehouse')"
          width="130"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="itemCount"
          :label="$t('page.replenishOrder.itemCount')"
          width="90"
          align="right"
        />
        <ElTableColumn
          prop="totalQty"
          :label="$t('page.replenishOrder.totalQty')"
          width="100"
          align="right"
        >
          <template #default="{ row }">{{ formatInt(row.totalQty) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.totalAmount')" width="130" align="right">
          <template #default="{ row }">¥{{ formatMoney(row.totalAmount) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.repayStatus')" width="110" align="center">
          <template #default="{ row }">
            <ElTag :type="repayTagType(row.repayStatus)" effect="plain">
              {{ repayLabel(row.repayStatus) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn
          prop="firstApproverName"
          :label="$t('page.replenishOrder.firstApprover')"
          width="110"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="finalApproverName"
          :label="$t('page.replenishOrder.finalApprover')"
          width="110"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="createdByName"
          :label="$t('page.replenishOrder.creator')"
          width="100"
          show-overflow-tooltip
        />
        <ElTableColumn :label="$t('page.replenishOrder.createTime')" width="170">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.actions')" width="230" fixed="right">
          <template #default="{ row }">
            <ElSpace>
              <ElLink type="primary" :underline="false" @click="goDetail(row)">
                {{ $t('page.replenishOrder.detail') }}
              </ElLink>
              <ElLink
                v-if="row.status === 'REJECTED'"
                type="primary"
                :underline="false"
                @click="onSubmit(row)"
              >
                {{ $t('page.replenishOrder.submit') }}
              </ElLink>
              <ElLink
                v-if="row.status !== 'APPROVED' && row.status !== 'CANCELLED'"
                type="warning"
                :underline="false"
                @click="onCancel(row)"
              >
                {{ $t('page.replenishOrder.cancel') }}
              </ElLink>
              <ElLink
                v-if="['DRAFT', 'REJECTED', 'CANCELLED'].includes(row.status)"
                type="danger"
                :underline="false"
                @click="onDelete(row)"
              >
                {{ $t('page.replenishOrder.delete') }}
              </ElLink>
            </ElSpace>
          </template>
        </ElTableColumn>
        <template #empty>
          <ElEmpty :description="$t('page.replenishOrder.empty')" :image-size="110" />
        </template>
      </ElTable>

      <div class="pager">
        <ElPagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          :page-size="pageSize"
          :current-page="pageNum"
          :page-sizes="[10, 20, 50, 100]"
          @size-change="onSizeChange"
          @current-change="onCurrentChange"
        />
      </div>
    </ElCard>

    <!-- 新建补货单：逐款逐条码填写数量 -->
    <ReplenishCreateDialog v-model:visible="createVisible" @created="onCreated" />

    <!-- 默认审批人配置 -->
    <ElDialog
      v-model="configState.visible"
      :title="$t('page.replenishOrder.configTitle')"
      width="520px"
      destroy-on-close
    >
      <ElAlert
        :title="$t('page.replenishOrder.configHint')"
        type="info"
        :closable="false"
        class="mb-3"
      />
      <ElForm :model="configState.form" label-width="110px">
        <ElFormItem :label="$t('page.replenishOrder.firstApprover')">
          <ElSelect v-model="configState.form.firstApprover" filterable style="width: 100%">
            <ElOption
              v-for="user in approvers"
              :key="user.username"
              :label="`${user.nickname}（${user.username}）`"
              :value="user.username"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.finalApprover')">
          <ElSelect v-model="configState.form.finalApprover" filterable style="width: 100%">
            <ElOption
              v-for="user in approvers"
              :key="user.username"
              :label="`${user.nickname}（${user.username}）`"
              :value="user.username"
            />
          </ElSelect>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="configState.visible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="configState.saving" @click="saveConfig">
          {{ $t('page.common.save') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useI18n } from 'vue-i18n'
  import ReplenishCreateDialog from './create-dialog.vue'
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
    ElMessageBox,
    ElOption,
    ElPagination,
    ElRadioButton,
    ElRadioGroup,
    ElSelect,
    ElSpace,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import {
    cancelReplenishOrder,
    deleteReplenishOrder,
    getReplenishApproverConfig,
    getReplenishApprovers,
    pageReplenishOrders,
    saveReplenishApproverConfig,
    submitReplenishOrder,
    type ReplenishOrderParams,
    type ReplenishOrderRow,
    type ReplenishOrderSummary,
    type ReplenishStatus,
    type ReplenishApproverOption
  } from '@/api/replenish'
  import { usePermission } from '@/hooks/core/usePermission'

  defineOptions({ name: 'InventoryReplenishOrder' })

  const { t } = useI18n()
  const router = useRouter()
  const { hasPermission } = usePermission()
  const canCreate = computed(() => hasPermission('inventory:replenish:create'))
  const canConfig = computed(() => hasPermission('inventory:replenish:config'))

  const rows = ref<ReplenishOrderRow[]>([])
  const loading = ref(false)
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const dateRange = ref<[string, string] | null>(null)
  const approvers = ref<ReplenishApproverOption[]>([])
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
    scope: 'ALL' as 'ALL' | 'MINE' | 'TODO',
    status: [] as ReplenishStatus[],
    keyword: '',
    createdBy: ''
  })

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
    switch (status) {
      case 'DRAFT':
        return 'info'
      case 'PENDING_FIRST':
      case 'PENDING_FINAL':
        return 'warning'
      case 'APPROVED':
        return 'success'
      case 'REJECTED':
        return 'danger'
      default:
        return 'info'
    }
  }

  const repayLabel = (status: string) => {
    if (status === 'PAID') return t('page.replenishOrder.repayPaid')
    if (status === 'PENDING') return t('page.replenishOrder.repayPending')
    return t('page.replenishOrder.repayNone')
  }

  const repayTagType = (status: string) => {
    if (status === 'PAID') return 'success'
    if (status === 'PENDING') return 'warning'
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

  const formatDateTime = (value?: string | null) =>
    value ? value.replace('T', ' ').slice(0, 19) : '-'

  const loadData = async () => {
    loading.value = true
    try {
      const params: ReplenishOrderParams = {
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        scope: searchForm.scope,
        status: searchForm.status,
        keyword: searchForm.keyword.trim() || undefined,
        createdBy: searchForm.createdBy.trim() || undefined,
        startDate: dateRange.value?.[0],
        endDate: dateRange.value?.[1]
      }
      const page = await pageReplenishOrders(params)
      rows.value = page.records
      total.value = page.total
      summary.value = page.summary
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadData()
  }

  const onReset = () => {
    searchForm.scope = 'ALL'
    searchForm.status = []
    searchForm.keyword = ''
    searchForm.createdBy = ''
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

  const goDetail = (row: ReplenishOrderRow) => {
    router.push(`/inventory/replenish-order/${row.id}`)
  }

  const onSubmit = async (row: ReplenishOrderRow) => {
    await ElMessageBox.confirm(
      t('page.replenishOrder.submitConfirm'),
      t('page.replenishOrder.submit'),
      {
        type: 'warning'
      }
    )
    await submitReplenishOrder(row.id)
    ElMessage.success(t('page.replenishOrder.submitSuccess'))
    loadData()
  }

  const onCancel = async (row: ReplenishOrderRow) => {
    const result = await ElMessageBox.prompt(
      t('page.replenishOrder.cancelConfirm'),
      t('page.replenishOrder.cancel'),
      {
        type: 'warning',
        inputPlaceholder: t('page.replenishOrder.cancelReasonPlaceholder'),
        inputValue: ''
      }
    ).catch(() => null)
    if (!result) return
    await cancelReplenishOrder(row.id, result.value || undefined)
    ElMessage.success(t('page.replenishOrder.cancelSuccess'))
    loadData()
  }

  const onDelete = async (row: ReplenishOrderRow) => {
    await ElMessageBox.confirm(
      t('page.replenishOrder.deleteConfirm'),
      t('page.replenishOrder.delete'),
      {
        type: 'warning'
      }
    )
    await deleteReplenishOrder(row.id)
    ElMessage.success(t('page.replenishOrder.deleteSuccess'))
    loadData()
  }

  // ---------------------------------------------------------------- 新建

  const createVisible = ref(false)

  const openCreate = () => {
    createVisible.value = true
  }

  const onCreated = async (id: number) => {
    await loadData()
    if (id) router.push(`/inventory/replenish-order/${id}`)
  }

  // ---------------------------------------------------------------- 默认审批人

  const configState = reactive({
    visible: false,
    saving: false,
    loaded: null as { firstApprover: string; finalApprover: string } | null,
    form: {
      firstApprover: '',
      finalApprover: ''
    }
  })

  const openConfig = () => {
    configState.visible = true
    configState.form.firstApprover = configState.loaded?.firstApprover || ''
    configState.form.finalApprover = configState.loaded?.finalApprover || ''
  }

  const loadConfig = async () => {
    try {
      const config = await getReplenishApproverConfig()
      configState.loaded = config
      configState.form.firstApprover = config.firstApprover
      configState.form.finalApprover = config.finalApprover
    } catch {
      configState.loaded = null
    }
  }

  const saveConfig = async () => {
    configState.saving = true
    try {
      await saveReplenishApproverConfig({
        firstApprover: configState.form.firstApprover,
        firstApproverName: '',
        finalApprover: configState.form.finalApprover,
        finalApproverName: ''
      })
      ElMessage.success(t('page.replenishOrder.configSaved'))
      configState.visible = false
      await loadConfig()
    } finally {
      configState.saving = false
    }
  }

  onMounted(async () => {
    await Promise.all([
      loadData(),
      getReplenishApprovers()
        .then((items) => (approvers.value = items))
        .catch(() => (approvers.value = [])),
      loadConfig()
    ])
  })
</script>

<style scoped lang="scss">
  .replenish-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .search-card :deep(.el-form-item) {
    margin-bottom: 8px;
  }

  .summary-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 12px;
  }

  .summary-item {
    padding: 12px 16px;
    border-radius: 8px;
    background: var(--el-bg-color-overlay);
    border: 1px solid var(--el-border-color-lighter);

    &.is-warn {
      border-color: var(--el-color-warning-light-5);
    }

    &.is-pending {
      border-color: var(--el-color-primary-light-5);
    }
  }

  .summary-value {
    font-size: 20px;
    font-weight: 600;
    color: var(--el-text-color-primary);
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

  .create-hint {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .mb-3 {
    margin-bottom: 12px;
  }
</style>
