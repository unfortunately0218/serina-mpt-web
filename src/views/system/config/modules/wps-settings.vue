<!-- WPS 开放平台：AppID / AppSecret、OAuth2 回调网关、授权状态 -->
<template>
  <div v-loading="loading">
    <ElAlert
      type="info"
      :closable="false"
      show-icon
      :title="$t('page.cfgWps.tip')"
      class="wps-tip"
    />

    <ElForm
      :model="form"
      label-width="160px"
      class="cfg-form"
      :disabled="!canWrite"
      @submit.prevent
    >
      <ElFormItem :label="$t('page.cfgWps.appId')">
        <ElInput
          v-model="form['wps.app_id']"
          clearable
          :placeholder="$t('page.cfgWps.appIdPlaceholder')"
        />
        <div class="tip">{{ $t('page.cfgWps.appIdTip') }}</div>
      </ElFormItem>

      <ElFormItem :label="$t('page.cfgWps.appSecret')">
        <ElInput
          v-model="form['wps.app_secret']"
          clearable
          :placeholder="$t('page.cfgWps.appSecretPlaceholder')"
        />
        <div class="tip">{{ $t('page.cfgWps.appSecretTip') }}</div>
      </ElFormItem>

      <ElFormItem :label="$t('page.cfgWps.callback')">
        <ElInput :model-value="status?.callbackUrl || ''" readonly>
          <template #append>
            <ElButton :disabled="!status?.callbackUrl" @click="copyCallback">
              {{ callbackCopied ? $t('page.cfgWps.copied') : $t('page.cfgWps.copy') }}
            </ElButton>
          </template>
        </ElInput>
        <div class="tip">{{ $t('page.cfgWps.callbackTip') }}</div>
      </ElFormItem>

      <ElFormItem :label="$t('page.cfgWps.authStatus')">
        <div class="auth-row">
          <ElTag v-if="status?.authorized" type="success" size="small">
            {{ $t('page.cfgWps.authorized') }}
          </ElTag>
          <ElTag v-else type="warning" size="small">
            {{ $t('page.cfgWps.notAuthorized') }}
          </ElTag>
          <span v-if="status?.authorizedAt" class="auth-time">
            {{ $t('page.cfgWps.authorizedAt', { time: formatTime(status.authorizedAt) }) }}
          </span>
          <ElButton
            v-if="canAuth"
            size="small"
            :loading="authLoading"
            :disabled="!status?.configured"
            @click="authorize"
          >
            {{ status?.authorized ? $t('page.cfgWps.reauthorize') : $t('page.cfgWps.authorize') }}
          </ElButton>
        </div>
        <div class="tip">{{ $t('page.cfgWps.authTip') }}</div>
        <div class="tip">{{ $t('page.cfgWps.authAppTip') }}</div>
      </ElFormItem>

      <ElFormItem>
        <ElButton type="primary" :loading="saving" @click="save">
          {{ $t('page.cfgWps.save') }}
        </ElButton>
        <ElButton :disabled="saving" @click="load">
          {{ $t('page.cfgWps.reload') }}
        </ElButton>
      </ElFormItem>
    </ElForm>
  </div>
</template>

<script setup lang="ts">
  import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { batchUpdateConfig, fetchConfigList } from '@/api/config'
  import { getWpsAuthUrl, getWpsStatus, type WpsStatus } from '@/api/wps'
  import { useUserStore } from '@/store/modules/user'
  import { copyText } from '@/utils/ui/clipboard'

  defineOptions({ name: 'WpsSettings' })

  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const userStore = useUserStore()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )
  const canAuth = computed(
    () =>
      userStore.info.permissions?.includes('inventory:stockout-forecast:wps-auth') === true
  )

  const loading = ref(false)
  const saving = ref(false)
  const authLoading = ref(false)
  const callbackCopied = ref(false)
  const status = ref<WpsStatus | null>(null)

  const form = ref<Record<string, string>>({
    'wps.app_id': '',
    'wps.app_secret': ''
  })
  const original = ref<Record<string, string>>({ ...form.value })

  const formatTime = (value?: string | null) => (value || '').replace('T', ' ').slice(0, 16)

  const load = async () => {
    loading.value = true
    try {
      const [list, wpsStatus] = await Promise.all([fetchConfigList('wps.'), getWpsStatus()])
      const map = Object.fromEntries(list.map((item) => [item.configKey, item.configValue ?? '']))
      form.value = {
        'wps.app_id': map['wps.app_id'] ?? '',
        'wps.app_secret': map['wps.app_secret'] ?? ''
      }
      original.value = { ...form.value }
      status.value = wpsStatus || null
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const save = async () => {
    const items: { configKey: string; configValue: string }[] = []
    const appId = form.value['wps.app_id']?.trim() ?? ''
    const secret = form.value['wps.app_secret']?.trim() ?? ''

    // 脱敏值表示服务端已有 AppSecret，未改动时不回传，避免覆盖真实值
    if (appId !== (original.value['wps.app_id'] ?? '')) {
      items.push({ configKey: 'wps.app_id', configValue: appId })
    }
    if (!secret.includes('****') && secret !== (original.value['wps.app_secret'] ?? '')) {
      items.push({ configKey: 'wps.app_secret', configValue: secret })
    }

    if (!items.length) {
      ElMessage.info(t('page.cfgWps.noChanges'))
      return
    }

    saving.value = true
    try {
      await batchUpdateConfig(items)
      ElMessage.success(t('page.cfgWps.saved'))
      await load()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  const copyCallback = async () => {
    if (!status.value?.callbackUrl) return
    const ok = await copyText(status.value.callbackUrl)
    if (!ok) {
      ElMessage.warning(t('page.cfgWps.copyFailed'))
      return
    }
    callbackCopied.value = true
    setTimeout(() => (callbackCopied.value = false), 2000)
  }

  // 授权小窗：授权页与回调页都在新窗口完成，主页面通过 message / 关闭事件同步结果
  const AUTH_WINDOW_NAME = 'wps-auth-window'
  let popupTimer: number | null = null
  let authHandled = false

  const applyAuthResult = (flag: string, reason = '') => {
    if (flag === 'ok') {
      ElMessage.success(t('page.cfgWps.authOk'))
    } else if (flag === 'error') {
      ElMessage.error(t('page.cfgWps.authError', { reason }))
    }
  }

  const stopPopupWatch = () => {
    if (popupTimer) {
      window.clearInterval(popupTimer)
      popupTimer = null
    }
  }

  const watchPopup = (popup: Window) => {
    stopPopupWatch()
    authHandled = false
    popupTimer = window.setInterval(() => {
      if (!popup.closed) return
      stopPopupWatch()
      if (authHandled) return
      // 回调页在 COOP 等场景下可能无法与主页面通信，关闭后主动刷新一次授权状态兜底
      load().then(() => {
        if (status.value?.authorized) {
          ElMessage.success(t('page.cfgWps.authOk'))
        } else {
          ElMessage.info(t('page.cfgWps.popupClosedNoAuth'))
        }
      })
    }, 800)
  }

  /** 在小窗中打开金山授权页；回调页加载后自行通知主页面并关闭 */
  const authorize = async () => {
    const width = 520
    const height = 680
    const left = Math.round(window.screenX + Math.max(0, (window.outerWidth - width) / 2))
    const top = Math.round(window.screenY + Math.max(0, (window.outerHeight - height) / 2))
    // 先同步打开空白小窗保留用户手势，避免等待接口期间被浏览器拦截
    const popup = window.open(
      '',
      AUTH_WINDOW_NAME,
      `popup=yes,width=${width},height=${height},left=${left},top=${top}`
    )
    if (!popup) {
      ElMessage.warning(t('page.cfgWps.popupBlocked'))
      return
    }
    authLoading.value = true
    try {
      popup.location.href = await getWpsAuthUrl(window.location.href)
      watchPopup(popup)
    } catch {
      popup.close()
    } finally {
      authLoading.value = false
    }
  }

  /** 小窗内加载到带 wps 参数的页面时：通知主页面并关闭自己 */
  const isAuthPopup = () => window.name === AUTH_WINDOW_NAME

  const handleAuthCallback = () => {
    const flag = String(route.query.wps || '')
    if (!flag) return
    const reason = String(route.query.reason || '')
    if (isAuthPopup()) {
      try {
        window.opener?.postMessage(
          { type: 'wps-auth-result', flag, reason },
          window.location.origin
        )
      } catch {
        // opener 已不可达时由主页面轮询关闭状态兜底
      }
      window.setTimeout(() => window.close(), 200)
      return
    }
    applyAuthResult(flag, reason)
    const query = { ...route.query }
    delete query.wps
    delete query.reason
    router.replace({ query })
  }

  const onAuthMessage = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return
    const data = event.data as { type?: string; flag?: string; reason?: string } | null
    if (!data || data.type !== 'wps-auth-result') return
    authHandled = true
    stopPopupWatch()
    applyAuthResult(data.flag || '', data.reason || '')
    load()
  }

  onMounted(async () => {
    window.addEventListener('message', onAuthMessage)
    handleAuthCallback()
    await load()
  })

  onBeforeUnmount(() => {
    window.removeEventListener('message', onAuthMessage)
    stopPopupWatch()
  })
</script>

<style lang="scss" scoped>
  .cfg-form {
    max-width: 760px;
    margin-top: 8px;
  }

  .tip {
    margin-top: 4px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    line-height: 1.5;
  }

  .wps-tip {
    margin-bottom: 12px;
  }

  .auth-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  .auth-time {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
