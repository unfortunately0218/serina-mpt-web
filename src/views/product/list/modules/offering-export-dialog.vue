<template>
  <ElDialog
    :model-value="visible"
    :title="dialogTitle"
    width="760px"
    class="offering-export-dialog"
    append-to-body
    @update:model-value="(v: boolean) => emit('update:visible', v)"
  >
    <div v-loading="loading" class="offering-export">
      <div class="offering-export__toolbar">
        <ElSelect
          v-model="activeSchemeId"
          class="offering-export__scheme"
          :placeholder="$t('page.productList.offeringSchemePlaceholder')"
          clearable
          @change="onSchemeChange"
        >
          <ElOption
            v-for="scheme in schemes"
            :key="scheme.id"
            :label="scheme.isDefault ? `${scheme.name}${t('page.productList.offeringSchemeDefaultSuffix')}` : scheme.name"
            :value="scheme.id"
          />
        </ElSelect>
        <ElButton @click="openSaveDialog">{{ $t('page.productList.offeringSaveScheme') }}</ElButton>
        <ElButton v-if="activeScheme" :disabled="!dirty" @click="updateCurrentScheme">
          {{ $t('page.productList.offeringUpdateScheme') }}
        </ElButton>
        <ElButton v-if="activeScheme && !activeScheme.isDefault" @click="setCurrentAsDefault">
          {{ $t('page.productList.offeringSetDefault') }}
        </ElButton>
        <ElButton v-if="activeScheme" type="danger" plain @click="removeCurrentScheme">
          {{ $t('page.productList.offeringDeleteScheme') }}
        </ElButton>
      </div>

      <div class="offering-export__summary">
        {{ $t('page.productList.offeringSelectedSummary', { selected: fields.length, total: allFields.length }) }}
      </div>

      <div class="offering-export__groups">
        <div v-for="group in groups" :key="group.key" class="offering-export__group">
          <div class="offering-export__group-head">
            <span class="offering-export__group-title">{{ group.label }}</span>
            <ElCheckbox
              :model-value="groupChecked(group)"
              :indeterminate="groupIndeterminate(group)"
              @change="toggleGroup(group)"
            >
              {{ $t('page.productList.offeringSelectAll') }}
            </ElCheckbox>
          </div>
          <ElCheckboxGroup v-model="fields" class="offering-export__items">
            <ElCheckbox v-for="field in group.fields" :key="field.key" :value="field.key">
              {{ field.title }}
            </ElCheckbox>
          </ElCheckboxGroup>
        </div>
      </div>
    </div>

    <template #footer>
      <span class="offering-export__count">
        {{ $t('page.productList.offeringExportCount', { count }) }}
      </span>
      <ElButton @click="emit('update:visible', false)">
        {{ $t('page.common.cancel') }}
      </ElButton>
      <ElButton type="primary" :disabled="fields.length === 0" @click="confirm">
        {{ $t('page.productList.offeringExportConfirm') }}
      </ElButton>
    </template>
  </ElDialog>

  <ElDialog
    v-model="saveVisible"
    :title="$t('page.productList.offeringSaveSchemeTitle')"
    width="420px"
    append-to-body
  >
    <ElInput
      v-model="saveName"
      :placeholder="$t('page.productList.offeringSchemeNamePlaceholder')"
      maxlength="30"
      show-word-limit
    />
    <ElCheckbox v-model="saveAsDefault" class="offering-export__default-check">
      {{ $t('page.productList.offeringSaveAsDefault') }}
    </ElCheckbox>
    <template #footer>
      <ElButton @click="saveVisible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="saving" @click="saveNewScheme">
        {{ $t('page.common.save') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCheckbox,
    ElCheckboxGroup,
    ElDialog,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElSelect
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    createExportScheme,
    deleteExportScheme,
    fetchExcelFields,
    fetchExportSchemes,
    fetchOfferingFields,
    updateExportScheme,
    type OfferingField,
    type ProductExportScheme
  } from '@/api/product'

  /**
   * 商品导出维度弹窗（导出商品 / 货盘表共用）：勾选导出维度，可保存为服务器方案（按用户隔离）
   */
  const props = defineProps<{
    visible: boolean
    /** 本次导出商品数量（筛选命中或勾选数量） */
    count: number
    /** 导出类型：OFFERING 货盘表 / EXCEL 导出商品 */
    exportType?: 'OFFERING' | 'EXCEL'
  }>()

  const emit = defineEmits<{
    (e: 'update:visible', v: boolean): void
    (e: 'confirm', fields: string[]): void
  }>()

  const { t } = useI18n()
  const exportType = computed(() => props.exportType || 'OFFERING')
  const dialogTitle = computed(() =>
    t(
      exportType.value === 'EXCEL'
        ? 'page.productList.excelExportTitle'
        : 'page.productList.offeringExportTitle'
    )
  )

  const loading = ref(false)
  const saving = ref(false)
  const loadedType = ref<'OFFERING' | 'EXCEL' | ''>('')
  const allFields = ref<OfferingField[]>([])
  const schemes = ref<ProductExportScheme[]>([])
  const fields = ref<string[]>([])
  const activeSchemeId = ref<number>()
  const saveVisible = ref(false)
  const saveName = ref('')
  const saveAsDefault = ref(false)

  const activeScheme = computed(() =>
    schemes.value.find((item) => item.id === activeSchemeId.value)
  )

  /** 当前勾选是否与所选方案不一致（决定「更新方案」按钮可用） */
  const dirty = computed(() => {
    if (!activeScheme.value) return false
    const saved = [...activeScheme.value.fields].sort().join(',')
    const current = [...fields.value].sort().join(',')
    return saved !== current
  })

  const groupLabels: Record<string, string> = {
    basic: 'page.productList.offeringGroupBasic',
    platform: 'page.productList.offeringGroupPlatform',
    price: 'page.productList.offeringGroupPrice',
    stock: 'page.productList.offeringGroupStock',
    sales: 'page.productList.offeringGroupSales'
  }
  const groupOrder = ['basic', 'platform', 'price', 'stock', 'sales']

  const groups = computed(() =>
    groupOrder
      .map((key) => ({
        key,
        label: t(groupLabels[key]),
        fields: allFields.value.filter((field) => field.group === key)
      }))
      .filter((group) => group.fields.length > 0)
  )

  const groupChecked = (group: { fields: OfferingField[] }) =>
    group.fields.length > 0 && group.fields.every((field) => fields.value.includes(field.key))

  const groupIndeterminate = (group: { fields: OfferingField[] }) => {
    const picked = group.fields.filter((field) => fields.value.includes(field.key)).length
    return picked > 0 && picked < group.fields.length
  }

  const toggleGroup = (group: { fields: OfferingField[] }) => {
    const keys = group.fields.map((field) => field.key)
    if (groupChecked(group)) {
      fields.value = fields.value.filter((key) => !keys.includes(key))
      return
    }
    fields.value = [...new Set([...fields.value, ...keys])]
  }

  const ensureFields = async () => {
    if (loadedType.value === exportType.value && allFields.value.length) return
    loadedType.value = exportType.value
    fields.value = []
    allFields.value =
      exportType.value === 'EXCEL' ? await fetchExcelFields() : await fetchOfferingFields()
  }

  const loadSchemes = async () => {
    schemes.value = await fetchExportSchemes(exportType.value)
  }

  const applyScheme = (scheme: ProductExportScheme) => {
    activeSchemeId.value = scheme.id
    fields.value = scheme.fields.filter((key) => allFields.value.some((f) => f.key === key))
  }

  const onSchemeChange = (id?: number) => {
    const scheme = schemes.value.find((item) => item.id === id)
    if (scheme) applyScheme(scheme)
  }

  const init = async () => {
    loading.value = true
    activeSchemeId.value = undefined
    try {
      await ensureFields()
      await loadSchemes()
      const preferred =
        schemes.value.find((item) => item.isDefault) ?? schemes.value[0] ?? undefined
      if (preferred) {
        applyScheme(preferred)
      } else if (!fields.value.length) {
        fields.value = allFields.value.map((field) => field.key)
      }
    } finally {
      loading.value = false
    }
  }

  watch(
    () => props.visible,
    (visible) => {
      if (visible) init()
    },
    { immediate: true }
  )

  const openSaveDialog = () => {
    saveName.value = t('page.productList.offeringSchemeDefaultName', {
      index: schemes.value.length + 1
    })
    saveAsDefault.value = schemes.value.length === 0
    saveVisible.value = true
  }

  const saveNewScheme = async () => {
    const name = saveName.value.trim()
    if (!name) {
      ElMessage.warning(t('page.productList.offeringSchemeNameRequired'))
      return
    }
    saving.value = true
    try {
      const id = await createExportScheme({
        name,
        exportType: exportType.value,
        fields: fields.value,
        isDefault: saveAsDefault.value
      })
      saveVisible.value = false
      await loadSchemes()
      const created = schemes.value.find((item) => item.id === id)
      if (created) applyScheme(created)
      ElMessage.success(t('page.productList.offeringSchemeSaved'))
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  const updateCurrentScheme = async () => {
    const scheme = activeScheme.value
    if (!scheme) return
    saving.value = true
    try {
      await updateExportScheme(scheme.id, {
        name: scheme.name,
        exportType: exportType.value,
        fields: fields.value,
        isDefault: scheme.isDefault
      })
      await loadSchemes()
      ElMessage.success(t('page.productList.offeringSchemeUpdated'))
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  const setCurrentAsDefault = async () => {
    const scheme = activeScheme.value
    if (!scheme) return
    try {
      await updateExportScheme(scheme.id, {
        name: scheme.name,
        exportType: exportType.value,
        fields: scheme.fields,
        isDefault: true
      })
      await loadSchemes()
      ElMessage.success(t('page.productList.offeringSchemeDefaultSet'))
    } catch {
      // 拦截器已提示
    }
  }

  const removeCurrentScheme = async () => {
    const scheme = activeScheme.value
    if (!scheme) return
    try {
      await ElMessageBox.confirm(
        t('page.productList.offeringDeleteSchemeConfirm', { name: scheme.name }),
        t('page.common.confirm'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    try {
      await deleteExportScheme(scheme.id)
      activeSchemeId.value = undefined
      await loadSchemes()
      ElMessage.success(t('page.productList.offeringSchemeDeleted'))
    } catch {
      // 拦截器已提示
    }
  }

  const confirm = () => {
    if (!fields.value.length) {
      ElMessage.warning(t('page.productList.offeringPickAtLeastOne'))
      return
    }
    emit('confirm', [...fields.value])
  }
</script>

<style lang="scss" scoped>
  .offering-export {
    &__toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    &__scheme {
      width: 240px;
    }

    &__summary {
      margin-top: 10px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__groups {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-top: 12px;
      max-height: 420px;
      overflow-y: auto;
    }

    &__group {
      border: 1px solid var(--el-border-color-lighter);
      border-radius: 8px;
      padding: 10px 12px 4px;
    }

    &__group-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 6px;
    }

    &__group-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    &__items {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 8px;

      :deep(.el-checkbox) {
        margin-right: 0;
        height: 28px;
      }

      :deep(.el-checkbox__label) {
        font-size: 12px;
      }
    }

    &__count {
      float: left;
      line-height: 32px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__default-check {
      margin-top: 12px;
    }
  }
</style>
