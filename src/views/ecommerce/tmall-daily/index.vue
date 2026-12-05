<template>
  <div class="ecommerce-daily">
    <DailyImportDialog
      v-model="importVisible"
      :title="$t('page.ecommerceCommon.importTitle')"
      :tip="$t('page.ecommerceTmall.importTip')"
      :import-fn="importTmallDaily"
      @imported="onImported"
    />
    <DailyEditDialog
      v-model="editVisible"
      :title="
        editMode === 'create'
          ? $t('page.ecommerceCommon.createTitle')
          : $t('page.ecommerceCommon.editTitle')
      "
      namespace="ecommerceTmall"
      :groups="TMALL_METRICS_GROUPS"
      :row="editingRow"
      :hint="$t('page.ecommerceTmall.metricHint')"
      show-store
      :saving="saving"
      @submit="onSave"
    />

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
        <ElFormItem :label="$t('page.ecommerceTmall.storeName')">
          <ElInput
            v-model="searchForm.storeName"
            :placeholder="$t('page.ecommerceTmall.storePlaceholder')"
            clearable
            style="width: 200px"
            @keyup.enter="onSearch"
          />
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
            <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch">
        <template #left>
<div class="toolbar">
        <ElButton v-if="canCreate" type="primary" @click="openCreate">
          {{ $t('page.ecommerceCommon.create') }}
        </ElButton>
        <ElButton v-if="canImport" type="success" @click="importVisible = true">
          {{ $t('page.ecommerceCommon.importExcel') }}
        </ElButton>
        <span class="toolbar__hint">{{ $t('page.ecommerceTmall.importTip') }}</span>
      </div>
        </template>
</ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable v-loading="loading" :data="rows" border stripe :max-height="maxHeight">
          <ElTableColumn
            prop="statDate"
            :label="$t('page.ecommerceCommon.dateRange')"
            width="120"
            fixed
          />
          <ElTableColumn
            prop="storeName"
            :label="$t('page.ecommerceTmall.storeName')"
            min-width="180"
            show-overflow-tooltip
          />
          <ElTableColumn
            :label="$t('page.ecommerceTmall.m_visitors')"
            min-width="100"
            align="right"
          >
            <template #default="{ row }">{{ formatInt(row.visitors) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceTmall.m_page_views')"
            min-width="100"
            align="right"
          >
            <template #default="{ row }">{{ formatInt(row.pageViews) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceTmall.m_pay_amount')"
            min-width="130"
            align="right"
          >
            <template #default="{ row }">{{ formatDecimal(row.payAmount) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceTmall.m_pay_buyers')"
            min-width="110"
            align="right"
          >
            <template #default="{ row }">{{ formatInt(row.payBuyers) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceTmall.m_pay_items')"
            min-width="100"
            align="right"
          >
            <template #default="{ row }">{{ formatInt(row.payItems) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceTmall.m_order_conversion_rate')"
            min-width="120"
            align="right"
          >
            <template #default="{ row }">
              {{ formatPercent(row.orderConversionRate) }}
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceTmall.m_pay_conversion_rate')"
            min-width="120"
            align="right"
          >
            <template #default="{ row }">
              {{ formatPercent(row.payConversionRate) }}
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceTmall.m_avg_order_value')"
            min-width="110"
            align="right"
          >
            <template #default="{ row }">{{ formatDecimal(row.avgOrderValue) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceTmall.m_uv_value')"
            min-width="100"
            align="right"
          >
            <template #default="{ row }">{{ formatDecimal(row.uvValue) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceTmall.m_refund_amount')"
            min-width="120"
            align="right"
          >
            <template #default="{ row }">{{ formatDecimal(row.refundAmount) }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="updatedAt"
            :label="$t('page.ecommerceTmall.importedAt')"
            width="180"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ formatDateTime(row.updatedAt) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.ecommerceCommon.edit')"
            width="90"
            fixed="right"
            align="center"
          >
            <template #default="{ row }">
              <ElButton v-if="canEdit" link type="primary" @click="openEdit(row)">
                {{ $t('page.ecommerceCommon.edit') }}
              </ElButton>
            </template>
          </ElTableColumn>
          <template #empty>
            <ElEmpty :description="$t('page.ecommerceCommon.empty')" />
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
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCard,
    ElDatePicker,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElMessage,
    ElPagination,
    ElTable,
    ElTableColumn
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    createTmallDaily,
    importTmallDaily,
    tmallDailyPage,
    updateTmallDaily,
    type TmallDailyRow
  } from '@/api/ecommerce'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import DailyEditDialog from '../components/daily-edit-dialog.vue'
  import DailyImportDialog from '../components/daily-import-dialog.vue'
  import { TMALL_METRICS_GROUPS } from './metrics'
  import { formatDateTime, formatDecimal, formatInt, formatPercent } from '../format'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'EcommerceTmallDaily' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canCreate = computed(() => hasPermission('ecommerce:tmall-daily:create'))
  const canEdit = computed(() => hasPermission('ecommerce:tmall-daily:edit'))
  const canImport = computed(() => hasPermission('ecommerce:tmall-daily:import'))

  const loading = ref(false)
  const rows = ref<TmallDailyRow[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const searchForm = ref<{
    dateRange: [string, string] | null
    storeName: string
  }>({ dateRange: null, storeName: '' })

  const importVisible = ref(false)
  const editVisible = ref(false)
  const editMode = ref<'create' | 'edit'>('edit')
  const editingRow = ref<Record<string, any> | null>(null)
  const saving = ref(false)

  const loadList = async () => {
    loading.value = true
    try {
      const res = await tmallDailyPage({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        startDate: searchForm.value.dateRange?.[0] || undefined,
        endDate: searchForm.value.dateRange?.[1] || undefined,
        storeName: searchForm.value.storeName.trim() || undefined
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
    searchForm.value = { dateRange: null, storeName: '' }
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

  const todayStr = () => {
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  }

  const openCreate = () => {
    editMode.value = 'create'
    editingRow.value = { statDate: todayStr(), storeName: '' }
    editVisible.value = true
  }

  const openEdit = (row: TmallDailyRow) => {
    editMode.value = 'edit'
    editingRow.value = { ...row }
    editVisible.value = true
  }

  const onSave = async (data: Record<string, any>) => {
    saving.value = true
    try {
      if (editMode.value === 'create') {
        await createTmallDaily(data)
        ElMessage.success(t('page.ecommerceCommon.createSuccess'))
        pageNum.value = 1
      } else {
        const id = editingRow.value?.id
        if (!id) return
        await updateTmallDaily(id, data)
        ElMessage.success(t('page.ecommerceCommon.saveSuccess'))
      }
      editVisible.value = false
      loadList()
    } finally {
      saving.value = false
    }
  }

  onMounted(loadList)
</script>

<style lang="scss" scoped>
  .ecommerce-daily {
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

    .pager {
      margin-top: 16px;
      justify-content: flex-end;
    }
  }
</style>
