<!-- 电商数据：店铺年度目标（独立于月度目标，日报表年度目标取当年设置值） -->
<template>
  <div class="ecommerce-shop-year-target">
    <ElCard class="filter-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.ecommerceShopYearTarget.year')">
          <ElDatePicker
            v-model="year"
            type="year"
            value-format="YYYY"
            :clearable="false"
            style="width: 160px"
            @change="load"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.ecommerceShopYearTarget.shop')">
          <ElSelect
            v-model="shopFilter"
            clearable
            filterable
            style="width: 240px"
            :placeholder="$t('page.ecommerceShopYearTarget.allShops')"
          >
            <ElOption
              v-for="item in shopOptions"
              :key="item.shopKey"
              :label="shopLabel(item)"
              :value="item.shopKey"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton @click="load">{{ $t('page.common.refresh') }}</ElButton>
        </ElFormItem>
      </ElForm>
      <div class="scope-tip">{{ $t('page.ecommerceShopYearTarget.tip') }}</div>
    </ElCard>

    <ElCard shadow="never">
            <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="load">
        <template #left>
<div class="toolbar">
        <ElButton v-if="canImport" @click="importVisible = true">
          {{ $t('page.ecommerceCommon.importExcel') }}
        </ElButton>
        <ElButton v-if="canImport" :loading="templateDownloading" @click="onDownloadTemplate">
          {{ $t('page.ecommerceShopYearTarget.downloadTemplate') }}
        </ElButton>
      </div>
        </template>
</ArtTableHeader>
      <div ref="tableWrapRef">
        <ElTable v-loading="loading" :data="displayRows" border stripe :max-height="maxHeight">
          <ElTableColumn :label="$t('page.ecommerceShopYearTarget.platform')" align="center">
            <template #default="{ row }">
              <ElTag size="small" effect="plain">{{ platformLabel(row.platform) }}</ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="shopName"
            :label="$t('page.ecommerceShopYearTarget.shop')"
            align="center"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="shopCode"
            :label="$t('page.ecommerceShopYearTarget.shopCode')"
            align="center"
            show-overflow-tooltip
          />
          <ElTableColumn :label="$t('page.ecommerceShopYearTarget.builtinBadge')" align="center">
            <template #default="{ row }">
              <ElTag size="small" :type="row.builtin ? 'info' : 'success'" effect="light">
                {{
                  row.builtin
                    ? $t('page.ecommerceShopYearTarget.builtinBadge')
                    : $t('page.ecommerceShopYearTarget.customBadge')
                }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.ecommerceShopYearTarget.targetAmount')" align="center">
            <template #default="{ row }">
              <span class="target-value">{{ formatAmount(row.targetAmount) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.action')" align="center" fixed="right">
            <template #default="{ row }">
              <ElButton v-if="canEdit" link type="primary" @click="openEdit(row)">
                {{ $t('page.common.edit') }}
              </ElButton>
            </template>
          </ElTableColumn>
          <template #empty>
            <ElEmpty :description="$t('page.common.noData')" />
          </template>
        </ElTable>
      </div>
    </ElCard>

    <DailyImportDialog
      v-model="importVisible"
      :title="$t('page.ecommerceShopYearTarget.importTitle')"
      :tip="$t('page.ecommerceShopYearTarget.importTip')"
      :import-fn="importShopYearTargets"
      @imported="load"
    />

    <ElDialog
      v-model="editingVisible"
      :title="$t('page.ecommerceShopYearTarget.editTitle', { shop: editingRow?.shopName || '' })"
      width="480px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <div class="edit-meta">
        <ElTag v-if="editingRow" size="small" effect="plain">
          {{ platformLabel(editingRow.platform) }}
        </ElTag>
        <span class="edit-shop">{{ editingRow?.shopName }}</span>
        <span class="edit-code">{{ editingRow?.shopCode }}</span>
      </div>
      <ElForm label-position="top">
        <ElFormItem :label="editAmountLabel">
          <div class="amount-row">
            <ElInputNumber
              v-model="draftAmount"
              :min="0"
              :precision="editPrecision"
              :controls="false"
              :value-on-clear="null"
              placeholder="0.00"
              class="amount-input"
            />
            <ElSelect v-model="editUnit" style="width: 110px">
              <ElOption
                v-for="item in UNIT_OPTIONS"
                :key="item.value"
                :label="$t(item.labelKey)"
                :value="item.value"
              />
            </ElSelect>
          </div>
        </ElFormItem>
        <div class="edit-tip">{{ $t('page.ecommerceShopYearTarget.editTip') }}</div>
      </ElForm>
      <template #footer>
        <ElButton @click="editingVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="savingEdit" @click="saveEdit">
          {{ $t('page.common.save') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCard,
    ElDatePicker,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInputNumber,
    ElMessage,
    ElOption,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    downloadShopYearTargetTemplate,
    fetchShopYearTargets,
    importShopYearTargets,
    saveShopYearTargets,
    type ShopTargetRow
  } from '@/api/ecommerce'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { platformLabel as labelOf } from '../platforms'
  import DailyImportDialog from '../components/daily-import-dialog.vue'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'EcommerceShopYearTarget' })

  type AmountUnit = 'wan' | 'yuan' | 'yi'

  interface UnitOption {
    value: AmountUnit
    labelKey: string
    /** 换算到元的倍数 */
    factor: number
    precision: number
  }

  const UNIT_OPTIONS: UnitOption[] = [
    { value: 'wan', labelKey: 'page.ecommerceShopYearTarget.unitWan', factor: 10_000, precision: 2 },
    { value: 'yuan', labelKey: 'page.ecommerceShopYearTarget.unitYuan', factor: 1, precision: 2 },
    {
      value: 'yi',
      labelKey: 'page.ecommerceShopYearTarget.unitYi',
      factor: 100_000_000,
      precision: 4
    }
  ]

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canEdit = computed(() => hasPermission('ecommerce:shop-year-target:edit'))
  const canImport = computed(() => hasPermission('ecommerce:shop-year-target:import'))

  const currentYear = () => String(new Date().getFullYear())

  const year = ref(currentYear())
  const shopFilter = ref('')
  const loading = ref(false)
  const rows = ref<ShopTargetRow[]>([])
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const displayRows = computed(() =>
    shopFilter.value ? rows.value.filter((row) => row.shopKey === shopFilter.value) : rows.value
  )
  const shopOptions = computed(() => rows.value)

  const importVisible = ref(false)
  const templateDownloading = ref(false)
  const editingVisible = ref(false)
  const savingEdit = ref(false)
  const editingRow = ref<ShopTargetRow | null>(null)
  const editUnit = ref<AmountUnit>('wan')
  const draftAmount = ref<number | null>(null)
  /** 弹窗打开时的原始金额（元）与展示值，金额未改动时按原值保存，避免换算精度损失 */
  const initialAmount = ref<number | null>(null)
  const initialDraft = ref<number | null>(null)

  const unitOf = (value: AmountUnit) =>
    UNIT_OPTIONS.find((item) => item.value === value) ?? UNIT_OPTIONS[0]

  const editPrecision = computed(() => unitOf(editUnit.value).precision)
  const editAmountLabel = computed(() =>
    t('page.ecommerceShopYearTarget.targetAmountWithUnit', {
      unit: t(unitOf(editUnit.value).labelKey)
    })
  )

  const platformLabel = (platform: string) => labelOf(t, platform)
  const shopLabel = (row: ShopTargetRow) =>
    `${platformLabel(row.platform)} · ${row.shopName}（${row.shopCode}）`

  /** 列表自动缩放：过万显示为「万」，过亿显示为「亿」 */
  const formatAmount = (value?: number | null) => {
    if (value == null) return '-'
    const abs = Math.abs(value)
    if (abs >= 100_000_000) return `${(value / 100_000_000).toFixed(2)}亿`
    if (abs >= 10_000) return `${(value / 10_000).toFixed(2)}万`
    return value.toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  /** 弹窗默认单位按当前金额自动选择，便于直接按万/亿录入 */
  const autoUnitOf = (value?: number | null): AmountUnit => {
    if (value == null) return 'wan'
    const abs = Math.abs(value)
    if (abs >= 100_000_000) return 'yi'
    if (abs >= 10_000) return 'wan'
    return 'yuan'
  }

  const load = async () => {
    editingVisible.value = false
    loading.value = true
    try {
      rows.value = (await fetchShopYearTargets(year.value)) || []
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const displayIn = (value: number, unitValue: AmountUnit) => {
    const target = unitOf(unitValue)
    return Number((value / target.factor).toFixed(target.precision))
  }

  const openEdit = (row: ShopTargetRow) => {
    editingRow.value = row
    // 先清空草稿再切换单位，避免单位 watch 把上一条记录的值做换算
    draftAmount.value = null
    editUnit.value = autoUnitOf(row.targetAmount)
    const draft = row.targetAmount == null ? null : displayIn(row.targetAmount, editUnit.value)
    draftAmount.value = draft
    initialAmount.value = row.targetAmount ?? null
    initialDraft.value = draft
    editingVisible.value = true
  }

  const saveEdit = async () => {
    const row = editingRow.value
    if (!row) return
    savingEdit.value = true
    try {
      const unchanged =
        initialAmount.value != null &&
        initialDraft.value != null &&
        draftAmount.value != null &&
        Math.abs(draftAmount.value - initialDraft.value) < 1e-9
      const amount =
        draftAmount.value == null
          ? null
          : unchanged
            ? initialAmount.value
            : Number((draftAmount.value * unitOf(editUnit.value).factor).toFixed(2))
      await saveShopYearTargets(year.value, [{ shopKey: row.shopKey, targetAmount: amount }])
      ElMessage.success(t('page.ecommerceShopYearTarget.saveSuccess'))
      editingVisible.value = false
      await load()
    } finally {
      savingEdit.value = false
    }
  }

  const onDownloadTemplate = async () => {
    if (templateDownloading.value) return
    templateDownloading.value = true
    try {
      const blob = await downloadShopYearTargetTemplate(year.value)
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      saveAs(blob, `${t('page.ecommerceShopYearTarget.templateFileName')}-${year.value}.xlsx`)
      ElMessage.success(t('page.ecommerceShopYearTarget.downloadSuccess'))
    } catch {
      // 拦截器已提示
    } finally {
      templateDownloading.value = false
    }
  }

  /** 弹窗内切换单位时换算草稿金额，保证实际金额不因单位变化而改变 */
  watch(editUnit, (next, prev) => {
    if (!editingVisible.value || draftAmount.value == null) return
    const from = unitOf(prev)
    const to = unitOf(next)
    draftAmount.value = Number(
      ((draftAmount.value * from.factor) / to.factor).toFixed(to.precision)
    )
  })

  onMounted(load)
</script>

<style lang="scss" scoped>
  .ecommerce-shop-year-target {
    .filter-card {
      margin-bottom: 12px;
    }

    .toolbar {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }

    .scope-tip {
      font-size: 12px;
      color: var(--el-text-color-secondary);
      line-height: 1.6;
    }

    .target-value {
      font-variant-numeric: tabular-nums;
    }
  }

  // 弹窗内容挂载到 body，样式不能嵌套在页面根节点下
  .edit-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    font-size: 14px;
    color: var(--el-text-color-primary);
  }

  .edit-code {
    color: var(--el-text-color-secondary);
  }

  .amount-row {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
  }

  .amount-input {
    flex: 1;
  }

  .edit-tip {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    line-height: 1.6;
  }
</style>