<template>
  <div class="inventory-box-stock">
    <ImportDialog
      v-model:visible="importVisible"
      @imported="onImported"
      @submitted="onTaskSubmitted"
    />
    <ImportTaskPanel
      ref="taskPanelRef"
      v-model:visible="taskPanelVisible"
      kind="box"
      @finished="onTaskFinished"
    />

    <!-- 搜索栏 -->
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.inventoryBox.keyword')">
          <ElInput
            v-model="searchForm.keyword"
            :placeholder="$t('page.inventoryBox.keywordPlaceholder')"
            clearable
            style="width: 280px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryBox.stockType')">
          <ElSelect
            v-model="searchForm.stockType"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 130px"
          >
            <ElOption v-for="t in stockTypeOptions" :key="t" :label="t" :value="t" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryBox.location')">
          <ElInput
            v-model="searchForm.location"
            :placeholder="$t('page.inventoryBox.locationPlaceholder')"
            clearable
            style="width: 150px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryBox.warehouse')">
          <ElSelect
            v-model="searchForm.warehouseName"
            :placeholder="$t('page.common.all')"
            clearable
            filterable
            style="width: 240px"
          >
            <ElOption v-for="w in warehouseOptions" :key="w" :label="w" :value="w" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <!-- 表格 -->
    <ElCard shadow="never">
            <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch">
        <template #left>
<div class="toolbar">
        <ElSpace>
          <ElButton v-if="canImport" type="success" @click="importVisible = true">
            {{ $t('page.inventoryBox.importExcel') }}
          </ElButton>
          <ElBadge :value="activeTaskCount" :hidden="activeTaskCount === 0" :max="99">
            <ElButton @click="taskPanelVisible = true">
              {{ $t('page.inventoryBox.importTasks') }}
            </ElButton>
          </ElBadge>
        </ElSpace>
        <span class="toolbar__hint">{{ $t('page.inventoryBox.importHint') }}</span>
      </div>
        </template>
</ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable v-loading="loading" :data="rows" border stripe :max-height="maxHeight">
          <ElTableColumn :label="$t('page.inventoryBox.stockType')" width="100">
            <template #default="{ row }">
              <ElTag :type="stockTypeTag(row.stockType)" size="small" effect="plain">
                {{ row.stockType || '-' }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="productCode"
            :label="$t('page.inventoryBox.productCode')"
            width="150"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="productName"
            :label="$t('page.inventoryBox.name')"
            min-width="110"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="colorSpec"
            :label="$t('page.inventoryBox.colorSpec')"
            min-width="200"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="quantity"
            :label="$t('page.inventoryBox.quantity')"
            width="90"
            align="right"
          >
            <template #default="{ row }">
              <span class="qty">{{ row.quantity }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryBox.location')" width="110">
            <template #default="{ row }">{{ row.location || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="warehouseName"
            :label="$t('page.inventoryBox.warehouse')"
            min-width="190"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="systemBoxNo"
            :label="$t('page.inventoryBox.systemBoxNo')"
            width="180"
            show-overflow-tooltip
          />
          <ElTableColumn
            :label="$t('page.inventoryBox.supplier')"
            min-width="130"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ row.supplierName || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.action')" width="80" fixed="right">
            <template #default="{ row }">
              <ElButton link type="primary" @click="openDetail(row)">
                {{ $t('page.common.detail') }}
              </ElButton>
            </template>
          </ElTableColumn>
          <template #empty>
            <ElEmpty :description="$t('page.inventoryBox.empty')" />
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
        :page-sizes="[10, 20, 50, 100]"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </ElCard>

    <!-- 详情 -->
    <ElDialog
      v-model="detailVisible"
      :title="$t('page.inventoryBox.detailTitle')"
      width="820px"
      destroy-on-close
    >
      <ElDescriptions v-if="current" :column="2" border>
        <ElDescriptionsItem v-for="item in detailFields" :key="item.label" :label="item.label">
          {{ item.value }}
        </ElDescriptionsItem>
      </ElDescriptions>
      <template #footer>
        <ElButton @click="detailVisible = false">{{ $t('page.common.close') }}</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElBadge,
    ElButton,
    ElCard,
    ElDescriptions,
    ElDescriptionsItem,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElOption,
    ElPagination,
    ElSelect,
    ElSpace,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { boxStockPage, boxStockWarehouses, type BoxStockItem } from '@/api/inventory'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import ImportDialog from './modules/import-dialog.vue'
  import ImportTaskPanel from '../modules/import-task-panel.vue'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'InventoryBoxStock' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canImport = computed(() => hasPermission('inventory:box-stock:import'))

  const stockTypeOptions = ['仓位', '箱', '暂存位']

  const loading = ref(false)
  const rows = ref<BoxStockItem[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const searchForm = ref<{
    keyword?: string
    stockType?: string
    location?: string
    warehouseName?: string
  }>({})

  const warehouseOptions = ref<string[]>([])

  const importVisible = ref(false)
  const taskPanelVisible = ref(false)
  const taskPanelRef = ref<InstanceType<typeof ImportTaskPanel>>()
  const activeTaskCount = computed(() => taskPanelRef.value?.activeCount ?? 0)

  const detailVisible = ref(false)
  const current = ref<BoxStockItem>()

  const stockTypeTag = (type?: string) => {
    switch (type) {
      case '仓位':
        return 'success'
      case '箱':
        return 'warning'
      case '暂存位':
        return 'info'
      default:
        return 'primary'
    }
  }

  const display = (v?: string | number | null) =>
    v === null || v === undefined || v === '' ? '-' : String(v)

  const formatDateTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')

  const formatMoney = (v?: number | null) =>
    v === null || v === undefined ? '-' : `¥${Number(v).toFixed(2)}`

  const outboundNo = (v?: string | null) => (!v || v === '0' ? '-' : v)

  const detailFields = computed(() => {
    const r = current.value
    if (!r) return []
    return [
      { label: t('page.inventoryBox.stockType'), value: display(r.stockType) },
      { label: t('page.inventoryBox.boxNo'), value: display(r.boxNo) },
      { label: t('page.inventoryBox.productCode'), value: display(r.productCode) },
      { label: t('page.inventoryBox.nationalCode'), value: display(r.nationalCode) },
      { label: t('page.inventoryBox.styleCode'), value: display(r.styleCode) },
      { label: t('page.inventoryBox.supplierStyleNo'), value: display(r.supplierStyleNo) },
      {
        label: t('page.inventoryBox.supplierProductCode'),
        value: display(r.supplierProductCode)
      },
      { label: t('page.inventoryBox.name'), value: display(r.productName) },
      { label: t('page.inventoryBox.productTag'), value: display(r.productTag) },
      { label: t('page.inventoryBox.colorSpec'), value: display(r.colorSpec) },
      { label: t('page.inventoryBox.quantity'), value: String(r.quantity) },
      { label: t('page.inventoryBox.totalVolume'), value: display(r.totalVolume) },
      { label: t('page.inventoryBox.reservedQty'), value: String(r.reservedQty) },
      { label: t('page.inventoryBox.standardBoxQty'), value: display(r.standardBoxQty) },
      { label: t('page.inventoryBox.location'), value: display(r.location) },
      { label: t('page.inventoryBox.locationGroup'), value: display(r.locationGroup) },
      { label: t('page.inventoryBox.warehouse'), value: display(r.warehouseName) },
      { label: t('page.inventoryBox.createdDate'), value: formatDateTime(r.sourceCreatedAt) },
      { label: t('page.inventoryBox.creator'), value: display(r.sourceCreator) },
      { label: t('page.inventoryBox.modifiedDate'), value: formatDateTime(r.sourceModifiedAt) },
      { label: t('page.inventoryBox.boundOutboundNo'), value: outboundNo(r.boundOutboundNo) },
      { label: t('page.inventoryBox.unitPrice'), value: formatMoney(r.unitPrice) },
      { label: t('page.inventoryBox.amount'), value: formatMoney(r.amount) },
      {
        label: t('page.inventoryBox.supplierFromProduct'),
        value: display(r.supplierName)
      },
      { label: t('page.inventoryBox.systemBoxNo'), value: display(r.systemBoxNo) },
      { label: t('page.inventoryBox.batchNo'), value: display(r.batchNo) },
      { label: t('page.inventoryBox.importedAt'), value: formatDateTime(r.importedAt) },
      { label: t('page.inventoryBox.importedBy'), value: display(r.importedBy) }
    ]
  })

  const loadWarehouses = async () => {
    try {
      warehouseOptions.value = (await boxStockWarehouses()) || []
    } catch {
      // 拦截器已提示
    }
  }

  const loadList = async () => {
    loading.value = true
    try {
      const res = await boxStockPage({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        keyword: searchForm.value.keyword?.trim() || undefined,
        stockType: searchForm.value.stockType || undefined,
        location: searchForm.value.location?.trim() || undefined,
        warehouseName: searchForm.value.warehouseName?.trim() || undefined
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
    searchForm.value = {}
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

  const openDetail = (row: BoxStockItem) => {
    current.value = row
    detailVisible.value = true
  }

  const onImported = () => {
    pageNum.value = 1
    loadList()
    loadWarehouses()
  }

  const onTaskSubmitted = () => {
    taskPanelRef.value?.load(true)
  }

  const onTaskFinished = () => {
    pageNum.value = 1
    loadList()
    loadWarehouses()
  }

  onMounted(() => {
    loadList()
    loadWarehouses()
    taskPanelRef.value?.load(true)
  })
</script>

<style lang="scss" scoped>
  .inventory-box-stock {
    .search-card {
      margin-bottom: 12px;
    }

    .toolbar {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;

      &__hint {
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }
    }

    .qty {
      font-weight: 600;
    }

    .pager {
      margin-top: 16px;
      justify-content: flex-end;
    }
  }
</style>
