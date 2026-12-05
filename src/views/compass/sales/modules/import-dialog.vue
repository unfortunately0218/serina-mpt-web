<template>
  <ElDialog
    v-model="dialogVisible"
    :title="$t('page.compassSalesImport.dialogTitle')"
    width="560px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <ElAlert
      type="info"
      :closable="false"
      class="mb-4"
      :title="$t('page.compassSalesImport.alertTitle')"
    />

    <div class="upload-section">
      <ChunkUploader
        biz-type="archive/excel"
        accept=".xlsx"
        :button-text="$t('page.compassSalesImport.selectAndUpload')"
        :disabled="busy"
        @success="onUploaded"
        @error="onError"
      />
    </div>

    <!-- 任务处理中 -->
    <ElAlert
      v-if="taskRunning"
      type="warning"
      :closable="false"
      class="mb-4 processing"
      :title="taskMessage"
    >
      <ElIcon class="is-loading processing__icon"><Loading /></ElIcon>
      {{ $t('page.compassSalesImport.taskSubmitted') }}
    </ElAlert>

    <!-- 失败 -->
    <div v-if="taskError" class="result-panel is-err">
      <div class="result-summary">{{ $t('page.compassSalesImport.importFailed') }}</div>
      <div class="error-item">{{ taskError }}</div>
    </div>

    <!-- 完成结果 -->
    <div v-if="result" class="result-panel" :class="result.success ? 'is-ok' : 'is-err'">
      <div class="result-summary">{{ result.message }}</div>
      <ElRow :gutter="12" class="result-stats">
        <ElCol :span="6">
          <div class="stat-label">{{ $t('page.compassSalesImport.totalRows') }}</div>
          <div class="stat-value">{{ result.totalRows }}</div>
        </ElCol>
        <ElCol :span="6">
          <div class="stat-label">{{ $t('page.compassSalesImport.inserted') }}</div>
          <div class="stat-value">{{ result.inserted }}</div>
        </ElCol>
        <ElCol :span="6">
          <div class="stat-label">{{ $t('page.compassSalesImport.updated') }}</div>
          <div class="stat-value">{{ result.updated }}</div>
        </ElCol>
        <ElCol :span="6">
          <div class="stat-label">{{ $t('page.compassSalesImport.skipped') }}</div>
          <div class="stat-value">{{ result.skipped }}</div>
        </ElCol>
      </ElRow>
      <div v-if="result.batchNo" class="result-batch">
        {{ $t('page.compassSalesImport.batchNo', { batchNo: result.batchNo }) }}
      </div>
      <div v-if="result.errors && result.errors.length" class="error-list">
        <div class="error-title">
          {{ $t('page.compassSalesImport.errorDetails', { count: result.errors.length }) }}
        </div>
        <div v-for="(e, i) in result.errors" :key="i" class="error-item">{{ e }}</div>
      </div>
    </div>

    <template #footer>
      <ElButton @click="dialogVisible = false">{{
        taskRunning ? $t('page.compassSalesImport.processingCanClose') : $t('page.common.close')
      }}</ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElDialog, ElAlert, ElButton, ElRow, ElCol, ElIcon, ElMessage } from 'element-plus'
  import { Loading } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import ChunkUploader from '@/components/ChunkUploader/index.vue'
  import {
    submitCompassImportTask,
    getCompassTask,
    type CompassImportResult,
    type CompassImportTask
  } from '@/api/compass'

  const props = defineProps<{
    visible: boolean
  }>()

  const emit = defineEmits<{
    (e: 'update:visible', v: boolean): void
    (e: 'imported'): void
  }>()

  const { t } = useI18n()

  const dialogVisible = computed({
    get: () => props.visible,
    set: (v) => emit('update:visible', v)
  })

  /** 提交中（上传完成后调用 task 接口期间） */
  const submitting = ref(false)
  /** 后台任务处理中（已提交，轮询中） */
  const taskRunning = ref(false)
  const taskMessage = ref('')
  const taskError = ref('')
  const result = ref<CompassImportResult | null>(null)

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
    taskMessage.value = ''
    taskError.value = ''
    result.value = null
  }

  const safeParseResult = (json?: string | null): CompassImportResult | null => {
    if (!json) return null
    try {
      return JSON.parse(json) as CompassImportResult
    } catch {
      return null
    }
  }

  const finishByTask = (task: CompassImportTask) => {
    stopPolling()
    taskRunning.value = false
    taskMessage.value = ''
    if (task.status === 'COMPLETED') {
      const parsed = safeParseResult(task.resultJson)
      result.value = parsed
      if (parsed?.success) {
        ElMessage.success(parsed.message)
        emit('imported')
      } else {
        ElMessage.warning(parsed?.message || t('page.compassSalesImport.validationFailed'))
      }
    } else if (task.status === 'FAILED') {
      taskError.value = task.errorMessage || t('page.compassSalesImport.importFailed')
      ElMessage.error(taskError.value)
    }
  }

  const pollTask = (id: number) => {
    stopPolling()
    pollTimer = setInterval(async () => {
      try {
        const task = await getCompassTask(id)
        if (task.status === 'COMPLETED' || task.status === 'FAILED') finishByTask(task)
      } catch {
        // 单次查询失败忽略，继续轮询
      }
    }, 1800)
  }

  const onUploaded = async (res: { key: string; fileName?: string }) => {
    submitting.value = true
    result.value = null
    taskError.value = ''
    taskMessage.value = t('page.compassSalesImport.submittingTask')
    try {
      const taskId = await submitCompassImportTask(res.key, res.fileName)
      submitting.value = false
      taskRunning.value = true
      taskMessage.value = t('page.compassSalesImport.taskSubmittedMessage', { id: taskId })
      // 立即查一次，若已结束则直接收口，否则进入轮询
      try {
        const task = await getCompassTask(taskId)
        if (task.status === 'COMPLETED' || task.status === 'FAILED') {
          finishByTask(task)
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
      ElMessage.error(e?.message || t('page.compassSalesImport.submitFailed'))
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
        // 关闭对话框即停止轮询，列表页任务面板继续跟踪状态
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

  .processing {
    display: flex;
    align-items: center;
    gap: 6px;

    &__icon {
      font-size: 16px;
    }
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
