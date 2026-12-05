<template>
  <div class="http-panel">
    <div class="summary">
      <ElTag effect="plain">
        {{ $t('page.serviceMonitor.httpTotal', { count: fmtInt(detail?.summary.totalRequests) }) }}
      </ElTag>
      <ElTag type="warning" effect="plain">
        {{ $t('page.serviceMonitor.httpClientError', { count: fmtInt(detail?.summary.clientErrors) }) }}
      </ElTag>
      <ElTag type="danger" effect="plain">
        {{ $t('page.serviceMonitor.httpServerError', { count: fmtInt(detail?.summary.serverErrors) }) }}
      </ElTag>
      <ElTag type="info" effect="plain">
        {{ $t('page.serviceMonitor.httpQps', { qps: (detail?.summary.qps ?? 0).toFixed(2) }) }}
      </ElTag>
      <ElTag type="info" effect="plain">
        {{ $t('page.serviceMonitor.httpAvg', { ms: fmtMs(detail?.summary.avgDurationMs) }) }}
      </ElTag>
      <ElButton size="small" :loading="loading" @click="load">{{ $t('page.serviceMonitor.refresh') }}</ElButton>
    </div>

    <div class="block-title">{{ $t('page.serviceMonitor.endpoints') }}</div>
    <ElTable v-loading="loading" :data="detail?.endpoints || []" border stripe size="small" max-height="360">
      <ElTableColumn prop="method" label="" width="80">
        <template #default="{ row }">
          <ElTag size="small" effect="light">{{ row.method }}</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="path" :label="$t('page.serviceMonitor.path')" min-width="260" show-overflow-tooltip />
      <ElTableColumn prop="count" :label="$t('page.serviceMonitor.requestCount')" width="100" align="right" />
      <ElTableColumn prop="errorCount" :label="$t('page.serviceMonitor.errorCount')" width="96" align="right" />
      <ElTableColumn :label="'avg'" width="92" align="right">
        <template #default="{ row }">{{ fmtMs(row.avgMs) }}</template>
      </ElTableColumn>
      <ElTableColumn :label="'p95'" width="92" align="right">
        <template #default="{ row }">{{ fmtMs(row.p95Ms) }}</template>
      </ElTableColumn>
      <ElTableColumn :label="'max'" width="92" align="right">
        <template #default="{ row }">{{ fmtMs(row.maxMs) }}</template>
      </ElTableColumn>
      <ElTableColumn :label="$t('page.serviceMonitor.lastStatus')" width="96" align="center">
        <template #default="{ row }">
          <ElTag size="small" :type="row.lastStatus >= 500 ? 'danger' : row.lastStatus >= 400 ? 'warning' : 'success'">
            {{ row.lastStatus }}
          </ElTag>
        </template>
      </ElTableColumn>
    </ElTable>

    <div class="block-title">{{ $t('page.serviceMonitor.recentRequests') }}</div>
    <ElTable :data="detail?.recent || []" border stripe size="small" max-height="280">
      <ElTableColumn :label="$t('page.serviceMonitor.time')" width="160">
        <template #default="{ row }">{{ fmtTime(row.time) }}</template>
      </ElTableColumn>
      <ElTableColumn prop="method" label="" width="76" />
      <ElTableColumn prop="path" :label="$t('page.serviceMonitor.path')" min-width="240" show-overflow-tooltip />
      <ElTableColumn prop="status" :label="$t('page.serviceMonitor.status')" width="86" align="center" />
      <ElTableColumn :label="$t('page.serviceMonitor.cost')" width="96" align="right">
        <template #default="{ row }">{{ fmtMs(row.durationMs) }}</template>
      </ElTableColumn>
      <ElTableColumn prop="ip" label="IP" width="130" />
    </ElTable>
  </div>
</template>

<script setup lang="ts">
  import { onMounted, ref } from 'vue'
  import { fetchMonitorHttp, type MonitorHttpDetail } from '@/api/monitor'
  import { fmtInt, fmtMs, fmtTime } from '../helpers'

  defineOptions({ name: 'MonitorHttpPanel' })

  const detail = ref<MonitorHttpDetail>()
  const loading = ref(false)

  const load = async () => {
    loading.value = true
    try {
      detail.value = await fetchMonitorHttp(50)
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .http-panel {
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

  .block-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
</style>
