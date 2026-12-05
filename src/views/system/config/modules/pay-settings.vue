<!-- 支付设置（原支付配置页，迁入系统配置） -->
<template>
  <div v-loading="loading">
    <ElTabs v-model="activeTab">
      <!-- 通用 -->
      <ElTabPane :label="$t('page.cfgPay.tabGeneral')" name="general">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgPay.payEnabled')">
            <ElSwitch v-model="form['pay.enabled']" active-value="true" inactive-value="false" />
            <span class="tip">{{ $t('page.cfgPay.payEnabledTip') }}</span>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.mockEnabled')">
            <ElSwitch
              v-model="form['pay.mock.enabled']"
              active-value="true"
              inactive-value="false"
            />
            <span class="tip">{{ $t('page.cfgPay.mockEnabledTip') }}</span>
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <!-- 支付宝 -->
      <ElTabPane :label="$t('page.cfgPay.tabAlipay')" name="alipay">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgPay.alipayEnabled')">
            <ElSwitch
              v-model="form['pay.alipay.enabled']"
              active-value="true"
              inactive-value="false"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.environment')">
            <ElSwitch
              v-model="form['pay.alipay.sandbox']"
              active-value="true"
              inactive-value="false"
              :active-text="$t('page.cfgPay.sandbox')"
              :inactive-text="$t('page.cfgPay.production')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.gateway')">
            <ElInput
              v-model="form['pay.alipay.gateway']"
              :placeholder="$t('page.cfgPay.gatewayPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.appId')">
            <ElInput
              v-model="form['pay.alipay.app_id']"
              :placeholder="$t('page.cfgPay.alipayAppIdPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.privateKey')">
            <ElInput
              v-model="form['pay.alipay.private_key']"
              type="textarea"
              :rows="3"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.alipayPublicKey')">
            <ElInput
              v-model="form['pay.alipay.public_key']"
              type="textarea"
              :rows="3"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.notifyUrl')">
            <ElInput
              v-model="form['pay.alipay.notify_url']"
              placeholder="https://your-domain/api/pay/notify/alipay"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.returnUrl')">
            <ElInput
              v-model="form['pay.alipay.return_url']"
              :placeholder="$t('page.cfgPay.returnUrlPlaceholder')"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <!-- 微信 -->
      <ElTabPane :label="$t('page.cfgPay.tabWechat')" name="wechat">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgPay.wechatEnabled')">
            <ElSwitch
              v-model="form['pay.wechat.enabled']"
              active-value="true"
              inactive-value="false"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.wechatAppId')">
            <ElInput
              v-model="form['pay.wechat.app_id']"
              :placeholder="$t('page.cfgPay.wechatAppIdPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.mchId')">
            <ElInput
              v-model="form['pay.wechat.mch_id']"
              :placeholder="$t('page.cfgPay.mchIdPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.apiV3Key')">
            <ElInput
              v-model="form['pay.wechat.api_v3_key']"
              type="textarea"
              :rows="2"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.certSerialNo')">
            <ElInput v-model="form['pay.wechat.cert_serial_no']" :placeholder="secretPlaceholder" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.mchPrivateKey')">
            <ElInput
              v-model="form['pay.wechat.private_key']"
              type="textarea"
              :rows="3"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPay.notifyUrl')">
            <ElInput
              v-model="form['pay.wechat.notify_url']"
              placeholder="https://your-domain/api/pay/notify/wechat"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <!-- 订单 -->
      <ElTabPane :label="$t('page.cfgPay.tabOrder')" name="order">
        <ElForm label-width="160px" class="cfg-form" :disabled="!canWrite" @submit.prevent>
          <ElFormItem :label="$t('page.cfgPay.orderTimeout')">
            <ElInputNumber v-model="orderTimeout" :min="1" :max="1440" />
            <span class="tip">{{ $t('page.cfgPay.orderTimeoutTip') }}</span>
          </ElFormItem>
        </ElForm>
      </ElTabPane>
    </ElTabs>

    <div class="footer">
      <ElAlert type="info" :closable="false" class="save-tip">
        {{ $t('page.cfgPay.saveTip') }}
      </ElAlert>
      <ElButton v-if="canWrite" type="primary" size="small" :loading="saving" @click="save">
        {{ $t('page.cfgPay.saveConfig') }}
      </ElButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElForm,
    ElFormItem,
    ElInput,
    ElInputNumber,
    ElMessage,
    ElSwitch,
    ElTabPane,
    ElTabs
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    fetchOrderTimeout,
    fetchPaymentConfig,
    MASK_MARK,
    SENSITIVE_PAY_KEYS,
    updateOrderTimeout,
    updatePaymentConfig,
    type PaymentConfigMap
  } from '@/api/payment'

  defineOptions({ name: 'PaySettings' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const activeTab = ref('general')
  const loading = ref(false)
  const saving = ref(false)
  const form = ref<PaymentConfigMap>({})
  /** 进入时的原始（脱敏）值，用于判断敏感字段是否被修改 */
  const original = ref<PaymentConfigMap>({})
  const orderTimeout = ref(30)

  const secretPlaceholder = computed(() => t('page.cfgPay.secretPlaceholder'))

  const load = async () => {
    loading.value = true
    try {
      const [cfg, timeout] = await Promise.all([fetchPaymentConfig(), fetchOrderTimeout()])
      form.value = { ...cfg }
      original.value = { ...cfg }
      if (typeof timeout === 'number') orderTimeout.value = timeout
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const save = async () => {
    saving.value = true
    try {
      // 敏感字段：未修改（仍为脱敏占位）时不回传，避免覆盖真实私钥
      const payload: PaymentConfigMap = {}
      Object.entries(form.value).forEach(([key, value]) => {
        const v = value ?? ''
        if ((SENSITIVE_PAY_KEYS as readonly string[]).includes(key)) {
          if (v === original.value[key]) return
          if (v.includes(MASK_MARK)) return
        }
        payload[key] = v
      })
      await updatePaymentConfig(payload)
      await updateOrderTimeout(orderTimeout.value)
      ElMessage.success(t('page.cfgPay.saved'))
      await load()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .cfg-form {
    max-width: 640px;
  }

  .tip {
    margin-left: 12px;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .footer {
    margin-top: 8px;
  }

  .save-tip {
    max-width: 640px;
  }
</style>
