<template>
  <div class="aikucun-order-list">
    <!-- 搜索栏 -->
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.orderAikucun.orderNo')">
          <ElInput
            v-model="searchForm.orderNo"
            :placeholder="$t('page.orderAikucun.orderNoPlaceholder')"
            clearable
            style="width: 200px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.common.status')">
          <ElSelect
            v-model="searchForm.status"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 120px"
          >
            <ElOption
              v-for="(_, value) in AIKUCUN_ORDER_STATUS_MAP"
              :key="value"
              :label="statusMeta(Number(value)).label"
              :value="Number(value)"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.orderAikucun.keyword')">
          <ElInput
            v-model="searchForm.keyword"
            :placeholder="$t('page.orderAikucun.keywordPlaceholder')"
            clearable
            style="width: 210px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.orderAikucun.orderTime')">
          <ElDatePicker
            v-model="timeRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.orderAikucun.rangeSeparator')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="dateRangeShortcuts"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <!-- 列表 -->
    <ElCard shadow="never">
            <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch">
        <template #left>
<div class="toolbar">
        <div class="toolbar-left">
          <ElButton
            v-if="canSync"
            type="primary"
            :loading="syncing"
            @click="onManualSync"
          >
            {{ syncing ? $t('page.orderAikucun.syncing') : $t('page.orderAikucun.syncNow') }}
          </ElButton>
          <div class="sync-info">
            <div class="sync-line">
              <span class="sync-label">{{ $t('page.orderAikucun.lastSync') }}</span>
              <span>{{ syncStatus?.lastSyncText || $t('page.orderAikucun.none') }}</span>
              <ElTag
                v-if="lastResult"
                size="small"
                :type="lastResult.success ? 'success' : 'danger'"
              >
                {{
                  lastResult.success
                    ? $t('page.orderAikucun.success')
                    : $t('page.orderAikucun.failed')
                }}
              </ElTag>
              <span v-if="lastResult" class="sync-summary">{{ resultSummary(lastResult) }}</span>
            </div>
            <div v-if="lastResult && !lastResult.success" class="sync-error">
              {{ lastResult.message || $t('page.orderAikucun.failed') }}
            </div>
          </div>
        </div>
        <span class="auto-hint">{{ $t('page.orderAikucun.autoSyncHint') }}</span>
      </div>
        </template>
</ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable
          v-loading="loading"
          :data="rows"
          border
          stripe
          :max-height="maxHeight"
          row-key="orderNo"
        >
          <ElTableColumn
            prop="orderNo"
            :label="$t('page.orderAikucun.aikucunOrderNo')"
            width="210"
            show-overflow-tooltip
          />
          <ElTableColumn :label="$t('page.common.status')" width="90">
            <template #default="{ row }">
              <ElTag :type="statusMeta(row.status).tag" size="small">
                {{ statusMeta(row.status).label }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.orderAikucun.product')"
            min-width="230"
            show-overflow-tooltip
          >
            <template #default="{ row }">
              <div class="goods-summary">{{ row.goodsSummary || '-' }}</div>
              <div v-if="row.itemCount" class="sub-text">
                {{ $t('page.orderAikucun.itemCount', { count: row.itemCount }) }}
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderAikucun.pieces')" width="70" align="center">
            <template #default="{ row }">{{ row.num ?? 0 }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderAikucun.paidAmount')" width="120" align="right">
            <template #default="{ row }">
              <span class="pay-amount">¥{{ money(row.realPayAmount) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderAikucun.freight')" width="90" align="right">
            <template #default="{ row }">¥{{ money(row.freightPrice) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderAikucun.receiver')" width="130">
            <template #default="{ row }">
              <div>{{ receiverName(row) }}</div>
              <div class="sub-text">{{ receiverMobile(row) }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderAikucun.region')" width="150" show-overflow-tooltip>
            <template #default="{ row }">{{ orderRegionText(row) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderAikucun.orderTime')" width="165">
            <template #default="{ row }">{{ formatDateTime(row.orderCreateTime) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderAikucun.platformUpdateTime')" width="165">
            <template #default="{ row }">{{ formatDateTime(row.platformUpdateTime) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.action')" width="80" fixed="right">
            <template #default="{ row }">
              <ElButton type="primary" link @click="openDetail(row)">
                {{ $t('page.common.detail') }}
              </ElButton>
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
        :page-sizes="[10, 20, 50, 100]"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </ElCard>

    <!-- 订单详情 -->
    <ElDrawer
      v-model="detailVisible"
      :size="drawerSize"
      :title="
        detail
          ? $t('page.orderAikucun.titleWithNo', { orderNo: detail.order.orderNo })
          : $t('page.orderAikucun.title')
      "
      :close-on-click-modal="false"
    >
      <div v-loading="detailLoading" class="order-detail">
        <template v-if="detail">
          <ElDescriptions :column="2" border size="small">
            <ElDescriptionsItem :label="$t('page.orderAikucun.orderNo')" :span="2">
              {{ detail.order.orderNo }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.outOrderNo')">
              {{ detail.order.outOrderNo || '-' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.platformStatus')">
              <ElTag :type="statusMeta(detail.order.status).tag" size="small">
                {{ statusMeta(detail.order.status).label }}
              </ElTag>
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.orderSource')">
              {{ detail.order.orderSource || '-' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.orderChannel')">
              {{ detail.order.orderChannel || '-' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.saleType')">
              {{ detail.order.saleType || '-' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.itemQty')">{{
              detail.order.num ?? 0
            }}</ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.orderTime')">
              {{ formatDateTime(detail.order.orderCreateTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.payTime')">
              {{ formatDateTime(detail.order.paymentTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.cutoffTime')">
              {{ formatDateTime(detail.order.cutoffTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.platformUpdateTime')">
              {{ formatDateTime(detail.order.platformUpdateTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.activity')" :span="2">
              {{ detail.order.activityName || '-' }}
            </ElDescriptionsItem>
          </ElDescriptions>

          <ElDivider content-position="left">{{ $t('page.orderAikucun.receiverInfo') }}</ElDivider>
          <ElDescriptions :column="2" border size="small">
            <ElDescriptionsItem :label="$t('page.orderAikucun.receiver')">{{
              receiverName(detail.order)
            }}</ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.phone')">
              {{ receiverMobile(detail.order) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.address')" :span="2">
              {{ receiverAddress(detail.order) }}
            </ElDescriptionsItem>
          </ElDescriptions>

          <ElDivider content-position="left">{{ $t('page.orderAikucun.amountInfo') }}</ElDivider>
          <ElDescriptions :column="3" border size="small">
            <ElDescriptionsItem :label="$t('page.orderAikucun.productPaid')">
              <span class="pay-amount">¥{{ money(detail.order.realPayAmount) }}</span>
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.freight')">
              ¥{{ money(detail.order.freightPrice) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.settlementPrice')">
              ¥{{ money(detail.order.settlementPrice) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.settlementPriceAfterPromo')">
              ¥{{ money(detail.order.settlementPriceAftProm) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.distribution')">
              {{ detail.order.distributionOrder ? $t('page.common.yes') : $t('page.common.no') }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.orderAikucun.buyerId')">
              {{ detail.order.buyerId || '-' }}
            </ElDescriptionsItem>
          </ElDescriptions>

          <ElDivider content-position="left">
            {{ $t('page.orderAikucun.itemsTitle', { count: detail.items?.length || 0 }) }}
          </ElDivider>
          <ElTable :data="detail.items" border size="small">
            <ElTableColumn :label="$t('page.orderAikucun.image')" width="76">
              <template #default="{ row }">
                <ProductThumb
                  :src="row.goodsImage"
                  :width="56"
                  :placeholder="$t('page.orderAikucun.noImage')"
                />
              </template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.orderAikucun.product')"
              min-width="220"
              show-overflow-tooltip
            >
              <template #default="{ row }">
                <div>{{ row.goodsName || '-' }}</div>
                <div class="sub-text">
                  {{ $t('page.orderAikucun.spec', { spec: row.goodsSpec || '-' })
                  }}<template v-if="row.brandName"> · {{ row.brandName }}</template>
                </div>
              </template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.orderAikucun.barcodeMsn')"
              width="170"
              show-overflow-tooltip
            >
              <template #default="{ row }">
                <div>{{ row.barcode || '-' }}</div>
                <div class="sub-text">{{ row.merStyleNo || row.modelNo || '-' }}</div>
              </template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.common.status')" width="90">
              <template #default="{ row }">
                <ElTag :type="itemStatusTag(row.skuOrderStatus)" size="small">
                  {{ itemStatusLabel(row.skuOrderStatus) }}
                </ElTag>
              </template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.orderAikucun.quantity')" width="70" align="center">
              <template #default="{ row }">{{ row.skuNum ?? 0 }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.orderAikucun.paid')" width="90" align="right">
              <template #default="{ row }">¥{{ money(row.realPayAmount) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="$t('page.orderAikucun.refund')" width="90" align="right">
              <template #default="{ row }">¥{{ money(row.refundAmount) }}</template>
            </ElTableColumn>
          </ElTable>

          <ElDivider content-position="left">{{ $t('page.common.remark') }}</ElDivider>
          <div class="remark-box">
            <div>
              <span class="sub-text">{{ $t('page.orderAikucun.buyerRemark') }}</span
              >{{ detail.order.requireMemo || '-' }}
            </div>
            <div
              ><span class="sub-text">{{ $t('page.orderAikucun.merchantRemark') }}</span
              >{{ detail.order.merchantRemark || '-' }}</div
            >
          </div>
        </template>
        <ElEmpty v-else-if="!detailLoading" :description="$t('page.orderAikucun.emptyDetail')" />
      </div>
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import {
    ElCard,
    ElForm,
    ElFormItem,
    ElInput,
    ElSelect,
    ElOption,
    ElDatePicker,
    ElButton,
    ElTable,
    ElTableColumn,
    ElTag,
    ElPagination,
    ElDrawer,
    ElDescriptions,
    ElDescriptionsItem,
    ElDivider,
    ElImage,
    ElEmpty,
    ElMessage
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { dateRangeShortcuts } from '@/utils/date-range'
  import {
    AIKUCUN_ORDER_STATUS_MAP,
    fetchAikucunOrderDetail,
    fetchAikucunOrderPage,
    fetchAikucunOrderSyncStatus,
    triggerAikucunOrderSync,
    type AikucunOrder,
    type AikucunOrderDetail,
    type AikucunOrderSyncResult,
    type AikucunOrderSyncStatus
  } from '@/api/aikucun-order'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import ProductThumb from '@/components/business/product-thumb.vue'
  import {
    formatOrderDateTime,
    itemStatusLabel as orderItemStatusLabel,
    itemStatusTag as orderItemStatusTag,
    orderStatusMeta,
    receiverAddress as orderReceiverAddress,
    receiverMobile as orderReceiverMobile,
    receiverName as orderReceiverName,
    regionText as orderRegionText
  } from './modules/order-format'
  defineOptions({ name: 'AikucunOrderList' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canSync = computed(() => hasPermission('order:aikucun:sync'))

  const loading = ref(false)
  const rows = ref<AikucunOrder[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const searchForm = ref<{ orderNo?: string; status?: number | '' | null; keyword?: string }>({})
  const timeRange = ref<[string, string] | []>([])

  const syncing = ref(false)
  const syncStatus = ref<AikucunOrderSyncStatus | null>(null)
  const lastSyncSeen = ref<number | null>(null)
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let mounted = false

  const detailVisible = ref(false)
  const detailLoading = ref(false)
  const detail = ref<AikucunOrderDetail | null>(null)
  const drawerSize = computed(() => (window.innerWidth > 1280 ? 900 : '94%'))

  const lastResult = computed<AikucunOrderSyncResult | null>(
    () => syncStatus.value?.lastResult || null
  )

  const statusMeta = (status?: number) => orderStatusMeta(t, status)
  const itemStatusLabel = (status?: number | null) => orderItemStatusLabel(t, status)
  const itemStatusTag = (status?: number | null) => orderItemStatusTag(status)
  const money = (v?: number | null) => Number(v ?? 0).toFixed(2)
  const formatDateTime = (v?: string | null) => formatOrderDateTime(v)
  const receiverName = (o: AikucunOrder) => orderReceiverName(o)
  const receiverMobile = (o: AikucunOrder) => orderReceiverMobile(o)
  const receiverAddress = (o: AikucunOrder) => orderReceiverAddress(o)

  const resultSummary = (r: AikucunOrderSyncResult) =>
    t('page.orderAikucun.resultSummary', {
      fetched: r.fetched,
      inserted: r.inserted,
      updated: r.updated,
      pages: r.pages,
      seconds: (r.durationMs / 1000).toFixed(1)
    })

  const loadList = async () => {
    loading.value = true
    try {
      const params: Record<string, unknown> = {
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        ...cleanSearch()
      }
      const res = await fetchAikucunOrderPage(params)
      rows.value = res.records || []
      total.value = res.total || 0
    } finally {
      loading.value = false
    }
  }

  const cleanSearch = () => {
    const s = searchForm.value
    const out: Record<string, unknown> = {}
    if (s.orderNo?.trim()) out.orderNo = s.orderNo.trim()
    if (s.keyword?.trim()) out.keyword = s.keyword.trim()
    if (s.status !== undefined && s.status !== null && s.status !== '') out.status = s.status
    if (timeRange.value && timeRange.value.length === 2) {
      out.startTime = timeRange.value[0]
      out.endTime = timeRange.value[1]
    }
    return out
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    searchForm.value = {}
    timeRange.value = []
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

  const openDetail = async (row: AikucunOrder) => {
    detailVisible.value = true
    detail.value = null
    detailLoading.value = true
    try {
      detail.value = await fetchAikucunOrderDetail(row.orderNo)
    } finally {
      detailLoading.value = false
    }
  }

  const stopPolling = () => {
    if (pollTimer) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
  }

  /** 同步进行中轮询状态，结束后刷新一次列表 */
  const pollSyncStatus = async () => {
    stopPolling()
    try {
      const status = await fetchAikucunOrderSyncStatus()
      syncStatus.value = status
      syncing.value = status.running
      if (status.running) {
        pollTimer = setTimeout(pollSyncStatus, 3000)
      } else {
        lastSyncSeen.value = status.lastSyncTime ?? null
        await loadList()
      }
    } catch {
      syncing.value = false
    }
  }

  const loadSyncStatus = async () => {
    const status = await fetchAikucunOrderSyncStatus()
    const changed =
      lastSyncSeen.value !== null &&
      status.lastSyncTime != null &&
      status.lastSyncTime !== lastSyncSeen.value
    syncStatus.value = status
    syncing.value = status.running
    lastSyncSeen.value = status.lastSyncTime ?? lastSyncSeen.value
    if (status.running) pollSyncStatus()
    else if (changed) loadList()
  }

  const onManualSync = async () => {
    try {
      const res = await triggerAikucunOrderSync()
      ElMessage[res.started ? 'success' : 'warning'](res.message)
      if (res.started) {
        syncing.value = true
        pollSyncStatus()
      }
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.orderAikucun.triggerSyncFailed'))
    }
  }

  onMounted(async () => {
    await Promise.all([loadList(), loadSyncStatus()])
    mounted = true
  })

  onActivated(() => {
    if (mounted) loadSyncStatus()
  })

  onBeforeUnmount(stopPolling)
</script>

<style lang="scss" scoped src="./index.scss"></style>
