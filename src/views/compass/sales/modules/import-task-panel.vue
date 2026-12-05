<template>
  <ElDrawer
    v-model="drawerVisible"
    :title="$t('page.compassSalesTaskPanel.drawerTitle')"
    size="480px"
    direction="rtl"
    :append-to-body="false"
  >
    <div v-loading="loading" class="task-list">
      <ElEmpty
        v-if="!loading && tasks.length === 0"
        :description="$t('page.compassSalesTaskPanel.emptyText')"
      />
      <div v-for="task in tasks" :key="task.id" class="task-item">
        <div class="task-item__header">
          <ElTag :type="statusType(task.status)" size="small">
            <ElIcon v-if="task.status === 'PROCESSING'" class="is-loading tag-icon"
              ><Loading
            /></ElIcon>
            {{ statusLabel(task.status) }}
          </ElTag>
          <span class="task-item__type">{{ $t('page.compassSalesTaskPanel.taskType') }}</span>
          <span class="task-item__time">{{ task.createTime }}</span>
        </div>
        <div class="task-item__file">{{ task.fileName }}</div>

        <div v-if="task.status === 'COMPLETED' && task.resultJson" class="task-item__result">
          <div class="result-stats">
            <ElTag size="small">{{
              $t('page.compassSalesTaskPanel.statTotalRows', {
                count: parsedResult(task).totalRows
              })
            }}</ElTag>
            <ElTag size="small" type="success">{{
              $t('page.compassSalesTaskPanel.statInserted', {
                count: parsedResult(task).inserted
              })
            }}</ElTag>
            <ElTag size="small" type="warning">{{
              $t('page.compassSalesTaskPanel.statUpdated', {
                count: parsedResult(task).updated
              })
            }}</ElTag>
            <ElTag size="small">{{
              $t('page.compassSalesTaskPanel.statSkipped', { count: parsedResult(task).skipped })
            }}</ElTag>
          </div>
          <div v-if="parsedResult(task).batchNo" class="result-batch">
            {{ $t('page.compassSalesTaskPanel.batchNo', { batchNo: parsedResult(task).batchNo }) }}
          </div>
          <div v-if="parsedResult(task).errors?.length" class="result-errors">
            <div class="result-errors__title">
              {{
                $t('page.compassSalesTaskPanel.errorDetails', {
                  count: parsedResult(task).errors.length
                })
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
          {{ task.errorMessage || $t('page.compassSalesTaskPanel.importFailed') }}
        </div>
      </div>
    </div>

    <template #footer>
      <ElButton @click="refresh">{{ $t('page.common.refresh') }}</ElButton>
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
    ElNotification
  } from 'element-plus'
  import { Loading } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import { listCompassTasks, type CompassImportTask, type CompassImportResult } from '@/api/compass'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'

  const drawerVisible = defineModel<boolean>('visible', { default: false })
  const pageStaleStore = usePageStaleStore()

  const { t } = useI18n()

  const loading = ref(false)
  const tasks = ref<CompassImportTask[]>([])
  let pollTimer: ReturnType<typeof setInterval> | null = null
  const completedIds = new Set<number>()
  let baselineReady = false

  const emptyResult = (): CompassImportResult => ({
    success: false,
    message: '',
    batchNo: '',
    totalRows: 0,
    inserted: 0,
    updated: 0,
    skipped: 0,
    errors: []
  })

  const resultCache = new Map<number, CompassImportResult>()

  const parsedResult = (task: CompassImportTask): CompassImportResult => {
    if (resultCache.has(task.id)) return resultCache.get(task.id)!
    if (!task.resultJson) return emptyResult()
    try {
      const r = JSON.parse(task.resultJson) as CompassImportResult
      resultCache.set(task.id, r)
      return r
    } catch {
      return emptyResult()
    }
  }

  const load = async () => {
    loading.value = true
    try {
      tasks.value = await listCompassTasks()
      if (!baselineReady) {
        // 首次建立基线：历史已结束任务静默纳入，不弹通知（进行中的留给后续轮询）
        for (const task of tasks.value) {
          if (task.status === 'COMPLETED' || task.status === 'FAILED') {
            completedIds.add(task.id)
          }
        }
        baselineReady = true
      }
      checkNewlyCompleted()
      managePoll()
    } finally {
      loading.value = false
    }
  }

  const refresh = () => {
    load()
  }

  const checkNewlyCompleted = () => {
    for (const task of tasks.value) {
      if ((task.status === 'COMPLETED' || task.status === 'FAILED') && !completedIds.has(task.id)) {
        completedIds.add(task.id)
        if (task.status === 'COMPLETED') {
          const r = parsedResult(task)
          pageStaleStore.mark(PAGE_STALE_KEYS.compassAnalysis)
          ElNotification({
            title: t('page.compassSalesTaskPanel.completedTitle'),
            message: t('page.compassSalesTaskPanel.completedMessage', {
              file: task.fileName,
              inserted: r.inserted,
              updated: r.updated
            }),
            type: 'success',
            duration: 5000
          })
        } else {
          ElNotification({
            title: t('page.compassSalesTaskPanel.failedTitle'),
            message: t('page.compassSalesTaskPanel.failedMessage', {
              file: task.fileName,
              error: task.errorMessage || t('page.compassSalesTaskPanel.unknownError')
            }),
            type: 'error',
            duration: 5000
          })
        }
      }
    }
  }

  const managePoll = () => {
    const hasActive = tasks.value.some(
      (task) => task.status === 'PENDING' || task.status === 'PROCESSING'
    )
    if (hasActive && !pollTimer) {
      pollTimer = setInterval(load, 2000)
    } else if (!hasActive && pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  const statusType = (status: string) => {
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

  const statusLabel = (status: string) => {
    switch (status) {
      case 'PENDING':
        return t('page.compassSalesTaskPanel.statusPending')
      case 'PROCESSING':
        return t('page.compassSalesTaskPanel.statusProcessing')
      case 'COMPLETED':
        return t('page.compassSalesTaskPanel.statusCompleted')
      case 'FAILED':
        return t('page.compassSalesTaskPanel.statusFailed')
      default:
        return status
    }
  }

  const activeCount = computed(
    () =>
      tasks.value.filter((task) => task.status === 'PENDING' || task.status === 'PROCESSING').length
  )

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

    &__result {
      .result-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 6px;
      }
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
