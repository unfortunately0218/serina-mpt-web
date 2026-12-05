<template>
  <ElDialog
    v-model="visible"
    :title="title"
    width="1040px"
    top="6vh"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <ElForm :model="form" label-position="top" class="meta-form" inline>
      <ElFormItem :label="$t('page.ecommerceCommon.dateRange')">
        <ElDatePicker
          v-model="form.statDate"
          type="date"
          value-format="YYYY-MM-DD"
          :clearable="false"
          style="width: 180px"
        />
      </ElFormItem>
      <ElFormItem v-if="showStore" :label="$t(`page.${namespace}.storeName`)">
        <ElInput v-model="form.storeName" style="width: 260px" />
      </ElFormItem>
      <ElFormItem :label="$t('page.ecommerceCommon.allGroups')">
        <span class="metric-hint">{{ hint }}</span>
      </ElFormItem>
    </ElForm>

    <ElTabs v-model="activeTab" class="metric-tabs">
      <ElTabPane
        v-for="group in groups"
        :key="group.key"
        :label="$t(`page.${namespace}.${group.label}`)"
        :name="group.key"
      >
        <div class="metric-grid">
          <div v-for="metric in group.metrics" :key="metric.key" class="metric-item">
            <div class="metric-label">
              {{ $t(`page.${namespace}.${metric.label}`) }}
            </div>
            <div class="metric-control" :class="{ 'is-percent': metric.kind === 'percent' }">
              <ElInputNumber
                v-model="form[metric.key]"
                :precision="precisionOf(metric.kind)"
                :controls="false"
                class="metric-input"
              />
              <span v-if="metric.kind === 'percent'" class="metric-suffix">%</span>
            </div>
          </div>
        </div>
      </ElTabPane>
    </ElTabs>

    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.ecommerceCommon.cancel') }}</ElButton>
      <ElButton type="primary" :loading="saving" @click="onSubmit">
        {{ $t('page.ecommerceCommon.save') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElDatePicker,
    ElDialog,
    ElForm,
    ElFormItem,
    ElInput,
    ElInputNumber,
    ElTabPane,
    ElTabs
  } from 'element-plus'

  interface MetricDef {
    key: string
    label: string
    kind: 'int' | 'amount' | 'decimal' | 'percent' | 'score'
  }

  interface MetricGroup {
    key: string
    label: string
    metrics: MetricDef[]
  }

  const props = defineProps<{
    modelValue: boolean
    title: string
    namespace: string
    groups: MetricGroup[]
    row: Record<string, any> | null
    hint?: string
    showStore?: boolean
    saving?: boolean
  }>()

  const emit = defineEmits<{
    (e: 'update:modelValue', v: boolean): void
    (e: 'submit', data: Record<string, any>): void
  }>()

  const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v)
  })

  const form = ref<Record<string, any>>({})
  const activeTab = ref('')

  watch(
    () => props.modelValue,
    (open) => {
      if (!open) return
      form.value = { ...(props.row || {}) }
      activeTab.value = props.groups[0]?.key || ''
    }
  )

  const precisionOf = (kind: string) => {
    if (kind === 'int') return 0
    if (kind === 'amount') return 2
    return 4
  }

  const onSubmit = () => {
    emit('submit', { ...form.value })
  }
</script>

<style lang="scss" scoped>
  .meta-form {
    margin-bottom: 4px;
  }

  .metric-hint {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .metric-tabs {
    :deep(.el-tabs__header) {
      margin-bottom: 12px;
    }
  }

  .metric-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px 18px;
    max-height: 56vh;
    overflow-y: auto;
    padding-right: 8px;
  }

  .metric-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .metric-label {
    font-size: 12px;
    color: var(--el-text-color-regular);
    line-height: 1.4;
  }

  .metric-control {
    position: relative;

    &.is-percent :deep(.el-input__inner) {
      padding-right: 24px;
    }
  }

  .metric-suffix {
    position: absolute;
    top: 50%;
    right: 10px;
    transform: translateY(-50%);
    font-size: 12px;
    color: var(--el-text-color-placeholder);
    pointer-events: none;
  }

  .metric-input {
    width: 100%;

    :deep(.el-input__inner) {
      text-align: left;
    }
  }
</style>
