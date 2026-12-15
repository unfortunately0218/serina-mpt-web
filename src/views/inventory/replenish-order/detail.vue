<!-- 库存管理 / 补货单详情：补货摘要、条码明细（条码维度审核 / 到货）、审批时间轴与到款审批 -->
<template>
  <div v-loading="loading" class="replenish-detail art-full-height">
    <ElCard shadow="never" class="head-card">
      <div class="head-row">
        <div class="head-left">
          <div class="head-title">
            <span class="order-no">{{ order?.orderNo || '-' }}</span>
            <ElTag v-if="order" :type="statusTagType(order.status)" effect="light">
              {{ statusLabel(order.status) }}
            </ElTag>
          </div>
          <div class="head-sub">{{ order?.title || '-' }}</div>
        </div>
        <div class="head-actions">
          <ElButton
            v-if="canEditQty"
            type="primary"
            plain
            :loading="savingQty"
            :disabled="!qtyDirty"
            @click="saveQty"
          >
            {{ $t('page.replenishOrder.saveQty') }}
          </ElButton>
          <ElButton v-if="canSubmit" type="primary" :loading="acting" @click="onSubmit">
            {{ $t('page.replenishOrder.submit') }}
          </ElButton>
          <ElButton v-if="canRegisterRepay" plain :loading="acting" @click="openRepay">
            {{ $t('page.replenishOrder.repay') }}
          </ElButton>
          <ElButton v-if="canCancel" type="warning" plain :loading="acting" @click="onCancel">
            {{ $t('page.replenishOrder.cancel') }}
          </ElButton>
          <ElButton v-if="canDelete" type="danger" plain :loading="acting" @click="onDelete">
            {{ $t('page.replenishOrder.delete') }}
          </ElButton>
        </div>
      </div>

      <div class="summary-grid">
        <div class="summary-item">
          <span class="label">{{ $t('page.replenishOrder.summaryItemCount') }}</span>
          <strong>{{ summary.itemCount }}</strong>
        </div>
        <div class="summary-item">
          <span class="label">{{ $t('page.replenishOrder.summaryQty') }}</span>
          <strong>{{ formatInt(summary.totalQty) }}</strong>
        </div>
        <div class="summary-item">
          <span class="label">{{ $t('page.replenishOrder.summaryAmount') }}</span>
          <strong>¥{{ formatMoney(summary.totalAmount) }}</strong>
        </div>
        <div class="summary-item">
          <span class="label">{{ $t('page.replenishOrder.summarySuggestQty') }}</span>
          <strong>{{ formatInt(summary.suggestQty) }}</strong>
        </div>
        <div class="summary-item is-danger">
          <span class="label">{{ $t('page.replenishOrder.summaryOutOfStock') }}</span>
          <strong>{{ summary.outOfStockCount }}</strong>
        </div>
        <div class="summary-item is-warning">
          <span class="label">{{ $t('page.replenishOrder.summaryLowStock') }}</span>
          <strong>{{ summary.lowStockCount }}</strong>
        </div>
        <div class="summary-item">
          <span class="label">{{ $t('page.replenishOrder.summaryAvgDays') }}</span>
          <strong>{{ formatDecimal(summary.avgSellableDaysAfterReplenish) }}</strong>
        </div>
      </div>
    </ElCard>

    <ElCard shadow="never" class="info-card">
      <ElDescriptions :column="3" border>
        <ElDescriptionsItem :label="$t('page.replenishOrder.orderNo')">
          {{ order?.orderNo || '-' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="$t('page.replenishOrder.warehouse')">
          {{ order?.warehouseName || '-' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="$t('page.replenishOrder.creator')">
          {{ order?.createdByName || '-' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="$t('page.replenishOrder.firstApprover')">
          {{ order?.firstApproverName || '-' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="$t('page.replenishOrder.finalApprover')">
          {{ order?.finalApproverName || '-' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="$t('page.replenishOrder.repayStatusLabel')">
          <ElTag :type="repayTagType(order?.repayStatus)" effect="plain">
            {{ repayLabel(order?.repayStatus) }}
          </ElTag>
          <span v-if="order?.repayAmount != null" class="repay-amount">
            ¥{{ formatMoney(order.repayAmount) }}
            <template v-if="order.repayDate">（{{ order.repayDate }}）</template>
          </span>
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="$t('page.replenishOrder.createTime')">
          {{ formatDateTime(order?.createTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="$t('page.replenishOrder.firstAuditTime')">
          {{ formatDateTime(order?.firstAuditTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="$t('page.replenishOrder.finalAuditTime')">
          {{ formatDateTime(order?.finalAuditTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="$t('page.replenishOrder.remark')" :span="3">
          {{ order?.remark || '-' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem
          v-if="order?.rejectReason"
          :label="$t('page.replenishOrder.rejectReason')"
          :span="3"
        >
          <span class="reject-reason">{{ order.rejectReason }}</span>
        </ElDescriptionsItem>
        <ElDescriptionsItem
          v-if="order?.repayRemark"
          :label="$t('page.replenishOrder.repayRemark')"
          :span="3"
        >
          {{ order.repayRemark }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </ElCard>

    <ElCard shadow="never" class="table-card">
      <template #header>
        <div class="card-head">
          <span>{{ $t('page.replenishOrder.itemsTitle') }}</span>
          <span v-if="canEditQty" class="head-tip">{{
            $t('page.replenishOrder.approveDialogHint')
          }}</span>
        </div>
      </template>

      <!-- 批量工具栏：审核 / 到货 / 删除 / 不可补 均以条码维度生效 -->
      <div class="batch-bar">
        <div class="batch-left">
          <span class="selected-count">{{
            $t('page.replenishOrder.selectedCount', { n: selected.length })
          }}</span>
          <ElButton size="small" :disabled="!selected.length" @click="selectBy('osn')">
            {{ $t('page.replenishOrder.selectByOsn') }}
          </ElButton>
          <ElButton size="small" :disabled="!selected.length" @click="selectBy('msn')">
            {{ $t('page.replenishOrder.selectByMsn') }}
          </ElButton>
          <ElButton size="small" :disabled="!selected.length" @click="clearSelection">
            {{ $t('page.replenishOrder.clearSelection') }}
          </ElButton>
        </div>
        <div class="batch-right">
          <ElButton
            v-if="canAuditFirst"
            size="small"
            type="success"
            :disabled="!selected.length"
            @click="openApprove('first', true)"
          >
            {{ $t('page.replenishOrder.batchApproveFirst') }}
          </ElButton>
          <ElButton
            v-if="canAuditFirst"
            size="small"
            type="danger"
            plain
            :disabled="!selected.length"
            @click="openApprove('first', false)"
          >
            {{ $t('page.replenishOrder.batchRejectFirst') }}
          </ElButton>
          <ElButton
            v-if="canAuditFinal"
            size="small"
            type="success"
            :disabled="!selected.length"
            @click="openApprove('final', true)"
          >
            {{ $t('page.replenishOrder.batchApproveFinal') }}
          </ElButton>
          <ElButton
            v-if="canAuditFinal"
            size="small"
            type="danger"
            plain
            :disabled="!selected.length"
            @click="openApprove('final', false)"
          >
            {{ $t('page.replenishOrder.batchRejectFinal') }}
          </ElButton>
          <ElButton
            v-if="canEditItem"
            size="small"
            :disabled="!approvedSelected.length"
            :title="approvedSelected.length ? '' : $t('page.replenishOrder.arrivalNeedApproved')"
            @click="openBatchArrival"
          >
            {{ $t('page.replenishOrder.batchArrival') }}
          </ElButton>
          <ElButton
            v-if="canDeleteItem"
            size="small"
            type="danger"
            plain
            :disabled="!selected.length"
            @click="onBatchDelete"
          >
            {{ $t('page.replenishOrder.batchDelete') }}
          </ElButton>
          <ElButton
            v-if="canEditItem"
            size="small"
            type="warning"
            plain
            :disabled="!selected.length"
            @click="onNonReplenishable"
          >
            {{ $t('page.replenishOrder.batchNonReplenishable') }}
          </ElButton>
        </div>
      </div>

      <ElTable
        ref="tableRef"
        :data="detail?.items || []"
        border
        stripe
        row-key="id"
        max-height="520"
        @selection-change="onSelectionChange"
      >
        <ElTableColumn type="selection" width="46" reserve-selection />
        <ElTableColumn
          :label="$t('page.replenishOrder.itemMsn')"
          width="130"
          fixed="left"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.msn }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemOsn')" width="96" show-overflow-tooltip>
          <template #default="{ row }">{{ row.osn || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.colColor')" width="80">
          <template #default="{ row }">{{ row.color || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.colSize')" width="70">
          <template #default="{ row }">{{ row.size || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.replenishOrder.colBarcode')"
          width="140"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.barcode || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemImage')" width="72" align="center">
          <template #default="{ row }">
            <ProductThumb :src="row.imageUrl" :width="48" />
          </template>
        </ElTableColumn>
        <!-- 审核与到货都以条码维度为准：紧跟条码展示，不横向滚动也能看到 -->
        <ElTableColumn :label="$t('page.replenishOrder.auditStatus')" width="110" align="center">
          <template #default="{ row }">
            <ElTag :type="auditTagType(row.auditStatus)" effect="light">
              {{ auditLabel(row.auditStatus) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishItem.arrivalStatus')" width="110" align="center">
          <template #default="{ row }">
            <ElTag :type="arrivalTagType(row.arrivalStatus)" effect="light">
              {{ arrivalLabel(row.arrivalStatus) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishItem.arrivalQty')" width="90" align="right">
          <template #default="{ row }">{{ formatInt(row.arrivalQty) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemQty')" width="160" align="right">
          <template #default="{ row }">
            <ElInputNumber
              v-if="canEditQty"
              v-model="qtyDrafts[row.id]"
              :min="0"
              :precision="0"
              :step="1"
              size="small"
              controls-position="right"
              style="width: 130px"
            />
            <strong v-else>{{ formatInt(row.qty) }}</strong>
          </template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.replenishOrder.itemName')"
          min-width="180"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.productName || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemStock')" width="80" align="right">
          <template #default="{ row }">{{ formatInt(row.totalStock) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemInTransit')" width="80" align="right">
          <template #default="{ row }">{{ formatInt(row.inTransitQty) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemDays')" width="90" align="right">
          <template #default="{ row }">{{ formatDecimal(row.sellableDays) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemSuggest')" width="90" align="right">
          <template #default="{ row }">{{ formatInt(row.suggestQty) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemCost')" width="100" align="right">
          <template #default="{ row }">{{
            row.costPrice == null ? '-' : `¥${formatMoney(row.costPrice)}`
          }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemAmount')" width="120" align="right">
          <template #default="{ row }">¥{{ formatMoney(row.amount) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemDaysAfter')" width="130" align="right">
          <template #default="{ row }">{{
            formatDecimal(row.sellableDaysAfterReplenish)
          }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishOrder.itemLead')" width="80" align="right">
          <template #default="{ row }">{{ row.leadTimeDays }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.replenishOrder.auditRemark')"
          min-width="150"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.auditRemark || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.replenishItem.itemRemark')"
          min-width="150"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.remark || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="canEditItem || canAuditFirst || canAuditFinal"
          :label="$t('page.replenishOrder.actions')"
          width="330"
          fixed="right"
        >
          <template #default="{ row }">
            <ElButton
              v-if="rowAuditNode(row)"
              link
              type="success"
              @click="openRowApprove(row, true)"
            >
              {{ $t('page.replenishOrder.approvePass') }}
            </ElButton>
            <ElButton
              v-if="rowAuditNode(row)"
              link
              type="danger"
              @click="openRowApprove(row, false)"
            >
              {{ $t('page.replenishOrder.approveReject') }}
            </ElButton>
            <ElButton v-if="canEditItem" link type="primary" @click="openRemark(row)">
              {{ $t('page.replenishOrder.rowRemark') }}
            </ElButton>
            <ElButton
              v-if="canEditItem && canSetArrival(row)"
              link
              type="primary"
              @click="openArrival(row)"
            >
              {{ $t('page.replenishOrder.rowArrival') }}
            </ElButton>
            <ElButton v-if="canEditItem" link type="warning" @click="onNonReplenishableRow(row)">
              {{ $t('page.replenishOrder.rowNonReplenishable') }}
            </ElButton>
            <ElButton v-if="canDeleteItem" link type="danger" @click="onDeleteRow(row)">
              {{ $t('page.replenishOrder.deleteItem') }}
            </ElButton>
          </template>
        </ElTableColumn>
        <template #empty>
          <ElEmpty :description="$t('page.replenishOrder.noItems')" :image-size="100" />
        </template>
      </ElTable>

      <div class="logs-title">{{ $t('page.replenishOrder.logsTitle') }}</div>
      <ElTimeline v-if="detail?.logs?.length" class="logs">
        <ElTimelineItem
          v-for="log in detail.logs"
          :key="log.id"
          :timestamp="formatDateTime(log.createTime)"
        >
          <div class="log-line">
            <strong>{{ logTitle(log.action) }}</strong>
            <span class="log-operator">{{ log.operatorName || log.operator }}</span>
          </div>
          <div class="log-detail">{{ log.detail }}</div>
        </ElTimelineItem>
      </ElTimeline>
      <ElEmpty v-else :description="$t('page.replenishOrder.noLogs')" :image-size="80" />
    </ElCard>

    <!-- 审批弹窗：范围按条码 / 整款号 / 整货号 / 整单，终审通过时需完成到款登记 -->
    <ElDialog
      v-model="approveState.visible"
      :title="
        approveState.node === 'first'
          ? $t('page.replenishOrder.approveDialogFirstTitle')
          : $t('page.replenishOrder.approveDialogFinalTitle')
      "
      width="560px"
      destroy-on-close
    >
      <ElAlert
        :title="$t('page.replenishOrder.approveDialogHint')"
        type="info"
        :closable="false"
        class="mb-3"
      />
      <ElForm label-width="110px">
        <ElFormItem :label="$t('page.replenishOrder.scopeLabel')">
          <ElRadioGroup v-model="approveState.scope">
            <ElRadio value="items">
              {{ $t('page.replenishOrder.scopeItems', { n: selected.length }) }}
            </ElRadio>
            <ElRadio value="osn">
              {{ $t('page.replenishOrder.scopeOsn', { n: selectedOsns.length }) }}
            </ElRadio>
            <ElRadio value="msn">
              {{ $t('page.replenishOrder.scopeMsn', { n: selectedMsns.length }) }}
            </ElRadio>
            <ElRadio value="all">{{ $t('page.replenishOrder.scopeAll') }}</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.approveRemark')">
          <ElInput
            v-model="approveState.remark"
            type="textarea"
            :rows="2"
            :placeholder="
              approveState.approve ? '' : $t('page.replenishOrder.rejectReasonRequired')
            "
          />
        </ElFormItem>
        <template v-if="approveState.node === 'final' && approveState.approve">
          <ElAlert
            :title="$t('page.replenishOrder.repayTip')"
            type="warning"
            :closable="false"
            class="mb-3"
          />
          <ElFormItem :label="$t('page.replenishOrder.repayAmount')" required>
            <ElInputNumber
              v-model="approveState.repayAmount"
              :min="0"
              :precision="2"
              style="width: 100%"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.replenishOrder.repayDate')" required>
            <ElDatePicker
              v-model="approveState.repayDate"
              type="date"
              value-format="YYYY-MM-DD"
              style="width: 100%"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.replenishOrder.repayRemark')">
            <ElInput
              v-model="approveState.repayRemark"
              :placeholder="$t('page.replenishOrder.cancelReasonPlaceholder')"
            />
          </ElFormItem>
        </template>
      </ElForm>
      <template #footer>
        <ElButton @click="approveState.visible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton
          :type="approveState.approve ? 'primary' : 'danger'"
          :loading="approveState.saving"
          @click="submitApprove"
        >
          {{
            approveState.approve
              ? $t('page.replenishOrder.approvePass')
              : $t('page.replenishOrder.approveReject')
          }}
        </ElButton>
      </template>
    </ElDialog>

    <!-- 到款登记 -->
    <ElDialog
      v-model="repayState.visible"
      :title="$t('page.replenishOrder.repayTitle')"
      width="480px"
    >
      <ElAlert
        :title="$t('page.replenishOrder.repayTip')"
        type="info"
        :closable="false"
        class="mb-3"
      />
      <ElForm label-width="100px">
        <ElFormItem :label="$t('page.replenishOrder.repayAmount')" required>
          <ElInputNumber v-model="repayState.amount" :min="0" :precision="2" style="width: 100%" />
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.repayDate')" required>
          <ElDatePicker
            v-model="repayState.date"
            type="date"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishOrder.repayRemark')">
          <ElInput v-model="repayState.remark" type="textarea" :rows="2" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="repayState.visible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="repayState.saving" @click="submitRepay">
          {{ $t('page.common.save') }}
        </ElButton>
      </template>
    </ElDialog>

    <!-- 修改补货备注 -->
    <ElDialog
      v-model="remarkState.visible"
      :title="$t('page.replenishItem.remarkDialogTitle')"
      width="460px"
      destroy-on-close
    >
      <div class="dialog-target">{{ remarkState.target }}</div>
      <ElInput
        v-model="remarkState.remark"
        type="textarea"
        :rows="4"
        maxlength="255"
        show-word-limit
        :placeholder="$t('page.replenishOrder.remarkPlaceholder')"
      />
      <template #footer>
        <ElButton @click="remarkState.visible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="remarkState.saving" @click="saveRemark">
          {{ $t('page.common.confirm') }}
        </ElButton>
      </template>
    </ElDialog>

    <!-- 修改到货信息：状态以用户选择为准，不按到货数量推导 -->
    <ElDialog
      v-model="arrivalState.visible"
      :title="
        arrivalState.batch
          ? $t('page.replenishOrder.arrivalBatchTitle')
          : $t('page.replenishItem.arrivalDialogTitle')
      "
      width="480px"
      destroy-on-close
    >
      <ElAlert
        :title="$t('page.replenishItem.arrivalHint')"
        type="info"
        :closable="false"
        class="dialog-alert"
      />
      <ElAlert
        v-if="arrivalState.batch && pendingSelectedCount > 0"
        :title="$t('page.replenishOrder.arrivalBatchSkip', { n: pendingSelectedCount })"
        type="warning"
        :closable="false"
        class="dialog-alert"
      />
      <div class="dialog-target">
        {{
          arrivalState.batch
            ? $t('page.replenishOrder.arrivalBatchTarget', { n: approvedSelected.length })
            : arrivalState.target
        }}
      </div>
      <ElForm label-width="96px">
        <ElFormItem v-if="!arrivalState.batch" :label="$t('page.replenishItem.replenishQty')">
          <span>{{ formatInt(arrivalState.qty) }}</span>
        </ElFormItem>
        <ElFormItem :label="$t('page.replenishItem.arrivalStatus')" required>
          <ElSelect v-model="arrivalState.arrivalStatus" style="width: 100%">
            <ElOption
              v-for="option in arrivalOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem v-if="arrivalState.batch">
          <ElCheckbox v-model="arrivalState.useReplenishQty">
            {{ $t('page.replenishOrder.arrivalUseReplenishQty') }}
          </ElCheckbox>
        </ElFormItem>
        <ElFormItem
          v-if="!arrivalState.batch || !arrivalState.useReplenishQty"
          :label="$t('page.replenishItem.arrivalQty')"
        >
          <ElInputNumber
            v-model="arrivalState.arrivalQty"
            :min="0"
            :max="99999"
            :precision="0"
            style="width: 100%"
          />
        </ElFormItem>
        <ElFormItem
          v-if="arrivalState.arrivalStatus === 'CANCELLED'"
          :label="$t('page.replenishItem.arrivalReason')"
          required
        >
          <ElInput
            v-model="arrivalState.arrivalReason"
            type="textarea"
            :rows="3"
            maxlength="255"
            show-word-limit
            :placeholder="$t('page.replenishItem.arrivalReasonPlaceholder')"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="arrivalState.visible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="arrivalState.saving" @click="saveArrival">
          {{ $t('page.common.confirm') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onMounted, reactive, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useI18n } from 'vue-i18n'
  import {
    ElAlert,
    ElButton,
    ElCard,
    ElCheckbox,
    ElDatePicker,
    ElDescriptions,
    ElDescriptionsItem,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElInputNumber,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElRadio,
    ElRadioGroup,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag,
    ElTimeline,
    ElTimelineItem
  } from 'element-plus'
  import {
    approveReplenishFinal,
    approveReplenishFirst,
    batchUpdateReplenishItemArrival,
    cancelReplenishOrder,
    deleteReplenishItems,
    deleteReplenishOrder,
    getReplenishOrder,
    registerReplenishRepay,
    setReplenishItemsNonReplenishable,
    submitReplenishOrder,
    updateReplenishItemArrival,
    updateReplenishItemRemark,
    updateReplenishOrder,
    type ReplenishArrivalStatus,
    type ReplenishItemRow,
    type ReplenishOrderDetail,
    type ReplenishOrderSummary
  } from '@/api/replenish'
  import ProductThumb from '@/components/business/product-thumb.vue'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useUserStore } from '@/store/modules/user'
  import { useWorktabStore } from '@/store/modules/worktab'

  defineOptions({ name: 'InventoryReplenishOrderDetail' })

  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const { hasPermission } = usePermission()
  const userStore = useUserStore()
  const worktabStore = useWorktabStore()

  const orderId = computed(() => String(route.params.id || ''))
  const loading = ref(false)
  const acting = ref(false)
  const savingQty = ref(false)
  const detail = ref<ReplenishOrderDetail | null>(null)
  const qtyDrafts = reactive<Record<number, number>>({})
  const tableRef = ref<InstanceType<typeof ElTable> | null>(null)
  const selected = ref<ReplenishItemRow[]>([])

  const order = computed(() => detail.value?.order)
  const items = computed(() => detail.value?.items || [])
  const summary = computed<ReplenishOrderSummary>(
    () =>
      detail.value?.summary || {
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
      }
  )

  const isAdmin = computed(() => (userStore.info?.roles || []).includes('ROLE_ADMIN'))
  const currentUser = computed(() => userStore.info?.userName || '')
  const isCreator = computed(() => !!order.value && order.value.createdBy === currentUser.value)
  const isFirstApprover = computed(
    () => !!order.value && order.value.firstApprover === currentUser.value
  )
  const isFinalApprover = computed(
    () => !!order.value && order.value.finalApprover === currentUser.value
  )
  const canManage = computed(() => isCreator.value || isAdmin.value)

  const selectedOsns = computed(() => [
    ...new Set(selected.value.map((row) => (row.osn || '').trim()).filter(Boolean))
  ])
  const selectedMsns = computed(() => [
    ...new Set(selected.value.map((row) => (row.msn || '').trim()).filter(Boolean))
  ])

  /** 只有终审通过的条码才能维护到货信息，仍在待审核的条码不允许设置 */
  const canSetArrival = (row: ReplenishItemRow) => row.auditStatus === 'APPROVED'

  const approvedSelected = computed(() => selected.value.filter((row) => canSetArrival(row)))
  const pendingSelectedCount = computed(() => selected.value.length - approvedSelected.value.length)

  const canSubmit = computed(
    () =>
      canManage.value &&
      hasPermission('inventory:replenish:edit') &&
      !!order.value &&
      order.value.status === 'REJECTED'
  )

  // 审核以条码维度为准：只要还有该节点的待审条码，审批人就能继续审
  const hasPendingFirst = computed(() =>
    items.value.some((row) => row.auditStatus === 'PENDING_FIRST')
  )
  const hasPendingFinal = computed(() =>
    items.value.some((row) => row.auditStatus === 'PENDING_FINAL')
  )

  const canAuditFirst = computed(
    () =>
      hasPendingFirst.value &&
      (isAdmin.value || isFirstApprover.value) &&
      hasPermission('inventory:replenish:approve-first')
  )

  const canAuditFinal = computed(
    () =>
      hasPendingFinal.value &&
      (isAdmin.value || isFinalApprover.value) &&
      hasPermission('inventory:replenish:approve-final')
  )

  const canRegisterRepay = computed(
    () =>
      !!order.value &&
      ['PENDING_FIRST', 'PENDING_FINAL'].includes(order.value.status) &&
      (isAdmin.value || isFirstApprover.value || isFinalApprover.value) &&
      (hasPermission('inventory:replenish:approve-first') ||
        hasPermission('inventory:replenish:approve-final'))
  )

  const canEditQty = computed(() => {
    if (!order.value) return false
    const status = order.value.status
    if (status === 'DRAFT' || status === 'REJECTED') {
      return canManage.value && hasPermission('inventory:replenish:edit')
    }
    if (status === 'PENDING_FIRST') return canAuditFirst.value
    if (status === 'PENDING_FINAL') return canAuditFinal.value
    return false
  })

  const canEditItem = computed(
    () =>
      hasPermission('inventory:replenish-items:edit') || hasPermission('inventory:replenish:edit')
  )

  /** 已通过 / 已作废的单据不能删条码，避免在途与历史单据对不上 */
  const canDeleteItem = computed(
    () =>
      canEditItem.value &&
      !!order.value &&
      !['APPROVED', 'CANCELLED'].includes(order.value.status) &&
      (isAdmin.value || isCreator.value || isFirstApprover.value || isFinalApprover.value)
  )

  const canCancel = computed(
    () =>
      canManage.value &&
      hasPermission('inventory:replenish:edit') &&
      !!order.value &&
      !['APPROVED', 'CANCELLED'].includes(order.value.status)
  )

  const canDelete = computed(
    () =>
      canManage.value &&
      hasPermission('inventory:replenish:edit') &&
      !!order.value &&
      ['DRAFT', 'REJECTED', 'CANCELLED'].includes(order.value.status)
  )

  const qtyDirty = computed(() =>
    items.value.some((item) => (qtyDrafts[item.id] ?? item.qty) !== item.qty)
  )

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

  const statusLabel = (status?: string) => {
    switch (status) {
      case 'DRAFT':
        return t('page.replenishOrder.statusDraft')
      case 'PENDING_FIRST':
        return t('page.replenishOrder.statusPendingFirst')
      case 'PENDING_FINAL':
        return t('page.replenishOrder.statusPendingFinal')
      case 'APPROVED':
        return t('page.replenishOrder.statusApproved')
      case 'REJECTED':
        return t('page.replenishOrder.statusRejected')
      case 'CANCELLED':
        return t('page.replenishOrder.statusCancelled')
      default:
        return t('page.replenishOrder.statusUnknown')
    }
  }

  const statusTagType = (status?: string) => {
    if (status === 'APPROVED') return 'success'
    if (status === 'REJECTED') return 'danger'
    if (status === 'PENDING_FIRST' || status === 'PENDING_FINAL') return 'warning'
    return 'info'
  }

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

  const repayLabel = (status?: string) => {
    if (status === 'PAID') return t('page.replenishOrder.repayPaid')
    if (status === 'PENDING') return t('page.replenishOrder.repayPending')
    return t('page.replenishOrder.repayNone')
  }
  const repayTagType = (status?: string) => {
    if (status === 'PAID') return 'success'
    if (status === 'PENDING') return 'warning'
    return 'info'
  }

  const logTitle = (action: string) => {
    const map: Record<string, string> = {
      CREATE: 'page.replenishOrder.logCreate',
      UPDATE: 'page.replenishOrder.logUpdate',
      SUBMIT: 'page.replenishOrder.logSubmit',
      FIRST_APPROVE: 'page.replenishOrder.logFirstApprove',
      FIRST_REJECT: 'page.replenishOrder.logFirstReject',
      FINAL_APPROVE: 'page.replenishOrder.logFinalApprove',
      FINAL_REJECT: 'page.replenishOrder.logFinalReject',
      REPAY: 'page.replenishOrder.logRepay',
      CANCEL: 'page.replenishOrder.logCancel'
    }
    return map[action] ? t(map[action]) : t('page.replenishOrder.logUnknown')
  }

  const rowTarget = (row: ReplenishItemRow) =>
    [row.msn, row.color, row.size, row.barcode].filter(Boolean).join(' / ')

  const loadDetail = async () => {
    loading.value = true
    try {
      detail.value = await getReplenishOrder(orderId.value)
      Object.keys(qtyDrafts).forEach((key) => delete qtyDrafts[Number(key)])
      detail.value.items.forEach((item) => {
        qtyDrafts[item.id] = item.qty
      })
      selected.value = []
      await nextTick()
      tableRef.value?.clearSelection()
      // 标签页显示「补货单详情 · 补货单名称」
      const name = detail.value.order?.title?.trim() || detail.value.order?.orderNo || ''
      if (name) worktabStore.updateTabTitle(route.path, t('page.replenishOrder.tabTitle', { name }))
    } finally {
      loading.value = false
    }
  }

  const onSelectionChange = (rows: ReplenishItemRow[]) => {
    selected.value = rows
  }

  const clearSelection = () => {
    tableRef.value?.clearSelection()
    selected.value = []
  }

  /** 按当前勾选行的款号 / 货号扩展选择范围 */
  const selectBy = (field: 'osn' | 'msn') => {
    const keys = new Set(selected.value.map((row) => (row[field] || '').trim()).filter(Boolean))
    if (!keys.size) return
    tableRef.value?.clearSelection()
    const rows = items.value.filter((row) => keys.has((row[field] || '').trim()))
    rows.forEach((row) => tableRef.value?.toggleRowSelection(row, true))
    selected.value = rows
  }

  const changedItems = () =>
    items.value
      .filter((item) => (qtyDrafts[item.id] ?? item.qty) !== item.qty)
      .map((item) => ({ id: item.id, qty: qtyDrafts[item.id] ?? item.qty }))

  const saveQty = async () => {
    if (!order.value) return
    const changes = changedItems()
    if (!changes.length) return
    savingQty.value = true
    try {
      if (['DRAFT', 'REJECTED'].includes(order.value.status)) {
        await updateReplenishOrder(order.value.id, {
          items: changes.map((change) => {
            const item = items.value.find((row) => row.id === change.id)
            return { id: change.id, msn: item?.msn || String(change.id), qty: change.qty }
          })
        })
      } else {
        ElMessage.warning(t('page.replenishOrder.approveDialogHint'))
        return
      }
      ElMessage.success(t('page.replenishOrder.qtySaved'))
      await loadDetail()
    } finally {
      savingQty.value = false
    }
  }

  const onSubmit = async () => {
    if (!order.value) return
    await ElMessageBox.confirm(
      t('page.replenishOrder.submitConfirm'),
      t('page.replenishOrder.submit'),
      {
        type: 'warning'
      }
    )
    acting.value = true
    try {
      await submitReplenishOrder(order.value.id)
      ElMessage.success(t('page.replenishOrder.submitSuccess'))
      await loadDetail()
    } finally {
      acting.value = false
    }
  }

  const onCancel = async () => {
    if (!order.value) return
    const result = await ElMessageBox.prompt(
      t('page.replenishOrder.cancelConfirm'),
      t('page.replenishOrder.cancel'),
      {
        type: 'warning',
        inputPlaceholder: t('page.replenishOrder.cancelReasonPlaceholder')
      }
    ).catch(() => null)
    if (!result) return
    acting.value = true
    try {
      await cancelReplenishOrder(order.value.id, result.value || undefined)
      ElMessage.success(t('page.replenishOrder.cancelSuccess'))
      await loadDetail()
    } finally {
      acting.value = false
    }
  }

  const onDelete = async () => {
    if (!order.value) return
    await ElMessageBox.confirm(
      t('page.replenishOrder.deleteConfirm'),
      t('page.replenishOrder.delete'),
      {
        type: 'warning'
      }
    )
    acting.value = true
    try {
      await deleteReplenishOrder(order.value.id)
      ElMessage.success(t('page.replenishOrder.deleteSuccess'))
      router.push('/inventory/replenish-order')
    } finally {
      acting.value = false
    }
  }

  // ---------------------------------------------------------------- 审批 / 到款

  const approveState = reactive({
    visible: false,
    node: 'first' as 'first' | 'final',
    approve: true,
    saving: false,
    scope: 'items' as 'items' | 'osn' | 'msn' | 'all',
    remark: '',
    repayAmount: undefined as number | undefined,
    repayDate: '' as string,
    repayRemark: ''
  })

  const openApprove = (node: 'first' | 'final', approve: boolean) => {
    approveState.node = node
    approveState.approve = approve
    approveState.saving = false
    approveState.scope = 'items'
    approveState.remark = ''
    approveState.repayAmount = order.value?.repayAmount ?? undefined
    approveState.repayDate = order.value?.repayDate || ''
    approveState.repayRemark = ''
    approveState.visible = true
  }

  /** 该条码当前能否由我审核：返回 'first' / 'final' / null */
  const rowAuditNode = (row: ReplenishItemRow): 'first' | 'final' | null => {
    if (row.auditStatus === 'PENDING_FIRST' && canAuditFirst.value) return 'first'
    if (row.auditStatus === 'PENDING_FINAL' && canAuditFinal.value) return 'final'
    return null
  }

  /** 行内审核：只勾选该条码后打开审批弹窗 */
  const openRowApprove = async (row: ReplenishItemRow, approve: boolean) => {
    const node = rowAuditNode(row)
    if (!node) return
    tableRef.value?.clearSelection()
    await nextTick()
    tableRef.value?.toggleRowSelection(row, true)
    await nextTick()
    selected.value = [row]
    openApprove(node, approve)
  }

  const scopePayload = () => {
    switch (approveState.scope) {
      case 'osn':
        return { osns: selectedOsns.value }
      case 'msn':
        return { msns: selectedMsns.value }
      case 'all':
        return {}
      default:
        return { itemIds: selected.value.map((row) => row.id) }
    }
  }

  const submitApprove = async () => {
    if (!order.value) return
    if (!approveState.approve && !approveState.remark.trim()) {
      ElMessage.warning(t('page.replenishOrder.rejectReasonRequired'))
      return
    }
    if (approveState.scope !== 'all' && !selected.value.length) {
      ElMessage.warning(t('page.replenishOrder.scopeEmpty'))
      return
    }
    if (approveState.node === 'final' && approveState.approve) {
      if (!approveState.repayAmount || approveState.repayAmount <= 0 || !approveState.repayDate) {
        ElMessage.warning(t('page.replenishOrder.repayRequired'))
        return
      }
    }
    approveState.saving = true
    try {
      const payload = {
        approve: approveState.approve,
        remark: approveState.remark.trim(),
        items: changedItems(),
        repayAmount: approveState.approve ? approveState.repayAmount : undefined,
        repayDate: approveState.approve ? approveState.repayDate || undefined : undefined,
        repayRemark: approveState.repayRemark,
        repayStatus:
          approveState.node === 'final' && approveState.approve ? ('PAID' as const) : undefined,
        ...scopePayload()
      }
      if (approveState.node === 'first') {
        await approveReplenishFirst(order.value.id, payload)
      } else {
        await approveReplenishFinal(order.value.id, payload)
      }
      ElMessage.success(t('page.replenishOrder.approveSuccess'))
      approveState.visible = false
      await loadDetail()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.replenishOrder.approveFailed'))
    } finally {
      approveState.saving = false
    }
  }

  const repayState = reactive({
    visible: false,
    saving: false,
    amount: undefined as number | undefined,
    date: '',
    remark: ''
  })

  const openRepay = () => {
    repayState.visible = true
    repayState.saving = false
    repayState.amount = order.value?.repayAmount ?? undefined
    repayState.date = order.value?.repayDate || ''
    repayState.remark = ''
  }

  const submitRepay = async () => {
    if (!order.value) return
    if (!repayState.amount || repayState.amount <= 0 || !repayState.date) {
      ElMessage.warning(t('page.replenishOrder.repayRequired'))
      return
    }
    repayState.saving = true
    try {
      await registerReplenishRepay(order.value.id, {
        approve: true,
        remark: '',
        items: [],
        repayAmount: repayState.amount,
        repayDate: repayState.date,
        repayRemark: repayState.remark,
        repayStatus: 'PAID'
      })
      ElMessage.success(t('page.replenishOrder.repaySaved'))
      repayState.visible = false
      await loadDetail()
    } finally {
      repayState.saving = false
    }
  }

  // ---------------------------------------------------------------- 备注 / 到货 / 删除 / 不可补

  const remarkState = reactive({
    visible: false,
    saving: false,
    id: 0,
    target: '',
    remark: ''
  })

  const openRemark = (row: ReplenishItemRow) => {
    remarkState.id = row.id
    remarkState.remark = row.remark || ''
    remarkState.target = rowTarget(row)
    remarkState.visible = true
  }

  const saveRemark = async () => {
    remarkState.saving = true
    try {
      await updateReplenishItemRemark(remarkState.id, remarkState.remark)
      ElMessage.success(t('page.replenishOrder.remarkSaved'))
      remarkState.visible = false
      await loadDetail()
    } finally {
      remarkState.saving = false
    }
  }

  const arrivalState = reactive({
    visible: false,
    saving: false,
    batch: false,
    id: 0,
    qty: 0,
    target: '',
    arrivalStatus: 'PENDING_AUDIT' as ReplenishArrivalStatus,
    arrivalQty: 0,
    arrivalReason: '',
    useReplenishQty: false
  })

  const openArrival = (row: ReplenishItemRow) => {
    if (!canSetArrival(row)) {
      ElMessage.warning(t('page.replenishOrder.arrivalNeedApproved'))
      return
    }
    arrivalState.batch = false
    arrivalState.id = row.id
    arrivalState.qty = row.qty
    arrivalState.target = rowTarget(row)
    arrivalState.useReplenishQty = false
    // 「待审核」不可选：未维护过的条码打开时默认落到「补货中」
    arrivalState.arrivalStatus = (
      row.arrivalStatus && row.arrivalStatus !== 'PENDING_AUDIT'
        ? row.arrivalStatus
        : 'REPLENISHING'
    ) as ReplenishArrivalStatus
    // 到货数量默认取补货数量
    arrivalState.arrivalQty = row.qty
    arrivalState.arrivalReason = row.arrivalReason || ''
    arrivalState.visible = true
  }

  const openBatchArrival = () => {
    if (!approvedSelected.value.length) {
      ElMessage.warning(t('page.replenishOrder.arrivalNeedApproved'))
      return
    }
    arrivalState.batch = true
    arrivalState.id = 0
    arrivalState.qty = 0
    arrivalState.target = ''
    arrivalState.arrivalStatus = 'REPLENISHING'
    // 批量默认取第一条的补货数量，可再手动调整
    arrivalState.arrivalQty = approvedSelected.value[0]?.qty ?? 0
    arrivalState.arrivalReason = ''
    arrivalState.useReplenishQty = false
    arrivalState.visible = true
  }

  const saveArrival = async () => {
    if (!order.value) return
    if (arrivalState.arrivalStatus === 'CANCELLED' && !arrivalState.arrivalReason.trim()) {
      ElMessage.warning(t('page.replenishItem.arrivalReasonRequired'))
      return
    }
    arrivalState.saving = true
    try {
      if (arrivalState.batch) {
        if (!approvedSelected.value.length) {
          ElMessage.warning(t('page.replenishOrder.arrivalNeedApproved'))
          return
        }
        await batchUpdateReplenishItemArrival(order.value.id, {
          itemIds: approvedSelected.value.map((row) => row.id),
          arrivalStatus: arrivalState.arrivalStatus,
          arrivalQty: arrivalState.useReplenishQty ? 0 : arrivalState.arrivalQty || 0,
          arrivalReason: arrivalState.arrivalReason.trim(),
          useReplenishQty: arrivalState.useReplenishQty
        })
      } else {
        await updateReplenishItemArrival(arrivalState.id, {
          arrivalStatus: arrivalState.arrivalStatus,
          arrivalQty: arrivalState.arrivalQty || 0,
          arrivalReason: arrivalState.arrivalReason.trim()
        })
      }
      ElMessage.success(t('page.replenishOrder.arrivalSaved'))
      arrivalState.visible = false
      await loadDetail()
    } finally {
      arrivalState.saving = false
    }
  }

  const removeItems = async (itemIds: number[]) => {
    if (!order.value || !itemIds.length) return
    const result = await deleteReplenishItems(order.value.id, { itemIds })
    ElMessage.success(
      result?.message || t('page.replenishOrder.deleteItemsDone', { n: itemIds.length })
    )
    await loadDetail()
  }

  const onDeleteRow = async (row: ReplenishItemRow) => {
    await ElMessageBox.confirm(
      t('page.replenishOrder.deleteItemsConfirm', { n: 1 }),
      t('page.replenishOrder.deleteItem'),
      { type: 'warning' }
    )
    await removeItems([row.id])
  }

  const onBatchDelete = async () => {
    const ids = selected.value.map((row) => row.id)
    if (!ids.length) return
    await ElMessageBox.confirm(
      t('page.replenishOrder.deleteItemsConfirm', { n: ids.length }),
      t('page.replenishOrder.batchDelete'),
      { type: 'warning' }
    )
    await removeItems(ids)
  }

  const onNonReplenishable = async () => {
    if (!order.value || !selected.value.length) return
    await setNonReplenishable(selected.value)
  }

  const setNonReplenishable = async (rows: ReplenishItemRow[]) => {
    if (!order.value || !rows.length) return
    const osns = [...new Set(rows.map((row) => (row.osn || '').trim()).filter(Boolean))]
    await ElMessageBox.confirm(
      t('page.replenishOrder.nonReplenishableConfirm', { n: rows.length, m: osns.length }),
      t('page.replenishOrder.nonReplenishableTitle'),
      {
        type: 'warning',
        message: t('page.replenishOrder.nonReplenishableTip')
      }
    )
    const result = await setReplenishItemsNonReplenishable(order.value.id, {
      itemIds: rows.map((row) => row.id)
    })
    ElMessage.success(result?.message || t('page.replenishOrder.nonReplenishableDone'))
    await loadDetail()
  }

  const onNonReplenishableRow = async (row: ReplenishItemRow) => {
    await setNonReplenishable([row])
  }

  onMounted(loadDetail)
</script>

<style scoped lang="scss">
  .replenish-detail {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .head-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    flex-wrap: wrap;
  }

  .head-left {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .head-title {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .order-no {
    font-size: 18px;
    font-weight: 600;
  }

  .head-sub {
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }

  .head-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .summary-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px;
    margin-top: 14px;
  }

  .summary-item {
    padding: 10px 14px;
    border-radius: 8px;
    border: 1px solid var(--el-border-color-lighter);
    background: var(--el-bg-color-overlay);
    display: flex;
    flex-direction: column;
    gap: 4px;

    .label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    strong {
      font-size: 18px;
    }

    &.is-danger {
      border-color: var(--el-color-danger-light-5);
    }

    &.is-warning {
      border-color: var(--el-color-warning-light-5);
    }
  }

  .repay-amount {
    margin-left: 8px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .reject-reason {
    color: var(--el-color-danger);
  }

  .card-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .head-tip {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .batch-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
  }

  .batch-left,
  .batch-right {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .selected-count {
    font-size: 13px;
    color: var(--el-text-color-regular);
  }

  .arrival-qty {
    margin-left: 6px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .muted {
    color: var(--el-text-color-placeholder);
  }

  .logs-title {
    margin: 18px 0 8px;
    font-weight: 600;
  }

  .logs {
    padding-left: 4px;
  }

  .log-line {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .log-operator {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .log-detail {
    font-size: 12px;
    color: var(--el-text-color-regular);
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

  .mb-3 {
    margin-bottom: 12px;
  }
</style>
