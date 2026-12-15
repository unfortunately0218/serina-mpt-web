<template>
  <ElDrawer v-model="visible" :size="drawerSize" :title="title" :close-on-click-modal="false">
    <div v-loading="loading" class="order-detail">
      <template v-if="detail">
        <!-- 状态时间线 -->
        <ElTimeline class="timeline">
          <ElTimelineItem
            v-for="node in timelineNodes"
            :key="node.label"
            :type="node.done ? 'primary' : 'info'"
            :hollow="!node.done"
            :timestamp="node.time || $t('page.orderDetail.notHappened')"
          >
            <span :class="{ 'node-pending': !node.done }">{{ node.label }}</span>
            <span v-if="node.operator" class="node-operator">{{
              $t('page.orderDetail.operatorWrap', { operator: node.operator })
            }}</span>
          </ElTimelineItem>
        </ElTimeline>

        <!-- 收货信息 -->
        <ElDivider content-position="left">{{ $t('page.orderDetail.receiverInfo') }}</ElDivider>
        <ElDescriptions :column="2" border size="small">
          <ElDescriptionsItem :label="$t('page.orderDetail.receiver')">{{
            detail.receiverName || '-'
          }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.orderDetail.phone')">{{
            detail.receiverPhone || '-'
          }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.orderDetail.address')" :span="2">
            {{ detail.receiverAddress || '-' }}
          </ElDescriptionsItem>
        </ElDescriptions>

        <!-- 金额明细 -->
        <ElDivider content-position="left">{{ $t('page.orderDetail.amountDetails') }}</ElDivider>
        <ElDescriptions :column="3" border size="small">
          <ElDescriptionsItem :label="$t('page.orderDetail.totalAmount')"
            >¥{{ detail.totalAmount }}</ElDescriptionsItem
          >
          <ElDescriptionsItem :label="$t('page.orderDetail.freight')"
            >¥{{ detail.freight }}</ElDescriptionsItem
          >
          <ElDescriptionsItem :label="$t('page.orderDetail.payAmount')">
            <span class="pay-amount">¥{{ detail.payAmount }}</span>
          </ElDescriptionsItem>
        </ElDescriptions>

        <!-- 商品明细 -->
        <ElDivider content-position="left">{{
          $t('page.orderDetail.itemsTitle', { count: detail.items?.length || 0 })
        }}</ElDivider>
        <ElTable :data="detail.items" border size="small" max-height="320">
          <ElTableColumn :label="$t('page.orderDetail.snapshot')" width="80">
            <template #default="{ row }">
              <CompressedImage
                v-if="row.productImage"
                :src="row.productImage"
                :preview-src-list="[row.productImage]"
                fit="cover"
                class="thumb"
              />
              <span v-else class="dim-empty">{{ $t('page.orderDetail.noImage') }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.orderDetail.product')"
            min-width="160"
            show-overflow-tooltip
          >
            <template #default="{ row }">
              <div class="product-name">{{ row.productName || '-' }}</div>
              <div class="product-code">
                {{ row.osn || '-' }}<template v-if="row.msn"> / {{ row.msn }}</template>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderDetail.colorSize')" width="110">
            <template #default="{ row }">
              {{ row.color || '-' }}<span v-if="row.size"> / {{ row.size }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.orderDetail.unitPrice')" width="90">
            <template #default="{ row }">¥{{ row.unitPrice }}</template>
          </ElTableColumn>
          <ElTableColumn prop="quantity" :label="$t('page.orderDetail.quantity')" width="70" />
          <ElTableColumn :label="$t('page.orderDetail.subtotal')" width="90">
            <template #default="{ row }">¥{{ row.subtotal }}</template>
          </ElTableColumn>
        </ElTable>

        <!-- 物流信息 -->
        <ElDivider content-position="left">{{ $t('page.orderDetail.logistics') }}</ElDivider>
        <ElDescriptions :column="2" border size="small">
          <ElDescriptionsItem :label="$t('page.orderDetail.shipCompany')">{{
            detail.shipCompany || '-'
          }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.orderDetail.trackingNo')">
            {{ detail.shipTrackingNo || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.orderDetail.shipTime')">{{
            detail.shipTime || '-'
          }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.orderDetail.payChannel')">{{
            payChannelLabel
          }}</ElDescriptionsItem>
        </ElDescriptions>

        <!-- 备注 -->
        <ElDivider content-position="left">{{ $t('page.common.remark') }}</ElDivider>
        <div class="remark-box">{{ detail.remark || $t('page.orderDetail.noRemark') }}</div>

        <!-- 操作日志 -->
        <ElDivider content-position="left">{{
          $t('page.orderDetail.logsTitle', { count: detail.logs?.length || 0 })
        }}</ElDivider>
        <ElTimeline v-if="detail.logs?.length" class="log-timeline">
          <ElTimelineItem
            v-for="(log, i) in detail.logs"
            :key="i"
            timestamp="log.createTime"
            type="info"
          >
            {{ log.action || log.detail || '-' }}
            <span v-if="log.operator" class="node-operator">{{
              $t('page.orderDetail.operatorWrap', { operator: log.operator })
            }}</span>
          </ElTimelineItem>
        </ElTimeline>
      </template>
    </div>

    <!-- 底部操作按钮 -->
    <template #footer>
      <ElSpace v-if="detail">
        <ElButton v-if="canShip" type="primary" @click="emit('ship', detail)">
          {{ $t('page.orderDetail.ship') }}
        </ElButton>
        <ElButton v-if="canClose" type="danger" @click="emit('close', detail)">
          {{ $t('page.orderDetail.closeOrder') }}
        </ElButton>
        <ElButton v-if="canRemark" @click="emit('remark', detail)">
          {{ $t('page.common.remark') }}
        </ElButton>
      </ElSpace>
    </template>
  </ElDrawer>
</template>

<script setup lang="ts">
  import {
    ElDrawer,
    ElTimeline,
    ElTimelineItem,
    ElDescriptions,
    ElDescriptionsItem,
    ElDivider,
    ElTable,
    ElTableColumn,
    ElSpace,
    ElButton
  } from 'element-plus'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { useI18n } from 'vue-i18n'
  import { fetchAdminOrderDetail, type OrderDetailVO } from '@/api/order'
  import { usePermission } from '@/hooks/core/usePermission'

  /**
   * 订单详情抽屉：状态时间线 / 收货 / 金额 / SKU 明细 / 物流 / 备注 / 操作日志
   */
  const props = defineProps<{
    visible: boolean
    orderNo?: string
    /** 父级操作成功后递增，触发详情刷新 */
    reloadKey?: number
  }>()

  const emit = defineEmits<{
    (e: 'update:visible', v: boolean): void
    (e: 'ship', order: OrderDetailVO): void
    (e: 'close', order: OrderDetailVO): void
    (e: 'remark', order: OrderDetailVO): void
  }>()

  const { t } = useI18n()

  const visible = computed({
    get: () => props.visible,
    set: (v) => emit('update:visible', v)
  })

  const drawerSize = computed(() => (window.innerWidth > 1280 ? 760 : '92%'))

  const loading = ref(false)
  const detail = ref<OrderDetailVO | null>(null)

  const title = computed(() =>
    detail.value
      ? t('page.orderDetail.titleWithNo', { orderNo: detail.value.orderNo })
      : t('page.orderDetail.title')
  )

  const PAY_CHANNEL_LABEL_KEYS: Record<string, string> = {
    alipay: 'channelAlipay',
    wechat: 'channelWechat',
    mock: 'channelMock'
  }

  const payChannelLabel = computed(() => {
    const c = detail.value?.payChannel
    if (!c) return '-'
    const labelKey = PAY_CHANNEL_LABEL_KEYS[c]
    return labelKey ? t(`page.orderDetail.${labelKey}`) : c
  })

  const { hasPermission } = usePermission()
  const canShip = computed(
    () => hasPermission('order:list:ship') && detail.value?.status === 20
  )
  const canClose = computed(() => {
    const s = detail.value?.status
    return hasPermission('order:list:close') && (s === 20 || s === 30)
  })
  const canRemark = computed(() => hasPermission('order:list:remark'))

  const timelineNodes = computed(() => {
    const d = detail.value
    if (!d) return []
    return [
      {
        label: t('page.orderDetail.submitted'),
        time: d.createTime,
        done: !!d.createTime,
        operator: ''
      },
      { label: t('page.orderDetail.paid'), time: d.payTime, done: !!d.payTime, operator: '' },
      { label: t('page.orderDetail.shipped'), time: d.shipTime, done: !!d.shipTime, operator: '' },
      {
        label: t('page.orderDetail.received'),
        time: d.confirmTime,
        done: !!d.confirmTime,
        operator: ''
      },
      {
        label: t('page.orderDetail.cancelled'),
        time: d.cancelTime,
        done: !!d.cancelTime,
        operator: ''
      },
      { label: t('page.orderDetail.closed'), time: d.closeTime, done: !!d.closeTime, operator: '' }
    ]
  })

  const load = async (orderNo: string) => {
    loading.value = true
    try {
      detail.value = await fetchAdminOrderDetail(orderNo)
    } finally {
      loading.value = false
    }
  }

  watch(
    () => [props.visible, props.orderNo, props.reloadKey] as const,
    ([v, orderNo]) => {
      if (v && orderNo) load(orderNo)
      else if (!v) detail.value = null
    }
  )
</script>

<style lang="scss" scoped>
  .order-detail {
    padding-bottom: 16px;
  }

  .timeline {
    padding-left: 4px;
  }

  .node-pending {
    color: var(--el-text-color-secondary);
  }

  .node-operator {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .pay-amount {
    color: var(--el-color-danger);
    font-weight: 600;
  }

  .thumb {
    width: 48px;
    height: 64px;
    border-radius: var(--art-radius-xs);
  }

  .product-name {
    font-weight: 600;
  }

  .product-code {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .dim-empty {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .remark-box {
    padding: 8px 12px;
    background: var(--el-fill-color-light);
    border-radius: var(--art-radius-xs);
    min-height: 36px;
    white-space: pre-wrap;
  }

  .log-timeline {
    padding-left: 4px;
  }
</style>
