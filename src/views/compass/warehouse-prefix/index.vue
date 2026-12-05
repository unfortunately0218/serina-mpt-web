<template>
  <div class="warehouse-prefix-config">
    <!-- 搜索栏 -->
    <ElCard class="search-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassWarehousePrefix.keyword')">
          <ElInput
            v-model="keyword"
            :placeholder="$t('page.compassWarehousePrefix.keywordPlaceholder')"
            clearable
            style="width: 240px"
            @keyup.enter="loadData"
            @clear="loadData"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="loadData">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <!-- 仓库列表：一个仓库对应多个前缀 -->
    <ElCard shadow="never">
      <div ref="tableWrapRef">
        <ArtTableHeader
          :loading="loading"
          layout="refresh,size,fullscreen,columns,settings"
          @refresh="loadData"
        >
          <template #left>
            <ElButton v-if="canCreate" type="success" @click="onAdd">
              {{ $t('page.common.add') }}
            </ElButton>
          </template>
        </ArtTableHeader>
<ElTable
          v-loading="loading"
          :data="rows"
          border
          stripe
          row-key="warehouseName"
          :max-height="maxHeight"
        >
          <ElTableColumn
            prop="warehouseName"
            :label="$t('page.compassWarehousePrefix.warehouseName')"
            min-width="180"
          >
            <template #default="{ row }">
              <span class="warehouse-name">{{ row.warehouseName }}</span>
              <ElTag
                v-if="row.builtin"
                size="small"
                type="warning"
                effect="plain"
                class="builtin-tag"
              >
                {{ $t('page.compassWarehousePrefix.builtinTag') }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassWarehousePrefix.prefix')" min-width="300">
            <template #default="{ row }">
              <div class="prefix-tags">
                <ElTag
                  v-for="p in row.prefixes"
                  :key="p"
                  size="small"
                  type="info"
                  effect="plain"
                  class="prefix-tag"
                >
                  {{ p }}
                </ElTag>
                <span v-if="!row.prefixes.length" class="empty-tip">{{
                  $t('page.compassWarehousePrefix.noPrefix')
                }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="remark"
            :label="$t('page.common.remark')"
            min-width="220"
            show-overflow-tooltip
          />
          <ElTableColumn prop="updateTime" :label="$t('page.common.updatedAt')" min-width="170">
            <template #default="{ row }">{{ row.updateTime || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.action')" width="150" fixed="right">
            <template #default="{ row }">
              <ElButton v-if="canEdit" link type="primary" @click="onEdit(row)">{{
                $t('page.common.edit')
              }}</ElButton>
              <ElTooltip
                :disabled="!row.builtin"
                :content="$t('page.compassWarehousePrefix.builtinNoDelete')"
                placement="top"
              >
                <span>
                  <ElButton
                    v-if="canDelete"
                    link
                    type="danger"
                    :disabled="row.builtin"
                    @click="onDelete(row)"
                  >{{
                    $t('page.common.delete')
                  }}</ElButton>
                </span>
              </ElTooltip>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>
    </ElCard>

    <!-- 新增/编辑对话框 -->
    <ElDialog
      v-model="dialogVisible"
      :title="
        isEdit
          ? $t('page.compassWarehousePrefix.editTitle')
          : $t('page.compassWarehousePrefix.addTitle')
      "
      width="520px"
      destroy-on-close
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-width="100px">
        <ElFormItem :label="$t('page.compassWarehousePrefix.warehouseName')" prop="warehouseName">
          <ElInput
            v-model="form.warehouseName"
            :placeholder="$t('page.compassWarehousePrefix.warehousePlaceholder')"
            :disabled="isBuiltin"
            maxlength="64"
          />
          <div v-if="isBuiltin" class="field-tip">
            {{ $t('page.compassWarehousePrefix.mainNameLocked') }}
          </div>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassWarehousePrefix.prefix')" prop="prefixes">
          <ElSelect
            v-model="form.prefixes"
            multiple
            filterable
            allow-create
            default-first-option
            :placeholder="$t('page.compassWarehousePrefix.prefixPlaceholder')"
            style="width: 100%"
          >
            <ElOption v-for="p in selectablePrefixes" :key="p" :label="p" :value="p" />
          </ElSelect>
          <div class="field-tip">{{ $t('page.compassWarehousePrefix.prefixMultiTip') }}</div>
        </ElFormItem>
        <ElFormItem :label="$t('page.common.remark')" prop="remark">
          <ElInput
            v-model="form.remark"
            type="textarea"
            :rows="2"
            :placeholder="$t('page.compassWarehousePrefix.optional')"
            maxlength="255"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="saving" @click="onSave">{{
          $t('page.common.save')
        }}</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, reactive, ref, onMounted } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import {
    fetchWarehousePrefixGroups,
    fetchAvailablePrefixes,
    saveWarehousePrefixGroup,
    deleteWarehousePrefixGroup,
    type WarehousePrefixGroup
  } from '@/api/compass'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'WarehousePrefixConfig' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canCreate = computed(() => hasPermission('compass:warehouse-prefix:create'))
  const canEdit = computed(() => hasPermission('compass:warehouse-prefix:edit'))
  const canDelete = computed(() => hasPermission('compass:warehouse-prefix:delete'))

  const loading = ref(false)
  const saving = ref(false)
  const rows = ref<WarehousePrefixGroup[]>([])
  const keyword = ref('')
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const dialogVisible = ref(false)
  const isEdit = ref(false)
  const formRef = ref<FormInstance>()
  const form = reactive<{
    originalName?: string
    warehouseName: string
    prefixes: string[]
    remark: string
    builtin: boolean
  }>({
    originalName: undefined,
    warehouseName: '',
    prefixes: [],
    remark: '',
    builtin: false
  })

  const isBuiltin = computed(() => isEdit.value && form.builtin)
  const availablePrefixes = ref<string[]>([])

  /** 已被其他仓库占用的前缀不再作为候选，避免重复绑定 */
  const selectablePrefixes = computed(() => {
    const usedByOthers = new Set<string>()
    rows.value.forEach((row) => {
      if (row.warehouseName !== (isEdit.value ? form.originalName : '')) {
        row.prefixes.forEach((p) => usedByOthers.add(p))
      }
    })
    return availablePrefixes.value.filter((p) => !usedByOthers.has(p))
  })

  const rules: FormRules = {
    warehouseName: [
      {
        required: true,
        message: t('page.common.inputRequired', {
          field: t('page.compassWarehousePrefix.warehouseName')
        }),
        trigger: 'blur'
      }
    ],
    prefixes: [
      {
        required: true,
        type: 'array',
        min: 1,
        message: t('page.compassWarehousePrefix.prefixRequired'),
        trigger: 'change'
      }
    ]
  }

  const loadData = async () => {
    loading.value = true
    try {
      rows.value = (await fetchWarehousePrefixGroups(keyword.value.trim() || undefined)) ?? []
    } finally {
      loading.value = false
    }
  }

  const loadAvailablePrefixes = async () => {
    try {
      availablePrefixes.value = (await fetchAvailablePrefixes(1)) ?? []
    } catch (e) {
      console.error('加载可用前缀失败', e)
    }
  }

  const onReset = () => {
    keyword.value = ''
    loadData()
  }

  const onAdd = async () => {
    isEdit.value = false
    form.originalName = undefined
    form.warehouseName = ''
    form.prefixes = []
    form.remark = ''
    form.builtin = false
    await loadAvailablePrefixes()
    dialogVisible.value = true
  }

  const onEdit = async (row: WarehousePrefixGroup) => {
    isEdit.value = true
    form.originalName = row.warehouseName
    form.warehouseName = row.warehouseName
    form.prefixes = [...row.prefixes]
    form.remark = row.remark
    form.builtin = row.builtin
    await loadAvailablePrefixes()
    dialogVisible.value = true
  }

  const onSave = async () => {
    if (!formRef.value) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    if (!form.prefixes.length) {
      ElMessage.warning(t('page.compassWarehousePrefix.prefixRequired'))
      return
    }
    saving.value = true
    try {
      await saveWarehousePrefixGroup({
        originalName: isEdit.value ? form.originalName : undefined,
        warehouseName: form.warehouseName.trim(),
        prefixes: form.prefixes,
        remark: form.remark
      })
      ElMessage.success(
        isEdit.value
          ? t('page.compassWarehousePrefix.updateSuccess')
          : t('page.compassWarehousePrefix.addSuccess')
      )
      dialogVisible.value = false
      loadData()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.common.operationFailed'))
    } finally {
      saving.value = false
    }
  }

  const onDelete = async (row: WarehousePrefixGroup) => {
    if (row.builtin) return
    await ElMessageBox.confirm(
      t('page.compassWarehousePrefix.deleteGroupConfirm', { warehouse: row.warehouseName }),
      t('page.compassWarehousePrefix.prompt'),
      { type: 'warning' }
    )
    await deleteWarehousePrefixGroup(row.warehouseName)
    ElMessage.success(t('page.compassWarehousePrefix.deleteSuccess'))
    loadData()
  }

  onMounted(loadData)
</script>

<style scoped>
  .search-card {
    margin-bottom: 16px;
  }

  .warehouse-name {
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .builtin-tag {
    margin-left: 8px;
  }

  .prefix-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .prefix-tag {
    margin: 0;
  }

  .empty-tip {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .field-tip {
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--art-gray-600);
  }
</style>
