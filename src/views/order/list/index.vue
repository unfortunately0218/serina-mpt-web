<template>
  <div class="order-list">
    <!-- 搜索栏 -->
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.orderList.orderNo')">
          <ElInput
            v-model="searchForm.orderNo"
            :placeholder="$t('page.orderList.orderNoPlaceholder')"
            clearable
            style="width: 180px"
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
              v-for="(_, value) in ORDER_STATUS_MAP"
              :key="value"
              :label="statusMeta(Number(value)).label"
              :value="Number(value)"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.orderList.buyer')">
          <ElInput
            v-model="searchForm.buyerUsername"
            :placeholder="$t('page.orderList.buyerPlaceholder')"
            clearable
            style="width: 150px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.orderList.payChannel')">
          <ElSelect
            v-model="searchForm.payChannel"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 130px"
          >
            <ElOption
              v-for="(_, value) in PAY_CHANNEL_MAP"
              :key="value"
              :label="channelLabel(value)"
              :value="value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.common.createdAt')">
          <ElDatePicker
            v-model="timeRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.orderList.rangeSeparator')"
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

    <!-- 表格 -->
    <ElCard shadow="never">
      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch"
      >
        <template #left>
          <div v-if="canCreate" class="toolbar">
            <ElButton type="success" @click="goCashier">{{ $t('page.orderList.cashier') }}</ElButton>
          </div>
        </template>
      </ArtTableHeader>

      <div ref="tableWrapRef">
<ElTable v-loading="loading" :data="rows" border stripe :max-height="maxHeight">
          <ElTableColumn
            prop="orderNo"
            :label="$t('page.orderList.orderNo')"
            width="190"
            show-overflow-tooltip
          />
          <ElTableColumn :label="$t('page.orderList.buyer')" width="120">
            <template #default="{ row }">{{ row.buyerUsername || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderList.receiver')" width="140">
            <template #default="{ row }">
              <div>{{ row.receiverName || '-' }}</div>
              <div class="sub-text">{{ row.receiverPhone || '' }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderList.payAmount')" width="110">
            <template #default="{ row }">
              <span class="pay-amount">¥{{ row.payAmount }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.status')" width="100">
            <template #default="{ row }">
              <ElTag :type="statusMeta(row.status).tag">{{ statusMeta(row.status).label }}</ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderList.payChannel')" width="110">
            <template #default="{ row }">{{ channelLabel(row.payChannel) }}</template>
          </ElTableColumn>
          <ElTableColumn prop="createTime" :label="$t('page.common.createdAt')" width="170" />
          <ElTableColumn :label="$t('page.common.action')" width="230" fixed="right">
            <template #default="{ row }">
              <ElButton type="primary" link @click="openDetail(row)">
                {{ $t('page.common.detail') }}
              </ElButton>
              <ElButton
                v-if="canShip && row.status === 20"
                type="primary"
                link
                @click="openShip(row)"
              >
                {{ $t('page.orderList.ship') }}
              </ElButton>
              <ElButton
                v-if="canClose && (row.status === 20 || row.status === 30)"
                type="danger"
                link
                @click="openClose(row)"
              >
                {{ $t('page.orderList.close') }}
              </ElButton>
              <ElButton v-if="canRemark" type="warning" link @click="openRemark(row)">
                {{ $t('page.common.remark') }}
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

    <!-- 详情抽屉 -->
    <OrderDetail
      v-model:visible="detailVisible"
      :order-no="currentOrderNo"
      :reload-key="detailReloadKey"
      @ship="onDrawerShip"
      @close="onDrawerClose"
      @remark="onDrawerRemark"
    />

    <!-- 发货弹窗 -->
    <ShipDialog
      v-model:visible="shipVisible"
      :order-no="actionOrderNo"
      @success="onActionSuccess"
    />

    <!-- 关闭弹窗 -->
    <CloseDialog
      v-model:visible="closeVisible"
      :order-no="actionOrderNo"
      @success="onActionSuccess"
    />

    <!-- 备注弹窗 -->
    <RemarkDialog
      v-model:visible="remarkVisible"
      :order-no="actionOrderNo"
      :initial-remark="actionRemark"
      @success="onActionSuccess"
    />
  </div>
</template>

<script setup lang="ts">
  import { useRouter } from 'vue-router'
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
    ElPagination
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    fetchAdminOrderPage,
    ORDER_STATUS_MAP,
    PAY_CHANNEL_MAP,
    type OrderEntity
  } from '@/api/order'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { dateRangeShortcuts } from '@/utils/date-range'
  import OrderDetail from './modules/order-detail.vue'
  import ShipDialog from './modules/ship-dialog.vue'
  import CloseDialog from './modules/close-dialog.vue'
  import RemarkDialog from './modules/remark-dialog.vue'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'OrderList' })

  const router = useRouter()
  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canCreate = computed(() => hasPermission('order:list:create'))
  const canShip = computed(() => hasPermission('order:list:ship'))
  const canClose = computed(() => hasPermission('order:list:close'))
  const canRemark = computed(() => hasPermission('order:list:remark'))

  const loading = ref(false)
  const rows = ref<OrderEntity[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const searchForm = ref<{
    orderNo?: string
    status?: number | '' | null
    buyerUsername?: string
    payChannel?: string
  }>({})

  const timeRange = ref<[string, string] | []>([])

  const detailVisible = ref(false)
  const currentOrderNo = ref<string>()
  const detailReloadKey = ref(0)

  const shipVisible = ref(false)
  const closeVisible = ref(false)
  const remarkVisible = ref(false)
  const actionOrderNo = ref<string>()
  const actionRemark = ref('')

  const ORDER_STATUS_LABEL_KEYS: Record<number, string> = {
    10: 'statusPendingPayment',
    20: 'statusPendingShip',
    30: 'statusPendingReceipt',
    40: 'statusCompleted',
    50: 'statusCancelled',
    60: 'statusClosed'
  }

  const PAY_CHANNEL_LABEL_KEYS: Record<string, string> = {
    alipay: 'channelAlipay',
    wechat: 'channelWechat',
    mock: 'channelMock'
  }

  const statusMeta = (status: number) => {
    const meta = ORDER_STATUS_MAP[status]
    const labelKey = ORDER_STATUS_LABEL_KEYS[status]
    return {
      label: labelKey
        ? t(`page.orderList.${labelKey}`)
        : t('page.orderList.unknownStatus', { status }),
      tag: meta?.tag ?? ('info' as const)
    }
  }

  const channelLabel = (channel?: string) => {
    if (!channel) return '-'
    const labelKey = PAY_CHANNEL_LABEL_KEYS[channel]
    return labelKey ? t(`page.orderList.${labelKey}`) : channel
  }

  const loadList = async () => {
    loading.value = true
    try {
      const params: Record<string, unknown> = {
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        ...cleanSearch()
      }
      const res = await fetchAdminOrderPage(params)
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
    if (s.buyerUsername?.trim()) out.buyerUsername = s.buyerUsername.trim()
    if (s.payChannel) out.payChannel = s.payChannel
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

  const goCashier = () => {
    router.push('/order/cashier')
  }

  const openDetail = (row: OrderEntity) => {
    currentOrderNo.value = row.orderNo
    detailVisible.value = true
  }

  const openShip = (row: OrderEntity) => {
    actionOrderNo.value = row.orderNo
    shipVisible.value = true
  }

  const openClose = (row: OrderEntity) => {
    actionOrderNo.value = row.orderNo
    closeVisible.value = true
  }

  const openRemark = (row: OrderEntity) => {
    actionOrderNo.value = row.orderNo
    actionRemark.value = row.remark || ''
    remarkVisible.value = true
  }

  // 抽屉底部按钮复用同一套弹窗
  const onDrawerShip = (order: OrderEntity) => {
    actionOrderNo.value = order.orderNo
    shipVisible.value = true
  }
  const onDrawerClose = (order: OrderEntity) => {
    actionOrderNo.value = order.orderNo
    closeVisible.value = true
  }
  const onDrawerRemark = (order: OrderEntity) => {
    actionOrderNo.value = order.orderNo
    actionRemark.value = order.remark || ''
    remarkVisible.value = true
  }

  const onActionSuccess = () => {
    loadList()
    if (detailVisible.value) detailReloadKey.value++
  }

  onMounted(loadList)
</script>

<style lang="scss" scoped>
  .order-list {
    .search-card {
      margin-bottom: 12px;
    }

    .toolbar {
      margin-bottom: 12px;
    }

    .sub-text {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .pay-amount {
      color: var(--el-color-danger);
      font-weight: 600;
    }

    .pager {
      margin-top: 16px;
      justify-content: flex-end;
    }
  }
</style>
