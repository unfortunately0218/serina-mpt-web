<!-- 电商数据：其他平台（自定义）店铺日销 -->
<template>
  <div class="ecommerce-shop-daily">
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.ecommerceCommon.dateRange')">
          <ElDatePicker
            v-model="searchForm.dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            unlink-panels
            :start-placeholder="$t('page.ecommerceCommon.startDate')"
            :end-placeholder="$t('page.ecommerceCommon.endDate')"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceShopDaily.shop')">
          <ElSelect
            v-model="searchForm.shopKey"
            clearable
            filterable
            style="width: 220px"
            :placeholder="$t('page.ecommerceShopDaily.shopPlaceholder')"
          >
            <ElOption
              v-for="shop in shops"
              :key="shop.shopKey"
              :label="`${shop.shopName}（${shop.shopCode}）`"
              :value="shop.shopKey"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">
            {{ $t('page.ecommerceCommon.search') }}
          </ElButton>
          <ElButton @click="onReset">{{ $t('page.ecommerceCommon.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElCard shadow="never">
      <ElAlert
        v-if="!shops.length"
        :title="$t('page.ecommerceShopDaily.noShopTip')"
        type="warning"
        :closable="false"
        show-icon
        class="shop-alert"
      />
            <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch">
        <template #left>
<div class="toolbar">
        <ElButton v-if="canCreate" type="primary" :disabled="!shops.length" @click="openCreate">
          {{ $t('page.ecommerceCommon.create') }}
        </ElButton>
        <ElButton v-if="canImport" :disabled="!shops.length" @click="importVisible = true">
          {{ $t('page.ecommerceCommon.importExcel') }}
        </ElButton>
        <ElButton
          v-if="canImport"
          :loading="templateDownloading"
          :disabled="!shops.length"
          @click="onDownloadTemplate"
        >
          {{ $t('page.ecommerceShopDaily.downloadTemplate') }}
        </ElButton>
      </div>
        </template>
</ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable v-loading="loading" :data="rows" border stripe :max-height="maxHeight">
          <ElTableColumn :label="$t('page.ecommerceShopDaily.shop')" align="center" fixed>
            <template #default="{ row }">{{ shopNameOf(row.shopKey) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.ecommerceShop.shopCode')" align="center">
            <template #default="{ row }">{{ shopCodeOf(row.shopKey) }}</template>
          </ElTableColumn>
          <ElTableColumn prop="statDate" :label="$t('page.ecommerceShopDaily.date')" align="center" />
          <ElTableColumn :label="$t('page.ecommerceShopDaily.salesQty')" align="center">
            <template #default="{ row }">{{ formatInt(row.salesQty) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.ecommerceShopDaily.salesAmount')" align="center">
            <template #default="{ row }">{{ formatDecimal(row.salesAmount) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.ecommerceShopDaily.customerCount')" align="center">
            <template #default="{ row }">{{ formatInt(row.customerCount) }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="updatedAt"
            :label="$t('page.ecommerceShopDaily.updatedAt')"
            align="center"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ formatDateTime(row.updatedAt) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.edit')" fixed="right" align="center">
            <template #default="{ row }">
              <ElButton v-if="canEdit" link type="primary" @click="openEdit(row)">
                {{ $t('page.common.edit') }}
              </ElButton>
              <ElButton v-if="canDelete" link type="danger" @click="onDelete(row)">
                {{ $t('page.common.delete') }}
              </ElButton>
            </template>
          </ElTableColumn>
          <template #empty>
            <ElEmpty :description="$t('page.ecommerceShopDaily.empty')" />
          </template>
        </ElTable>
      </div>

      <ElPagination
        class="pager"
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        :current-page="pageNum"
        :page-size="pageSize"
        :page-sizes="[20, 50, 100]"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </ElCard>

    <ElDialog
      v-model="dialogVisible"
      :title="
        dialogMode === 'create'
          ? $t('page.ecommerceShopDaily.createTitle')
          : $t('page.ecommerceShopDaily.editTitle')
      "
      width="520px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
        <ElFormItem :label="$t('page.ecommerceShopDaily.shop')" prop="shopKey">
          <ElSelect
            v-model="form.shopKey"
            filterable
            style="width: 100%"
            :placeholder="$t('page.ecommerceShopDaily.shopPlaceholder')"
          >
            <ElOption
              v-for="shop in shops"
              :key="shop.shopKey"
              :label="`${shop.shopName}（${shop.shopCode}）`"
              :value="shop.shopKey"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceShopDaily.date')" prop="statDate">
          <ElDatePicker
            v-model="form.statDate"
            type="date"
            value-format="YYYY-MM-DD"
            :clearable="false"
            style="width: 100%"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceShopDaily.salesQty')">
          <ElInputNumber
            v-model="form.salesQty"
            :min="0"
            :precision="0"
            :step="1"
            :step-strictly="true"
            :controls="false"
            :value-on-clear="null"
            class="metric-input"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceShopDaily.salesAmount')">
          <ElInputNumber
            v-model="form.salesAmount"
            :min="0"
            :precision="2"
            :step="0.01"
            :step-strictly="true"
            :controls="false"
            :value-on-clear="null"
            class="metric-input"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceShopDaily.customerCount')">
          <ElInputNumber
            v-model="form.customerCount"
            :min="0"
            :precision="0"
            :step="1"
            :step-strictly="true"
            :controls="false"
            :value-on-clear="null"
            class="metric-input"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">{{ $t('page.ecommerceCommon.cancel') }}</ElButton>
        <ElButton type="primary" :loading="saving" @click="onSubmit">
          {{ $t('page.ecommerceCommon.save') }}
        </ElButton>
      </template>
    </ElDialog>

    <DailyImportDialog
      v-model="importVisible"
      :title="$t('page.ecommerceShopDaily.importTitle')"
      :tip="$t('page.ecommerceShopDaily.importTip')"
      :import-fn="importShopDaily"
      @imported="onImported"
    />
  </div>
</template>

<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElCard,
    ElDatePicker,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInputNumber,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElPagination,
    ElSelect,
    ElTable,
    ElTableColumn
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    createShopDaily,
    deleteShopDaily,
    downloadShopDailyTemplate,
    fetchEcommerceShops,
    importShopDaily,
    shopDailyPage,
    updateShopDaily,
    type EcommerceShopOption,
    type ShopDailyRow
  } from '@/api/ecommerce'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { formatDateTime, formatDecimal, formatInt } from '../format'
  import DailyImportDialog from '../components/daily-import-dialog.vue'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'EcommerceShopDaily' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canCreate = computed(() => hasPermission('ecommerce:shop-daily:create'))
  const canEdit = computed(() => hasPermission('ecommerce:shop-daily:edit'))
  const canDelete = computed(() => hasPermission('ecommerce:shop-daily:delete'))
  const canImport = computed(() => hasPermission('ecommerce:shop-daily:import'))

  const loading = ref(false)
  const rows = ref<ShopDailyRow[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const shops = ref<EcommerceShopOption[]>([])

  const shopNameOf = (shopKey: string) =>
    shops.value.find((shop) => shop.shopKey === shopKey)?.shopName || shopKey

  const shopCodeOf = (shopKey: string) =>
    shops.value.find((shop) => shop.shopKey === shopKey)?.shopCode || '-'

  const searchForm = ref<{
    dateRange: [string, string] | null
    shopKey: string
  }>({ dateRange: null, shopKey: '' })

  const importVisible = ref(false)
  const templateDownloading = ref(false)
  const dialogVisible = ref(false)
  const dialogMode = ref<'create' | 'edit'>('create')
  const editingId = ref<number | null>(null)
  const saving = ref(false)
  const formRef = ref()

  const todayStr = () => {
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  }

  const form = reactive<{
    shopKey: string
    statDate: string
    salesQty: number | null
    salesAmount: number | null
    customerCount: number | null
  }>({
    shopKey: '',
    statDate: todayStr(),
    salesQty: null,
    salesAmount: null,
    customerCount: null
  })

  const rules = {
    shopKey: [
      { required: true, message: t('page.ecommerceShopDaily.shopPlaceholder'), trigger: 'change' }
    ],
    statDate: [{ required: true, message: t('page.ecommerceShopDaily.date'), trigger: 'change' }]
  }

  const loadShops = async () => {
    try {
      const all = (await fetchEcommerceShops()) || []
      // 其他店铺日销只维护店铺编辑中创建的自定义店铺
      shops.value = all.filter((shop) => !shop.builtin)
    } catch {
      // 拦截器已提示
    }
  }

  const onImported = () => {
    pageNum.value = 1
    loadList()
  }

  const onDownloadTemplate = async () => {
    if (templateDownloading.value) return
    templateDownloading.value = true
    try {
      const blob = await downloadShopDailyTemplate()
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      saveAs(blob, `${t('page.ecommerceShopDaily.templateFileName')}.xlsx`)
      ElMessage.success(t('page.ecommerceShopDaily.downloadSuccess'))
    } catch {
      // 拦截器已提示
    } finally {
      templateDownloading.value = false
    }
  }

  const loadList = async () => {
    loading.value = true
    try {
      const res = await shopDailyPage({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        startDate: searchForm.value.dateRange?.[0] || undefined,
        endDate: searchForm.value.dateRange?.[1] || undefined,
        shopKey: searchForm.value.shopKey || undefined
      })
      rows.value = res.records || []
      total.value = res.total || 0
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    searchForm.value = { dateRange: null, shopKey: '' }
    pageNum.value = 1
    loadList()
  }

  const onPageChange = (p: number) => {
    pageNum.value = p
    loadList()
  }

  const onSizeChange = (s: number) => {
    pageSize.value = s
    pageNum.value = 1
    loadList()
  }

  const openCreate = () => {
    dialogMode.value = 'create'
    editingId.value = null
    form.shopKey = searchForm.value.shopKey || shops.value[0]?.shopKey || ''
    form.statDate = todayStr()
    form.salesQty = null
    form.salesAmount = null
    form.customerCount = null
    dialogVisible.value = true
  }

  const openEdit = (row: ShopDailyRow) => {
    dialogMode.value = 'edit'
    editingId.value = row.id
    form.shopKey = row.shopKey
    form.statDate = row.statDate
    form.salesQty = row.salesQty
    form.salesAmount = row.salesAmount
    form.customerCount = row.customerCount
    dialogVisible.value = true
  }

  const onSubmit = async () => {
    await formRef.value?.validate()
    saving.value = true
    try {
      const payload = {
        shopKey: form.shopKey,
        statDate: form.statDate,
        salesQty: form.salesQty,
        salesAmount: form.salesAmount,
        customerCount: form.customerCount
      }
      if (dialogMode.value === 'create') {
        await createShopDaily(payload)
        ElMessage.success(t('page.ecommerceShopDaily.createSuccess'))
        pageNum.value = 1
      } else if (editingId.value != null) {
        await updateShopDaily(editingId.value, payload)
        ElMessage.success(t('page.ecommerceShopDaily.saveSuccess'))
      }
      dialogVisible.value = false
      loadList()
    } finally {
      saving.value = false
    }
  }

  const onDelete = async (row: ShopDailyRow) => {
    try {
      await ElMessageBox.confirm(
        t('page.ecommerceShopDaily.deleteConfirm'),
        t('page.common.delete'),
        {
          type: 'warning',
          confirmButtonText: t('page.common.delete'),
          cancelButtonText: t('page.ecommerceCommon.cancel')
        }
      )
    } catch {
      return
    }
    await deleteShopDaily(row.id)
    ElMessage.success(t('page.ecommerceShopDaily.deleteSuccess'))
    loadList()
  }

  onMounted(async () => {
    await loadShops()
    loadList()
  })
</script>

<style lang="scss" scoped>
  .ecommerce-shop-daily {
    .search-card {
      margin-bottom: 12px;
    }

    .shop-alert {
      margin-bottom: 12px;
    }

    .toolbar {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }

    .metric-input {
      width: 100%;
    }

    .pager {
      margin-top: 16px;
      justify-content: flex-end;
    }
  }
</style>
