<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.productQualification.addStylesTitle')"
    width="900px"
    append-to-body
    destroy-on-close
    @open="load"
  >
    <div class="picker-toolbar">
      <ElInput
        v-model="nameKeyword"
        clearable
        :placeholder="$t('page.productList.productNamePlaceholder')"
        style="width: 200px"
        @keyup.enter="search"
        @clear="search"
      />
      <BatchSearchInput
        v-model="osnKeywords"
        :title="$t('page.productList.osn')"
        :placeholder="`${$t('page.productList.osn')} · ${$t('page.productList.batchPlaceholder')}`"
        @search="search"
      />
      <BatchSearchInput
        v-model="msnKeywords"
        :title="$t('page.productList.msn')"
        :placeholder="`${$t('page.productList.msn')} · ${$t('page.productList.batchPlaceholder')}`"
        @search="search"
      />
      <ElButton @click="search">{{ $t('page.common.search') }}</ElButton>
      <span class="picker-hint">{{ $t('page.productQualification.addStylesHint') }}</span>
    </div>

    <ElTable
      ref="tableRef"
      v-loading="loading"
      :data="rows"
      :row-key="rowKey"
      max-height="420"
      @selection-change="onSelectionChange"
    >
      <ElTableColumn type="selection" reserve-selection width="46" />
      <ElTableColumn :label="$t('page.productList.productName')" min-width="240">
        <template #default="{ row }">
          <div class="picker-product">
            <ElImage
              v-if="row.listThumb || row.listImage"
              :src="row.listThumb || row.listImage"
              fit="contain"
              class="picker-product__image"
            />
            <div class="picker-product__text">
              <div class="picker-product__name">{{ row.product.name }}</div>
              <div class="picker-product__brand">{{ row.product.brandName || '-' }}</div>
            </div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn :label="$t('page.productList.osn')" width="150">
        <template #default="{ row }">{{ row.product.osn || '-' }}</template>
      </ElTableColumn>
      <ElTableColumn :label="$t('page.productList.msn')" width="150">
        <template #default="{ row }">{{ row.product.msn || '-' }}</template>
      </ElTableColumn>
      <ElTableColumn :label="$t('page.productList.category')" min-width="140">
        <template #default="{ row }">{{ row.product.category || '-' }}</template>
      </ElTableColumn>
    </ElTable>

    <div class="picker-footer">
      <span class="picker-selected">
        {{
          selectedRows.length
            ? $t('page.productList.selectedCount', { count: selectedRows.length })
            : $t('page.productQualification.selectStylesFirst')
        }}
      </span>
      <ElPagination
        background
        layout="total, prev, pager, next"
        :total="total"
        :page-size="pageSize"
        :current-page="pageNum"
        @current-change="onPageChange"
      />
    </div>

    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="saving" :disabled="!selectedRows.length" @click="confirm">
        {{ $t('page.common.confirm') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElDialog,
    ElInput,
    ElButton,
    ElTable,
    ElTableColumn,
    ElImage,
    ElPagination,
    ElMessage
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { fetchProductList, type ProductListVO } from '@/api/product'
  import { joinQualificationProducts } from '@/api/productQualification'
  import { resolveAssetUrl } from '@/utils/asset'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'

  defineOptions({ name: 'QualificationProductPickerDialog' })

  const { t } = useI18n()
  const visible = defineModel<boolean>('visible', { default: false })
  const emit = defineEmits<{
    (e: 'joined', osns: string[]): void
  }>()

  const tableRef = ref<InstanceType<typeof ElTable>>()

  const loading = ref(false)
  const saving = ref(false)
  const rows = ref<ProductListVO[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = 20
  const nameKeyword = ref('')
  const osnKeywords = ref<string[]>([])
  const msnKeywords = ref<string[]>([])
  const selectedRows = ref<ProductListVO[]>([])

  const rowKey = (row: ProductListVO) => String(row.product.id ?? row.product.osn)

  const load = async () => {
    loading.value = true
    try {
      const page = await fetchProductList({
        pageNum: pageNum.value,
        pageSize,
        name: nameKeyword.value.trim() || undefined,
        osn: osnKeywords.value.length ? osnKeywords.value : undefined,
        msn: msnKeywords.value.length ? msnKeywords.value : undefined
      })
      rows.value = (page.records || []).map((row) => ({
        ...row,
        listThumb: resolveAssetUrl(row.listThumb),
        listImage: resolveAssetUrl(row.listImage)
      }))
      total.value = page.total || 0
    } finally {
      loading.value = false
    }
  }

  const search = () => {
    pageNum.value = 1
    selectedRows.value = []
    load()
  }

  const onPageChange = (page: number) => {
    pageNum.value = page
    load()
  }

  const onSelectionChange = (selection: ProductListVO[]) => {
    selectedRows.value = selection
  }

  const confirm = async () => {
    const osns = selectedRows.value.map((row) => row.product.osn).filter(Boolean)
    if (!osns.length) return
    saving.value = true
    try {
      const count = await joinQualificationProducts(osns)
      if (count > 0) {
        ElMessage.success(t('page.productQualification.stylesJoined', { count }))
      } else {
        ElMessage.warning(t('page.productQualification.stylesAlreadyJoined'))
      }
      emit('joined', osns)
      visible.value = false
    } finally {
      saving.value = false
    }
  }

  watch(visible, (open) => {
    if (open) {
      nameKeyword.value = ''
      osnKeywords.value = []
      msnKeywords.value = []
      pageNum.value = 1
      selectedRows.value = []
      nextTick(() => tableRef.value?.clearSelection())
    }
  })
</script>

<style lang="scss" scoped>
  .picker-toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
  }

  .picker-hint {
    margin-left: auto;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .picker-product {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .picker-product__image {
    width: 44px;
    height: auto;
    aspect-ratio: 19 / 24;
    border-radius: var(--art-radius-xs);
    flex: none;
  }

  .picker-product__name {
    font-size: 13px;
    line-height: 1.4;
    word-break: break-all;
  }

  .picker-product__brand {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .picker-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 12px;
  }

  .picker-selected {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
