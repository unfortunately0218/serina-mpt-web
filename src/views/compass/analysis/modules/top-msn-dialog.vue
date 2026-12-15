<!-- 罗盘分析：某供应商 / 三级分类下的款式（货号）销售排名 TOP -->
<template>
  <ElDialog
    :model-value="modelValue"
    :title="$t('page.compassTopMsn.dialogTitle', { name })"
    width="min(94vw, 1120px)"
    append-to-body
    destroy-on-close
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <div v-loading="loading" class="top-msn-body">
      <div class="top-msn-meta">
        <span>{{ name }}</span>
        <span v-if="data?.startDate">
          {{ $t('page.compassTopMsn.range', { start: data.startDate, end: data.endDate }) }}
        </span>
        <span v-if="data">
          {{
            $t('page.compassTopMsn.total', {
              amount: amountText(data.totalAmount),
              qty: numberText(data.totalQty)
            })
          }}
        </span>
      </div>

      <ElTable :data="rows" border stripe height="460" row-key="msn">
        <ElTableColumn type="index" label="#" width="52" align="center" />
        <ElTableColumn :label="$t('page.compassTopMsn.image')" width="84">
          <template #default="{ row }">
            <CompressedImage
              v-if="row.imageUrl"
              :src="row.imageUrl"
              :preview-src-list="[row.imageUrl]"
              class="thumb"
            />
            <span v-else class="no-img">-</span>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="msn" :label="$t('page.compassTopMsn.msn')" width="120" />
        <ElTableColumn prop="osn" :label="$t('page.compassTopMsn.osn')" width="120" />
        <ElTableColumn
          prop="productName"
          :label="$t('page.compassTopMsn.productName')"
          min-width="180"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="categoryName"
          :label="$t('page.compassTopMsn.categoryName')"
          min-width="130"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="salesAmount"
          :label="$t('page.compassTopMsn.salesAmount')"
          min-width="120"
          align="right"
        >
          <template #default="{ row }">¥{{ amountText(row.salesAmount) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="salesAmountShare"
          :label="$t('page.compassTopMsn.salesAmountShare')"
          width="92"
          align="right"
        >
          <template #default="{ row }">{{ percentText(row.salesAmountShare, 1) }}%</template>
        </ElTableColumn>
        <ElTableColumn
          prop="salesQty"
          :label="$t('page.compassTopMsn.salesQty')"
          width="90"
          align="right"
        >
          <template #default="{ row }">{{ numberText(row.salesQty) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="avgPrice"
          :label="$t('page.compassTopMsn.unitPrice')"
          width="100"
          align="right"
        >
          <template #default="{ row }">¥{{ amountText(row.avgPrice) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="exposureUv"
          :label="$t('page.compassTopMsn.exposureUv')"
          width="100"
          align="right"
        >
          <template #default="{ row }">{{ numberText(row.exposureUv) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="detailUv"
          :label="$t('page.compassTopMsn.detailUv')"
          width="100"
          align="right"
        >
          <template #default="{ row }">{{ numberText(row.detailUv) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="customerCount"
          :label="$t('page.compassTopMsn.customerCount')"
          width="90"
          align="right"
        >
          <template #default="{ row }">{{ numberText(row.customerCount) }}</template>
        </ElTableColumn>
      </ElTable>
    </div>
  </ElDialog>
</template>

<script setup lang="ts">
  import { computed } from 'vue'
  import { ElDialog, ElTable, ElTableColumn } from 'element-plus'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import type { CompassTopMsnResponse } from '@/api/compass-analysis'

  const props = defineProps<{
    modelValue: boolean
    loading: boolean
    /** 供应商名或三级分类名 */
    name: string
    data: CompassTopMsnResponse | null
  }>()

  defineEmits<{ (e: 'update:modelValue', value: boolean): void }>()

  const rows = computed(() => props.data?.rows ?? [])

  const numberText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })

  const amountText = (value?: number | null) =>
    Number(value ?? 0).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const percentText = (value?: number | null, digits = 2) => Number(value ?? 0).toFixed(digits)
</script>

<style lang="scss" scoped>
  .top-msn-body {
    min-height: 360px;
  }

  .top-msn-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    margin-bottom: 8px;
    font-size: 12px;
    color: var(--art-gray-600);

    span:first-child {
      font-weight: 600;
      color: var(--art-gray-800);
    }
  }

  .thumb {
    display: block;
    width: 46px;
    height: 58px;
    border-radius: 4px;
  }

  .no-img {
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }
</style>
