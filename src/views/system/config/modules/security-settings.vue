<!-- 安全与系统配置 -->
<template>
  <div v-loading="loading">
    <ElTabs v-model="activeTab">
      <ElTabPane :label="$t('page.cfgSecurity.tabSign')" name="sign">
        <ElForm
          :model="form"
          label-width="180px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSecurity.signExpire')">
            <ElInputNumber v-model="signExpireMs" :min="1000" :step="1000" style="width: 200px" />
            <span class="tip">{{ $t('page.cfgSecurity.replayWindow') }}</span>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.redisPrefix')">
            <ElInput
              v-model="form['sign.redis.prefix']"
              :placeholder="$t('page.cfgSecurity.redisPrefixPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.redisExpire')">
            <ElInputNumber v-model="signRedisExpireHours" :min="1" style="width: 200px" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.secretExpire')">
            <ElInputNumber v-model="signSecretExpireHours" :min="1" style="width: 200px" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.aesKey')">
            <ElInput v-model="form['sign.aes.key']" :placeholder="secretPlaceholder" />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgSecurity.tabAuth')" name="auth">
        <ElForm
          :model="form"
          label-width="180px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSecurity.jwtKey')">
            <ElInput
              v-model="form['jwt.key']"
              type="textarea"
              :rows="2"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.backendTokenExpire')">
            <ElInputNumber
              v-model="jwtBackendExpireMs"
              :min="60000"
              :step="60000"
              style="width: 220px"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.frontendTokenExpire')">
            <ElInputNumber
              v-model="jwtFrontendExpireMs"
              :min="60000"
              :step="60000"
              style="width: 220px"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.rsaExpire')">
            <ElInputNumber v-model="rsaExpireMs" :min="1" style="width: 200px" />
            <span class="tip">{{ $t('page.cfgSecurity.rsaExpireTip') }}</span>
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgSecurity.tabSystem')" name="system">
        <ElForm
          :model="form"
          label-width="180px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSecurity.backendHost')">
            <ElInput
              v-model="form['host.backend']"
              :placeholder="$t('page.cfgSecurity.backendHostPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.frontendHost')">
            <ElInput
              v-model="form['host.frontend']"
              :placeholder="$t('page.cfgSecurity.frontendHostPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.verifyExpire')">
            <ElInputNumber
              v-model="verifyExpireMs"
              :min="60000"
              :step="60000"
              style="width: 200px"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.verifyLength')">
            <ElInputNumber v-model="verifyCodeLength" :min="4" :max="8" style="width: 200px" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.resendInterval')">
            <ElInputNumber v-model="verifyResendSeconds" :min="10" style="width: 200px" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.dailyLimit')">
            <ElInputNumber v-model="verifyDailyLimit" :min="1" style="width: 200px" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.maxError')">
            <ElInputNumber v-model="verifyMaxError" :min="1" style="width: 200px" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSecurity.logOnly')">
            <ElSwitch v-model="verifyLogOnly" />
            <span class="tip">{{ $t('page.cfgSecurity.logOnlyTip') }}</span>
          </ElFormItem>
        </ElForm>
      </ElTabPane>
    </ElTabs>

    <div class="footer">
      <ElButton v-if="canWrite" type="primary" size="small" :loading="saving" @click="save">
        {{ $t('page.cfgSecurity.saveConfig') }}
      </ElButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import {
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
  import { batchUpdateConfig, fetchConfigList, updateConfig } from '@/api/config'

  defineOptions({ name: 'SecuritySettings' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const SECURITY_PREFIXES = ['sign.', 'jwt.', 'host.', 'verify.', 'rsa.']
  const SENSITIVE_KEYS = ['sign.aes.key', 'jwt.key']

  const activeTab = ref('sign')
  const loading = ref(false)
  const saving = ref(false)
  const form = ref<Record<string, string>>({})
  const original = ref<Record<string, string>>({})
  const secretPlaceholder = computed(() => t('page.cfgSecurity.secretPlaceholder'))

  const signExpireMs = ref(30000)
  const signRedisExpireHours = ref(2)
  const signSecretExpireHours = ref(24)
  const jwtBackendExpireMs = ref(86400000)
  const jwtFrontendExpireMs = ref(86400000)
  const rsaExpireMs = ref(5)
  const verifyExpireMs = ref(300000)
  const verifyCodeLength = ref(6)
  const verifyResendSeconds = ref(60)
  const verifyDailyLimit = ref(10)
  const verifyMaxError = ref(5)
  const verifyLogOnly = ref(true)

  const load = async () => {
    loading.value = true
    try {
      const list = await fetchConfigList()
      const items = list.filter((i) => SECURITY_PREFIXES.some((p) => i.configKey.startsWith(p)))
      const values: Record<string, string> = {}
      for (const item of items) values[item.configKey] = item.configValue ?? ''
      form.value = { ...values }
      original.value = { ...values }

      const num = (key: string, fallback: number) => {
        const n = Number(values[key])
        return values[key] && Number.isFinite(n) ? n : fallback
      }
      signExpireMs.value = num('sign.request.expire.ms', 30000)
      signRedisExpireHours.value = num('sign.redis.expire.hours', 2)
      signSecretExpireHours.value = num('sign.secret.expire.hours', 24)
      jwtBackendExpireMs.value = num('jwt.backend.expire.ms', 86400000)
      jwtFrontendExpireMs.value = num('jwt.frontend.expire.ms', 86400000)
      rsaExpireMs.value = num('rsa.expire.ms', 5)
      verifyExpireMs.value = num('verify.expire.ms', 300000)
      verifyCodeLength.value = num('verify.code.length', 6)
      verifyResendSeconds.value = num('verify.resend.interval.seconds', 60)
      verifyDailyLimit.value = num('verify.daily.limit', 10)
      verifyMaxError.value = num('verify.max.error.times', 5)
      verifyLogOnly.value = (values['verify.log-only'] ?? 'true') !== 'false'
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const save = async () => {
    saving.value = true
    try {
      // 数字框被清空时模型可能为 null/NaN，回退默认值，避免把非法值写入配置
      const numericUpdates: Record<string, string> = {
        'sign.request.expire.ms': String(signExpireMs.value || 30000),
        'sign.redis.expire.hours': String(signRedisExpireHours.value || 2),
        'sign.secret.expire.hours': String(signSecretExpireHours.value || 24),
        'jwt.backend.expire.ms': String(jwtBackendExpireMs.value || 86400000),
        'jwt.frontend.expire.ms': String(jwtFrontendExpireMs.value || 86400000),
        'rsa.expire.ms': String(rsaExpireMs.value || 5),
        'verify.expire.ms': String(verifyExpireMs.value || 300000),
        'verify.code.length': String(verifyCodeLength.value || 6),
        'verify.resend.interval.seconds': String(verifyResendSeconds.value || 60),
        'verify.daily.limit': String(verifyDailyLimit.value || 10),
        'verify.max.error.times': String(verifyMaxError.value || 5),
        'verify.log-only': String(verifyLogOnly.value)
      }

      const updates: { configKey: string; configValue: string }[] = []

      for (const [key, value] of Object.entries(numericUpdates)) {
        const oldVal = original.value[key] ?? ''
        if (value !== oldVal) updates.push({ configKey: key, configValue: value })
      }

      for (const [key, value] of Object.entries(form.value)) {
        const oldVal = original.value[key] ?? ''
        if (value === oldVal) continue
        if (SENSITIVE_KEYS.includes(key)) {
          if (value.includes('****')) continue
        }
        updates.push({ configKey: key, configValue: value })
      }

      if (updates.length === 0) {
        ElMessage.info(t('page.cfgSecurity.noChanges'))
        return
      }
      if (updates.length === 1) await updateConfig(updates[0])
      else await batchUpdateConfig(updates)
      ElMessage.success(t('page.cfgSecurity.saved'))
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
</style>
