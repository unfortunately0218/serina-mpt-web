<script setup lang="ts">
  import { computed } from 'vue'
  import { ElImage } from 'element-plus'
  import { resolveAssetUrl } from '@/utils/asset'
  import { useSmartImage } from '@/hooks/core/useSmartImage'

  /**
   * 无锯齿图片（ElImage 版，支持点击预览原图）
   *
   * 先按容器实测尺寸向服务端换取压缩后的地址（本地存储后端压缩 / 云存储图片处理），
   * 取不到再回落 canvas 重采样；预览始终打开原图。
   */
  const props = withDefaults(
    defineProps<{
      /** 未拼接资源域名的原始地址 */
      src?: string | null
      /** 容器不可测量时的兜底显示宽度（CSS px） */
      width?: number
      /** 容器不可测量时的兜底显示高度（CSS px） */
      height?: number
      fit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down'
      quality?: number
      lazy?: boolean
      /** 是否可点击放大，放大时使用原图 */
      preview?: boolean
      /** 自定义预览图列表（原图地址，未解析），用于分组内左右切换 */
      previewSrcList?: string[]
      /** 预览打开时定位的图片下标 */
      initialIndex?: number
    }>(),
    {
      src: '',
      width: 96,
      height: 128,
      fit: 'cover',
      quality: 0.92,
      lazy: true,
      preview: false,
      previewSrcList: () => [],
      initialIndex: 0
    }
  )

  const rawUrl = computed(() => resolveAssetUrl(props.src || ''))
  const previewUrls = computed(() => {
    const list = props.previewSrcList?.length
      ? props.previewSrcList
      : props.preview
        ? [props.src || '']
        : []
    return list.map((url) => resolveAssetUrl(url)).filter(Boolean)
  })

  const { rootRef, displayUrl, handleLoadError } = useSmartImage({
    src: () => props.src || '',
    width: props.width,
    height: props.height,
    quality: props.quality
  })

  /** ElImage 的组件实例需要取 $el 才能观察真实尺寸 */
  const setRootRef = (el: unknown) => {
    const target = (el as { $el?: HTMLElement } | null)?.$el ?? el
    rootRef.value = (target as HTMLElement | null) ?? null
  }
</script>

<template>
  <ElImage
    v-if="displayUrl"
    :ref="setRootRef"
    :src="displayUrl"
    :preview-src-list="previewUrls"
    :initial-index="initialIndex"
    preview-teleported
    :fit="fit"
    :lazy="lazy"
    @error="handleLoadError"
  >
    <template #placeholder>
      <span class="compressed-image__placeholder compressed-image__placeholder--loading" />
    </template>
  </ElImage>
  <span
    v-else-if="rawUrl"
    :ref="setRootRef"
    class="compressed-image__placeholder compressed-image__placeholder--loading"
  />
</template>

<style scoped lang="scss">
  .compressed-image__placeholder {
    display: block;
    width: 100%;
    height: 100%;
    background: var(--el-fill-color-light);

    &--loading {
      position: relative;

      &::after {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        width: 16px;
        height: 16px;
        margin: -8px 0 0 -8px;
        border: 2px solid var(--el-border-color);
        border-top-color: var(--el-color-primary);
        border-radius: 50%;
        animation: compressed-image-spin 0.8s linear infinite;
      }
    }
  }

  @keyframes compressed-image-spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
