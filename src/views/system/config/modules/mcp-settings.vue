<!-- MCP 接入信息与访问令牌（地址由服务端生成，令牌在后台创建/删除） -->
<template>
  <div class="mcp-settings" v-loading="loading">
    <ElForm label-width="160px" class="cfg-form" @submit.prevent>
      <ElFormItem :label="$t('page.cfgMcp.url')">
        <ElInput v-model="info.url" readonly class="url-input">
          <template #append>
            <ElButton :disabled="!info.url" @click="copyUrlValue">
              {{ urlCopied ? $t('page.cfgMcp.copied') : $t('page.cfgMcp.copy') }}
            </ElButton>
          </template>
        </ElInput>
        <div class="tip">{{ $t('page.cfgMcp.urlTip') }}</div>
      </ElFormItem>
      <ElFormItem :label="$t('page.cfgMcp.authHeader')">
        <span class="meta">{{ info.authHeader }}</span>
      </ElFormItem>
      <ElFormItem :label="$t('page.cfgMcp.protocol')">
        <span class="meta">{{ info.protocolVersion }}</span>
      </ElFormItem>
    </ElForm>

    <div class="section">
      <div class="section-head">
        <div class="section-title">{{ $t('page.cfgMcp.tokenSection') }}</div>
        <ElButton v-if="canWrite" type="primary" @click="openCreate">
          {{ $t('page.cfgMcp.addToken') }}
        </ElButton>
      </div>
      <div class="tip token-tip">{{ $t('page.cfgMcp.tokenSectionTip') }}</div>
      <ElTable :data="tokens" border v-loading="tokenLoading">
        <ElTableColumn prop="name" :label="$t('page.cfgMcp.tokenName')" min-width="160" />
        <ElTableColumn :label="$t('page.cfgMcp.tokenPrefix')" min-width="180">
          <template #default="{ row }">
            <span class="mono">{{ row.tokenPrefix }}…</span>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.cfgMcp.tokenOwner')" min-width="120">
          <template #default="{ row }">{{ row.ownerName || '—' }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.cfgMcp.tokenCreated')" min-width="170">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.cfgMcp.tokenLastUsed')" min-width="170">
          <template #default="{ row }">
            {{ row.lastUsedTime ? formatTime(row.lastUsedTime) : $t('page.cfgMcp.tokenNeverUsed') }}
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="canWrite"
          :label="$t('page.cfgMcp.actions')"
          width="100"
          align="center"
        >
          <template #default="{ row }">
            <ElButton link type="danger" @click="removeToken(row)">
              {{ $t('page.common.delete') }}
            </ElButton>
          </template>
        </ElTableColumn>
        <template #empty>
          <span class="empty">{{ $t('page.cfgMcp.emptyTokens') }}</span>
        </template>
      </ElTable>
    </div>

    <div class="section">
      <div class="section-title">{{ $t('page.cfgMcp.howTo') }}</div>
      <ol class="steps">
        <li>{{ $t('page.cfgMcp.step1') }}</li>
        <li>{{ $t('page.cfgMcp.step2') }}</li>
        <li>{{ $t('page.cfgMcp.step3') }}</li>
        <li>{{ $t('page.cfgMcp.step4') }}</li>
        <li>{{ $t('page.cfgMcp.step5') }}</li>
      </ol>
    </div>

    <div class="section">
      <div class="section-title">{{ $t('page.cfgMcp.toolList') }}</div>
      <ElTable :data="info.tools" border>
        <ElTableColumn prop="name" :label="$t('page.cfgMcp.toolName')" min-width="180" />
        <ElTableColumn prop="description" :label="$t('page.cfgMcp.toolDesc')" min-width="420" />
      </ElTable>
    </div>

    <ElDialog
      v-model="createVisible"
      :title="$t('page.cfgMcp.createTitle')"
      width="520px"
      @closed="tokenName = ''"
    >
      <ElForm label-width="90px" @submit.prevent>
        <ElFormItem :label="$t('page.cfgMcp.tokenName')">
          <ElInput
            v-model="tokenName"
            maxlength="50"
            show-word-limit
            :placeholder="$t('page.cfgMcp.tokenNamePlaceholder')"
            @keyup.enter="submitCreate"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="createVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="creating" @click="submitCreate">
          {{ $t('page.cfgMcp.generate') }}
        </ElButton>
      </template>
    </ElDialog>

    <ElDialog
      v-model="tokenVisible"
      :title="$t('page.cfgMcp.createdTitle')"
      width="560px"
      @closed="createdToken = ''"
    >
      <ElAlert :title="$t('page.cfgMcp.createdTip')" type="warning" :closable="false" show-icon />
      <ElInput v-model="createdToken" readonly class="token-output">
        <template #append>
          <ElButton :disabled="!createdToken" @click="copyCreatedTokenValue">
            {{ tokenCopied ? $t('page.cfgMcp.copied') : $t('page.cfgMcp.copy') }}
          </ElButton>
        </template>
      </ElInput>
      <template #footer>
        <ElButton type="primary" @click="tokenVisible = false">
          {{ $t('page.common.confirm') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElDialog,
    ElForm,
    ElFormItem,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElTable,
    ElTableColumn
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { copyText } from '@/utils/ui/clipboard'
  import {
    createMcpToken,
    deleteMcpToken,
    fetchMcpInfo,
    fetchMcpTokens,
    type McpInfo,
    type McpTokenItem
  } from '@/api/mcp'

  defineOptions({ name: 'McpSettings' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const loading = ref(false)
  const tokenLoading = ref(false)
  const creating = ref(false)
  const urlCopied = ref(false)
  const tokenCopied = ref(false)

  const info = ref<McpInfo>({
    url: '',
    authHeader: 'Authorization: Bearer <token>',
    protocolVersion: '',
    tools: []
  })
  const tokens = ref<McpTokenItem[]>([])

  const createVisible = ref(false)
  const tokenVisible = ref(false)
  const tokenName = ref('')
  const createdToken = ref('')

  const formatTime = (value?: string | null) => (value ? value.replace('T', ' ').slice(0, 19) : '—')

  const copyUrlValue = async () => {
    if (!info.value.url) return
    if (await copyText(info.value.url)) {
      urlCopied.value = true
      window.setTimeout(() => (urlCopied.value = false), 2000)
      ElMessage.success(t('page.common.copySuccess'))
    } else {
      ElMessage.error(t('page.cfgMcp.copyFailed'))
    }
  }

  const copyCreatedTokenValue = async () => {
    if (!createdToken.value) return
    if (await copyText(createdToken.value)) {
      tokenCopied.value = true
      window.setTimeout(() => (tokenCopied.value = false), 2000)
      ElMessage.success(t('page.common.copySuccess'))
    } else {
      ElMessage.error(t('page.cfgMcp.copyFailed'))
    }
  }

  const load = async () => {
    loading.value = true
    try {
      info.value = await fetchMcpInfo()
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
    await loadTokens()
  }

  const loadTokens = async () => {
    tokenLoading.value = true
    try {
      tokens.value = await fetchMcpTokens()
    } catch {
      // 拦截器已提示
    } finally {
      tokenLoading.value = false
    }
  }

  const openCreate = () => {
    tokenName.value = ''
    createVisible.value = true
  }

  const submitCreate = async () => {
    const name = tokenName.value.trim()
    if (!name) {
      ElMessage.warning(t('page.cfgMcp.tokenNameRequired'))
      return
    }
    creating.value = true
    try {
      const result = await createMcpToken(name)
      createdToken.value = result.token
      createVisible.value = false
      tokenVisible.value = true
      await loadTokens()
    } catch {
      // 拦截器已提示
    } finally {
      creating.value = false
    }
  }

  const removeToken = async (row: McpTokenItem) => {
    try {
      await ElMessageBox.confirm(
        t('page.cfgMcp.deleteConfirm', { name: row.name }),
        t('page.cfgMcp.deleteTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.common.delete'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    try {
      await deleteMcpToken(row.id)
      ElMessage.success(t('page.cfgMcp.deleted'))
      await loadTokens()
    } catch {
      // 拦截器已提示
    }
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .cfg-form {
    max-width: 720px;
  }

  .url-input {
    width: 100%;
  }

  .tip {
    margin-top: 6px;
    color: var(--el-text-color-secondary);
    font-size: 12px;
    line-height: 1.6;
  }

  .token-tip {
    margin: 0 0 12px;
  }

  .meta {
    color: var(--el-text-color-regular);
  }

  .mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
  }

  .empty {
    color: var(--el-text-color-secondary);
  }

  .section {
    margin-top: 24px;
  }

  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .section-title {
    margin-bottom: 12px;
    font-size: 14px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .section-head .section-title {
    margin-bottom: 0;
  }

  .steps {
    margin: 0;
    padding-left: 20px;
    color: var(--el-text-color-regular);
    font-size: 13px;
    line-height: 2;
  }

  .token-output {
    margin-top: 16px;
  }
</style>
