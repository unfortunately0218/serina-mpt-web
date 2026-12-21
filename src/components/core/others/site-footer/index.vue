<!-- 站点页脚：版权、备案、前后端版本与作者，登录页与应用内共用 -->
<template>
  <footer class="site-footer" :class="`site-footer--${variant}`">
    <span v-if="copyright" class="site-footer__item">{{ copyright }}</span>

    <a
      v-if="siteStore.icp"
      class="site-footer__item site-footer__link"
      href="https://beian.miit.gov.cn/"
      target="_blank"
      rel="noopener noreferrer"
    >
      {{ siteStore.icp }}
    </a>

    <a
      v-if="siteStore.policeRecord"
      class="site-footer__item site-footer__link site-footer__police"
      :href="siteStore.policeRecordUrl"
      target="_blank"
      rel="noopener noreferrer"
    >
      <img
        class="site-footer__police-icon"
        :src="policeIcon"
        alt=""
        width="14"
        height="15"
        aria-hidden="true"
      />
      <span>{{ siteStore.policeRecord }}</span>
    </a>

    <span v-if="frontendVersion" class="site-footer__item">
      {{ $t('siteFooter.webVersion', { version: frontendVersion }) }}
    </span>

    <span v-if="siteStore.backendVersion" class="site-footer__item">
      {{ $t('siteFooter.serviceVersion', { version: siteStore.backendVersion }) }}
    </span>

    <span v-if="siteStore.author" class="site-footer__item">
      {{ $t('siteFooter.poweredBy', { author: siteStore.author }) }}
    </span>
  </footer>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import { useSiteStore } from '@/store/modules/site'
  import policeIcon from '@/assets/images/beian-police.png'

  defineOptions({ name: 'SiteFooter' })

  withDefaults(
    defineProps<{
      /** panel 用于登录页右侧窄面板，page 用于应用页面底部 */
      variant?: 'panel' | 'page'
    }>(),
    { variant: 'page' }
  )

  const { t, locale } = useI18n()
  const siteStore = useSiteStore()
  const year = new Date().getFullYear()
  // eslint-disable-next-line no-undef
  const frontendVersion = __APP_VERSION__

  /** 后台可按语言配置版权文案，{year}/{title} 由站点信息替换；未配置则不展示任何版权内容 */
  const copyright = computed(() => {
    const raw = locale.value === 'en' ? siteStore.copyrightEn : siteStore.copyrightZh
    if (!raw) return ''
    return raw.replaceAll('{year}', String(year)).replaceAll('{title}', siteStore.title)
  })
</script>

<style scoped lang="scss">
  .site-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    align-items: center;
    color: var(--el-text-color-secondary);
    font-size: 12px;
    line-height: 20px;

    &--panel {
      justify-content: center;
    }

    &--page {
      flex-shrink: 0;
      flex-wrap: nowrap;
      justify-content: center;
      height: 38px;
      min-height: 38px;
      padding: 0 20px;
      overflow-x: auto;
      overflow-y: hidden;
      white-space: nowrap;
      background: color-mix(in srgb, var(--shell-surface) 88%, transparent);
      border-top: 1px solid var(--art-card-border);
      backdrop-filter: saturate(180%) blur(16px);
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    &__link {
      color: inherit;
      text-decoration: none;
      transition: color 0.16s ease;

      &:hover {
        color: var(--apple-accent);
      }
    }

    &__police {
      display: inline-flex;
      gap: 4px;
      align-items: center;
    }

    &__police-icon {
      flex-shrink: 0;
      width: 14px;
      height: 15px;
      object-fit: contain;
    }
  }
</style>
