<!-- 系统logo -->
<template>
  <div class="flex-cc">
    <!-- logo 常为透明 PNG，必须原样渲染，任何压缩都会填充白底 -->
    <img
      v-if="customLogoSrc"
      :style="logoStyle"
      :src="siteStore.logoUrl"
      alt="logo"
      class="w-full h-full"
    />
    <img
      v-else
      :style="logoStyle"
      src="@imgs/common/logo.png"
      alt="logo"
      class="w-full h-full"
    />
  </div>
</template>

<script setup lang="ts">
  import { useSiteStore } from '@/store/modules/site'
  import { resolveAssetUrl } from '@/utils/asset'

  defineOptions({ name: 'ArtLogo' })

  interface Props {
    /** logo 大小 */
    size?: number | string
  }

  const props = withDefaults(defineProps<Props>(), {
    size: 36
  })

  const siteStore = useSiteStore()
  const customLogoSrc = computed(() => resolveAssetUrl(siteStore.logoUrl))
  const logoStyle = computed(() => ({ width: `${props.size}px` }))
</script>
