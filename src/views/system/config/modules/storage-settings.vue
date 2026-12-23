<!-- 文件存储配置 -->
<template>
  <div v-loading="loading">
    <ElTabs v-model="activeTab">
      <ElTabPane :label="$t('page.cfgStorage.tabGeneral')" name="general">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgStorage.storageProvider')">
            <ElSelect v-model="form['storage.provider']" style="width: 200px">
              <ElOption
                v-for="p in providerOptions"
                :key="p.value"
                :label="p.label"
                :value="p.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.tempDir')">
            <ElInput
              v-model="form['storage.temp.dir']"
              :placeholder="$t('page.cfgStorage.tempDirPlaceholder')"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgStorage.tabLocal')" name="local">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgStorage.localBasePath')">
            <ElInput
              v-model="form['storage.local.base-path']"
              :placeholder="$t('page.cfgStorage.localBasePathPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.urlPrefix')">
            <ElInput
              v-model="form['storage.local.url-prefix']"
              :placeholder="$t('page.cfgStorage.urlPrefixPlaceholder')"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgStorage.tabAliyun')" name="aliyun">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgStorage.endpoint')">
            <ElInput
              v-model="form['storage.aliyun.endpoint']"
              :placeholder="$t('page.cfgStorage.endpointPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.accessKeyId')">
            <ElInput
              v-model="form['storage.aliyun.access-key-id']"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.accessKeySecret')">
            <ElInput
              v-model="form['storage.aliyun.access-key-secret']"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.bucketName')">
            <ElInput
              v-model="form['storage.aliyun.bucket-name']"
              :placeholder="$t('page.cfgStorage.bucketPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.urlPrefixCdn')">
            <ElInput
              v-model="form['storage.aliyun.url-prefix']"
              :placeholder="$t('page.cfgStorage.urlPrefixCdnPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.keyPrefix')">
            <div class="field-block">
              <ElInput
                v-model="form['storage.aliyun.key-prefix']"
                :placeholder="$t('page.cfgStorage.keyPrefixPlaceholder')"
              />
              <div class="field-tip">{{ $t('page.cfgStorage.keyPrefixTip') }}</div>
            </div>
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgStorage.tabTencent')" name="tencent">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem label="SecretId">
            <ElInput v-model="form['storage.tencent.secret-id']" :placeholder="secretPlaceholder" />
          </ElFormItem>
          <ElFormItem label="SecretKey">
            <ElInput
              v-model="form['storage.tencent.secret-key']"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.region')">
            <ElInput
              v-model="form['storage.tencent.region']"
              :placeholder="$t('page.cfgStorage.regionPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.bucketName')">
            <ElInput
              v-model="form['storage.tencent.bucket-name']"
              :placeholder="$t('page.cfgStorage.tencentBucketPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.urlPrefixCdn')">
            <ElInput
              v-model="form['storage.tencent.url-prefix']"
              :placeholder="$t('page.cfgStorage.urlPrefixCdnPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.keyPrefix')">
            <div class="field-block">
              <ElInput
                v-model="form['storage.tencent.key-prefix']"
                :placeholder="$t('page.cfgStorage.keyPrefixPlaceholder')"
              />
              <div class="field-tip">{{ $t('page.cfgStorage.keyPrefixTip') }}</div>
            </div>
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgStorage.tabMigration')" name="migration">
        <ElAlert type="info" :closable="false" show-icon class="migration-tip">
          <template #title>
            {{ $t('page.cfgStorage.migrationTipTitle') }}
          </template>
          <div>
            {{ $t('page.cfgStorage.migrationTipDesc') }}
          </div>
        </ElAlert>

        <ElForm
          :model="migrationForm"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgStorage.sourceProvider')">
            <ElSelect v-model="migrationForm.sourceProvider" style="width: 220px">
              <ElOption :label="$t('page.cfgStorage.autoDetect')" value="auto" />
              <ElOption
                v-for="p in providerOptions"
                :key="p.value"
                :label="p.label"
                :value="p.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.targetProvider')">
            <div class="migration-target">
              <ElSelect v-model="migrationForm.targetProvider" style="width: 220px">
                <ElOption
                  v-for="p in providerOptions"
                  :key="p.value"
                  :label="
                    p.value === currentProvider
                      ? `${p.label}${$t('page.cfgStorage.currentSuffix')}`
                      : p.label
                  "
                  :value="p.value"
                />
              </ElSelect>
              <span class="migration-hint">{{ $t('page.cfgStorage.targetHint') }}</span>
            </div>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgStorage.migrationOptions')">
            <div class="migration-options">
              <ElCheckbox v-model="migrationForm.switchProvider" disabled>
                {{ $t('page.cfgStorage.autoSwitch') }}
              </ElCheckbox>
              <ElCheckbox v-model="migrationForm.deleteSource">
                {{ $t('page.cfgStorage.deleteSource') }}
              </ElCheckbox>
            </div>
          </ElFormItem>
        </ElForm>

        <div class="footer">
          <ElButton size="small" :loading="previewing" :disabled="running" @click="doPreview">
            {{ $t('page.cfgStorage.scanPreview') }}
          </ElButton>
          <ElButton
            v-if="canWrite"
            type="primary"
            size="small"
            :loading="starting"
            :disabled="running"
            @click="doStart"
          >
            {{ $t('page.cfgStorage.startMigration') }}
          </ElButton>
          <ElButton
            v-if="canCancelMigration && running"
            type="danger"
            plain
            size="small"
            :loading="cancelling || job?.cancelling === true"
            :disabled="job?.cancelling === true"
            @click="doCancel"
          >
            {{ $t('page.cfgStorage.stopMigration') }}
          </ElButton>
        </div>

        <div v-if="preview" class="migration-preview">
          <ElDescriptions :column="3" border size="small">
            <ElDescriptionsItem :label="$t('page.cfgStorage.targetLabel')">
              {{ preview.targetLabel }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.cfgStorage.totalFiles')">
              {{ preview.totalFiles }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.cfgStorage.totalRefs')">
              {{ preview.totalRefs }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.cfgStorage.alreadyTarget')">
              {{ preview.alreadyTarget }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.cfgStorage.externalRefs')">
              {{ preview.externalRefs }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.cfgStorage.currentStorage')">
              {{ currentProviderLabel }}
            </ElDescriptionsItem>
          </ElDescriptions>

          <ElTable
            v-if="preview.sources.length"
            :data="preview.sources"
            size="small"
            class="source-table"
          >
            <ElTableColumn prop="label" :label="$t('page.cfgStorage.sourceLabel')" />
            <ElTableColumn prop="files" :label="$t('page.cfgStorage.fileCount')" width="120" />
            <ElTableColumn prop="refs" :label="$t('page.cfgStorage.refCount')" width="120" />
          </ElTable>
        </div>

        <div v-if="job" class="migration-status">
          <ElProgress
            :percentage="job.percent"
            :stroke-width="12"
            :status="
              job.status === 'FAILED'
                ? 'exception'
                : job.status === 'CANCELLED'
                  ? 'warning'
                  : undefined
            "
          />
          <div class="status-line">
            <span>{{ job.message }}</span>
            <ElTag :type="jobTagType" size="small">{{ jobTagText }}</ElTag>
          </div>
          <div class="status-meta">
            {{
              $t('page.cfgStorage.jobProgress', {
                processed: job.processed,
                total: job.total,
                migrated: job.migrated,
                skipped: job.skipped,
                failed: job.failed
              })
            }}
            <span v-if="job.switched"> · {{ $t('page.cfgStorage.switched') }}</span>
          </div>
          <ElAlert
            v-if="job.errors.length"
            type="warning"
            :closable="false"
            class="migration-errors"
          >
            <template #title>
              {{ $t('page.cfgStorage.errorDetails', { count: job.errors.length }) }}
            </template>
            <ul>
              <li v-for="(err, idx) in job.errors" :key="idx">{{ err }}</li>
            </ul>
          </ElAlert>
        </div>
      </ElTabPane>
    </ElTabs>

    <div v-if="canWrite && activeTab !== 'migration'" class="footer">
      <ElButton type="primary" size="small" :loading="saving" @click="save">
        {{ $t('page.cfgStorage.saveConfig') }}
      </ElButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElCheckbox,
    ElDescriptions,
    ElDescriptionsItem,
    ElForm,
    ElFormItem,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElProgress,
    ElSelect,
    ElTabPane,
    ElTabs,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { batchUpdateConfig, fetchConfigList, updateConfig } from '@/api/config'
  import {
    cancelStorageMigration,
    getLatestStorageMigration,
    getStorageMigrationStatus,
    previewStorageMigration,
    startStorageMigration,
    type StorageMigrationPreview,
    type StorageMigrationStatus
  } from '@/api/storage'

  defineOptions({ name: 'StorageSettings' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )
  const canCancelMigration = inject(
    'systemConfigCanCancelStorageMigration',
    computed(() => false)
  )

  const PREFIX = 'storage.'
  const SENSITIVE_KEYS = [
    'storage.aliyun.access-key-id',
    'storage.aliyun.access-key-secret',
    'storage.tencent.secret-id',
    'storage.tencent.secret-key'
  ]

  const activeTab = ref('general')
  const loading = ref(false)
  const saving = ref(false)
  const form = ref<Record<string, string>>({})
  const original = ref<Record<string, string>>({})
  const secretPlaceholder = computed(() => t('page.cfgStorage.secretPlaceholder'))

  const providerOptions = computed(() => [
    { label: t('page.cfgStorage.providerLocal'), value: 'local' },
    { label: t('page.cfgStorage.providerAliyun'), value: 'aliyun' },
    { label: t('page.cfgStorage.providerTencent'), value: 'tencent' }
  ])

  const currentProvider = computed(() => form.value['storage.provider'] || 'local')
  const currentProviderLabel = computed(
    () =>
      providerOptions.value.find((p) => p.value === currentProvider.value)?.label ||
      currentProvider.value
  )

  const migrationForm = reactive({
    sourceProvider: 'auto',
    targetProvider: 'local',
    switchProvider: false,
    deleteSource: false
  })
  const preview = ref<StorageMigrationPreview | null>(null)
  const job = ref<StorageMigrationStatus | null>(null)
  const previewing = ref(false)
  const starting = ref(false)
  const cancelling = ref(false)
  const running = computed(() => job.value?.status === 'RUNNING')
  const jobTagType = computed<'success' | 'warning' | 'danger' | 'info'>(() => {
    if (job.value?.status === 'RUNNING') return 'warning'
    if (job.value?.status === 'FAILED') return 'danger'
    if (job.value?.status === 'CANCELLED') return 'info'
    return 'success'
  })
  const jobTagText = computed(() => {
    if (job.value?.status === 'RUNNING') {
      return job.value.cancelling
        ? t('page.cfgStorage.jobCancelling')
        : t('page.cfgStorage.jobRunning')
    }
    if (job.value?.status === 'FAILED') return t('page.cfgStorage.jobFailed')
    if (job.value?.status === 'CANCELLED') return t('page.cfgStorage.jobCancelled')
    return t('page.cfgStorage.jobCompleted')
  })

  let pollTimer: number | undefined
  let migrationInitialized = false

  const stopPolling = () => {
    if (pollTimer) {
      window.clearInterval(pollTimer)
      pollTimer = undefined
    }
  }

  const handleFinishedJob = async (status: StorageMigrationStatus) => {
    stopPolling()
    cancelling.value = false
    await load()
    if (status.status === 'COMPLETED') ElMessage.success(status.message)
    else if (status.status === 'CANCELLED') ElMessage.warning(status.message)
    else ElMessage.error(status.message)
  }

  const startPolling = (id: string) => {
    stopPolling()
    pollTimer = window.setInterval(async () => {
      try {
        const status = await getStorageMigrationStatus(id)
        job.value = status
        if (status.status !== 'RUNNING') {
          await handleFinishedJob(status)
        }
      } catch {
        stopPolling()
        cancelling.value = false
      }
    }, 1200)
  }

  const migrationPayload = () => ({
    sourceProvider: migrationForm.sourceProvider === 'auto' ? null : migrationForm.sourceProvider,
    targetProvider: migrationForm.targetProvider || null,
    deleteSource: migrationForm.deleteSource,
    switchProvider: migrationForm.switchProvider
  })

  const load = async () => {
    loading.value = true
    try {
      const list = await fetchConfigList()
      const items = list.filter((i) => i.configKey.startsWith(PREFIX))
      const values: Record<string, string> = {}
      for (const item of items) values[item.configKey] = item.configValue ?? ''
      form.value = { ...values }
      original.value = { ...values }

      if (!migrationInitialized) {
        migrationForm.targetProvider = currentProvider.value
        migrationInitialized = true
      }
      migrationForm.switchProvider = migrationForm.targetProvider !== currentProvider.value
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const save = async () => {
    saving.value = true
    try {
      const updates: { configKey: string; configValue: string }[] = []
      for (const [key, value] of Object.entries(form.value)) {
        const oldVal = original.value[key] ?? ''
        if (value === oldVal) continue
        if (SENSITIVE_KEYS.includes(key)) {
          if (value.includes('****')) continue
        }
        updates.push({ configKey: key, configValue: value })
      }
      if (updates.length === 0) {
        ElMessage.info(t('page.cfgStorage.noChanges'))
        return
      }
      if (updates.length === 1) await updateConfig(updates[0])
      else await batchUpdateConfig(updates)
      ElMessage.success(t('page.cfgStorage.saved'))
      await load()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  const doPreview = async () => {
    previewing.value = true
    try {
      preview.value = await previewStorageMigration(migrationPayload())
      if (preview.value.totalFiles === 0) ElMessage.info(t('page.cfgStorage.noFiles'))
      else ElMessage.success(t('page.cfgStorage.foundFiles', { count: preview.value.totalFiles }))
    } catch {
      // 拦截器已提示
    } finally {
      previewing.value = false
    }
  }

  const doStart = async () => {
    if (running.value) return
    const targetChanged = migrationForm.targetProvider !== currentProvider.value
    const previewText = preview.value
      ? t('page.cfgStorage.previewText', { count: preview.value.totalFiles })
      : ''
    const switchText = targetChanged
      ? t('page.cfgStorage.switchText', {
          label: providerOptions.value.find((p) => p.value === migrationForm.targetProvider)?.label
        })
      : ''
    const deleteText = migrationForm.deleteSource ? t('page.cfgStorage.deleteText') : ''
    try {
      await ElMessageBox.confirm(
        `${previewText}${switchText}${deleteText}${t('page.cfgStorage.confirmSuffix')}`,
        t('page.cfgStorage.startTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.cfgStorage.startMigration'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    starting.value = true
    try {
      const created = await startStorageMigration(migrationPayload())
      job.value = created
      startPolling(created.id)
      ElMessage.success(t('page.cfgStorage.migrationStarted'))
    } catch {
      // 拦截器已提示
    } finally {
      starting.value = false
    }
  }

  const doCancel = async () => {
    if (!job.value || job.value.status !== 'RUNNING' || !canCancelMigration.value) return
    try {
      await ElMessageBox.confirm(
        t('page.cfgStorage.cancelConfirm'),
        t('page.cfgStorage.cancelTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.cfgStorage.stopMigration'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    cancelling.value = true
    try {
      const status = await cancelStorageMigration(job.value.id)
      job.value = status
      if (status.status === 'RUNNING') {
        startPolling(status.id)
      } else {
        await handleFinishedJob(status)
      }
    } catch {
      cancelling.value = false
      // 拦截器已提示
    }
  }

  watch(
    () => migrationForm.targetProvider,
    (value) => {
      migrationForm.switchProvider = value !== currentProvider.value
      preview.value = null
    }
  )

  watch(
    () => migrationForm.sourceProvider,
    () => {
      preview.value = null
    }
  )

  onMounted(async () => {
    await load()
    try {
      const latest = await getLatestStorageMigration()
      if (latest) {
        job.value = latest
        if (latest.status === 'RUNNING') startPolling(latest.id)
      }
    } catch {
      // 无历史任务
    }
  })

  onUnmounted(stopPolling)
</script>

<style lang="scss" scoped src="./storage-settings.scss"></style>
