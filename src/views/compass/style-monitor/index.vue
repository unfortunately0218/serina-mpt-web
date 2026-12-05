<template>
  <div class="style-monitor">
    <BatchDialog v-model:visible="dialogVisible" :batch="editingBatch" @saved="onSaved" />

    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.compassStyleMonitor.batchName')">
          <ElInput
            v-model="searchForm.keyword"
            :placeholder="$t('page.compassStyleMonitor.batchNamePlaceholder')"
            clearable
            style="width: 220px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElCard shadow="never">
            <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch">
        <template #left>
<div class="toolbar">
        <div class="toolbar-tip">{{ $t('page.compassStyleMonitor.toolbarTip') }}</div>
        <ElButton v-if="canCreate" type="primary" @click="openCreate">
          <ElIcon class="mr-1"><Plus /></ElIcon>
          {{ $t('page.compassStyleMonitor.createBatch') }}
        </ElButton>
      </div>
        </template>
</ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable v-loading="loading" :data="rows" border stripe :max-height="maxHeight">
          <ElTableColumn
            prop="name"
            :label="$t('page.compassStyleMonitor.batchName')"
            min-width="180"
            show-overflow-tooltip
          />
          <ElTableColumn :label="$t('page.common.status')" min-width="90">
            <template #default="{ row }">
              <ElTag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
                {{
                  row.status === 'ACTIVE'
                    ? $t('page.compassStyleMonitor.statusActive')
                    : $t('page.compassStyleMonitor.statusStopped')
                }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="startDate"
            :label="$t('page.compassStyleMonitor.monitorStart')"
            min-width="100"
          />
          <ElTableColumn :label="$t('page.compassStyleMonitor.dataEnd')" min-width="100">
            <template #default="{ row }">{{ row.endDate || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.compassStyleMonitor.msnCountLabel')"
            min-width="140"
            align="center"
          >
            <template #default="{ row }">
              <span :title="$t('page.compassStyleMonitor.selectedMsnTip')">
                {{ row.selectedMsnCount ?? 0 }}
              </span>
              /
              <span :title="$t('page.compassStyleMonitor.validMsnTip')">{{
                row.msnCount ?? 0
              }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassStyleMonitor.opsFocus')" min-width="300">
            <template #default="{ row }">
              <div class="ops-counts">
                <ElTag
                  type="warning"
                  size="small"
                  effect="plain"
                  :title="$t('page.compassStyleMonitor.suggestionCountTip')"
                >
                  {{
                    $t('page.compassStyleMonitor.suggestionCount', {
                      count: row.suggestionCount ?? 0
                    })
                  }}
                </ElTag>
                <ElTag
                  type="warning"
                  size="small"
                  :title="$t('page.compassStyleMonitor.lowStockTip')"
                >
                  {{ $t('page.compassStyleMonitor.lowStock', { count: row.lowStockCount ?? 0 }) }}
                </ElTag>
                <ElTag
                  type="danger"
                  size="small"
                  effect="plain"
                  :title="$t('page.compassStyleMonitor.outOfStockTip')"
                >
                  {{
                    $t('page.compassStyleMonitor.outOfStock', { count: row.outOfStockCount ?? 0 })
                  }}
                </ElTag>
                <ElTag
                  type="primary"
                  size="small"
                  effect="plain"
                  :title="$t('page.compassStyleMonitor.focusTip')"
                >
                  {{ $t('page.compassStyleMonitor.focusCount', { count: row.focusCount ?? 0 }) }}
                </ElTag>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="dataDays"
            :label="$t('page.compassStyleMonitor.dataDays')"
            min-width="90"
            align="right"
          />
          <ElTableColumn :label="$t('page.compassStyleMonitor.computedAt')" min-width="150">
            <template #default="{ row }">{{ formatDateTime(row.computedAt) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassStyleMonitor.createdBy')" min-width="100">
            <template #default="{ row }">{{ row.createdBy || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.createdAt')" min-width="150">
            <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.action')" width="300" fixed="right">
            <template #default="{ row }">
              <ElButton type="primary" link @click="openDetail(row)">{{
                $t('page.compassStyleMonitor.view')
              }}</ElButton>
              <ElButton v-if="canEdit" link @click="openEdit(row)">{{
                $t('page.common.edit')
              }}</ElButton>
              <ElButton
                v-if="canEdit && row.status === 'ACTIVE'"
                link
                :loading="recalculatingId === row.id"
                @click="onRecalculate(row)"
              >
                {{ $t('page.compassStyleMonitor.recalculate') }}
              </ElButton>
              <ElButton
                v-if="canEdit && row.status === 'ACTIVE'"
                type="warning"
                link
                :loading="stoppingId === row.id"
                @click="onStop(row)"
              >
                {{ $t('page.compassStyleMonitor.stopMonitor') }}
              </ElButton>
              <ElButton
                v-else-if="canEdit"
                type="success"
                link
                :loading="resumingId === row.id"
                @click="onResume(row)"
              >
                {{ $t('page.compassStyleMonitor.resumeMonitor') }}
              </ElButton>
              <ElButton v-if="canDelete" type="danger" link @click="onDelete(row)">{{
                $t('page.common.delete')
              }}</ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>

      <ElPagination
        class="pager"
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        :current-page="pageNum"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import {
    ElCard,
    ElForm,
    ElFormItem,
    ElInput,
    ElButton,
    ElIcon,
    ElTable,
    ElTableColumn,
    ElTag,
    ElPagination,
    ElMessage,
    ElMessageBox
  } from 'element-plus'
  import { Plus } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import {
    pageMonitorBatches,
    deleteMonitorBatch,
    recalculateMonitorBatch,
    stopMonitorBatch,
    resumeMonitorBatch,
    type MonitorBatch
  } from '@/api/compass-monitor'
  import BatchDialog from './modules/batch-dialog.vue'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'CompassStyleMonitor' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canCreate = computed(() => hasPermission('compass:style-monitor:create'))
  const canEdit = computed(() => hasPermission('compass:style-monitor:edit'))
  const canDelete = computed(() => hasPermission('compass:style-monitor:delete'))

  const router = useRouter()
  const pageStaleStore = usePageStaleStore()

  const loading = ref(false)
  const rows = ref<MonitorBatch[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)
  const searchForm = ref<{ keyword?: string }>({})

  const dialogVisible = ref(false)
  const editingBatch = ref<MonitorBatch | null>(null)
  const recalculatingId = ref<number | null>(null)
  const stoppingId = ref<number | null>(null)
  const resumingId = ref<number | null>(null)

  const formatDateTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')

  const loadList = async () => {
    loading.value = true
    try {
      const res = await pageMonitorBatches({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        keyword: searchForm.value.keyword?.trim() || undefined
      })
      rows.value = res.records || []
      total.value = res.total || 0
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    searchForm.value = {}
    pageNum.value = 1
    loadList()
  }

  const onPageChange = (p: number) => {
    pageNum.value = p
    loadList()
  }

  const onSizeChange = (s: number) => {
    pageSize.value = s
    pageNum.value = 1
    loadList()
  }

  const openCreate = () => {
    editingBatch.value = null
    dialogVisible.value = true
  }

  const openEdit = (row: MonitorBatch) => {
    editingBatch.value = row
    dialogVisible.value = true
  }

  const openDetail = (row: MonitorBatch) => {
    router.push({ name: 'CompassStyleMonitorDetail', params: { id: row.id } })
  }

  const onSaved = () => {
    loadList()
  }

  const onRecalculate = async (row: MonitorBatch) => {
    recalculatingId.value = row.id
    try {
      await recalculateMonitorBatch(row.id)
      ElMessage.success(t('page.compassStyleMonitor.recalculated'))
      loadList()
    } catch {
      // 拦截器已提示
    } finally {
      recalculatingId.value = null
    }
  }

  const onStop = async (row: MonitorBatch) => {
    try {
      await ElMessageBox.confirm(
        t('page.compassStyleMonitor.stopConfirm', { name: row.name }),
        t('page.compassStyleMonitor.stopMonitor'),
        {
          type: 'warning',
          confirmButtonText: t('page.compassStyleMonitor.stopMonitor'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    stoppingId.value = row.id
    try {
      await stopMonitorBatch(row.id)
      ElMessage.success(t('page.compassStyleMonitor.stoppedMessage'))
      loadList()
    } catch {
      // 拦截器已提示
    } finally {
      stoppingId.value = null
    }
  }

  const onResume = async (row: MonitorBatch) => {
    try {
      await ElMessageBox.confirm(
        t('page.compassStyleMonitor.resumeConfirm', { startDate: row.startDate, name: row.name }),
        t('page.compassStyleMonitor.resumeMonitor'),
        {
          type: 'info',
          confirmButtonText: t('page.compassStyleMonitor.resumeMonitor'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    resumingId.value = row.id
    try {
      await resumeMonitorBatch(row.id)
      ElMessage.success(t('page.compassStyleMonitor.resumedMessage'))
      loadList()
    } catch {
      // 拦截器已提示
    } finally {
      resumingId.value = null
    }
  }

  const onDelete = async (row: MonitorBatch) => {
    try {
      await ElMessageBox.confirm(
        t('page.compassStyleMonitor.deleteConfirm', { name: row.name }),
        t('page.compassStyleMonitor.deleteConfirmTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.common.delete'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    try {
      await deleteMonitorBatch(row.id)
      ElMessage.success(t('page.compassStyleMonitor.deletedMessage'))
      if (rows.value.length === 1 && pageNum.value > 1) pageNum.value--
      loadList()
    } catch {
      // 拦截器已提示
    }
  }

  onActivated(() => {
    if (pageStaleStore.consume(PAGE_STALE_KEYS.compassMonitorList)) loadList()
  })

  onMounted(() => {
    pageStaleStore.clear(PAGE_STALE_KEYS.compassMonitorList)
    loadList()
  })
</script>

<style lang="scss" scoped>
  .style-monitor {
    .search-card {
      margin-bottom: 12px;
    }

    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;

      .toolbar-tip {
        color: var(--el-text-color-secondary);
        font-size: 12px;
      }
    }

    .mr-1 {
      margin-right: 4px;
    }

    .ops-counts {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .pager {
      margin-top: 16px;
      justify-content: flex-end;
    }
  }
</style>
