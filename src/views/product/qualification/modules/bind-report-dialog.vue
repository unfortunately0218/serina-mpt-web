<template>
  <ElDialog
    v-model="visible"
    :title="
      replaceMode || pickMode
        ? $t('page.productQualification.chooseReportTitle')
        : $t('page.productQualification.bindDialogTitle')
    "
    width="780px"
    append-to-body
    destroy-on-close
    @open="load"
  >
    <div class="bind-toolbar">
      <ElInput
        v-model="keyword"
        clearable
        :placeholder="$t('page.productQualification.libraryKeywordPlaceholder')"
        style="width: 220px"
        @keyup.enter="load"
        @clear="load"
      />
      <ElButton @click="load">{{ $t('page.common.search') }}</ElButton>
      <template v-if="!replaceMode && !pickMode">
        <ElSelect
          v-model="scopeColors"
          multiple
          filterable
          clearable
          collapse-tags
          collapse-tags-tooltip
          :placeholder="$t('page.productQualification.allColors')"
          style="width: 160px"
        >
          <ElOption v-for="color in colors" :key="color" :label="color" :value="color" />
        </ElSelect>
        <ElSelect
          v-model="scopeParts"
          multiple
          filterable
          allow-create
          default-first-option
          clearable
          collapse-tags
          collapse-tags-tooltip
          :placeholder="$t('page.productQualification.allParts')"
          style="width: 200px"
        >
          <ElOption v-for="part in partOptions" :key="part" :label="part" :value="part" />
        </ElSelect>
        <span class="bind-scope">{{ scopeLabel }}</span>
      </template>
    </div>

    <ElTable
      v-loading="loading"
      :data="rows"
      border
      max-height="440"
      :highlight-current-row="singleMode"
      @row-click="onRowClick"
      @selection-change="onSelectionChange"
    >
      <ElTableColumn v-if="!singleMode" type="selection" width="46" />
      <ElTableColumn :label="$t('page.productQualification.fileName')" min-width="260">
        <template #default="{ row }">
          <div class="file-name">{{ row.fileName || '-' }}</div>
          <div v-if="row.material || row.reportNo" class="file-meta">
            {{ reportMeta(row) }}
          </div>
          <div class="file-meta">{{ formatSize(row.fileSize) }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn :label="$t('page.productQualification.usageCount')" width="110" align="center">
        <template #default="{ row }">
          {{ $t('page.productQualification.usageCountValue', { count: row.usageCount }) }}
        </template>
      </ElTableColumn>
      <ElTableColumn :label="$t('page.productQualification.lastUsed')" width="170">
        <template #default="{ row }">
          {{ formatDateTime(row.lastUsedTime) }}
        </template>
      </ElTableColumn>
      <ElTableColumn :label="$t('page.common.action')" width="110" align="center">
        <template #default="{ row }">
          <ElButton type="primary" link @click="preview(row)">
            {{ $t('page.common.preview') }}
          </ElButton>
          <ElButton type="primary" link @click="openEdit(row)">
            {{ $t('page.productQualification.editReport') }}
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <!-- 图片预览走 Element 图片查看器，PDF 走站内 pdf.js -->
    <ElImage
      ref="imagePreviewRef"
      :src="previewUrl"
      :preview-src-list="[previewUrl]"
      preview-teleported
      hide-on-click-modal
      class="preview-hidden"
    />

    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :disabled="!selectedKeys.length" @click="onConfirm">
        {{
          replaceMode
            ? $t('page.common.confirm')
            : pickMode
              ? $t('page.productQualification.useSelectedReports')
              : $t('page.productQualification.bindConfirm')
        }}
      </ElButton>
    </template>
  </ElDialog>

  <PdfPreviewDialog
    v-if="pdfVisible"
    v-model="pdfVisible"
    :url="previewUrl"
    :file-name="previewName"
  />

  <ElDialog
    v-model="editVisible"
    :title="$t('page.productQualification.editReportTitle')"
    width="480px"
    append-to-body
    destroy-on-close
  >
    <ElForm label-width="92px">
      <ElFormItem :label="$t('page.productQualification.fileName')" required>
        <ElInput v-model="editForm.fileName" clearable />
      </ElFormItem>
      <ElFormItem :label="$t('page.productQualification.material')">
        <ElInput
          v-model="editForm.material"
          clearable
          :placeholder="$t('page.productQualification.materialPlaceholder')"
        />
      </ElFormItem>
      <ElFormItem :label="$t('page.productQualification.reportNo')">
        <ElInput
          v-model="editForm.reportNo"
          clearable
          :placeholder="$t('page.productQualification.reportNoPlaceholder')"
        />
      </ElFormItem>
      <div class="edit-hint">{{ $t('page.productQualification.editReportHint') }}</div>
    </ElForm>

    <template #footer>
      <ElButton @click="editVisible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="editSaving" @click="saveEdit">
        {{ $t('page.common.confirm') }}
      </ElButton>
    </template>
  </ElDialog>

  <ElDialog
    v-model="previewVisible"
    :title="previewName || $t('page.common.preview')"
    width="420px"
    append-to-body
    destroy-on-close
  >
    <div class="preview-other">
      <ElButton type="primary" plain @click="openInNewTab">
        {{ $t('page.productQualification.openInNewTab') }}
      </ElButton>
    </div>
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElDialog,
    ElInput,
    ElButton,
    ElTable,
    ElTableColumn,
    ElImage,
    ElForm,
    ElFormItem,
    ElMessage,
    ElOption,
    ElSelect
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    fetchQualificationReportLibrary,
    updateQualificationReportLibrary,
    type QualificationReportLibraryVO
  } from '@/api/productQualification'
  import { resolveAssetUrl } from '@/utils/asset'
  import PdfPreviewDialog from './pdf-preview-dialog.vue'

  defineOptions({ name: 'QualificationBindReportDialog' })

  const { t } = useI18n()

  const visible = defineModel<boolean>('visible', { default: false })
  const props = defineProps<{
    colors: string[]
    partOptions: string[]
    initialColors?: string[]
    initialParts?: string[]
    replaceMode?: boolean
    /** 选择已有报告作为新增表单的附件，不直接绑定 */
    pickMode?: boolean
  }>()
  const emit = defineEmits<{
    (
      e: 'confirm',
      payload: {
        storageKeys: string[]
        colors: string[]
        parts: string[]
        files: Array<{
          storageKey: string
          fileName: string
          fileSize: number
          contentType?: string
          material?: string
          reportNo?: string
        }>
      }
    ): void
  }>()

  const loading = ref(false)
  const keyword = ref('')
  const rows = ref<QualificationReportLibraryVO[]>([])
  const selectedKeys = ref<string[]>([])
  const selectedRows = ref<QualificationReportLibraryVO[]>([])
  const scopeColors = ref<string[]>([])
  const scopeParts = ref<string[]>([])

  /** 替换/选择附件都只保留一份报告，行点击单选 */
  const singleMode = computed(() => !!props.replaceMode || !!props.pickMode)

  const scopeLabel = computed(() => {
    const colors = scopeColors.value.length
      ? scopeColors.value.join(' / ')
      : t('page.productQualification.allColors')
    const parts = scopeParts.value.length
      ? scopeParts.value.join(' / ')
      : t('page.productQualification.allParts')
    return t('page.productQualification.scopeTarget', { scope: `${colors} · ${parts}` })
  })

  const load = async () => {
    loading.value = true
    selectedKeys.value = []
    selectedRows.value = []
    try {
      const list = (await fetchQualificationReportLibrary(keyword.value.trim() || undefined)) || []
      rows.value = list.map((row) => ({ ...row, url: resolveAssetUrl(row.url) }))
    } finally {
      loading.value = false
    }
  }

  const onSelectionChange = (selection: QualificationReportLibraryVO[]) => {
    if (singleMode.value) return
    selectedRows.value = selection
    selectedKeys.value = selection.map((item) => item.storageKey)
  }

  const onRowClick = (row: QualificationReportLibraryVO) => {
    if (!singleMode.value) return
    selectedRows.value = [row]
    selectedKeys.value = [row.storageKey]
  }

  const onConfirm = () => {
    emit('confirm', {
      storageKeys: selectedKeys.value,
      colors: [...scopeColors.value],
      parts: [...scopeParts.value],
      files: selectedRows.value.map((row) => ({
        storageKey: row.storageKey,
        fileName: row.fileName,
        fileSize: row.fileSize,
        contentType: row.contentType,
        material: row.material,
        reportNo: row.reportNo
      }))
    })
    visible.value = false
  }

  const previewUrl = ref('')
  const previewName = ref('')
  const previewVisible = ref(false)
  const pdfVisible = ref(false)
  const imagePreviewRef = ref<InstanceType<typeof ElImage>>()

  const isPdfFile = (url?: string, name?: string) =>
    /\.pdf(\?|$)/i.test(url || '') || /\.pdf$/i.test(name || '')

  const isImageFile = (url?: string, name?: string) => {
    const target = url || ''
    if (/\/uploads\/thumb(\?|$)/.test(target)) return true
    if (/\.(png|jpe?g|gif|webp|bmp)(\?|$)/i.test(target)) return true
    return /\.(png|jpe?g|gif|webp|bmp)$/i.test(name || '')
  }

  const preview = async (row: QualificationReportLibraryVO) => {
    if (!row.url) return
    previewUrl.value = resolveAssetUrl(row.url)
    previewName.value = row.fileName || ''
    if (isPdfFile(row.url, row.fileName)) {
      pdfVisible.value = true
      return
    }
    if (isImageFile(row.url, row.fileName)) {
      await nextTick()
      imagePreviewRef.value?.showPreview()
      return
    }
    previewVisible.value = true
  }

  const openInNewTab = () => {
    if (previewUrl.value) window.open(previewUrl.value, '_blank', 'noopener')
  }

  const formatSize = (bytes: number) => {
    if (!bytes) return '-'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  const formatDateTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 16) : '-')

  const reportMeta = (row: QualificationReportLibraryVO) =>
    [row.material, row.reportNo].filter(Boolean).join(' · ')

  const editVisible = ref(false)
  const editSaving = ref(false)
  const editKey = ref('')
  const editForm = reactive({ fileName: '', material: '', reportNo: '' })

  const openEdit = (row: QualificationReportLibraryVO) => {
    editKey.value = row.storageKey
    editForm.fileName = row.fileName || ''
    editForm.material = row.material || ''
    editForm.reportNo = row.reportNo || ''
    editVisible.value = true
  }

  const saveEdit = async () => {
    const fileName = editForm.fileName.trim()
    if (!fileName) {
      ElMessage.warning(t('page.productQualification.editReportNameRequired'))
      return
    }
    editSaving.value = true
    try {
      await updateQualificationReportLibrary({
        storageKey: editKey.value,
        fileName,
        material: editForm.material.trim(),
        reportNo: editForm.reportNo.trim()
      })
      ElMessage.success(t('page.productQualification.editSuccess'))
      editVisible.value = false
      await load()
    } finally {
      editSaving.value = false
    }
  }

  watch(visible, (open) => {
    if (open) {
      keyword.value = ''
      scopeColors.value = [...(props.initialColors || [])]
      scopeParts.value = [...(props.initialParts || [])]
    } else {
      pdfVisible.value = false
      previewVisible.value = false
      editVisible.value = false
    }
  })
</script>

<style lang="scss" scoped>
  .bind-toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
  }

  .bind-scope {
    margin-left: auto;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .file-name {
    font-size: 13px;
    word-break: break-all;
  }

  .file-meta {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .preview-hidden {
    display: none;
  }

  .preview-other {
    padding: 16px 0 8px;
    text-align: center;
  }

  .edit-hint {
    padding-left: 92px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
