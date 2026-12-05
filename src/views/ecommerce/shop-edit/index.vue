<!-- 电商数据：店铺管理（内置店铺只读 + 自定义店铺增删改） -->
<template>
  <div class="ecommerce-shop">
    <ElCard v-loading="loading" shadow="never" class="section-card">
      <template #header>
        <div class="card-head">
          <span class="card-head__title">{{ $t('page.ecommerceShop.builtinTitle') }}</span>
          <span class="card-head__tip">{{ $t('page.ecommerceShop.builtinTip') }}</span>
        </div>
      </template>
            <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="loadShops"
      />
<ElTable :data="builtinShops" border stripe>
        <ElTableColumn :label="$t('page.ecommerceShop.platform')" align="center">
          <template #default="{ row }">
            <ElTag size="small" effect="plain">{{ platformLabel(row.platform) }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="shopName" :label="$t('page.ecommerceShop.shopName')" align="center" show-overflow-tooltip />
        <ElTableColumn prop="shopCode" :label="$t('page.ecommerceShop.shopCode')" align="center" />
        <ElTableColumn :label="$t('page.ecommerceShop.sortOrder')" align="center">
          <template #default="{ row }">
            {{ formatSortOrder(row.sortOrder) }}
          </template>
        </ElTableColumn>
        <ElTableColumn prop="shopKey" :label="$t('page.ecommerceShop.shopKey')" align="center" />
        <ElTableColumn :label="$t('page.ecommerceCommon.edit')" align="center">
          <template #default="{ row }">
            <ElButton v-if="canEdit" link type="primary" @click="openBuiltinCode(row)">
              {{ $t('page.ecommerceShop.editCode') }}
            </ElButton>
          </template>
        </ElTableColumn>
        <template #empty>
          <ElEmpty :description="$t('page.common.noData')" />
        </template>
      </ElTable>
    </ElCard>

    <ElCard v-loading="loading" shadow="never">
      <template #header>
        <div class="card-head">
          <div>
            <span class="card-head__title">{{ $t('page.ecommerceShop.customTitle') }}</span>
            <span class="card-head__tip">{{ $t('page.ecommerceShop.customTip') }}</span>
          </div>
          <ElButton v-if="canCreate" type="primary" @click="openCreate">
            {{ $t('page.ecommerceShop.add') }}
          </ElButton>
        </div>
      </template>
      <ElTable :data="customShops" border stripe>
        <ElTableColumn :label="$t('page.ecommerceShop.platform')" align="center">
          <template #default="{ row }">
            <ElTag size="small" effect="plain">{{ platformLabel(row.platform) }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="shopName" :label="$t('page.ecommerceShop.shopName')" align="center" show-overflow-tooltip />
        <ElTableColumn prop="shopCode" :label="$t('page.ecommerceShop.shopCode')" align="center" />
        <ElTableColumn :label="$t('page.ecommerceShop.sortOrder')" align="center">
          <template #default="{ row }">
            {{ formatSortOrder(row.sortOrder) }}
          </template>
        </ElTableColumn>
        <ElTableColumn prop="shopKey" :label="$t('page.ecommerceShop.shopKey')" align="center" />
        <ElTableColumn :label="$t('page.ecommerceCommon.edit')" align="center">
          <template #default="{ row }">
            <ElButton v-if="canEdit" link type="primary" @click="openEdit(row)">
              {{ $t('page.ecommerceCommon.edit') }}
            </ElButton>
            <ElButton v-if="canDelete" link type="danger" @click="onDelete(row)">
              {{ $t('page.common.delete') }}
            </ElButton>
          </template>
        </ElTableColumn>
        <template #empty>
          <ElEmpty :description="$t('page.ecommerceShop.empty')" />
        </template>
      </ElTable>
    </ElCard>

    <ElDialog
      v-model="dialogVisible"
      :title="
        dialogMode === 'create'
          ? $t('page.ecommerceShop.addTitle')
          : dialogMode === 'builtin'
            ? $t('page.ecommerceShop.editCodeTitle')
            : $t('page.ecommerceShop.editTitle')
      "
      width="480px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
        <ElFormItem
          v-if="dialogMode !== 'builtin'"
          :label="$t('page.ecommerceShop.platform')"
          prop="platform"
        >
          <ElSelect v-model="form.platform" style="width: 100%">
            <ElOption
              v-for="code in SHOP_PLATFORM_CODES"
              :key="code"
              :label="platformLabel(code)"
              :value="code"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceShop.shopName')" prop="shopName">
          <ElInput
            v-model="form.shopName"
            :placeholder="$t('page.ecommerceShop.namePlaceholder')"
            :disabled="dialogMode === 'builtin'"
            maxlength="128"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceShop.shopCode')" prop="shopCode">
          <ElInput
            v-model="form.shopCode"
            :placeholder="$t('page.ecommerceShop.codePlaceholder')"
            maxlength="128"
          />
          <div class="field-tip">{{ $t('page.ecommerceShop.codeTip') }}</div>
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceShop.sortOrder')">
          <ElInputNumber
            v-model="form.sortOrder"
            :min="0"
            :step="1"
            step-strictly
            :placeholder="$t('page.ecommerceShop.sortOrderPlaceholder')"
            controls-position="right"
            style="width: 160px"
          />
          <div class="field-tip">{{ $t('page.ecommerceShop.sortOrderTip') }}</div>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">{{ $t('page.ecommerceCommon.cancel') }}</ElButton>
        <ElButton type="primary" :loading="saving" @click="onSubmit">
          {{ $t('page.ecommerceCommon.save') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCard,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElInputNumber,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    createEcommerceShop,
    deleteEcommerceShop,
    fetchEcommerceShops,
    updateBuiltinShopCode,
    updateEcommerceShop,
    type EcommerceShopOption
  } from '@/api/ecommerce'
  import { usePermission } from '@/hooks/core/usePermission'
  import { SHOP_PLATFORM_CODES, platformLabel as labelOf } from '../platforms'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'EcommerceShopEdit' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canCreate = computed(() => hasPermission('ecommerce:shop-edit:create'))
  const canEdit = computed(() => hasPermission('ecommerce:shop-edit:edit'))
  const canDelete = computed(() => hasPermission('ecommerce:shop-edit:delete'))

  const loading = ref(false)
  const saving = ref(false)
  const shops = ref<EcommerceShopOption[]>([])

  const builtinShops = computed(() => shops.value.filter((shop) => shop.builtin))
  const customShops = computed(() => shops.value.filter((shop) => !shop.builtin))

  const platformLabel = (platform: string) => labelOf(t, platform)

  const formatSortOrder = (value?: number | null) =>
    value == null ? t('page.ecommerceShop.sortUnset') : String(value)

  const loadShops = async () => {
    loading.value = true
    try {
      shops.value = (await fetchEcommerceShops()) || []
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const dialogVisible = ref(false)
  const dialogMode = ref<'create' | 'edit' | 'builtin'>('create')
  const editingId = ref<number | null>(null)
  const editingKey = ref('')
  const formRef = ref()
  const form = reactive<{
    platform: string
    shopName: string
    shopCode: string
    sortOrder: number | null
  }>({ platform: 'douyin', shopName: '', shopCode: '', sortOrder: null })

  const rules = {
    platform: [{ required: true, message: t('page.ecommerceShop.platform'), trigger: 'change' }],
    shopName: [
      { required: true, message: t('page.ecommerceShop.nameRequired'), trigger: 'blur' }
    ],
    shopCode: [
      { required: true, message: t('page.ecommerceShop.codeRequired'), trigger: 'blur' }
    ]
  }

  const openCreate = () => {
    dialogMode.value = 'create'
    editingId.value = null
    form.platform = 'douyin'
    form.shopName = ''
    form.shopCode = ''
    form.sortOrder = null
    dialogVisible.value = true
  }

  const openEdit = (row: EcommerceShopOption) => {
    dialogMode.value = 'edit'
    editingId.value = row.customId ?? null
    form.platform = row.platform
    form.shopName = row.shopName
    form.shopCode = row.shopCode
    form.sortOrder = row.sortOrder ?? null
    dialogVisible.value = true
  }

  const openBuiltinCode = (row: EcommerceShopOption) => {
    dialogMode.value = 'builtin'
    editingKey.value = row.shopKey
    form.platform = row.platform
    form.shopName = row.shopName
    form.shopCode = row.shopCode
    form.sortOrder = row.sortOrder ?? null
    dialogVisible.value = true
  }

  const onSubmit = async () => {
    await formRef.value?.validate()
    saving.value = true
    try {
      const payload = {
        platform: form.platform,
        shopName: form.shopName.trim(),
        shopCode: form.shopCode.trim(),
        sortOrder: form.sortOrder
      }
      if (dialogMode.value === 'create') {
        await createEcommerceShop(payload)
        ElMessage.success(t('page.ecommerceShop.createSuccess'))
      } else if (dialogMode.value === 'builtin') {
        await updateBuiltinShopCode({
          shopKey: editingKey.value,
          shopCode: payload.shopCode,
          sortOrder: payload.sortOrder
        })
        ElMessage.success(t('page.ecommerceShop.saveSuccess'))
      } else if (editingId.value != null) {
        await updateEcommerceShop(editingId.value, payload)
        ElMessage.success(t('page.ecommerceShop.saveSuccess'))
      }
      dialogVisible.value = false
      loadShops()
    } finally {
      saving.value = false
    }
  }

  const onDelete = async (row: EcommerceShopOption) => {
    if (row.customId == null) return
    try {
      await ElMessageBox.confirm(
        t('page.ecommerceShop.deleteConfirm', { name: row.shopName }),
        t('page.ecommerceShop.deleteTip'),
        { type: 'warning', confirmButtonText: t('page.common.delete'), cancelButtonText: t('page.ecommerceCommon.cancel') }
      )
    } catch {
      return
    }
    await deleteEcommerceShop(row.customId)
    ElMessage.success(t('page.ecommerceShop.deleteSuccess'))
    loadShops()
  }

  onMounted(loadShops)
</script>

<style lang="scss" scoped>
  .ecommerce-shop {
    .section-card {
      margin-bottom: 12px;
    }

    .card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;

      &__title {
        font-weight: 600;
      }

      &__tip {
        margin-left: 8px;
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }
    }

    .field-tip {
      margin-top: 4px;
      font-size: 12px;
      line-height: 1.5;
      color: var(--el-text-color-secondary);
    }
  }
</style>
