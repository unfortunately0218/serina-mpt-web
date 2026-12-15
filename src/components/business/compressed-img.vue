<script setup lang="ts">
  import { useSmartImage } from '@/hooks/core/useSmartImage'

  /**
   * 无锯齿图片（原生 img 版）
   *
   * 头像、Logo、图标类图片不需要预览能力，但同样要避免浏览器硬缩放原图；
   * 取址策略与 compressed-image 一致：服务端压缩优先，canvas 兜底。
   */
  const props = withDefaults(
    defineProps<{
      src?: string | null
      width?: number
      height?: number
      quality?: number
    }>(),
    { src: '', width: 40, height: 40, quality: 0.92 }
  )

  const { rootRef, displayUrl, handleLoadError } = useSmartImage({
    src: () => props.src || '',
    width: props.width,
    height: props.height,
    quality: props.quality,
    requireMeasure: true
  })

  const setRootRef = (el: unknown) => {
    rootRef.value = (el as HTMLElement | null) ?? null
  }
</script>

<template>
  <img
    v-if="displayUrl"
    :ref="setRootRef"
    :src="displayUrl"
    alt=""
    @error="handleLoadError"
  />
  <span v-else-if="src" :ref="setRootRef" class="compressed-img__placeholder" />
</template>

<style scoped lang="scss">
  .compressed-img__placeholder {
    display: block;
    width: 100%;
    height: 100%;
    background: var(--el-fill-color-light);
  }
</style>
