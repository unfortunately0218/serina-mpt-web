<template>
  <div class="monitor-service">
    <!-- 健康状态 -->
    <div class="health" :class="`health--${healthKey}`">
      <div class="health__left">
        <span class="health__dot" />
        <strong class="health__status">{{ healthText }}</strong>
        <span class="health__meta">
          {{ overview?.app.name || 'MPT' }} · v{{ overview?.app.version || '-' }} ·
          {{ overview?.app.profile || '-' }} · :{{ overview?.app.port ?? '-' }}
        </span>
      </div>
      <div class="health__right">
        <span class="health__time">{{ $t('page.serviceMonitor.updatedAt') }} {{ updatedAt }}</span>
        <ElSwitch v-model="autoRefresh" size="small" />
        <span class="health__auto">{{ $t('page.serviceMonitor.autoRefresh') }}</span>
        <ElButton size="small" :loading="loading" @click="refreshAll">
          {{ $t('page.serviceMonitor.refresh') }}
        </ElButton>
      </div>
    </div>

    <ElAlert
      v-if="overview && overview.health.issues?.length"
      type="warning"
      :closable="false"
      show-icon
      :title="$t('page.serviceMonitor.healthIssues')"
    >
      <div v-for="issue in overview.health.issues" :key="issue" class="issue">· {{ issue }}</div>
    </ElAlert>

    <!-- 指标卡 -->
    <div v-loading="loading" class="metric-grid">
      <div class="metric-card">
        <span class="metric-card__label">{{ $t('page.serviceMonitor.cardCpu') }}</span>
        <span class="metric-card__value">
          {{ fmtLoad(overview?.cpu.systemCpuLoad) }}
        </span>
        <span class="metric-card__foot">
          {{ $t('page.serviceMonitor.cores', { count: overview?.cpu.cores ?? '-' }) }}
        </span>
      </div>
      <div class="metric-card">
        <span class="metric-card__label">{{ $t('page.serviceMonitor.cardMemory') }}</span>
        <span class="metric-card__value">{{ fmtPercent(overview?.memory.usagePercent) }}</span>
        <span class="metric-card__foot">
          {{ fmtBytes(overview?.memory.used) }} / {{ fmtBytes(overview?.memory.total) }}
        </span>
      </div>
      <div class="metric-card">
        <span class="metric-card__label">{{ $t('page.serviceMonitor.cardHeap') }}</span>
        <span class="metric-card__value">{{ fmtPercent(overview?.jvm.heapUsagePercent) }}</span>
        <span class="metric-card__foot">
          {{ fmtBytes(overview?.jvm.heapUsed) }} / {{ fmtBytes(overview?.jvm.heapMax) }}
        </span>
      </div>
      <div class="metric-card">
        <span class="metric-card__label">{{ $t('page.serviceMonitor.cardHttp') }}</span>
        <span class="metric-card__value">{{ (overview?.http.qps ?? 0).toFixed(2) }}</span>
        <span class="metric-card__foot">
          {{ $t('page.serviceMonitor.cardHttpFoot', {
            count: fmtInt(overview?.http.totalRequests),
            rate: fmtPercent(overview?.http.errorRate, 2)
          }) }}
        </span>
      </div>
      <div class="metric-card">
        <span class="metric-card__label">{{ $t('page.serviceMonitor.cardDatasource') }}</span>
        <span class="metric-card__value">
          {{ overview?.datasource.active ?? '-' }} / {{ overview?.datasource.max ?? '-' }}
        </span>
        <span class="metric-card__foot">
          {{ overview?.datasource.available ? $t('page.serviceMonitor.normal') : $t('page.serviceMonitor.down') }}
          · {{ fmtMs(overview?.datasource.pingMs) }}
        </span>
      </div>
      <div class="metric-card">
        <span class="metric-card__label">{{ $t('page.serviceMonitor.cardRedis') }}</span>
        <span class="metric-card__value">{{ overview?.redis.usedMemoryHuman || '-' }}</span>
        <span class="metric-card__foot">
          {{ $t('page.serviceMonitor.redisKeysCount', { count: fmtInt(overview?.redis.dbSize) }) }}
          · {{ fmtPercent(overview?.redis.hitRate, 1) }}
        </span>
      </div>
    </div>

    <ElTabs v-model="activeTab" class="monitor-tabs">
      <ElTabPane name="overview" :label="$t('page.serviceMonitor.tabOverview')" lazy>
        <OverviewPanel :detail="overview" :jvm="jvmDetail" />
      </ElTabPane>
      <ElTabPane name="redis" :label="$t('page.serviceMonitor.tabRedis')" lazy>
        <RedisPanel />
      </ElTabPane>
      <ElTabPane name="http" :label="$t('page.serviceMonitor.tabHttp')" lazy>
        <HttpPanel />
      </ElTabPane>
      <ElTabPane name="threads" :label="$t('page.serviceMonitor.tabThreads')" lazy>
        <ThreadsPanel />
      </ElTabPane>
      <ElTabPane name="logs" :label="$t('page.serviceMonitor.tabLogs')" lazy>
        <LogsPanel />
      </ElTabPane>
    </ElTabs>
  </div>
</template>

<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import {
    fetchMonitorJvm,
    fetchMonitorOverview,
    type MonitorJvmDetail,
    type MonitorOverview
  } from '@/api/monitor'
  import { fmtBytes, fmtInt, fmtLoad, fmtMs, fmtPercent, fmtTime } from './helpers'
  import OverviewPanel from './modules/overview-panel.vue'
  import RedisPanel from './modules/redis-panel.vue'
  import HttpPanel from './modules/http-panel.vue'
  import ThreadsPanel from './modules/threads-panel.vue'
  import LogsPanel from './modules/logs-panel.vue'

  defineOptions({ name: 'MonitorServicePage' })

  const { t } = useI18n()

  const overview = ref<MonitorOverview>()
  const jvmDetail = ref<MonitorJvmDetail>()
  const loading = ref(false)
  const activeTab = ref('overview')
  const autoRefresh = ref(true)
  const updatedAt = ref('-')
  let timer: number | undefined

  const healthKey = computed(() => {
    const status = overview.value?.health.status || 'UP'
    if (status === 'DOWN') return 'down'
    if (status === 'WARN') return 'warn'
    return 'up'
  })

  const healthText = computed(() => {
    const status = overview.value?.health.status || 'UP'
    if (status === 'DOWN') return t('page.serviceMonitor.statusDown')
    if (status === 'WARN') return t('page.serviceMonitor.statusWarn')
    return t('page.serviceMonitor.statusUp')
  })

  const loadOverview = async (silent = false) => {
    if (!silent) loading.value = true
    try {
      overview.value = await fetchMonitorOverview()
      updatedAt.value = fmtTime(overview.value.timestamp)
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const loadJvm = async () => {
    try {
      jvmDetail.value = await fetchMonitorJvm()
    } catch {
      // 拦截器已提示
    }
  }

  const refreshAll = () => {
    loadOverview()
    loadJvm()
  }

  const startTimer = () => {
    stopTimer()
    timer = window.setInterval(() => {
      if (autoRefresh.value) loadOverview(true)
    }, 10000)
  }

  const stopTimer = () => {
    if (timer) {
      window.clearInterval(timer)
      timer = undefined
    }
  }

  onMounted(() => {
    refreshAll()
    startTimer()
  })

  onBeforeUnmount(stopTimer)
</script>

<style lang="scss" scoped>
  .monitor-service {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .health {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding: 14px 18px;
    border-radius: 10px;
    border: 1px solid var(--el-border-color-lighter);
    background: var(--el-fill-color-blank);

    &--up {
      border-left: 4px solid var(--el-color-success);
    }

    &--warn {
      border-left: 4px solid var(--el-color-warning);
    }

    &--down {
      border-left: 4px solid var(--el-color-danger);
    }

    &__left,
    &__right {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    &__dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--el-color-success);
    }

    &--warn &__dot {
      background: var(--el-color-warning);
    }

    &--down &__dot {
      background: var(--el-color-danger);
    }

    &__status {
      font-size: 15px;
    }

    &__meta,
    &__time,
    &__auto {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .issue {
    font-size: 12px;
    line-height: 1.6;
  }

  .metric-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px;
  }

  .metric-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 14px 16px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 10px;
    background: var(--el-fill-color-blank);

    &__label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__value {
      font-size: 22px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    &__foot {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .monitor-tabs {
    padding: 4px 16px 16px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 10px;
    background: var(--el-fill-color-blank);
  }
</style>
