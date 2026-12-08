<template>
  <ElDialog
    v-model="visible"
    :title="fileName || 'Office'"
    :width="dialogWidth"
    top="3vh"
    append-to-body
    destroy-on-close
    @opened="onOpened"
    @closed="onClosed"
  >
    <div v-loading="loading" class="office-preview" :class="`office-preview--${kind}`">
      <div v-if="failed" class="office-preview__error">
        <ElIcon><WarningFilled /></ElIcon>
        <span>{{ $t('page.productQualification.officeLoadFailed') }}</span>
        <ElButton link type="primary" @click="openInNewTab">
          {{ $t('page.productQualification.openInNewTab') }}
        </ElButton>
      </div>
      <template v-else>
        <div v-show="kind === 'word'" ref="wordRef" class="office-preview__word" />
        <div v-show="kind === 'excel'" class="office-preview__excel">
          <ElTabs v-if="sheets.length" v-model="activeSheet" size="small">
            <ElTabPane v-for="sheet in sheets" :key="sheet.name" :label="sheet.name" :name="sheet.name">
              <div class="office-preview__sheet" v-html="sheet.html" />
            </ElTabPane>
          </ElTabs>
        </div>
        <div v-show="kind === 'powerpoint'" ref="pptxRef" class="office-preview__pptx" />
      </template>
    </div>
  </ElDialog>
</template>

<script setup lang="ts">
  import { WarningFilled } from '@element-plus/icons-vue'
  import DOMPurify from 'dompurify'
  import { ElButton, ElDialog, ElIcon, ElTabPane, ElTabs } from 'element-plus'

  defineOptions({ name: 'OfficePreviewDialog' })

  const props = defineProps<{
    modelValue: boolean
    url: string
    fileName?: string
  }>()

  const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
  }>()

  const visible = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value)
  })

  type OfficeKind = 'word' | 'excel' | 'powerpoint' | 'other'

  const kind = computed<OfficeKind>(() => {
    const ext = (props.fileName || props.url || '').split('?')[0].split('.').pop()?.toLowerCase()
    if (ext === 'doc' || ext === 'docx') return 'word'
    if (ext === 'xls' || ext === 'xlsx') return 'excel'
    if (ext === 'ppt' || ext === 'pptx') return 'powerpoint'
    return 'other'
  })

  const dialogWidth = computed(() => (kind.value === 'word' ? 'min(70vw, 840px)' : 'min(96vw, 1600px)'))

  const wordRef = ref<HTMLElement>()
  const pptxRef = ref<HTMLElement>()
  const loading = ref(false)
  const failed = ref(false)
  const sheets = ref<Array<{ name: string; html: string }>>([])
  const activeSheet = ref('')

  let pptxViewer: {
    preview: (file: ArrayBuffer) => Promise<unknown>
    destroy: () => void
  } | null = null

  const openInNewTab = () => {
    if (props.url) window.open(props.url, '_blank', 'noopener')
  }

  const renderWord = async (buffer: ArrayBuffer) => {
    if (!wordRef.value) return
    const { renderAsync } = await import('docx-preview')
    await renderAsync(buffer, wordRef.value, undefined, {
      className: 'docx',
      inWrapper: true,
      breakPages: true,
      ignoreLastRenderedPageBreak: false,
      renderHeaders: true,
      renderFooters: true
    })
  }

  const renderExcel = async (buffer: ArrayBuffer) => {
    const XLSX = await import('xlsx')
    const workbook = XLSX.read(buffer, { type: 'array' })
    sheets.value = workbook.SheetNames.map((name) => {
      const raw = XLSX.utils.sheet_to_html(workbook.Sheets[name])
      const parsed = new DOMParser().parseFromString(raw, 'text/html')
      const table = parsed.querySelector('table')?.outerHTML || ''
      // 单元格内容由上传文件决定，渲染前统一清理（保留 style 以维持列宽/合并样式）
      return { name, html: DOMPurify.sanitize(table) }
    })
    activeSheet.value = sheets.value[0]?.name || ''
  }

  const renderPowerpoint = async (buffer: ArrayBuffer) => {
    if (!pptxRef.value) return
    const { init } = await import('pptx-preview')
    const width = Math.max(320, pptxRef.value.clientWidth - 24)
    pptxViewer = init(pptxRef.value, {
      width,
      height: Math.round((width * 9) / 16),
      mode: 'list'
    })
    await pptxViewer.preview(buffer)
  }

  const load = async () => {
    if (!props.url) return
    loading.value = true
    failed.value = false
    try {
      const res = await fetch(props.url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const buffer = await res.arrayBuffer()
      if (!props.modelValue) return
      if (kind.value === 'word') await renderWord(buffer)
      else if (kind.value === 'excel') await renderExcel(buffer)
      else if (kind.value === 'powerpoint') await renderPowerpoint(buffer)
      else failed.value = true
    } catch {
      failed.value = true
    } finally {
      loading.value = false
    }
  }

  const onOpened = () => {
    void load()
  }

  const onClosed = () => {
    pptxViewer?.destroy()
    pptxViewer = null
    sheets.value = []
    activeSheet.value = ''
    failed.value = false
  }

  onBeforeUnmount(onClosed)
</script>

<style lang="scss" scoped>
  .office-preview {
    height: 82vh;
    overflow: auto;
    background: var(--el-fill-color-light);
    border-radius: var(--art-radius-xs);
  }

  .office-preview--excel,
  .office-preview--powerpoint {
    background: var(--el-bg-color);
  }

  .office-preview__word {
    width: 100%;
    min-height: 100%;

    :deep(.docx-wrapper) {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 100%;
      padding: 8px 0;
      background: transparent;
    }

    :deep(.docx-wrapper > section.docx) {
      margin-bottom: 12px;
      box-shadow: 0 1px 6px rgb(0 0 0 / 12%);
    }
  }

  .office-preview__excel {
    padding: 0 8px 8px;
  }

  .office-preview__sheet {
    overflow: auto;

    :deep(table) {
      min-width: 100%;
      font-size: 12px;
      border-collapse: collapse;
    }

    :deep(td),
    :deep(th) {
      padding: 4px 8px;
      white-space: nowrap;
      border: 1px solid var(--el-border-color);
    }
  }

  .office-preview__pptx {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 8px;
  }

  .office-preview__error {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 100px 0;
    color: var(--el-text-color-secondary);
  }
</style>
