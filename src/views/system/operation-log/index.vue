<!-- 系统操作日志 -->
<template>
  <div class="operation-log-page">
    <!-- 搜索栏 -->
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.systemLog.username')">
          <ElInput
            v-model="searchForm.username"
            :placeholder="$t('page.systemLog.usernamePlaceholder')"
            clearable
            style="width: 150px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.systemLog.module')">
          <ElSelect
            v-model="searchForm.module"
            :placeholder="$t('page.common.all')"
            clearable
            filterable
            style="width: 150px"
          >
            <ElOption v-for="m in moduleOptions" :key="m" :label="m" :value="m" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.systemLog.type')">
          <ElSelect
            v-model="searchForm.logType"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 130px"
          >
            <ElOption
              v-for="(item, value) in LOG_TYPE_MAP"
              :key="value"
              :label="item.label"
              :value="value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.common.status')">
          <ElSelect
            v-model="searchForm.status"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 110px"
          >
            <ElOption :label="$t('page.systemLog.success')" :value="1" />
            <ElOption :label="$t('page.systemLog.failed')" :value="0" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.systemLog.keyword')">
          <ElInput
            v-model="searchForm.keyword"
            :placeholder="$t('page.systemLog.keywordPlaceholder')"
            clearable
            style="width: 190px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.systemLog.operationTime')">
          <ElDatePicker
            v-model="timeRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :range-separator="$t('page.systemLog.rangeSeparator')"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="dateRangeShortcuts"
            style="width: 250px"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <!-- 列表 -->
    <ElCard shadow="never">
            <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch">
        <template #left>
<div class="toolbar">
        <div class="toolbar-left">
          <span class="total-text">
            {{ $t('page.systemLog.totalLogs', { total }) }}
          </span>
          <ElTag v-if="searchForm.logType" size="small" type="info">
            {{ LOG_TYPE_MAP[searchForm.logType]?.label || searchForm.logType }}
          </ElTag>
        </div>
        <ElButton :loading="loading" @click="loadList">{{ $t('page.common.refresh') }}</ElButton>
      </div>
        </template>
</ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable v-loading="loading" :data="rows" border stripe :max-height="maxHeight">
          <ElTableColumn :label="$t('page.systemLog.operationTime')" width="165">
            <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.systemLog.user')" width="130" show-overflow-tooltip>
            <template #default="{ row }">
              <div>{{ row.username || '-' }}</div>
              <div v-if="row.userId" class="sub-text">ID {{ row.userId }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.systemLog.type')" width="92">
            <template #default="{ row }">
              <ElTag :type="logTypeMeta(row.logType).tag" size="small">
                {{ logTypeMeta(row.logType).label }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="module"
            :label="$t('page.systemLog.module')"
            width="110"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="action"
            :label="$t('page.systemLog.actionName')"
            min-width="140"
            show-overflow-tooltip
          />
          <ElTableColumn
            :label="$t('page.systemLog.request')"
            min-width="240"
            show-overflow-tooltip
          >
            <template #default="{ row }">
              <template v-if="row.requestUri">
                <span v-if="row.requestMethod" class="method-text">{{ row.requestMethod }}</span>
                <span class="uri-text">{{ row.requestUri }}</span>
              </template>
              <span v-else class="sub-text">-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn prop="ip" label="IP" width="130" show-overflow-tooltip />
          <ElTableColumn :label="$t('page.systemLog.duration')" width="86" align="right">
            <template #default="{ row }">{{ row.durationMs ?? 0 }} ms</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.status')" width="80">
            <template #default="{ row }">
              <ElTag :type="row.status === 1 ? 'success' : 'danger'" size="small">
                {{ row.status === 1 ? $t('page.systemLog.success') : $t('page.systemLog.failed') }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.action')" width="76" fixed="right">
            <template #default="{ row }">
              <ElButton type="primary" link @click="openDetail(row)">
                {{ $t('page.common.detail') }}
              </ElButton>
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
        :page-sizes="[20, 50, 100, 200]"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </ElCard>

    <!-- 日志详情 -->
    <ElDrawer
      v-model="detailVisible"
      :size="drawerSize"
      :title="
        detail
          ? $t('page.systemLog.detailTitle', { id: detail.id })
          : $t('page.systemLog.detailFallbackTitle')
      "
      :close-on-click-modal="false"
    >
      <div v-if="detail" class="log-detail">
        <ElDescriptions :column="2" border size="small">
          <ElDescriptionsItem :label="$t('page.systemLog.operationTime')">
            {{ formatDateTime(detail.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.common.operator')">
            {{ detail.username || '-' }}
            <span v-if="detail.userId" class="sub-text">
              {{ $t('page.systemLog.userIdInline', { id: detail.userId }) }}
            </span>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.systemLog.logType')">
            <ElTag :type="logTypeMeta(detail.logType).tag" size="small">
              {{ logTypeMeta(detail.logType).label }}
            </ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.systemLog.result')">
            <ElTag :type="detail.status === 1 ? 'success' : 'danger'" size="small">
              {{ detail.status === 1 ? $t('page.systemLog.success') : $t('page.systemLog.failed') }}
            </ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.systemLog.module')">
            {{ detail.module || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.systemLog.actionName')">
            {{ detail.action || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.systemLog.duration')">
            {{ detail.durationMs ?? 0 }} ms
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.systemLog.sourceIp')">
            {{ detail.ip || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.systemLog.requestMethod')">
            {{ detail.requestMethod || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.systemLog.requestUri')" :span="2">
            {{ detail.requestUri || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.systemLog.controllerMethod')" :span="2">
            {{ detail.controllerMethod || '-' }}
          </ElDescriptionsItem>
        </ElDescriptions>

        <ElDivider content-position="left">{{ $t('page.systemLog.params') }}</ElDivider>
        <pre v-if="prettyParams" class="code-block">{{ prettyParams }}</pre>
        <ElEmpty v-else :description="$t('page.systemLog.noParams')" :image-size="60" />

        <template v-if="detail.errorMsg">
          <ElDivider content-position="left">{{ $t('page.systemLog.errorReason') }}</ElDivider>
          <div class="error-block">{{ detail.errorMsg }}</div>
        </template>

        <ElDivider content-position="left">{{ $t('page.systemLog.client') }}</ElDivider>
        <div class="ua-text">{{ detail.userAgent || '-' }}</div>
      </div>
      <ElEmpty v-else :description="$t('page.systemLog.noDetail')" />
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import {
    ElCard,
    ElForm,
    ElFormItem,
    ElInput,
    ElSelect,
    ElOption,
    ElDatePicker,
    ElButton,
    ElTable,
    ElTableColumn,
    ElTag,
    ElPagination,
    ElDrawer,
    ElDescriptions,
    ElDescriptionsItem,
    ElDivider,
    ElEmpty
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { dateRangeShortcuts } from '@/utils/date-range'
  import {
    fetchOperationLogModules,
    fetchOperationLogPage,
    type OperationLogItem
  } from '@/api/operation-log'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'OperationLog' })

  const { t } = useI18n()

  const LOG_TYPE_MAP = computed<
    Record<string, { label: string; tag: 'primary' | 'success' | 'info' }>
  >(() => ({
    OPERATION: { label: t('page.systemLog.logOperation'), tag: 'primary' },
    AUTH: { label: t('page.systemLog.logAuth'), tag: 'success' },
    PAGE_VIEW: { label: t('page.systemLog.logPageView'), tag: 'info' }
  }))

  const searchForm = ref<{
    username?: string
    module?: string
    logType?: string
    status?: number | ''
    keyword?: string
  }>({})
  const timeRange = ref<[string, string] | []>([])

  const loading = ref(false)
  const rows = ref<OperationLogItem[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const moduleOptions = ref<string[]>([])

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const detailVisible = ref(false)
  const detail = ref<OperationLogItem | null>(null)
  const drawerSize = computed(() => (window.innerWidth > 1280 ? 720 : '94%'))

  const prettyParams = computed(() => {
    const raw = detail.value?.params
    if (!raw) return ''
    try {
      return JSON.stringify(JSON.parse(raw), null, 2)
    } catch {
      return raw
    }
  })

  const formatDateTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')

  const logTypeMeta = (type?: string | null) =>
    LOG_TYPE_MAP.value[type || ''] || { label: type || '-', tag: 'info' as const }

  const cleanSearch = () => {
    const s = searchForm.value
    const out: Record<string, unknown> = {}
    if (s.username?.trim()) out.username = s.username.trim()
    if (s.module) out.module = s.module
    if (s.logType) out.logType = s.logType
    if (s.status !== undefined && s.status !== null && s.status !== '') out.status = s.status
    if (s.keyword?.trim()) out.keyword = s.keyword.trim()
    if (timeRange.value && timeRange.value.length === 2) {
      out.startDate = timeRange.value[0]
      out.endDate = timeRange.value[1]
    }
    return out
  }

  const loadList = async () => {
    loading.value = true
    try {
      const res = await fetchOperationLogPage({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        ...cleanSearch()
      })
      rows.value = res.records || []
      total.value = res.total || 0
    } finally {
      loading.value = false
    }
  }

  const loadModules = async () => {
    try {
      moduleOptions.value = await fetchOperationLogModules()
    } catch {
      moduleOptions.value = []
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    searchForm.value = {}
    timeRange.value = []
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

  const openDetail = (row: OperationLogItem) => {
    detail.value = row
    detailVisible.value = true
  }

  onMounted(() => {
    loadList()
    loadModules()
  })
</script>

<style lang="scss" scoped>
  .operation-log-page {
    .search-card {
      margin-bottom: 12px;
    }

    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }

    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .total-text {
      font-size: 13px;
      color: var(--el-text-color-secondary);
    }

    .sub-text {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .method-text {
      display: inline-block;
      min-width: 46px;
      font-size: 12px;
      font-weight: 600;
      color: var(--el-color-primary);
    }

    .uri-text {
      word-break: break-all;
    }

    .pager {
      margin-top: 12px;
      justify-content: flex-end;
    }

    .log-detail {
      .code-block {
        margin: 0;
        padding: 12px;
        max-height: 380px;
        overflow: auto;
        font-size: 12px;
        line-height: 1.6;
        white-space: pre-wrap;
        word-break: break-all;
        background: var(--el-fill-color-light);
        border-radius: var(--art-radius-xs);
      }

      .error-block {
        padding: 10px 12px;
        font-size: 13px;
        color: var(--el-color-danger);
        line-height: 1.6;
        background: var(--el-color-danger-light-9);
        border-radius: var(--art-radius-xs);
        word-break: break-all;
      }

      .ua-text {
        font-size: 12px;
        color: var(--el-text-color-secondary);
        word-break: break-all;
      }
    }
  }
</style>
