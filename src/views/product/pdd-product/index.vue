<!-- 拼多多商品列表：商品图片、关键信息、供应商与成本，支持正价款批量标记 -->
<template>
  <div class="pdd-product-page">
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline class="search-form" @submit.prevent>
        <ElFormItem :label="$t('page.productPdd.osn')">
          <BatchSearchInput
            v-model="searchForm.osn"
            :title="$t('page.productPdd.osn')"
            :placeholder="$t('page.productPdd.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPdd.msn')">
          <BatchSearchInput
            v-model="searchForm.msn"
            :title="$t('page.productPdd.msn')"
            :placeholder="$t('page.productPdd.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPdd.goodsName')">
          <ElInput
            v-model="searchForm.goodsName"
            clearable
            :placeholder="$t('page.productPdd.goodsNamePlaceholder')"
            style="width: 200px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPdd.status')">
          <ElSelect
            v-model="searchForm.status"
            clearable
            :placeholder="$t('page.productPdd.allStatus')"
            style="width: 120px"
          >
            <ElOption :label="$t('page.productPdd.statusOn')" value="上架" />
            <ElOption :label="$t('page.productPdd.statusPartial')" value="部分上架" />
            <ElOption :label="$t('page.productPdd.statusOff')" value="下架" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productPdd.regularFilter')">
          <ElSelect
            v-model="searchForm.regularPrice"
            clearable
            :placeholder="$t('page.productPdd.allRegular')"
            style="width: 130px"
          >
            <ElOption :label="$t('page.productPdd.regularOnly')" :value="true" />
            <ElOption :label="$t('page.productPdd.nonRegularOnly')" :value="false" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem class="search-form__actions">
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
      <div class="rule-tip">{{ $t('page.productPdd.regularTip') }}</div>
    </ElCard>

    <ElCard shadow="never" class="table-card">
      <ArtTableHeader :loading="loading" layout="refresh,size,fullscreen" @refresh="loadList">
        <template #left>
          <div class="toolbar">
            <ElTag
              v-if="selectedRows.length"
              size="small"
              type="primary"
              effect="plain"
              class="selection-count"
            >
              {{ $t('page.productPdd.selectedCount', { count: selectedRows.length }) }}
            </ElTag>
            <template v-if="canMark">
              <ElButton
                type="primary"
                :loading="submittingAction === 'mark'"
                :disabled="submitting || !selectedCodesForMark.length"
                @click="onBatchToggleRegular(true)"
              >
                <ArtSvgIcon icon="ri:price-tag-3-line" class="btn-icon" />
                {{ $t('page.productPdd.batchMarkRegular') }}
              </ElButton>
              <ElButton
                plain
                :loading="submittingAction === 'cancel'"
                :disabled="submitting || !selectedCodesForCancel.length"
                @click="onBatchToggleRegular(false)"
              >
                {{ $t('page.productPdd.batchCancelRegular') }}
              </ElButton>
            </template>
          </div>
        </template>
      </ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable
          ref="tableRef"
          v-loading="loading"
          :data="rows"
          border
          stripe
          :max-height="maxHeight"
          :row-key="rowKey"
          @selection-change="onSelectionChange"
        >
          <ElTableColumn type="selection" width="44" fixed="left" />
          <ElTableColumn :label="$t('page.productPdd.image')" width="86">
            <template #default="{ row }">
              <ProductThumb
                :thumb="row.thumbUrl || row.goodsImage || row.imageUrl"
                :src="row.imageUrl || row.goodsImage || row.thumbUrl"
                :width="60"
                :placeholder="$t('page.productPdd.noImage')"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="goodsName"
            :label="$t('page.productPdd.productInfo')"
            min-width="260"
          >
            <template #default="{ row }">
              <div class="goods-cell">
                <div class="goods-title-row">
                  <span class="goods-title">{{ row.goodsName || row.name || '-' }}</span>
                  <ElLink
                    v-if="row.itemUrl"
                    type="primary"
                    :href="row.itemUrl"
                    target="_blank"
                    rel="noopener"
                    class="goods-link"
                  >
                    {{ $t('page.productPdd.viewGoods') }}
                  </ElLink>
                </div>
                <div v-if="row.name && row.name !== row.goodsName" class="goods-sub">
                  {{ row.name }}
                </div>
                <div class="goods-meta">
                  <ElTag size="small" effect="plain">
                    {{ $t('page.productPdd.skuCountLabel', { count: row.skuCount ?? 0 }) }}
                  </ElTag>
                  <ElTag v-if="(row.goodsCount ?? 0) > 1" size="small" effect="plain" type="info">
                    {{ $t('page.productPdd.goodsCountLabel', { count: row.goodsCount }) }}
                  </ElTag>
                </div>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPdd.styleCode')" width="130">
            <template #default="{ row }">
              <div class="code-cell">
                <span class="code-main">{{ row.osn || '-' }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPdd.pddGoods')" min-width="170">
            <template #default="{ row }">
              <div class="code-cell">
                <span class="code-main">{{ row.goodsId || '-' }}</span>
                <span v-if="(row.goodsCount ?? 0) > 1" class="code-sub">
                  {{ $t('page.productPdd.goodsCountLabel', { count: row.goodsCount }) }}
                </span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPdd.categoryBrand')" width="120">
            <template #default="{ row }">
              <div class="stack-cell">
                <span>{{ row.category || '-' }}</span>
                <span v-if="row.brandName" class="cell-sub">{{ row.brandName }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPdd.supplierInfo')" width="160">
            <template #default="{ row }">
              <div class="stack-cell">
                <span>{{ row.supplier || '-' }}</span>
                <span v-if="row.supplierCode" class="cell-sub">{{ row.supplierCode }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn v-if="canViewCost" :label="$t('page.productPdd.costFloor')" width="120">
            <template #default="{ row }">
              <div class="price-cell">
                <span class="price-main">{{ formatMoney(row.costPrice) }}</span>
                <span class="price-sub">
                  {{ $t('page.productPdd.floorShort') }} {{ formatMoney(row.floorPrice) }}
                </span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPdd.saleMarket')" width="130">
            <template #default="{ row }">
              <div class="price-cell">
                <span class="price-main">{{ formatMoney(row.salePrice) }}</span>
                <span class="price-sub">
                  {{ $t('page.productPdd.marketShort') }} {{ formatMoney(row.marketPrice) }}
                </span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn prop="skuQuantity" :label="$t('page.productPdd.skuQuantity')" width="84">
            <template #default="{ row }">{{ row.skuQuantity ?? '-' }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPdd.statusCol')" width="90">
            <template #default="{ row }">
              <ElTag :type="statusType(row.status)" size="small" effect="light">
                {{ statusLabel(row.status) }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPdd.regularCol')" width="104">
            <template #default="{ row }">
              <ElTag :type="row.regularPrice ? 'warning' : 'info'" size="small" effect="light">
                {{
                  row.regularPrice
                    ? $t('page.productPdd.regularTag')
                    : $t('page.productPdd.nonRegularTag')
                }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPdd.updateTime')" width="165">
            <template #default="{ row }">{{ formatDateTime(row.updateTime) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.action')" width="112" fixed="right">
            <template #default="{ row }">
              <ElButton
                v-if="canMark"
                link
                :type="row.regularPrice ? 'warning' : 'primary'"
                :disabled="submitting"
                @click="onToggleRegular(row)"
              >
                {{
                  row.regularPrice
                    ? $t('page.productPdd.cancelRegular')
                    : $t('page.productPdd.markRegular')
                }}
              </ElButton>
              <span v-else class="empty-dash">-</span>
            </template>
          </ElTableColumn>

          <template #empty>
            <ElEmpty :description="$t('page.productPdd.empty')" :image-size="72" />
          </template>
        </ElTable>
      </div>

      <div class="pager">
        <ElPagination
          v-model:current-page="pageNum"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[20, 50, 100, 200]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @size-change="onPageSizeChange"
          @current-change="loadList"
        />
      </div>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCard,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElLink,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElPagination,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { computed, nextTick, reactive, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { usePermission } from '@/hooks/core/usePermission'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import ProductThumb from '@/components/business/product-thumb.vue'
  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import ArtSvgIcon from '@/components/core/base/art-svg-icon/index.vue'
  import {
    fetchPddProducts,
    markPddProductRegular,
    type PddProductQuery,
    type PddProductVO
  } from '@/api/pdd-product'

  defineOptions({ name: 'ProductPddProduct' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canMark = computed(() => hasPermission('product:pdd-product:regular-mark'))
  const canViewCost = computed(() => hasPermission('product:pdd-product:cost-view'))

  interface SearchForm {
    osn: string[]
    msn: string[]
    goodsName: string
    status: string
    regularPrice?: boolean
  }

  const searchForm = reactive<SearchForm>({
    osn: [],
    msn: [],
    goodsName: '',
    status: '',
    regularPrice: undefined
  })

  const loading = ref(false)
  const rows = ref<PddProductVO[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const selectedRows = ref<PddProductVO[]>([])
  const tableRef = ref<InstanceType<typeof ElTable>>()
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const submitting = ref(false)
  const submittingAction = ref<'mark' | 'cancel' | null>(null)

  const rowKey = (row: PddProductVO) =>
    row.styleKey || String(row.id ?? `${row.goodsId}-${row.skuKey}-${row.skuId}`)

  const onSelectionChange = (selection: PddProductVO[]) => {
    selectedRows.value = selection
  }

  const normalizeStyleCode = (value?: string | null) => (value ?? '').trim()

  /** 收集款维度行可代表款式的编码（款维度键 + 本地款号 + 拼多多外部编码），按大写去重 */
  const collectStyleCodes = (list: PddProductVO[]) => {
    const seen = new Set<string>()
    const codes: string[] = []
    list.forEach((row) => {
      ;[row.styleKey, row.osn, row.outerGoodsId, row.outerId].forEach((raw) => {
        const code = normalizeStyleCode(raw)
        if (!code) return
        const key = code.toUpperCase()
        if (seen.has(key)) return
        seen.add(key)
        codes.push(code)
      })
    })
    return codes
  }

  const candidateRows = (regular: boolean) =>
    selectedRows.value.filter((row) => (regular ? !row.regularPrice : row.regularPrice))

  const selectedCodesForMark = computed(() => collectStyleCodes(candidateRows(true)))
  const selectedCodesForCancel = computed(() => collectStyleCodes(candidateRows(false)))

  const formatMoney = (value?: number | string | null) => {
    if (value === null || value === undefined || value === '') return '-'
    const num = Number(value)
    return Number.isFinite(num) ? `¥${num.toFixed(2)}` : String(value)
  }

  const formatDateTime = (value?: string | null) =>
    value ? value.replace('T', ' ').slice(0, 19) : '-'

  const statusLabel = (status?: string | null) => {
    const value = (status ?? '').trim()
    if (value === '上架') return t('page.productPdd.statusOn')
    if (value === '部分上架') return t('page.productPdd.statusPartial')
    if (value === '下架') return t('page.productPdd.statusOff')
    return value || '-'
  }

  const statusType = (status?: string | null): 'success' | 'warning' | 'info' => {
    const value = (status ?? '').trim()
    if (value === '上架') return 'success'
    if (value === '部分上架') return 'warning'
    return 'info'
  }

  const buildQuery = (): PddProductQuery => ({
    pageNum: pageNum.value,
    pageSize: pageSize.value,
    osn: searchForm.osn.length ? [...searchForm.osn] : undefined,
    msn: searchForm.msn.length ? [...searchForm.msn] : undefined,
    goodsName: searchForm.goodsName.trim() || undefined,
    status: searchForm.status || undefined,
    regularPrice: typeof searchForm.regularPrice === 'boolean' ? searchForm.regularPrice : undefined
  })

  const loadList = async () => {
    loading.value = true
    selectedRows.value = []
    nextTick(() => tableRef.value?.clearSelection())
    try {
      const res = await fetchPddProducts(buildQuery())
      rows.value = res?.records ?? []
      total.value = res?.total ?? 0
    } catch {
      rows.value = []
      total.value = 0
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onPageSizeChange = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    searchForm.osn = []
    searchForm.msn = []
    searchForm.goodsName = ''
    searchForm.status = ''
    searchForm.regularPrice = undefined
    pageNum.value = 1
    loadList()
  }

  const confirmAction = async (message: string, title: string) => {
    try {
      await ElMessageBox.confirm(message, title, {
        type: 'warning',
        confirmButtonText: t('page.common.confirm'),
        cancelButtonText: t('page.common.cancel')
      })
      return true
    } catch {
      return false
    }
  }

  const submitRegular = async (codes: string[], regular: boolean) => {
    if (!codes.length || submitting.value) return
    submitting.value = true
    submittingAction.value = regular ? 'mark' : 'cancel'
    try {
      await markPddProductRegular({ osns: codes, regularPrice: regular })
      ElMessage.success(t('page.productPdd.updateSuccess'))
      await loadList()
    } catch {
      // 拦截器已提示
    } finally {
      submitting.value = false
      submittingAction.value = null
    }
  }

  const onBatchToggleRegular = async (regular: boolean) => {
    if (!canMark.value || submitting.value) return
    const codes = regular ? selectedCodesForMark.value : selectedCodesForCancel.value
    if (!codes.length) {
      ElMessage.warning(
        t(regular ? 'page.productPdd.nothingToMark' : 'page.productPdd.nothingToCancel')
      )
      return
    }
    const ok = await confirmAction(
      t(regular ? 'page.productPdd.markConfirm' : 'page.productPdd.cancelConfirm'),
      t(regular ? 'page.productPdd.markConfirmTitle' : 'page.productPdd.cancelConfirmTitle')
    )
    if (!ok) return
    await submitRegular(codes, regular)
  }

  const onToggleRegular = async (row: PddProductVO) => {
    if (!canMark.value || submitting.value) return
    const regular = !row.regularPrice
    const codes = collectStyleCodes([row])
    if (!codes.length) {
      ElMessage.warning(t('page.productPdd.missingStyleCode'))
      return
    }
    const label =
      normalizeStyleCode(row.osn) ||
      normalizeStyleCode(row.outerGoodsId) ||
      normalizeStyleCode(row.outerId) ||
      normalizeStyleCode(row.styleKey)
    const ok = await confirmAction(
      t(regular ? 'page.productPdd.markSingleConfirm' : 'page.productPdd.cancelSingleConfirm', {
        osn: label
      }),
      t(regular ? 'page.productPdd.markConfirmTitle' : 'page.productPdd.cancelConfirmTitle')
    )
    if (!ok) return
    await submitRegular(codes, regular)
  }

  loadList()
</script>

<style lang="scss" scoped>
  .pdd-product-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .search-card {
    :deep(.el-card__body) {
      padding: var(--el-card-padding, 20px);
    }
  }

  .search-form {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 12px;
    align-items: flex-start;

    :deep(.el-form-item) {
      margin-bottom: 0;
    }

    &__actions {
      :deep(.el-button + .el-button) {
        margin-left: 8px;
      }
    }
  }

  .rule-tip {
    margin-top: 12px;
    padding: 8px 12px;
    font-size: 12px;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-lighter);
    border-radius: var(--art-radius-sm);
  }

  .table-card {
    min-height: 0;
  }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;

    :deep(.el-button + .el-button) {
      margin-left: 0;
    }
  }

  .btn-icon {
    margin-right: 4px;
  }

  .goods-cell {
    display: flex;
    flex-direction: column;
    gap: 3px;
    line-height: 1.45;
  }

  .goods-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 6px;
  }

  .goods-title {
    color: var(--el-text-color-primary);
    word-break: break-all;
  }

  .goods-link {
    flex-shrink: 0;
    font-size: 12px;
  }

  .goods-sub {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    word-break: break-all;
  }

  .goods-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .code-cell,
  .stack-cell,
  .price-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    line-height: 1.4;
  }

  .code-main {
    font-weight: 600;
    color: var(--el-text-color-primary);
    word-break: break-all;
  }

  .code-sub,
  .cell-sub,
  .price-sub {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    word-break: break-all;
  }

  .price-main {
    font-variant-numeric: tabular-nums;
    color: var(--el-text-color-primary);
  }

  .empty-dash {
    color: var(--el-text-color-placeholder);
  }

  .pager {
    display: flex;
    justify-content: flex-end;
    margin-top: 12px;
  }
</style>
