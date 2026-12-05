<template>
  <ElDialog
    v-model="dialogVisible"
    :title="
      isEdit ? $t('page.compassBatchDialog.titleEdit') : $t('page.compassBatchDialog.titleCreate')
    "
    width="820px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <ElAlert
      type="info"
      :closable="false"
      class="mb-4"
      :title="$t('page.compassBatchDialog.alert')"
    />

    <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.name')" prop="name">
            <ElInput
              v-model="form.name"
              :placeholder="$t('page.compassBatchDialog.namePlaceholder')"
              clearable
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.monitorStartDate')" prop="startDate">
            <ElDatePicker
              v-model="form.startDate"
              type="date"
              value-format="YYYY-MM-DD"
              :placeholder="$t('page.compassBatchDialog.startDatePlaceholder')"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElFormItem :label="$t('page.compassBatchDialog.monitoredStyles')" prop="osns">
        <div class="style-selector">
          <ElButton
            :loading="selectionLoading"
            :disabled="selectionLoading"
            @click="pickerVisible = true"
          >
            {{ $t('page.compassBatchDialog.selectStyles') }}
          </ElButton>
          <span class="style-count">
            {{
              $t('page.compassBatchDialog.selectedCount', {
                styleCount: form.osns.length,
                msnCount: selectedMsnCount
              })
            }}
          </span>
          <ElButton v-if="form.osns.length" link type="danger" @click="clearStyles">
            {{ $t('page.compassBatchDialog.clear') }}
          </ElButton>
        </div>
        <div v-if="selectedStyles.length" class="style-tags">
          <ElTag
            v-for="s in visibleSelectedStyles"
            :key="s.osn"
            size="small"
            closable
            class="style-tag"
            :title="tagTitle(s)"
            @close="removeStyle(s.osn)"
          >
            {{ tagLabel(s) }}
          </ElTag>
          <ElTag v-if="selectedStyles.length > MAX_VISIBLE_STYLES" type="info" size="small">
            +{{ selectedStyles.length - MAX_VISIBLE_STYLES }}
          </ElTag>
        </div>
        <div v-else class="style-empty">{{ $t('page.compassBatchDialog.stylesEmpty') }}</div>
      </ElFormItem>

      <ElDivider content-position="left">{{
        $t('page.compassBatchDialog.exposureSection')
      }}</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.highExposureRatio')">
            <ElInputNumber
              v-model="form.highExposureRatio"
              :min="0"
              :step="0.1"
              :precision="2"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.lowExposureRatio')">
            <ElInputNumber
              v-model="form.lowExposureRatio"
              :min="0"
              :step="0.1"
              :precision="2"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.highExposureActual')">
            <ElInputNumber
              v-model="form.highExposureActual"
              :min="0"
              :step="100"
              :precision="0"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.lowExposureActual')">
            <ElInputNumber
              v-model="form.lowExposureActual"
              :min="0"
              :step="10"
              :precision="0"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider content-position="left">{{
        $t('page.compassBatchDialog.clickSection')
      }}</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.highClickRate')">
            <ElInputNumber
              v-model="form.highClickRate"
              :min="0"
              :max="100"
              :step="0.5"
              :precision="2"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.lowClickRate')">
            <ElInputNumber
              v-model="form.lowClickRate"
              :min="0"
              :max="100"
              :step="0.5"
              :precision="2"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider content-position="left">{{
        $t('page.compassBatchDialog.favCartSection')
      }}</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.highFavCartRatio')">
            <ElInputNumber
              v-model="form.highFavCartRatio"
              :min="0"
              :step="0.1"
              :precision="2"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.lowFavCartRatio')">
            <ElInputNumber
              v-model="form.lowFavCartRatio"
              :min="0"
              :step="0.1"
              :precision="2"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.highFavCartActual')">
            <ElInputNumber
              v-model="form.highFavCartActual"
              :min="0"
              :step="1"
              :precision="0"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="$t('page.compassBatchDialog.lowFavCartActual')">
            <ElInputNumber
              v-model="form.lowFavCartActual"
              :min="0"
              :step="1"
              :precision="0"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider content-position="left">{{
        $t('page.compassBatchDialog.salesSection')
      }}</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="8">
          <ElFormItem :label="$t('page.compassBatchDialog.hotDailySales')">
            <ElInputNumber
              v-model="form.hotDailySales"
              :min="0"
              :step="0.5"
              :precision="2"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem :label="$t('page.compassBatchDialog.warmDailySales')">
            <ElInputNumber
              v-model="form.warmDailySales"
              :min="0"
              :step="0.5"
              :precision="2"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem :label="$t('page.compassBatchDialog.slowDailySales')">
            <ElInputNumber
              v-model="form.slowDailySales"
              :min="0"
              :step="0.1"
              :precision="2"
              :value-on-clear="0"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>

    <StylePickerDialog
      v-model:visible="pickerVisible"
      :selected="selectedStyles"
      @confirm="onStylesPicked"
    />

    <template #footer>
      <ElButton @click="dialogVisible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="saving" @click="submit">
        {{ submitText }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElDialog,
    ElAlert,
    ElButton,
    ElForm,
    ElFormItem,
    ElInput,
    ElInputNumber,
    ElDatePicker,
    ElDivider,
    ElRow,
    ElCol,
    ElTag,
    ElMessage,
    type FormInstance,
    type FormRules
  } from 'element-plus'
  import {
    createMonitorBatch,
    updateMonitorBatch,
    getMonitorSelection,
    type MonitorBatch,
    type MonitorBatchPayload,
    type MonitorStyleOption
  } from '@/api/compass-monitor'
  import StylePickerDialog from './style-picker-dialog.vue'
  import { useI18n } from 'vue-i18n'

  const { t } = useI18n()

  const MAX_VISIBLE_STYLES = 12

  const props = defineProps<{
    batch?: MonitorBatch | null
  }>()

  const emit = defineEmits<{
    (e: 'saved'): void
  }>()

  const dialogVisible = defineModel<boolean>('visible', { default: false })

  interface BatchForm extends Omit<MonitorBatchPayload, 'osns'> {
    osns: string[]
  }

  const today = () => {
    const d = new Date()
    const m = `${d.getMonth() + 1}`.padStart(2, '0')
    const day = `${d.getDate()}`.padStart(2, '0')
    return `${d.getFullYear()}-${m}-${day}`
  }

  const defaultForm = (): BatchForm => ({
    name: '',
    startDate: today(),
    osns: [],
    highExposureRatio: 2,
    lowExposureRatio: 0.5,
    lowExposureActual: 100,
    highExposureActual: 1000,
    highClickRate: 7,
    lowClickRate: 3.5,
    highFavCartRatio: 2.5,
    lowFavCartRatio: 0.5,
    lowFavCartActual: 2,
    highFavCartActual: 10,
    hotDailySales: 10,
    warmDailySales: 3,
    slowDailySales: 0.1
  })

  const formRef = ref<FormInstance>()
  const saving = ref(false)
  const selectionLoading = ref(false)
  const form = ref<BatchForm>(defaultForm())
  const selectedStyles = ref<MonitorStyleOption[]>([])
  const pickerVisible = ref(false)

  const isEdit = computed(() => Boolean(props.batch?.id))
  const submitText = computed(() => {
    if (!isEdit.value) return t('page.compassBatchDialog.submitCreate')
    return props.batch?.status === 'STOPPED'
      ? t('page.compassBatchDialog.submitSave')
      : t('page.compassBatchDialog.submitRecalc')
  })
  const visibleSelectedStyles = computed(() => selectedStyles.value.slice(0, MAX_VISIBLE_STYLES))
  const selectedMsnCount = computed(() =>
    selectedStyles.value.reduce((sum, s) => sum + (s.msnCount || 0), 0)
  )

  const tagLabel = (s: MonitorStyleOption) => s.displayCodes?.[0] || s.msn || s.osn
  const tagTitle = (s: MonitorStyleOption) => {
    const parts = [s.styleName || s.osn, t('page.compassBatchDialog.tagStyleNo', { osn: s.osn })]
    if (s.displayCodes?.length) {
      parts.push(t('page.compassBatchDialog.tagMsn', { msn: s.displayCodes.join('、') }))
    } else if (s.msn) {
      parts.push(
        s.msnCount > 1
          ? t('page.compassBatchDialog.tagMsnMultiple', { msn: s.msn, count: s.msnCount })
          : t('page.compassBatchDialog.tagMsn', { msn: s.msn })
      )
    }
    return parts.join('｜')
  }

  const rules: FormRules = {
    name: [{ required: true, message: t('page.compassBatchDialog.nameRequired'), trigger: 'blur' }],
    startDate: [
      { required: true, message: t('page.compassBatchDialog.startDateRequired'), trigger: 'change' }
    ],
    osns: [
      {
        required: true,
        type: 'array',
        min: 1,
        message: t('page.compassBatchDialog.stylesRequired'),
        trigger: 'change'
      }
    ]
  }

  const initForm = () => {
    const b = props.batch
    form.value = b
      ? {
          name: b.name,
          startDate: b.startDate,
          osns: [],
          highExposureRatio: b.highExposureRatio,
          lowExposureRatio: b.lowExposureRatio,
          lowExposureActual: b.lowExposureActual,
          highExposureActual: b.highExposureActual,
          highClickRate: b.highClickRate,
          lowClickRate: b.lowClickRate,
          highFavCartRatio: b.highFavCartRatio,
          lowFavCartRatio: b.lowFavCartRatio,
          lowFavCartActual: b.lowFavCartActual,
          highFavCartActual: b.highFavCartActual,
          hotDailySales: b.hotDailySales,
          warmDailySales: b.warmDailySales,
          slowDailySales: b.slowDailySales
        }
      : defaultForm()
    selectedStyles.value = []
    formRef.value?.clearValidate()
  }

  const loadSelection = async () => {
    if (!props.batch?.id) return
    selectionLoading.value = true
    try {
      const styles = await getMonitorSelection(props.batch.id)
      selectedStyles.value = styles
      form.value.osns = styles.map((s) => s.osn)
      formRef.value?.clearValidate('osns')
    } catch {
      // 拦截器已提示
    } finally {
      selectionLoading.value = false
    }
  }

  const onStylesPicked = (styles: MonitorStyleOption[]) => {
    selectedStyles.value = styles
    form.value.osns = styles.map((s) => s.osn)
    formRef.value?.clearValidate('osns')
  }

  const removeStyle = (osn: string) => {
    selectedStyles.value = selectedStyles.value.filter((s) => s.osn !== osn)
    form.value.osns = selectedStyles.value.map((s) => s.osn)
  }

  const clearStyles = () => {
    selectedStyles.value = []
    form.value.osns = []
  }

  const num = (v: number | null | undefined) => Number(v ?? 0)

  const submit = async () => {
    if (!formRef.value) return
    try {
      await formRef.value.validate()
    } catch {
      return
    }
    const payload: MonitorBatchPayload = {
      name: form.value.name.trim(),
      startDate: form.value.startDate,
      osns: [...form.value.osns],
      highExposureRatio: num(form.value.highExposureRatio),
      lowExposureRatio: num(form.value.lowExposureRatio),
      lowExposureActual: num(form.value.lowExposureActual),
      highExposureActual: num(form.value.highExposureActual),
      highClickRate: num(form.value.highClickRate),
      lowClickRate: num(form.value.lowClickRate),
      highFavCartRatio: num(form.value.highFavCartRatio),
      lowFavCartRatio: num(form.value.lowFavCartRatio),
      lowFavCartActual: num(form.value.lowFavCartActual),
      highFavCartActual: num(form.value.highFavCartActual),
      hotDailySales: num(form.value.hotDailySales),
      warmDailySales: num(form.value.warmDailySales),
      slowDailySales: num(form.value.slowDailySales)
    }
    saving.value = true
    try {
      if (props.batch?.id) {
        await updateMonitorBatch(props.batch.id, payload)
        ElMessage.success(
          props.batch.status === 'STOPPED'
            ? t('page.compassBatchDialog.configSaved')
            : t('page.compassBatchDialog.updatedRecalc')
        )
      } else {
        await createMonitorBatch(payload)
        ElMessage.success(t('page.compassBatchDialog.created'))
      }
      dialogVisible.value = false
      emit('saved')
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  watch(
    dialogVisible,
    (v) => {
      if (v) {
        initForm()
        loadSelection()
      }
    },
    { immediate: true }
  )
</script>

<style lang="scss" scoped>
  .mb-4 {
    margin-bottom: 16px;
  }

  .style-selector {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;

    .style-count {
      font-size: 13px;
      color: var(--el-color-primary);
      font-weight: 600;
    }
  }

  .style-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    width: 100%;
    max-height: 80px;
    overflow-y: auto;
    padding: 6px 8px;
    background: var(--el-fill-color-lighter);
    border-radius: var(--art-radius-sm);

    .style-tag {
      max-width: 280px;
      padding: 0 6px;
    }

    :deep(.el-tag__close) {
      margin-left: 2px;
    }
  }

  .style-empty {
    width: 100%;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
