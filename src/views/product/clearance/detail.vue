<!-- 清仓计划详情页：支持商品列表式筛选、审核状态筛选、图片压缩展示与款级批量审批 -->
<template>
  <div v-loading="loading" class="clearance-detail">
    <ElCard v-if="plan" shadow="never" class="plan-card">
      <div class="plan-head">
        <div class="plan-title">
          <span class="plan-name">{{ plan.name }}</span>
          <ElTag :type="statusTagType(plan.status)" effect="light">{{ statusLabel(plan.status) }}</ElTag>
          <span class="plan-tip">{{ planTip }}</span>
        </div>
        <div class="plan-actions">
          <ElButton
            v-if="plan.canSubmit && hasPermission('product:clearance:edit')"
            type="primary"
            :loading="acting"
            @click="handleSubmit"
          >
            {{ $t('page.productClearance.submitAction') }}
          </ElButton>
          <ElButton
            v-if="plan.canStart && hasPermission('product:clearance:start')"
            type="success"
            :loading="acting"
            @click="handleStart"
          >
            {{ $t('page.productClearance.startAction') }}
          </ElButton>
          <ElButton
            v-if="plan.canWithdraw && hasPermission('product:clearance:withdraw')"
            :loading="acting"
            @click="handleWithdraw"
          >
            {{ $t('page.productClearance.withdrawAction') }}
          </ElButton>
          <ElButton
            v-if="plan.canDelete && hasPermission('product:clearance:delete')"
            type="danger"
            plain
            :loading="acting"
            @click="handleDelete"
          >
            {{ $t('page.common.delete') }}
          </ElButton>
          <ElButton :loading="loading" @click="load">{{ $t('page.common.refresh') }}</ElButton>
        </div>
      </div>

      <div class="plan-meta">
        <div class="meta-item">
          <span class="meta-label">{{ $t('page.productClearance.creator') }}</span>
          <span class="meta-value">{{ plan.creator || '-' }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ $t('page.productClearance.approvers') }}</span>
          <span class="meta-value">
            {{ plan.approvers.length
              ? plan.approvers.map((item) => item.nickname || item.username).join('、')
              : '-' }}
          </span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ $t('page.productClearance.styleProgress') }}</span>
          <span class="meta-value">
            {{ $t('page.productClearance.progressValue', {
              done: plan.approvedCount + plan.rejectedCount,
              total: plan.styleCount,
              approved: plan.approvedCount,
              rejected: plan.rejectedCount
            }) }}
          </span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ $t('page.productClearance.submitTime') }}</span>
          <span class="meta-value">{{ formatDateTime(plan.submitTime) }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ $t('page.productClearance.startTime') }}</span>
          <span class="meta-value">{{ formatDateTime(plan.startTime) }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ $t('page.productClearance.planRemark') }}</span>
          <span class="meta-value">{{ plan.remark || '-' }}</span>
        </div>
      </div>
    </ElCard>

    <ElCard shadow="never" class="style-card">
      <div class="style-toolbar">
        <div class="style-toolbar__title">
          {{ $t('page.productClearance.styles') }}
          <span class="style-toolbar__count">
            {{ $t('page.productClearance.filteredCount', { shown: filteredStyles.length, total: styles.length }) }}
          </span>
        </div>
        <div v-if="canBatchApprove" class="style-toolbar__actions">
          <span v-if="selection.length" class="selection-count">
            {{ $t('page.productClearance.selectedStyles', { count: selection.length }) }}
          </span>
          <ElDropdown trigger="click" @command="openBatchApprove">
            <ElButton type="primary" :disabled="!selection.length">
              {{ $t('page.productClearance.batchApprove') }}
              <ElIcon class="dropdown-icon"><ArrowDown /></ElIcon>
            </ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="allow">
                  {{ $t('page.productClearance.batchAllow') }}
                </ElDropdownItem>
                <ElDropdownItem command="reject">
                  {{ $t('page.productClearance.batchReject') }}
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </div>
      </div>

      <div class="filters">
        <BatchSearchInput
          v-model="filter.osn"
          :title="$t('page.productList.osn')"
          :placeholder="`${$t('page.productList.osn')} · ${$t('page.productList.batchPlaceholder')}`"
        />
        <BatchSearchInput
          v-model="filter.msn"
          :title="$t('page.productList.msn')"
          :placeholder="`${$t('page.productList.msn')} · ${$t('page.productList.batchPlaceholder')}`"
        />
        <ElInput
          v-model="filter.name"
          clearable
          :placeholder="$t('page.productList.productNamePlaceholder')"
          style="width: 180px"
        />
        <ElSelect
          v-model="filter.category"
          multiple
          filterable
          clearable
          collapse-tags
          collapse-tags-tooltip
          :placeholder="$t('page.productList.category')"
          style="width: 170px"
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
          style="width: 160px"
        >
          <ElOption
            v-for="item in brandOptions"
            :key="item.brandSn"
            :label="item.brandName"
            :value="item.brandSn"
          />
        </ElSelect>
        <div class="supplier-trigger" @click="openSupplierPicker">
          <ElInput
            :model-value="supplierFilterText"
            readonly
            :placeholder="$t('page.productList.allSuppliers')"
            style="width: 160px"
          />
        </div>
        <ElSelect
          v-model="filter.tags"
          multiple
          filterable
          clearable
          collapse-tags
          collapse-tags-tooltip
          :placeholder="$t('page.productList.tags')"
          style="width: 150px"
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
          style="width: 140px"
        >
          <ElOption v-for="item in seasonOptions" :key="item" :label="item" :value="item" />
        </ElSelect>
        <ElSelect
          v-model="filter.status"
          clearable
          :placeholder="$t('page.productClearance.approveStatus')"
          style="width: 140px"
        >
          <ElOption :label="$t('page.productClearance.stylePending')" :value="0" />
          <ElOption :label="$t('page.productClearance.styleApproved')" :value="1" />
          <ElOption :label="$t('page.productClearance.styleRejected')" :value="2" />
        </ElSelect>
        <ElButton @click="resetFilter">{{ $t('page.common.reset') }}</ElButton>
      </div>

      <ElTable
        ref="tableRef"
        :data="filteredStyles"
        border
        stripe
        row-key="id"
        :max-height="tableHeight"
        @selection-change="onSelectionChange"
      >
        <ElTableColumn v-if="canBatchApprove" type="selection" width="46" reserve-selection fixed />
        <ElTableColumn :label="$t('page.productList.listImage')" width="64" align="center">
          <template #default="{ row }">
            <CompressedThumb :src="row.thumbUrl || row.imageUrl" :width="42" :height="52" />
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.styleColumn')" min-width="220">
          <template #default="{ row }">
            <div class="style-cell">
              <div class="style-meta">
                <div class="style-name" :title="row.styleName">{{ row.styleName || '-' }}</div>
                <div class="style-osn">
                  {{ row.osn }}
                  <ElTag v-if="row.color" size="small" effect="plain" class="style-color">
                    {{ row.color }}
                  </ElTag>
                  <span v-if="row.msn" class="style-msn">{{ row.msn }}</span>
                </div>
              </div>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.pickerCategory')" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.category || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productList.brand')" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">{{ row.brandName || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productList.supplier')" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">{{ row.supplier || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productList.season')" width="90" align="center">
          <template #default="{ row }">{{ row.season || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.stockQty')" width="90" align="right">
          <template #default="{ row }">
            <strong class="stock-num">{{ row.stockQty ?? 0 }}</strong>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.colorStock')" min-width="190">
          <template #default="{ row }">
            <div v-if="row.colors?.length" class="color-stock-list">
              <ElTag
                v-for="item in row.colors"
                :key="item.color"
                size="small"
                effect="plain"
                type="info"
              >
                {{ item.color }} · {{ item.stock }}
              </ElTag>
            </div>
            <span v-else class="muted-text">{{ $t('page.productClearance.noStockColor') }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.marketPrice')" width="95" align="right">
          <template #default="{ row }">{{ money(row.marketPrice) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.salePrice')" width="95" align="right">
          <template #default="{ row }">{{ money(row.salePrice) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.approveStatus')" width="105" align="center">
          <template #default="{ row }">
            <ElTag :type="styleTagType(row.status)" size="small" effect="light">
              {{ styleStatusLabel(row.status) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productClearance.approvalDetail')" min-width="260">
          <template #default="{ row }">
            <div v-if="row.approvals?.length" class="approval-list">
              <div v-for="item in row.approvals" :key="item.username" class="approval-item">
                <ElTag :type="item.approved ? 'success' : 'danger'" size="small" effect="plain">
                  {{ item.nickname || item.username }} ·
                  {{ item.approved
                    ? $t('page.productClearance.approvalAllowShort')
                    : $t('page.productClearance.approvalRejectShort') }}
                </ElTag>
                <span class="approval-time">{{ formatDateTime(item.approveTime) }}</span>
                <span v-if="item.remark" class="approval-remark" :title="item.remark">{{ item.remark }}</span>
              </div>
            </div>
            <span v-else class="muted-text">{{ $t('page.productClearance.approvalWaiting') }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="canBatchApprove"
          :label="$t('page.common.action')"
          width="110"
          fixed="right"
        >
          <template #default="{ row }">
            <ElButton link type="primary" @click="openApprove(row)">
              {{ myApproval(row)
                ? $t('page.productClearance.reApproveAction')
                : $t('page.productClearance.approveAction') }}
            </ElButton>
          </template>
        </ElTableColumn>
        <template #empty>
          <span class="muted-text">{{ $t('page.productClearance.emptyFiltered') }}</span>
        </template>
      </ElTable>

      <SupplierPickerDialog
        v-model:visible="supplierPickerVisible"
        :model-value="filter.supplier"
        :options="supplierOptions"
        @update:model-value="filter.supplier = $event"
      />
    </ElCard>

    <ElDialog
      v-model="approveVisible"
      :title="approveState.mode === 'batch'
        ? $t('page.productClearance.batchApproveTitle')
        : $t('page.productClearance.approveTitle')"
      width="480px"
      append-to-body
      :close-on-click-modal="false"
    >
      <div class="approve-form">
        <div v-if="approveState.mode === 'batch'" class="approve-style">
          <span class="approve-name">
            {{ $t('page.productClearance.batchApproveHint', { count: approveState.count }) }}
          </span>
        </div>
        <div v-else-if="approveState.row" class="approve-style">
          <span class="approve-osn">{{ approveState.row.osn }}</span>
          <span class="approve-name">{{ approveState.row.styleName }}</span>
          <ElTag v-if="approveState.row.color" size="small" effect="plain">
            {{ approveState.row.color }}
          </ElTag>
          <span v-if="approveState.row.msn" class="approve-msn">{{ approveState.row.msn }}</span>
        </div>
        <ElRadioGroup v-model="approveState.approved" class="approve-radio">
          <ElRadio :value="true">{{ $t('page.productClearance.allowClearance') }}</ElRadio>
          <ElRadio :value="false">{{ $t('page.productClearance.rejectClearance') }}</ElRadio>
        </ElRadioGroup>
        <ElInput
          v-model="approveState.remark"
          type="textarea"
          :rows="3"
          maxlength="500"
          show-word-limit
          :placeholder="$t('page.productClearance.approveRemarkPlaceholder')"
        />
      </div>
      <template #footer>
        <ElButton @click="approveVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="acting" @click="handleApprove">
          {{ $t('page.common.confirm') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCard,
    ElDialog,
    ElDropdown,
    ElDropdownItem,
    ElDropdownMenu,
    ElIcon,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElRadio,
    ElRadioGroup,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { ArrowDown } from '@element-plus/icons-vue'
  import {
    approveClearanceStyle,
    approveClearanceStylesBatch,
    deleteClearancePlan,
    fetchClearancePlanDetail,
    startClearancePlan,
    submitClearancePlan,
    withdrawClearancePlan,
    type ClearancePlan,
    type ClearanceStyle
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
  import { usePermission } from '@/hooks/core/usePermission'
  import { useUserStore } from '@/store/modules/user'
  import { useWorktabStore } from '@/store/modules/worktab'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import CompressedThumb from './modules/compressed-thumb.vue'

  defineOptions({ name: 'ProductClearanceDetail' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const userStore = useUserStore()
  const worktabStore = useWorktabStore()
  const route = useRoute()
  const router = useRouter()

  const loading = ref(false)
  const acting = ref(false)
  const plan = ref<ClearancePlan>()
  const styles = ref<ClearanceStyle[]>([])
  const tableRef = ref<InstanceType<typeof ElTable>>()
  const selection = ref<ClearanceStyle[]>([])

  const filter = reactive({
    osn: [] as string[],
    msn: [] as string[],
    name: '',
    category: [] as string[],
    brandSn: [] as string[],
    supplier: [] as string[],
    tags: [] as string[],
    seasons: [] as string[],
    status: undefined as number | undefined
  })

  const categoryOptions = ref<string[]>([])
  const brandOptions = ref<ProductBrand[]>([])
  const supplierOptions = ref<ProductSupplierOption[]>([])
  const tagOptions = ref<string[]>([])
  const seasonOptions = ref<string[]>([])
  const supplierPickerVisible = ref(false)

  const planId = computed(() => Number(route.params.id))
  const tableHeight = computed(() => Math.max(360, window.innerHeight - 430))

  const canBatchApprove = computed(
    () => !!plan.value?.canApprove && hasPermission('product:clearance:approve')
  )
  const currentUsername = computed(() => userStore.info?.userName ?? '')

  const supplierFilterText = computed(() => {
    const selected = filter.supplier
    if (!selected.length) return ''
    return selected.length <= 2
      ? selected.join('、')
      : `${selected.slice(0, 2).join('、')} 等 ${selected.length} 个`
  })

  const matchesTerms = (value: string | null | undefined, terms: string[]) => {
    if (!terms.length) return true
    const target = (value || '').toLowerCase()
    return terms.some((term) => target.includes(term.toLowerCase()))
  }

  const filteredStyles = computed(() =>
    styles.value.filter((row) => {
      if (!matchesTerms(row.osn, filter.osn)) return false
      if (!matchesTerms(row.msn, filter.msn)) return false
      if (filter.name.trim() && !(row.styleName || '').includes(filter.name.trim())) return false
      if (filter.category.length && !filter.category.includes(row.category)) return false
      if (filter.brandSn.length && !filter.brandSn.includes(row.brandSn)) return false
      if (filter.supplier.length && !filter.supplier.includes(row.supplier)) return false
      if (filter.seasons.length && !filter.seasons.includes(row.season)) return false
      if (filter.tags.length && !filter.tags.every((tag) => (row.tags || []).includes(tag))) {
        return false
      }
      if (filter.status !== undefined && row.status !== filter.status) return false
      return true
    })
  )

  const approveVisible = ref(false)
  const approveState = reactive({
    mode: 'single' as 'single' | 'batch',
    approved: true,
    remark: '',
    row: null as ClearanceStyle | null,
    ids: [] as number[],
    count: 0
  })

  const formatDateTime = (value?: string | null) =>
    value ? value.replace('T', ' ').slice(0, 16) : '-'
  const money = (value: number) => (value ?? 0).toFixed(2)

  const statusLabel = (status: number) => {
    const map: Record<number, string> = {
      0: t('page.productClearance.statusDraft'),
      1: t('page.productClearance.statusApproving'),
      2: t('page.productClearance.statusReady'),
      3: t('page.productClearance.statusStarted')
    }
    return map[status] ?? '-'
  }

  const statusTagType = (status: number) => {
    const map: Record<number, string> = { 0: 'info', 1: 'warning', 2: 'primary', 3: 'success' }
    return (map[status] ?? 'info') as 'info' | 'warning' | 'primary' | 'success'
  }

  const styleStatusLabel = (status: number) => {
    const map: Record<number, string> = {
      0: t('page.productClearance.stylePending'),
      1: t('page.productClearance.styleApproved'),
      2: t('page.productClearance.styleRejected')
    }
    return map[status] ?? '-'
  }

  const styleTagType = (status: number) => {
    const map: Record<number, string> = { 0: 'info', 1: 'success', 2: 'danger' }
    return (map[status] ?? 'info') as 'info' | 'success' | 'danger'
  }

  const planTip = computed(() => {
    const status = plan.value?.status
    if (status === 0) return t('page.productClearance.draftTip')
    if (status === 1) return t('page.productClearance.approvingTip')
    if (status === 2) return t('page.productClearance.readyTip')
    if (status === 3) return t('page.productClearance.startedTip')
    return ''
  })

  const myApproval = (row: ClearanceStyle) =>
    row.approvals?.find((item) => item.username === currentUsername.value)

  const load = async () => {
    if (!Number.isFinite(planId.value) || planId.value <= 0) return
    loading.value = true
    try {
      const detail = await fetchClearancePlanDetail(planId.value)
      plan.value = detail.plan
      styles.value = detail.styles || []
      if (detail.plan?.name) {
        worktabStore.updateTabTitle(
          route.path,
          t('page.productClearance.tabTitle', { name: detail.plan.name })
        )
      }
      selection.value = []
      nextTick(() => tableRef.value?.clearSelection())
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
    filter.name = ''
    filter.category = []
    filter.brandSn = []
    filter.supplier = []
    filter.tags = []
    filter.seasons = []
    filter.status = undefined
  }

  const onSelectionChange = (rows: ClearanceStyle[]) => {
    selection.value = rows
  }

  const openApprove = (row: ClearanceStyle) => {
    const mine = myApproval(row)
    approveState.mode = 'single'
    approveState.row = row
    approveState.ids = [row.id]
    approveState.count = 1
    approveState.approved = mine ? mine.approved : row.status !== 2
    approveState.remark = mine?.remark || ''
    approveVisible.value = true
  }

  const openBatchApprove = (command: string | number | object) => {
    if (!selection.value.length) {
      ElMessage.warning(t('page.productClearance.selectFirst'))
      return
    }
    approveState.mode = 'batch'
    approveState.row = null
    approveState.ids = selection.value.map((row) => row.id)
    approveState.count = approveState.ids.length
    approveState.approved = command !== 'reject'
    approveState.remark = ''
    approveVisible.value = true
  }

  const handleApprove = async () => {
    acting.value = true
    try {
      if (approveState.mode === 'batch') {
        const count = await approveClearanceStylesBatch(planId.value, {
          styleIds: approveState.ids,
          approved: approveState.approved,
          remark: approveState.remark
        })
        ElMessage.success(t('page.productClearance.batchApproveSuccess', { count }))
      } else {
        await approveClearanceStyle(approveState.ids[0], {
          approved: approveState.approved,
          remark: approveState.remark
        })
        ElMessage.success(t('page.productClearance.approveSuccess'))
      }
      approveVisible.value = false
      await load()
    } finally {
      acting.value = false
    }
  }

  const handleSubmit = async () => {
    if (!plan.value) return
    try {
      await ElMessageBox.confirm(
        t('page.productClearance.submitConfirm'),
        t('page.productClearance.submitAction'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    acting.value = true
    try {
      await submitClearancePlan(plan.value.id)
      ElMessage.success(t('page.productClearance.submitSuccess'))
      await load()
    } finally {
      acting.value = false
    }
  }

  const handleStart = async () => {
    if (!plan.value) return
    try {
      await ElMessageBox.confirm(
        t('page.productClearance.startConfirm'),
        t('page.productClearance.startAction'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    acting.value = true
    try {
      await startClearancePlan(plan.value.id)
      ElMessage.success(t('page.productClearance.startSuccess'))
      await load()
    } finally {
      acting.value = false
    }
  }

  const handleWithdraw = async () => {
    if (!plan.value) return
    try {
      await ElMessageBox.confirm(
        t('page.productClearance.withdrawConfirm'),
        t('page.productClearance.withdrawAction'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    acting.value = true
    try {
      await withdrawClearancePlan(plan.value.id)
      ElMessage.success(t('page.productClearance.withdrawSuccess'))
      await load()
    } finally {
      acting.value = false
    }
  }

  const handleDelete = async () => {
    if (!plan.value) return
    try {
      await ElMessageBox.confirm(
        t('page.productClearance.deleteConfirm', { name: plan.value.name }),
        t('page.common.delete'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    acting.value = true
    try {
      await deleteClearancePlan(plan.value.id)
      ElMessage.success(t('page.productClearance.deleteSuccess'))
      worktabStore.removeTab(route.path)
      router.push({ name: 'ProductClearance' })
    } finally {
      acting.value = false
    }
  }

  watch(planId, () => load().catch(() => undefined))
  onMounted(() => {
    load().catch(() => undefined)
    loadFilterOptions().catch(() => undefined)
  })
</script>

<style lang="scss" scoped>
  .clearance-detail {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .plan-card {
    :deep(.el-card__body) {
      padding-top: 16px;
    }
  }

  .plan-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }

  .plan-title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;

    .plan-name {
      font-size: 18px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    .plan-tip {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .plan-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    flex: none;
  }

  /* 计划信息：单一分隔线 + 信息网格，避免卡片与描述列表叠加出双边框 */
  .plan-meta {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px 24px;
    padding-top: 14px;
    border-top: 1px solid var(--el-border-color-lighter);

    @media screen and (width <= 900px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @media screen and (width <= 640px) {
      grid-template-columns: minmax(0, 1fr);
    }

    .meta-item {
      display: flex;
      min-width: 0;
      flex-direction: column;
      gap: 4px;
    }

    .meta-label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .meta-value {
      overflow: hidden;
      font-size: 14px;
      line-height: 20px;
      color: var(--el-text-color-primary);
      text-overflow: ellipsis;
    }
  }

  .style-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;

    &__title {
      font-size: 14px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    &__count {
      margin-left: 6px;
      font-size: 12px;
      font-weight: 400;
      color: var(--el-text-color-secondary);
    }

    &__actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }

  .selection-count {
    font-size: 12px;
    font-weight: 600;
    color: var(--el-color-primary);
  }

  .dropdown-icon {
    margin-left: 4px;
  }

  .filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;

    .supplier-trigger {
      cursor: pointer;
    }
  }

  .style-cell {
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

  .style-msn,
  .approve-msn {
    font-family: var(--el-font-family-mono, monospace);
    font-size: 12px;
    color: var(--el-text-color-regular);
  }

  .stock-num {
    font-variant-numeric: tabular-nums;
    color: var(--el-text-color-primary);
  }

  .muted-text {
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .color-stock-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .approval-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .approval-item {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .approval-time {
    flex: none;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .approval-remark {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    color: var(--el-text-color-regular);
  }

  .approve-style {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 12px;

    .approve-osn {
      font-weight: 600;
    }

    .approve-name {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .approve-radio {
    margin-bottom: 12px;
  }
</style>
