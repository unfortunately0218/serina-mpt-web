<!-- 唯品会开放平台（VOP）系统配置 -->
<template>
  <div v-loading="loading">
    <ElAlert
      type="info"
      :closable="false"
      show-icon
      :title="$t('page.cfgVip.tip')"
      class="vip-tip"
    />

    <ElForm label-width="160px" class="cfg-form callback-form" @submit.prevent>
      <ElFormItem :label="$t('page.cfgVip.callback')">
        <ElInput v-model="callbackUrl" readonly class="url-input">
          <template #append>
            <ElButton :disabled="!callbackUrl" @click="copyCallback">
              {{ callbackCopied ? $t('page.cfgVip.copied') : $t('page.cfgVip.copy') }}
            </ElButton>
          </template>
        </ElInput>
        <div class="tip block-tip">{{ $t('page.cfgVip.callbackTip') }}</div>
        <div class="tip block-tip">
          {{ $t('page.cfgVip.callbackSource', { source: callbackSourceLabel }) }}
        </div>
      </ElFormItem>
      <ElFormItem :label="$t('page.cfgVip.messageCallback')">
        <ElInput v-model="messageCallbackUrl" readonly class="url-input">
          <template #append>
            <ElButton :disabled="!messageCallbackUrl" @click="copyMessageCallback">
              {{ messageCallbackCopied ? $t('page.cfgVip.copied') : $t('page.cfgVip.copy') }}
            </ElButton>
          </template>
        </ElInput>
        <div class="tip block-tip">{{ $t('page.cfgVip.messageCallbackTip') }}</div>
        <div class="tip block-tip">
          {{ $t('page.cfgVip.callbackSource', { source: messageCallbackSourceLabel }) }}
        </div>
      </ElFormItem>
    </ElForm>

    <div class="top-bar">
      <ElButton size="small" :loading="testing" @click="testConnection">
        {{ $t('page.cfgVip.testConnection') }}
      </ElButton>
    </div>

    <ElTabs v-model="activeTab">
      <!-- 基础配置 -->
      <ElTabPane :label="$t('page.cfgVip.tabGeneral')" name="general">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgVip.enabled')">
            <ElSwitch v-model="form['vip.enabled']" active-value="true" inactive-value="false" />
            <span class="tip">{{ $t('page.cfgVip.enabledTip') }}</span>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgVip.env')">
            <ElSelect v-model="form['vip.env']" style="width: 200px">
              <ElOption :label="$t('page.cfgVip.envSandbox')" value="sandbox" />
              <ElOption :label="$t('page.cfgVip.envProd')" value="prod" />
            </ElSelect>
            <div class="tip block-tip">{{ $t('page.cfgVip.envTip') }}</div>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgVip.appKey')">
            <ElInput
              v-model="form['vip.app_key']"
              :placeholder="$t('page.cfgVip.appKeyPlaceholder')"
            />
            <div class="tip block-tip">{{ $t('page.cfgVip.appKeyTip') }}</div>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgVip.appSecret')">
            <ElInput
              v-model="form['vip.app_secret']"
              type="textarea"
              :rows="3"
              :placeholder="$t('page.cfgVip.appSecretPlaceholder')"
            />
            <div class="tip block-tip">{{ $t('page.cfgVip.appSecretTip') }}</div>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgVip.accessToken')">
            <ElInput
              v-model="form['vip.access_token']"
              type="textarea"
              :rows="3"
              :placeholder="$t('page.cfgVip.accessTokenPlaceholder')"
            />
            <div class="tip block-tip">{{ $t('page.cfgVip.accessTokenTip') }}</div>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgVip.refreshToken')">
            <ElInput
              v-model="form['vip.refresh_token']"
              type="textarea"
              :rows="3"
              :placeholder="$t('page.cfgVip.refreshTokenPlaceholder')"
            />
            <div class="tip block-tip">{{ $t('page.cfgVip.refreshTokenTip') }}</div>
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <!-- 授权 -->
      <ElTabPane :label="$t('page.cfgVip.tabAuth')" name="auth">
        <ElAlert
          v-if="!auth.configured"
          type="warning"
          :closable="false"
          show-icon
          :title="$t('page.cfgVip.authNotConfigured')"
          class="auth-alert"
        />
        <ElAlert
          v-else-if="!auth.authorized"
          type="info"
          :closable="false"
          show-icon
          :title="$t('page.cfgVip.authNotAuthorizedTip')"
          class="auth-alert"
        />
        <ElAlert
          v-if="auth.authorized && auth.tokenExpired"
          type="error"
          :closable="false"
          show-icon
          :title="$t('page.cfgVip.tokenExpiredAlert')"
          class="auth-alert"
        />
        <ElAlert
          v-else-if="auth.authorized && auth.tokenExpiringSoon"
          type="warning"
          :closable="false"
          show-icon
          :title="$t('page.cfgVip.tokenExpiringSoonAlert')"
          class="auth-alert"
        />

        <ElDescriptions :column="1" border class="auth-desc">
          <ElDescriptionsItem :label="$t('page.cfgVip.authStatus')">
            <ElTag :type="auth.authorized ? 'success' : 'info'" size="small">
              {{ auth.authorized ? $t('page.cfgVip.authorized') : $t('page.cfgVip.notAuthorized') }}
            </ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.cfgVip.env')">
            {{ auth.env === 'prod' ? $t('page.cfgVip.envProd') : $t('page.cfgVip.envSandbox') }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.cfgVip.tokenExpiresAt')">
            <span>{{ auth.expiresAtText || '—' }}</span>
            <ElTag v-if="auth.tokenExpired" type="danger" size="small" class="status-tag">
              {{ $t('page.cfgVip.tokenExpired') }}
            </ElTag>
            <ElTag
              v-else-if="auth.tokenExpiringSoon"
              type="warning"
              size="small"
              class="status-tag"
            >
              {{ $t('page.cfgVip.tokenExpiringSoon') }}
            </ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.cfgVip.refreshToken')">
            <ElTag :type="auth.hasRefreshToken ? 'success' : 'info'" size="small">
              {{ auth.hasRefreshToken ? $t('page.cfgVip.saved') : $t('page.cfgVip.notSaved') }}
            </ElTag>
          </ElDescriptionsItem>
        </ElDescriptions>

        <div class="auth-actions">
          <ElButton
            v-if="canWrite"
            type="primary"
            size="small"
            :loading="authLoading"
            :disabled="!auth.configured"
            @click="openAuth"
          >
            {{ auth.authorized ? $t('page.cfgVip.reauthorize') : $t('page.cfgVip.authorize') }}
          </ElButton>
          <ElButton size="small" :loading="refreshingStatus" @click="refreshStatus">
            {{ $t('page.cfgVip.refreshStatus') }}
          </ElButton>
          <ElButton
            v-if="canWrite && auth.authorized && auth.hasRefreshToken"
            size="small"
            :loading="refreshingToken"
            @click="handleRefreshToken"
          >
            {{ $t('page.cfgVip.refreshTokenButton') }}
          </ElButton>
        </div>
        <div class="tip auth-tip">{{ $t('page.cfgVip.authTip') }}</div>

        <ElAlert
          v-if="authUrlFallback"
          type="warning"
          :closable="false"
          show-icon
          :title="$t('page.cfgVip.authPopupBlocked')"
          class="auth-alert"
        >
          <ElLink type="primary" :href="authUrlFallback" target="_blank">
            {{ $t('page.cfgVip.openAuthLink') }}
          </ElLink>
        </ElAlert>
      </ElTabPane>
    </ElTabs>

    <div v-if="canWrite" class="footer">
      <ElAlert type="info" :closable="false" class="save-tip">
        {{ $t('page.cfgVip.saveTip') }}
      </ElAlert>
      <ElButton type="primary" size="small" :loading="saving" @click="save">
        {{ $t('page.cfgVip.saveConfig') }}
      </ElButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElDescriptions,
    ElDescriptionsItem,
    ElForm,
    ElFormItem,
    ElInput,
    ElLink,
    ElMessage,
    ElOption,
    ElSelect,
    ElSwitch,
    ElTabPane,
    ElTabs,
    ElTag
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { copyText } from '@/utils/ui/clipboard'
  import {
    fetchVipAuthStatus,
    fetchVipAuthUrl,
    fetchVipConfig,
    MASK_VIP,
    refreshVipToken,
    SENSITIVE_VIP_KEYS,
    testVipConnection,
    updateVipConfig,
    type VipAuthStatus,
    type VipConfigMap
  } from '@/api/vip'

  defineOptions({ name: 'VipSettings' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const activeTab = ref('general')
  const loading = ref(false)
  const saving = ref(false)
  const testing = ref(false)
  const authLoading = ref(false)
  const refreshingStatus = ref(false)
  const refreshingToken = ref(false)
  const callbackCopied = ref(false)
  const messageCallbackCopied = ref(false)
  const authUrlFallback = ref('')

  const form = ref<VipConfigMap>({})
  /** 进入时的原始（脱敏）值，用于判断敏感字段是否被修改 */
  const original = ref<VipConfigMap>({})

  const callbackUrl = ref('')
  const callbackUrlSource = ref('none')
  const messageCallbackUrl = ref('')
  const messageCallbackUrlSource = ref('none')

  const auth = ref<VipAuthStatus>({
    configured: false,
    enabled: false,
    authorized: false,
    env: 'sandbox',
    expiresAt: null,
    expiresAtText: null,
    tokenExpired: false,
    tokenExpiringSoon: false,
    hasRefreshToken: false
  })

  let authPopup: Window | null = null
  let authTimer: number | undefined

  const sourceLabel = (source: string) => {
    switch (source) {
      case 'host.backend':
        return t('page.cfgVip.sourceHostBackend')
      case 'request':
        return t('page.cfgVip.sourceRequest')
      default:
        return t('page.cfgVip.sourceNone')
    }
  }

  const callbackSourceLabel = computed(() => sourceLabel(callbackUrlSource.value))
  const messageCallbackSourceLabel = computed(() => sourceLabel(messageCallbackUrlSource.value))

  const copyUrl = async (url: string): Promise<boolean> => {
    if (!url) return false
    if (await copyText(url)) {
      ElMessage.success(t('page.common.copySuccess'))
      return true
    }
    ElMessage.error(t('page.cfgVip.copyFailed'))
    return false
  }

  const copyCallback = async () => {
    if (await copyUrl(callbackUrl.value)) {
      callbackCopied.value = true
      window.setTimeout(() => (callbackCopied.value = false), 2000)
    }
  }

  const copyMessageCallback = async () => {
    if (await copyUrl(messageCallbackUrl.value)) {
      messageCallbackCopied.value = true
      window.setTimeout(() => (messageCallbackCopied.value = false), 2000)
    }
  }

  const normalize = (cfg: VipConfigMap): VipConfigMap => ({
    ...cfg,
    'vip.enabled': (cfg['vip.enabled'] || 'false').toLowerCase(),
    'vip.env': (cfg['vip.env'] || 'sandbox').toLowerCase()
  })

  const loadConfig = async () => {
    try {
      const res = await fetchVipConfig()
      const cfg = normalize(res.config || {})
      form.value = { ...cfg }
      original.value = { ...cfg }
      callbackUrl.value = res.callbackUrl || ''
      callbackUrlSource.value = res.callbackUrlSource || 'none'
      messageCallbackUrl.value = res.messageCallbackUrl || ''
      messageCallbackUrlSource.value = res.messageCallbackUrlSource || 'none'
    } catch {
      // 拦截器已提示
    }
  }

  const loadStatus = async (silent = false) => {
    try {
      auth.value = await fetchVipAuthStatus(silent)
    } catch {
      // silent 模式不提示，非 silent 由拦截器提示
    }
  }

  const load = async () => {
    loading.value = true
    try {
      await Promise.all([loadConfig(), loadStatus()])
    } finally {
      loading.value = false
    }
  }

  const refreshStatus = async () => {
    refreshingStatus.value = true
    try {
      await loadStatus()
    } finally {
      refreshingStatus.value = false
    }
  }

  const save = async () => {
    const payload: VipConfigMap = {}
    Object.entries(form.value).forEach(([key, value]) => {
      const v = (value ?? '').trim()
      if ((SENSITIVE_VIP_KEYS as readonly string[]).includes(key)) {
        if (v === original.value[key]) return
        if (v.includes(MASK_VIP)) return
      } else if (v === (original.value[key] ?? '')) {
        return
      }
      payload[key] = key === 'vip.env' ? v.toLowerCase() : v
    })
    if (Object.keys(payload).length === 0) {
      ElMessage.warning(t('page.cfgVip.noChanges'))
      return
    }
    saving.value = true
    try {
      await updateVipConfig(payload)
      ElMessage.success(t('page.cfgVip.saved'))
      await load()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  const testConnection = async () => {
    testing.value = true
    try {
      const res = await testVipConnection()
      if (res?.ok) {
        ElMessage.success(res.message || t('page.cfgVip.connected'))
        await loadStatus(true)
      } else {
        ElMessage.error(res?.message || t('page.cfgVip.connectFailed'))
      }
    } catch {
      // 拦截器已提示
    } finally {
      testing.value = false
    }
  }

  const stopAuthWatch = () => {
    if (authTimer !== undefined) {
      window.clearInterval(authTimer)
      authTimer = undefined
    }
  }

  const onAuthMessage = async (event: MessageEvent) => {
    const data = event.data as { type?: string; ok?: boolean } | null
    if (!data || data.type !== 'vip-auth-result') return
    stopAuthWatch()
    authPopup = null
    authUrlFallback.value = ''
    await loadStatus(true)
    if (data.ok) ElMessage.success(t('page.cfgVip.authOk'))
    else ElMessage.error(t('page.cfgVip.authFailed'))
  }

  const startAuthWatch = () => {
    stopAuthWatch()
    authTimer = window.setInterval(async () => {
      if (authPopup && !authPopup.closed) return
      stopAuthWatch()
      authPopup = null
      const before = auth.value.authorized
      await loadStatus(true)
      if (!before && auth.value.authorized) {
        ElMessage.success(t('page.cfgVip.authOk'))
      }
    }, 2000)
  }

  const openAuth = async () => {
    authLoading.value = true
    authUrlFallback.value = ''
    try {
      const res = await fetchVipAuthUrl()
      const popup = window.open(res.url, 'vip-auth', 'width=1080,height=780,left=120,top=80')
      if (!popup) {
        authUrlFallback.value = res.url
        ElMessage.warning(t('page.cfgVip.authPopupBlocked'))
        return
      }
      authPopup = popup
      startAuthWatch()
    } catch {
      // 拦截器已提示
    } finally {
      authLoading.value = false
    }
  }

  const handleRefreshToken = async () => {
    refreshingToken.value = true
    try {
      await refreshVipToken()
      ElMessage.success(t('page.cfgVip.tokenRefreshed'))
      await loadStatus(true)
    } catch {
      // 拦截器已提示
    } finally {
      refreshingToken.value = false
    }
  }

  onMounted(() => {
    window.addEventListener('message', onAuthMessage)
    load()
  })

  onBeforeUnmount(() => {
    stopAuthWatch()
    window.removeEventListener('message', onAuthMessage)
  })
</script>

<style lang="scss" scoped>
  .cfg-form {
    max-width: 760px;
  }

  .callback-form {
    margin-top: 12px;
  }

  .url-input {
    width: 100%;
  }

  .vip-tip {
    margin-bottom: 4px;
  }

  .tip {
    color: var(--el-text-color-secondary);
    font-size: 12px;
    line-height: 1.6;
  }

  .block-tip {
    display: block;
    width: 100%;
    margin-top: 6px;
  }

  .top-bar {
    margin-bottom: 8px;
  }

  .footer {
    margin-top: 8px;
  }

  .save-tip {
    max-width: 760px;
  }

  .auth-desc {
    max-width: 760px;
  }

  .status-tag {
    margin-left: 8px;
  }

  .auth-alert {
    max-width: 760px;
    margin-bottom: 12px;
  }

  .auth-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
    margin-bottom: 8px;
  }

  .auth-tip {
    max-width: 760px;
    margin-bottom: 12px;
  }
</style>
