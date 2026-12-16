<!-- 商品缩略图：服务端压缩优先，canvas 兜底，避免浏览器硬缩放原图产生锯齿 -->
<template>
  <img
    v-if="displayUrl"
    :ref="setRootRef"
    :src="displayUrl"
    class="compressed-thumb"
    :style="{ width: `${width}px`, height: `${height}px` }"
    draggable="false"
    alt=""
    @error="handleLoadError"
  />
  <span
    v-else
    :ref="setRootRef"
    class="compressed-thumb compressed-thumb--empty"
    :class="{ 'compressed-thumb--loading': src }"
    :style="{ width: `${width}px`, height: `${height}px` }"
  >
    {{ src ? '' : $t('page.productClearance.pickerNoImage') }}
  </span>
</template>

<script setup lang="ts">
  import { useSmartImage } from '@/hooks/core/useSmartImage'

  const props = withDefaults(
    defineProps<{
      src?: string | null
      width?: number
      height?: number
    }>(),
    {
      src: '',
      width: 44,
      height: 56
    }
  )

  const { rootRef, displayUrl, handleLoadError } = useSmartImage({
    src: () => props.src || '',
    width: props.width,
    height: props.height
  })

  const setRootRef = (el: unknown) => {
    rootRef.value = (el as HTMLElement | null) ?? null
  }
</script>

<style lang="scss" scoped>
  .compressed-thumb {
    display: block;
    flex: none;
    border-radius: var(--art-radius-xs);
    object-fit: cover;
    background: var(--el-fill-color-light);

    &--empty {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      color: var(--el-text-color-placeholder);
    }

    &--loading {
      position: relative;

      &::after {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        width: 14px;
        height: 14px;
        margin: -7px 0 0 -7px;
        border: 2px solid var(--el-border-color);
        border-top-color: var(--el-color-primary);
        border-radius: 50%;
        animation: compressed-thumb-spin 0.8s linear infinite;
      }
    }
  }

  @keyframes compressed-thumb-spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
