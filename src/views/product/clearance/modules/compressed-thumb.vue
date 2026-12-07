<!-- 商品缩略图：通过 canvas 压缩后再展示，降低列表带宽与内存占用 -->
<template>
  <img
    v-if="displaySrc"
    :src="displaySrc"
    class="compressed-thumb"
    :style="{ width: `${width}px`, height: `${height}px` }"
    draggable="false"
    loading="lazy"
    alt=""
  />
  <span
    v-else
    class="compressed-thumb compressed-thumb--empty"
    :style="{ width: `${width}px`, height: `${height}px` }"
  >
    {{ $t('page.productClearance.pickerNoImage') }}
  </span>
</template>

<script setup lang="ts">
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

  const MAX_W = 160
  const MAX_H = 200
  const QUALITY = 0.78
  /** 同一图片在多个实例/筛选重渲染间复用压缩结果 */
  const cache = new Map<string, string>()

  const displaySrc = ref('')
  let currentSrc = ''

  const loadImage = (blob: Blob) =>
    new Promise<CanvasImageSource>((resolve, reject) => {
      const url = URL.createObjectURL(blob)
      const image = new Image()
      image.onload = () => {
        URL.revokeObjectURL(url)
        resolve(image)
      }
      image.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('image decode failed'))
      }
      image.src = url
    })

  const compress = async (src: string) => {
    const response = await fetch(src)
    if (!response.ok) throw new Error(`image fetch failed: ${response.status}`)
    const blob = await response.blob()
    const image = await loadImage(blob)
    const rawW = 'width' in image ? Number(image.width) : 0
    const rawH = 'height' in image ? Number(image.height) : 0
    if (!rawW || !rawH) throw new Error('invalid image size')
    const scale = Math.min(1, MAX_W / rawW, MAX_H / rawH)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(rawW * scale))
    canvas.height = Math.max(1, Math.round(rawH * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas unavailable')
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', QUALITY)
  }

  const render = async () => {
    const src = props.src?.trim() || ''
    currentSrc = src
    if (!src) {
      displaySrc.value = ''
      return
    }
    const cached = cache.get(src)
    if (cached) {
      displaySrc.value = cached
      return
    }
    try {
      const compressed = await compress(src)
      cache.set(src, compressed)
      if (currentSrc === src) displaySrc.value = compressed
    } catch {
      // 压缩失败（跨域 / 解码失败）时退回原图
      if (currentSrc === src) displaySrc.value = src
    }
  }

  watch(() => props.src, render, { immediate: true })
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
  }
</style>
