<template>
  <div class="compass-sales">
    <ImportDialog v-model:visible="importVisible" @imported="onImported" />
    <ImportTaskPanel ref="taskPanelRef" v-model:visible="taskPanelVisible" />

    <!-- 搜索栏 -->
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.compassSales.statDate')">
          <ElDatePicker
            v-model="statDate"
            type="date"
            value-format="YYYY-MM-DD"
            :placeholder="$t('page.compassSales.selectDatePlaceholder')"
            clearable
            :disabled-date="disableFutureDate"
            style="width: 160px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassSales.msn')">
          <ElInput
            v-model="searchForm.msn"
            :placeholder="$t('page.compassSales.msnPlaceholder')"
            clearable
            style="width: 160px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassSales.osn')">
          <ElInput
            v-model="searchForm.osn"
            :placeholder="$t('page.compassSales.osnPlaceholder')"
            clearable
            style="width: 160px"
          />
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
          <ElButton v-if="canImport" type="success" @click="importVisible = true">{{
            $t('page.compassSales.importExcel')
          }}</ElButton>
          <ElBadge :value="activeTaskCount" :hidden="activeTaskCount === 0" :max="99">
            <ElButton @click="taskPanelVisible = true">{{
              $t('page.compassSales.importTasks')
            }}</ElButton>
          </ElBadge>
        </ElSpace>
      </div>
        </template>
</ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable v-loading="loading" :data="rows" border stripe :max-height="maxHeight">
          <ElTableColumn prop="statDate" :label="$t('page.compassSales.statDate')" width="110" />
          <ElTableColumn :label="$t('page.compassSales.listImage')" width="80">
            <template #default="{ row }">
              <CompressedImage
                v-if="row.imageUrl"
                :src="row.imageUrl"
                :preview-src-list="[row.imageUrl]"
                fit="cover"
                class="list-thumb"
              />
              <span v-else class="no-img">{{ $t('page.compassSales.noImage') }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="productName"
            :label="$t('page.compassSales.productName')"
            min-width="200"
            show-overflow-tooltip
          />
          <ElTableColumn prop="msn" :label="$t('page.compassSales.msn')" width="130" />
          <ElTableColumn prop="osn" :label="$t('page.compassSales.osn')" width="120" />
          <ElTableColumn :label="$t('page.compassSales.productStatus')" width="100">
            <template #default="{ row }">
              <ElTag
                size="small"
                :type="row.productStatus === '上架' ? 'success' : 'info'"
                effect="plain"
              >
                {{ row.productStatus || $t('page.compassSales.onSale') }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassSales.firstListedDate')" width="120">
            <template #header>
              <span :title="$t('page.compassSales.firstListedTip')">{{
                $t('page.compassSales.firstListedDate')
              }}</span>
            </template>
            <template #default="{ row }">{{ row.firstListedDate || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassSales.brand')" width="120">
            <template #default="{ row }">{{ row.brandName || row.brandSn || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="salesQty"
            :label="$t('page.compassSales.salesQty')"
            width="90"
            sortable
          />
          <ElTableColumn :label="$t('page.compassSales.salesAmount')" width="110" align="right">
            <template #default="{ row }">
              <span class="sale-price">¥{{ formatAmount(row.salesAmount) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="rejectQty"
            :label="$t('page.compassSales.rejectQty')"
            width="100"
            align="right"
            sortable
          />
          <ElTableColumn :label="$t('page.compassSales.rejectAmount')" width="110" align="right">
            <template #default="{ row }">¥{{ formatAmount(row.rejectAmount) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassSales.rejectRate')" width="90" align="right">
            <template #default="{ row }">
              <span class="reject-rate">{{ formatRate(rejectRate(row)) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="exposureUv"
            :label="$t('page.compassSales.exposureUv')"
            width="100"
            align="right"
          />
          <ElTableColumn
            prop="detailUv"
            :label="$t('page.compassSales.detailUv')"
            width="100"
            align="right"
          />
          <ElTableColumn :label="$t('page.compassSales.clickRate')" width="90" align="right">
            <template #default="{ row }">{{ formatRate(clickRate(row)) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassSales.exposureUvValue')" width="110" align="right">
            <template #default="{ row }"
              >¥{{ formatAmount(uvValue(row.salesAmount, row.exposureUv)) }}</template
            >
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassSales.detailUvValue')" width="110" align="right">
            <template #default="{ row }"
              >¥{{ formatAmount(uvValue(row.salesAmount, row.detailUv)) }}</template
            >
          </ElTableColumn>
          <ElTableColumn
            prop="favoriteCount"
            :label="$t('page.compassSales.favoriteCount')"
            width="90"
            align="right"
          />
          <ElTableColumn
            prop="cartUv"
            :label="$t('page.compassSales.cartUv')"
            width="90"
            align="right"
          />
          <ElTableColumn
            prop="interestCount"
            :label="$t('page.compassSales.interestCount')"
            width="100"
            align="right"
          />
          <ElTableColumn
            prop="customerCount"
            :label="$t('page.compassSales.customerCount')"
            width="90"
            align="right"
          />
          <ElTableColumn
            prop="brandNewCustomerCount"
            :label="$t('page.compassSales.brandNewCustomerCount')"
            width="100"
            align="right"
          />
          <ElTableColumn
            prop="onSaleStock"
            :label="$t('page.compassSales.onSaleStock')"
            width="90"
            align="right"
          />
          <ElTableColumn :label="$t('page.compassSales.goodsType')" width="140">
            <template #default="{ row }">
              <template v-if="row.goodsType">
                <ElTag
                  v-for="(t, i) in splitTags(row.goodsType)"
                  :key="i"
                  size="small"
                  class="tag-item"
                  type="info"
                >
                  {{ t }}
                </ElTag>
              </template>
              <span v-else class="no-img">-</span>
            </template>
          </ElTableColumn>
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
    ElCard,
    ElForm,
    ElFormItem,
    ElInput,
    ElDatePicker,
    ElButton,
    ElSpace,
    ElTable,
    ElTableColumn,
    ElTag,
    ElBadge,
    ElPagination
  } from 'element-plus'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { salesPage, type CompassSkuSales } from '@/api/compass'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'
  import ImportDialog from './modules/import-dialog.vue'
  import ImportTaskPanel from './modules/import-task-panel.vue'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'CompassSalesDetail' })

  const loading = ref(false)
  const rows = ref<CompassSkuSales[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const statDate = ref<string | null>(null)

  const searchForm = ref<{ msn?: string; osn?: string }>({})

  const { hasPermission } = usePermission()
  const canImport = computed(() => hasPermission('compass:sales:import'))

  const importVisible = ref(false)
  const taskPanelVisible = ref(false)
  const taskPanelRef = ref<InstanceType<typeof ImportTaskPanel>>()
  const activeTaskCount = computed(() => taskPanelRef.value?.activeCount ?? 0)
  const pageStaleStore = usePageStaleStore()

  const splitTags = (raw: string) =>
    raw
      .split(/[,，;；、/|]/)
      .map((t) => t.trim())
      .filter(Boolean)

  const disableFutureDate = (time: Date) => time.getTime() > Date.now()

  const formatAmount = (v: number) => (Number.isFinite(v) ? v.toFixed(2) : '0.00')

  const clickRate = (row: CompassSkuSales) =>
    row.exposureUv > 0 ? (row.detailUv / row.exposureUv) * 100 : 0

  const rejectRate = (row: CompassSkuSales) =>
    row.salesQty > 0 ? (Number(row.rejectQty ?? 0) / row.salesQty) * 100 : 0

  const uvValue = (amount: number, uv: number) => (uv > 0 ? amount / uv : 0)

  const formatRate = (v: number) => `${v.toFixed(2)}%`

  const loadList = async () => {
    loading.value = true
    try {
      const res = await salesPage({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        startDate: statDate.value || undefined,
        endDate: statDate.value || undefined,
        msn: searchForm.value.msn?.trim() || undefined,
        osn: searchForm.value.osn?.trim() || undefined
      })
      rows.value = res.records || []
      total.value = res.total || 0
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
    statDate.value = null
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
    pageStaleStore.mark(PAGE_STALE_KEYS.compassAnalysis)
    loadList()
    taskPanelRef.value?.load()
  }

  onMounted(() => {
    loadList()
  })
</script>

<style lang="scss" scoped>
  .compass-sales {
    .search-card {
      margin-bottom: 12px;
    }

    .toolbar {
      margin-bottom: 12px;
    }

    .list-thumb {
      width: 48px;
      height: 60px;
      border-radius: var(--art-radius-xs);
    }

    .no-img {
      color: var(--el-text-color-secondary);
      font-size: 12px;
    }

    .sale-price {
      color: var(--el-color-danger);
      font-weight: 600;
    }

    .reject-rate {
      color: var(--el-color-warning);
      font-weight: 600;
    }

    .tag-item {
      margin-right: 4px;
      margin-bottom: 2px;
    }

    .pager {
      margin-top: 16px;
      justify-content: flex-end;
    }
  }
</style>
