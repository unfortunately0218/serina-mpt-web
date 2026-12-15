<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.replenishPicker.title')"
    class="replenish-picker-dialog"
    width="70vw"
    top="5vh"
    destroy-on-close
    @closed="onClosed"
  >
    <ElForm class="picker-filter" label-position="top" @submit.prevent>
      <ElFormItem class="picker-filter__warehouse" :label="$t('page.replenishPicker.warehouse')">
        <ElSelect v-model="form.warehouse" @change="search">
          <ElOption :label="$t('page.replenishPicker.mainWarehouse')" value="主仓" />
          <ElOption :label="$t('page.replenishPicker.offlineWarehouse')" value="主仓（线下款）" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem :label="$t('page.replenishPicker.osn')">
        <BatchSearchInput
          v-model="form.osn"
          :title="$t('page.replenishPicker.osn')"
          :placeholder="$t('page.replenishPicker.batchPlaceholder')"
          @search="search"
        />
      </ElFormItem>
      <ElFormItem :label="$t('page.replenishPicker.msn')">
        <BatchSearchInput
          v-model="form.msn"
          :title="$t('page.replenishPicker.msn')"
          :placeholder="$t('page.replenishPicker.batchPlaceholder')"
          @search="search"
        />
      </ElFormItem>
      <ElFormItem :label="$t('page.replenishPicker.barcode')">
        <BatchSearchInput
          v-model="form.barcode"
          :title="$t('page.replenishPicker.barcode')"
          :placeholder="$t('page.replenishPicker.batchPlaceholder')"
          @search="search"
        />
      </ElFormItem>
      <ElFormItem class="picker-filter__keyword" :label="$t('page.replenishPicker.productName')">
        <ElInput
          v-model="form.keyword"
          :placeholder="$t('page.replenishPicker.keywordPlaceholder')"
          clearable
          @keyup.enter="search"
        />
      </ElFormItem>
      <ElFormItem class="picker-filter__actions">
        <ElButton type="primary" :loading="loading" @click="search">
          {{ $t('page.common.search') }}
        </ElButton>
        <ElButton @click="resetFilter">{{ $t('page.common.reset') }}</ElButton>
      </ElFormItem>
    </ElForm>

    <div class="picker-table-wrap">
      <ElTable
        ref="tableRef"
        v-loading="loading"
        :data="records"
        size="small"
        height="100%"
        border
        row-key="barcode"
        @selection-change="onSelection"
      >
        <ElTableColumn type="selection" width="44" reserve-selection />
        <ElTableColumn :label="$t('page.replenishPicker.colImage')" width="62" align="center">
          <template #default="{ row }">
            <ProductThumb :src="row.imageUrl" :width="40" />
          </template>
        </ElTableColumn>
        <ElTableColumn
          prop="msn"
          :label="$t('page.replenishPicker.msn')"
          width="124"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="osn"
          :label="$t('page.replenishPicker.osn')"
          width="104"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="productName"
          :label="$t('page.replenishPicker.productName')"
          min-width="160"
          show-overflow-tooltip
        />
        <ElTableColumn :label="$t('page.replenishPicker.colColor')" width="80">
          <template #default="{ row }">{{ row.color || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.replenishPicker.colSize')" width="62">
          <template #default="{ row }">{{ row.size || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="barcode"
          :label="$t('page.replenishPicker.barcode')"
          width="150"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="warehouseName"
          :label="$t('page.replenishPicker.warehouse')"
          width="96"
        />
        <ElTableColumn
          prop="mainStock"
          :label="$t('page.replenishPicker.colMain')"
          width="68"
          align="right"
        />
        <ElTableColumn
          prop="purchaseStock"
          :label="$t('page.replenishPicker.colPurchase')"
          width="72"
          align="right"
        />
        <ElTableColumn
          prop="tmallStock"
          :label="$t('page.replenishPicker.colTmall')"
          width="72"
          align="right"
        />
        <ElTableColumn
          prop="cloudStock"
          :label="$t('page.replenishPicker.colCloud')"
          width="66"
          align="right"
        />
        <ElTableColumn
          prop="totalStock"
          :label="$t('page.replenishPicker.colTotal')"
          width="74"
          align="right"
        />
        <ElTableColumn :label="$t('page.replenishPicker.colDaily')" width="74" align="right">
          <template #default="{ row }">{{ fmt(row.dailySales) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="suggestQty"
          :label="$t('page.replenishPicker.colSuggest')"
          width="74"
          align="right"
        />
        <ElTableColumn
          prop="inTransitQty"
          :label="$t('page.replenishPicker.colInTransit')"
          width="74"
          align="right"
        />
      </ElTable>
    </div>

    <div class="picker-toolbar">
      <div class="picker-toolbar__picked">
        <span class="picked-summary">
          {{
            $t('page.replenishPicker.selectedSummary', {
              barcodes: selected.length,
              msns: selectedMsnCount
            })
          }}
        </span>
        <ElButton link type="primary" :disabled="!selected.length" @click="clearSelection">
          {{ $t('page.replenishPicker.clearSelection') }}
        </ElButton>
      </div>
      <ElPagination
        v-model:current-page="pageNum"
        :page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next, sizes"
        :page-sizes="[20, 50, 100]"
        small
        class="picker-pager"
        @current-change="loadList"
        @size-change="onSizeChange"
      />
    </div>

    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :disabled="!selected.length" @click="confirm">
        {{ $t('page.replenishPicker.confirm', { n: selected.length }) }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { computed, nextTick, reactive, ref, watch } from 'vue'
  import { ElMessage } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import ProductThumb from '@/components/business/product-thumb.vue'
  import { pickerReplenishBarcodes } from '@/api/replenish'
  import type { InventoryBarcodeRow } from '@/api/inventory-query'

  interface Props {
    visible: boolean
    /** 从断货预估带入的货号：打开时自动筛出这些款的条码并预选 */
    presetMsns?: string[]
  }

  const props = withDefaults(defineProps<Props>(), { presetMsns: () => [] })
  const emit = defineEmits<{
    (e: 'update:visible', value: boolean): void
    (e: 'confirm', rows: InventoryBarcodeRow[]): void
  }>()

  const { t } = useI18n()

  const visible = computed({
    get: () => props.visible,
    set: (value: boolean) => emit('update:visible', value)
  })

  const form = reactive({
    warehouse: '主仓',
    osn: [] as string[],
    msn: [] as string[],
    barcode: [] as string[],
    keyword: ''
  })

  const loading = ref(false)
  const records = ref<InventoryBarcodeRow[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const selected = ref<InventoryBarcodeRow[]>([])
  const tableRef = ref()

  const selectedMsnCount = computed(
    () => new Set(selected.value.map((row) => row.msn).filter(Boolean)).size
  )

  const fmt = (v?: number | string | null) => {
    const n = Number(v)
    if (!Number.isFinite(n)) return '0'
    return n
      .toFixed(2)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '')
  }

  const loadList = async () => {
    loading.value = true
    try {
      const page = await pickerReplenishBarcodes({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        windowDays: 7,
        warehouse: form.warehouse,
        keyword: form.keyword.trim() || undefined,
        osn: form.osn.length ? form.osn : undefined,
        msn: form.msn.length ? form.msn : undefined,
        barcode: form.barcode.length ? form.barcode : undefined,
        sortBy: 'sellableDays',
        sortOrder: 'asc'
      })
      records.value = page?.records || []
      total.value = page?.total || 0
    } catch {
      records.value = []
      total.value = 0
    } finally {
      loading.value = false
    }
  }

  const search = () => {
    // 筛选条件变化后旧选中项已不可见，清掉避免误加
    tableRef.value?.clearSelection()
    selected.value = []
    pageNum.value = 1
    loadList()
  }

  const onSizeChange = (size: number) => {
    pageSize.value = size
    pageNum.value = 1
    loadList()
  }

  const resetFilter = () => {
    form.osn = []
    form.msn = []
    form.barcode = []
    form.keyword = ''
    search()
  }

  const onSelection = (rows: InventoryBarcodeRow[]) => {
    selected.value = rows
  }

  const clearSelection = () => {
    tableRef.value?.clearSelection()
    selected.value = []
  }

  const confirm = () => {
    if (!selected.value.length) {
      ElMessage.warning(t('page.replenishPicker.confirmEmpty'))
      return
    }
    emit('confirm', [...selected.value])
    visible.value = false
  }

  const onClosed = () => {
    selected.value = []
    records.value = []
    total.value = 0
    pageNum.value = 1
  }

  watch(
    () => props.visible,
    async (show) => {
      if (!show) return
      form.warehouse = '主仓'
      form.osn = []
      form.barcode = []
      form.keyword = ''
      selected.value = []
      pageNum.value = 1
      if (props.presetMsns.length) {
        // 从断货预估勾选进来：按货号批量筛选，一次性拉回全部条码并预选
        form.msn = [...new Set(props.presetMsns.filter(Boolean))]
        pageSize.value = 100
        await loadList()
        // 预选当前页所有条码
        await nextTick()
        records.value.forEach((row) => tableRef.value?.toggleRowSelection(row, true))
      } else {
        form.msn = []
        pageSize.value = 20
        await loadList()
      }
    }
  )
</script>

<style lang="scss" scoped>
  .picker-filter {
    display: flex;
    flex: 0 0 auto;
    flex-wrap: wrap;
    gap: 8px 10px;
    align-items: flex-end;
    margin-bottom: 10px;

    :deep(.el-form-item) {
      flex: 0 0 auto;
      margin-bottom: 0;
    }

    :deep(.el-form-item__label) {
      padding-bottom: 2px;
      font-size: 12px;
      line-height: 18px;
      color: var(--el-text-color-secondary);
    }

    :deep(.el-select) {
      width: 110px;
    }

    &__warehouse {
      :deep(.el-select) {
        width: 120px;
      }
    }

    /* 商品名称吃掉剩余宽度，其余控件保持自身宽度，避免列间出现大片空白 */
    &__keyword {
      flex: 1 1 160px !important;
      min-width: 160px;

      :deep(.el-input) {
        width: 100%;
      }
    }

    /* 按钮与输入框底部对齐，标签行留空保持同一基线 */
    &__actions {
      :deep(.el-form-item__label) {
        visibility: hidden;
      }

      :deep(.el-form-item__content) {
        gap: 8px;
      }
    }
  }

  /* 表格是弹窗内唯一的纵向滚动容器 */
  .picker-table-wrap {
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
  }

  /* 已选信息与分页器同行，进一步把高度让给表格 */
  .picker-toolbar {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 8px;

    &__picked {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .picked-summary {
      color: var(--el-text-color-regular);
    }
  }

  .picker-pager {
    flex: 0 0 auto;
    justify-content: flex-end;
    margin-top: 0;
  }

  .muted {
    color: var(--el-text-color-placeholder);
  }
</style>

<style lang="scss">
  /* 弹窗外壳：最高 80vh，标题与底部按钮固定；内容区不滚动，只有表格自身滚动（非 scoped，命中 ElDialog 内部节点） */
  .replenish-picker-dialog {
    display: flex !important;
    flex-direction: column;
    /* 固定高度：让内容区与表格容器拿到确定高度，表格 height="100%" 才能生效 */
    height: 80vh;
    max-height: 80vh;
    margin: 5vh auto 0;
    overflow: hidden;

    .el-dialog__header {
      flex: 0 0 auto;
    }

    .el-dialog__body {
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      min-height: 0;
      padding: 4px 16px 8px;
      overflow: hidden;
    }

    .el-dialog__footer {
      flex: 0 0 auto;
      padding-top: 12px;
      border-top: 1px solid var(--el-border-color-lighter);
    }
  }
</style>
