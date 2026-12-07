<template>
  <div class="stockout-forecast">
    <ElCard class="filter-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.inventoryForecast.warehouse')">
          <ElSelect
            v-model="searchForm.warehouse"
            style="width: 280px"
            filterable
            @change="onWarehouseChange"
          >
            <ElOption
              v-for="item in warehouseOptions"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.salesWindow')">
          <ElSelect v-model="searchForm.windowDays" style="width: 120px" @change="onSearch">
            <ElOption
              v-for="d in WINDOW_OPTIONS"
              :key="d"
              :label="$t('page.inventoryForecast.windowDays', { days: d })"
              :value="d"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.osn')">
          <BatchSearchInput
            v-model="searchForm.osn"
            :title="$t('page.inventoryForecast.osn')"
            :placeholder="$t('page.inventoryForecast.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.msn')">
          <BatchSearchInput
            v-model="searchForm.msn"
            :title="$t('page.inventoryForecast.msn')"
            :placeholder="$t('page.inventoryForecast.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.productName')">
          <ElInput
            v-model="searchForm.name"
            :placeholder="$t('page.inventoryForecast.productNamePlaceholder')"
            clearable
            style="width: 150px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.category')">
          <ElSelect
            v-model="searchForm.category"
            :placeholder="$t('page.inventoryForecast.categoryPlaceholder')"
            clearable
            filterable
            multiple
            collapse-tags
            collapse-tags-tooltip
            style="width: 200px"
            @change="onSearch"
          >
            <ElOption v-for="c in categories" :key="c" :label="c" :value="c" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.remark')">
          <ElInput
            v-model="searchForm.remark"
            :placeholder="$t('page.inventoryForecast.remarkPlaceholder')"
            clearable
            style="width: 150px"
            @keyup.enter="onSearch"
            @clear="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.status')">
          <ElSelect
            v-model="searchForm.status"
            :placeholder="$t('page.inventoryForecast.statusPlaceholder')"
            clearable
            style="width: 130px"
            @change="onSearch"
          >
            <ElOption :label="$t('page.inventoryForecast.outOfStock')" value="OUT_OF_STOCK" />
            <ElOption :label="$t('page.inventoryForecast.lowStock')" value="LOW_STOCK" />
            <ElOption :label="$t('page.inventoryForecast.normal')" value="NORMAL" />
            <ElOption :label="$t('page.inventoryForecast.ignoredStatus')" value="IGNORED" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>

      <div class="meta-line">
        <span v-if="statStart && statEnd">
          {{
            $t('page.inventoryForecast.salesRange', {
              start: statStart,
              end: statEnd,
              days: searchForm.windowDays
            })
          }}
        </span>
        <span v-else>{{ $t('page.inventoryForecast.noSalesData') }}</span>
        <span>
          {{
            $t('page.inventoryForecast.stockScope', {
              name: forecast?.warehouseName || searchForm.warehouse
            })
          }}
        </span>
        <span v-if="summary.excludedNoSalesCount > 0">
          {{
            $t('page.inventoryForecast.excludedNoSales', {
              count: summary.excludedNoSalesCount
            })
          }}
        </span>
      </div>
    </ElCard>

    <ElCard shadow="never">
      <div class="summary-cards">
        <div class="stat-card" :class="{ active: activeStatus === '' }" @click="filterByStatus('')">
          <div class="stat-value">{{ formatInt(summary.totalCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.totalMsn') }}</div>
        </div>
        <div
          class="stat-card danger"
          :class="{ active: activeStatus === 'OUT_OF_STOCK' }"
          @click="filterByStatus('OUT_OF_STOCK')"
        >
          <div class="stat-value">{{ formatInt(summary.outOfStockCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.outOfStock') }}</div>
        </div>
        <div
          class="stat-card warning"
          :class="{ active: activeStatus === 'LOW_STOCK' }"
          @click="filterByStatus('LOW_STOCK')"
        >
          <div class="stat-value">{{ formatInt(summary.lowStockCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.lowStock') }}</div>
        </div>
        <div
          class="stat-card success"
          :class="{ active: activeStatus === 'NORMAL' }"
          @click="filterByStatus('NORMAL')"
        >
          <div class="stat-value">{{ formatInt(summary.normalCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.normalSellable') }}</div>
        </div>
        <div class="stat-card plain">
          <div class="stat-value">{{ formatInt(summary.totalStock) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.totalStock') }}</div>
        </div>
        <div
          class="stat-card ignored"
          :class="{ active: activeStatus === 'IGNORED' }"
          @click="filterByStatus('IGNORED')"
        >
          <div class="stat-value">{{ formatInt(summary.ignoredCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.ignoredStatus') }}</div>
        </div>
      </div>

      <div class="table-tip">
        {{ $t('page.inventoryForecast.calcTip') }}
      </div>

      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch"
      >
        <template #left>
          <div class="toolbar">
            <ElSpace>
              <ElTag
                v-if="selectedRows.length"
                class="selection-count"
                type="primary"
                effect="plain"
              >
                {{ $t('page.inventoryForecast.selectedRows', { count: selectedRows.length }) }}
              </ElTag>
              <ElButton :disabled="!selectedRows.length" @click="ignoreSelected(true)">
                {{ $t('page.inventoryForecast.ignoreSelected') }}
              </ElButton>
              <ElButton :disabled="!selectedRows.length" @click="ignoreSelected(false)">
                {{ $t('page.inventoryForecast.unignoreSelected') }}
              </ElButton>
              <ElButton :disabled="!selectedRows.length" @click="batchUnreplenishable">
                {{ $t('page.inventoryForecast.batchUnreplenishable') }}
              </ElButton>
              <ElButton type="primary" plain :loading="exporting" @click="exportDetail">
                {{ $t('page.inventoryForecast.exportDetail') }}
              </ElButton>
            </ElSpace>
          </div>
        </template>
      </ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable
          v-loading="loading"
          :data="rows"
          border
          stripe
          row-key="msn"
          :max-height="maxHeight"
          :default-sort="{ prop: 'sellableDays', order: 'ascending' }"
          @sort-change="onSortChange"
          @selection-change="onSelectionChange"
          @cell-click="onCellClick"
        >
          <ElTableColumn type="selection" width="44" />
          <ElTableColumn
            :label="$t('page.inventoryForecast.imageColumn')"
            min-width="58"
            align="center"
            class-name="image-col"
          >
            <template #default="{ row }">
              <ElImage
                v-if="row.imageUrl"
                :src="thumbOf(row)"
                :preview-src-list="[resolveAssetUrl(row.imageUrl)]"
                preview-teleported
                fit="cover"
                class="msn-thumb"
              />
              <div v-else class="msn-thumb no-img">
                {{ $t('page.inventoryForecast.noImage') }}
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="msn"
            :label="$t('page.inventoryForecast.msn')"
            min-width="116"
            sortable="custom"
          >
            <template #default="{ row }">
              <span class="msn-code">{{ row.msn }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.productNameColumn')" min-width="168">
            <template #default="{ row }">
              <div class="msn-name">{{ row.productName || '-' }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="osn"
            :label="$t('page.inventoryForecast.osn')"
            min-width="86"
            sortable="custom"
          />
          <ElTableColumn
            prop="categoryName"
            :label="$t('page.inventoryForecast.categoryL3')"
            min-width="76"
            show-overflow-tooltip
          />
          <ElTableColumn :label="$t('page.inventoryForecast.remark')" min-width="150">
            <template #default="{ row }">
              <ElInput
                v-if="remarkEditingMsn === row.msn"
                :ref="setRemarkInputRef"
                v-model="remarkDraft"
                size="small"
                maxlength="500"
                :placeholder="$t('page.inventoryForecast.remarkInputPlaceholder')"
                @keyup.enter="saveRemark(row)"
                @keyup.esc="cancelRemark"
                @blur="saveRemark(row)"
              />
              <div
                v-else
                class="remark-cell"
                :class="{ 'is-empty': !row.remark }"
                :title="row.remark || ''"
                @click="startRemarkEdit(row)"
              >
                {{ row.remark || $t('page.inventoryForecast.remarkInputPlaceholder') }}
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="totalStock"
            :label="$t('page.inventoryForecast.stockBreakdown')"
            min-width="200"
            sortable="custom"
          >
            <template #default="{ row }">
              <div class="stock-cell">
                <strong>{{ row.totalStock }}</strong>
                <span class="stock-cell__detail">
                  {{ $t('page.inventoryForecast.mainStock') }} {{ row.mainStock }} ·
                  {{ $t('page.inventoryForecast.purchaseStock') }} {{ row.purchaseStock }} ·
                  {{ $t('page.inventoryForecast.tmallStock') }} {{ row.tmallStock ?? 0 }} ·
                  {{ $t('page.inventoryForecast.cloudStock') }} {{ row.cloudStock }}
                </span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="salesQty"
            :label="$t('page.inventoryForecast.salesAndDaily')"
            min-width="96"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              <div class="sales-cell">
                <ElPopover
                  placement="top"
                  :width="260"
                  trigger="hover"
                  popper-class="sales-detail-popper"
                  :disabled="!row.platformSales?.length"
                >
                  <template #reference>
                    <strong class="sales-cell__qty">{{ row.salesQty }}</strong>
                  </template>
                  <div class="mini-table">
                    <div class="mini-table__head">
                      <span>{{ $t('page.inventoryForecast.shopColumn') }}</span>
                      <span>{{ $t('page.inventoryForecast.salesQtyColumn') }}</span>
                    </div>
                    <div class="mini-table__body">
                      <div
                        v-for="p in row.platformSales"
                        :key="`${p.platform}|${p.shopName || ''}`"
                        class="mini-table__row"
                      >
                        <span class="mini-table__shop-cell">
                          <span class="mini-table__shop">{{ p.shopName || p.platform }}</span>
                          <span v-if="p.shopName" class="mini-table__sub">{{ p.platform }}</span>
                        </span>
                        <strong>{{ p.quantity }}</strong>
                      </div>
                    </div>
                  </div>
                </ElPopover>
                <span>{{ $t('page.inventoryForecast.dailyShort') }} {{ fmt(row.dailySales) }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="sellableDays"
            :label="$t('page.inventoryForecast.sellableDays')"
            min-width="78"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              <span :class="['days-value', statusClass(row.status)]">
                {{ fmt(row.sellableDays) }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="leadTimeDays"
            :label="$t('page.inventoryForecast.leadTimeDays')"
            min-width="92"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              <span
                v-if="leadEditingMsn === row.msn"
                class="lead-edit-host is-editing"
                @keydown.enter.prevent="saveLeadTime"
                @keydown.esc.prevent="cancelLeadTime"
              >
                <ElInputNumber
                  v-model="leadDraft"
                  :min="0"
                  :max="365"
                  :precision="0"
                  size="small"
                  controls-position="right"
                  class="lead-edit__number"
                />
              </span>
              <span
                v-else
                class="lead-value"
                :title="$t('page.inventoryForecast.leadEditHint')"
                @click.stop="startLeadEdit(row)"
              >
                {{ $t('page.inventoryForecast.leadTimeValue', { days: row.leadTimeDays }) }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="replenishMoq"
            :label="$t('page.inventoryForecast.replenishMoq')"
            min-width="72"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              {{ row.productId ? (row.replenishMoq ?? 0) : '-' }}
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.barcode')" min-width="58" align="center">
            <template #default="{ row }">
              {{ row.barcodeCount }}
              <span v-if="row.outOfStockBarcodeCount" class="out-count">
                /{{ row.outOfStockBarcodeCount }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.inventoryForecast.status')"
            min-width="76"
            fixed="right"
          >
            <template #default="{ row }">
              <ElTag v-if="row.ignored" type="info" size="small">
                {{ $t('page.inventoryForecast.ignoredStatus') }}
              </ElTag>
              <ElTag v-else :type="statusType(row.status)" size="small">
                {{ statusLabel(row.status) }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.inventoryForecast.actionColumn')"
            min-width="132"
            fixed="right"
            align="center"
          >
            <template #default="{ row }">
              <div class="action-cell">
                <ElButton link type="primary" size="small" @click="openBarcodeDetail(row)">
                  {{ $t('page.inventoryForecast.stockDetail') }}
                </ElButton>
                <ElButton
                  link
                  :type="row.replenishable === false ? 'success' : 'danger'"
                  size="small"
                  @click="toggleReplenishable(row)"
                >
                  {{
                    row.replenishable === false
                      ? $t('page.inventoryForecast.setReplenishable')
                      : $t('page.inventoryForecast.setUnreplenishable')
                  }}
                </ElButton>
              </div>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>

      <ElDialog
        v-model="detailVisible"
        :title="detailTitle"
        width="780px"
        align-center
        append-to-body
      >
        <div class="detail-tip">{{ $t('page.inventoryForecast.barcodeDetailTip') }}</div>
        <ElTable
          v-if="detailBarcodes.length"
          v-loading="detailLoading"
          :data="detailBarcodes"
          size="small"
          border
          max-height="440"
        >
          <ElTableColumn
            prop="barcode"
            :label="$t('page.inventoryForecast.barcode')"
            min-width="200"
          />
          <ElTableColumn
            prop="mainStock"
            :label="$t('page.inventoryForecast.mainStock')"
            width="90"
            align="right"
          />
          <ElTableColumn
            prop="purchaseStock"
            :label="$t('page.inventoryForecast.purchaseStock')"
            width="96"
            align="right"
          />
          <ElTableColumn
            prop="tmallStock"
            :label="$t('page.inventoryForecast.tmallStock')"
            width="96"
            align="right"
          />
          <ElTableColumn
            prop="cloudStock"
            :label="$t('page.inventoryForecast.cloudStock')"
            width="104"
            align="right"
          />
          <ElTableColumn
            prop="totalStock"
            :label="$t('page.inventoryForecast.totalSellable')"
            width="96"
            align="right"
          />
          <ElTableColumn :label="$t('page.inventoryForecast.barcodeStatus')" width="110">
            <template #default="{ row: bc }">
              <ElTag :type="statusType(bc.status)" size="small">
                {{ barcodeStatusLabel(bc.status) }}
              </ElTag>
            </template>
          </ElTableColumn>
        </ElTable>
        <div v-else v-loading="detailLoading" class="barcode-empty">
          {{ detailLoading ? $t('page.inventoryForecast.loadingBarcode') : $t('page.inventoryForecast.noStockRecord') }}
        </div>
        <template #footer>
          <ElButton @click="detailVisible = false">
            {{ $t('page.inventoryForecast.closeDialog') }}
          </ElButton>
        </template>
      </ElDialog>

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
    ElSelect,
    ElOption,
    ElInput,
    ElInputNumber,
    ElButton,
    ElTable,
    ElTableColumn,
    ElTag,
    ElPagination,
    ElImage,
    ElMessage,
    ElMessageBox
  } from 'element-plus'
  import {
    pageStockoutForecast,
    getStockoutBarcodes,
    getStockoutWarehouses,
    setStockoutIgnored,
    setStockoutRemark,
    updateStockoutReplenish,
    exportStockoutForecast,
    type StockoutForecastPage,
    type StockoutForecastSummary,
    type StockoutMsnRow,
    type StockoutStatus,
    type StockoutStatusFilter,
    type StockoutBarcodeView,
    type WarehouseOption
  } from '@/api/stockout-forecast'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { useI18n } from 'vue-i18n'
  import { resolveAssetUrl } from '@/utils/asset'
  import { compressImage } from '@/utils/image-compress'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  defineOptions({ name: 'InventoryStockoutForecast' })

  const { t } = useI18n()

  const WINDOW_OPTIONS = [7, 14, 30]
  const EMPTY_SUMMARY: StockoutForecastSummary = {
    totalCount: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
    normalCount: 0,
    totalStock: 0,
    salesQty: 0,
    excludedNoSalesCount: 0,
    ignoredCount: 0
  }

  const loading = ref(false)
  const exporting = ref(false)
  const forecast = ref<StockoutForecastPage | null>(null)
  const rows = computed(() => forecast.value?.records ?? [])
  const total = computed(() => forecast.value?.total ?? 0)
  const summary = computed(() => forecast.value?.summary ?? EMPTY_SUMMARY)
  const categories = computed(() => forecast.value?.categories ?? [])
  const statStart = computed(() => forecast.value?.statStart || '')
  const statEnd = computed(() => forecast.value?.statEnd || '')

  const pageNum = ref(1)
  const pageSize = ref(20)
  const sortBy = ref('sellableDays')
  const sortOrder = ref<'asc' | 'desc'>('asc')
  const warehouseOptions = ref<WarehouseOption[]>([])
  const DEFAULT_WAREHOUSE = 'VIP:主仓'
  const searchForm = ref<{
    windowDays: number
    osn: string[]
    msn: string[]
    name: string
    category: string[]
    status?: StockoutStatusFilter | ''
    warehouse: string
    remark: string
  }>({
    windowDays: 7,
    osn: [],
    msn: [],
    name: '',
    category: [],
    status: '',
    warehouse: DEFAULT_WAREHOUSE,
    remark: ''
  })

  const selectedRows = ref<StockoutMsnRow[]>([])

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight, recompute } = useTableAutoHeight(tableWrapRef)

  /** 库存明细弹窗 */
  const detailVisible = ref(false)
  const detailLoading = ref(false)
  const detailRow = ref<StockoutMsnRow>()
  const detailView = ref<StockoutBarcodeView>()
  const detailBarcodes = computed(() => detailView.value?.barcodes ?? [])
  const detailTitle = computed(() => {
    const row = detailRow.value
    if (!row) return t('page.inventoryForecast.barcodeDetail')
    const name = row.productName ? ` · ${row.productName}` : ''
    return `${t('page.inventoryForecast.barcodeDetail')} · ${row.msn}${name}`
  })

  const activeStatus = computed(() => searchForm.value.status || '')

  const formatInt = (v?: number | null) =>
    Number.isFinite(Number(v)) ? Number(v).toLocaleString('zh-CN') : '0'
  const fmt = (v?: number | null) => {
    const n = Number(v)
    if (!Number.isFinite(n)) return '0'
    return n
      .toFixed(2)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '')
  }

  /** 列表缩略图：前端 canvas 重采样到 40×52（按屏幕像素比放大），避免原图直接缩小产生锯齿 */
  const thumbSrc = reactive<Record<string, string>>({})
  const thumbLoading = new Set<string>()
  const thumbOf = (row: StockoutMsnRow) => {
    if (!row.imageUrl) return ''
    const url = resolveAssetUrl(row.imageUrl)
    const cached = thumbSrc[url]
    if (cached) return cached
    if (!thumbLoading.has(url)) {
      thumbLoading.add(url)
      compressImage(url, 40, 52)
        .then((data) => {
          thumbSrc[url] = data || url
        })
        .catch(() => {
          thumbSrc[url] = url
        })
        .finally(() => thumbLoading.delete(url))
    }
    // 压缩完成前先显示原图，避免列表出现空白格
    return url
  }

  const statusLabel = (status: StockoutStatus) => {
    if (status === 'OUT_OF_STOCK') return t('page.inventoryForecast.outOfStock')
    if (status === 'LOW_STOCK') return t('page.inventoryForecast.lowStock')
    return t('page.inventoryForecast.normal')
  }
  const barcodeStatusLabel = (status: StockoutStatus) => {
    if (status === 'OUT_OF_STOCK') return t('page.inventoryForecast.outOfStock')
    if (status === 'LOW_STOCK') return t('page.inventoryForecast.lowStock')
    return t('page.inventoryForecast.inStock')
  }
  const statusType = (status: StockoutStatus) => {
    if (status === 'OUT_OF_STOCK') return 'danger'
    if (status === 'LOW_STOCK') return 'warning'
    return 'success'
  }
  const statusClass = (status: StockoutStatus) => {
    if (status === 'OUT_OF_STOCK') return 'danger'
    if (status === 'LOW_STOCK') return 'warning'
    return 'normal'
  }

  const loadWarehouses = async () => {
    try {
      const list = await getStockoutWarehouses()
      // 合并项已下线，即便后端仍返回也让其不出现
      const mine = (list ?? []).filter((o) => o.code !== 'ALL')
      if (mine.length) {
        warehouseOptions.value = mine
        if (!mine.some((o) => o.code === searchForm.value.warehouse)) {
          searchForm.value.warehouse = mine[0].code
          loadList()
        }
      }
    } catch {
      // 拦截器已提示，保留默认主仓
    }
  }

  const loadList = async () => {
    loading.value = true
    try {
      const params = {
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        windowDays: searchForm.value.windowDays,
        keyword: searchForm.value.name.trim() || undefined,
        osn: searchForm.value.osn.length ? searchForm.value.osn : undefined,
        msn: searchForm.value.msn.length ? searchForm.value.msn : undefined,
        category: searchForm.value.category.length
          ? searchForm.value.category.join(',')
          : undefined,
        status: searchForm.value.status || undefined,
        sortBy: sortBy.value,
        sortOrder: sortOrder.value,
        warehouse: searchForm.value.warehouse || DEFAULT_WAREHOUSE,
        remark: searchForm.value.remark.trim() || undefined
      }
      // 首屏偶发空响应（app 初始化阶段 token/签名未就绪），补一次重试，避免误显示“暂无有效订单”
      let page = await pageStockoutForecast(params).catch(() => null)
      if (!page || !page.summary) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        page = await pageStockoutForecast(params).catch(() => null)
      }
      if (!page) return
      forecast.value = page
      await nextTick()
      recompute()
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onWarehouseChange = () => {
    onSearch()
  }

  const onReset = () => {
    searchForm.value = {
      windowDays: 7,
      osn: [],
      msn: [],
      name: '',
      category: [],
      status: '',
      warehouse: DEFAULT_WAREHOUSE,
      remark: ''
    }
    sortBy.value = 'sellableDays'
    sortOrder.value = 'asc'
    pageNum.value = 1
    selectedRows.value = []
    loadList()
  }

  const filterByStatus = (status: StockoutStatusFilter | '') => {
    searchForm.value.status = status
    onSearch()
  }

  /** 货号备注：行内编辑，Enter / 失焦保存，Esc 取消，清空即删除备注 */
  const remarkEditingMsn = ref('')
  const remarkDraft = ref('')
  let remarkInputEl: HTMLInputElement | null = null

  const setRemarkInputRef = (el: any) => {
    remarkInputEl = (el?.input as HTMLInputElement | undefined) ?? null
  }

  const startRemarkEdit = async (row: StockoutMsnRow) => {
    remarkEditingMsn.value = row.msn
    remarkDraft.value = row.remark || ''
    await nextTick()
    remarkInputEl?.focus()
  }

  const cancelRemark = () => {
    remarkEditingMsn.value = ''
    remarkDraft.value = ''
  }

  const savingRemark = ref(false)
  const saveRemark = async (row: StockoutMsnRow) => {
    if (remarkEditingMsn.value !== row.msn || savingRemark.value) return
    const next = remarkDraft.value.trim()
    const prev = (row.remark || '').trim()
    remarkEditingMsn.value = ''
    remarkDraft.value = ''
    if (next === prev) return
    savingRemark.value = true
    try {
      await setStockoutRemark(row.msn, next)
      row.remark = next
      ElMessage.success(
        next
          ? t('page.inventoryForecast.remarkSaved')
          : t('page.inventoryForecast.remarkCleared')
      )
      // 备注筛选生效时，改完备注需要重排列表
      if (searchForm.value.remark.trim()) loadList()
    } catch {
      // 拦截器已提示
    } finally {
      savingRemark.value = false
    }
  }

  /** 货期行内编辑：点单元格进入，Enter / 点外部保存，Esc 取消；写回商品款后整表重算 */
  const leadEditingMsn = ref('')
  const leadDraft = ref<number>(10)
  let leadOutsideBound = false

  const onLeadOutside = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null
    if (target?.closest('.lead-edit-host.is-editing')) return
    saveLeadTime()
  }

  const bindLeadOutside = () => {
    if (leadOutsideBound) return
    document.addEventListener('mousedown', onLeadOutside, true)
    leadOutsideBound = true
  }

  const unbindLeadOutside = () => {
    if (!leadOutsideBound) return
    document.removeEventListener('mousedown', onLeadOutside, true)
    leadOutsideBound = false
  }

  const startLeadEdit = async (row: StockoutMsnRow) => {
    if (!row.osn) {
      ElMessage.warning(t('page.inventoryForecast.noOsn'))
      return
    }
    leadEditingMsn.value = row.msn
    leadDraft.value = row.leadTimeDays ?? 10
    bindLeadOutside()
    await nextTick()
    document
      .querySelector<HTMLInputElement>('.lead-edit-host.is-editing input')
      ?.focus()
  }

  const cancelLeadTime = () => {
    leadEditingMsn.value = ''
    unbindLeadOutside()
  }

  const saveLeadTime = async () => {
    const msn = leadEditingMsn.value
    if (!msn) return
    const row = rows.value.find((r) => r.msn === msn)
    const next = Number(leadDraft.value)
    cancelLeadTime()
    if (!row) return
    if (!Number.isFinite(next) || next < 0 || next > 365) {
      ElMessage.warning(t('page.inventoryForecast.leadRange'))
      return
    }
    const days = Math.trunc(next)
    if (days === row.leadTimeDays) return
    try {
      await updateStockoutReplenish({ osn: row.osn, leadTimeDays: days })
      ElMessage.success(t('page.inventoryForecast.leadSaved'))
      loadList()
    } catch {
      // 拦截器已提示
    }
  }

  /** 操作列：设置该款为不可补 / 可补 */
  const toggleReplenishable = async (row: StockoutMsnRow) => {
    if (!row.osn) {
      ElMessage.warning(t('page.inventoryForecast.noOsn'))
      return
    }
    const next = row.replenishable === false
    try {
      await updateStockoutReplenish({ osn: row.osn, replenishable: next })
      row.replenishable = next
      ElMessage.success(
        next
          ? t('page.inventoryForecast.replenishableSet')
          : t('page.inventoryForecast.unreplenishableSet')
      )
    } catch {
      // 拦截器已提示
    }
  }

  onBeforeUnmount(unbindLeadOutside)

  /** 单击货期单元格即进入编辑（整格热区，不限于数字文字） */
  const onCellClick = (row: StockoutMsnRow, column: { property?: string }) => {
    if (column?.property !== 'leadTimeDays') return
    if (leadEditingMsn.value === row.msn) return
    startLeadEdit(row)
  }

  /** 批量设为不可补：按所选货号去重后的款号批量写覆盖表 / 商品表 */
  const batchUnreplenishable = async () => {
    const osns = [...new Set(selectedRows.value.map((row) => row.osn).filter(Boolean))]
    if (!osns.length) {
      ElMessage.warning(t('page.inventoryForecast.noOsn'))
      return
    }
    try {
      await ElMessageBox.confirm(
        t('page.inventoryForecast.batchUnreplenishableConfirm', { count: osns.length }),
        t('page.inventoryForecast.batchUnreplenishable'),
        { type: 'warning', confirmButtonText: t('page.common.confirm') }
      )
    } catch {
      return
    }
    try {
      const results = await Promise.allSettled(
        osns.map((osn) => updateStockoutReplenish({ osn, replenishable: false }))
      )
      const failed = results.filter((r) => r.status === 'rejected').length
      if (failed) {
        ElMessage.warning(
          t('page.inventoryForecast.batchUnreplenishablePartial', {
            count: osns.length - failed,
            failed
          })
        )
      } else {
        ElMessage.success(
          t('page.inventoryForecast.batchUnreplenishableDone', { count: osns.length })
        )
      }
      selectedRows.value = []
      loadList()
    } catch {
      // 拦截器已提示
    }
  }

  const onSelectionChange = (rows: StockoutMsnRow[]) => {
    selectedRows.value = rows
  }

  const ignoreSelected = async (ignored: boolean) => {
    const osns = [...new Set(selectedRows.value.map((row) => row.osn).filter(Boolean))]
    if (!osns.length) {
      ElMessage.warning(t('page.inventoryForecast.ignoredNeedOsn'))
      return
    }
    const action = ignored
      ? t('page.inventoryForecast.ignoreAction')
      : t('page.inventoryForecast.unignoreAction')
    try {
      await ElMessageBox.confirm(
        t('page.inventoryForecast.ignoreConfirm', { action, count: osns.length }),
        t('page.inventoryForecast.ignoreTitle'),
        { type: 'warning', confirmButtonText: t('page.common.confirm') }
      )
    } catch {
      return
    }
    try {
      await setStockoutIgnored(osns, ignored)
      ElMessage.success(t('page.inventoryForecast.ignoreDone', { action, count: osns.length }))
      selectedRows.value = []
      loadList()
    } catch {
      // 拦截器已提示
    }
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

  const onSortChange = ({
    prop,
    order
  }: {
    prop: string
    order: 'ascending' | 'descending' | null
  }) => {
    if (!order) {
      sortBy.value = 'sellableDays'
      sortOrder.value = 'asc'
    } else {
      sortBy.value = prop
      sortOrder.value = order === 'ascending' ? 'asc' : 'desc'
    }
    pageNum.value = 1
    loadList()
  }

  /** 操作列：弹窗查看该货号下每个条码（码）的库存明细 */
  const openBarcodeDetail = async (row: StockoutMsnRow) => {
    detailRow.value = row
    detailView.value = undefined
    detailVisible.value = true
    detailLoading.value = true
    try {
      detailView.value = await getStockoutBarcodes({
        msn: row.msn,
        windowDays: searchForm.value.windowDays,
        warehouse: searchForm.value.warehouse || DEFAULT_WAREHOUSE
      })
    } catch {
      // 拦截器已提示
    } finally {
      detailLoading.value = false
    }
  }

  /** 导出明细：带当前筛选条件，仅导出已断货 / 即将断货（可售正常与已忽略不导出） */
  const exportDetail = async () => {
    if (summary.value.outOfStockCount + summary.value.lowStockCount <= 0) {
      ElMessage.warning(t('page.inventoryForecast.exportEmpty'))
      return
    }
    exporting.value = true
    try {
      const blob = await exportStockoutForecast({
        windowDays: searchForm.value.windowDays,
        keyword: searchForm.value.name.trim() || undefined,
        osn: searchForm.value.osn.length ? searchForm.value.osn : undefined,
        msn: searchForm.value.msn.length ? searchForm.value.msn : undefined,
        category: searchForm.value.category.length
          ? searchForm.value.category.join(',')
          : undefined,
        warehouse: searchForm.value.warehouse || DEFAULT_WAREHOUSE
      })
      const d = new Date()
      const p = (n: number) => String(n).padStart(2, '0')
      const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`
      const name = `断货预估明细_${stamp}.xlsx`
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      ElMessage.success(t('page.inventoryForecast.exportSuccess'))
    } catch {
      // 拦截器已提示
    } finally {
      exporting.value = false
    }
  }

  onMounted(() => {
    loadWarehouses()
    loadList()
  })
</script>

<style lang="scss" scoped>
  .stockout-forecast {
    .filter-card {
      margin-bottom: 12px;
    }

    .meta-line {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .summary-cards {
      display: flex;
      gap: 12px;
      margin-bottom: 10px;
      overflow-x: auto;
    }

    .stat-card {
      min-width: 150px;
      padding: 12px 16px;
      border: 1px solid var(--el-border-color-lighter);
      border-radius: var(--art-radius-md);
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        border-color: var(--el-color-primary-light-5);
      }

      &.active {
        border-color: var(--el-color-primary);
        background: var(--el-color-primary-light-9);
      }

      &.danger .stat-value {
        color: var(--el-color-danger);
      }

      &.warning .stat-value {
        color: var(--el-color-warning);
      }

      &.success .stat-value {
        color: var(--el-color-success);
      }

      &.plain {
        cursor: default;
      }

      &.ignored .stat-value {
        color: var(--el-text-color-secondary);
      }
    }

    .toolbar {
      display: flex;
      align-items: center;
      gap: 8px;

      .selection-count {
        font-weight: 600;
      }
    }

    .stat-value {
      font-size: 22px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    .stat-label {
      margin-top: 2px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .table-tip {
      margin-bottom: 10px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .msn-cell {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .msn-thumb {
      width: 40px;
      height: 52px;
      flex: none;
      // block 去掉 inline 基线下方的空隙，否则图片列会比别的行高出几像素、视觉上错位
      display: block;
      margin: 0 auto;
      border-radius: var(--art-radius-xs);
    }

    // 图片列收窄左右内边距：默认 12px 会让 40px 的缩略图撑出内容盒，看起来偏左
    :deep(.image-col .cell) {
      padding-left: 4px;
      padding-right: 4px;
    }

    .no-img {
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--el-fill-color-light);
      color: var(--el-text-color-secondary);
      font-size: 11px;
    }

    .msn-code {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    // 商品名称单独成列，允许自动换行、完整显示
    .msn-name {
      font-size: 12px;
      line-height: 1.45;
      color: var(--el-text-color-secondary);
      white-space: normal;
      word-break: break-word;
      overflow-wrap: anywhere;
    }

    // 备注列：整格可点，空备注显示浅色提示，超长省略并用 title 悬浮查看
    .remark-cell {
      min-height: 22px;
      padding: 1px 4px;
      border-radius: var(--art-radius-xs);
      font-size: 12px;
      line-height: 1.4;
      color: var(--el-text-color-regular);
      cursor: text;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      transition: background-color 0.2s;

      &:hover {
        background: var(--el-fill-color-light);
      }

      &.is-empty {
        color: var(--el-text-color-placeholder);
      }
    }

    // 货期列：平时是虚线可编辑文本，点开变步进器
    .lead-value {
      display: inline-block;
      border-bottom: 1px dashed transparent;
      cursor: text;
      transition: color 0.15s;

      &:hover {
        color: var(--el-color-primary);
        border-bottom-color: var(--el-color-primary-light-5);
      }
    }

    .lead-edit-host {
      display: inline-flex;
      align-items: center;
    }

    .lead-edit__number {
      width: 88px;
    }

    .action-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      line-height: 1.2;

      :deep(.el-button + .el-button) {
        margin-left: 0;
      }
    }

    .days-value {      font-weight: 600;

      &.danger {
        color: var(--el-color-danger);
      }

      &.warning {
        color: var(--el-color-warning);
      }

      &.normal {
        color: var(--el-color-success);
      }
    }

    .out-count {
      font-size: 12px;
      color: var(--el-color-danger);
    }

    .stock-cell {
      display: flex;
      flex-direction: column;
      gap: 2px;
      line-height: 1.25;

      strong {
        font-size: 15px;
        font-variant-numeric: tabular-nums;
        color: var(--el-text-color-primary);
      }

      &__detail {
        font-size: 11px;
        line-height: 1.35;
        color: var(--el-text-color-secondary);
        white-space: normal;
      }
    }

    .sales-cell {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      line-height: 1.35;

      strong {
        font-family: 'DIN', 'PingFang SC', sans-serif;
        font-size: 13px;
        color: var(--el-text-color-primary);
      }

      span {
        font-size: 11px;
        color: var(--el-text-color-secondary);
      }
    }

    .detail-tip {
      margin-bottom: 8px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .barcode-empty {
      padding: 12px 0;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .pager {
      margin-top: 16px;
      justify-content: flex-end;
    }
  }
</style>
