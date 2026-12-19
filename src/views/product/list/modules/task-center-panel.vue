<template>
  <ElDrawer
    v-model="drawerVisible"
    :title="$t('page.productTaskCenter.title')"
    size="560px"
    direction="rtl"
    :append-to-body="false"
  >
    <ElTabs v-model="activeTab">
      <ElTabPane v-if="canImport" name="import">
        <template #label>
          {{ $t('page.productTaskCenter.importTab') }}
          <ElTag size="small" v-if="importActiveCount" class="tab-count" type="warning">
            {{ importActiveCount }}
          </ElTag>
        </template>

        <div v-loading="loading" class="task-list">
          <ElEmpty
            v-if="!loading && importTasks.length === 0"
            :description="$t('page.productTaskCenter.noImportTasks')"
          />
          <div v-for="task in importTasks" :key="task.id" class="task-item">
            <div class="task-item__header">
              <ElTag size="small" :type="statusType(task.status)">{{
                statusLabel(task.status)
              }}</ElTag>
              <span class="task-item__type">{{
                importTypeLabel(task.taskType)
              }}</span>
              <span class="task-item__time">{{ task.createTime }}</span>
            </div>
            <div class="task-item__file">{{ task.fileName }}</div>

            <div v-if="task.status === 'COMPLETED' && task.resultJson" class="task-item__result">
              <div class="result-stats">
                <ElTag size="small">{{
                  $t('page.productTaskCenter.createdProducts', {
                    count: parsedResult(task).createdProducts
                  })
                }}</ElTag>
                <ElTag size="small">{{
                  $t('page.productTaskCenter.updatedProducts', {
                    count: parsedResult(task).updatedProducts
                  })
                }}</ElTag>
                <ElTag
                  size="small"
                  v-if="task.taskType !== 'SUPPLIER' && task.taskType !== 'JD'"
                >{{
                  $t('page.productTaskCenter.createdSkus', {
                    count: parsedResult(task).createdSkus
                  })
                }}</ElTag>
                <ElTag
                  size="small"
                  v-if="task.taskType !== 'SUPPLIER' && task.taskType !== 'JD'"
                >{{
                  $t('page.productTaskCenter.updatedSkus', {
                    count: parsedResult(task).updatedSkus
                  })
                }}</ElTag>
                <ElTag size="small" v-if="task.taskType === 'IMAGES'">{{
                  $t('page.productTaskCenter.importedImages', {
                    count: parsedResult(task).createdImages
                  })
                }}</ElTag>
              </div>
              <div v-if="parsedResult(task).errors?.length" class="result-errors">
                <div class="result-errors__title">{{
                  $t('page.productTaskCenter.errorDetails', {
                    count: parsedResult(task).errors.length
                  })
                }}</div>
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
              {{ task.errorMessage || $t('page.productTaskCenter.importFailed') }}
            </div>
          </div>
        </div>
      </ElTabPane>

      <ElTabPane v-if="canExport" name="export">
        <template #label>
          {{ $t('page.productTaskCenter.exportTab') }}
          <ElTag size="small" v-if="exportActiveCount" class="tab-count" type="warning">
            {{ exportActiveCount }}
          </ElTag>
        </template>

        <div v-loading="loading" class="task-list">
          <ElEmpty
            v-if="!loading && exportTasks.length === 0"
            :description="$t('page.productTaskCenter.noExportTasks')"
          />
          <div v-for="task in exportTasks" :key="task.id" class="task-item">
            <div class="task-item__header">
              <ElTag size="small" :type="statusType(task.status)">{{
                statusLabel(task.status)
              }}</ElTag>
              <span class="task-item__type">{{
                task.taskType === 'EXCEL'
                  ? $t('page.productTaskCenter.excelType')
                  : task.taskType === 'OFFERING'
                    ? $t('page.productTaskCenter.offeringType')
                    : $t('page.productTaskCenter.imageZipPackage')
              }}</span>
              <span class="task-item__time">{{ task.createTime }}</span>
            </div>
            <div class="task-item__file">{{ task.fileName }}</div>

            <div class="task-item__meta">
              <span>{{
                $t('page.productTaskCenter.productCount', { count: task.itemCount })
              }}</span>
              <span v-if="task.taskType === 'IMAGES'">{{
                $t('page.productTaskCenter.imageCount', { count: task.imageCount })
              }}</span>
              <span v-if="task.status === 'COMPLETED'">{{ formatSize(task.fileSize) }}</span>
            </div>

            <div v-if="task.status === 'PROCESSING'" class="task-item__progress">
              <ElProgress :percentage="task.progress ?? 0" :stroke-width="6" />
              <div class="task-item__progress-text">
                {{ task.progressMessage || $t('page.productTaskCenter.processing') }}
              </div>
            </div>

            <div v-if="task.status === 'COMPLETED'" class="task-item__actions">
              <ElButton
                type="primary"
                size="small"
                :loading="downloadingId === task.id"
                @click="download(task)"
              >
                {{ $t('page.common.download') }}
              </ElButton>
            </div>
            <div
              v-if="task.status === 'PENDING' || task.status === 'PROCESSING'"
              class="task-item__actions"
            >
              <ElButton
                type="danger"
                plain
                size="small"
                :loading="cancellingId === task.id"
                @click="cancelExport(task)"
              >
                {{ $t('page.productTaskCenter.cancel') }}
              </ElButton>
            </div>
            <div v-if="task.status === 'FAILED'" class="task-item__error">
              {{ task.errorMessage || $t('page.productTaskCenter.exportFailed') }}
            </div>
          </div>
        </div>
      </ElTabPane>
    </ElTabs>

    <template #footer>
      <ElButton @click="load">{{ $t('page.common.refresh') }}</ElButton>
    </template>
  </ElDrawer>
</template>

<script setup lang="ts">
  import {
    ElDrawer,
    ElTabs,
    ElTabPane,
    ElEmpty,
    ElTag,
    ElScrollbar,
    ElButton,
    ElProgress,
    ElMessage,
    ElMessageBox,
    ElNotification
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    cancelProductExportTask,
    listImportTasks,
    listProductExportTasks,
    downloadProductExportTask,
    type ImportTask,
    type ImportResult,
    type ProductExportTask
  } from '@/api/product'
  import { useUserStore } from '@/store/modules/user'

  type TaskTab = 'import' | 'export'
  type TaskStatus = ImportTask['status'] | ProductExportTask['status']

  const { t } = useI18n()
  const userStore = useUserStore()
  const canImport = computed(() => {
    const perms = userStore.info.permissions
    return (
      perms?.includes('product:list:import') === true ||
      perms?.includes('product:list:supplier-edit') === true ||
      perms?.includes('product:list:jd-import') === true
    )
  })
  const canExport = computed(() => {
    const perms = userStore.info.permissions
    return perms?.includes('product:list:export') === true || perms?.includes('product:list:offering-export') === true
  })

  const drawerVisible = defineModel<boolean>('visible', { default: false })

  const activeTab = ref<TaskTab>('import')
  const loading = ref(false)
  const importTasks = ref<ImportTask[]>([])
  const exportTasks = ref<ProductExportTask[]>([])
  const downloadingId = ref<number>()
  const cancellingId = ref<number>()

  let pollTimer: ReturnType<typeof setInterval> | null = null
  const finishedImportIds = new Set<number>()
  const finishedExportIds = new Set<number>()
  let importBaselineReady = false
  let exportBaselineReady = false

  const isFinished = (status: TaskStatus) =>
    status === 'COMPLETED' || status === 'FAILED' || status === 'CANCELLED'
  const isActive = (status: TaskStatus) => status === 'PENDING' || status === 'PROCESSING'

  const importTypeLabel = (type: ImportTask['taskType']) => {
    if (type === 'EXCEL') return t('page.productTaskCenter.excelType')
    if (type === 'SIZE') return t('page.productTaskCenter.sizeType')
    if (type === 'SUPPLIER') return t('page.productTaskCenter.supplierType')
    if (type === 'TMALL') return t('page.productTaskCenter.tmallType')
    if (type === 'JD') return t('page.productTaskCenter.jdType')
    return t('page.productTaskCenter.imageZipType')
  }

  const load = async () => {
    loading.value = true
    try {
      const [imports, exports] = await Promise.all([
        canImport.value ? listImportTasks() : Promise.resolve<ImportTask[]>([]),
        canExport.value ? listProductExportTasks() : Promise.resolve<ProductExportTask[]>([])
      ])
      importTasks.value = imports
      exportTasks.value = exports

      if (!importBaselineReady) {
        // 首次建立基线：历史已结束任务静默纳入，不弹通知（进行中的留给后续轮询）
        for (const task of imports) if (isFinished(task.status)) finishedImportIds.add(task.id)
        importBaselineReady = true
      }
      if (!exportBaselineReady) {
        for (const task of exports) if (isFinished(task.status)) finishedExportIds.add(task.id)
        exportBaselineReady = true
      }

      checkImportCompleted()
      checkExportCompleted()
      managePoll()
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const checkImportCompleted = () => {
    for (const task of importTasks.value) {
      if (!isFinished(task.status) || finishedImportIds.has(task.id)) continue
      finishedImportIds.add(task.id)
      if (task.status === 'COMPLETED') {
        const r = parsedResult(task)
        ElNotification({
          title: t('page.productTaskCenter.importDone'),
          message: t('page.productTaskCenter.importDoneMessage', {
            fileName: task.fileName,
            created: r.createdProducts,
            updated: r.updatedProducts
          }),
          type: 'success',
          duration: 5000
        })
      } else {
        ElNotification({
          title: t('page.productTaskCenter.importFailed'),
          message: t('page.productTaskCenter.importFailedMessage', {
            fileName: task.fileName,
            message: task.errorMessage || t('page.productTaskCenter.unknownError')
          }),
          type: 'error',
          duration: 5000
        })
      }
    }
  }

  const checkExportCompleted = () => {
    for (const task of exportTasks.value) {
      if (!isFinished(task.status) || finishedExportIds.has(task.id)) continue
      finishedExportIds.add(task.id)
      if (task.status === 'COMPLETED') {
        const images =
          task.taskType === 'IMAGES'
            ? t('page.productTaskCenter.exportImagesSuffix', { count: task.imageCount })
            : ''
        ElNotification({
          title: t('page.productTaskCenter.exportDone'),
          message: t('page.productTaskCenter.exportDoneMessage', {
            fileName: task.fileName,
            count: task.itemCount,
            images
          }),
          type: 'success',
          duration: 6000
        })
      } else if (task.status === 'FAILED') {
        ElNotification({
          title: t('page.productTaskCenter.exportFailed'),
          message: t('page.productTaskCenter.importFailedMessage', {
            fileName: task.fileName,
            message: task.errorMessage || t('page.productTaskCenter.unknownError')
          }),
          type: 'error',
          duration: 5000
        })
      }
    }
  }

  const managePoll = () => {
    const hasActive =
      importTasks.value.some((item) => isActive(item.status)) ||
      exportTasks.value.some((item) => isActive(item.status))
    if (hasActive && !pollTimer) {
      pollTimer = setInterval(load, 3000)
    } else if (!hasActive && pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  const resultCache = new Map<number, ImportResult>()

  const parsedResult = (task: ImportTask): ImportResult => {
    if (resultCache.has(task.id)) return resultCache.get(task.id)!
    if (!task.resultJson) return emptyResult()
    try {
      const r = JSON.parse(task.resultJson) as ImportResult
      resultCache.set(task.id, r)
      return r
    } catch {
      return emptyResult()
    }
  }

  const emptyResult = (): ImportResult => ({
    success: false,
    message: '',
    createdProducts: 0,
    updatedProducts: 0,
    createdSkus: 0,
    updatedSkus: 0,
    createdImages: 0,
    errors: []
  })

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
      case 'CANCELLED':
        return 'info'
      default:
        return 'info'
    }
  }

  const statusLabel = (status: string) => {
    switch (status) {
      case 'PENDING':
        return t('page.productTaskCenter.pending')
      case 'PROCESSING':
        return t('page.productTaskCenter.processingStatus')
      case 'COMPLETED':
        return t('page.productTaskCenter.completed')
      case 'FAILED':
        return t('page.productTaskCenter.failed')
      case 'CANCELLED':
        return t('page.productTaskCenter.cancelled')
      default:
        return status
    }
  }

  const formatSize = (size: number) => {
    if (!size) return '-'
    if (size < 1024) return `${size} B`
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
    return `${(size / 1024 / 1024).toFixed(1)} MB`
  }

  const download = async (task: ProductExportTask) => {
    downloadingId.value = task.id
    try {
      const blob = await downloadProductExportTask(task.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = task.fileName || `export_${task.id}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      ElMessage.success(t('page.productTaskCenter.downloadStarted'))
    } catch {
      // 拦截器已提示
    } finally {
      downloadingId.value = undefined
    }
  }

  const cancelExport = async (task: ProductExportTask) => {
    try {
      await ElMessageBox.confirm(
        t('page.productTaskCenter.cancelConfirm'),
        t('page.common.tips'),
        {
          type: 'warning',
          confirmButtonText: t('page.productTaskCenter.cancel'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    cancellingId.value = task.id
    try {
      await cancelProductExportTask(task.id)
      ElMessage.success(t('page.productTaskCenter.cancelSuccess'))
      await load()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productTaskCenter.cancelFailed'))
    } finally {
      cancellingId.value = undefined
    }
  }

  const importActiveCount = computed(
    () => importTasks.value.filter((item) => isActive(item.status)).length
  )
  const exportActiveCount = computed(
    () => exportTasks.value.filter((item) => isActive(item.status)).length
  )
  const activeCount = computed(() => importActiveCount.value + exportActiveCount.value)

  const openTaskCenter = (tab: TaskTab = 'import') => {
    const allowed: TaskTab[] = []
    if (canImport.value) allowed.push('import')
    if (canExport.value) allowed.push('export')
    activeTab.value = allowed.includes(tab) ? tab : (allowed[0] ?? 'import')
    drawerVisible.value = true
    load()
  }

  watch(drawerVisible, (v) => {
    if (v) load()
  })

  onUnmounted(() => {
    if (pollTimer) clearInterval(pollTimer)
  })

  defineExpose({ load, activeCount, openTaskCenter })
</script>

<style lang="scss" scoped>
  .tab-count {
    margin-left: 4px;
  }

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

    &__meta {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__actions {
      margin-top: 10px;
    }

    &__progress {
      margin-top: 8px;

      &-text {
        margin-top: 4px;
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }
    }

    &__result {
      .result-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 8px;
      }
    }

    &__error {
      color: var(--el-color-danger);
      font-size: 13px;
    }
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
