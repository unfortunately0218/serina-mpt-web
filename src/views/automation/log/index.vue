<template>
  <div class="automation-log">
    <ElCard shadow="never" class="head-card">
      <AutomationHead title="运行记录" description="手动执行与定时任务的执行结果，失败时可直接查看错误、日志与输出">
        <span v-if="hasRunning" class="running-hint">
          <ElIcon class="is-loading"><Loading /></ElIcon>
          有任务执行中，自动刷新
        </span>
        <ElButton :icon="Refresh" :loading="loading" @click="reload">刷新</ElButton>
      </AutomationHead>
      <div class="head-card__filters">
        <ElSelect v-model="statusFilter" clearable placeholder="全部状态" style="width: 130px" @change="reload">
          <ElOption label="执行中" value="RUNNING" />
          <ElOption label="成功" value="SUCCESS" />
          <ElOption label="失败" value="FAILED" />
        </ElSelect>
        <ElSelect
          v-model="scriptFilter"
          clearable
          filterable
          placeholder="全部脚本"
          style="width: 220px"
          @change="reload"
        >
          <ElOption v-for="s in scripts" :key="s.id" :label="s.name" :value="s.id" />
        </ElSelect>
        <span class="head-card__count">共 {{ total }} 条记录</span>
      </div>
    </ElCard>

    <ElCard shadow="never" class="table-card">
      <div class="table-wrap">
        <ElTable v-loading="loading" :data="rows" height="100%" @row-click="openDetail">
        <ElTableColumn label="开始时间" min-width="170"><template #default="{ row }">{{ fmtTime(row.startedAt) }}</template></ElTableColumn>
        <ElTableColumn prop="scriptName" label="脚本" min-width="180" />
        <ElTableColumn label="触发方式" min-width="100">
          <template #default="{ row }">
            <ElTag size="small" effect="plain" :type="row.triggerType === 'SCHEDULE' ? 'warning' : 'info'">
              {{ row.triggerType === 'SCHEDULE' ? '定时' : '手动' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="状态" min-width="100">
          <template #default="{ row }">
            <ElTag :type="statusType(row.status)" size="small" effect="light">
              <span class="status-dot" />
              {{ statusText(row.status) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="耗时" min-width="100">
          <template #default="{ row }">
            <span>{{ row.durationMs != null ? `${row.durationMs} ms` : '-' }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="结束时间" min-width="170"><template #default="{ row }">{{ fmtTime(row.finishedAt) }}</template></ElTableColumn>
        <ElTableColumn label="结果" min-width="220">
          <template #default="{ row }">
            <span v-if="row.status === 'FAILED'" class="error-text">{{ row.errorMessage }}</span>
            <span v-else-if="row.status === 'SUCCESS'" class="muted">{{ summaryOf(row) }}</span>
            <span v-else class="muted">执行中…</span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="" min-width="80" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" @click.stop="openDetail(row)">详情</ElButton>
          </template>
        </ElTableColumn>
        </ElTable>
      </div>

      <div class="pager">
        <ElPagination
          v-model:current-page="pageNum"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @current-change="load"
          @size-change="reload"
        />
      </div>
    </ElCard>

    <ElDrawer v-model="detailVisible" title="运行详情" size="640px" append-to-body>
      <div v-if="detail" class="detail">
        <div class="detail__head">
          <ElTag :type="statusType(detail.status)" effect="light">
            <span class="status-dot" />
            {{ statusText(detail.status) }}
          </ElTag>
          <span class="detail__name">{{ detail.scriptName }}</span>
          <span class="muted">{{ detail.durationMs != null ? `${detail.durationMs} ms` : '' }}</span>
        </div>
        <ElDescriptions :column="2" border size="small" class="detail__desc">
          <ElDescriptionsItem label="触发方式">
            {{ detail.triggerType === 'SCHEDULE' ? '定时任务' : '手动执行' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="开始时间">{{ fmtTime(detail.startedAt) }}</ElDescriptionsItem>
          <ElDescriptionsItem label="结束时间">{{ fmtTime(detail.finishedAt) }}</ElDescriptionsItem>
          <ElDescriptionsItem label="运行人">{{ detail.owner }}</ElDescriptionsItem>
        </ElDescriptions>

        <template v-if="detail.status === 'FAILED'">
          <div class="detail__label">错误信息</div>
          <ElAlert type="error" :closable="false" show-icon :title="detail.errorMessage || '未知错误'" />
        </template>

        <template v-if="parsedOutput">
          <div v-if="logs.length" class="detail__label">执行日志</div>
          <div v-if="logs.length" class="detail__logs">
            <div v-for="(item, i) in logs" :key="i">· {{ item }}</div>
          </div>
          <div v-if="reportUrl" class="detail__label">生成报表</div>
          <ElLink v-if="reportUrl" :href="reportUrl" target="_blank" type="primary">
            {{ reportName || '下载报表' }}
          </ElLink>
          <div class="detail__label">
            输出结果
            <span v-if="outputTruncated" class="truncated-hint">（结果过大，已裁剪为前 100 条）</span>
          </div>
          <pre class="detail__json">{{ pretty(outputValue) }}</pre>
          <div v-if="parsedOutput.vars" class="detail__label">流程变量</div>
          <pre v-if="parsedOutput.vars" class="detail__json">{{ pretty(parsedOutput.vars) }}</pre>
        </template>

        <template v-if="detail.inputJson">
          <div class="detail__label">运行参数</div>
          <pre class="detail__json">{{ pretty(parseJson(detail.inputJson)) }}</pre>
        </template>

        <template v-if="detail.status === 'RUNNING'">
          <div class="detail__running">
            <ElIcon class="is-loading"><Loading /></ElIcon>
            <span>正在执行，结果稍后自动刷新…</span>
          </div>
        </template>
      </div>
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
  import {
    ElAlert,
    ElButton,
    ElCard,
    ElDescriptions,
    ElDescriptionsItem,
    ElDrawer,
    ElIcon,
    ElLink,
    ElOption,
    ElPagination,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { Loading, Refresh } from '@element-plus/icons-vue'
  import {
    fetchOwnedScripts,
    fetchRunLogDetail,
    fetchRunLogs,
    type AutomationRunLogItem
  } from '@/api/automation'
  import AutomationHead from '../modules/automation-head.vue'

  defineOptions({ name: 'AutomationLog' })

  const loading = ref(false)
  const rows = ref<AutomationRunLogItem[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const statusFilter = ref('')
  const scriptFilter = ref<number | ''>('')
  const scripts = ref<Array<{ id: number; name: string }>>([])

  const detailVisible = ref(false)
  const detail = ref<AutomationRunLogItem | null>(null)
  let timer: number | null = null

  const hasRunning = computed(() => rows.value.some((r) => r.status === 'RUNNING'))

  const fmtTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')
  const statusText = (s: string) => ({ RUNNING: '执行中', SUCCESS: '成功', FAILED: '失败' })[s] || s
  const statusType = (s: string) => {
    const map: Record<string, 'success' | 'danger' | 'warning'> = {
      SUCCESS: 'success',
      FAILED: 'danger',
      RUNNING: 'warning'
    }
    return map[s] || 'warning'
  }

  function parseJson(text?: string | null) {
    if (!text) return null
    try {
      return JSON.parse(text)
    } catch {
      return text
    }
  }

  const parsedOutput = computed(() => (detail.value ? parseJson(detail.value.outputJson) : null))
  const outputValue = computed(() => {
    const out: any = parsedOutput.value
    if (out && typeof out === 'object') {
      return out.result !== undefined ? out.result : out.last !== undefined ? out.last : out
    }
    return out
  })
  const outputTruncated = computed(() => !!(parsedOutput.value as any)?.truncated)
  const logs = computed<string[]>(() => {
    const out: any = parsedOutput.value
    return Array.isArray(out?.logs) ? out.logs : []
  })
  const reportUrl = computed(() => {
    const out: any = parsedOutput.value
    return out?.vars?.lastReportUrl || ''
  })
  const reportName = computed(() => {
    const out: any = parsedOutput.value
    return out?.vars?.lastReportName || ''
  })

  const pretty = (v: any) => {
    if (v === undefined || v === null) return '无'
    if (typeof v === 'string') return v
    try {
      return JSON.stringify(v, null, 2)
    } catch {
      return String(v)
    }
  }

  function summaryOf(row: AutomationRunLogItem) {
    const out: any = parseJson(row.outputJson)
    if (!out) return '-'
    if (Array.isArray(out.result)) return `返回 ${out.result.length} 条数据`
    if (Array.isArray(out.last)) return `返回 ${out.last.length} 条数据`
    if (out.vars?.lastReportUrl) return '已生成报表'
    return '执行成功'
  }

  async function load() {
    loading.value = true
    try {
      const res = await fetchRunLogs({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        status: statusFilter.value || undefined,
        scriptId: scriptFilter.value === '' ? undefined : Number(scriptFilter.value)
      })
      rows.value = res.records || []
      total.value = Number(res.total || 0)
    } finally {
      loading.value = false
    }
  }

  function reload() {
    pageNum.value = 1
    load()
  }

  async function openDetail(row: AutomationRunLogItem) {
    detail.value = await fetchRunLogDetail(row.id)
    detailVisible.value = true
    if (detail.value.status === 'RUNNING') pollDetail(row.id)
  }

  function pollDetail(id: number) {
    stopPolling()
    timer = window.setInterval(async () => {
      try {
        detail.value = await fetchRunLogDetail(id)
        if (detail.value.status !== 'RUNNING') {
          stopPolling()
          load()
        }
      } catch {
        stopPolling()
      }
    }, 1500)
  }

  function stopPolling() {
    if (timer != null) {
      window.clearInterval(timer)
      timer = null
    }
  }

  async function loadOwnedScripts() {
    try {
      scripts.value = await fetchOwnedScripts()
    } catch {
      scripts.value = []
    }
  }

  onMounted(() => {
    load()
    loadOwnedScripts()
    timer = window.setInterval(() => {
      if (hasRunning.value && !detailVisible.value) load()
    }, 4000)
  })

  onBeforeUnmount(() => {
    stopPolling()
    if (timer != null) window.clearInterval(timer)
  })
</script>

<style scoped lang="scss">
  .automation-log {
    display: flex;
    flex-direction: column;
    gap: 12px;
    height: 100%;
    min-height: 0;
  }

  .head-card {
    flex-shrink: 0;
  }

  .table-card {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;

    :deep(.el-card__body) {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
  }

  .table-wrap {
    position: relative;
    flex: 1;
    min-height: 0;
  }

  .head-card__filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid var(--el-border-color-lighter);
  }

  .head-card__count {
    margin-left: auto;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .status-dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    margin-right: 5px;
    border-radius: 50%;
    background: currentcolor;
    vertical-align: 1px;
  }

  .running-hint {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--el-color-warning);
  }

  .pager {
    margin-top: 12px;
    display: flex;
    justify-content: flex-end;
  }

  .muted {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .error-text {
    color: var(--el-color-danger);
    font-size: 12px;
  }

  .detail {
    &__head {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
    }

    &__name {
      font-size: 14px;
      font-weight: 600;
    }

    &__desc {
      margin-bottom: 12px;
    }

    &__label {
      margin: 14px 0 8px;
      font-size: 13px;
      font-weight: 600;
    }

    .truncated-hint {
      margin-left: 6px;
      font-weight: 400;
      font-size: 11px;
      color: var(--el-color-warning);
    }

    &__logs {
      max-height: 200px;
      overflow: auto;
      padding: 10px 12px;
      background: var(--el-fill-color-light);
      border-radius: 6px;
      font-size: 12px;
      line-height: 1.7;
    }

    &__json {
      margin: 0;
      max-height: 320px;
      overflow: auto;
      padding: 10px 12px;
      background: var(--el-fill-color-light);
      border-radius: 6px;
      font-size: 12px;
      line-height: 1.6;
      white-space: pre-wrap;
      word-break: break-all;
    }

    &__running {
      margin-top: 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--el-text-color-secondary);
      font-size: 13px;
    }
  }
</style>
