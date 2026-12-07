<!-- 清仓计划详情：款级审批、提交、推进 -->
<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.productClearance.detailTitle')"
    width="1180px"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
  >
    <div v-loading="loading" class="detail-body">
      <template v-if="plan">
        <div class="plan-head">
          <div class="plan-title">
            <span class="plan-name">{{ plan.name }}</span>
            <ElTag :type="statusTagType(plan.status)" effect="light">
              {{ statusLabel(plan.status) }}
            </ElTag>
          </div>
          <ElDescriptions :column="3" size="small" border class="plan-desc">
            <ElDescriptionsItem :label="$t('page.productClearance.creator')">
              {{ plan.creator }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productClearance.approvers')">
              <span v-if="plan.approvers.length">
                {{ plan.approvers.map((item) => item.nickname || item.username).join('、') }}
              </span>
              <span v-else>-</span>
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productClearance.styleProgress')">
              {{ $t('page.productClearance.progressValue', {
                done: plan.approvedCount + plan.rejectedCount,
                total: plan.styleCount,
                approved: plan.approvedCount,
                rejected: plan.rejectedCount
              }) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productClearance.submitTime')">
              {{ formatDateTime(plan.submitTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productClearance.startTime')">
              {{ formatDateTime(plan.startTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productClearance.planRemark')">
              {{ plan.remark || '-' }}
            </ElDescriptionsItem>
          </ElDescriptions>
        </div>

        <ElTable :data="styles" border stripe size="small" max-height="420">
          <ElTableColumn type="index" width="48" align="center" />
          <ElTableColumn :label="$t('page.productClearance.styleColumn')" min-width="220">
            <template #default="{ row }">
              <div class="style-cell">
                <div class="style-avatar">{{ row.osn.slice(0, 2) }}</div>
                <div class="style-meta">
                  <div class="style-name" :title="row.styleName">{{ row.styleName || '-' }}</div>
                  <div class="style-osn">{{ row.osn }}</div>
                </div>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn prop="category" :label="$t('page.productClearance.pickerCategory')" width="130" show-overflow-tooltip />
          <ElTableColumn :label="$t('page.productClearance.stockQty')" width="90" align="right">
            <template #default="{ row }">
              <strong class="stock-num">{{ row.stockQty ?? 0 }}</strong>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productClearance.colorStock')" min-width="200">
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
          <ElTableColumn :label="$t('page.productClearance.marketPrice')" width="100" align="right">
            <template #default="{ row }">{{ money(row.marketPrice) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productClearance.salePrice')" width="100" align="right">
            <template #default="{ row }">{{ money(row.salePrice) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productClearance.approveStatus')" width="110" align="center">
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
                    {{ item.nickname || item.username }} · {{ item.approved ? $t('page.productClearance.approvalAllowShort') : $t('page.productClearance.approvalRejectShort') }}
                  </ElTag>
                  <span class="approval-time">{{ formatDateTime(item.approveTime) }}</span>
                  <span v-if="item.remark" class="approval-remark" :title="item.remark">{{ item.remark }}</span>
                </div>
              </div>
              <span v-else class="muted-text">{{ $t('page.productClearance.approvalWaiting') }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            v-if="plan.canApprove && hasPermission('product:clearance:approve')"
            :label="$t('page.common.action')"
            width="110"
            fixed="right"
          >
            <template #default="{ row }">
              <ElButton link type="primary" @click="openApprove(row)">
                {{ myApproval(row) ? $t('page.productClearance.reApproveAction') : $t('page.productClearance.approveAction') }}
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </template>
    </div>

    <template #footer>
      <div class="detail-footer">
        <span class="footer-tip">
          <template v-if="plan">
            <span v-if="plan.status === 0">{{ $t('page.productClearance.draftTip') }}</span>
            <span v-else-if="plan.status === 1">{{ $t('page.productClearance.approvingTip') }}</span>
            <span v-else-if="plan.status === 2">{{ $t('page.productClearance.readyTip') }}</span>
            <span v-else>{{ $t('page.productClearance.startedTip') }}</span>
          </template>
        </span>
        <div class="footer-actions">
          <ElButton @click="visible = false">{{ $t('page.common.close') }}</ElButton>
          <ElButton v-if="plan?.canSubmit && hasPermission('product:clearance:edit')" type="primary" :loading="acting" @click="handleSubmit">
            {{ $t('page.productClearance.submitAction') }}
          </ElButton>
          <ElButton v-if="plan?.canStart && hasPermission('product:clearance:start')" type="success" :loading="acting" @click="handleStart">
            {{ $t('page.productClearance.startAction') }}
          </ElButton>
        </div>
      </div>
    </template>

    <ElDialog
      v-model="approveVisible"
      :title="$t('page.productClearance.approveTitle')"
      width="460px"
      append-to-body
      :close-on-click-modal="false"
    >
      <div v-if="approveRow" class="approve-form">
        <div class="approve-style">
          <span class="approve-osn">{{ approveRow.osn }}</span>
          <span class="approve-name">{{ approveRow.styleName }}</span>
        </div>
        <ElRadioGroup v-model="approveForm.approved" class="approve-radio">
          <ElRadio :value="true">{{ $t('page.productClearance.allowClearance') }}</ElRadio>
          <ElRadio :value="false">{{ $t('page.productClearance.rejectClearance') }}</ElRadio>
        </ElRadioGroup>
        <ElInput
          v-model="approveForm.remark"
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
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElDescriptions,
    ElDescriptionsItem,
    ElDialog,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElRadio,
    ElRadioGroup,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import {
    approveClearanceStyle,
    fetchClearancePlanDetail,
    startClearancePlan,
    submitClearancePlan,
    type ClearancePlan,
    type ClearanceStyle
  } from '@/api/clearance'
  import { useI18n } from 'vue-i18n'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useUserStore } from '@/store/modules/user'

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const userStore = useUserStore()

  const emit = defineEmits<{
    (e: 'changed'): void
  }>()

  const visible = defineModel<boolean>('visible', { default: false })

  const loading = ref(false)
  const acting = ref(false)
  const plan = ref<ClearancePlan>()
  const styles = ref<ClearanceStyle[]>([])
  const currentId = ref<number>()
  const approveVisible = ref(false)
  const approveRow = ref<ClearanceStyle>()
  const approveForm = reactive({
    approved: true,
    remark: ''
  })

  const formatDateTime = (value?: string | null) => (value ? value.replace('T', ' ').slice(0, 16) : '-')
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

  const load = async () => {
    if (!currentId.value) return
    loading.value = true
    try {
      const detail = await fetchClearancePlanDetail(currentId.value)
      plan.value = detail.plan
      styles.value = detail.styles || []
    } finally {
      loading.value = false
    }
  }

  const open = (id: number) => {
    currentId.value = id
    plan.value = undefined
    styles.value = []
    visible.value = true
    load().catch(() => undefined)
  }

  const currentUsername = computed(() => userStore.info?.userName ?? '')

  const myApproval = (row: ClearanceStyle) =>
    row.approvals?.find((item) => item.username === currentUsername.value)

  const openApprove = (row: ClearanceStyle) => {
    approveRow.value = row
    const mine = myApproval(row)
    approveForm.approved = mine ? mine.approved : row.status !== 2
    approveForm.remark = mine?.remark || ''
    approveVisible.value = true
  }

  const handleApprove = async () => {
    if (!approveRow.value) return
    acting.value = true
    try {
      await approveClearanceStyle(approveRow.value.id, {
        approved: approveForm.approved,
        remark: approveForm.remark
      })
      ElMessage.success(t('page.productClearance.approveSuccess'))
      approveVisible.value = false
      await load()
      emit('changed')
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
      emit('changed')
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
      emit('changed')
    } finally {
      acting.value = false
    }
  }

  defineExpose({ open })
</script>

<style lang="scss" scoped>
  .detail-body {
    min-height: 260px;
  }

  .plan-head {
    margin-bottom: 14px;
  }

  .plan-title {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;

    .plan-name {
      font-size: 18px;
      font-weight: 600;
    }
  }

  .style-cell {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .style-avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex: none;
    border-radius: 50%;
    background: var(--el-fill-color-light);
    color: var(--el-text-color-secondary);
    font-size: 12px;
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
    margin-top: 2px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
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

  .detail-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .footer-tip {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .footer-actions {
      display: flex;
      gap: 8px;
    }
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
