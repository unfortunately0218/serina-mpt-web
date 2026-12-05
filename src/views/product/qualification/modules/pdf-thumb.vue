<template>
  <div ref="rootRef" class="pdf-thumb" :style="{ width: `${width}px`, height: `${height}px` }">
    <img v-if="dataUrl" :src="dataUrl" class="pdf-thumb__image" alt="" />
    <div v-else-if="failed" class="pdf-thumb__fallback">
      <ElIcon><Document /></ElIcon>
      <span>PDF</span>
    </div>
    <div v-else class="pdf-thumb__loading" />
  </div>
</template>

<script setup lang="ts">
  import { Document } from '@element-plus/icons-vue'
  import { ElIcon } from 'element-plus'
  import { loadPdfjs } from './pdfjs'

  defineOptions({ name: 'PdfThumb' })

  const props = withDefaults(
    defineProps<{
      url: string
      width?: number
      height?: number
    }>(),
    { width: 96, height: 96 }
  )

  const rootRef = ref<HTMLElement>()
  const dataUrl = ref('')
  const failed = ref(false)

  const cache = new Map<string, string>()
  const pending = new Map<string, Promise<string>>()
  let observer: IntersectionObserver | null = null
  let requested = ''

  const cacheKey = () => `${props.url}|${props.width}x${props.height}`

  const renderThumb = async (): Promise<string> => {
    const pdfjs = await loadPdfjs()
    const loadingTask = pdfjs.getDocument({ url: props.url })
    const doc = await loadingTask.promise
    try {
      const page = await doc.getPage(1)
      const base = page.getViewport({ scale: 1 })
      const scale = Math.min((props.width * 2) / base.width, (props.height * 2) / base.height)
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.ceil(viewport.width))
      canvas.height = Math.max(1, Math.ceil(viewport.height))
      const context = canvas.getContext('2d')
      if (!context) return ''
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvas, viewport }).promise
      return canvas.toDataURL('image/jpeg', 0.86)
    } finally {
      void loadingTask.destroy()
    }
  }

  const load = async () => {
    const url = props.url
    if (!url || url === requested) return
    requested = url
    failed.value = false
    dataUrl.value = ''
    const key = cacheKey()
    const cached = cache.get(key)
    if (cached) {
      dataUrl.value = cached
      return
    }
    let task = pending.get(key)
    if (!task) {
      task = renderThumb()
      pending.set(key, task)
    }
    try {
      const result = await task
      if (result) {
        cache.set(key, result)
        if (props.url === url) dataUrl.value = result
      } else {
        if (props.url === url) failed.value = true
      }
    } catch {
      if (props.url === url) failed.value = true
    } finally {
      pending.delete(key)
    }
  }

  onMounted(() => {
    if (!rootRef.value) return
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer?.disconnect()
          observer = null
          load()
        }
      },
      { rootMargin: '240px' }
    )
    observer.observe(rootRef.value)
  })

  watch(
    () => props.url,
    () => {
      if (!observer) load()
    }
  )

  onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
  })
</script>

<style lang="scss" scoped>
  .pdf-thumb {
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: var(--el-fill-color-light);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-xs);
  }

  .pdf-thumb__image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .pdf-thumb__fallback {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    font-size: 10px;
    color: var(--el-text-color-secondary);
  }

  .pdf-thumb__loading {
    width: 100%;
    height: 100%;
    background: linear-gradient(
      90deg,
      var(--el-fill-color-light) 25%,
      var(--el-fill-color) 37%,
      var(--el-fill-color-light) 63%
    );
    background-size: 400% 100%;
    animation: pdf-thumb-loading 1.2s ease infinite;
  }

  @keyframes pdf-thumb-loading {
    0% {
      background-position: 100% 50%;
    }

    100% {
      background-position: 0 50%;
    }
  }
</style>
