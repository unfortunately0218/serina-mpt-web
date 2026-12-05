<template>
  <ElConfigProvider
    size="default"
    :locale="locales[language]"
    :z-index="3000"
    :card="{
      shadow: 'never'
    }"
  >
    <RouterView></RouterView>
  </ElConfigProvider>
</template>

<script setup lang="ts">
  import { useUserStore } from './store/modules/user'
  import { useSiteStore } from './store/modules/site'
  import zh from 'element-plus/es/locale/lang/zh-cn'
  import en from 'element-plus/es/locale/lang/en'
  import { toggleTransition } from './utils/ui/animation'
  import { checkStorageCompatibility } from './utils/storage'
  import { initializeTheme } from './hooks/core/useTheme'
  import { useVersionCheck } from './hooks/core/useVersionCheck'
  import { formatMenuTitle } from './utils/router'

  const userStore = useUserStore()
  const siteStore = useSiteStore()
  const route = useRoute()
  const { language } = storeToRefs(userStore)

  const syncDocumentTitle = () => {
    const { title } = route.meta
    document.title = title
      ? `${formatMenuTitle(String(title))} - ${siteStore.title}`
      : siteStore.title
  }

  useVersionCheck()

  const locales = {
    zh: zh,
    en: en
  }

  onBeforeMount(() => {
    toggleTransition(true)
    initializeTheme()
  })

  // 站点标题/Logo 由后端配置，加载后同步文档标题
  watch(() => siteStore.title, syncDocumentTitle)

  onMounted(async () => {
    checkStorageCompatibility()
    toggleTransition(false)
    await siteStore.load()
    syncDocumentTitle()
  })
</script>
