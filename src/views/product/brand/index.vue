<!-- 品牌管理：品牌名称与品牌SN绑定，商品只能引用已维护品牌 -->
<template>
  <div class="brand-page">
    <ElCard shadow="never">
<div class="toolbar">
        <ElForm :model="searchForm" inline @submit.prevent>
          <ElFormItem :label="$t('page.productBrand.brand')">
            <ElInput
              v-model="searchForm.keyword"
              :placeholder="$t('page.productBrand.keywordPlaceholder')"
              clearable
              style="width: 220px"
              @keyup.enter="onSearch"
            />
          </ElFormItem>
          <ElFormItem>
            <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
            <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          </ElFormItem>
        </ElForm>
      </div>
    </ElCard>

    <ElCard shadow="never" class="table-card">
      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch"
      >
        <template #left>
          <ElButton v-if="canEdit" type="primary" @click="openCreate">
            <ArtSvgIcon icon="ri:add-line" class="btn-icon" />
            {{ $t('page.productBrand.addBrand') }}
          </ElButton>
        </template>
      </ArtTableHeader>
      <div class="table-tip">
        {{ $t('page.productBrand.tip') }}
      </div>
      <div ref="tableWrapRef">
        <ElTable v-loading="loading" :data="rows" border stripe :max-height="maxHeight">
          <ElTableColumn prop="brandSn" :label="$t('page.productBrand.brandSn')" min-width="160" />
          <ElTableColumn
            prop="brandName"
            :label="$t('page.productBrand.brandName')"
            min-width="200"
          />
          <ElTableColumn :label="$t('page.common.remark')" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">{{ row.remark || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.updatedAt')" min-width="170">
            <template #default="{ row }">{{ formatDateTime(row.updateTime) }}</template>
          </ElTableColumn>
          <ElTableColumn
            v-if="canEdit || canDelete"
            :label="$t('page.common.action')"
            width="130"
            fixed="right"
          >
            <template #default="{ row }">
              <ElButton v-if="canEdit" type="primary" link @click="openEdit(row)">
                {{ $t('page.common.edit') }}
              </ElButton>
              <ElButton v-if="canDelete" type="danger" link @click="onDelete(row)">
                {{ $t('page.common.delete') }}
              </ElButton>
            </template>
          </ElTableColumn>
          <template #empty>
            <ElEmpty :description="$t('page.productBrand.empty')" :image-size="72" />
          </template>
        </ElTable>
      </div>
    </ElCard>

    <ElDialog
      v-model="dialogVisible"
      :title="editingId ? $t('page.productBrand.editBrand') : $t('page.productBrand.addBrand')"
      width="480px"
      :close-on-click-modal="false"
      destroy-on-close
      @closed="resetForm"
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-width="88px">
        <ElFormItem :label="$t('page.productBrand.brandSn')" prop="brandSn">
          <ElInput
            v-model="form.brandSn"
            :placeholder="$t('page.productBrand.brandSnPlaceholder')"
            maxlength="32"
            :disabled="!!editingId"
            clearable
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productBrand.brandName')" prop="brandName">
          <ElInput
            v-model="form.brandName"
            :placeholder="$t('page.productBrand.brandNamePlaceholder')"
            maxlength="64"
            clearable
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.common.remark')">
          <ElInput
            v-model="form.remark"
            type="textarea"
            :rows="2"
            maxlength="255"
            :placeholder="$t('page.productBrand.optional')"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="submitting" @click="onSubmit">
          {{ $t('page.common.save') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElCard,
    ElForm,
    ElFormItem,
    ElInput,
    ElButton,
    ElTable,
    ElTableColumn,
    ElEmpty,
    ElDialog,
    ElMessage,
    ElMessageBox,
    type FormInstance,
    type FormRules
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { useUserStore } from '@/store/modules/user'
  import {
    createProductBrand,
    deleteProductBrand,
    fetchProductBrands,
    updateProductBrand,
    type ProductBrand
  } from '@/api/product'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'ProductBrand' })

  const { t } = useI18n()

  const userStore = useUserStore()
  const can = (code: string) => userStore.info.permissions?.includes(code) === true
  const canEdit = computed(() => can('product:brand:edit'))
  const canDelete = computed(() => can('product:brand:delete'))

  const loading = ref(false)
  const rows = ref<ProductBrand[]>([])
  const searchForm = ref<{ keyword?: string }>({})

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const dialogVisible = ref(false)
  const submitting = ref(false)
  const editingId = ref<number>()
  const formRef = ref<FormInstance>()
  const form = ref({ brandSn: '', brandName: '', remark: '' })

  const rules: FormRules = {
    brandSn: [
      {
        required: true,
        message: t('page.common.inputRequired', { field: t('page.productBrand.brandSn') }),
        trigger: 'blur'
      },
      { max: 32, message: t('page.productBrand.brandSnMax', { max: 32 }), trigger: 'blur' }
    ],
    brandName: [
      {
        required: true,
        message: t('page.common.inputRequired', { field: t('page.productBrand.brandName') }),
        trigger: 'blur'
      },
      { max: 64, message: t('page.productBrand.brandNameMax', { max: 64 }), trigger: 'blur' }
    ]
  }

  const formatDateTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')

  const loadList = async () => {
    loading.value = true
    try {
      rows.value = await fetchProductBrands({
        keyword: searchForm.value.keyword?.trim() || undefined
      })
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => loadList()

  const onReset = () => {
    searchForm.value = {}
    loadList()
  }

  const resetForm = () => {
    editingId.value = undefined
    form.value = { brandSn: '', brandName: '', remark: '' }
    formRef.value?.clearValidate()
  }

  const openCreate = () => {
    resetForm()
    dialogVisible.value = true
  }

  const openEdit = (row: ProductBrand) => {
    resetForm()
    editingId.value = row.id
    form.value = {
      brandSn: row.brandSn,
      brandName: row.brandName,
      remark: row.remark || ''
    }
    dialogVisible.value = true
  }

  const onSubmit = async () => {
    const valid = await formRef.value?.validate().catch(() => false)
    if (!valid) return
    submitting.value = true
    try {
      if (editingId.value) {
        await updateProductBrand(editingId.value, {
          brandName: form.value.brandName.trim(),
          remark: form.value.remark.trim()
        })
        ElMessage.success(t('page.productBrand.brandUpdated'))
      } else {
        await createProductBrand({
          brandSn: form.value.brandSn.trim(),
          brandName: form.value.brandName.trim(),
          remark: form.value.remark.trim()
        })
        ElMessage.success(t('page.productBrand.brandAdded'))
      }
      dialogVisible.value = false
      loadList()
    } catch {
      // 拦截器已提示
    } finally {
      submitting.value = false
    }
  }

  const onDelete = async (row: ProductBrand) => {
    try {
      await ElMessageBox.confirm(
        t('page.productBrand.deleteConfirm', { name: row.brandName, sn: row.brandSn }),
        t('page.productBrand.deleteTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.common.delete'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    try {
      await deleteProductBrand(row.id!)
      ElMessage.success(t('page.productBrand.brandDeleted'))
      loadList()
    } catch {
      // 拦截器已提示
    }
  }

  loadList()
</script>

<style lang="scss" scoped>
  .brand-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .toolbar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;

    :deep(.el-form-item) {
      margin-bottom: 0;
    }
  }

  .btn-icon {
    margin-right: 4px;
  }

  .table-card {
    min-height: 0;
  }

  .table-tip {
    margin-bottom: 10px;
    padding: 8px 12px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-lighter);
    border-radius: var(--art-radius-sm);
  }
</style>
