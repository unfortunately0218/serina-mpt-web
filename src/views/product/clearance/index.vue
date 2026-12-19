<!-- 清仓计划列表：创建、指定审批人、提交、推进 -->
<template>
  <div class="clearance-page">
    <ElCard shadow="never" class="search-card">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.productClearance.planName')">
          <ElInput
            v-model="searchForm.keyword"
            clearable
            :placeholder="$t('page.productClearance.searchNamePlaceholder')"
            style="width: 220px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productClearance.status')">
          <ElSelect v-model="searchForm.status" clearable style="width: 140px" @change="onSearch">
            <ElOption
              v-for="item in statusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElCard shadow="never">
      <ArtTableHeader :loading="loading" layout="refresh,size,fullscreen" @refresh="onSearch">
        <template #left>
          <div class="toolbar">
            <ElButton
              v-if="hasPermission('product:clearance:create')"
              type="primary"
              @click="openCreate"
            >
              {{ $t('page.productClearance.createAction') }}
            </ElButton>
            <span class="toolbar__tip">{{ $t('page.productClearance.listTip') }}</span>
          </div>
        </template>
      </ArtTableHeader>

      <ElTable v-loading="loading" :data="rows" border stripe>
        <ElTableColumn :label="$t('page.productClearance.planName')" min-width="150">
          <template #default="{ row }">
            <ElButton link type="primary" @click="openDetail(row)">
              {{ row.name }}
            </ElButton>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.status')" min-width="80" align="center">
          <template #default="{ row }">
            <ElTag :type="statusTagType(row.status)" size="small" effect="light">
              {{ statusLabel(row.status) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.styleProgress')" min-width="120" align="center">
          <template #default="{ row }">
            <span class="progress-text">
              {{ $t('page.productClearance.progressValue', {
                done: row.approvedCount + row.rejectedCount,
                total: row.styleCount,
                approved: row.approvedCount,
                rejected: row.rejectedCount
              }) }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.stockQty')" min-width="80" align="right">
          <template #default="{ row }">
            <span class="stock-text">{{ row.stockQty ?? 0 }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.approvers')" min-width="110">
          <template #default="{ row }">
            <span v-if="row.approvers.length">
              {{ approverNames(row) }}
            </span>
            <span v-else>-</span>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="creator" :label="$t('page.productClearance.creator')" min-width="90" />
        <ElTableColumn prop="remark" :label="$t('page.productClearance.planRemark')" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.remark || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.createTime')" min-width="145">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.startTime')" min-width="145">
          <template #default="{ row }">{{ formatDateTime(row.startTime) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.common.action')" min-width="220" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" @click="openDetail(row)">
              {{ $t('page.productClearance.viewAction') }}
            </ElButton>
            <ElButton
              v-if="row.canEdit && hasPermission('product:clearance:edit')"
              link
              type="primary"
              @click="openEdit(row)"
            >
              {{ $t('page.common.edit') }}
            </ElButton>
            <ElButton
              v-if="row.canSubmit && hasPermission('product:clearance:edit')"
              link
              type="warning"
              @click="handleSubmit(row)"
            >
              {{ $t('page.productClearance.submitAction') }}
            </ElButton>
            <ElButton
              v-if="row.canWithdraw && hasPermission('product:clearance:withdraw')"
              link
              type="warning"
              @click="handleWithdraw(row)"
            >
              {{ $t('page.productClearance.withdrawAction') }}
            </ElButton>
            <ElButton
              v-if="row.canStart && hasPermission('product:clearance:start')"
              link
              type="success"
              @click="handleStart(row)"
            >
              {{ $t('page.productClearance.startAction') }}
            </ElButton>
            <ElButton
              v-if="row.canUnstart && hasPermission('product:clearance:start')"
              link
              type="warning"
              @click="handleUnstart(row)"
            >
              {{ $t('page.productClearance.unstartAction') }}
            </ElButton>
            <ElButton
              v-if="row.canDelete && hasPermission('product:clearance:delete')"
              link
              type="danger"
              @click="handleDelete(row)"
            >
              {{ $t('page.common.delete') }}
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
        :page-sizes="[20, 50, 100]"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </ElCard>

    <PlanDialog ref="planDialogRef" @success="loadList" />
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCard,
    ElForm,
    ElFormItem,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElPagination,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import {
    deleteClearancePlan,
    fetchClearancePlans,
    startClearancePlan,
    submitClearancePlan,
    unstartClearancePlan,
    withdrawClearancePlan,
    type ClearancePlan
  } from '@/api/clearance'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import PlanDialog from './modules/plan-dialog.vue'

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const router = useRouter()

  const loading = ref(false)
  const rows = ref<ClearancePlan[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const searchForm = reactive<{ keyword: string; status?: number }>({
    keyword: '',
    status: undefined
  })
  const planDialogRef = ref<InstanceType<typeof PlanDialog>>()

  const statusOptions = computed(() => [
    { value: 0, label: t('page.productClearance.statusDraft') },
    { value: 1, label: t('page.productClearance.statusApproving') },
    { value: 2, label: t('page.productClearance.statusReady') },
    { value: 3, label: t('page.productClearance.statusStarted') }
  ])

  const statusLabel = (status: number) =>
    statusOptions.value.find((item) => item.value === status)?.label ?? '-'

  const statusTagType = (status: number) => {
    const map: Record<number, string> = { 0: 'info', 1: 'warning', 2: 'primary', 3: 'success' }
    return (map[status] ?? 'info') as 'info' | 'warning' | 'primary' | 'success'
  }

  const formatDateTime = (value?: string | null) => (value ? value.replace('T', ' ').slice(0, 16) : '-')

  const approverNames = (plan: ClearancePlan) =>
    plan.approvers.map((item) => item.nickname || item.username).join('、')

  const loadList = async () => {
    loading.value = true
    try {
      const res = await fetchClearancePlans({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        keyword: searchForm.keyword.trim() || undefined,
        status: searchForm.status
      })
      rows.value = res.records || []
      total.value = res.total || 0
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    searchForm.keyword = ''
    searchForm.status = undefined
    onSearch()
  }

  const onPageChange = (page: number) => {
    pageNum.value = page
    loadList()
  }

  const onSizeChange = (size: number) => {
    pageSize.value = size
    pageNum.value = 1
    loadList()
  }

  const openCreate = () => {
    planDialogRef.value?.open()
  }

  const openEdit = (row: ClearancePlan) => {
    planDialogRef.value?.open(row)
  }

  const openDetail = (row: ClearancePlan) => {
    router.push({ name: 'ProductClearanceDetail', params: { id: row.id } })
  }

  const handleSubmit = async (row: ClearancePlan) => {
    try {
      await ElMessageBox.confirm(
        t('page.productClearance.submitConfirm'),
        t('page.productClearance.submitAction'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    await submitClearancePlan(row.id)
    ElMessage.success(t('page.productClearance.submitSuccess'))
    loadList()
  }

  const handleWithdraw = async (row: ClearancePlan) => {
    try {
      await ElMessageBox.confirm(
        t('page.productClearance.withdrawConfirm'),
        t('page.productClearance.withdrawAction'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    await withdrawClearancePlan(row.id)
    ElMessage.success(t('page.productClearance.withdrawSuccess'))
    loadList()
  }

  const handleStart = async (row: ClearancePlan) => {
    try {
      await ElMessageBox.confirm(
        t('page.productClearance.startConfirm'),
        t('page.productClearance.startAction'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    await startClearancePlan(row.id)
    ElMessage.success(t('page.productClearance.startSuccess'))
    loadList()
  }

  const handleUnstart = async (row: ClearancePlan) => {
    try {
      await ElMessageBox.confirm(
        t('page.productClearance.unstartConfirm'),
        t('page.productClearance.unstartAction'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    await unstartClearancePlan(row.id)
    ElMessage.success(t('page.productClearance.unstartSuccess'))
    loadList()
  }

  const handleDelete = async (row: ClearancePlan) => {
    try {
      await ElMessageBox.confirm(
        t('page.productClearance.deleteConfirm', { name: row.name }),
        t('page.common.delete'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    await deleteClearancePlan(row.id)
    ElMessage.success(t('page.productClearance.deleteSuccess'))
    if (rows.value.length === 1 && pageNum.value > 1) pageNum.value -= 1
    loadList()
  }

  loadList()

  let activatedOnce = false
  onActivated(() => {
    if (activatedOnce) loadList()
    else activatedOnce = true
  })
</script>

<style lang="scss" scoped>
  .clearance-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .toolbar {
    display: flex;
    align-items: center;
    gap: 12px;

    &__tip {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .progress-text {
    font-size: 12px;
  }

  .stock-text {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }

  .pager {
    margin-top: 14px;
    justify-content: flex-end;
  }
</style>
