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
      <ElTabs v-model="activeTab">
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
        <ElTabPane :label="$t('page.systemConfig.weatherTab')" name="weather">
          <WeatherSettings />
        </ElTabPane>
        <ElTabPane :label="$t('page.systemConfig.wpsTab')" name="wps">
          <WpsSettings />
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
  import WeatherSettings from './modules/weather-settings.vue'
  import WpsSettings from './modules/wps-settings.vue'
  import AiMcpSettings from './modules/ai-mcp-settings.vue'

  defineOptions({ name: 'SystemConfig' })

  const activeTab = ref('sms')

  const userStore = useUserStore()
  const canWrite = computed(
    () => userStore.info.permissions?.includes('system:config:write') === true
  )
  provide('systemConfigCanWrite', canWrite)
</script>

<style lang="scss" scoped>
  .config-page {
    height: var(--art-full-height);
    overflow: auto;
  }

  .config-page :deep(.el-card) {
    height: 100%;
    overflow: hidden;

    > .el-card__body {
      height: 100%;
      overflow: auto;
      position: relative;
    }
  }

  .readonly-tip {
    margin-bottom: 12px;
  }
</style>
