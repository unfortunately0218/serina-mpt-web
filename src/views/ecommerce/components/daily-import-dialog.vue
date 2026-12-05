<template>
  <ElDialog
    v-model="visible"
    :title="title"
    width="600px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <ElAlert type="info" :closable="false" :title="tip" class="mb-12" />

    <ElUpload
      drag
      :auto-upload="false"
      :show-file-list="false"
      accept=".xlsx,.xls"
      :disabled="busy"
      :on-change="onFileChange"
    >
      <ElIcon class="upload-icon"><UploadFilled /></ElIcon>
      <div class="upload-text">{{ $t('page.ecommerceCommon.selectFile') }}</div>
      <template #tip>
        <div class="upload-tip">
          {{ $t('page.ecommerceCommon.selectedFile', { name: fileName || '-' }) }}
        </div>
      </template>
    </ElUpload>

    <div v-if="busy" class="importing">
      <ElIcon class="is-loading"><Loading /></ElIcon>
      {{ $t('page.ecommerceCommon.importing') }}
    </div>

    <div v-if="errorMessage" class="result-panel is-err">
      <div class="result-title">{{ $t('page.ecommerceCommon.importFailed') }}</div>
      <div class="error-item">{{ errorMessage }}</div>
    </div>

    <div v-if="result" class="result-panel" :class="result.success ? 'is-ok' : 'is-err'">
      <div class="result-title">{{ result.message }}</div>
      <div class="result-stats">
        <div class="stat">
          <span class="stat-label">{{ $t('page.ecommerceCommon.totalRows') }}</span>
          <span class="stat-value">{{ result.totalRows }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">{{ $t('page.ecommerceCommon.inserted') }}</span>
          <span class="stat-value">{{ result.inserted }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">{{ $t('page.ecommerceCommon.updated') }}</span>
          <span class="stat-value">{{ result.updated }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">{{ $t('page.ecommerceCommon.skipped') }}</span>
          <span class="stat-value">{{ result.skipped }}</span>
        </div>
      </div>
      <div v-if="result.errors?.length" class="error-list">
        <div class="error-title">
          {{ $t('page.ecommerceCommon.errorRows', { count: result.errors.length }) }}
        </div>
        <div v-for="(err, i) in result.errors" :key="i" class="error-item">{{ err }}</div>
      </div>
    </div>

    <template #footer>
      <ElButton @click="close">{{ $t('page.ecommerceCommon.close') }}</ElButton>
      <ElButton type="primary" :loading="busy" :disabled="!file" @click="doImport">
        {{ $t('page.ecommerceCommon.startImport') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElAlert, ElButton, ElDialog, ElIcon, ElMessage, ElUpload } from 'element-plus'
  import type { UploadFile } from 'element-plus'
  import { Loading, UploadFilled } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import type { DailyImportResult } from '@/api/ecommerce'

  const { t } = useI18n()

  const props = defineProps<{
    modelValue: boolean
    title: string
    tip: string
    importFn: (file: File) => Promise<DailyImportResult>
  }>()

  const emit = defineEmits<{
    (e: 'update:modelValue', v: boolean): void
    (e: 'imported'): void
  }>()

  const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v)
  })

  const file = ref<File | null>(null)
  const fileName = ref('')
  const busy = ref(false)
  const result = ref<DailyImportResult | null>(null)
  const errorMessage = ref('')

  const reset = () => {
    file.value = null
    fileName.value = ''
    busy.value = false
    result.value = null
    errorMessage.value = ''
  }

  watch(
    () => props.modelValue,
    (open) => {
      if (open) reset()
    }
  )

  const onFileChange = (uploadFile: UploadFile) => {
    if (!uploadFile.raw) return
    file.value = uploadFile.raw
    fileName.value = uploadFile.name
    result.value = null
    errorMessage.value = ''
  }

  const doImport = async () => {
    if (!file.value || busy.value) return
    busy.value = true
    result.value = null
    errorMessage.value = ''
    try {
      const res = await props.importFn(file.value)
      result.value = res
      if (res.success) {
        ElMessage.success(res.message)
        emit('imported')
      } else {
        ElMessage.warning(res.message)
      }
    } catch (e: any) {
      errorMessage.value = e?.message || t('page.ecommerceCommon.importFailed')
      ElMessage.error(errorMessage.value)
    } finally {
      busy.value = false
    }
  }

  const close = () => {
    visible.value = false
  }
</script>

<style lang="scss" scoped>
  .mb-12 {
    margin-bottom: 12px;
  }

  .upload-icon {
    font-size: 42px;
    color: var(--el-text-color-placeholder);
    margin-bottom: 8px;
  }

  .upload-text {
    color: var(--el-text-color-regular);
  }

  .upload-tip {
    margin-top: 8px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    text-align: center;
  }

  .importing {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 12px;
    font-size: 13px;
    color: var(--el-color-primary);
  }

  .result-panel {
    margin-top: 16px;
    padding: 12px 16px;
    border-radius: var(--art-radius-sm);

    &.is-ok {
      background: var(--el-color-success-light-9);
    }

    &.is-err {
      background: var(--el-color-danger-light-9);
    }
  }

  .result-title {
    font-weight: 600;
    margin-bottom: 8px;
  }

  .result-stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }

  .stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .stat-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .stat-value {
    font-size: 20px;
    font-weight: 600;
  }

  .error-list {
    margin-top: 10px;
    max-height: 200px;
    overflow-y: auto;
  }

  .error-title {
    font-weight: 600;
    margin-bottom: 4px;
  }

  .error-item {
    font-size: 12px;
    color: var(--el-color-danger);
    line-height: 1.6;
  }
</style>
