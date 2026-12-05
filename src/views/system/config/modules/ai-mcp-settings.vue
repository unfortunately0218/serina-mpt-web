<!-- AI 助手与 MCP 接口 -->
<template>
  <ElTabs v-model="activeTab" class="ai-mcp-tabs">
    <ElTabPane :label="$t('page.systemConfig.aiTab')" name="ai">
      <AiSettings />
    </ElTabPane>
    <ElTabPane :label="$t('page.systemConfig.mcpTab')" name="mcp">
      <McpSettings />
    </ElTabPane>
  </ElTabs>
</template>

<script setup lang="ts">
  import { ElTabPane, ElTabs } from 'element-plus'
  import AiSettings from './ai-settings.vue'
  import McpSettings from './mcp-settings.vue'

  defineOptions({ name: 'AiMcpSettings' })

  const activeTab = ref('ai')
</script>

<style lang="scss" scoped>
  .ai-mcp-tabs {
    :deep(.el-tabs__header) {
      margin-bottom: 16px;
    }
  }
</style>
