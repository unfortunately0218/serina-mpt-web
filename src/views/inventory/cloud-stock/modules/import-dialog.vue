<template>
  <ElDialog
    v-model="dialogVisible"
    :title="$t('page.inventoryImport.cloudTitle')"
    width="580px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <ElAlert
      type="warning"
      :closable="false"
      class="mb-4"
      :title="$t('page.inventoryImport.cloudTip')"
    />

    <div class="mode-section">
      <div class="mode-label">{{ $t('page.inventoryImport.modeLabel') }}</div>
      <ElRadioGroup v-model="importMode" :disabled="busy">
        <ElRadio value="CLEAR">{{ $t('page.inventoryImport.modeClear') }}</ElRadio>
        <ElRadio value="UPDATE">{{ $t('page.inventoryImport.modeUpdate') }}</ElRadio>
      </ElRadioGroup>
      <div class="mode-tip">
        {{
          importMode === 'UPDATE'
            ? $t('page.inventoryImport.modeUpdateTip')
            : $t('page.inventoryImport.modeClearTip')
        }}
      </div>
    </div>

    <div class="upload-section">
      <ChunkUploader
        biz-type="archive/zip"
        accept=".zip,.xlsx"
        :button-text="$t('page.inventoryImport.selectUpload')"
        :disabled="busy"
        @success="onUploaded"
        @error="onError"
      />
    </div>

    <div v-if="taskRunning" class="progress-panel">
      <div class="progress-head">
        <span>{{ taskMessage }}</span>
        <span class="progress-percent">{{ taskProgress }}%</span>
      </div>
      <ElProgress :percentage="taskProgress" :stroke-width="10" :show-text="false" />
      <div class="progress-message">
        <ElIcon class="is-loading progress-icon"><Loading /></ElIcon>
        {{ taskProgressMessage || $t('page.inventoryImport.processing') }}
      </div>
    </div>

    <div v-if="taskError" class="result-panel is-err">
      <div class="result-summary">{{ $t('page.inventoryImport.importFailed') }}</div>
      <div class="error-item">{{ taskError }}</div>
    </div>

    <div v-if="result" class="result-panel" :class="result.success ? 'is-ok' : 'is-err'">
      <div class="result-summary">{{ result.message }}</div>
      <ElRow :gutter="12" class="result-stats">
        <ElCol :span="6">
          <div class="stat-label">{{ $t('page.inventoryImport.totalRows') }}</div>
          <div class="stat-value">{{ result.totalRows }}</div>
        </ElCol>
        <ElCol :span="6">
          <div class="stat-label">{{ $t('page.inventoryImport.imported') }}</div>
          <div class="stat-value">{{ result.imported }}</div>
        </ElCol>
        <ElCol :span="6">
          <div class="stat-label">{{ $t('page.inventoryImport.skipped') }}</div>
          <div class="stat-value">{{ result.skipped }}</div>
        </ElCol>
        <ElCol :span="6">
          <div class="stat-label">{{ $t('page.inventoryImport.errors') }}</div>
          <div class="stat-value">{{ result.errors?.length || 0 }}</div>
        </ElCol>
      </ElRow>
      <div v-if="result.batchNo" class="result-batch">
        {{ $t('page.inventoryImport.batchNo', { no: result.batchNo }) }}
      </div>
      <div v-if="result.errors && result.errors.length" class="error-list">
        <div class="error-title">
          {{ $t('page.inventoryImport.errorDetails', { count: result.errors.length }) }}
        </div>
        <div v-for="(e, i) in result.errors" :key="i" class="error-item">{{ e }}</div>
      </div>
    </div>

    <template #footer>
      <ElButton @click="dialogVisible = false">{{
        taskRunning ? $t('page.inventoryImport.processingClosable') : $t('page.common.close')
      }}</ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElDialog,
    ElAlert,
    ElButton,
    ElRow,
    ElCol,
    ElIcon,
    ElProgress,
    ElRadio,
    ElRadioGroup,
    ElMessage
  } from 'element-plus'
  import { Loading } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import ChunkUploader from '@/components/ChunkUploader/index.vue'
  import {
    submitCloudStockImportTask,
    getCloudStockTask,
    type CloudStockImportResult,
    type CloudStockImportTask
  } from '@/api/inventory'

  const { t } = useI18n()

  const props = defineProps<{
    visible: boolean
  }>()

  const emit = defineEmits<{
    (e: 'update:visible', v: boolean): void
    (e: 'imported'): void
    (e: 'submitted'): void
  }>()

  const dialogVisible = computed({
    get: () => props.visible,
    set: (v) => emit('update:visible', v)
  })

  const submitting = ref(false)
  const taskRunning = ref(false)
  const importMode = ref<'CLEAR' | 'UPDATE'>('CLEAR')
  const taskMessage = ref('')
  const taskProgress = ref(0)
  const taskProgressMessage = ref('')
  const taskError = ref('')
  const result = ref<CloudStockImportResult | null>(null)

  let pollTimer: ReturnType<typeof setInterval> | null = null

  const busy = computed(() => submitting.value || taskRunning.value)

  const stopPolling = () => {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  const reset = () => {
    stopPolling()
    submitting.value = false
    taskRunning.value = false
    importMode.value = 'CLEAR'
    taskMessage.value = ''
    taskProgress.value = 0
    taskProgressMessage.value = ''
    taskError.value = ''
    result.value = null
  }

  const applyProgress = (task: CloudStockImportTask) => {
    taskProgress.value = task.progress ?? 0
    taskProgressMessage.value = task.progressMessage || ''
  }

  const safeParseResult = (json?: string | null): CloudStockImportResult | null => {
    if (!json) return null
    try {
      return JSON.parse(json) as CloudStockImportResult
    } catch {
      return null
    }
  }

  const finishByTask = (task: CloudStockImportTask) => {
    stopPolling()
    applyProgress(task)
    taskRunning.value = false
    taskMessage.value = ''
    if (task.status === 'COMPLETED') {
      const parsed = safeParseResult(task.resultJson)
      result.value = parsed
      if (parsed?.success) {
        ElMessage.success(parsed.message)
        emit('imported')
      } else {
        ElMessage.warning(parsed?.message || t('page.inventoryImport.validationFailed'))
      }
    } else if (task.status === 'FAILED') {
      taskError.value = task.errorMessage || t('page.inventoryImport.importFailed')
      ElMessage.error(taskError.value)
    }
  }

  const pollTask = (id: number) => {
    stopPolling()
    pollTimer = setInterval(async () => {
      try {
        const t = await getCloudStockTask(id)
        applyProgress(t)
        if (t.status === 'COMPLETED' || t.status === 'FAILED') finishByTask(t)
      } catch {
        // 单次查询失败忽略，继续轮询
      }
    }, 1000)
  }

  const onUploaded = async (res: { key: string; fileName?: string }) => {
    submitting.value = true
    result.value = null
    taskError.value = ''
    taskMessage.value = t('page.inventoryImport.submitting')
    try {
      const taskId = await submitCloudStockImportTask(res.key, res.fileName, importMode.value)
      emit('submitted')
      submitting.value = false
      taskRunning.value = true
      taskMessage.value = t('page.inventoryImport.taskProcessing', { id: taskId })
      try {
        const t = await getCloudStockTask(taskId)
        applyProgress(t)
        if (t.status === 'COMPLETED' || t.status === 'FAILED') {
          finishByTask(t)
          return
        }
      } catch {
        // 忽略，交给轮询
      }
      pollTask(taskId)
    } catch (e: any) {
      submitting.value = false
      taskRunning.value = false
      taskMessage.value = ''
      ElMessage.error(e?.message || t('page.inventoryImport.submitFailed'))
    }
  }

  const onError = () => {
    submitting.value = false
    taskRunning.value = false
    taskMessage.value = ''
  }

  watch(
    () => props.visible,
    (v) => {
      if (v) {
        reset()
      } else {
        stopPolling()
        taskRunning.value = false
      }
    }
  )

  onUnmounted(() => {
    stopPolling()
  })
</script>

<style lang="scss" scoped>
  .mb-4 {
    margin-bottom: 16px;
  }

  .upload-section {
    padding: 8px 0;
  }

  .mode-section {
    margin-bottom: 8px;

    .mode-label {
      margin-bottom: 6px;
      font-size: 13px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    .mode-tip {
      margin-top: 4px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .progress-panel {
    margin-bottom: 16px;
    padding: 12px 16px;
    border-radius: var(--art-radius-sm);
    background: var(--el-color-warning-light-9);
  }

  .progress-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    font-size: 14px;
    color: var(--el-text-color-primary);
  }

  .progress-percent {
    font-weight: 600;
    color: var(--el-color-primary);
  }

  .progress-message {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .progress-icon {
    font-size: 14px;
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

  .result-summary {
    font-weight: 600;
    margin-bottom: 8px;
  }

  .result-stats {
    .stat-label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .stat-value {
      font-size: 20px;
      font-weight: 600;
    }
  }

  .result-batch {
    margin-top: 8px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .error-list {
    margin-top: 8px;
    max-height: 200px;
    overflow-y: auto;

    .error-title {
      font-weight: 600;
      margin-bottom: 4px;
    }
  }

  .error-item {
    font-size: 12px;
    color: var(--el-color-danger);
    line-height: 1.6;
  }
</style>
