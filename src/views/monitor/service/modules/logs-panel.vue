<template>
  <div class="logs-panel">
    <div class="log-toolbar">
      <ElSelect v-model="file" clearable :placeholder="$t('page.serviceMonitor.logFile')" style="width: 260px" @change="load">
        <ElOption v-for="item in detail?.files || []" :key="item.name" :label="item.name" :value="item.name">
          <span>{{ item.name }}</span>
          <span class="log-option__size">{{ fmtBytes(item.size) }}</span>
        </ElOption>
      </ElSelect>
      <ElSelect v-model="level" clearable :placeholder="$t('page.serviceMonitor.logLevel')" style="width: 130px" @change="load">
        <ElOption label="ERROR" value="ERROR" />
        <ElOption label="WARN" value="WARN" />
        <ElOption label="INFO" value="INFO" />
        <ElOption label="DEBUG" value="DEBUG" />
      </ElSelect>
      <ElInput
        v-model="keyword"
        clearable
        :placeholder="$t('page.serviceMonitor.logKeyword')"
        style="width: 240px"
        @keyup.enter="load"
      />
      <ElSelect v-model="lines" style="width: 120px" @change="load">
        <ElOption :label="`200 ${$t('page.serviceMonitor.lines')}`" :value="200" />
        <ElOption :label="`500 ${$t('page.serviceMonitor.lines')}`" :value="500" />
        <ElOption :label="`1000 ${$t('page.serviceMonitor.lines')}`" :value="1000" />
      </ElSelect>
      <ElButton type="primary" :loading="loading" @click="load">
        {{ $t('page.serviceMonitor.query') }}
      </ElButton>
      <ElButton :disabled="!file && !detail?.file" :loading="downloading" @click="download">
        {{ $t('page.serviceMonitor.download') }}
      </ElButton>
      <span class="log-meta">
        {{ $t('page.serviceMonitor.logMeta', { matched: detail?.matched ?? 0, lines: detail?.lines?.length ?? 0 }) }}
        <template v-if="detail?.truncated">· {{ $t('page.serviceMonitor.logTruncated') }}</template>
      </span>
    </div>

    <ElAlert
      v-if="detail?.error"
      type="error"
      :closable="false"
      :title="detail.error"
    />

    <pre ref="viewerRef" v-loading="loading" class="log-view">{{ (detail?.lines || []).join('\n') || $t('page.serviceMonitor.logEmpty') }}</pre>
  </div>
</template>

<script setup lang="ts">
  import { nextTick, onMounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { ElMessage } from 'element-plus'
  import {
    downloadMonitorLog,
    fetchMonitorLogs,
    type MonitorLogPage
  } from '@/api/monitor'
  import { fmtBytes } from '../helpers'

  defineOptions({ name: 'MonitorLogsPanel' })

  const { t } = useI18n()

  const detail = ref<MonitorLogPage>()
  const file = ref('')
  const level = ref('')
  const keyword = ref('')
  const lines = ref(500)
  const loading = ref(false)
  const downloading = ref(false)
  const viewerRef = ref<HTMLElement>()

  /** 日志最新内容在末尾，加载完成后自动滚到最底部 */
  const scrollToBottom = async () => {
    await nextTick()
    const el = viewerRef.value
    if (el) el.scrollTop = el.scrollHeight
  }

  const load = async () => {
    loading.value = true
    try {
      detail.value = await fetchMonitorLogs({
        file: file.value || undefined,
        level: level.value || undefined,
        keyword: keyword.value.trim() || undefined,
        lines: lines.value
      })
      if (!file.value && detail.value?.file) file.value = detail.value.file
      scrollToBottom()
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const download = async () => {
    const target = file.value || detail.value?.file
    if (!target) return
    downloading.value = true
    try {
      const blob = await downloadMonitorLog(target)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = target.split('/').pop() || 'service.log'
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      ElMessage.error(t('page.serviceMonitor.downloadFailed'))
    } finally {
      downloading.value = false
    }
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .logs-panel {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .log-toolbar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .log-meta {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .log-option__size {
    float: right;
    margin-left: 12px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .log-view {
    margin: 0;
    padding: 12px 14px;
    min-height: 420px;
    max-height: 560px;
    overflow: auto;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 8px;
    background: #1e1e1e;
    color: #d4d4d4;
    font-size: 12px;
    line-height: 1.6;
    white-space: pre-wrap;
    word-break: break-all;
  }
</style>
