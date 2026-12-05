<!-- 电商数据：唯品会站外销售明细 -->
<template>
  <div class="vip-external-page art-full-height">
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.ecommerceVipExternal.dateRange')">
          <ElDatePicker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :start-placeholder="$t('page.ecommerceVipExternal.startDate')"
            :end-placeholder="$t('page.ecommerceVipExternal.endDate')"
            style="width: 280px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceVipExternal.channel')">
          <ElSelect
            v-model="searchForm.channelName"
            clearable
            filterable
            :placeholder="$t('page.ecommerceVipExternal.channelPlaceholder')"
            style="width: 170px"
          >
            <ElOption
              v-for="channel in channelOptions"
              :key="channel"
              :label="channel"
              :value="channel"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceVipExternal.keyword')">
          <ElInput
            v-model="searchForm.keyword"
            :placeholder="$t('page.ecommerceVipExternal.keywordPlaceholder')"
            clearable
            style="width: 240px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{
            $t('page.ecommerceVipExternal.query')
          }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.ecommerceVipExternal.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElCard class="table-card" shadow="never">
      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="loadData"
      >
        <template #left>
          <ElButton v-if="canImport" type="success" @click="openImport">
            {{ $t('page.ecommerceVipExternal.importExcel') }}
          </ElButton>
        </template>
      </ArtTableHeader>

      <div ref="tableWrapRef" class="table-wrap">
        <ElTable v-loading="loading" :data="rows" border stripe :max-height="maxHeight">
          <ElTableColumn
            prop="statDate"
            :label="$t('page.ecommerceVipExternal.statDate')"
            width="110"
            fixed="left"
          />
          <ElTableColumn
            prop="channelName"
            :label="$t('page.ecommerceVipExternal.channelName')"
            width="130"
            fixed="left"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="productId"
            :label="$t('page.ecommerceVipExternal.productId')"
            width="160"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="msn"
            :label="$t('page.ecommerceVipExternal.msn')"
            width="140"
            show-overflow-tooltip
          />
          <ElTableColumn
            :label="$t('page.ecommerceVipExternal.productName')"
            min-width="260"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ row.productName || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceVipExternal.category')"
            width="120"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ row.categoryName || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="salesQty"
            :label="$t('page.ecommerceVipExternal.salesQty')"
            width="90"
            align="right"
            sortable
          />
          <ElTableColumn
            :label="$t('page.ecommerceVipExternal.salesAmount')"
            width="120"
            align="right"
            sortable
            prop="salesAmount"
          >
            <template #default="{ row }">¥{{ formatMoney(row.salesAmount) }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="customerCount"
            :label="$t('page.ecommerceVipExternal.customerCount')"
            width="100"
            align="right"
          />
          <ElTableColumn
            :label="$t('page.ecommerceVipExternal.netSalesAmount')"
            width="120"
            align="right"
          >
            <template #default="{ row }">¥{{ formatMoney(row.netSalesAmount) }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="returnQty"
            :label="$t('page.ecommerceVipExternal.returnQty')"
            width="100"
            align="right"
          />
          <ElTableColumn
            prop="rejectQty"
            :label="$t('page.ecommerceVipExternal.rejectQty')"
            width="100"
            align="right"
          />
          <ElTableColumn
            :label="$t('page.ecommerceVipExternal.returnRate')"
            width="100"
            align="right"
          >
            <template #default="{ row }">{{ formatRate(row.returnRate) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceVipExternal.rejectRate')"
            width="100"
            align="right"
          >
            <template #default="{ row }">{{ formatRate(row.rejectRate) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceVipExternal.productLink')"
            width="100"
            align="center"
          >
            <template #default="{ row }">
              <a
                v-if="row.productLink"
                class="product-link"
                :href="row.productLink"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ $t('page.ecommerceVipExternal.productLink') }}
              </a>
              <span v-else>-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceVipExternal.importedAt')"
            width="170"
          >
            <template #default="{ row }">{{ formatDateTime(row.importedAt) }}</template>
          </ElTableColumn>
          <template #empty>
            <ElEmpty :description="$t('page.ecommerceVipExternal.empty')" :image-size="120" />
          </template>
        </ElTable>

        <div class="pager">
          <ElPagination
            background
            layout="total, sizes, prev, pager, next, jumper"
            :total="total"
            :page-size="pageSize"
            :current-page="pageNum"
            :page-sizes="[10, 20, 50, 100]"
            @size-change="onSizeChange"
            @current-change="onCurrentChange"
          />
        </div>
      </div>
    </ElCard>

    <ElDialog
      v-model="importState.visible"
      :title="$t('page.ecommerceVipExternal.importTitle')"
      width="640px"
      destroy-on-close
      @closed="resetImport"
    >
      <p class="import-hint">{{ $t('page.ecommerceVipExternal.importHint') }}</p>
      <ElUpload
        v-model:file-list="importState.files"
        drag
        :auto-upload="false"
        :limit="1"
        accept=".xlsx,.xls"
        :on-change="onFileChange"
        :on-remove="onFileRemove"
        :on-exceed="onFileExceed"
      >
        <div class="upload-inner">
          <div>{{ $t('page.ecommerceVipExternal.importDrop') }}</div>
          <div class="upload-tip">{{ $t('page.ecommerceVipExternal.importTip') }}</div>
        </div>
      </ElUpload>

      <ElAlert
        v-if="importState.result"
        class="mt-4"
        :type="importState.result.success ? 'success' : 'error'"
        :closable="false"
        show-icon
        :title="importState.result.message"
      >
        <ul v-if="importState.result.errors?.length" class="import-errors">
          <li v-for="(err, idx) in importState.result.errors" :key="idx">{{ err }}</li>
        </ul>
      </ElAlert>

      <template #footer>
        <ElButton @click="importState.visible = false">{{ $t('common.cancel') }}</ElButton>
        <ElButton
          type="primary"
          :loading="importState.importing"
          :disabled="!importState.file || importState.importing"
          @click="submitImport"
        >
          {{ $t('page.ecommerceVipExternal.startImport') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue'
  import {
    ElAlert,
    ElButton,
    ElCard,
    ElDatePicker,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElMessage,
    ElOption,
    ElPagination,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElUpload,
    type UploadFile
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    fetchVipExternalSalesChannels,
    fetchVipExternalSalesPage,
    importVipExternalSales,
    type DailyImportResult,
    type VipExternalSalesDetailRow
  } from '@/api/ecommerce'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'

  defineOptions({ name: 'EcommerceVipExternalSales' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canImport = computed(
    () =>
      hasPermission('compass:sales:external:import') ||
      hasPermission('ecommerce:daily-report:edit') ||
      hasPermission('ecommerce:shop-daily:import')
  )

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight, recompute: recomputeTable } = useTableAutoHeight(tableWrapRef)

  const rows = ref<VipExternalSalesDetailRow[]>([])
  const loading = ref(false)
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const channelOptions = ref<string[]>([])
  const dateRange = ref<[string, string] | null>(null)
  const searchForm = reactive({
    channelName: '',
    keyword: ''
  })

  const formatMoney = (value?: number) =>
    value == null || Number.isNaN(Number(value))
      ? '-'
      : Number(value).toLocaleString('zh-CN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })

  const formatRate = (value?: number) =>
    value == null || Number.isNaN(Number(value)) ? '-' : `${Number(value).toFixed(2)}%`

  const formatDateTime = (value?: string) => (value ? value.replace('T', ' ').slice(0, 19) : '-')

  const loadChannels = async () => {
    try {
      channelOptions.value = await fetchVipExternalSalesChannels()
    } catch {
      channelOptions.value = []
    }
  }

  const loadData = async () => {
    loading.value = true
    try {
      const page = await fetchVipExternalSalesPage({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        startDate: dateRange.value?.[0],
        endDate: dateRange.value?.[1],
        channelName: searchForm.channelName.trim() || undefined,
        keyword: searchForm.keyword.trim() || undefined
      })
      rows.value = page.records
      total.value = page.total
      recomputeTable()
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadData()
  }

  const onReset = () => {
    dateRange.value = null
    searchForm.channelName = ''
    searchForm.keyword = ''
    pageNum.value = 1
    loadData()
  }

  const onSizeChange = (size: number) => {
    pageSize.value = size
    pageNum.value = 1
    loadData()
  }

  const onCurrentChange = (page: number) => {
    pageNum.value = page
    loadData()
  }

  const importState = reactive({
    visible: false,
    importing: false,
    files: [] as UploadFile[],
    file: undefined as File | undefined,
    result: undefined as DailyImportResult | undefined
  })

  const openImport = () => {
    importState.result = undefined
    importState.file = undefined
    importState.files = []
    importState.visible = true
  }

  const onFileChange = (file: UploadFile) => {
    importState.file = file.raw
    importState.result = undefined
  }

  const onFileRemove = () => {
    importState.file = undefined
  }

  const onFileExceed = (files: File[]) => {
    const file = files[0]
    if (!file) return
    importState.files = [
      {
        name: file.name,
        size: file.size,
        uid: Date.now(),
        status: 'ready',
        raw: file
      } as UploadFile
    ]
    importState.file = file
    importState.result = undefined
  }

  const submitImport = async () => {
    if (!importState.file) return
    importState.importing = true
    importState.result = undefined
    try {
      const result = await importVipExternalSales(importState.file)
      importState.result = result
      if (result.success) {
        ElMessage.success(result.message)
        pageNum.value = 1
        await loadData()
      }
    } catch (e: any) {
      // 异步导入失败会抛出执行错误信息（任务 FAILED / 超时）
      ElMessage.error(e?.message || '导入站外销售明细失败')
    } finally {
      importState.importing = false
    }
  }

  const resetImport = () => {
    importState.files = []
    importState.file = undefined
    importState.result = undefined
    importState.importing = false
  }

  onMounted(() => {
    void loadChannels()
    loadData()
  })
</script>

<style scoped>
  .vip-external-page {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .search-card {
    flex: none;
    margin-bottom: 12px;
  }

  .table-card {
    flex: 1;
    min-height: 0;
  }

  .table-card :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .table-wrap {
    flex: 1;
    min-height: 0;
  }

  .pager {
    display: flex;
    justify-content: flex-end;
    margin-top: 12px;
  }

  .import-hint {
    margin: 0 0 12px;
    color: var(--el-text-color-regular);
    line-height: 1.6;
  }

  .upload-inner {
    padding: 12px 0;
  }

  .upload-tip {
    margin-top: 6px;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .import-errors {
    max-height: 140px;
    margin: 8px 0 0;
    padding-left: 18px;
    overflow: auto;
    color: var(--el-color-danger);
    line-height: 1.6;
  }

  .vip-external-page .el-table {
    width: 100%;
  }

  .product-link {
    color: var(--el-color-primary);
    text-decoration: none;
  }

  .product-link:hover {
    text-decoration: underline;
  }
</style>
