<script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import { ElImage } from 'element-plus'
  import { resolveAssetUrl } from '@/utils/asset'
  import { compressImage } from '@/utils/image-compress'

  /**
   * canvas 压缩后的图片展示
   *
   * 原图多为 950×1200，直接塞进几十/一两百像素的容器里由浏览器硬缩放会发虚；
   * 这里按容器实际像素尺寸用离屏 canvas 重采样成 dataURL，预览仍打开原图。
   */
  const props = withDefaults(
    defineProps<{
      /** 未拼接资源域名的原始地址 */
      src?: string | null
      /** 容器显示宽度（CSS px） */
      width?: number
      /** 容器显示高度（CSS px） */
      height?: number
      fit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down'
      quality?: number
      lazy?: boolean
      /** 是否可点击放大，放大时使用原图 */
      preview?: boolean
    }>(),
    {
      src: '',
      width: 96,
      height: 128,
      fit: 'cover',
      quality: 0.92,
      lazy: true,
      preview: false
    }
  )

  const rawUrl = computed(() => resolveAssetUrl(props.src || ''))
  const displayUrl = ref('')

  watch(
    rawUrl,
    async (url) => {
      displayUrl.value = ''
      if (!url) return
      const target = url
      const result = await compressImage(url, props.width, props.height, props.quality)
      // 地址在压缩期间发生变化时丢弃旧结果
      if (rawUrl.value === target) displayUrl.value = result
    },
    { immediate: true }
  )
</script>

<template>
  <ElImage
    v-if="rawUrl"
    :src="displayUrl || rawUrl"
    :preview-src-list="preview ? [rawUrl] : []"
    preview-teleported
    :fit="fit"
    :lazy="lazy"
  />
</template>
