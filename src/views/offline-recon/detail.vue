<!-- 线下业务对账：订单明细 -->
<template>
  <div class="recon-detail">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.offlineRecon.period')">
          <ElSelect v-model="query.period" style="width: 130px" @change="onSearch">
            <ElOption v-for="p in periods" :key="p" :label="p" :value="p" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.offlineRecon.platform')">
          <ElSelect
            v-model="query.platform"
            clearable
            style="width: 120px"
            :placeholder="$t('page.offlineRecon.all')"
            @change="onSearch"
          >
            <ElOption :label="$t('page.offlineRecon.tmall')" value="TMALL" />
            <ElOption :label="$t('page.offlineRecon.vip')" value="VIP" />
            <ElOption :label="$t('page.offlineRecon.otherPlatform')" value="OTHER" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.offlineRecon.sourceType')">
          <ElSelect
            v-model="query.sourceType"
            clearable
            style="width: 130px"
            :placeholder="$t('page.offlineRecon.all')"
            @change="onSearch"
          >
            <ElOption :label="$t('page.offlineRecon.sourceShop')" value="SHOP" />
            <ElOption :label="$t('page.offlineRecon.sourceManual')" value="MANUAL" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.offlineRecon.matchStatus')">
          <ElSelect
            v-model="query.matchStatus"
            clearable
            style="width: 130px"
            :placeholder="$t('page.offlineRecon.all')"
            @change="onSearch"
          >
            <ElOption :label="$t('page.offlineRecon.matched')" value="MATCHED" />
            <ElOption :label="$t('page.offlineRecon.notFound')" value="NOT_FOUND" />
            <ElOption :label="$t('page.offlineRecon.duplicate')" value="DUPLICATE" />
            <ElOption :label="$t('page.offlineRecon.excluded')" value="EXCLUDED" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.offlineRecon.refundStatus')">
          <ElSelect
            v-model="query.refundStatus"
            clearable
            style="width: 130px"
            :placeholder="$t('page.offlineRecon.all')"
            @change="onSearch"
          >
            <ElOption :label="$t('page.offlineRecon.refundNone')" value="NONE" />
            <ElOption :label="$t('page.offlineRecon.refundPartial')" value="PARTIAL" />
            <ElOption :label="$t('page.offlineRecon.refunded')" value="REFUNDED" />
            <ElOption :label="$t('page.offlineRecon.unpaid')" value="UNPAID" />
            <ElOption :label="$t('page.offlineRecon.unknown')" value="UNKNOWN" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.offlineRecon.store')">
          <ElSelect
            v-model="query.storeName"
            clearable
            filterable
            style="width: 190px"
            :placeholder="$t('page.offlineRecon.all')"
            @change="onSearch"
          >
            <ElOption v-for="s in storeOptions" :key="s" :label="s" :value="s" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.offlineRecon.keyword')">
          <ElInput
            v-model="query.keyword"
            clearable
            :placeholder="$t('page.offlineRecon.keywordPlaceholder')"
            style="width: 200px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">
            {{ $t('page.common.search') }}
          </ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton
            v-if="canExport"
            type="success"
            plain
            :loading="exporting"
            @click="onExport"
          >
            {{ $t('page.offlineRecon.exportExcel') }}
          </ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <div v-loading="loading" class="detail-body">
      <ElCard v-if="!loading && !rows.length" shadow="never" class="empty-card">
        <ElEmpty :description="errorText || $t('page.offlineRecon.emptyDetail')" />
      </ElCard>

      <template v-else>
        <div class="totals-bar">
          <div class="totals-item">
            <span class="totals-label">{{ $t('page.offlineRecon.filteredRows') }}</span>
            <span class="totals-value">{{ intText(totals.orderCount) }}</span>
          </div>
          <div class="totals-item">
            <span class="totals-label">{{ $t('page.offlineRecon.colPayable') }}</span>
            <span class="totals-value">¥{{ money(totals.payableTotal) }}</span>
          </div>
          <div class="totals-item">
            <span class="totals-label">{{ $t('page.offlineRecon.colPaid') }}</span>
            <span class="totals-value">¥{{ money(totals.paidTotal) }}</span>
          </div>
          <div class="totals-item">
            <span class="totals-label">{{ $t('page.offlineRecon.colRefund') }}</span>
            <span class="totals-value refund">¥{{ money(totals.refundTotal) }}</span>
          </div>
          <div class="totals-item">
            <span class="totals-label">{{ $t('page.offlineRecon.colFinalPaid') }}</span>
            <span class="totals-value primary">¥{{ money(totals.finalPaidTotal) }}</span>
          </div>
          <div class="totals-item">
            <span class="totals-label">{{ $t('page.offlineRecon.colCommission') }}</span>
            <span class="totals-value commission">¥{{ money(totals.commissionTotal) }}</span>
          </div>
        </div>

        <ElCard shadow="never" class="table-card">
          <ArtTableHeader
            :loading="loading"
            layout="refresh,size,fullscreen,columns,settings"
            @refresh="onSearch"
          />
          <div ref="tableWrapRef">
<ElTable :data="rows" border stripe :max-height="maxHeight" row-key="id">
              <ElTableColumn type="expand">
                <template #default="{ row }">
                  <div class="expand-grid">
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colShopOrderNo') }}</span>
                      <span class="expand-value">{{ row.shopOrderNo || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colOutboundNo') }}</span>
                      <span class="expand-value">{{ row.outboundNo || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colMall') }}</span>
                      <span class="expand-value">{{ row.mall || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colWarehouse') }}</span>
                      <span class="expand-value">{{ row.warehouse || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colOrderStatus') }}</span>
                      <span class="expand-value">{{ row.orderStatus || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colPlatformStatus') }}</span>
                      <span class="expand-value">{{ row.platformStatus || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colExpressCompany') }}</span>
                      <span class="expand-value">{{ row.expressCompany || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colExpressStatus') }}</span>
                      <span class="expand-value">{{ row.expressStatus || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colPayTime') }}</span>
                      <span class="expand-value">{{ row.payTime || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colDispatchTime') }}</span>
                      <span class="expand-value">{{ row.dispatchTime || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colShipTime') }}</span>
                      <span class="expand-value">{{ row.shipTime || '-' }}</span>
                    </div>
                    <div class="expand-item">
                      <span class="expand-label">{{ $t('page.offlineRecon.colReceiver') }}</span>
                      <span class="expand-value">
                        {{ row.receiver || '-' }} {{ row.phone || '' }}
                      </span>
                    </div>
                    <div class="expand-item expand-full">
                      <span class="expand-label">{{ $t('page.offlineRecon.colAddress') }}</span>
                      <span class="expand-value">{{ row.address || '-' }}</span>
                    </div>
                    <div class="expand-item expand-full">
                      <span class="expand-label">{{ $t('page.offlineRecon.colRemark') }}</span>
                      <span class="expand-value">{{ row.remark || '-' }}</span>
                    </div>
                  </div>
                </template>
              </ElTableColumn>
              <ElTableColumn
                prop="originOrderNo"
                :label="$t('page.offlineRecon.colOriginOrderNo')"
                min-width="200"
                show-overflow-tooltip
              />
              <ElTableColumn
                :label="$t('page.offlineRecon.platform')"
                min-width="90"
                align="center"
              >
                <template #default="{ row }">
                  <ElTag size="small" :type="row.platform === 'TMALL' ? 'primary' : 'warning'">
                    {{ platformLabel(row.platform) }}
                  </ElTag>
                </template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.offlineRecon.sourceType')" min-width="90" align="center">
                <template #default="{ row }">{{ sourceLabel(row.sourceType) }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="storeName"
                :label="$t('page.offlineRecon.store')"
                min-width="180"
                show-overflow-tooltip
              />
              <ElTableColumn
                prop="styleNo"
                :label="$t('page.offlineRecon.colStyleNo')"
                min-width="120"
                show-overflow-tooltip
              >
                <template #default="{ row }">{{ row.styleNo || '-' }}</template>
              </ElTableColumn>
              <ElTableColumn
                prop="quantity"
                :label="$t('page.offlineRecon.colQuantity')"
                min-width="70"
                align="right"
              />
              <ElTableColumn
                prop="orderTotal"
                :label="$t('page.offlineRecon.colOrderTotal')"
                min-width="110"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
              <ElTableColumn
                prop="expressNo"
                :label="$t('page.offlineRecon.colExpressNo')"
                min-width="170"
                show-overflow-tooltip
              >
                <template #default="{ row }">{{ row.expressNo || '-' }}</template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.offlineRecon.matchStatus')" min-width="105" align="center">
                <template #default="{ row }">
                  <ElTag size="small" :type="matchTagType(row.matchStatus)">
                    {{ matchLabel(row.matchStatus) }}
                  </ElTag>
                </template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.offlineRecon.refundStatus')" min-width="105" align="center">
                <template #default="{ row }">
                  <ElTag size="small" :type="refundTagType(row.refundStatus)">
                    {{ refundLabel(row.refundStatus) }}
                  </ElTag>
                </template>
              </ElTableColumn>
              <ElTableColumn
                prop="payableAmount"
                :label="$t('page.offlineRecon.colPayable')"
                min-width="120"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
              <ElTableColumn
                prop="paidAmount"
                :label="$t('page.offlineRecon.colPaid')"
                min-width="120"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => money(v)"
              />
              <ElTableColumn
                prop="refundAmount"
                :label="$t('page.offlineRecon.colRefund')"
                min-width="110"
                align="right"
              >
                <template #default="{ row }">
                  <span :class="{ refund: Number(row.refundAmount) > 0 }">
                    {{ money(row.refundAmount) }}
                  </span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                prop="finalPaidAmount"
                :label="$t('page.offlineRecon.colFinalPaid')"
                min-width="130"
                align="right"
              >
                <template #default="{ row }">
                  <span class="final-amount">{{ money(row.finalPaidAmount) }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn
                prop="commissionRate"
                :label="$t('page.offlineRecon.commissionRate')"
                min-width="90"
                align="right"
                :formatter="(_r: any, _c: any, v: number) => rateText(v)"
              />
              <ElTableColumn
                prop="commissionAmount"
                :label="$t('page.offlineRecon.colCommission')"
                min-width="120"
                align="right"
              >
                <template #default="{ row }">
                  <span class="commission-amount">{{ money(row.commissionAmount) }}</span>
                </template>
              </ElTableColumn>
            </ElTable>
          </div>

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
        </ElCard>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { ElMessage } from 'element-plus'
  import {
    fetchReconBatches,
    fetchReconOrders,
    type ReconOrder,
    type ReconTotals
  } from '@/api/offline-recon'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import {
    intText,
    matchLabel,
    matchTagType,
    money,
    platformLabel,
    rateText,
    refundLabel,
    refundTagType,
    sourceLabel
  } from './modules/format'
  import {
    ANALYSIS_FORMATS,
    analysisNumber,
    type AnalysisSheet
  } from '@/utils/analysis-export'
  import { useAnalysisExport } from '@/hooks/core/useAnalysisExport'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'OfflineReconDetail' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('offline-recon:detail:export'))

  const loading = ref(false)
  const errorText = ref('')
  const periods = ref<string[]>([])
  const storeOptions = ref<string[]>([])
  const rows = ref<ReconOrder[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const totals = ref<ReconTotals>(emptyTotals())

  const query = reactive({
    period: '',
    platform: '',
    sourceType: '',
    matchStatus: '',
    refundStatus: '',
    storeName: '',
    keyword: ''
  })

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  function emptyTotals(): ReconTotals {
    return {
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
  }

  const loadOptions = async () => {
    const res = await fetchReconBatches()
    const list = res || []
    periods.value = Array.from(new Set(list.map((item) => item.period)))
    if (!query.period) query.period = periods.value[0] || ''
  }

  const loadRows = async () => {
    if (!query.period) {
      rows.value = []
      totals.value = emptyTotals()
      total.value = 0
      return
    }
    loading.value = true
    errorText.value = ''
    try {
      const res = await fetchReconOrders({
        period: query.period,
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        platform: query.platform || undefined,
        storeName: query.storeName || undefined,
        sourceType: query.sourceType || undefined,
        refundStatus: query.refundStatus || undefined,
        matchStatus: query.matchStatus || undefined,
        keyword: query.keyword.trim() || undefined
      })
      rows.value = res?.records || []
      total.value = res?.total || 0
      totals.value = res?.totals || emptyTotals()
      if (!storeOptions.value.length) {
        storeOptions.value = Array.from(
          new Set(rows.value.map((item) => item.storeName).filter(Boolean))
        )
      }
    } catch (error: any) {
      errorText.value = error?.message || t('page.offlineRecon.loadFailed')
      rows.value = []
      ElMessage.error(errorText.value)
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadRows()
  }

  const onReset = () => {
    query.platform = ''
    query.sourceType = ''
    query.matchStatus = ''
    query.refundStatus = ''
    query.storeName = ''
    query.keyword = ''
    onSearch()
  }

  const onPageChange = (page: number) => {
    pageNum.value = page
    loadRows()
  }

  const onSizeChange = (size: number) => {
    pageSize.value = size
    pageNum.value = 1
    loadRows()
  }

  /** 导出按当前筛选条件取全量，分页拉取避免一次请求过大 */
  const loadAllRows = async () => {
    const list: ReconOrder[] = []
    let page = 1
    const size = 500
    for (;;) {
      const res = await fetchReconOrders({
        period: query.period,
        pageNum: page,
        pageSize: size,
        platform: query.platform || undefined,
        storeName: query.storeName || undefined,
        sourceType: query.sourceType || undefined,
        refundStatus: query.refundStatus || undefined,
        matchStatus: query.matchStatus || undefined,
        keyword: query.keyword.trim() || undefined
      })
      const records = res?.records || []
      list.push(...records)
      if (records.length < size || list.length >= (res?.total || 0)) break
      page += 1
    }
    return list
  }

  const EXPORT_COLUMNS: { label: string; value: (row: ReconOrder) => string | number; format?: string }[] = [
    { label: 'period', value: (r) => r.period },
    { label: 'originOrderNo', value: (r) => r.originOrderNo },
    { label: 'shopOrderNo', value: (r) => r.shopOrderNo },
    { label: 'outboundNo', value: (r) => r.outboundNo },
    { label: 'platform', value: (r) => platformLabel(r.platform) },
    { label: 'sourceType', value: (r) => sourceLabel(r.sourceType) },
    { label: 'store', value: (r) => r.storeName },
    { label: 'styleNo', value: (r) => r.styleNo },
    { label: 'quantity', value: (r) => r.quantity, format: ANALYSIS_FORMATS.integer },
    { label: 'orderTotal', value: (r) => analysisNumber(r.orderTotal), format: ANALYSIS_FORMATS.amount },
    { label: 'payTime', value: (r) => r.payTime || '' },
    { label: 'dispatchTime', value: (r) => r.dispatchTime || '' },
    { label: 'shipTime', value: (r) => r.shipTime || '' },
    { label: 'orderStatus', value: (r) => r.orderStatus },
    { label: 'platformStatus', value: (r) => r.platformStatus },
    { label: 'warehouse', value: (r) => r.warehouse },
    { label: 'mall', value: (r) => r.mall },
    { label: 'receiver', value: (r) => r.receiver },
    { label: 'phone', value: (r) => r.phone },
    { label: 'address', value: (r) => r.address },
    { label: 'expressCompany', value: (r) => r.expressCompany },
    { label: 'expressNo', value: (r) => r.expressNo },
    { label: 'expressStatus', value: (r) => r.expressStatus },
    { label: 'matchStatus', value: (r) => matchLabel(r.matchStatus) },
    { label: 'refundStatus', value: (r) => refundLabel(r.refundStatus) },
    { label: 'payable', value: (r) => analysisNumber(r.payableAmount), format: ANALYSIS_FORMATS.amount },
    { label: 'paid', value: (r) => analysisNumber(r.paidAmount), format: ANALYSIS_FORMATS.amount },
    { label: 'refund', value: (r) => analysisNumber(r.refundAmount), format: ANALYSIS_FORMATS.amount },
    { label: 'finalPaid', value: (r) => analysisNumber(r.finalPaidAmount), format: ANALYSIS_FORMATS.amount },
    { label: 'commissionRate', value: (r) => analysisNumber(r.commissionRate * 100), format: ANALYSIS_FORMATS.percent },
    { label: 'commission', value: (r) => analysisNumber(r.commissionAmount), format: ANALYSIS_FORMATS.amount },
    { label: 'remark', value: (r) => r.remark }
  ]

  const exportLabelKeys: Record<string, string> = {
    period: 'page.offlineRecon.period',
    originOrderNo: 'page.offlineRecon.colOriginOrderNo',
    shopOrderNo: 'page.offlineRecon.colShopOrderNo',
    outboundNo: 'page.offlineRecon.colOutboundNo',
    platform: 'page.offlineRecon.platform',
    sourceType: 'page.offlineRecon.sourceType',
    store: 'page.offlineRecon.store',
    styleNo: 'page.offlineRecon.colStyleNo',
    quantity: 'page.offlineRecon.colQuantity',
    orderTotal: 'page.offlineRecon.colOrderTotal',
    payTime: 'page.offlineRecon.colPayTime',
    dispatchTime: 'page.offlineRecon.colDispatchTime',
    shipTime: 'page.offlineRecon.colShipTime',
    orderStatus: 'page.offlineRecon.colOrderStatus',
    platformStatus: 'page.offlineRecon.colPlatformStatus',
    warehouse: 'page.offlineRecon.colWarehouse',
    mall: 'page.offlineRecon.colMall',
    receiver: 'page.offlineRecon.colReceiver',
    phone: 'page.offlineRecon.colPhone',
    address: 'page.offlineRecon.colAddress',
    expressCompany: 'page.offlineRecon.colExpressCompany',
    expressNo: 'page.offlineRecon.colExpressNo',
    expressStatus: 'page.offlineRecon.colExpressStatus',
    matchStatus: 'page.offlineRecon.matchStatus',
    refundStatus: 'page.offlineRecon.refundStatus',
    payable: 'page.offlineRecon.colPayable',
    paid: 'page.offlineRecon.colPaid',
    refund: 'page.offlineRecon.colRefund',
    finalPaid: 'page.offlineRecon.colFinalPaid',
    commissionRate: 'page.offlineRecon.commissionRate',
    commission: 'page.offlineRecon.colCommission',
    remark: 'page.offlineRecon.colRemark'
  }

  const { exporting, exportExcel } = useAnalysisExport()

  const onExport = () => {
    if (!query.period) return
    exportExcel(`线下对账明细_${query.period}`, async () => {
      const list = await loadAllRows()
      if (!list.length) throw new Error(t('page.offlineRecon.emptyDetail'))
      const formats: Record<number, string> = {}
      EXPORT_COLUMNS.forEach((col, index) => {
        if (col.format) formats[index] = col.format
      })
      const detailSheet: AnalysisSheet = {
        name: t('page.offlineRecon.detailSheet'),
        rows: [
          EXPORT_COLUMNS.map((col) => t(exportLabelKeys[col.label])),
          ...list.map((row) => EXPORT_COLUMNS.map((col) => col.value(row)))
        ],
        formats
      }
      const summarySheet: AnalysisSheet = {
        name: t('page.offlineRecon.summarySheet'),
        rows: [
          [t('page.offlineRecon.summarySheet'), t('page.offlineRecon.summaryValue')],
          [t('page.offlineRecon.filteredRows'), totals.value.orderCount],
          [t('page.offlineRecon.colPayable'), analysisNumber(totals.value.payableTotal)],
          [t('page.offlineRecon.colPaid'), analysisNumber(totals.value.paidTotal)],
          [t('page.offlineRecon.colRefund'), analysisNumber(totals.value.refundTotal)],
          [t('page.offlineRecon.colFinalPaid'), analysisNumber(totals.value.finalPaidTotal)],
          [t('page.offlineRecon.commissionTotal'), analysisNumber(totals.value.commissionTotal)]
        ],
        formats: { 1: ANALYSIS_FORMATS.amount }
      }
      return [summarySheet, detailSheet]
    })
  }

  onMounted(async () => {
    await loadOptions()
    await loadRows()
  })
</script>

<style scoped lang="scss">
  .recon-detail {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .filter-card {
    :deep(.el-card__body) {
      padding: 14px 16px 4px;
    }
  }

  .detail-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 200px;
  }

  .totals-bar {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    gap: 8px 16px;
    padding: 12px 16px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-sm);
    background: var(--el-bg-color);

    .totals-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .totals-label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .totals-value {
      font-size: 17px;
      font-weight: 600;

      &.primary {
        color: var(--el-color-primary);
      }

      &.refund {
        color: var(--el-color-danger);
      }

      &.commission {
        color: #b26a00;
      }
    }
  }

  .table-card {
    :deep(.el-card__body) {
      padding: 14px 16px;
    }
  }

  .pager {
    margin-top: 12px;
    justify-content: flex-end;
  }

  .expand-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 6px 18px;
    padding: 8px 16px;
    font-size: 13px;

    .expand-full {
      grid-column: 1 / -1;
    }

    .expand-item {
      display: flex;
      gap: 8px;
      min-width: 0;
    }

    .expand-label {
      flex: none;
      color: var(--el-text-color-secondary);
    }

    .expand-value {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .refund {
    color: var(--el-color-danger);
  }

  .final-amount {
    font-weight: 600;
  }

  .commission-amount {
    color: #b26a00;
    font-weight: 600;
  }

  .empty-card {
    :deep(.el-empty) {
      padding: 40px 0;
    }
  }
</style>
