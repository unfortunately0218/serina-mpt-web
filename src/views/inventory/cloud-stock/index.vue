<template>
  <div class="inventory-cloud-stock">
    <ImportDialog
      v-model:visible="importVisible"
      @imported="onImported"
      @submitted="onTaskSubmitted"
    />
    <ImportTaskPanel
      ref="taskPanelRef"
      v-model:visible="taskPanelVisible"
      kind="cloud"
      @finished="onTaskFinished"
    />

    <!-- 搜索栏 -->
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.inventoryCloud.keyword')">
          <ElInput
            v-model="searchForm.keyword"
            :placeholder="$t('page.inventoryCloud.keywordPlaceholder')"
            clearable
            style="width: 240px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryCloud.brand')">
          <ElInput
            v-model="searchForm.brandName"
            :placeholder="$t('page.inventoryCloud.brandPlaceholder')"
            clearable
            style="width: 150px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryCloud.branch')">
          <ElInput
            v-model="searchForm.branchName"
            :placeholder="$t('page.inventoryCloud.branchPlaceholder')"
            clearable
            style="width: 130px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryCloud.onlyInStock')">
          <ElSwitch v-model="searchForm.onlyInStock" />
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
            {{ $t('page.inventoryCloud.importExcel') }}
          </ElButton>
          <ElBadge :value="activeTaskCount" :hidden="activeTaskCount === 0" :max="99">
            <ElButton @click="taskPanelVisible = true">
              {{ $t('page.inventoryCloud.importTasks') }}
            </ElButton>
          </ElBadge>
        </ElSpace>
        <span class="toolbar__hint">{{ $t('page.inventoryCloud.importHint') }}</span>
      </div>
        </template>
</ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable v-loading="loading" :data="rows" border stripe :max-height="maxHeight">
          <ElTableColumn
            prop="barcode"
            :label="$t('page.inventoryCloud.barcode')"
            min-width="150"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="productName"
            :label="$t('page.inventoryCloud.productName')"
            min-width="260"
            show-overflow-tooltip
          />
          <ElTableColumn
            :label="$t('page.inventoryCloud.brandName')"
            min-width="120"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ row.brandName || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn prop="branchName" :label="$t('page.inventoryCloud.branch')" min-width="90" />
          <ElTableColumn
            :label="$t('page.inventoryCloud.availableStock')"
            min-width="110"
            align="right"
          >
            <template #default="{ row }">
              <span :class="row.availableStock > 0 ? 'stock-positive' : 'stock-zero'">
                {{ row.availableStock }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="southReturnStock"
            :label="$t('page.inventoryCloud.southReturnStock')"
            min-width="120"
            align="right"
          />
          <ElTableColumn
            prop="eastReturnStock"
            :label="$t('page.inventoryCloud.eastReturnStock')"
            min-width="120"
            align="right"
          />
          <template #empty>
            <ElEmpty :description="$t('page.inventoryCloud.empty')" />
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
  </div>
</template>

<script setup lang="ts">
  import {
    ElBadge,
    ElButton,
    ElCard,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElPagination,
    ElSpace,
    ElSwitch,
    ElTable,
    ElTableColumn
  } from 'element-plus'
  import { cloudStockPage, type CloudStockItem } from '@/api/inventory'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import ImportDialog from './modules/import-dialog.vue'
  import ImportTaskPanel from '../modules/import-task-panel.vue'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'InventoryCloudStock' })

  const loading = ref(false)
  const rows = ref<CloudStockItem[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)
  const { hasPermission } = usePermission()
  const canImport = computed(() => hasPermission('inventory:cloud-stock:import'))

  const searchForm = ref<{
    keyword?: string
    brandName?: string
    branchName?: string
    onlyInStock: boolean
  }>({ onlyInStock: false })

  const importVisible = ref(false)
  const taskPanelVisible = ref(false)
  const taskPanelRef = ref<InstanceType<typeof ImportTaskPanel>>()
  const activeTaskCount = computed(() => taskPanelRef.value?.activeCount ?? 0)

  const loadList = async () => {
    loading.value = true
    try {
      const res = await cloudStockPage({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        keyword: searchForm.value.keyword?.trim() || undefined,
        brandName: searchForm.value.brandName?.trim() || undefined,
        branchName: searchForm.value.branchName?.trim() || undefined,
        onlyInStock: searchForm.value.onlyInStock || undefined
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
    searchForm.value = { onlyInStock: false }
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

  const onImported = () => {
    pageNum.value = 1
    loadList()
  }

  const onTaskSubmitted = () => {
    taskPanelRef.value?.load(true)
  }

  const onTaskFinished = () => {
    pageNum.value = 1
    loadList()
  }

  onMounted(() => {
    loadList()
    taskPanelRef.value?.load(true)
  })
</script>

<style lang="scss" scoped>
  .inventory-cloud-stock {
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

    .stock-positive {
      color: var(--el-color-success);
      font-weight: 600;
    }

    .stock-zero {
      color: var(--el-text-color-secondary);
    }

    .pager {
      margin-top: 16px;
      justify-content: flex-end;
    }
  }
</style>
