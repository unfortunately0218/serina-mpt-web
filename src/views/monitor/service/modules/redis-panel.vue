<template>
  <div class="redis-panel">
    <div class="redis-cards">
      <div class="mini-card">
        <span class="mini-card__label">{{ $t('page.serviceMonitor.redisPing') }}</span>
        <span class="mini-card__value">{{ fmtMs(detail?.pingMs) }}</span>
      </div>
      <div class="mini-card">
        <span class="mini-card__label">{{ $t('page.serviceMonitor.redisKeys') }}</span>
        <span class="mini-card__value">{{ fmtInt(detail?.dbSize) }}</span>
      </div>
      <div class="mini-card">
        <span class="mini-card__label">{{ $t('page.serviceMonitor.redisMemory') }}</span>
        <span class="mini-card__value">{{ summary?.usedMemoryHuman || '-' }}</span>
      </div>
      <div class="mini-card">
        <span class="mini-card__label">{{ $t('page.serviceMonitor.redisHitRate') }}</span>
        <span class="mini-card__value">{{ fmtPercent(detail?.hitRate, 2) }}</span>
      </div>
      <div class="mini-card">
        <span class="mini-card__label">{{ $t('page.serviceMonitor.redisOps') }}</span>
        <span class="mini-card__value">{{ fmtInt(summary?.opsPerSec) }}</span>
      </div>
      <div class="mini-card">
        <span class="mini-card__label">{{ $t('page.serviceMonitor.redisClients') }}</span>
        <span class="mini-card__value">{{ fmtInt(summary?.connectedClients) }}</span>
      </div>
    </div>

    <ElAlert
      v-if="detail && !detail.available"
      type="error"
      :closable="false"
      :title="detail.error || $t('page.serviceMonitor.redisUnavailable')"
    />

    <!-- 键值对 -->
    <div class="block">
      <div class="block__head">
        <div class="block__title">
          {{ $t('page.serviceMonitor.keyValueTitle') }}
          <span class="block__hint">{{ $t('page.serviceMonitor.keyValueHint') }}</span>
        </div>
        <div class="block__actions">
          <ElInput
            v-model="pattern"
            :placeholder="$t('page.serviceMonitor.patternPlaceholder')"
            clearable
            style="width: 240px"
            @keyup.enter="loadKeys"
          />
          <ElSelect v-model="limit" style="width: 120px" @change="loadKeys">
            <ElOption :label="`100 ${$t('page.serviceMonitor.perPage')}`" :value="100" />
            <ElOption :label="`200 ${$t('page.serviceMonitor.perPage')}`" :value="200" />
            <ElOption :label="`500 ${$t('page.serviceMonitor.perPage')}`" :value="500" />
            <ElOption :label="`1000 ${$t('page.serviceMonitor.perPage')}`" :value="1000" />
          </ElSelect>
          <ElButton type="primary" :loading="keysLoading" @click="loadKeys">
            {{ $t('page.serviceMonitor.scan') }}
          </ElButton>
        </div>
      </div>

      <div class="key-stats">
        <span>{{ $t('page.serviceMonitor.dbSize', { count: fmtInt(keys?.dbSize) }) }}</span>
        <span>{{ $t('page.serviceMonitor.matched', { count: fmtInt(keys?.matched) }) }}</span>
        <span v-if="keys?.truncated" class="key-stats__warn">
          {{ $t('page.serviceMonitor.truncated', { limit }) }}
        </span>
      </div>

      <ElTable
        v-loading="keysLoading"
        :data="keys?.keys || []"
        border
        stripe
        size="small"
        row-key="key"
        max-height="460"
      >
        <ElTableColumn prop="key" :label="$t('page.serviceMonitor.key')" min-width="280">
          <template #default="{ row }">
            <div class="key-cell">
              <ElText truncated class="key-cell__text" :title="row.key">{{ row.key }}</ElText>
              <ElButton link type="primary" size="small" @click="copy(row.key)">
                {{ $t('page.serviceMonitor.copy') }}
              </ElButton>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.serviceMonitor.type')" width="92" align="center">
          <template #default="{ row }">
            <ElTag size="small" :type="typeTag(row.type)" effect="light">{{ row.type }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.serviceMonitor.ttl')" width="110" align="right">
          <template #default="{ row }">
            {{ ttlText(row.ttlSeconds) }}
          </template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.serviceMonitor.elements')"
          width="96"
          align="right"
        >
          <template #default="{ row }">{{ row.elements ?? '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.serviceMonitor.value')" min-width="420">
          <template #default="{ row }">
            <div class="value-cell">
              <pre class="value-cell__text">{{ row.value || $t('page.serviceMonitor.emptyValue') }}</pre>
              <ElButton
                v-if="row.value && (row.value.length > 60 || row.value.includes('\n'))"
                link
                type="primary"
                size="small"
                @click="openValue(row)"
              >
                {{ $t('page.serviceMonitor.viewFull') }}
              </ElButton>
            </div>
          </template>
        </ElTableColumn>
      </ElTable>

      <ElEmpty v-if="!keysLoading && !(keys?.keys || []).length" :description="emptyText" />
    </div>

    <!-- info 分段 -->
    <div class="block">
      <div class="block__title">{{ $t('page.serviceMonitor.redisSections') }}</div>
      <ElCollapse v-model="activeSections">
        <ElCollapseItem
          v-for="(section, name) in detail?.sections || {}"
          :key="name"
          :name="name"
          :title="`${name} · ${Object.keys(section).length}`"
        >
          <ElDescriptions :column="2" border size="small">
            <ElDescriptionsItem
              v-for="(value, key) in section"
              :key="key"
              :label="String(key)"
            >
              <span class="section-value">{{ value }}</span>
            </ElDescriptionsItem>
          </ElDescriptions>
        </ElCollapseItem>
      </ElCollapse>
    </div>

    <ElDialog v-model="valueVisible" :title="currentKey" width="720px" append-to-body>
      <pre class="dialog-value">{{ currentValue }}</pre>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { ElMessage } from 'element-plus'
  import {
    fetchMonitorOverview,
    fetchMonitorRedis,
    fetchMonitorRedisKeys,
    type MonitorRedisDetail,
    type MonitorRedisKey,
    type MonitorRedisKeys,
    type MonitorRedisSummary
  } from '@/api/monitor'
  import { fmtInt, fmtMs, fmtPercent } from '../helpers'

  defineOptions({ name: 'MonitorRedisPanel' })

  const { t } = useI18n()

  const summary = ref<MonitorRedisSummary>()
  const detail = ref<MonitorRedisDetail>()
  const keys = ref<MonitorRedisKeys>()
  const keysLoading = ref(false)
  const pattern = ref('*')
  const limit = ref(200)
  const activeSections = ref<string[]>(['memory', 'stats'])
  const valueVisible = ref(false)
  const currentKey = ref('')
  const currentValue = ref('')

  const emptyText = computed(() =>
    keys.value?.error ? keys.value.error : t('page.serviceMonitor.noKeys')
  )

  const loadDetail = async () => {
    try {
      const [redisDetail, overview] = await Promise.all([fetchMonitorRedis(), fetchMonitorOverview()])
      detail.value = redisDetail
      summary.value = overview.redis
    } catch {
      // 拦截器已提示
    }
  }

  const loadKeys = async () => {
    keysLoading.value = true
    try {
      keys.value = await fetchMonitorRedisKeys(pattern.value.trim() || '*', limit.value)
    } catch {
      // 拦截器已提示
    } finally {
      keysLoading.value = false
    }
  }

  const typeTag = (type: string) => {
    const map: Record<string, 'primary' | 'success' | 'warning' | 'info' | 'danger'> = {
      string: 'primary',
      hash: 'success',
      list: 'warning',
      set: 'info',
      zset: 'danger'
    }
    return map[type] || 'info'
  }

  const ttlText = (ttl?: number) => {
    if (ttl === null || ttl === undefined) return '-'
    if (ttl === -1) return t('page.serviceMonitor.neverExpire')
    if (ttl === -2) return t('page.serviceMonitor.notExist')
    if (ttl >= 86400) return `${(ttl / 86400).toFixed(1)} d`
    if (ttl >= 3600) return `${(ttl / 3600).toFixed(1)} h`
    if (ttl >= 60) return `${Math.floor(ttl / 60)} m ${ttl % 60} s`
    return `${ttl} s`
  }

  const openValue = (row: MonitorRedisKey) => {
    currentKey.value = row.key
    currentValue.value = row.value
    valueVisible.value = true
  }

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      ElMessage.success(t('page.serviceMonitor.copied'))
    } catch {
      ElMessage.warning(t('page.serviceMonitor.copyFailed'))
    }
  }

  onMounted(() => {
    loadDetail()
    loadKeys()
  })
</script>

<style lang="scss" scoped>
  .redis-panel {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .redis-cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 12px;
  }

  .mini-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 12px 14px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 8px;
    background: var(--el-fill-color-blank);

    &__label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__value {
      font-size: 18px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: 10px;

    &__head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    &__title {
      display: flex;
      align-items: baseline;
      gap: 8px;
      font-size: 14px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    &__hint {
      font-size: 12px;
      font-weight: 400;
      color: var(--el-text-color-secondary);
    }

    &__actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }

  .key-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    font-size: 12px;
    color: var(--el-text-color-secondary);

    &__warn {
      color: var(--el-color-warning);
    }
  }

  .key-cell {
    display: flex;
    align-items: center;
    gap: 6px;

    &__text {
      max-width: 320px;
      font-family: var(--el-font-family-mono, Menlo, Consolas, monospace);
    }
  }

  .value-cell {
    display: flex;
    align-items: flex-start;
    gap: 8px;

    &__text {
      flex: 1;
      margin: 0;
      max-height: 58px;
      overflow: hidden;
      font-size: 12px;
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-all;
      color: var(--el-text-color-regular);
    }
  }

  .section-value {
    font-family: var(--el-font-family-mono, Menlo, Consolas, monospace);
    word-break: break-all;
  }

  .dialog-value {
    margin: 0;
    max-height: 60vh;
    overflow: auto;
    padding: 12px;
    border-radius: 8px;
    background: var(--el-fill-color-light);
    font-size: 12px;
    line-height: 1.6;
    white-space: pre-wrap;
    word-break: break-all;
  }
</style>
