<!-- 线下业务对账：月度汇总 -->
<template>
  <div class="recon-overview">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.offlineRecon.period')">
          <ElSelect v-model="period" style="width: 160px" @change="loadSummary">
            <ElOption v-for="p in periods" :key="p" :label="p" :value="p" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="loadSummary">
            {{ $t('page.common.search') }}
          </ElButton>
          <ElButton
            v-if="canImportPerm"
            :type="importOpen ? 'info' : 'primary'"
            plain
            @click="importOpen = !importOpen"
          >
            {{ importOpen ? $t('page.offlineRecon.hideImport') : $t('page.offlineRecon.openImport') }}
          </ElButton>
          <ElButton v-if="batch?.id && canDelete" type="danger" plain @click="onDeleteBatch">
            {{ $t('page.offlineRecon.deleteBatch') }}
          </ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElCard v-if="importOpen" class="import-card" shadow="never">
      <div class="card-head">
        <h3>{{ $t('page.offlineRecon.importTitle') }}</h3>
        <span class="card-tip">{{ $t('page.offlineRecon.importTip') }}</span>
      </div>
      <ElForm class="import-form" inline @submit.prevent>
        <ElFormItem :label="$t('page.offlineRecon.period')">
          <ElDatePicker
            v-model="importForm.period"
            type="month"
            value-format="YYYY-MM"
            :placeholder="$t('page.offlineRecon.periodPlaceholder')"
            style="width: 150px"
          />
        </ElFormItem>
        <ElFormItem v-for="slot in uploadSlots" :key="slot.key">
          <ElUpload
            :auto-upload="false"
            :show-file-list="false"
            accept=".xlsx,.xls"
            :on-change="(file: UploadFile) => onPick(slot.key, file)"
          >
            <ElButton :type="files[slot.key] ? 'success' : 'default'" plain>
              {{ $t(`page.offlineRecon.${slot.labelKey}`) }}
            </ElButton>
          </ElUpload>
          <span
            v-if="files[slot.key]"
            class="file-name"
            :title="files[slot.key]?.name"
            @click="onRemove(slot.key)"
          >
            {{ files[slot.key]?.name }}
          </span>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="success" :loading="importing" :disabled="!canImport" @click="onImport">
            {{ $t('page.offlineRecon.runImport') }}
          </ElButton>
        </ElFormItem>
      </ElForm>
      <ElAlert
        v-if="importResult"
        :title="importResult"
        :type="importFailed ? 'error' : 'success'"
        show-icon
        :closable="false"
        class="import-result"
      />
    </ElCard>

    <ElCard v-if="batch?.id" class="batch-card" shadow="never">
      <div class="batch-grid">
        <div class="batch-item">
          <span class="batch-label">{{ $t('page.offlineRecon.rawFile') }}</span>
          <span class="batch-value" :title="batch.rawFileName">{{ batch.rawFileName || '-' }}</span>
        </div>
        <div class="batch-item">
          <span class="batch-label">{{ $t('page.offlineRecon.tmallFile') }}</span>
          <span class="batch-value" :title="batch.tmallFileName">
            {{ batch.tmallFileName || '-' }}
          </span>
        </div>
        <div class="batch-item">
          <span class="batch-label">{{ $t('page.offlineRecon.vipFile') }}</span>
          <span class="batch-value" :title="batch.vipFileName">{{ batch.vipFileName || '-' }}</span>
        </div>
        <div class="batch-item">
          <span class="batch-label">{{ $t('page.offlineRecon.manualFile') }}</span>
          <span class="batch-value" :title="batch.manualFileName">
            {{ batch.manualFileName || '-' }}
          </span>
        </div>
        <div class="batch-item">
          <span class="batch-label">{{ $t('page.common.operator') }}</span>
          <span class="batch-value">{{ batch.createdBy || '-' }}</span>
        </div>
        <div class="batch-item">
          <span class="batch-label">{{ $t('page.common.createdAt') }}</span>
          <span class="batch-value">{{ batch.createTime || '-' }}</span>
        </div>
      </div>
    </ElCard>

    <div v-loading="loading" class="recon-body">
      <ElCard v-if="!loading && !batch?.id" shadow="never" class="empty-card">
        <ElEmpty :description="$t('page.offlineRecon.emptyText')" />
      </ElCard>

      <template v-else-if="summary">
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.offlineRecon.detailRows') }}</div>
            <div class="kpi-value">{{ intText(totals.orderCount) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.offlineRecon.detailRowsSub', {
                  shop: intText(totals.shopCount),
                  manual: intText(totals.manualCount)
                })
              }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.offlineRecon.payableTotal') }}</div>
            <div class="kpi-value">¥{{ money(totals.payableTotal) }}</div>
            <div class="kpi-sub">{{ $t('page.offlineRecon.payableSub') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.offlineRecon.paidTotal') }}</div>
            <div class="kpi-value">¥{{ money(totals.paidTotal) }}</div>
            <div class="kpi-sub">
              {{ $t('page.offlineRecon.refundSub', { amount: money(totals.refundTotal) }) }}
            </div>
          </div>
          <div class="kpi-card kpi-amount">
            <div class="kpi-label">{{ $t('page.offlineRecon.finalPaidTotal') }}</div>
            <div class="kpi-value">¥{{ money(totals.finalPaidTotal) }}</div>
            <div class="kpi-sub">{{ $t('page.offlineRecon.finalPaidSub') }}</div>
          </div>
          <div class="kpi-card kpi-commission">
            <div class="kpi-label">{{ $t('page.offlineRecon.commissionTotal') }}</div>
            <div class="kpi-value">¥{{ money(totals.commissionTotal) }}</div>
            <div class="kpi-sub">{{ $t('page.offlineRecon.commissionSub') }}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">{{ $t('page.offlineRecon.refundCount') }}</div>
            <div class="kpi-value">{{ intText(totals.refundCount) }}</div>
            <div class="kpi-sub">
              {{
                $t('page.offlineRecon.matchSub', {
                  matched: intText(totals.matchedCount),
                  unmatched: intText(totals.unmatchedCount),
                  excluded: intText(totals.excludedCount)
                })
              }}
            </div>
          </div>
        </div>

        <div class="table-row">
          <ElCard shadow="never" class="table-card">
            <div class="card-head">
              <h3>{{ $t('page.offlineRecon.platformTitle') }}</h3>
              <span class="card-tip">{{ $t('page.offlineRecon.platformTip') }}</span>
            </div>
            <ElTable :data="summary.platforms" border stripe>
              <ElTableColumn
                prop="platform"
                :label="$t('page.offlineRecon.platform')"
                min-width="110"
                :formatter="(_r: any, _c: any, v: string) => platformLabel(v)"
              />
              <ElTableColumn
                prop="orderCount"
                :label="$t('page.offlineRecon.colOrderCount')"
                min-width="90"
                align="right"
              />
              <ElTableColumn
                prop="refundCount"
                :label="$t('page.offlineRecon.colRefundCount')"
                min-width="90"
                align="right"
              />
              <ElTableColumn
                prop="payableTotal"
                :label="$t('page.offlineRecon.colPayable')"
                min-width="120"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
              <ElTableColumn
                prop="paidTotal"
                :label="$t('page.offlineRecon.colPaid')"
                min-width="120"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
              <ElTableColumn
                prop="finalPaidTotal"
                :label="$t('page.offlineRecon.colFinalPaid')"
                min-width="130"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
              <ElTableColumn
                prop="commissionTotal"
                :label="$t('page.offlineRecon.colCommission')"
                min-width="120"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
            </ElTable>
          </ElCard>

          <ElCard shadow="never" class="table-card">
            <div class="card-head">
              <h3>{{ $t('page.offlineRecon.refundTitle') }}</h3>
              <span class="card-tip">{{ $t('page.offlineRecon.refundTip') }}</span>
            </div>
            <ElTable :data="summary.statuses" border stripe>
              <ElTableColumn
                prop="status"
                :label="$t('page.offlineRecon.refundStatus')"
                min-width="120"
                :formatter="(_r: any, _c: any, v: string) => refundLabel(v)"
              />
              <ElTableColumn
                prop="orderCount"
                :label="$t('page.offlineRecon.colOrderCount')"
                min-width="100"
                align="right"
              />
              <ElTableColumn
                :label="$t('page.offlineRecon.colShare')"
                min-width="100"
                align="right"
                :formatter="(r: any) => shareText(r.orderCount, totals.orderCount)"
              />
              <ElTableColumn
                prop="amount"
                :label="$t('page.offlineRecon.colFinalPaid')"
                min-width="140"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
            </ElTable>
          </ElCard>
        </div>

        <ElCard shadow="never" class="table-card">
          <div class="card-head">
            <h3>{{ $t('page.offlineRecon.storeTitle') }}</h3>
            <span class="card-tip">{{ $t('page.offlineRecon.storeTip') }}</span>
          </div>
          <div ref="storeTableWrapRef">
            <ElTable
              :data="summary.stores"
              border
              stripe
              :max-height="storeMaxHeight"
              show-summary
              :summary-method="reconStoreSummary"
            >
              <ElTableColumn type="index" label="#" width="60" />
              <ElTableColumn
                prop="storeName"
                :label="$t('page.offlineRecon.store')"
                min-width="200"
                show-overflow-tooltip
              />
              <ElTableColumn
                prop="managerName"
                :label="$t('page.offlineRecon.manager')"
                min-width="110"
              >
                <template #default="{ row }">{{ row.managerName || '-' }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="orderCount"
                :label="$t('page.offlineRecon.colOrderCount')"
                min-width="90"
                align="right"
              />
              <ElTableColumn
                prop="refundCount"
                :label="$t('page.offlineRecon.colRefundCount')"
                min-width="90"
                align="right"
              />
              <ElTableColumn
                prop="payableTotal"
                :label="$t('page.offlineRecon.colPayable')"
                min-width="120"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
              <ElTableColumn
                prop="paidTotal"
                :label="$t('page.offlineRecon.colPaid')"
                min-width="120"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
              <ElTableColumn
                prop="finalPaidTotal"
                :label="$t('page.offlineRecon.colFinalPaid')"
                min-width="130"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
              <ElTableColumn
                prop="commissionRate"
                :label="$t('page.offlineRecon.commissionRate')"
                min-width="100"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => rateText(v)"
              />
              <ElTableColumn
                prop="commissionTotal"
                :label="$t('page.offlineRecon.colCommission')"
                min-width="120"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
            </ElTable>
          </div>
        </ElCard>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { ElMessage, ElMessageBox, type UploadFile } from 'element-plus'
  import {
    deleteReconBatch,
    fetchReconBatches,
    fetchReconSummary,
    importRecon,
    type ReconBatch,
    type ReconSummary,
    type ReconTotals
  } from '@/api/offline-recon'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import {
    intText,
    money,
    platformLabel,
    rateText,
    reconStoreSummary,
    refundLabel,
    shareText
  } from './modules/format'

  defineOptions({ name: 'OfflineReconOverview' })

  const EMPTY_TOTALS: ReconTotals = {
    orderCount: 0,
    shopCount: 0,
    manualCount: 0,
    matchedCount: 0,
    unmatchedCount: 0,
    refundCount: 0,
    excludedCount: 0,
    payableTotal: 0,
    paidTotal: 0,
    refundTotal: 0,
    finalPaidTotal: 0,
    commissionTotal: 0
  }

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canImportPerm = computed(() => hasPermission('offline-recon:overview:import'))
  const canDelete = computed(() => hasPermission('offline-recon:overview:delete'))

  const loading = ref(false)
  const importing = ref(false)
  const importOpen = ref(false)
  const periods = ref<string[]>([])
  const period = ref('')
  const summary = ref<ReconSummary | null>(null)
  const importResult = ref('')
  const importFailed = ref(false)

  type FileSlotKey = 'raw' | 'tmall' | 'vip' | 'manual'

  const uploadSlots: { key: FileSlotKey; labelKey: string }[] = [
    { key: 'raw', labelKey: 'rawFile' },
    { key: 'tmall', labelKey: 'tmallFile' },
    { key: 'vip', labelKey: 'vipFile' },
    { key: 'manual', labelKey: 'manualFile' }
  ]

  const files = reactive<Record<FileSlotKey, File | null>>({
    raw: null,
    tmall: null,
    vip: null,
    manual: null
  })
  const importForm = reactive({ period: '' })

  const batch = computed<ReconBatch | null>(() => summary.value?.batch ?? null)
  const totals = computed(() => summary.value?.totals ?? EMPTY_TOTALS)
  const storeTableWrapRef = ref<HTMLElement>()
  const { maxHeight: storeMaxHeight } = useTableAutoHeight(storeTableWrapRef)

  const canImport = computed(
    () => !!importForm.period && !!files.raw && !!files.tmall && !importing.value
  )

  const loadBatches = async () => {
    const res = await fetchReconBatches()
    const list = res || []
    periods.value = Array.from(new Set(list.map((item) => item.period)))
    if (!period.value) period.value = periods.value[0] || ''
  }

  const loadSummary = async () => {
    if (!period.value) {
      summary.value = null
      return
    }
    loading.value = true
    try {
      const res = await fetchReconSummary(period.value)
      summary.value = res || null
      importForm.period = period.value
    } catch (error: any) {
      ElMessage.error(error?.message || t('page.offlineRecon.loadFailed'))
    } finally {
      loading.value = false
    }
  }

  const onPick = (key: FileSlotKey, file: UploadFile) => {
    if (file.raw) files[key] = file.raw
  }

  const onRemove = (key: FileSlotKey) => {
    files[key] = null
  }

  const onImport = async () => {
    if (!canImport.value) return
    importing.value = true
    importFailed.value = false
    importResult.value = ''
    try {
      const res = await importRecon({
        period: importForm.period,
        rawFile: files.raw as File,
        tmallFile: files.tmall as File,
        vipFile: files.vip,
        manualFile: files.manual
      })
      const created = res as unknown as ReconBatch
      importResult.value = t('page.offlineRecon.importSuccess', {
        rows: created.rawCount + created.manualCount,
        matched: created.matchedCount,
        unmatched: created.unmatchedCount,
        amount: money(created.finalPaidTotal),
        commission: money(created.commissionTotal)
      })
      ElMessage.success(t('page.offlineRecon.importDone'))
      period.value = created.period
      await loadBatches()
      await loadSummary()
    } catch (error: any) {
      importFailed.value = true
      importResult.value = error?.message || t('page.offlineRecon.importFailed')
    } finally {
      importing.value = false
    }
  }

  const onDeleteBatch = async () => {
    if (!batch.value?.id) return
    try {
      await ElMessageBox.confirm(
        t('page.offlineRecon.deleteBatchConfirm', { period: batch.value.period }),
        t('page.common.confirm'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    try {
      await deleteReconBatch(batch.value.id)
      ElMessage.success(t('page.common.operationSuccess'))
      summary.value = null
      await loadBatches()
      await loadSummary()
    } catch (error: any) {
      ElMessage.error(error?.message || t('page.common.operationFailed'))
    }
  }

  onMounted(async () => {
    await loadBatches()
    await loadSummary()
  })
</script>

<style scoped lang="scss" src="./overview.scss"></style>
