<template>
  <ElDialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="520px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <ElAlert v-if="mode === 'zip'" type="warning" :closable="false" class="mb-4">
      {{ $t('page.productImport.zipHint') }}
    </ElAlert>

    <div v-if="mode === 'excel' || mode === 'supplier'" class="template-row">
      <ElButton link type="primary" :loading="downloading" @click="onDownloadTemplate">
        {{ $t('page.productImport.downloadTemplate') }}
      </ElButton>
      <ElCheckbox
        v-if="mode === 'excel'"
        v-model="withFiltered"
        :disabled="(filteredCount ?? 0) <= 0"
        class="template-row__filter"
      >
        {{ $t('page.productImport.includeFiltered', { count: filteredCount }) }}
      </ElCheckbox>
    </div>

    <FileDropPicker
      :accept="accept"
      :disabled="submitting || uploading"
      :file="picked"
      :hint="dropHint"
      :reselect-text="$t('page.productList.reselectFile')"
      @pick="onPick"
    />

    <ElProgress
      v-if="uploading || percent > 0"
      class="upload-progress"
      :percentage="percent"
      :stroke-width="6"
      :status="percent === 100 ? 'success' : ''"
    />
    <div v-if="uploading || percent > 0" class="upload-phase">{{ phaseText }}</div>

    <!-- 分片上传器：仅借用其上传能力，交互由上方拖拽区承担 -->
    <div class="uploader-proxy">
      <ChunkUploader
        ref="uploaderRef"
        :biz-type="bizType"
        :accept="accept"
        :disabled="submitting"
        :key="mode"
        @phase="onPhase"
        @progress="onProgress"
        @success="onUploaded"
        @error="onError"
      />
    </div>

    <template #footer>
      <ElButton @click="dialogVisible = false">{{
        submitting ? $t('page.productImport.processing') : $t('page.common.cancel')
      }}</ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElDialog, ElAlert, ElButton, ElCheckbox, ElMessage, ElProgress } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import ChunkUploader from '@/components/ChunkUploader/index.vue'
  import type { ChunkUploadPhase } from '@/utils/chunkUpload'
  import FileDropPicker from './file-drop-picker.vue'
  import {
    downloadProductExcelTemplate,
    downloadSupplierTemplate,
    submitExcelTask,
    submitSizeTask,
    submitSupplierTask,
    submitImagesTask,
    submitTmallTask,
    submitJdTask,
    submitPddTask,
    type ProductListParams
  } from '@/api/product'

  const { t } = useI18n()

  const props = defineProps<{
    visible: boolean
    mode: 'excel' | 'size' | 'supplier' | 'zip' | 'tmall' | 'jd' | 'pdd'
    /** 当前筛选条件，用于「连带当前筛选商品」导出模板 */
    filters?: ProductListParams
    /** 当前筛选命中数量 */
    filteredCount?: number
  }>()

  const emit = defineEmits<{
    (e: 'update:visible', v: boolean): void
    (e: 'taskSubmitted'): void
  }>()

  const dialogVisible = computed({
    get: () => props.visible,
    set: (v) => emit('update:visible', v)
  })

  const dialogTitle = computed(() =>
    props.mode === 'excel'
      ? t('page.productImport.excelTitle')
      : props.mode === 'size'
        ? t('page.productImport.sizeTitle')
        : props.mode === 'supplier'
          ? t('page.productImport.supplierTitle')
          : props.mode === 'tmall'
            ? t('page.productImport.tmallTitle')
            : props.mode === 'jd'
              ? t('page.productImport.jdTitle')
              : props.mode === 'pdd'
                ? t('page.productImport.pddTitle')
                : t('page.productImport.zipTitle')
  )
  const bizType = computed(() => (props.mode === 'zip' ? 'archive/zip' : 'archive/excel'))
  const accept = computed(() => (props.mode === 'zip' ? '.zip' : '.xlsx,.xls'))
  const dropHint = computed(() =>
    props.mode === 'zip'
      ? t('page.productImport.zipDropHint')
      : props.mode === 'supplier'
        ? t('page.productImport.supplierDropHint')
        : props.mode === 'tmall'
          ? t('page.productImport.tmallDropHint')
          : props.mode === 'jd'
            ? t('page.productImport.jdDropHint')
            : props.mode === 'pdd'
              ? t('page.productImport.pddDropHint')
              : t('page.productImport.excelDropHint')
  )

  const submitting = ref(false)
  const uploading = ref(false)
  const downloading = ref(false)
  const withFiltered = ref(false)
  const percent = ref(0)
  const picked = ref<{ name: string; size: number } | null>(null)
  const uploaderRef = ref<InstanceType<typeof ChunkUploader>>()

  const onDownloadTemplate = async () => {
    if (downloading.value) return
    downloading.value = true
    try {
      const isSupplier = props.mode === 'supplier'
      const blob = isSupplier
        ? await downloadSupplierTemplate()
        : await downloadProductExcelTemplate(
            withFiltered.value ? { ...(props.filters || {}), includeFiltered: true } : undefined
          )
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      const fileName = isSupplier
        ? t('page.productImport.supplierTemplateFileName')
        : t('page.productImport.templateFileName')
      saveAs(blob, fileName)
      ElMessage.success(t('page.productImport.templateDownloaded'))
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productImport.templateFailed'))
    } finally {
      downloading.value = false
    }
  }

  const onPick = async (file: File) => {
    if (uploading.value || submitting.value) return
    picked.value = { name: file.name, size: file.size }
    uploading.value = true
    percent.value = 0
    phase.value = 'hashing'
    hashPercent.value = 0
    try {
      await uploaderRef.value?.upload(file)
    } catch {
      // 失败已由 @error 处理
    }
  }

  const onProgress = (p: number) => {
    percent.value = p
  }

  /** 上传阶段：计算 MD5 / 上传分片 / 合并校验 */
  const phase = ref<ChunkUploadPhase>('hashing')
  const hashPercent = ref(0)
  const phaseText = computed(() => {
    if (phase.value === 'hashing') {
      return t('page.common.uploadHashing', { percent: hashPercent.value })
    }
    if (phase.value === 'merging') return t('page.common.uploadMerging')
    return t('page.common.uploadingPercent', { percent: percent.value })
  })

  const onPhase = (p: ChunkUploadPhase, hp: number) => {
    phase.value = p
    hashPercent.value = hp
  }

  const onUploaded = async (res: { key: string; fileName: string }) => {
    uploading.value = false
    submitting.value = true
    try {
      if (props.mode === 'excel') {
        await submitExcelTask(res.key, res.fileName)
      } else if (props.mode === 'size') {
        await submitSizeTask(res.key, res.fileName)
      } else if (props.mode === 'supplier') {
        await submitSupplierTask(res.key, res.fileName)
      } else if (props.mode === 'tmall') {
        await submitTmallTask(res.key, res.fileName)
      } else if (props.mode === 'jd') {
        await submitJdTask(res.key, res.fileName)
      } else if (props.mode === 'pdd') {
        await submitPddTask(res.key, res.fileName)
      } else {
        await submitImagesTask(res.key, res.fileName)
      }
      ElMessage.success(t('page.productImport.taskSubmitted'))
      dialogVisible.value = false
      emit('taskSubmitted')
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productImport.submitFailed'))
    } finally {
      submitting.value = false
    }
  }

  const onError = (err: Error) => {
    uploading.value = false
    percent.value = 0
    picked.value = null
    ElMessage.error(err?.message || t('page.productImport.uploadFailed'))
  }

  watch(
    () => props.visible,
    (v) => {
      if (v) {
        submitting.value = false
        uploading.value = false
        percent.value = 0
        picked.value = null
      }
    }
  )
</script>

<style lang="scss" scoped>
  .mb-4 {
    margin-bottom: 16px;
  }

  .template-row {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 16px;
    margin-bottom: 12px;

    &__filter {
      height: 24px;
      margin-right: 0;
      font-size: 12px;
    }
  }

  .upload-progress {
    margin-top: 12px;
  }

  .upload-phase {
    margin-top: 6px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .uploader-proxy {
    display: none;
  }
</style>
