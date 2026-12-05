<template>
  <div class="threads-panel">
    <div class="summary">
      <ElTag type="info" effect="plain">
        {{ $t('page.serviceMonitor.threadTotal', { count: detail?.summary.total ?? '-' }) }}
      </ElTag>
      <ElTag type="info" effect="plain">
        {{ $t('page.serviceMonitor.threadPeak', { count: detail?.summary.peak ?? '-' }) }}
      </ElTag>
      <ElTag type="info" effect="plain">
        {{ $t('page.serviceMonitor.threadDaemon', { count: detail?.summary.daemon ?? '-' }) }}
      </ElTag>
      <ElTag :type="detail?.summary.deadlocked ? 'danger' : 'success'" effect="plain">
        {{ $t('page.serviceMonitor.threadDeadlock', { count: detail?.summary.deadlocked ?? 0 }) }}
      </ElTag>
      <ElButton size="small" :loading="loading" @click="load">{{ $t('page.serviceMonitor.refresh') }}</ElButton>
    </div>

    <div class="state-row">
      <ElTag v-for="state in detail?.states || []" :key="state.state" effect="light" size="small">
        {{ state.state }} · {{ state.count }}
      </ElTag>
    </div>

    <ElTable v-loading="loading" :data="detail?.threads || []" border stripe size="small" max-height="520">
      <ElTableColumn type="expand">
        <template #default="{ row }">
          <pre class="stack">{{ (row.stack || []).join('\n') }}</pre>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="id" label="ID" width="80" />
      <ElTableColumn prop="name" :label="$t('page.serviceMonitor.threadName')" min-width="220" show-overflow-tooltip />
      <ElTableColumn :label="$t('page.serviceMonitor.threadState')" width="130">
        <template #default="{ row }">
          <ElTag size="small" :type="stateTag(row.state)" effect="light">{{ row.state }}</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn :label="'CPU'" width="100" align="right">
        <template #default="{ row }">{{ fmtMs(row.cpuMs) }}</template>
      </ElTableColumn>
      <ElTableColumn prop="blockedCount" label="Blocked" width="96" align="right" />
      <ElTableColumn prop="waitedCount" label="Waited" width="96" align="right" />
      <ElTableColumn :label="$t('page.serviceMonitor.threadStackTop')" min-width="280">
        <template #default="{ row }">
          <span class="stack-top">{{ row.stackTop || '-' }}</span>
        </template>
      </ElTableColumn>
    </ElTable>
  </div>
</template>

<script setup lang="ts">
  import { onMounted, ref } from 'vue'
  import { fetchMonitorThreads, type MonitorThreadDetail } from '@/api/monitor'
  import { fmtMs } from '../helpers'

  defineOptions({ name: 'MonitorThreadsPanel' })

  const detail = ref<MonitorThreadDetail>()
  const loading = ref(false)

  const load = async () => {
    loading.value = true
    try {
      detail.value = await fetchMonitorThreads(300)
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const stateTag = (state: string) => {
    if (state === 'RUNNABLE') return 'success'
    if (state === 'BLOCKED') return 'danger'
    if (state === 'WAITING' || state === 'TIMED_WAITING') return 'warning'
    return 'info'
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .threads-panel {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .summary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .state-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .stack {
    margin: 0;
    padding: 8px 12px;
    max-height: 320px;
    overflow: auto;
    font-size: 12px;
    line-height: 1.55;
    white-space: pre-wrap;
    color: var(--el-text-color-regular);
    background: var(--el-fill-color-light);
    border-radius: 6px;
  }

  .stack-top {
    font-family: var(--el-font-family-mono, Menlo, Consolas, monospace);
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
