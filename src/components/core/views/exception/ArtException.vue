<template>
  <div class="exception-page">
    <header class="exception-brand">
      <img v-if="logoSrc" :src="logoSrc" alt="" class="exception-brand__logo" />
      <span class="exception-brand__name">{{ siteStore.title }}</span>
    </header>

    <main class="exception-panel">
      <div class="exception-icon" :class="`is-${data.title}`">
        <ArtSvgIcon :icon="iconName" />
      </div>
      <span class="exception-code">{{ data.title }}</span>
      <h1 class="exception-title">
        {{ $t(`exceptionPage.${data.title}Title`) }}
      </h1>
      <p class="exception-desc">{{ data.desc }}</p>
      <div class="exception-actions">
        <ElButton @click="goBack">{{ $t('exceptionPage.back') }}</ElButton>
        <ElButton type="primary" @click="backHome">{{ data.btnText }}</ElButton>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
  import { useCommon } from '@/hooks/core/useCommon'
  import { useSiteStore } from '@/store/modules/site'
  import { useUserStore } from '@/store/modules/user'
  import { resolveAssetUrl } from '@/utils/asset'
  import defaultLogo from '@imgs/common/logo.png'

  const router = useRouter()
  const userStore = useUserStore()
  const siteStore = useSiteStore()

  interface ExceptionData {
    /** 状态码 */
    title: string
    /** 描述 */
    desc: string
    /** 按钮文本 */
    btnText: string
    /** 图片地址（保留兼容旧调用） */
    imgUrl?: string
  }

  const props = withDefaults(
    defineProps<{
      data: ExceptionData
    }>(),
    {}
  )

  const { homePath } = useCommon()

  const logoSrc = computed(
    () => (siteStore.logoUrl ? resolveAssetUrl(siteStore.logoUrl) : '') || defaultLogo
  )

  const iconName = computed(
    () =>
      ({
        '403': 'ri:shield-keyhole-line',
        '404': 'ri:compass-3-line',
        '500': 'ri:error-warning-line'
      })[props.data.title] || 'ri:information-line'
  )

  const backHome = () => {
    const targetHomePath = homePath.value || '/'

    if (!userStore.isLogin) {
      router.push({
        name: 'Login',
        query: { redirect: targetHomePath }
      })
      return
    }

    router.push(targetHomePath)
  }

  const goBack = () => {
    if (window.history.length > 1) {
      router.back()
      return
    }
    backHome()
  }
</script>

<style scoped lang="scss">
  .exception-page {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    min-height: 100dvh;
    padding: 24px 32px;
    overflow: hidden;
    background: var(--shell-content);
  }

  .exception-brand {
    position: absolute;
    top: 24px;
    left: 32px;
    z-index: 1;
    display: flex;
    gap: 10px;
    align-items: center;
    height: 36px;

    &__logo {
      width: 26px;
      height: 26px;
      object-fit: contain;
    }

    &__name {
      color: var(--shell-text);
      font-size: 14px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
  }

  .exception-panel {
    position: relative;
    z-index: 1;
    width: min(100%, 480px);
    text-align: center;
  }

  .exception-icon {
    display: grid;
    place-items: center;
    width: 64px;
    height: 64px;
    margin: 0 auto 18px;
    color: var(--apple-accent);
    font-size: 30px;
    background: var(--shell-selected);
    border-radius: 18px;

    &.is-500 {
      color: var(--el-color-warning);
      background: color-mix(in srgb, var(--el-color-warning) 12%, transparent);
    }

    &.is-403 {
      color: var(--el-color-danger);
      background: color-mix(in srgb, var(--el-color-danger) 10%, transparent);
    }
  }

  .exception-code {
    color: var(--el-text-color-placeholder);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.22em;
  }

  .exception-title {
    margin: 6px 0 10px;
    color: var(--shell-text);
    font-size: 26px;
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .exception-desc {
    max-width: 340px;
    margin: 0 auto;
    color: var(--shell-text-secondary);
    font-size: 13.5px;
    line-height: 1.7;
  }

  .exception-actions {
    display: flex;
    gap: 10px;
    justify-content: center;
    margin-top: 28px;
  }

  @media (width <= 640px) {
    .exception-page {
      padding: 18px 18px 28px;
    }

    .exception-panel {
      padding: 34px 22px 30px;
      border-radius: 18px;
    }

    .exception-title {
      font-size: 22px;
    }
  }
</style>
