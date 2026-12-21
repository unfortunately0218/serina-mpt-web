<!-- 拼多多开放平台（商家后台系统自研应用）系统配置 -->
<template>
  <div v-loading="loading">
    <ElAlert
      type="info"
      :closable="false"
      show-icon
      :title="$t('page.cfgPdd.tip')"
      class="pdd-tip"
    />

    <ElForm label-width="160px" class="cfg-form callback-form" @submit.prevent>
      <ElFormItem :label="$t('page.cfgPdd.callback')">
        <ElInput v-model="callbackUrl" readonly class="url-input">
          <template #append>
            <ElButton :disabled="!callbackUrl" @click="copyCallback">
              {{ callbackCopied ? $t('page.cfgPdd.copied') : $t('page.cfgPdd.copy') }}
            </ElButton>
          </template>
        </ElInput>
        <div class="tip block-tip">{{ $t('page.cfgPdd.callbackTip') }}</div>
        <div class="tip block-tip">
          {{ $t('page.cfgPdd.callbackSource', { source: callbackSourceLabel }) }}
        </div>
      </ElFormItem>
    </ElForm>

    <div class="top-bar">
      <ElButton size="small" :loading="testing" @click="testConnection">
        {{ $t('page.cfgPdd.testConnection') }}
      </ElButton>
    </div>

    <ElTabs v-model="activeTab">
      <!-- 基础配置 -->
      <ElTabPane :label="$t('page.cfgPdd.tabGeneral')" name="general">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgPdd.enabled')">
            <ElSwitch
              v-model="form['pdd.enabled']"
              active-value="true"
              inactive-value="false"
            />
            <span class="tip">{{ $t('page.cfgPdd.enabledTip') }}</span>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPdd.clientId')">
            <ElInput
              v-model="form['pdd.client_id']"
              :placeholder="$t('page.cfgPdd.clientIdPlaceholder')"
            />
            <div class="tip block-tip">{{ $t('page.cfgPdd.clientIdTip') }}</div>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPdd.clientSecret')">
            <ElInput
              v-model="form['pdd.client_secret']"
              type="textarea"
              :rows="3"
              :placeholder="$t('page.cfgPdd.clientSecretPlaceholder')"
            />
            <div class="tip block-tip">{{ $t('page.cfgPdd.clientSecretTip') }}</div>
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <!-- 授权 -->
      <ElTabPane :label="$t('page.cfgPdd.tabAuth')" name="auth">
        <ElAlert
          v-if="!auth.configured"
          type="warning"
          :closable="false"
          show-icon
          :title="$t('page.cfgPdd.authNotConfigured')"
          class="auth-alert"
        />
        <ElAlert
          v-else-if="!auth.authorized"
          type="info"
          :closable="false"
          show-icon
          :title="$t('page.cfgPdd.authNotAuthorizedTip')"
          class="auth-alert"
        />
        <ElAlert
          v-if="auth.authorized && auth.tokenExpired"
          type="error"
          :closable="false"
          show-icon
          :title="$t('page.cfgPdd.tokenExpiredAlert')"
          class="auth-alert"
        />
        <ElAlert
          v-else-if="auth.authorized && auth.tokenExpiringSoon"
          type="warning"
          :closable="false"
          show-icon
          :title="$t('page.cfgPdd.tokenExpiringSoonAlert')"
          class="auth-alert"
        />

        <ElDescriptions :column="1" border class="auth-desc">
          <ElDescriptionsItem :label="$t('page.cfgPdd.authStatus')">
            <ElTag :type="auth.authorized ? 'success' : 'info'" size="small">
              {{ auth.authorized ? $t('page.cfgPdd.authorized') : $t('page.cfgPdd.notAuthorized') }}
            </ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.cfgPdd.ownerName')">
            {{ auth.ownerName || '—' }}
            <span v-if="auth.ownerId" class="sub-value">（{{ auth.ownerId }}）</span>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.cfgPdd.mallName')">
            {{ auth.mallName || '—' }}
            <span v-if="auth.mallId" class="sub-value">（{{ auth.mallId }}）</span>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.cfgPdd.tokenExpiresAt')">
            <span>{{ auth.expiresAtText || '—' }}</span>
            <ElTag v-if="auth.tokenExpired" type="danger" size="small" class="status-tag">
              {{ $t('page.cfgPdd.tokenExpired') }}
            </ElTag>
            <ElTag
              v-else-if="auth.tokenExpiringSoon"
              type="warning"
              size="small"
              class="status-tag"
            >
              {{ $t('page.cfgPdd.tokenExpiringSoon') }}
            </ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.cfgPdd.refreshToken')">
            <ElTag :type="auth.hasRefreshToken ? 'success' : 'info'" size="small">
              {{ auth.hasRefreshToken ? $t('page.cfgPdd.saved') : $t('page.cfgPdd.notSaved') }}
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
            {{ auth.authorized ? $t('page.cfgPdd.reauthorize') : $t('page.cfgPdd.authorize') }}
          </ElButton>
          <ElButton size="small" :loading="refreshingStatus" @click="refreshStatus">
            {{ $t('page.cfgPdd.refreshStatus') }}
          </ElButton>
          <ElButton
            v-if="canWrite && auth.authorized && auth.hasRefreshToken"
            size="small"
            :loading="refreshingToken"
            @click="handleRefreshToken"
          >
            {{ $t('page.cfgPdd.refreshTokenButton') }}
          </ElButton>
        </div>
        <div class="tip auth-tip">{{ $t('page.cfgPdd.authTip') }}</div>

        <ElAlert
          v-if="authUrlFallback"
          type="warning"
          :closable="false"
          show-icon
          :title="$t('page.cfgPdd.authPopupBlocked')"
          class="auth-alert"
        >
          <ElLink type="primary" :href="authUrlFallback" target="_blank">
            {{ $t('page.cfgPdd.openAuthLink') }}
          </ElLink>
        </ElAlert>
      </ElTabPane>

      <!-- 同步参数 -->
      <ElTabPane :label="$t('page.cfgPdd.tabSync')" name="sync">
        <ElAlert
          type="info"
          :closable="false"
          :title="$t('page.cfgPdd.syncTip')"
          class="auth-alert sync-tip"
        />
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgPdd.orderFirstDays')">
            <ElInputNumber v-model="num.firstDays" :min="1" :max="90" :step="1" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPdd.orderWindowMinutes')">
            <ElInputNumber v-model="num.windowMinutes" :min="1" :max="30" :step="1" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPdd.orderSyncInterval')">
            <ElInputNumber
              v-model="num.syncIntervalMs"
              :min="10000"
              :max="3600000"
              :step="10000"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPdd.stockSyncEnabled')">
            <ElSwitch
              v-model="form['pdd.stock.sync.enabled']"
              active-value="true"
              inactive-value="false"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPdd.stockBufferRatio')">
            <ElInputNumber
              v-model="num.bufferRatio"
              :min="0"
              :max="1"
              :step="0.01"
              :precision="4"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPdd.stockOffShelfThreshold')">
            <ElInputNumber v-model="num.offShelfThreshold" :min="0" :step="1" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPdd.shipDefaultLogisticsId')">
            <ElInput v-model="form['pdd.ship.default-logistics-id']" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgPdd.decryptMode')">
            <ElSelect v-model="form['pdd.decrypt.mode']" style="width: 200px">
              <ElOption :label="$t('page.cfgPdd.decryptNone')" value="none" />
              <ElOption :label="$t('page.cfgPdd.decryptMask')" value="mask" />
              <ElOption :label="$t('page.cfgPdd.decryptPlain')" value="plain" />
            </ElSelect>
          </ElFormItem>
        </ElForm>
      </ElTabPane>
    </ElTabs>

    <div v-if="canWrite" class="footer">
      <ElAlert type="info" :closable="false" class="save-tip">
        {{ $t('page.cfgPdd.saveTip') }}
      </ElAlert>
      <ElButton type="primary" size="small" :loading="saving" @click="save">
        {{ $t('page.cfgPdd.saveConfig') }}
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
    ElInputNumber,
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
    fetchPddAuthStatus,
    fetchPddAuthUrl,
    fetchPddConfig,
    MASK_PDD,
    refreshPddToken,
    SENSITIVE_PDD_KEYS,
    testPddConnection,
    updatePddConfig,
    type PddAuthStatus,
    type PddConfigMap
  } from '@/api/pdd'

  defineOptions({ name: 'PddSettings' })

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
  const authUrlFallback = ref('')

  const form = ref<PddConfigMap>({})
  /** 进入时的原始（脱敏）值，用于判断敏感字段是否被修改 */
  const original = ref<PddConfigMap>({})

  const callbackUrl = ref('')
  const callbackUrlSource = ref('none')

  const num = ref<{
    firstDays?: number
    windowMinutes?: number
    syncIntervalMs?: number
    bufferRatio?: number
    offShelfThreshold?: number
  }>({})

  const auth = ref<PddAuthStatus>({
    configured: false,
    enabled: false,
    authorized: false,
    ownerId: '',
    ownerName: '',
    mallId: '',
    mallName: '',
    expiresAt: null,
    expiresAtText: null,
    tokenExpired: false,
    tokenExpiringSoon: false,
    hasRefreshToken: false
  })

  let authPopup: Window | null = null
  let authTimer: number | undefined

  const callbackSourceLabel = computed(() => {
    switch (callbackUrlSource.value) {
      case 'host.backend':
        return t('page.cfgPdd.sourceHostBackend')
      case 'request':
        return t('page.cfgPdd.sourceRequest')
      default:
        return t('page.cfgPdd.sourceNone')
    }
  })

  const parseNum = (v: string | undefined): number | undefined => {
    const n = Number(v)
    return v !== undefined && v !== '' && !Number.isNaN(n) ? n : undefined
  }

  const copyCallback = async () => {
    if (!callbackUrl.value) return
    if (await copyText(callbackUrl.value)) {
      callbackCopied.value = true
      window.setTimeout(() => (callbackCopied.value = false), 2000)
      ElMessage.success(t('page.common.copySuccess'))
    } else {
      ElMessage.error(t('page.cfgPdd.copyFailed'))
    }
  }

  const loadConfig = async () => {
    try {
      const res = await fetchPddConfig()
      const cfg = res.config || {}
      form.value = { ...cfg }
      original.value = { ...cfg }
      callbackUrl.value = res.callbackUrl || ''
      callbackUrlSource.value = res.callbackUrlSource || 'none'
      num.value = {
        firstDays: parseNum(cfg['pdd.order.first-days']),
        windowMinutes: parseNum(cfg['pdd.order.window-minutes']),
        syncIntervalMs: parseNum(cfg['pdd.order.sync.interval-ms']),
        bufferRatio: parseNum(cfg['pdd.stock.buffer-ratio']),
        offShelfThreshold: parseNum(cfg['pdd.stock.off-shelf-threshold'])
      }
    } catch {
      // 拦截器已提示
    }
  }

  const loadStatus = async (silent = false) => {
    try {
      auth.value = await fetchPddAuthStatus(silent)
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
    const numericFields: Array<[keyof typeof num.value, string]> = [
      ['firstDays', 'pdd.order.first-days'],
      ['windowMinutes', 'pdd.order.window-minutes'],
      ['syncIntervalMs', 'pdd.order.sync.interval-ms'],
      ['bufferRatio', 'pdd.stock.buffer-ratio'],
      ['offShelfThreshold', 'pdd.stock.off-shelf-threshold']
    ]
    const payload: PddConfigMap = {}
    Object.entries(form.value).forEach(([key, value]) => {
      const v = (value ?? '').trim()
      if ((SENSITIVE_PDD_KEYS as readonly string[]).includes(key)) {
        if (v === original.value[key]) return
        if (v.includes(MASK_PDD)) return
      } else if (v === (original.value[key] ?? '')) {
        return
      }
      payload[key] = v
    })
    numericFields.forEach(([field, key]) => {
      const n = num.value[field]
      if (n === undefined || n === null) return
      const v = String(n)
      if (v !== (original.value[key] ?? '')) payload[key] = v
    })
    if (Object.keys(payload).length === 0) {
      ElMessage.warning(t('page.cfgPdd.noChanges'))
      return
    }
    saving.value = true
    try {
      await updatePddConfig(payload)
      ElMessage.success(t('page.cfgPdd.saved'))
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
      const res = await testPddConnection()
      if (res?.ok) {
        ElMessage.success(res.message || t('page.cfgPdd.connected'))
        await loadStatus(true)
      } else {
        ElMessage.error(res?.message || t('page.cfgPdd.connectFailed'))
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
    if (!data || data.type !== 'pdd-auth-result') return
    stopAuthWatch()
    authPopup = null
    authUrlFallback.value = ''
    await loadStatus(true)
    if (data.ok) ElMessage.success(t('page.cfgPdd.authOk'))
    else ElMessage.error(t('page.cfgPdd.authFailed'))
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
        ElMessage.success(t('page.cfgPdd.authOk'))
      }
    }, 2000)
  }

  const openAuth = async () => {
    authLoading.value = true
    authUrlFallback.value = ''
    try {
      const res = await fetchPddAuthUrl()
      const popup = window.open(res.url, 'pdd-auth', 'width=1080,height=780,left=120,top=80')
      if (!popup) {
        authUrlFallback.value = res.url
        ElMessage.warning(t('page.cfgPdd.authPopupBlocked'))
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
      await refreshPddToken()
      ElMessage.success(t('page.cfgPdd.tokenRefreshed'))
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

  .pdd-tip {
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

  .sub-value {
    color: var(--el-text-color-secondary);
  }

  .status-tag {
    margin-left: 8px;
  }

  .auth-alert {
    max-width: 760px;
    margin-bottom: 12px;
  }

  .sync-tip {
    margin-top: 4px;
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
