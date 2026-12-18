<!-- 商品缩略图：强制 canvas 重采样消除锯齿，支持点击预览原图并左右切换 -->
<template>
  <ElImage
    v-if="displayUrl"
    :ref="setRootRef"
    :src="displayUrl"
    :preview-src-list="previewUrls"
    :initial-index="initialIndex"
    preview-teleported
    fit="cover"
    class="compressed-thumb"
    :class="{ 'compressed-thumb--previewable': previewUrls.length > 0 }"
    :style="{ width: `${width}px`, height: `${height}px` }"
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
  import { computed } from 'vue'
  import { ElImage } from 'element-plus'
  import { useSmartImage } from '@/hooks/core/useSmartImage'
  import { resolveAssetUrl } from '@/utils/asset'

  const props = withDefaults(
    defineProps<{
      src?: string | null
      width?: number
      height?: number
      quality?: number
      /** 是否可点击放大，放大时使用原图 */
      preview?: boolean
      /** 预览图列表（原图地址，未解析），用于左右切换 */
      previewSrcList?: string[]
      initialIndex?: number
    }>(),
    {
      src: '',
      width: 44,
      height: 56,
      quality: 0.92,
      preview: false,
      previewSrcList: () => [],
      initialIndex: 0
    }
  )

  const previewUrls = computed(() => {
    const list = props.previewSrcList?.length
      ? props.previewSrcList
      : props.preview && props.src
        ? [props.src]
        : []
    return list.map((url) => resolveAssetUrl(url)).filter(Boolean)
  })

  const { rootRef, displayUrl, handleLoadError } = useSmartImage({
    src: () => props.src || '',
    width: props.width,
    height: props.height,
    quality: props.quality,
    canvasOnly: true
  })

  const setRootRef = (el: unknown) => {
    const target = (el as { $el?: HTMLElement } | null)?.$el ?? el
    rootRef.value = (target as HTMLElement | null) ?? null
  }
</script>

<style lang="scss" scoped>
  .compressed-thumb {
    display: block;
    flex: none;
    overflow: hidden;
    border-radius: var(--art-radius-xs);
    background: var(--el-fill-color-light);

    :deep(img) {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    &--previewable {
      cursor: pointer;
    }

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
