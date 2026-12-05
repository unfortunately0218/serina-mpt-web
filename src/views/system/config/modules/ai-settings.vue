<!-- AI 助手设置 -->
<template>
  <div v-loading="loading" class="ai-settings">
    <ElAlert class="tip" type="info" :closable="false" show-icon :title="$t('page.cfgAi.tip')" />

    <ElForm label-width="130px" class="ai-form" :disabled="!canWrite" @submit.prevent>
      <ElFormItem :label="$t('page.cfgAi.secretId')">
        <ElInput
          v-model="form['ai.tencent.secretId']"
          :placeholder="$t('page.cfgAi.secretIdPlaceholder')"
          autocomplete="off"
        />
        <div class="field-tip">{{ $t('page.cfgAi.secretIdTip') }}</div>
      </ElFormItem>

      <ElFormItem :label="$t('page.cfgAi.secretKey')">
        <ElInput
          v-model="form['ai.tencent.secretKey']"
          type="password"
          show-password
          :placeholder="$t('page.cfgAi.secretKeyPlaceholder')"
          autocomplete="new-password"
        />
        <div class="field-tip">{{ $t('page.cfgAi.secretKeyTip') }}</div>
      </ElFormItem>

      <ElFormItem :label="$t('page.cfgAi.region')">
        <ElSelect
          v-model="form['ai.tencent.region']"
          filterable
          allow-create
          default-first-option
          class="region-select"
        >
          <ElOption v-for="r in REGIONS" :key="r" :label="r" :value="r" />
        </ElSelect>
        <div class="field-tip">{{ $t('page.cfgAi.regionTip') }}</div>
      </ElFormItem>

      <ElFormItem :label="$t('page.cfgAi.enterpriseId')">
        <ElInput
          v-model="form['ai.tencent.enterpriseId']"
          :placeholder="$t('page.cfgAi.enterpriseIdPlaceholder')"
          autocomplete="off"
        />
        <div class="field-tip">{{ $t('page.cfgAi.enterpriseIdTip') }}</div>
      </ElFormItem>

      <ElFormItem :label="$t('page.cfgAi.agentId')">
        <ElInput
          v-model="form['ai.tencent.agentId']"
          :placeholder="$t('page.cfgAi.agentIdPlaceholder')"
          autocomplete="off"
        />
        <div class="field-tip">{{ $t('page.cfgAi.agentIdTip') }}</div>
      </ElFormItem>

      <ElFormItem :label="$t('page.cfgAi.versionId')">
        <ElInput
          v-model="form['ai.tencent.versionId']"
          :placeholder="$t('page.cfgAi.versionIdPlaceholder')"
          autocomplete="off"
        />
      </ElFormItem>

      <ElFormItem v-if="agentUrl" :label="$t('page.cfgAi.agentUrl')">
        <div class="url-field">
          <ElInput :model-value="agentUrl" readonly />
          <ElButton :title="$t('page.cfgAi.copy')" @click="copyAgentUrl">
            <ElIcon><CopyDocument /></ElIcon>
          </ElButton>
        </div>
        <div class="field-tip">{{ $t('page.cfgAi.agentUrlTip') }}</div>
      </ElFormItem>

      <ElFormItem :label="$t('page.cfgAi.agentPrompt')">
        <div class="prompt-field">
          <ElAlert
            v-if="promptFailed"
            class="prompt-alert"
            type="warning"
            :closable="false"
            show-icon
          >
            <template #title>
              {{ $t('page.cfgAi.promptLoadFailed') }}
              <ElLink type="primary" :underline="false" @click="loadPrompt">
                {{ $t('page.cfgAi.reload') }}
              </ElLink>
            </template>
          </ElAlert>
          <ElInput ref="promptInputRef" v-model="agentPrompt" type="textarea" :rows="14" readonly />
          <div class="prompt-actions">
            <ElButton :disabled="!agentPrompt" @click="copyPrompt">
              {{ promptCopied ? $t('page.cfgAi.promptCopied') : $t('page.cfgAi.copyPrompt') }}
            </ElButton>
            <span class="field-tip">{{ $t('page.cfgAi.agentPromptTip') }}</span>
          </div>
        </div>
      </ElFormItem>
    </ElForm>

    <div class="footer">
      <ElButton v-if="canWrite" type="primary" size="small" :loading="saving" @click="save">
        {{ $t('page.cfgAi.saveConfig') }}
      </ElButton>
      <ElButton
        size="small"
        :loading="testing"
        :disabled="!form['ai.tencent.secretId'] || !form['ai.tencent.agentId']"
        @click="testConnection"
      >
        {{ $t('page.cfgAi.testConnection') }}
      </ElButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { CopyDocument } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import {
    ElAlert,
    ElButton,
    ElForm,
    ElFormItem,
    ElIcon,
    ElInput,
    ElLink,
    ElMessage,
    ElOption,
    ElSelect
  } from 'element-plus'
  import { fetchAiConfig, saveAiConfig, fetchAiPrompt, testAiConfig, type AiConfig } from '@/api/ai'
  import { copyText } from '@/utils/ui/clipboard'

  defineOptions({ name: 'AiSettings' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const REGIONS = ['ap-beijing', 'ap-shanghai', 'ap-guangzhou', 'ap-hongkong', 'ap-singapore']

  const loading = ref(false)
  const saving = ref(false)
  const testing = ref(false)
  const agentPrompt = ref('')
  const promptCopied = ref(false)
  const promptFailed = ref(false)
  const promptInputRef = ref<any>(null)

  const form = reactive<AiConfig>({
    'ai.tencent.secretId': '',
    'ai.tencent.secretKey': '',
    'ai.tencent.region': 'ap-beijing',
    'ai.tencent.enterpriseId': '',
    'ai.tencent.agentId': '',
    'ai.tencent.versionId': ''
  })

  // Agent 地址由 AgentId 推导，后台只读展示
  const agentUrl = computed(() => {
    const id = form['ai.tencent.agentId'].trim()
    return id ? `https://${id}.ma.workbuddy.cn` : ''
  })

  const isMasked = (value: string) => value.includes('****')

  const loadPrompt = async () => {
    try {
      agentPrompt.value = await fetchAiPrompt()
    } catch {
      agentPrompt.value = ''
    }
    promptFailed.value = !agentPrompt.value
  }

  const load = async () => {
    loading.value = true
    try {
      // 配置与提示词分别加载：任一失败都不影响另一个展示
      const [config, prompt] = await Promise.allSettled([fetchAiConfig(), fetchAiPrompt()])
      if (config.status === 'fulfilled') {
        Object.assign(form, config.value)
      }
      if (prompt.status === 'fulfilled') {
        agentPrompt.value = prompt.value
      }
      promptFailed.value = prompt.status !== 'fulfilled' || !prompt.value
      if (!form['ai.tencent.region']) {
        form['ai.tencent.region'] = 'ap-beijing'
      }
    } finally {
      loading.value = false
    }
  }

  const save = async () => {
    if (!form['ai.tencent.secretId'].trim()) {
      ElMessage.warning(t('page.cfgAi.secretIdRequired'))
      return
    }
    if (!form['ai.tencent.secretKey'].trim()) {
      ElMessage.warning(t('page.cfgAi.secretKeyRequired'))
      return
    }
    if (!form['ai.tencent.agentId'].trim()) {
      ElMessage.warning(t('page.cfgAi.agentIdRequired'))
      return
    }
    saving.value = true
    try {
      const payload: Partial<AiConfig> = {
        'ai.tencent.secretId': form['ai.tencent.secretId'].trim(),
        'ai.tencent.region': form['ai.tencent.region'].trim() || 'ap-beijing',
        'ai.tencent.enterpriseId': form['ai.tencent.enterpriseId'].trim(),
        'ai.tencent.agentId': form['ai.tencent.agentId'].trim(),
        'ai.tencent.versionId': form['ai.tencent.versionId'].trim()
      }
      // 脱敏 SecretKey 不提交，避免覆盖后端已保存的真实值
      if (!isMasked(form['ai.tencent.secretKey'])) {
        payload['ai.tencent.secretKey'] = form['ai.tencent.secretKey'].trim()
      }
      await saveAiConfig(payload)
      await loadPrompt()
      ElMessage.success(t('page.cfgAi.saved'))
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  const testConnection = async () => {
    testing.value = true
    try {
      const secretKey = form['ai.tencent.secretKey'].trim()
      const message = await testAiConfig({
        secretId: form['ai.tencent.secretId'].trim() || undefined,
        secretKey: secretKey && !isMasked(secretKey) ? secretKey : undefined,
        region: form['ai.tencent.region'].trim() || undefined,
        enterpriseId: form['ai.tencent.enterpriseId'].trim() || undefined,
        agentId: form['ai.tencent.agentId'].trim() || undefined,
        versionId: form['ai.tencent.versionId'].trim() || undefined
      })
      ElMessage.success(t('page.cfgAi.testSuccess', { message }))
    } catch (e: any) {
      ElMessage.error(
        t('page.cfgAi.testFailed', { message: e?.message || t('page.cfgAi.unknownError') })
      )
    } finally {
      testing.value = false
    }
  }

  const copyAgentUrl = async () => {
    if (!agentUrl.value) return
    if (await copyText(agentUrl.value)) {
      ElMessage.success(t('page.common.copySuccess'))
    } else {
      ElMessage.error(t('page.cfgAi.copyFailed'))
    }
  }

  const copyPrompt = async () => {
    if (!agentPrompt.value) {
      ElMessage.warning(t('page.cfgAi.promptEmpty'))
      return
    }
    if (await copyText(agentPrompt.value)) {
      promptCopied.value = true
      window.setTimeout(() => (promptCopied.value = false), 2000)
      ElMessage.success(t('page.common.copySuccess'))
      return
    }
    // 浏览器拒绝写入剪贴板时选中提示词，让用户直接 Ctrl+C 复制
    promptInputRef.value?.focus?.()
    promptInputRef.value?.select?.()
    ElMessage.warning(t('page.cfgAi.copyManual'))
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .ai-settings {
    max-width: 720px;
  }

  .tip {
    margin-bottom: 16px;
  }

  .ai-form {
    margin-top: 8px;
  }

  .region-select {
    width: 280px;
  }

  .url-field {
    display: flex;
    gap: 8px;
    width: 100%;
  }

  .prompt-field {
    width: 100%;
  }

  .prompt-alert {
    margin-bottom: 8px;
  }

  .prompt-actions {
    display: flex;
    gap: 12px;
    align-items: center;
    margin-top: 8px;
  }

  .field-tip {
    margin-top: 4px;
    color: var(--el-text-color-secondary);
    font-size: 12px;
    line-height: 1.4;
  }

  .footer {
    display: flex;
    gap: 8px;
    margin-top: 8px;
  }
</style>
