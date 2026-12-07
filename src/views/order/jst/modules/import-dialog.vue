<template>
  <ElDialog
    v-model="dialogVisible"
    :title="$t('page.orderJst.importTitle')"
    width="540px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <ElAlert type="info" :closable="false" class="import-alert">
      {{ $t('page.orderJst.importHint') }}
    </ElAlert>

    <div class="template-row">
      <ElButton link type="primary" :loading="downloading" @click="onDownloadTemplate">
        {{ $t('page.orderJst.downloadTemplate') }}
      </ElButton>
    </div>

    <div
      class="drop-zone"
      :class="{ 'is-dragover': dragover, 'is-selected': picked, 'is-disabled': submitting }"
      @click="pickFile"
      @dragenter.prevent="dragover = true"
      @dragover.prevent="dragover = true"
      @dragleave.prevent="dragover = false"
      @drop.prevent="onDrop"
    >
      <ElIcon class="drop-zone__icon">
        <Document v-if="picked" />
        <UploadFilled v-else />
      </ElIcon>
      <div class="drop-zone__name" v-if="picked">{{ picked.name }}</div>
      <div class="drop-zone__hint" v-else>{{ $t('page.orderJst.dropHint') }}</div>
      <div class="drop-zone__tip">
        {{ picked ? sizeText : $t('page.orderJst.dropTip') }}
      </div>
      <input
        ref="inputRef"
        type="file"
        accept=".xlsx"
        class="drop-zone__input"
        @change="onChange"
      />
    </div>

    <ElProgress
      v-if="uploading || percent > 0"
      class="upload-progress"
      :percentage="percent"
      :stroke-width="6"
      :status="percent === 100 ? 'success' : ''"
    />
    <div v-if="uploading || percent > 0" class="upload-phase">{{ phaseText }}</div>

    <div class="uploader-proxy">
      <ChunkUploader
        ref="uploaderRef"
        biz-type="archive/excel"
        accept=".xlsx"
        :disabled="submitting"
        @phase="onPhase"
        @progress="onProgress"
        @success="onUploaded"
        @error="onError"
      />
    </div>

    <template #footer>
      <ElButton @click="dialogVisible = false">
        {{ submitting ? $t('page.orderJst.processing') : $t('page.orderJst.cancel') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElAlert, ElButton, ElDialog, ElIcon, ElMessage, ElProgress } from 'element-plus'
  import { Document, UploadFilled } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import ChunkUploader from '@/components/ChunkUploader/index.vue'
  import type { ChunkUploadPhase } from '@/utils/chunkUpload'
  import { downloadJstOrderTemplate, submitJstOrderImportTask } from '@/api/order'

  const props = defineProps<{ visible: boolean }>()
  const emit = defineEmits<{
    (e: 'update:visible', v: boolean): void
    (e: 'taskSubmitted', taskId: number): void
  }>()

  const { t } = useI18n()
  const dialogVisible = computed({
    get: () => props.visible,
    set: (v) => emit('update:visible', v)
  })

  const inputRef = ref<HTMLInputElement>()
  const uploaderRef = ref<InstanceType<typeof ChunkUploader>>()
  const picked = ref<{ name: string; size: number } | null>(null)
  const uploading = ref(false)
  const submitting = ref(false)
  const downloading = ref(false)
  const percent = ref(0)
  const dragover = ref(false)

  const sizeText = computed(() => {
    const size = picked.value?.size || 0
    if (!size) return ''
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
    return `${(size / 1024 / 1024).toFixed(2)} MB`
  })

  const onDownloadTemplate = async () => {
    if (downloading.value) return
    downloading.value = true
    try {
      const blob = await downloadJstOrderTemplate()
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      saveAs(blob, t('page.orderJst.templateFileName'))
      ElMessage.success(t('page.orderJst.templateDownloaded'))
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.orderJst.templateFailed'))
    } finally {
      downloading.value = false
    }
  }

  const pickFile = () => {
    if (!submitting.value && !uploading.value) inputRef.value?.click()
  }

  const onChange = (e: Event) => {
    const target = e.target as HTMLInputElement
    const file = target.files?.[0]
    if (file) onPick(file)
    target.value = ''
  }

  const onDrop = (e: DragEvent) => {
    dragover.value = false
    if (submitting.value || uploading.value) return
    const file = e.dataTransfer?.files?.[0]
    if (file) onPick(file)
  }

  const onPick = async (file: File) => {
    if (!/\.xlsx$/i.test(file.name)) {
      ElMessage.warning(t('page.orderJst.onlyExcel'))
      return
    }
    picked.value = { name: file.name, size: file.size }
    uploading.value = true
    percent.value = 0
    phase.value = 'hashing'
    hashPercent.value = 0
    try {
      await uploaderRef.value?.upload(file)
    } catch {
      // 错误由 @error 处理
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
      const taskId = await submitJstOrderImportTask(res.key, res.fileName || picked.value?.name || '')
      dialogVisible.value = false
      emit('taskSubmitted', taskId)
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.orderJst.submitFailed'))
    } finally {
      submitting.value = false
    }
  }

  const onError = (err: Error) => {
    uploading.value = false
    submitting.value = false
    percent.value = 0
    picked.value = null
    ElMessage.error(err?.message || t('page.orderJst.uploadFailed'))
  }

  watch(
    () => props.visible,
    (v) => {
      if (v) {
        picked.value = null
        uploading.value = false
        submitting.value = false
        percent.value = 0
        dragover.value = false
      }
    }
  )
</script>

<style lang="scss" scoped>
  .import-alert {
    margin-bottom: 12px;
  }

  .template-row {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 10px;
  }

  .drop-zone {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 132px;
    padding: 18px 16px;
    border: 1px dashed var(--el-border-color);
    border-radius: var(--art-radius-sm);
    background: var(--el-fill-color-blank);
    cursor: pointer;
    transition: all 0.2s;

    &:hover,
    &.is-dragover {
      border-color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
    }

    &.is-selected {
      border-style: solid;
      border-color: var(--el-color-primary-light-5);
      background: var(--el-color-primary-light-9);
    }

    &.is-disabled {
      cursor: not-allowed;
      opacity: 0.7;
    }

    &__icon {
      font-size: 38px;
      color: var(--el-text-color-placeholder);
    }

    &.is-selected &__icon {
      color: var(--el-color-primary);
    }

    &__name {
      max-width: 100%;
      font-size: 14px;
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &__hint {
      font-size: 14px;
      color: var(--el-text-color-regular);
    }

    &__tip {
      font-size: 12px;
      color: var(--el-text-color-secondary);
      text-align: center;
    }

    &__input {
      display: none;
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
