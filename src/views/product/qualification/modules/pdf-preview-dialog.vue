<template>
  <ElDialog
    v-model="visible"
    :title="fileName || 'PDF'"
    :width="dialogWidth"
    top="3vh"
    append-to-body
    destroy-on-close
    class="pdf-preview-dialog"
    @opened="onOpened"
    @closed="onClosed"
  >
    <div ref="rootRef" class="pdf-preview">
      <div class="pdf-preview__toolbar">
        <ElButtonGroup>
          <ElButton :disabled="page <= 1" @click="goTo(page - 1)">
            <ElIcon><ArrowLeft /></ElIcon>
          </ElButton>
          <ElButton :disabled="page >= total" @click="goTo(page + 1)">
            <ElIcon><ArrowRight /></ElIcon>
          </ElButton>
        </ElButtonGroup>
        <div class="pdf-preview__pager">
          <ElInputNumber
            v-model="jumpPage"
            :min="1"
            :max="total || 1"
            :controls="false"
            size="small"
            @change="onJump"
          />
          <span>/ {{ total || '-' }}</span>
        </div>
        <ElButtonGroup>
          <ElButton :disabled="scale <= 0.3" @click="changeZoom(-0.2)">
            <ElIcon><ZoomOut /></ElIcon>
          </ElButton>
          <ElButton @click="fitWidth">{{ $t('page.productQualification.zoomFit') }}</ElButton>
          <ElButton :disabled="scale >= 4" @click="changeZoom(0.2)">
            <ElIcon><ZoomIn /></ElIcon>
          </ElButton>
        </ElButtonGroup>
        <ElButton link type="primary" @click="openInNewTab">
          {{ $t('page.productQualification.openInNewTab') }}
        </ElButton>
        <ElButton v-if="downloadLabel" link type="primary" @click="emit('download')">
          {{ downloadLabel }}
        </ElButton>
      </div>

      <div class="pdf-preview__hint">{{ $t('page.productQualification.pdfShortcutHint') }}</div>

      <div ref="scrollRef" v-loading="loading" class="pdf-preview__body">
        <canvas v-show="!failed" ref="canvasRef" class="pdf-preview__canvas" />
        <div v-if="failed" class="pdf-preview__error">
          <ElIcon><WarningFilled /></ElIcon>
          <span>{{ $t('page.productQualification.pdfLoadFailed') }}</span>
          <ElButton link type="primary" @click="openInNewTab">
            {{ $t('page.productQualification.openInNewTab') }}
          </ElButton>
        </div>
      </div>
    </div>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ArrowLeft, ArrowRight, WarningFilled, ZoomIn, ZoomOut } from '@element-plus/icons-vue'
  import { ElButton, ElButtonGroup, ElDialog, ElIcon, ElInputNumber } from 'element-plus'
  import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
  import { loadPdfjs } from './pdfjs'

  defineOptions({ name: 'PdfPreviewDialog' })

  const props = defineProps<{
    modelValue: boolean
    url: string
    fileName?: string
    /** 弹窗宽度，默认窄版（商品资质用）；传值可加宽 */
    width?: string
    /** 传了下载按钮文案才在工具栏显示下载（文案由调用方按业务给） */
    downloadLabel?: string
  }>()

  const dialogWidth = computed(() => props.width || 'min(56vw, 660px)')

  const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
    (e: 'download'): void
  }>()

  const visible = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value)
  })

  const scrollRef = ref<HTMLElement>()
  const rootRef = ref<HTMLElement>()
  const canvasRef = ref<HTMLCanvasElement>()
  const page = ref(1)
  const total = ref(0)
  const jumpPage = ref(1)
  const scale = ref(1)
  const loading = ref(false)
  const failed = ref(false)

  let doc: PDFDocumentProxy | null = null
  let loadingTask: PDFDocumentLoadingTask | null = null
  let renderTask: RenderTask | null = null

  const openInNewTab = () => {
    if (props.url) window.open(props.url, '_blank', 'noopener')
  }

  const renderPage = async () => {
    if (!doc || !canvasRef.value) return
    loading.value = true
    try {
      renderTask?.cancel()
      const pdfPage = await doc.getPage(page.value)
      const viewport = pdfPage.getViewport({ scale: scale.value })
      const ratio = window.devicePixelRatio || 1
      const canvas = canvasRef.value
      canvas.width = Math.max(1, Math.round(viewport.width * ratio))
      canvas.height = Math.max(1, Math.round(viewport.height * ratio))
      canvas.style.width = `${Math.round(viewport.width)}px`
      canvas.style.height = `${Math.round(viewport.height)}px`
      const scaledViewport = pdfPage.getViewport({ scale: scale.value * ratio })
      renderTask = pdfPage.render({ canvas, viewport: scaledViewport })
      await renderTask.promise
      jumpPage.value = page.value
      failed.value = false
    } catch (error) {
      if ((error as { name?: string })?.name !== 'RenderingCancelledException') {
        failed.value = true
      }
    } finally {
      loading.value = false
    }
  }

  const fitWidth = async () => {
    if (!doc) return
    const pdfPage = await doc.getPage(1)
    const viewport = pdfPage.getViewport({ scale: 1 })
    const availableWidth = (scrollRef.value?.clientWidth || 620) - 24
    const availableHeight = (scrollRef.value?.clientHeight || 860) - 24
    const fit = Math.min(availableWidth / viewport.width, availableHeight / viewport.height)
    scale.value = Math.min(3, Math.max(0.3, fit))
    await renderPage()
  }

  const goTo = (target: number) => {
    const next = Math.min(Math.max(1, target), total.value || 1)
    if (next === page.value) return
    page.value = next
    void renderPage()
  }

  const onJump = (value: number | undefined) => {
    if (typeof value === 'number') goTo(value)
  }

  const changeZoom = (delta: number) => {
    scale.value = Math.min(4, Math.max(0.3, Number((scale.value + delta).toFixed(2))))
    void renderPage()
  }

  const loadDoc = async () => {
    if (!props.url) return
    loading.value = true
    failed.value = false
    try {
      const pdfjs = await loadPdfjs()
      if (!props.modelValue) return
      loadingTask = pdfjs.getDocument({ url: props.url })
      doc = await loadingTask.promise
      if (!props.modelValue) {
        void loadingTask.destroy()
        loadingTask = null
        doc = null
        return
      }
      total.value = doc.numPages
      page.value = 1
      jumpPage.value = 1
      await fitWidth()
    } catch {
      failed.value = true
      loading.value = false
    }
  }

  const onOpened = () => {
    void loadDoc()
    window.addEventListener('keydown', onKeydown)
    rootRef.value?.addEventListener('wheel', onWheel, { passive: false })
  }

  const onClosed = () => {
    window.removeEventListener('keydown', onKeydown)
    rootRef.value?.removeEventListener('wheel', onWheel)
    renderTask?.cancel()
    renderTask = null
    void loadingTask?.destroy()
    loadingTask = null
    doc = null
    total.value = 0
    page.value = 1
    jumpPage.value = 1
    failed.value = false
  }

  const isEditableTarget = (target: EventTarget | null) => {
    const el = target as HTMLElement | null
    if (!el) return false
    return (
      el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA' ||
      el.tagName === 'SELECT' ||
      el.isContentEditable
    )
  }

  const onKeydown = (event: KeyboardEvent) => {
    if (!visible.value || isEditableTarget(event.target)) return
    if (event.altKey) {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault()
        changeZoom(event.key === 'ArrowUp' ? 0.2 : -0.2)
      }
      return
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goTo(page.value - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      goTo(page.value + 1)
    }
  }

  const onWheel = (event: WheelEvent) => {
    if (!event.ctrlKey) return
    event.preventDefault()
    changeZoom(event.deltaY < 0 ? 0.2 : -0.2)
  }

  onBeforeUnmount(() => {
    onClosed()
  })
</script>

<style lang="scss" scoped>
  .pdf-preview {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .pdf-preview__toolbar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
  }

  .pdf-preview__pager {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }

  .pdf-preview__hint {
    margin-top: -4px;
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .pdf-preview__body {
    position: relative;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    height: min(78vh, 900px);
    padding: 8px;
    overflow: auto;
    background: var(--el-fill-color-light);
    border-radius: var(--art-radius-xs);
  }

  .pdf-preview__canvas {
    display: block;
    background: var(--default-box-color);
    box-shadow: 0 1px 6px rgb(0 0 0 / 12%);
  }

  .pdf-preview__error {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 80px 0;
    color: var(--el-text-color-secondary);
  }
</style>
