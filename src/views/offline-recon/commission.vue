<!-- 线下业务对账：门店提成配置与分析 -->
<template>
  <div class="recon-commission">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.offlineRecon.period')">
          <ElSelect v-model="period" style="width: 150px" @change="load">
            <ElOption v-for="p in periods" :key="p" :label="p" :value="p" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="load">
            {{ $t('page.common.search') }}
          </ElButton>
        </ElFormItem>
        <ElFormItem>
          <span class="rate-tip">{{ $t('page.offlineRecon.commissionFormula') }}</span>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <div v-loading="loading" class="commission-body">
      <ElCard shadow="never" class="table-card">
        <div class="card-head">
          <h3>{{ $t('page.offlineRecon.storeTitle') }}</h3>
          <span class="card-tip">{{ $t('page.offlineRecon.storeTip') }}</span>
        </div>
                <ArtTableHeader
          :loading="loading"
          layout="refresh,size,fullscreen,columns,settings"
          @refresh="load"
        />
<ElTable
          v-if="stats.length"
          :data="stats"
          border
          stripe
          show-summary
          :summary-method="reconStoreSummary"
        >
          <ElTableColumn type="expand">
            <template #default="{ row }">
              <div class="store-form">
                <ElForm inline label-width="0" @submit.prevent>
                  <ElFormItem>
                    <span class="form-label">{{ $t('page.offlineRecon.manager') }}</span>
                    <ElInput
                      v-model="drafts[keyOf(row)].managerName"
                      :disabled="!editable(row)"
                      style="width: 140px"
                      :placeholder="$t('page.offlineRecon.managerPlaceholder')"
                    />
                  </ElFormItem>
                  <ElFormItem>
                    <span class="form-label">{{ $t('page.offlineRecon.commissionRate') }}</span>
                    <ElInputNumber
                      v-model="drafts[keyOf(row)].commissionRate"
                      :disabled="!editable(row)"
                      :min="0"
                      :max="2"
                      :step="0.01"
                      :precision="4"
                      style="width: 130px"
                    />
                  </ElFormItem>
                  <ElFormItem>
                    <span class="form-label">{{ $t('page.common.remark') }}</span>
                    <ElInput
                      v-model="drafts[keyOf(row)].remark"
                      :disabled="!editable(row)"
                      style="width: 220px"
                      maxlength="255"
                    />
                  </ElFormItem>
                  <ElFormItem>
                    <ElButton
                      type="primary"
                      size="small"
                      :disabled="!editable(row) || saving === keyOf(row)"
                      :loading="saving === keyOf(row)"
                      @click="onSave(row)"
                    >
                      {{ $t('page.common.save') }}
                    </ElButton>
                    <ElButton size="small" :disabled="!editable(row)" @click="resetDraft(row)">
                      {{ $t('page.common.reset') }}
                    </ElButton>
                  </ElFormItem>
                </ElForm>
                <span v-if="!editable(row)" class="form-tip">
                  {{ $t('page.offlineRecon.unregisteredTip') }}
                </span>
              </div>
            </template>
          </ElTableColumn>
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
          >
            <template #default="{ row }">
              <span class="commission-value">¥{{ money(row.commissionTotal) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.offlineRecon.colCommissionShare')"
            min-width="100"
            align="right"
            :formatter="(row: any) => shareText(row.commissionTotal, commissionTotal)"
          />
          <ElTableColumn :label="$t('page.common.status')" min-width="110" align="center">
            <template #default="{ row }">
              <ElTag size="small" :type="editable(row) ? 'success' : 'info'">
                {{ editable(row) ? $t('page.offlineRecon.registered') : $t('page.offlineRecon.unregistered') }}
              </ElTag>
            </template>
          </ElTableColumn>
        </ElTable>
        <ElEmpty v-else :description="$t('page.offlineRecon.emptyDetail')" />
      </ElCard>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { ElMessage } from 'element-plus'
  import {
    fetchReconBatches,
    fetchReconStores,
    updateReconStore,
    type ReconStoreConfig,
    type ReconStoreStat
  } from '@/api/offline-recon'
  import { usePermission } from '@/hooks/core/usePermission'
  import { money, rateText, reconStoreSummary, shareText } from './modules/format'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'OfflineReconCommission' })

  interface Draft {
    managerName: string
    commissionRate: number
    remark: string
  }

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canEdit = computed(() => hasPermission('offline-recon:commission:edit'))

  /** 与后端 OfflineReconStoreEntity.DEFAULT_COMMISSION_RATE 一致 */
  const DEFAULT_RATE = 0.05

  const loading = ref(false)
  const saving = ref('')
  const periods = ref<string[]>([])
  const period = ref('')
  const stores = ref<ReconStoreConfig[]>([])
  const stats = ref<ReconStoreStat[]>([])
  const drafts = reactive<Record<string, Draft>>({})

  const editable = (row: ReconStoreStat) => canEdit.value && !!row.storeId

  const keyOf = (row: ReconStoreStat) => `store-${row.storeId ?? `name-${row.storeName}`}`

  const commissionTotal = computed(() =>
    stats.value.reduce((acc, item) => acc + Number(item.commissionTotal || 0), 0)
  )

  const syncDrafts = () => {
    const byId = new Map(stores.value.map((item) => [item.id, item]))
    stats.value.forEach((row) => {
      const config = row.storeId ? byId.get(row.storeId) : undefined
      drafts[keyOf(row)] = {
        managerName: config?.managerName ?? row.managerName ?? '',
        commissionRate: Number(config?.commissionRate ?? row.commissionRate ?? DEFAULT_RATE),
        remark: config?.remark ?? ''
      }
    })
  }

  const resetDraft = (row: ReconStoreStat) => {
    const config = row.storeId ? stores.value.find((item) => item.id === row.storeId) : undefined
    drafts[keyOf(row)] = {
      managerName: config?.managerName ?? row.managerName ?? '',
      commissionRate: Number(config?.commissionRate ?? row.commissionRate ?? DEFAULT_RATE),
      remark: config?.remark ?? ''
    }
  }

  const load = async () => {
    loading.value = true
    try {
      const res = await fetchReconStores(period.value || undefined)
      stores.value = res?.stores || []
      stats.value = res?.stats || []
      syncDrafts()
    } catch (error: any) {
      ElMessage.error(error?.message || t('page.offlineRecon.loadFailed'))
    } finally {
      loading.value = false
    }
  }

  const onSave = async (row: ReconStoreStat) => {
    if (!row.storeId) return
    const draft = drafts[keyOf(row)]
    saving.value = keyOf(row)
    try {
      await updateReconStore(row.storeId, {
        managerName: draft.managerName.trim(),
        commissionRate: draft.commissionRate,
        remark: draft.remark.trim()
      })
      ElMessage.success(t('page.offlineRecon.saveRateSuccess'))
      await load()
    } catch (error: any) {
      ElMessage.error(error?.message || t('page.common.operationFailed'))
    } finally {
      saving.value = ''
    }
  }

  onMounted(async () => {
    const res = await fetchReconBatches()
    const list = res || []
    periods.value = Array.from(new Set(list.map((item) => item.period)))
    period.value = periods.value[0] || ''
    await load()
  })
</script>

<style scoped lang="scss">
  .recon-commission {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .filter-card {
    :deep(.el-card__body) {
      padding: 14px 16px 4px;
    }
  }

  .card-head {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 12px;

    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
    }

    .card-tip {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .rate-tip {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .commission-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 200px;
  }

  .table-card {
    :deep(.el-card__body) {
      padding: 14px 16px;
    }
  }

  .store-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 16px;
    padding: 8px 16px;

    .form-label {
      margin-right: 6px;
      font-size: 13px;
      color: var(--el-text-color-secondary);
    }

    .form-tip {
      font-size: 12px;
      color: var(--el-color-warning);
    }
  }

  .commission-value {
    color: #b26a00;
    font-weight: 600;
  }
</style>
