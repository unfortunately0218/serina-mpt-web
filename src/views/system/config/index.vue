<!-- 系统配置 -->
<template>
  <div class="config-page">
    <ElCard shadow="never">
      <ElAlert
        v-if="!canWrite"
        class="readonly-tip"
        type="info"
        :closable="false"
        show-icon
        :title="$t('page.systemConfig.readonlyTip')"
      />
      <ElTabs v-model="activeTab" tab-position="left" class="config-tabs">
        <!-- <ElTabPane :label="$t('page.systemConfig.payTab')" name="pay">
          <PaySettings />
        </ElTabPane> -->
        <ElTabPane :label="$t('page.systemConfig.smsTab')" name="sms">
          <SmsSettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.sesTab')" name="ses">
          <SesSettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.storageTab')" name="storage">
          <StorageSettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.productTab')" name="product">
          <ProductSettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.siteTab')" name="site">
          <SiteSettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.securityTab')" name="security">
          <SecuritySettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.aikucunTab')" name="aikucun">
          <AikucunSettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.pddTab')" name="pdd">
          <PddSettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.vipTab')" name="vip">
          <VipSettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.weatherTab')" name="weather">
          <WeatherSettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.aiMcpTab')" name="ai-mcp">
          <AiMcpSettings />
        </ElTabPane>
      </ElTabs>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { ElAlert, ElCard, ElTabPane, ElTabs } from 'element-plus'
  import { useUserStore } from '@/store/modules/user'
  import PaySettings from './modules/pay-settings.vue'
  import SmsSettings from './modules/sms-settings.vue'
  import SesSettings from './modules/ses-settings.vue'
  import StorageSettings from './modules/storage-settings.vue'
  import ProductSettings from './modules/product-settings.vue'
  import SiteSettings from './modules/site-settings.vue'
  import SecuritySettings from './modules/security-settings.vue'
  import AikucunSettings from './modules/aikucun-settings.vue'
  import PddSettings from './modules/pdd-settings.vue'
  import VipSettings from './modules/vip-settings.vue'
  import WeatherSettings from './modules/weather-settings.vue'
  import AiMcpSettings from './modules/ai-mcp-settings.vue'

  defineOptions({ name: 'SystemConfig' })

  const activeTab = ref('sms')

  const userStore = useUserStore()
  const canWrite = computed(
    () => userStore.info.permissions?.includes('system:config:write') === true
  )
  const canCancelStorageMigration = computed(
    () => userStore.info.permissions?.includes('system:config:migration-cancel') === true
  )
  provide('systemConfigCanWrite', canWrite)
  provide('systemConfigCanCancelStorageMigration', canCancelStorageMigration)
</script>

<style lang="scss" scoped>
  .config-page {
    display: flex;
    flex: 1;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .config-page :deep(.el-card) {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    overflow: hidden;

    > .el-card__body {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
      position: relative;
    }
  }

  .readonly-tip {
    margin-bottom: 12px;
    flex-shrink: 0;
  }

  .config-tabs {
    display: flex;
    flex: 1;
    align-items: stretch;
    width: 100%;
    height: 100%;
    min-height: 0;

    :deep(.el-tabs__header.is-left) {
      width: 156px;
      height: 100%;
      flex-shrink: 0;
      margin-right: 0;
      border-right: 1px solid var(--art-card-border);
    }

    :deep(.el-tabs__nav-wrap.is-left) {
      height: 100%;
      margin-right: 0;

      &::after {
        display: none;
      }
    }

    :deep(.el-tabs__nav-scroll) {
      height: 100%;
    }

    :deep(.el-tabs__active-bar.is-left) {
      display: none;
    }

    :deep(.el-tabs__item.is-left) {
      height: 40px;
      margin-bottom: 4px;
      padding: 0 14px;
      justify-content: flex-start;
      text-align: left;
      border-radius: 8px;
      transition:
        color 0.2s ease,
        background-color 0.2s ease;
    }

    :deep(.el-tabs__item.is-left:hover) {
      background: var(--art-hover-color);
    }

    :deep(.el-tabs__item.is-left.is-active) {
      font-weight: 600;
      color: var(--theme-color);
      background: var(--art-el-active-color);
    }

    > :deep(.el-tabs__content) {
      flex: 1;
      height: 100%;
      min-width: 0;
      min-height: 0;
      overflow-y: auto;
      padding: 0 4px 8px 20px;

      > .el-tab-pane {
        min-height: 100%;
      }
    }
  }

  @media (max-width: 640px) {
    .config-tabs {
      :deep(.el-tabs__header.is-left) {
        width: 108px;
      }

      :deep(.el-tabs__item.is-left) {
        padding: 0 8px;
        font-size: 12px;
      }

      > :deep(.el-tabs__content) {
        padding-left: 12px;
      }
    }
  }
</style>
