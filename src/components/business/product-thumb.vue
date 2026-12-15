<script setup lang="ts">
  import { computed } from 'vue'
  import CompressedImage from '@/components/business/compressed-image.vue'

  /**
   * 商品图统一容器：商品图固定 950×1200（19:24），
   * 任何页面都按该比例展示，不再出现方图。
   */
  const props = withDefaults(
    defineProps<{
      /** 缩略图地址（未拼接资源域名） */
      thumb?: string | null
      /** 原图地址，用于点击预览，未传时回退缩略图 */
      src?: string | null
      width?: number
      radius?: number
      placeholder?: string
    }>(),
    { thumb: '', src: '', width: 72, radius: 6, placeholder: '-' }
  )

  const displaySrc = computed(() => props.thumb || props.src || '')
  const previewSrc = computed(() => props.src || props.thumb || '')
  const style = computed(() => ({
    width: `${props.width}px`,
    borderRadius: `${props.radius}px`
  }))
</script>

<template>
  <CompressedImage
    v-if="displaySrc"
    :src="displaySrc"
    :preview-src-list="[previewSrc]"
    :width="width"
    :height="Math.round((width * 24) / 19)"
    class="product-thumb"
    :style="style"
  />
  <span v-else class="product-thumb product-thumb--empty" :style="style">
    {{ placeholder }}
  </span>
</template>

<style scoped lang="scss">
  .product-thumb {
    display: block;
    height: auto;
    aspect-ratio: 19 / 24;
    overflow: hidden;
    background: var(--el-fill-color-light);

    &--empty {
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--el-text-color-placeholder);
      font-size: 12px;
      background: var(--el-fill-color-lighter);
    }
  }
</style>
