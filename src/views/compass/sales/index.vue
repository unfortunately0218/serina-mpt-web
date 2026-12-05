<template>
  <div class="compass-sales-tabs">
    <ElTabs v-model="activeTab" class="sales-tabs">
      <ElTabPane :label="$t('menus.compass.sales')" name="detail" lazy>
        <CompassSalesDetail />
      </ElTabPane>
      <ElTabPane
        v-if="canViewExternal"
        :label="$t('menus.ecommerce.vipExternalSales')"
        name="external"
        lazy
      >
        <VipExternalSalesPage />
      </ElTabPane>
    </ElTabs>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue'
  import { ElTabPane, ElTabs } from 'element-plus'
  import CompassSalesDetail from './detail.vue'
  import VipExternalSalesPage from '@/views/ecommerce/vip-external-sales/index.vue'
  import { usePermission } from '@/hooks/core/usePermission'

  defineOptions({ name: 'CompassSales' })

  const { hasPermission } = usePermission()
  const canViewExternal = computed(
    () =>
      hasPermission('compass:sales:external:view') ||
      hasPermission('ecommerce:daily-report:view') ||
      hasPermission('ecommerce:shop-daily:view')
  )

  const activeTab = ref<'detail' | 'external'>('detail')
</script>

<style lang="scss" scoped>
  .compass-sales-tabs {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .sales-tabs {
    display: flex;
    flex-direction: column;
    height: 100%;

    :deep(.el-tabs__content) {
      flex: 1;
      min-height: 0;
    }

    :deep(.el-tab-pane) {
      height: 100%;
      overflow: auto;
    }
  }
</style>
