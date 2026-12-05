<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.productList.priceImportTitle')"
    width="640px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <ElAlert
      type="info"
      :closable="false"
      :title="$t('page.productList.priceImportTip')"
      class="mb-12"
    />

    <div class="template-row">
      <span class="template-tip">{{ $t('page.productList.priceTemplateHint') }}</span>
      <ElButton link type="primary" :loading="downloading" @click="onDownloadTemplate">
        {{ $t('page.productList.downloadPriceTemplate') }}
      </ElButton>
    </div>

    <FileDropPicker
      accept=".xlsx,.xls"
      :disabled="busy"
      :file="file"
      :hint="$t('page.productList.priceSelectFile')"
      :tip="$t('page.productList.priceSelectTip')"
      :reselect-text="$t('page.productList.reselectFile')"
      @pick="onPick"
    />

    <div v-if="busy" class="importing">
      <ElIcon class="is-loading"><Loading /></ElIcon>
      {{ $t('page.productList.priceImporting') }}
    </div>

    <div v-if="errorMessage" class="result-panel is-err">
      <div class="result-title">{{ $t('page.productList.priceImportFailed') }}</div>
      <div class="error-item">{{ errorMessage }}</div>
    </div>

    <div v-if="result" class="result-panel" :class="result.success ? 'is-ok' : 'is-err'">
      <div class="result-title">{{ result.message }}</div>
      <div v-if="result.success" class="result-stats">
        <div class="stat">
          <span class="stat-label">{{ $t('page.productList.priceTotalRows') }}</span>
          <span class="stat-value">{{ result.totalRows }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">{{ $t('page.productList.priceInserted') }}</span>
          <span class="stat-value">{{ result.inserted }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">{{ $t('page.productList.priceUpdated') }}</span>
          <span class="stat-value">{{ result.updated }}</span>
        </div>
      </div>
      <div v-if="result.errors?.length" class="error-list">
        <div class="error-title">
          {{ $t('page.productList.priceErrorRows', { count: result.errors.length }) }}
        </div>
        <div v-for="(err, i) in result.errors" :key="i" class="error-item">{{ err }}</div>
      </div>
    </div>

    <template #footer>
      <ElButton @click="close">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="busy" :disabled="!file" @click="doImport">
        {{ $t('page.productList.priceStartImport') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElAlert, ElButton, ElDialog, ElIcon, ElMessage } from 'element-plus'
  import { Loading } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import FileDropPicker from './file-drop-picker.vue'
  import {
    downloadMsnPriceTemplate,
    importMsnPrice,
    type ProductPriceImportResult
  } from '@/api/product'

  const { t } = useI18n()

  const props = defineProps<{ modelValue: boolean }>()
  const emit = defineEmits<{
    (e: 'update:modelValue', v: boolean): void
    (e: 'imported'): void
  }>()

  const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v)
  })

  const file = ref<File | null>(null)
  const busy = ref(false)
  const downloading = ref(false)
  const result = ref<ProductPriceImportResult | null>(null)
  const errorMessage = ref('')

  const reset = () => {
    file.value = null
    busy.value = false
    result.value = null
    errorMessage.value = ''
  }

  watch(
    () => props.modelValue,
    (open) => {
      if (open) reset()
    }
  )

  const onPick = (picked: File) => {
    file.value = picked
    result.value = null
    errorMessage.value = ''
  }

  const onDownloadTemplate = async () => {
    if (downloading.value) return
    downloading.value = true
    try {
      const blob = await downloadMsnPriceTemplate()
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      saveAs(blob, t('page.productList.priceTemplateFileName'))
      ElMessage.success(t('page.productList.priceTemplateDownloaded'))
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productList.priceTemplateFailed'))
    } finally {
      downloading.value = false
    }
  }

  const doImport = async () => {
    if (!file.value || busy.value) return
    busy.value = true
    result.value = null
    errorMessage.value = ''
    try {
      const res = await importMsnPrice(file.value)
      result.value = res
      if (res.success) {
        ElMessage.success(res.message)
        emit('imported')
      } else {
        ElMessage.warning(res.message)
      }
    } catch (e: any) {
      errorMessage.value = e?.message || t('page.productList.priceImportFailed')
      ElMessage.error(errorMessage.value)
    } finally {
      busy.value = false
    }
  }

  const close = () => {
    visible.value = false
  }
</script>

<style lang="scss" scoped>
  .mb-12 {
    margin-bottom: 12px;
  }

  .template-row {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 12px;
    font-size: 13px;
    color: var(--el-text-color-regular);
  }

  .template-tip {
    color: var(--el-text-color-secondary);
  }

  .importing {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 12px;
    font-size: 13px;
    color: var(--el-color-primary);
  }

  .result-panel {
    margin-top: 16px;
    padding: 12px 16px;
    border-radius: var(--art-radius-sm);

    &.is-ok {
      background: var(--el-color-success-light-9);
    }

    &.is-err {
      background: var(--el-color-danger-light-9);
    }
  }

  .result-title {
    font-weight: 600;
    margin-bottom: 8px;
  }

  .result-stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .stat-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .stat-value {
    font-size: 20px;
    font-weight: 600;
  }

  .error-list {
    margin-top: 10px;
    max-height: 200px;
    overflow-y: auto;
  }

  .error-title {
    font-weight: 600;
    margin-bottom: 4px;
  }

  .error-item {
    font-size: 12px;
    color: var(--el-color-danger);
    line-height: 1.6;
  }
</style>
