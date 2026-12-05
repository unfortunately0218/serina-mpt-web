<template>
  <div class="overview-panel">
    <div class="section-grid">
      <div class="panel">
        <div class="panel__title">{{ $t('page.serviceMonitor.appInfo') }}</div>
        <ElDescriptions :column="2" border size="small">
          <ElDescriptionsItem :label="$t('page.serviceMonitor.appName')">
            {{ detail?.app.name || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.version')">
            v{{ detail?.app.version || '-' }}（{{ detail?.app.profile || '-' }}）
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.port')">
            {{ detail?.app.port ?? '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="'PID'">{{ detail?.app.pid ?? '-' }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.jdk')">
            {{ detail?.app.jvmName }} {{ detail?.app.javaVersion }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.host')">
            {{ detail?.os.hostname }} · {{ detail?.os.name }} {{ detail?.os.version }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.startTime')">
            {{ detail?.app.startTime || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.uptime')">
            {{ fmtDuration(detail?.app.uptimeSeconds) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </div>

      <div class="panel">
        <div class="panel__title">{{ $t('page.serviceMonitor.resource') }}</div>
        <div class="metric-row">
          <span class="metric-row__label">{{ $t('page.serviceMonitor.cpuSystem') }}</span>
          <ElProgress
            :percentage="loadPercent(detail?.cpu.systemCpuLoad)"
            :status="usageStatus(loadPercent(detail?.cpu.systemCpuLoad))"
            :stroke-width="10"
          />
          <span class="metric-row__value">{{ fmtLoad(detail?.cpu.systemCpuLoad) }}</span>
        </div>
        <div class="metric-row">
          <span class="metric-row__label">{{ $t('page.serviceMonitor.cpuProcess') }}</span>
          <ElProgress
            :percentage="loadPercent(detail?.cpu.processCpuLoad)"
            :status="usageStatus(loadPercent(detail?.cpu.processCpuLoad))"
            :stroke-width="10"
          />
          <span class="metric-row__value">{{ fmtLoad(detail?.cpu.processCpuLoad) }}</span>
        </div>
        <div class="metric-row">
          <span class="metric-row__label">{{ $t('page.serviceMonitor.memory') }}</span>
          <ElProgress
            :percentage="detail?.memory.usagePercent ?? 0"
            :status="usageStatus(detail?.memory.usagePercent)"
            :stroke-width="10"
          />
          <span class="metric-row__value">{{ fmtPercent(detail?.memory.usagePercent) }}</span>
        </div>
        <div class="muted">
          {{ $t('page.serviceMonitor.memoryDetail', {
            used: fmtBytes(detail?.memory.used),
            total: fmtBytes(detail?.memory.total)
          }) }}
          · {{ $t('page.serviceMonitor.cores', { count: detail?.cpu.cores ?? '-' }) }}
        </div>
        <ElTable :data="detail?.disks || []" size="small" border class="disk-table">
          <ElTableColumn prop="path" :label="$t('page.serviceMonitor.disk')" min-width="90" />
          <ElTableColumn :label="$t('page.serviceMonitor.used')" min-width="130">
            <template #default="{ row }">
              {{ fmtBytes(row.used) }} / {{ fmtBytes(row.total) }}
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.serviceMonitor.usage')" width="140">
            <template #default="{ row }">
              <ElProgress
                :percentage="Math.min(Number(row.usagePercent) || 0, 100)"
                :status="usageStatus(row.usagePercent)"
                :stroke-width="8"
                :show-text="false"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn :label="''" width="76" align="right">
            <template #default="{ row }">{{ fmtPercent(row.usagePercent) }}</template>
          </ElTableColumn>
        </ElTable>
      </div>

      <div class="panel">
        <div class="panel__title">{{ $t('page.serviceMonitor.jvm') }}</div>
        <ElDescriptions :column="2" border size="small">
          <ElDescriptionsItem :label="$t('page.serviceMonitor.heap')">
            {{ fmtBytes(detail?.jvm.heapUsed) }} / {{ fmtBytes(detail?.jvm.heapMax) }}
            （{{ fmtPercent(detail?.jvm.heapUsagePercent) }}）
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.nonHeap')">
            {{ fmtBytes(detail?.jvm.nonHeapUsed) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.threads')">
            {{ detail?.jvm.threadCount ?? '-' }}（峰值 {{ detail?.jvm.peakThreadCount ?? '-' }}）
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.gc')">
            {{ detail?.jvm.gcCount ?? '-' }} 次 / {{ fmtMs(detail?.jvm.gcTimeMs) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.classes')">
            {{ detail?.jvm.loadedClassCount ?? '-' }}（累计加载
            {{ detail?.jvm.totalLoadedClassCount ?? '-' }}）
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.serviceMonitor.pendingFinalization')">
            {{ detail?.jvm.pendingFinalizationCount ?? '-' }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </div>

      <div class="panel">
        <div class="panel__title">{{ $t('page.serviceMonitor.dependencies') }}</div>
        <div class="dep-row">
          <span class="dep-row__name">{{ $t('page.serviceMonitor.datasource') }}</span>
          <ElTag :type="detail?.datasource.available ? 'success' : 'danger'" effect="light">
            {{ detail?.datasource.available ? $t('page.serviceMonitor.normal') : $t('page.serviceMonitor.down') }}
          </ElTag>
          <span class="dep-row__meta">
            {{ detail?.datasource.poolName || '-' }} ·
            {{ $t('page.serviceMonitor.poolUsage', {
              active: detail?.datasource.active ?? '-',
              max: detail?.datasource.max ?? '-'
            }) }}
            · {{ fmtMs(detail?.datasource.pingMs) }}
          </span>
        </div>
        <div class="dep-row">
          <span class="dep-row__name">{{ $t('page.serviceMonitor.redis') }}</span>
          <ElTag :type="detail?.redis.available ? 'success' : 'danger'" effect="light">
            {{ detail?.redis.available ? $t('page.serviceMonitor.normal') : $t('page.serviceMonitor.down') }}
          </ElTag>
          <span class="dep-row__meta">
            {{ detail?.redis.usedMemoryHuman || '-' }} ·
            {{ $t('page.serviceMonitor.redisKeysCount', { count: fmtInt(detail?.redis.dbSize) }) }}
            · {{ fmtMs(detail?.redis.pingMs) }}
          </span>
        </div>
        <div class="dep-row">
          <span class="dep-row__name">{{ $t('page.serviceMonitor.http') }}</span>
          <ElTag :type="httpTagType" effect="light">{{ fmtPercent(detail?.http.errorRate, 2) }}</ElTag>
          <span class="dep-row__meta">
            QPS {{ (detail?.http.qps ?? 0).toFixed(2) }} ·
            {{ $t('page.serviceMonitor.httpAvg', { ms: fmtMs(detail?.http.avgDurationMs) }) }}
            · {{ $t('page.serviceMonitor.httpInFlight', { count: detail?.http.inFlight ?? 0 }) }}
          </span>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel__title">{{ $t('page.serviceMonitor.gcAndPools') }}</div>
      <div class="pool-grid">
        <ElTable :data="jvm?.gc || []" size="small" border>
          <ElTableColumn prop="name" :label="$t('page.serviceMonitor.gcName')" min-width="160" />
          <ElTableColumn prop="count" :label="$t('page.serviceMonitor.gcCount')" width="90" align="right" />
          <ElTableColumn :label="$t('page.serviceMonitor.gcTime')" width="100" align="right">
            <template #default="{ row }">{{ fmtMs(row.timeMs) }}</template>
          </ElTableColumn>
        </ElTable>
        <ElTable :data="jvm?.memoryPools || []" size="small" border max-height="220">
          <ElTableColumn prop="name" :label="$t('page.serviceMonitor.poolName')" min-width="150" />
          <ElTableColumn :label="$t('page.serviceMonitor.used')" width="110" align="right">
            <template #default="{ row }">{{ fmtBytes(row.used) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.serviceMonitor.usage')" width="100" align="right">
            <template #default="{ row }">{{ fmtPercent(row.usagePercent) }}</template>
          </ElTableColumn>
        </ElTable>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue'
  import type { MonitorJvmDetail, MonitorOverview } from '@/api/monitor'
  import {
    fmtBytes,
    fmtDuration,
    fmtInt,
    fmtLoad,
    fmtMs,
    fmtPercent,
    usageStatus
  } from '../helpers'

  defineOptions({ name: 'MonitorOverviewPanel' })

  const props = defineProps<{
    detail?: MonitorOverview
    jvm?: MonitorJvmDetail
  }>()

  const loadPercent = (load?: number | null) => {
    if (load === null || load === undefined || load < 0) return 0
    return Math.min(Math.round(load * 1000) / 10, 100)
  }

  const httpTagType = computed(() => {
    const rate = props.detail?.http.errorRate ?? 0
    if (rate >= 5) return 'danger'
    if (rate > 0) return 'warning'
    return 'success'
  })
</script>

<style lang="scss" scoped>
  .overview-panel {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .section-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
    gap: 16px;
  }

  .panel {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 10px;
    background: var(--el-fill-color-blank);

    &__title {
      font-size: 14px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }
  }

  .metric-row {
    display: grid;
    grid-template-columns: 96px 1fr 64px;
    align-items: center;
    gap: 10px;

    &__label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__value {
      font-size: 12px;
      text-align: right;
      color: var(--el-text-color-primary);
    }
  }

  .muted {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .disk-table {
    margin-top: 4px;
  }

  .dep-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;

    &__name {
      width: 72px;
      font-size: 13px;
      color: var(--el-text-color-regular);
    }

    &__meta {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .pool-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
    gap: 16px;
  }
</style>
