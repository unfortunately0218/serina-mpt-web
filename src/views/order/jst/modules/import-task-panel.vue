<template>
  <ElDrawer
    v-model="drawerVisible"
    :title="$t('page.orderJst.taskTitle')"
    size="520px"
    direction="rtl"
    :append-to-body="false"
  >
    <div v-loading="loading" class="task-list">
      <ElEmpty v-if="!loading && tasks.length === 0" :description="$t('page.orderJst.taskEmpty')" />
      <div v-for="task in tasks" :key="task.id" class="task-item">
        <div class="task-item__header">
          <ElTag :type="displayStatusType(task.status)" size="small">
            <ElIcon v-if="isActive(task)" class="is-loading tag-icon">
              <Loading />
            </ElIcon>
            {{ displayStatusLabel(task.status) }}
          </ElTag>
          <span class="task-item__type">{{ $t('page.orderJst.taskType') }}</span>
          <span class="task-item__time">{{ formatTime(task.createTime) }}</span>
        </div>
        <div class="task-item__file">
          <span class="task-item__id">#{{ task.id }}</span>
          {{ task.fileName || $t('page.orderJst.taskUnnamedFile') }}
        </div>

        <div v-if="task.status === 'COMPLETED' && task.resultJson" class="task-item__result">
          <div v-if="parsedResult(task).message" class="result-message">
            {{ parsedResult(task).message }}
          </div>
          <div class="result-stats">
            <ElTag size="small">
              {{ $t('page.orderJst.taskTotalRows', { count: parsedResult(task).totalRows }) }}
            </ElTag>
            <ElTag size="small" type="success">
              {{ $t('page.orderJst.taskProcessed', { count: parsedResult(task).processedRows }) }}
            </ElTag>
            <ElTag size="small">
              {{ $t('page.orderJst.taskSkipped', { count: parsedResult(task).skippedRows }) }}
            </ElTag>
            <ElTag size="small" :type="parsedResult(task).errors.length ? 'danger' : 'info'">
              {{ $t('page.orderJst.taskErrors', { count: parsedResult(task).errors.length }) }}
            </ElTag>
          </div>
          <div v-if="parsedResult(task).errors.length" class="result-errors">
            <div class="result-errors__title">
              {{
                $t('page.orderJst.taskErrorDetails', { count: parsedResult(task).errors.length })
              }}
            </div>
            <ElScrollbar max-height="160px">
              <div
                v-for="(err, i) in parsedResult(task).errors"
                :key="i"
                class="result-errors__item"
              >
                {{ i + 1 }}. {{ err }}
              </div>
            </ElScrollbar>
          </div>
        </div>

        <div v-if="task.status === 'FAILED'" class="task-item__error">
          {{ task.errorMessage || $t('page.orderJst.taskFailed') }}
        </div>
      </div>
    </div>

    <template #footer>
      <ElButton @click="load()">{{ $t('page.orderJst.taskRefresh') }}</ElButton>
    </template>
  </ElDrawer>
</template>

<script setup lang="ts">
  import { ElButton, ElDrawer, ElEmpty, ElIcon, ElScrollbar, ElTag } from 'element-plus'
  import { Loading } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import { listJstOrderImportTasks, type JstImportTask } from '@/api/order'

  const emit = defineEmits<{
    (e: 'finished'): void
  }>()

  const drawerVisible = defineModel<boolean>('visible', { default: false })
  const { t } = useI18n()

  interface JstImportResult {
    message: string
    totalRows: number
    processedRows: number
    skippedRows: number
    errors: string[]
  }

  const emptyResult = (): JstImportResult => ({
    message: '',
    totalRows: 0,
    processedRows: 0,
    skippedRows: 0,
    errors: []
  })

  const loading = ref(false)
  const tasks = ref<JstImportTask[]>([])
  const resultCache = new Map<number, JstImportResult>()
  const finishedIds = new Set<number>()
  let baselineReady = false
  let pollTimer: ReturnType<typeof setInterval> | null = null

  const isActive = (task: JstImportTask) =>
    task.status === 'PENDING' || task.status === 'PROCESSING'

  const parsedResult = (task: JstImportTask): JstImportResult => {
    if (resultCache.has(task.id)) return resultCache.get(task.id)!
    if (!task.resultJson) return emptyResult()
    try {
      const raw = JSON.parse(task.resultJson) as Partial<JstImportResult>
      const parsed: JstImportResult = {
        message: raw.message || '',
        totalRows: raw.totalRows || 0,
        processedRows: raw.processedRows || 0,
        skippedRows: raw.skippedRows || 0,
        errors: raw.errors || []
      }
      resultCache.set(task.id, parsed)
      return parsed
    } catch {
      return emptyResult()
    }
  }

  const formatTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')

  const displayStatusType = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'info'
      case 'PROCESSING':
        return 'warning'
      case 'COMPLETED':
        return 'success'
      case 'FAILED':
        return 'danger'
      default:
        return 'info'
    }
  }

  const displayStatusLabel = (status: string) => {
    switch (status) {
      case 'PENDING':
        return t('page.orderJst.taskPending')
      case 'PROCESSING':
        return t('page.orderJst.taskProcessing')
      case 'COMPLETED':
        return t('page.orderJst.taskDone')
      case 'FAILED':
        return t('page.orderJst.taskFailedStatus')
      default:
        return t('page.orderJst.taskUnknown')
    }
  }

  const checkNewlyFinished = () => {
    for (const task of tasks.value) {
      if (isActive(task) || finishedIds.has(task.id)) continue
      finishedIds.add(task.id)
      emit('finished')
    }
  }

  const managePoll = () => {
    const hasActive = tasks.value.some(isActive)
    if (hasActive && !pollTimer) {
      pollTimer = setInterval(() => load(true), 1500)
    } else if (!hasActive && pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  const load = async (silent = false) => {
    if (!silent) loading.value = true
    try {
      tasks.value = await listJstOrderImportTasks(20)
      if (!baselineReady) {
        for (const task of tasks.value) {
          if (!isActive(task)) finishedIds.add(task.id)
        }
        baselineReady = true
      }
      checkNewlyFinished()
      managePoll()
    } catch {
      // 请求拦截器已提示
    } finally {
      if (!silent) loading.value = false
    }
  }

  watch(drawerVisible, (visible) => {
    if (visible) load()
  })

  onUnmounted(() => {
    if (pollTimer) clearInterval(pollTimer)
  })

  defineExpose({ load })
</script>

<style lang="scss" scoped>
  .task-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .task-item {
    border: 1px solid var(--el-border-color-light);
    border-radius: var(--art-radius-sm);
    padding: 12px;

    &__header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }

    &__type {
      font-weight: 600;
      font-size: 14px;
    }

    &__time {
      margin-left: auto;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__file {
      font-size: 13px;
      color: var(--el-text-color-regular);
      margin-bottom: 8px;
      word-break: break-all;
    }

    &__id {
      margin-right: 6px;
      color: var(--el-text-color-secondary);
    }

    &__error {
      color: var(--el-color-danger);
      font-size: 13px;
      max-height: 160px;
      overflow-y: auto;
      word-break: break-all;
    }
  }

  .tag-icon {
    margin-right: 2px;
    vertical-align: -2px;
  }

  .result-message {
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--el-color-success-dark-2);
  }

  .result-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 6px;
  }

  .result-errors {
    margin-top: 8px;
    max-height: 220px;
    overflow-y: auto;
    padding-right: 4px;

    &__title {
      font-weight: 600;
      color: var(--el-color-danger);
      font-size: 13px;
      margin-bottom: 4px;
    }

    &__item {
      padding: 3px 0;
      border-bottom: 1px dashed var(--el-border-color-lighter);
      font-size: 12px;
      color: var(--el-text-color-regular);
    }
  }
</style>
