<template>
  <ElDrawer
    v-model="drawerVisible"
    :title="title"
    size="500px"
    direction="rtl"
    :append-to-body="false"
  >
    <div v-loading="loading" class="task-list">
      <ElEmpty v-if="!loading && tasks.length === 0" :description="$t('page.importTask.empty')" />
      <div v-for="task in tasks" :key="task.id" class="task-item">
        <div class="task-item__header">
          <ElTag :type="displayStatusType(task)" size="small">
            <ElIcon v-if="task.status === 'PROCESSING'" class="is-loading tag-icon">
              <Loading />
            </ElIcon>
            {{ displayStatusLabel(task) }}
          </ElTag>
          <span class="task-item__type">{{ typeLabel }}</span>
          <span class="task-item__time">{{ formatTime(task.createTime) }}</span>
        </div>
        <div class="task-item__file">
          <span class="task-item__id">#{{ task.id }}</span>
          {{ task.fileName || $t('page.importTask.unnamedFile') }}
        </div>

        <div v-if="isActive(task)" class="task-item__progress">
          <ElProgress :percentage="task.progress ?? 0" :stroke-width="8" :show-text="false" />
          <div class="task-item__progress-text">
            {{ task.progress ?? 0 }}% ·
            {{ task.progressMessage || $t('page.importTask.processing') }}
          </div>
        </div>

        <div v-if="task.status === 'COMPLETED' && task.resultJson" class="task-item__result">
          <div v-if="!parsedResult(task).success" class="result-message">
            {{ parsedResult(task).message || $t('page.importTask.notWrittenHint') }}
          </div>
          <div class="result-stats">
            <ElTag size="small">
              {{ $t('page.importTask.totalRows', { count: parsedResult(task).totalRows }) }}
            </ElTag>
            <ElTag size="small" type="success">
              {{ $t('page.importTask.imported', { count: parsedResult(task).imported }) }}
            </ElTag>
            <ElTag size="small">
              {{ $t('page.importTask.skipped', { count: parsedResult(task).skipped }) }}
            </ElTag>
            <ElTag size="small" :type="parsedResult(task).errors?.length ? 'danger' : 'info'">
              {{ $t('page.importTask.errors', { count: parsedResult(task).errors?.length || 0 }) }}
            </ElTag>
          </div>
          <div v-if="parsedResult(task).batchNo" class="result-batch">
            {{ $t('page.importTask.batchNo', { no: parsedResult(task).batchNo }) }}
          </div>
          <div v-if="parsedResult(task).errors?.length" class="result-errors">
            <div class="result-errors__title">
              {{ $t('page.importTask.errorDetails', { count: parsedResult(task).errors.length }) }}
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
          {{ task.errorMessage || $t('page.importTask.importFailed') }}
        </div>
      </div>
    </div>

    <template #footer>
      <ElButton @click="load()">{{ $t('page.common.refresh') }}</ElButton>
    </template>
  </ElDrawer>
</template>

<script setup lang="ts">
  import {
    ElDrawer,
    ElEmpty,
    ElTag,
    ElScrollbar,
    ElButton,
    ElIcon,
    ElProgress,
    ElNotification
  } from 'element-plus'
  import { Loading } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import {
    listBoxStockTasks,
    listCloudStockTasks,
    type BoxStockImportTask,
    type CloudStockImportTask
  } from '@/api/inventory'

  const { t } = useI18n()

  const props = defineProps<{
    kind: 'box' | 'cloud'
  }>()

  const emit = defineEmits<{
    (e: 'finished'): void
  }>()

  const drawerVisible = defineModel<boolean>('visible', { default: false })

  type InventoryTask = BoxStockImportTask | CloudStockImportTask

  interface InventoryImportResult {
    success: boolean
    message: string
    batchNo: string
    totalRows: number
    imported: number
    skipped: number
    errors: string[]
  }

  const title = computed(() =>
    props.kind === 'box' ? t('page.importTask.boxTitle') : t('page.importTask.cloudTitle')
  )
  const typeLabel = computed(() =>
    props.kind === 'box' ? t('page.importTask.boxType') : t('page.importTask.cloudType')
  )

  const loading = ref(false)
  const tasks = ref<InventoryTask[]>([])
  let pollTimer: ReturnType<typeof setInterval> | null = null
  const finishedIds = new Set<number>()
  let baselineReady = false

  const resultCache = new Map<number, InventoryImportResult>()

  const emptyResult = (): InventoryImportResult => ({
    success: false,
    message: '',
    batchNo: '',
    totalRows: 0,
    imported: 0,
    skipped: 0,
    errors: []
  })

  const parsedResult = (task: InventoryTask): InventoryImportResult => {
    if (resultCache.has(task.id)) return resultCache.get(task.id)!
    if (!task.resultJson) return emptyResult()
    try {
      const r = JSON.parse(task.resultJson) as InventoryImportResult
      resultCache.set(task.id, r)
      return r
    } catch {
      return emptyResult()
    }
  }

  const formatTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')

  const isActive = (task: InventoryTask) =>
    task.status === 'PENDING' || task.status === 'PROCESSING'

  const load = async (silent = false) => {
    if (!silent) loading.value = true
    try {
      tasks.value =
        props.kind === 'box' ? await listBoxStockTasks(20) : await listCloudStockTasks(20)
      if (!baselineReady) {
        // 首次建立基线：历史已结束任务静默纳入，不弹通知
        for (const task of tasks.value) {
          if (!isActive(task)) finishedIds.add(task.id)
        }
        baselineReady = true
      }
      checkNewlyFinished()
      managePoll()
    } catch {
      // 拦截器已提示
    } finally {
      if (!silent) loading.value = false
    }
  }

  const checkNewlyFinished = () => {
    for (const task of tasks.value) {
      if (isActive(task) || finishedIds.has(task.id)) continue
      finishedIds.add(task.id)
      emit('finished')
      if (task.status === 'COMPLETED') {
        const r = parsedResult(task)
        if (r.success) {
          ElNotification({
            title:
              props.kind === 'box'
                ? t('page.importTask.boxCompleted')
                : t('page.importTask.cloudCompleted'),
            message: t('page.importTask.completedMessage', {
              fileName: task.fileName,
              count: r.imported
            }),
            type: 'success',
            duration: 5000
          })
        } else {
          ElNotification({
            title: t('page.importTask.validationFailed'),
            message: t('page.importTask.validationFailedMessage', {
              fileName: task.fileName,
              message: r.message || t('page.importTask.notWritten')
            }),
            type: 'warning',
            duration: 6000
          })
        }
      } else if (task.status === 'FAILED') {
        ElNotification({
          title: t('page.importTask.importFailed'),
          message: t('page.importTask.failedMessage', {
            fileName: task.fileName,
            message: task.errorMessage || t('page.importTask.unknownError')
          }),
          type: 'error',
          duration: 6000
        })
      }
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

  const displayStatusType = (task: InventoryTask) => {
    if (task.status === 'COMPLETED' && task.resultJson && !parsedResult(task).success) {
      return 'warning'
    }
    switch (task.status) {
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

  const displayStatusLabel = (task: InventoryTask) => {
    if (task.status === 'COMPLETED' && task.resultJson && !parsedResult(task).success) {
      return t('page.importTask.validationFailed')
    }
    switch (task.status) {
      case 'PENDING':
        return t('page.importTask.pending')
      case 'PROCESSING':
        return t('page.importTask.processingStatus')
      case 'COMPLETED':
        return t('page.importTask.completed')
      case 'FAILED':
        return t('page.importTask.failed')
      default:
        return t('page.importTask.unknown')
    }
  }

  const activeCount = computed(() => tasks.value.filter(isActive).length)

  watch(drawerVisible, (v) => {
    if (v) load()
  })

  onUnmounted(() => {
    if (pollTimer) clearInterval(pollTimer)
  })

  defineExpose({ load, activeCount })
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

    &__progress {
      margin-bottom: 4px;
    }

    &__progress-text {
      margin-top: 6px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__error {
      color: var(--el-color-danger);
      font-size: 13px;
    }
  }

  .tag-icon {
    margin-right: 2px;
    vertical-align: -2px;
  }

  .result-message {
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--el-color-warning-dark-2);
  }

  .result-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 6px;
  }

  .result-batch {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-bottom: 6px;
  }

  .result-errors {
    margin-top: 8px;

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
