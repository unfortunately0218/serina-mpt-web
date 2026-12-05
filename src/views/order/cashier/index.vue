<template>
  <div class="order-cashier">
    <!-- 步骤条 -->
    <ElCard shadow="never" class="step-card">
      <ElSteps :active="activeStep" align-center finish-status="success">
        <ElStep :title="$t('page.orderCashier.stepBill')" />
        <ElStep :title="$t('page.orderCashier.stepPay')" />
        <ElStep :title="$t('page.orderCashier.stepDone')" />
      </ElSteps>
    </ElCard>

    <!-- 第一步：选品开单 -->
    <template v-if="stage === 'bill'">
      <div class="bill-grid">
        <!-- 左：选品 -->
        <ElCard shadow="never" class="pick-card">
          <template #header>
            <div class="card-header">
              <span>{{ $t('page.orderCashier.selectProduct') }}</span>
              <ElInput
                v-model="keyword"
                :placeholder="$t('page.orderCashier.keywordPlaceholder')"
                clearable
                style="width: 220px"
                @keyup.enter="loadProducts"
              >
                <template #append>
                  <ElButton :icon="Search" @click="loadProducts" />
                </template>
              </ElInput>
            </div>
          </template>

          <ElTable
            v-loading="productLoading"
            :data="products"
            highlight-current-row
            height="260"
            size="small"
            @current-change="onPickProduct"
          >
            <ElTableColumn prop="osn" :label="$t('page.orderCashier.osn')" width="110" />
            <ElTableColumn
              prop="name"
              :label="$t('page.orderCashier.productName')"
              show-overflow-tooltip
            />
            <ElTableColumn :label="$t('page.orderCashier.brand')" width="100">
              <template #default="{ row }">{{ row.brandName || '-' }}</template>
            </ElTableColumn>
          </ElTable>

          <!-- SKU 选择 -->
          <div v-loading="detailLoading" class="sku-panel">
            <template v-if="currentDetail">
              <div class="sku-title">
                {{ currentDetail.product.name }}
                <span class="muted">{{
                  $t('page.orderCashier.osnLabel', { osn: currentDetail.product.osn })
                }}</span>
              </div>
              <ElForm :model="skuForm" inline label-width="48px" @submit.prevent>
                <ElFormItem :label="$t('page.orderCashier.color')">
                  <ElSelect
                    v-model="skuForm.color"
                    :placeholder="$t('page.orderCashier.selectColor')"
                    style="width: 140px"
                  >
                    <ElOption v-for="c in currentDetail.colors" :key="c" :label="c" :value="c" />
                  </ElSelect>
                </ElFormItem>
                <ElFormItem :label="$t('page.orderCashier.size')">
                  <ElSelect
                    v-model="skuForm.size"
                    :placeholder="$t('page.orderCashier.selectSize')"
                    style="width: 120px"
                  >
                    <ElOption v-for="s in currentDetail.sizes" :key="s" :label="s" :value="s" />
                  </ElSelect>
                </ElFormItem>
                <ElFormItem :label="$t('page.orderCashier.quantity')">
                  <ElInputNumber
                    v-model="skuForm.quantity"
                    :min="1"
                    :max="matchedSku ? availableStock(matchedSku) : 1"
                    style="width: 120px"
                  />
                </ElFormItem>
                <ElFormItem>
                  <ElButton
                    type="primary"
                    :disabled="!matchedSku || availableStock(matchedSku) <= 0"
                    @click="addLine"
                  >
                    {{ $t('page.orderCashier.addLine') }}
                  </ElButton>
                </ElFormItem>
              </ElForm>
              <div v-if="matchedSku" class="sku-meta">
                {{ $t('page.orderCashier.salePrice') }}
                <b>¥{{ formatMoney(matchedSku.salePrice) }}</b
                >{{ $t('page.orderCashier.availableStock') }}
                <b :class="{ danger: availableStock(matchedSku) <= 0 }">{{
                  availableStock(matchedSku)
                }}</b>
                {{
                  $t('page.orderCashier.stockLocked', {
                    stock: matchedSku.stock,
                    locked: matchedSku.lockedStock
                  })
                }}
              </div>
              <div v-else class="sku-muted">{{ $t('page.orderCashier.selectColorSize') }}</div>
            </template>
            <ElEmpty
              v-else
              :description="$t('page.orderCashier.pickProductEmpty')"
              :image-size="60"
            />
          </div>
        </ElCard>

        <!-- 右：明细 + 收货 -->
        <div class="right-col">
          <ElCard shadow="never" class="cart-card">
            <template #header
              ><span>{{ $t('page.orderCashier.orderItems') }}</span></template
            >
            <ElTable :data="lines" size="small" border max-height="240">
              <ElTableColumn :label="$t('page.orderCashier.productSpec')" min-width="180">
                <template #default="{ row }">
                  <div>{{ row.productName }}</div>
                  <div class="muted">{{ row.color }} / {{ row.size }}</div>
                </template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.orderCashier.unitPrice')" width="90">
                <template #default="{ row }">¥{{ formatMoney(row.price) }}</template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.orderCashier.quantity')" width="130">
                <template #default="{ row }">
                  <ElInputNumber
                    v-model="row.quantity"
                    :min="1"
                    :max="row.available"
                    size="small"
                    controls-position="right"
                    style="width: 100px"
                  />
                </template>
              </ElTableColumn>
              <ElTableColumn :label="$t('page.orderCashier.subtotal')" width="90">
                <template #default="{ row }">¥{{ formatMoney(row.price * row.quantity) }}</template>
              </ElTableColumn>
              <ElTableColumn width="60">
                <template #default="{ $index }">
                  <ElButton type="danger" link :icon="Delete" @click="removeLine($index)" />
                </template>
              </ElTableColumn>
              <template #empty>
                <ElEmpty :description="$t('page.orderCashier.noItems')" :image-size="50" />
              </template>
            </ElTable>
            <div class="total-row">
              {{ $t('page.orderCashier.totalPayable')
              }}<b class="amount">¥{{ formatMoney(totalAmount) }}</b>
            </div>
          </ElCard>

          <ElCard shadow="never" class="receiver-card">
            <template #header
              ><span>{{ $t('page.orderCashier.receiverInfo') }}</span></template
            >
            <ElForm :model="receiver" label-width="72px" @submit.prevent>
              <ElFormItem :label="$t('page.orderCashier.receiver')" required>
                <ElInput
                  v-model="receiver.name"
                  :placeholder="$t('page.orderCashier.receiverNamePlaceholder')"
                />
              </ElFormItem>
              <ElFormItem :label="$t('page.orderCashier.phone')" required>
                <ElInput
                  v-model="receiver.phone"
                  :placeholder="$t('page.orderCashier.phonePlaceholder')"
                  maxlength="20"
                />
              </ElFormItem>
              <ElFormItem :label="$t('page.orderCashier.address')" required>
                <ElInput
                  v-model="receiver.address"
                  type="textarea"
                  :rows="2"
                  :placeholder="$t('page.orderCashier.addressPlaceholder')"
                />
              </ElFormItem>
              <ElFormItem :label="$t('page.common.remark')">
                <ElInput
                  v-model="receiver.remark"
                  :placeholder="$t('page.orderCashier.optional')"
                />
              </ElFormItem>
            </ElForm>
            <ElButton
              type="success"
              size="large"
              class="place-btn"
              :loading="placing"
              :disabled="lines.length === 0"
              @click="onPlaceOrder"
            >
              {{
                $t('page.orderCashier.placeOrder', {
                  count: lines.length,
                  amount: formatMoney(totalAmount)
                })
              }}
            </ElButton>
          </ElCard>
        </div>
      </div>
    </template>

    <!-- 第二步：收银 -->
    <template v-else-if="stage === 'pay'">
      <ElCard shadow="never" class="pay-card">
        <template #header>
          <div class="card-header">
            <span>{{ $t('page.orderCashier.cashier') }}</span>
            <ElTag>{{
              $t('page.orderCashier.orderNoTag', { orderNo: currentOrder?.orderNo })
            }}</ElTag>
          </div>
        </template>

        <ElResult
          v-if="payResult"
          :icon="payResult"
          :title="payResultTitle"
          :sub-title="payResultSub"
        >
          <template #extra>
            <template v-if="payResult === 'success'">
              <ElButton type="primary" @click="goBill">
                {{ $t('page.orderCashier.continueBilling') }}
              </ElButton>
            </template>
            <template v-else>
              <ElButton @click="goBill">{{ $t('page.orderCashier.backToEdit') }}</ElButton>
            </template>
          </template>
        </ElResult>

        <template v-else>
          <ElAlert type="info" :closable="false" class="pay-amount">
            {{ $t('page.orderCashier.amountDue') }}
            <b>¥{{ formatMoney(currentOrder?.payAmount) }}</b
            >{{ $t('page.orderCashier.orderNoInline', { orderNo: currentOrder?.orderNo }) }}
          </ElAlert>

          <ElForm label-width="96px" class="channel-form">
            <ElFormItem :label="$t('page.orderCashier.payMethod')">
              <ElRadioGroup v-model="channel">
                <ElRadio value="alipay">{{ $t('page.orderCashier.alipay') }}</ElRadio>
                <ElRadio value="wechat">{{ $t('page.orderCashier.wechatPay') }}</ElRadio>
                <ElRadio value="mock">{{ $t('page.orderCashier.mockPay') }}</ElRadio>
              </ElRadioGroup>
            </ElFormItem>
            <ElFormItem>
              <ElButton type="primary" :loading="creatingPay" @click="createPayment">
                {{ $t('page.orderCashier.payNow') }}
              </ElButton>
              <ElButton v-if="channel === 'mock'" :loading="mockLoading" @click="mockConfirm">
                {{ $t('page.orderCashier.mockSuccess') }}
              </ElButton>
              <ElButton @click="goBill">{{ $t('page.orderCashier.cancelBack') }}</ElButton>
            </ElFormItem>
          </ElForm>

          <ElAlert
            v-if="payError"
            type="error"
            :title="payError"
            :closable="false"
            show-icon
            class="pay-error"
          />

          <!-- 二维码 / 跳转链接 -->
          <div v-if="prepay && prepay.payType === 'QR'" class="qr-box">
            <div class="qr-title">
              {{ $t('page.orderCashier.scanToPay', { channel: channelLabel }) }}
            </div>
            <img
              v-if="qrDataUrl"
              :src="qrDataUrl"
              :alt="$t('page.orderCashier.payQrAlt')"
              class="qr-img"
            />
            <div v-else class="qr-img qr-placeholder">
              {{ $t('page.orderCashier.qrGenerating') }}
            </div>
            <div class="muted">
              {{
                $t('page.orderCashier.orderSummary', {
                  orderNo: prepay.orderNo,
                  amount: formatMoney(prepay.amount)
                })
              }}
            </div>
            <div class="muted">{{ $t('page.orderCashier.waitingPayment') }}</div>
          </div>

          <div v-else-if="prepay && prepay.payType === 'URL'" class="qr-box">
            <ElAlert type="warning" :closable="false" class="pay-url-tip">
              {{ $t('page.orderCashier.urlTip') }}
            </ElAlert>
            <ElButton type="primary" @click="openPayUrl">
              {{ $t('page.orderCashier.openPayPage', { channel: channelLabel }) }}
            </ElButton>
            <div class="muted url-line">
              {{ $t('page.orderCashier.payLink', { url: prepay.payUrl }) }}
            </div>
            <div class="muted">{{ $t('page.orderCashier.refreshHint') }}</div>
          </div>
        </template>
      </ElCard>
    </template>
  </div>
</template>

<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElCard,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElInputNumber,
    ElMessage,
    ElRadio,
    ElRadioGroup,
    ElResult,
    ElSelect,
    ElOption,
    ElStep,
    ElSteps,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { Delete, Search } from '@element-plus/icons-vue'
  import QRCode from 'qrcode'
  import {
    createPay,
    fetchCashierProductDetail,
    fetchCashierProductList,
    fetchPayStatus,
    fetchProfile,
    mockConfirmPay,
    placeOrder,
    type CashierProductDetail,
    type CashierSku,
    type PlacedOrder
  } from '@/api/payment'
  import type { ProductListVO } from '@/api/product'

  defineOptions({ name: 'OrderCashier' })

  const { t } = useI18n()

  // ====================== 状态 ======================
  type Stage = 'bill' | 'pay'
  const stage = ref<Stage>('bill')

  // 选品
  const keyword = ref('')
  const products = ref<ProductListVO[]>([])
  const productLoading = ref(false)
  const detailLoading = ref(false)
  const currentDetail = ref<CashierProductDetail | null>(null)

  const skuForm = ref<{ color: string; size: string; quantity: number }>({
    color: '',
    size: '',
    quantity: 1
  })

  // 明细
  interface CartLine {
    key: number
    skuId: number
    productName: string
    osn: string
    color: string
    size: string
    price: number
    available: number
    quantity: number
  }
  const lines = ref<CartLine[]>([])

  // 收货
  const receiver = ref({ name: '', phone: '', address: '', remark: '' })

  const placing = ref(false)

  // 收银
  const channel = ref<'alipay' | 'wechat' | 'mock'>('alipay')
  const currentOrder = ref<PlacedOrder | null>(null)
  const creatingPay = ref(false)
  const prepay = ref<Awaited<ReturnType<typeof createPay>> | null>(null)
  const qrDataUrl = ref('')
  const payError = ref('')
  const mockLoading = ref(false)

  // 幂等号：一次开单流程内复用，失败重试不更换；新订单才重新生成
  let idempotencyKey = genUuid()
  let pollTimer: ReturnType<typeof setInterval> | null = null

  const activeStep = computed(() => {
    if (stage.value === 'pay') return payResult.value === 'success' ? 2 : 1
    return 0
  })

  const payResult = ref<'' | 'success' | 'error'>('')
  const payResultTitle = computed(() =>
    payResult.value === 'success'
      ? t('page.orderCashier.paySuccessTitle')
      : t('page.orderCashier.payFailedTitle')
  )
  const payResultSub = computed(() =>
    payResult.value === 'success'
      ? t('page.orderCashier.paySuccessSub', { orderNo: currentOrder.value?.orderNo })
      : t('page.orderCashier.payFailedSub')
  )

  const channelLabel = computed(() => {
    const channelLabelMap: Record<string, string> = {
      alipay: t('page.orderCashier.channelAlipay'),
      wechat: t('page.orderCashier.channelWechat'),
      mock: t('page.orderCashier.channelMock')
    }
    return channelLabelMap[channel.value] || ''
  })

  const totalAmount = computed(() => lines.value.reduce((sum, l) => sum + l.price * l.quantity, 0))

  // ====================== 工具 ======================
  function genUuid(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
    })
  }

  function formatMoney(n?: number): string {
    if (n === null || n === undefined || Number.isNaN(n)) return '0.00'
    return n.toFixed(2)
  }

  const availableStock = (sku: CashierSku) => Math.max(0, sku.stock - (sku.lockedStock || 0))

  const matchedSku = computed<CashierSku | null>(() => {
    if (!currentDetail.value || !skuForm.value.color || !skuForm.value.size) return null
    return (
      currentDetail.value.skus.find(
        (s) => s.color === skuForm.value.color && s.size === skuForm.value.size
      ) || null
    )
  })

  // ====================== 选品 ======================
  const loadProducts = async () => {
    productLoading.value = true
    try {
      const res = await fetchCashierProductList({
        pageNum: 1,
        pageSize: 50,
        name: keyword.value.trim() || undefined,
        osn: keyword.value.trim() ? [keyword.value.trim()] : undefined,
        status: 1
      })
      products.value = res.records || []
    } finally {
      productLoading.value = false
    }
  }

  const onPickProduct = async (row: ProductListVO | null) => {
    if (!row?.product?.id) return
    detailLoading.value = true
    currentDetail.value = null
    skuForm.value = { color: '', size: '', quantity: 1 }
    try {
      currentDetail.value = await fetchCashierProductDetail(row.product.id)
    } finally {
      detailLoading.value = false
    }
  }

  const addLine = () => {
    const sku = matchedSku.value
    if (!sku || !currentDetail.value) return
    const avail = availableStock(sku)
    if (avail <= 0) {
      ElMessage.warning(t('page.orderCashier.outOfStock'))
      return
    }
    // 同一 SKU 重复加入则累加数量
    const exist = lines.value.find((l) => l.skuId === sku.id)
    const qty = Math.min(skuForm.value.quantity, avail)
    if (exist) {
      exist.quantity = Math.min(exist.quantity + qty, exist.available)
    } else {
      lines.value.push({
        key: Date.now() + Math.random(),
        skuId: sku.id!,
        productName: currentDetail.value.product.name,
        osn: currentDetail.value.product.osn,
        color: sku.color,
        size: sku.size,
        price: Number(sku.salePrice),
        available: avail,
        quantity: qty
      })
    }
    skuForm.value.quantity = 1
  }

  const removeLine = (idx: number) => {
    lines.value.splice(idx, 1)
  }

  // ====================== 提交订单 ======================
  const placeOrderApi = placeOrder
  const onPlaceOrder = async () => {
    if (lines.value.length === 0) {
      ElMessage.warning(t('page.orderCashier.addItemsFirst'))
      return
    }
    if (
      !receiver.value.name.trim() ||
      !receiver.value.phone.trim() ||
      !receiver.value.address.trim()
    ) {
      ElMessage.warning(t('page.orderCashier.completeReceiver'))
      return
    }
    for (const l of lines.value) {
      if (l.quantity < 1 || l.quantity > l.available) {
        ElMessage.warning(
          t('page.orderCashier.qtyExceeds', {
            product: l.productName,
            color: l.color,
            size: l.size
          })
        )
        return
      }
    }
    placing.value = true
    try {
      // 同一开单流程内复用幂等号，失败重试返回同一订单
      const order = await placeOrderApi({
        items: lines.value.map((l) => ({ skuId: l.skuId, quantity: l.quantity })),
        receiverName: receiver.value.name.trim(),
        receiverPhone: receiver.value.phone.trim(),
        receiverAddress: receiver.value.address.trim(),
        remark: receiver.value.remark.trim() || undefined,
        idempotencyKey
      })
      currentOrder.value = order
      prepay.value = null
      qrDataUrl.value = ''
      payError.value = ''
      payResult.value = ''
      stage.value = 'pay'
      ElMessage.success(t('page.orderCashier.orderPlaced', { orderNo: order.orderNo }))
    } catch {
      // 错误已由 http 拦截器统一提示
    } finally {
      placing.value = false
    }
  }

  // ====================== 发起支付 ======================
  const createPayment = async () => {
    if (!currentOrder.value) return
    creatingPay.value = true
    payError.value = ''
    prepay.value = null
    qrDataUrl.value = ''
    try {
      const res = await createPay(currentOrder.value.orderNo, channel.value)
      prepay.value = res
      if (res.payType === 'QR' && res.codeUrl) {
        qrDataUrl.value = await QRCode.toDataURL(res.codeUrl, {
          width: 220,
          margin: 2,
          errorCorrectionLevel: 'M'
        })
      }
      startPolling()
    } catch (e: any) {
      payError.value = e?.message || t('page.orderCashier.createPayFailed')
    } finally {
      creatingPay.value = false
    }
  }

  const openPayUrl = () => {
    if (prepay.value?.payUrl) window.open(prepay.value.payUrl, '_blank')
  }

  const mockConfirm = async () => {
    if (!currentOrder.value) return
    mockLoading.value = true
    try {
      await mockConfirmPay(currentOrder.value.orderNo)
      ElMessage.success(t('page.orderCashier.mockPaid'))
      startPolling()
    } catch {
      // 拦截器已提示（如 mock 通道未开启）
    } finally {
      mockLoading.value = false
    }
  }

  // ====================== 轮询 ======================
  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  function startPolling() {
    stopPolling()
    pollTimer = setInterval(async () => {
      if (!currentOrder.value) return
      try {
        const st = await fetchPayStatus(currentOrder.value.orderNo)
        if (st.status === 20) {
          stopPolling()
          payResult.value = 'success'
        } else if (st.status === 50 || st.status === 60 || st.status === -1) {
          stopPolling()
          payResult.value = 'error'
        }
      } catch {
        // 单次轮询失败忽略，等待下一次
      }
    }, 2000)
  }

  // ====================== 重置 / 返回 ======================
  const goBill = () => {
    stopPolling()
    stage.value = 'bill'
    // 新的一单：清空明细与幂等号
    lines.value = []
    prepay.value = null
    qrDataUrl.value = ''
    payError.value = ''
    payResult.value = ''
    currentOrder.value = null
    idempotencyKey = genUuid()
  }

  // ====================== 初始化 ======================
  onMounted(async () => {
    await loadProducts()
    try {
      const profile = await fetchProfile()
      if (!receiver.value.name) receiver.value.name = profile.nickname || profile.userName || ''
      if (!receiver.value.phone) receiver.value.phone = profile.phone || ''
    } catch {
      // 未登录/接口异常时不阻塞，收货信息手填
    }
  })

  onUnmounted(() => stopPolling())
</script>

<style lang="scss" scoped>
  .step-card {
    margin-bottom: 16px;
  }

  .bill-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(360px, 1fr);
    gap: 16px;
    align-items: start;
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .right-col {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .sku-panel {
    margin-top: 12px;
    padding: 12px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-sm);
    min-height: 120px;
  }

  .sku-title {
    margin-bottom: 8px;
    font-weight: 600;
  }

  .sku-meta {
    font-size: 13px;
    color: var(--el-text-color-regular);
  }

  .sku-muted {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }

  .muted {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .danger {
    color: var(--el-color-danger);
  }

  .total-row {
    margin-top: 12px;
    text-align: right;
    font-size: 15px;
  }

  .amount {
    color: var(--el-color-danger);
    font-size: 20px;
  }

  .place-btn {
    width: 100%;
    margin-top: 8px;
  }

  .pay-card {
    max-width: 640px;
    margin: 0 auto;
  }

  .pay-amount {
    margin-bottom: 16px;
  }

  .pay-error {
    margin-top: 12px;
  }

  .qr-box {
    margin-top: 20px;
    text-align: center;
  }

  .qr-title {
    margin-bottom: 12px;
    font-weight: 600;
  }

  .qr-img {
    width: 220px;
    height: 220px;
    border: 1px solid var(--el-border-color);
    border-radius: var(--art-radius-sm);
  }

  .qr-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--el-text-color-secondary);
  }

  .pay-url-tip {
    margin-bottom: 12px;
  }

  .url-line {
    margin-top: 10px;
    word-break: break-all;
    text-align: left;
  }

  @media (max-width: 1100px) {
    .bill-grid {
      // minmax(0,1fr) 防止列宽被表格 min-content 撑破容器
      grid-template-columns: minmax(0, 1fr);
    }

    .pick-card,
    .right-col {
      min-width: 0;
    }
  }
</style>
