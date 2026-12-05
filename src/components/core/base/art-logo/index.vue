<!-- 系统logo -->
<template>
  <div class="flex-cc">
    <img
      v-if="customLogoSrc"
      :style="logoStyle"
      :src="customLogoSrc"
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
