<!-- AI 助手聊天窗口 -->
<template>
  <div>
    <ElDrawer v-model="isDrawerVisible" :size="isMobile ? '100%' : '1170px'" :with-header="false">
      <div class="chat-header">
        <div>
          <span class="text-base font-medium">{{ $t('page.compChat.assistant') }}</span>
          <div class="mt-1.5 flex-c gap-1">
            <div
              class="h-2 w-2 rounded-full"
              :class="isReady ? 'bg-success/100' : 'bg-warning/100'"
            ></div>
            <span class="text-xs text-g-600">{{
              isReady ? $t('page.compChat.online') : $t('page.compChat.offline')
            }}</span>
          </div>
        </div>
        <div class="flex-c gap-2">
          <ElTooltip :content="$t('page.compChat.artifacts')" placement="bottom">
            <ElButton text size="small" class="artifact-entry" @click="openArtifacts">
              <ArtSvgIcon icon="ri:inbox-archive-line" class="text-lg" />
              <span v-if="sessionArtifactCount" class="artifact-entry-count">{{
                sessionArtifactCount
              }}</span>
            </ElButton>
          </ElTooltip>
          <ElTooltip :content="$t('page.compChat.clear')" placement="bottom">
            <ElButton text size="small" @click="clearHistory">
              <ArtSvgIcon icon="ri:delete-bin-line" class="text-lg" />
            </ElButton>
          </ElTooltip>
          <ElIcon class="c-p" :size="20" @click="closeChat">
            <Close />
          </ElIcon>
        </div>
      </div>

      <div class="chat-body">
        <!-- 消息区域 -->
        <div class="message-area" ref="messageContainer">
          <div v-if="messages.length === 0" class="empty-hint">
            <img :src="aiAvatar" class="empty-icon" alt="AI" />
            <p>{{ $t('page.compChat.emptyTitle') }}</p>
            <p class="empty-sub">{{ $t('page.compChat.emptyDesc') }}</p>
            <div class="quick-questions">
              <ElButton
                v-for="q in quickQuestions"
                :key="q"
                size="small"
                round
                @click="sendQuick(q)"
                >{{ q }}</ElButton
              >
            </div>
          </div>

          <template v-for="(message, index) in messages" :key="message.id ?? index">
            <div
              :class="[
                'message-row',
                message.role === 'user' ? 'is-me' : 'is-ai',
                editingIndex === index ? 'is-editing' : ''
              ]"
            >
              <ElAvatar
                :size="32"
                :src="message.role === 'user' ? userAvatar : aiAvatar"
                :class="['shrink-0', message.role === 'user' ? '' : 'is-ai-avatar']"
              />
              <div :class="['message-content', message.role === 'user' ? 'is-me' : 'is-ai']">
                <div class="message-sender">
                  <span class="font-medium">{{
                    message.role === 'user' ? userName : $t('page.compChat.assistant')
                  }}</span>
                  <span class="text-g-600">{{ message.time }}</span>
                </div>

                <!-- 联网搜索过程 -->
                <div
                  v-if="message.role === 'assistant' && message.searchSteps?.length"
                  class="search-box"
                >
                  <div class="search-header" @click="message.searchOpen = !message.searchOpen">
                    <ArtSvgIcon icon="ri:global-line" class="text-sm" />
                    <span>{{ $t('page.compChat.webSearch') }}</span>
                    <span v-if="searchQueryCount(message)" class="search-count">
                      {{ $t('page.compChat.searchCount', { count: searchQueryCount(message) }) }}
                    </span>
                    <ArtSvgIcon
                      :icon="message.searchOpen ? 'ri:arrow-up-s-line' : 'ri:arrow-down-s-line'"
                      class="ml-auto text-sm"
                    />
                  </div>
                  <div v-show="message.searchOpen" class="search-body">
                    <div v-for="(step, i) in message.searchSteps" :key="i" class="search-step">
                      <template v-if="step.type === 'search' || step.type === 'query'">
                        <ArtSvgIcon icon="ri:search-line" class="shrink-0" />
                        <span>{{ $t('page.compChat.searchQuery', { query: step.query }) }}</span>
                      </template>
                      <template v-else-if="step.type === 'source'">
                        <ArtSvgIcon icon="ri:link" class="shrink-0" />
                        <a :href="step.url" target="_blank" rel="noopener noreferrer">{{
                          step.title || step.url
                        }}</a>
                      </template>
                      <template v-else-if="step.type === 'done'">
                        <ArtSvgIcon icon="ri:check-line" class="shrink-0" />
                        <span>{{ $t('page.compChat.searchDone') }}</span>
                      </template>
                      <template v-else-if="step.type === 'unavailable'">
                        <ArtSvgIcon icon="ri:alert-line" class="shrink-0" />
                        <span>{{ $t('page.compChat.searchUnavailable') }}</span>
                      </template>
                      <template v-else>
                        <ArtSvgIcon icon="ri:search-line" class="shrink-0" />
                        <span>{{ $t('page.compChat.searchStart') }}</span>
                      </template>
                    </div>
                    <div
                      v-if="message.streaming && !searchFinished(message)"
                      class="search-step is-muted"
                    >
                      <span class="status-spinner shrink-0"></span>
                      <span>{{ $t('page.compChat.searching') }}</span>
                    </div>
                  </div>
                </div>

                <!-- 工具调用过程 -->
                <div
                  v-if="message.role === 'assistant' && message.toolSteps?.length"
                  class="tool-box"
                >
                  <div class="search-header" @click="message.toolOpen = !message.toolOpen">
                    <ArtSvgIcon icon="ri:tools-line" class="text-sm" />
                    <span>{{ $t('page.compChat.toolCall') }}</span>
                    <span class="search-count">
                      {{ $t('page.compChat.toolCount', { count: message.toolSteps.length }) }}
                    </span>
                    <ArtSvgIcon
                      :icon="message.toolOpen ? 'ri:arrow-up-s-line' : 'ri:arrow-down-s-line'"
                      class="ml-auto text-sm"
                    />
                  </div>
                  <div v-show="message.toolOpen" class="search-body">
                    <div v-for="tool in message.toolSteps" :key="tool.id" class="tool-step">
                      <span v-if="isToolRunning(tool)" class="status-spinner shrink-0"></span>
                      <ArtSvgIcon v-else :icon="toolIcon(tool)" class="shrink-0" />
                      <span class="tool-name">{{ tool.title || tool.name }}</span>
                      <span :class="['tool-status', `is-${tool.status || 'pending'}`]">
                        {{ toolStatusText(tool) }}
                      </span>
                    </div>
                  </div>
                </div>

                <!-- 联网搜索不可用提示（常驻，避免用户以为已联网） -->
                <div
                  v-if="message.role === 'assistant' && message.searchFallback"
                  class="search-fallback"
                >
                  <ArtSvgIcon icon="ri:global-line" class="text-sm" />
                  <span>{{ $t('page.compChat.searchUnavailable') }}</span>
                </div>

                <!-- 深度思考过程 -->
                <div v-if="message.role === 'assistant' && message.reasoning" class="reasoning-box">
                  <div
                    class="reasoning-header"
                    @click="message.reasoningOpen = !message.reasoningOpen"
                  >
                    <ArtSvgIcon icon="ri:brain-line" class="text-sm" />
                    <span>{{ $t('page.compChat.deepThinking') }}</span>
                    <ArtSvgIcon
                      :icon="message.reasoningOpen ? 'ri:arrow-up-s-line' : 'ri:arrow-down-s-line'"
                      class="ml-auto text-sm"
                    />
                  </div>
                  <div v-show="message.reasoningOpen" class="reasoning-body">{{
                    message.reasoning
                  }}</div>
                </div>

                <!-- 附件 -->
                <div v-if="message.attachments?.length" class="message-attachments">
                  <template v-for="att in message.attachments" :key="att.key + (att.name || '')">
                    <CompressedImage
                      v-if="att.kind === 'image'"
                      :src="resolveAssetUrl(att.url)"
                      :preview-src-list="imagePreviewList(message.attachments)"
                      :initial-index="imageIndex(message.attachments, att)"
                      fit="cover"
                      class="att-image"
                      preview-teleported
                    />
                    <a
                      v-else-if="att.url"
                      class="att-file"
                      :href="resolveAssetUrl(att.url)"
                      target="_blank"
                      rel="noopener noreferrer"
                      :title="att.name || att.key"
                    >
                      <ArtSvgIcon icon="ri:file-text-line" class="shrink-0" />
                      <span class="att-file-name">{{ att.name || att.key }}</span>
                    </a>
                    <div v-else class="att-file">
                      <ArtSvgIcon icon="ri:file-text-line" class="shrink-0" />
                      <span class="att-file-name">{{ att.name || att.key }}</span>
                    </div>
                  </template>
                </div>

                <!-- 会话产物（Agent 生成的文件） -->
                <div
                  v-if="message.role === 'assistant' && message.artifacts?.length"
                  class="artifact-list"
                >
                  <div v-for="art in message.artifacts" :key="art.uri" class="artifact-card">
                    <span class="artifact-icon">
                      <ArtSvgIcon :icon="artifactIcon(art)" />
                    </span>
                    <div class="artifact-meta">
                      <span class="artifact-name" :title="artifactName(art)">{{
                        artifactName(art)
                      }}</span>
                      <span class="artifact-sub">{{ artifactSub(art) }}</span>
                    </div>
                    <ElButton
                      text
                      size="small"
                      :loading="downloadingUri === art.uri"
                      @click="downloadArtifact(art)"
                    >
                      <ArtSvgIcon icon="ri:download-2-line" class="mr-1" />
                      {{ $t('page.compChat.download') }}
                    </ElButton>
                  </div>
                </div>

                <div
                  :class="[
                    'message-bubble',
                    message.role === 'user' ? 'is-me' : 'is-ai',
                    message.status === 'error' ? 'is-error' : ''
                  ]"
                >
                  <template v-if="message.role === 'assistant'">
                    <div
                      v-if="message.content"
                      class="markdown-body"
                      v-html="renderMarkdown(message.content)"
                      @click="onMarkdownClick($event, message)"
                    ></div>
                    <div v-else-if="message.streaming" class="thinking-dots">
                      <span></span><span></span><span></span>
                    </div>
                    <div v-if="message.streaming && message.content" class="typing-cursor">▊</div>
                  </template>
                  <div v-else class="user-text">{{ message.content }}</div>
                </div>

                <!-- 状态提示：联网搜索 / 已停止 / 错误 -->
                <div
                  v-if="message.role === 'assistant' && message.statusText && message.streaming"
                  class="msg-status"
                >
                  <span class="status-spinner"></span>{{ message.statusText }}
                </div>
                <div
                  v-else-if="message.role === 'assistant' && message.status === 'stopped'"
                  class="msg-status is-muted"
                >
                  {{ $t('page.compChat.stopped') }}
                </div>
                <div
                  v-else-if="
                    message.role === 'assistant' && message.status === 'error' && message.statusText
                  "
                  class="msg-status is-error"
                >
                  {{ message.statusText }}
                </div>

                <!-- 操作：复制 / 编辑重发（最后一条用户消息） -->
                <div v-if="!message.streaming" class="msg-actions">
                  <ElButtonGroup>
                    <ElTooltip :content="$t('page.compChat.copy')" placement="bottom">
                      <ElButton text size="small" @click="copyMessage(message)">
                        <ArtSvgIcon icon="ri:file-copy-line" class="text-sm" />
                      </ElButton>
                    </ElTooltip>
                    <ElTooltip
                      v-if="canEdit(message, index)"
                      :content="$t('page.compChat.resend')"
                      placement="bottom"
                    >
                      <ElButton text size="small" @click="startEdit(message, index)">
                        <ArtSvgIcon icon="ri:edit-line" class="text-sm" />
                      </ElButton>
                    </ElTooltip>
                  </ElButtonGroup>
                </div>
              </div>
            </div>
          </template>
        </div>

        <!-- 输入区域 -->
        <div class="input-area">
          <div v-if="editingId" class="edit-banner">
            <ArtSvgIcon icon="ri:edit-line" />
            <span>{{ $t('page.compChat.editing') }}</span>
            <ElButton text size="small" class="ml-auto" @click="cancelEdit">{{
              $t('page.common.cancel')
            }}</ElButton>
          </div>

          <div v-if="pendingAttachments.length || uploadingCount > 0" class="pending-attachments">
            <div v-for="(att, i) in pendingAttachments" :key="att.key + i" class="pending-item">
              <CompressedImage
                v-if="att.kind === 'image'"
                :src="resolveAssetUrl(att.url)"
                fit="cover"
                class="pending-thumb"
              />
              <div v-else class="pending-file">
                <ArtSvgIcon icon="ri:file-text-line" />
                <span class="pending-name">{{ att.name || att.key }}</span>
              </div>
              <ElIcon class="pending-remove" @click="removePending(i)"><Close /></ElIcon>
            </div>
            <div v-if="uploadingCount > 0" class="pending-item is-uploading">
              <span class="status-spinner"></span>
              <span class="text-xs">{{ $t('page.compChat.parsing') }}</span>
            </div>
          </div>

          <ElInput
            ref="inputRef"
            v-model="inputText"
            type="textarea"
            :rows="3"
            :placeholder="$t('page.compChat.placeholder')"
            resize="none"
            :disabled="isSending"
            @keydown.enter.exact.prevent="sendMessage"
          />

          <input
            ref="fileInput"
            type="file"
            style="display: none"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,.pdf,.docx,.xlsx,.xls,.txt,.md,.csv,.json"
            @change="onFileChange"
          />

          <div class="input-actions">
            <div class="tool-group">
              <ElTooltip :content="$t('page.compChat.upload')" placement="top">
                <button class="tool-chip" :disabled="isSending" @click="pickFile">
                  <ArtSvgIcon icon="ri:attachment-2" />
                </button>
              </ElTooltip>
            </div>
            <ElButton v-if="isSending" type="danger" plain @click="stopReply">
              <ArtSvgIcon icon="ri:stop-circle-line" class="mr-1" />
              {{ $t('page.compChat.stop') }}
            </ElButton>
            <ElButton v-else type="primary" @click="sendMessage" :disabled="!canSend">
              {{ $t('page.compChat.send') }}
            </ElButton>
          </div>
          <div class="input-tip">{{ $t('page.compChat.tip') }}</div>
        </div>
      </div>
    </ElDrawer>

    <!-- 会话产物面板：本次会话生成的所有文件 -->
    <ElDrawer
      v-model="artifactPanelVisible"
      :size="isMobile ? '100%' : '440px'"
      :title="$t('page.compChat.artifacts')"
    >
      <div class="artifact-panel-toolbar">
        <span class="text-xs text-g-600">
          {{ $t('page.compChat.artifactCount', { count: sessionArtifactCount }) }}
        </span>
        <ElButton
          text
          size="small"
          :loading="artifactLoading"
          @click="refreshSessionArtifacts(false)"
        >
          <ArtSvgIcon icon="ri:refresh-line" class="mr-1" />
          {{ $t('page.compChat.refresh') }}
        </ElButton>
      </div>
      <div v-if="!sessionArtifacts.length" class="artifact-empty">
        {{ $t('page.compChat.artifactEmpty') }}
      </div>
      <div v-for="art in sessionArtifacts" :key="art.uri" class="artifact-card is-panel">
        <span class="artifact-icon">
          <ArtSvgIcon :icon="artifactIcon(art)" />
        </span>
        <div class="artifact-meta">
          <span class="artifact-name" :title="artifactName(art)">{{ artifactName(art) }}</span>
          <span class="artifact-sub">{{ artifactSub(art) }}</span>
        </div>
        <ElButton
          text
          size="small"
          :loading="downloadingUri === art.uri"
          @click="downloadArtifact(art)"
        >
          <ArtSvgIcon icon="ri:download-2-line" class="mr-1" />
          {{ $t('page.compChat.download') }}
        </ElButton>
      </div>
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import { Close } from '@element-plus/icons-vue'
  import {
    ElAvatar,
    ElButton,
    ElButtonGroup,
    ElDrawer,
    ElIcon,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElTooltip
  } from 'element-plus'
  import { marked } from 'marked'
  import DOMPurify from 'dompurify'
  import { useI18n } from 'vue-i18n'
  import { mittBus } from '@/utils/sys'
  import { resolveAssetUrl } from '@/utils/asset'
  import { useUserStore } from '@/store/modules/user'
  import {
    streamChat,
    fetchChatHistory,
    clearChatHistory,
    fetchSessionArtifacts,
    downloadChatArtifact,
    uploadChatAttachment,
    type AiChatMessage,
    type AiChatAttachment,
    type AiChatArtifact,
    type AiChatSearchStep,
    type AiChatToolStep
  } from '@/api/ai'
  import meAvatar from '@/assets/images/avatar/avatar5.webp'
  import aiAvatar from '@/assets/images/avatar/ai-avatar.png'
  import CompressedImage from '@/components/business/compressed-image.vue'

  defineOptions({ name: 'ArtChatWindow' })

  marked.setOptions({ gfm: true, breaks: true })

  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      node.setAttribute('target', '_blank')
      node.setAttribute('rel', 'noopener noreferrer')
    }
  })

  // 产物链接使用自定义协议，保留 href 后再换成下载按钮
  DOMPurify.addHook('uponSanitizeAttribute', (_node, data) => {
    if (data.attrName === 'href' && data.attrValue.startsWith('agent:///')) {
      data.forceKeepAttr = true
    }
  })

  interface ChatMessage {
    id?: number
    role: 'user' | 'assistant'
    content: string
    time: string
    reasoning?: string
    reasoningOpen?: boolean
    searchSteps?: AiChatSearchStep[]
    searchOpen?: boolean
    searchFallback?: boolean
    toolSteps?: AiChatToolStep[]
    toolOpen?: boolean
    artifacts?: AiChatArtifact[]
    attachments?: AiChatAttachment[]
    streaming?: boolean
    status?: 'done' | 'stopped' | 'error'
    statusText?: string
  }

  const MOBILE_BREAKPOINT = 640
  const MAX_HISTORY = 30
  const MAX_ATTACHMENTS = 5

  /** 可直接下载的文档/压缩包链接（含锚点、查询参数时也能识别） */
  const DOWNLOADABLE_EXT = /\.(pdf|docx?|xlsx?|pptx?|csv|txt|md|json|zip|rar|7z|gz|tar)(?:$|[?#])/i

  const { width } = useWindowSize()
  const { t } = useI18n()
  const isMobile = computed(() => width.value < MOBILE_BREAKPOINT)
  const userStore = useUserStore()
  const userName = computed(
    () =>
      userStore.getUserInfo?.nickname ||
      userStore.getUserInfo?.userName ||
      t('page.compChat.userFallback')
  )
  const userAvatar = computed(() => resolveAssetUrl(userStore.getUserInfo?.avatar) || meAvatar)
  /** 无 ai:chat 权限的角色不加载、不打开助手（后端同样拦截） */
  const canUseChat = computed(
    () => userStore.getUserInfo?.permissions?.includes('ai:chat') === true
  )

  const isDrawerVisible = ref(false)
  const isReady = ref(true)
  const isSending = ref(false)
  const artifactPanelVisible = ref(false)
  const artifactLoading = ref(false)
  const sessionArtifacts = ref<AiChatArtifact[]>([])
  const downloadingUri = ref('')
  const inputText = ref('')
  const messageContainer = ref<HTMLElement | null>(null)
  const messages = ref<ChatMessage[]>([])
  const inputRef = ref<any>(null)
  const fileInput = ref<HTMLInputElement | null>(null)

  const sessionArtifactCount = computed(() => {
    const seen = new Set<string>()
    messages.value.forEach((m) => (m.artifacts || []).forEach((a) => seen.add(a.uri)))
    sessionArtifacts.value.forEach((a) => seen.add(a.uri))
    return seen.size
  })

  const pendingAttachments = ref<AiChatAttachment[]>([])
  const uploadingCount = ref(0)

  const editingId = ref<number | null>(null)
  const editingIndex = ref<number | null>(null)
  const editingAttachments = ref<AiChatAttachment[]>([])

  let abortController: AbortController | null = null

  const quickQuestions = computed(() => [
    t('page.compChat.quickQuestions.sales'),
    t('page.compChat.quickQuestions.stock'),
    t('page.compChat.quickQuestions.newProducts')
  ])

  const canSend = computed(
    () => !isSending.value && (!!inputText.value.trim() || pendingAttachments.value.length > 0)
  )

  const formatTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  const scrollToBottom = () => {
    nextTick(() => {
      if (messageContainer.value) {
        messageContainer.value.scrollTop = messageContainer.value.scrollHeight
      }
    })
  }

  const fileNameFromUrl = (url: string) => {
    try {
      const path = new URL(url, window.location.origin).pathname
      return decodeURIComponent(path.slice(path.lastIndexOf('/') + 1)) || 'download'
    } catch {
      return 'download'
    }
  }

  const renderMarkdown = (text: string): string => {
    const html = marked.parse(text, { async: false }) as string
    const clean = DOMPurify.sanitize(html)
    // 文档类链接追加「下载」按钮，普通链接仍在新窗口打开
    const doc = new DOMParser().parseFromString(clean, 'text/html')
    doc.querySelectorAll('a[href]').forEach((anchor) => {
      const href = anchor.getAttribute('href')?.trim() || ''
      if (!href || href.startsWith('#') || !DOWNLOADABLE_EXT.test(href.split('#')[0])) return
      const button = doc.createElement('button')
      button.type = 'button'
      button.className = 'md-download-btn'
      button.dataset.href = href
      button.textContent = t('page.compChat.download')
      button.title = t('page.compChat.download')
      anchor.after(button)
    })
    // Agent 产物链接（agent:///）改成下载按钮，点击后走后端代理下载
    doc.querySelectorAll('a[href^="agent:///"]').forEach((anchor) => {
      const uri = anchor.getAttribute('href') || ''
      if (!uri) return
      const button = doc.createElement('button')
      button.type = 'button'
      button.className = 'md-download-btn'
      button.dataset.uri = uri
      button.textContent = `${t('page.compChat.download')} ${anchor.textContent || ''}`.trim()
      button.title = t('page.compChat.download')
      anchor.replaceWith(button)
    })
    // 表格套一层滚动容器，避免长表把整条回复撑满
    doc.querySelectorAll('table').forEach((table) => {
      const wrapper = doc.createElement('div')
      wrapper.className = 'md-table-wrap'
      table.replaceWith(wrapper)
      wrapper.appendChild(table)
    })
    return doc.body.innerHTML
  }

  const saveBlob = (blob: Blob, filename: string) => {
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }

  // ====================== 会话产物 ======================

  const uriFileName = (uri: string) => {
    const raw = uri.slice(uri.lastIndexOf('/') + 1)
    try {
      return decodeURIComponent(raw)
    } catch {
      return raw
    }
  }

  const artifactName = (artifact: AiChatArtifact) =>
    artifact.name || artifact.title || uriFileName(artifact.uri) || 'artifact'

  const artifactIcon = (artifact: AiChatArtifact) => {
    if (artifact.mimeType?.startsWith('image/')) return 'ri:image-line'
    if (artifact.type === 'plan') return 'ri:list-check-2'
    if (artifact.type === 'tasks') return 'ri:task-line'
    if (artifact.type === 'overview') return 'ri:file-chart-line'
    return 'ri:file-text-line'
  }

  const formatSize = (size?: number) => {
    if (!size || size <= 0) return ''
    if (size < 1024) return `${size} B`
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
    return `${(size / 1024 / 1024).toFixed(1)} MB`
  }

  const artifactSub = (artifact: AiChatArtifact) => {
    const type =
      artifact.type === 'plan'
        ? t('page.compChat.artifactPlan')
        : artifact.type === 'tasks'
          ? t('page.compChat.artifactTasks')
          : artifact.type === 'overview'
            ? t('page.compChat.artifactOverview')
            : artifact.mimeType?.startsWith('image/')
              ? t('page.compChat.artifactImage')
              : t('page.compChat.artifactFile')
    return [type, formatSize(artifact.size)].filter(Boolean).join(' · ')
  }

  const downloadArtifact = async (artifact: AiChatArtifact) => {
    if (downloadingUri.value) return
    downloadingUri.value = artifact.uri
    try {
      const { blob, filename } = await downloadChatArtifact(artifact.uri, artifactName(artifact))
      saveBlob(blob, filename)
      ElMessage.success(t('page.compChat.downloadStarted'))
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.compChat.artifactDownloadFailed'))
    } finally {
      downloadingUri.value = ''
    }
  }

  const upsertSessionArtifact = (action: string, artifact: AiChatArtifact) => {
    if (action === 'deleted') {
      sessionArtifacts.value = sessionArtifacts.value.filter((item) => item.uri !== artifact.uri)
      return
    }
    const index = sessionArtifacts.value.findIndex((item) => item.uri === artifact.uri)
    if (index >= 0) {
      sessionArtifacts.value[index] = { ...sessionArtifacts.value[index], ...artifact }
    } else {
      sessionArtifacts.value.push({ ...artifact })
    }
  }

  const refreshSessionArtifacts = async (silent = true) => {
    if (artifactLoading.value) return
    artifactLoading.value = true
    const merged = new Map<string, AiChatArtifact>()
    messages.value.forEach((m) =>
      (m.artifacts || []).forEach((artifact) => merged.set(artifact.uri, artifact))
    )
    try {
      const list = await fetchSessionArtifacts()
      list.forEach((artifact) => {
        const previous = merged.get(artifact.uri)
        merged.set(artifact.uri, previous ? { ...previous, ...artifact } : artifact)
      })
    } catch {
      if (!silent) ElMessage.warning(t('page.compChat.artifactSyncFailed'))
    } finally {
      sessionArtifacts.value = [...merged.values()]
      artifactLoading.value = false
    }
  }

  const openArtifacts = () => {
    artifactPanelVisible.value = true
    void refreshSessionArtifacts()
  }

  const downloadLink = async (url: string) => {
    const href = resolveAssetUrl(url)
    try {
      const response = await fetch(href, { credentials: 'include' })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      saveBlob(await response.blob(), fileNameFromUrl(href))
      ElMessage.success(t('page.compChat.downloadStarted'))
    } catch {
      // 跨域未开放 CORS 时退化为新窗口打开，由浏览器预览或下载
      window.open(href, '_blank', 'noopener,noreferrer')
      ElMessage.warning(t('page.compChat.downloadFallback'))
    }
  }

  const onMarkdownClick = (event: MouseEvent, message?: ChatMessage) => {
    const button = (event.target as HTMLElement | null)?.closest(
      '.md-download-btn'
    ) as HTMLElement | null
    if (!button) return
    event.preventDefault()
    event.stopPropagation()
    const uri = button.dataset.uri
    if (uri) {
      const artifact = message?.artifacts?.find((item) => item.uri === uri) || { uri }
      void downloadArtifact(artifact)
      return
    }
    const href = button.dataset.href
    if (href) void downloadLink(href)
  }

  const imagePreviewList = (attachments?: AiChatAttachment[]) =>
    (attachments || []).filter((a) => a.kind === 'image').map((a) => resolveAssetUrl(a.url))

  const imageIndex = (attachments: AiChatAttachment[] | undefined, target: AiChatAttachment) =>
    (attachments || []).filter((a) => a.kind === 'image').findIndex((a) => a.key === target.key)

  const searchQueryCount = (message: ChatMessage) =>
    (message.searchSteps || []).filter((s) => s.type === 'search' || s.type === 'query').length

  const searchFinished = (message: ChatMessage) =>
    (message.searchSteps || []).some((s) => s.type === 'done') ||
    (message.searchSteps || []).some((s) => s.type === 'unavailable')

  const isToolRunning = (tool: AiChatToolStep) =>
    tool.status !== 'completed' && tool.status !== 'failed'

  const toolIcon = (tool: AiChatToolStep) =>
    tool.status === 'failed' ? 'ri:error-warning-line' : 'ri:check-line'

  const toolStatusText = (tool: AiChatToolStep) => {
    if (tool.status === 'completed') return t('page.compChat.toolDone')
    if (tool.status === 'failed') return t('page.compChat.toolFailed')
    return t('page.compChat.toolRunning')
  }

  // ====================== 附件 ======================

  const pickFile = () => {
    if (isSending.value) return
    fileInput.value?.click()
  }

  const KNOWN_EXTS = [
    'jpg',
    'jpeg',
    'png',
    'webp',
    'gif',
    'pdf',
    'docx',
    'xlsx',
    'xls',
    'txt',
    'md',
    'csv',
    'json'
  ]
  const MIME_EXTS: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'application/pdf': 'pdf',
    'text/plain': 'txt',
    'text/markdown': 'md',
    'text/csv': 'csv',
    'application/json': 'json'
  }

  /** 剪贴板里的图片常常没有扩展名，按 MIME 补一个，后端才能识别类型 */
  const normalizePastedFile = (file: File): File => {
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    if (file.name.includes('.') && KNOWN_EXTS.includes(ext)) return file
    const mimeExt = MIME_EXTS[file.type]
    if (!mimeExt) return file
    const base = file.name.replace(/\.[^.]*$/, '') || 'pasted'
    return new File([file], `${base}.${mimeExt}`, { type: file.type })
  }

  const uploadFiles = async (rawFiles: File[]) => {
    if (!rawFiles.length) return

    if (pendingAttachments.value.length + rawFiles.length > MAX_ATTACHMENTS) {
      ElMessage.warning(t('page.compChat.attachMax', { max: MAX_ATTACHMENTS }))
      return
    }

    for (const raw of rawFiles) {
      const file = normalizePastedFile(raw)
      const ext = file.name.split('.').pop()?.toLowerCase() || ''
      const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)
      if (!KNOWN_EXTS.includes(ext)) {
        ElMessage.warning(t('page.compChat.attachUnsupported', { name: file.name }))
        continue
      }
      if (isImage && file.size > 5 * 1024 * 1024) {
        ElMessage.warning(t('page.compChat.attachImageTooLarge', { name: file.name }))
        continue
      }
      if (!isImage && file.size > 20 * 1024 * 1024) {
        ElMessage.warning(t('page.compChat.attachFileTooLarge', { name: file.name }))
        continue
      }
      uploadingCount.value++
      try {
        const att = await uploadChatAttachment(file)
        pendingAttachments.value.push(att)
      } catch {
        // http 拦截器已提示
      } finally {
        uploadingCount.value--
      }
    }
  }

  const onFileChange = async (e: Event) => {
    const input = e.target as HTMLInputElement
    const files = Array.from(input.files || [])
    input.value = ''
    await uploadFiles(files)
  }

  /** 聊天窗口打开时，任意位置粘贴图片/文档都作为附件 */
  const onPaste = (e: ClipboardEvent) => {
    if (!isDrawerVisible.value) return
    const files = Array.from(e.clipboardData?.items || [])
      .filter((item) => item.kind === 'file')
      .map((item) => item.getAsFile())
      .filter((f): f is File => !!f)
    if (!files.length) return
    e.preventDefault()
    uploadFiles(files)
  }

  const removePending = (index: number) => {
    pendingAttachments.value.splice(index, 1)
  }

  // ====================== 发送 / 停止 ======================

  const sendMessage = async () => {
    const text = inputText.value.trim()
    if (isSending.value) return
    if (!text && pendingAttachments.value.length === 0) return

    const attachments =
      editingId.value !== null
        ? [...editingAttachments.value, ...pendingAttachments.value]
        : [...pendingAttachments.value]
    const replaceFromId = editingId.value

    if (editingIndex.value !== null) {
      messages.value.splice(editingIndex.value)
    }
    editingId.value = null
    editingIndex.value = null
    editingAttachments.value = []
    pendingAttachments.value = []

    const userMsg: ChatMessage = {
      role: 'user',
      content: text,
      time: formatTime(),
      attachments: attachments.length ? [...attachments] : [],
      status: 'done'
    }
    messages.value.push(userMsg)
    inputText.value = ''
    scrollToBottom()

    const assistantMsg: ChatMessage = {
      role: 'assistant',
      content: '',
      reasoning: '',
      reasoningOpen: true,
      searchSteps: [],
      searchOpen: true,
      toolSteps: [],
      toolOpen: true,
      artifacts: [],
      time: formatTime(),
      streaming: true,
      status: 'done',
      statusText: ''
    }
    messages.value.push(assistantMsg)
    scrollToBottom()

    // Vue 存入数组的是 reactive 代理，必须经代理更新内容才会触发渲染
    const live = messages.value[messages.value.length - 1]
    const history: AiChatMessage[] = messages.value
      .filter((m) => !m.streaming && (m.content || m.attachments?.length))
      .slice(-MAX_HISTORY)
      .map((m) => ({
        role: m.role,
        content: m.content,
        attachments: m.attachments?.length ? m.attachments : undefined
      }))

    isSending.value = true
    abortController = new AbortController()

    try {
      await streamChat({
        messages: history,
        thinking: true,
        webSearch: true,
        replaceFromId,
        signal: abortController.signal,
        onToken: (token) => {
          const starting = !live.content
          live.content += token
          // 正文开始输出后收起过程面板，标题仍保留可展开
          if (starting) {
            live.reasoningOpen = false
            live.searchOpen = false
            live.toolOpen = false
            // 自动重连成功后清掉「正在重连」提示
            live.statusText = ''
          }
          scrollToBottom()
        },
        onReasoning: (token) => {
          live.reasoning = (live.reasoning || '') + token
          scrollToBottom()
        },
        onSearch: (step) => {
          // 降级回退：清空搜索过程，由状态提示接管
          if (step.type === 'unavailable') {
            live.searchSteps = []
            live.searchOpen = false
            live.searchFallback = true
            return
          }
          if (!live.searchSteps) live.searchSteps = []
          const steps = live.searchSteps
          if (step.type === 'start' && steps.some((s) => s.type === 'start')) return
          if (
            (step.type === 'search' || step.type === 'query') &&
            steps.some((s) => (s.type === 'search' || s.type === 'query') && s.query === step.query)
          )
            return
          if (
            step.type === 'source' &&
            step.url &&
            steps.some((s) => s.type === 'source' && s.url === step.url)
          )
            return
          if (step.type === 'done' && steps.some((s) => s.type === 'done')) return
          steps.push(step)
          live.searchOpen = true
          scrollToBottom()
        },
        onTool: (tool) => {
          if (!live.toolSteps) live.toolSteps = []
          const steps = live.toolSteps
          const index = steps.findIndex((s) => s.id === tool.id)
          if (index >= 0) {
            steps[index] = { ...steps[index], ...tool }
          } else {
            steps.push({ ...tool })
            live.toolOpen = true
          }
          scrollToBottom()
        },
        onArtifact: ({ event: action, artifact }) => {
          if (!live.artifacts) live.artifacts = []
          if (action === 'deleted') {
            live.artifacts = live.artifacts.filter((item) => item.uri !== artifact.uri)
          } else {
            const index = live.artifacts.findIndex((item) => item.uri === artifact.uri)
            if (index >= 0) {
              live.artifacts[index] = { ...live.artifacts[index], ...artifact }
            } else {
              live.artifacts.push({ ...artifact })
            }
          }
          upsertSessionArtifact(action, artifact)
          scrollToBottom()
        },
        onStatus: (status) => {
          live.statusText = status
          scrollToBottom()
        },
        onMeta: (meta) => {
          if (meta.userMessageId) userMsg.id = meta.userMessageId
          if (meta.assistantMessageId) live.id = meta.assistantMessageId
        },
        onDone: (payload) => {
          live.streaming = false
          live.status = (payload.status as ChatMessage['status']) || 'done'
          if (live.status === 'stopped') live.statusText = ''
          if (payload.assistantMessageId) live.id = payload.assistantMessageId
          scrollToBottom()
          void refreshSessionArtifacts()
        },
        onError: (error) => {
          live.status = 'error'
          live.statusText = error
          if (!live.content && !live.reasoning) {
            live.content = `⚠️ ${error}`
          }
        }
      })
    } catch (e: any) {
      live.streaming = false
      live.status = 'error'
      live.statusText = e?.message || t('page.compChat.requestFailed')
      if (!live.content) live.content = `⚠️ ${live.statusText}`
    } finally {
      isSending.value = false
      abortController = null
      scrollToBottom()
    }
  }

  const stopReply = () => {
    abortController?.abort()
  }

  // ====================== 复制 / 编辑重发 ======================

  const copyMessage = async (message: ChatMessage) => {
    const text = message.content
    if (!text) return

    const fallbackCopy = () => {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(textarea)
      return ok
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text)
        ElMessage.success(t('page.common.copySuccess'))
        return
      }
      if (fallbackCopy()) ElMessage.success(t('page.common.copySuccess'))
      else ElMessage.error(t('page.compChat.copyFailed'))
    } catch {
      try {
        if (fallbackCopy()) ElMessage.success(t('page.common.copySuccess'))
        else ElMessage.error(t('page.compChat.copyFailed'))
      } catch {
        ElMessage.error(t('page.compChat.copyFailed'))
      }
    }
  }

  const lastUserIndex = computed(() => {
    for (let i = messages.value.length - 1; i >= 0; i--) {
      if (messages.value[i].role === 'user') return i
    }
    return -1
  })

  const canEdit = (message: ChatMessage, index: number) =>
    message.role === 'user' && !!message.id && index === lastUserIndex.value && !isSending.value

  const startEdit = (message: ChatMessage, index: number) => {
    editingId.value = message.id ?? null
    editingIndex.value = index
    editingAttachments.value = [...(message.attachments || [])]
    inputText.value = message.content
    nextTick(() => {
      inputRef.value?.focus?.()
      scrollToBottom()
    })
  }

  const cancelEdit = () => {
    editingId.value = null
    editingIndex.value = null
    editingAttachments.value = []
    inputText.value = ''
  }

  // ====================== 历史 / 清空 ======================

  const loadHistory = async () => {
    try {
      const items = await fetchChatHistory()
      messages.value = items.map((item) => ({
        id: item.id,
        role: item.role,
        content: item.content,
        reasoning: item.reasoning || '',
        reasoningOpen: false,
        searchSteps: item.searchSteps || [],
        searchOpen: false,
        toolSteps: item.toolSteps || [],
        toolOpen: false,
        artifacts: item.artifacts || [],
        attachments: item.attachments || [],
        time: item.createTime ? item.createTime.slice(11, 16) : formatTime(),
        streaming: false,
        status: item.status === 'streaming' ? 'done' : item.status,
        statusText: ''
      }))
      scrollToBottom()
    } catch {
      // 历史加载失败不影响新对话
    }
  }

  const clearHistory = async () => {
    if (messages.value.length === 0) {
      ElMessage.info(t('page.compChat.noConversation'))
      return
    }
    try {
      await ElMessageBox.confirm(t('page.compChat.clearConfirm'), t('page.compChat.clearTitle'), {
        type: 'warning',
        confirmButtonText: t('page.compChat.clearAction'),
        cancelButtonText: t('page.common.cancel')
      })
    } catch {
      return
    }
    try {
      await clearChatHistory()
      messages.value = []
      sessionArtifacts.value = []
      pendingAttachments.value = []
      cancelEdit()
      ElMessage.success(t('page.compChat.cleared'))
    } catch {
      // http 拦截器已提示
    }
  }

  // ====================== 快捷问题 / 开关抽屉 ======================

  const sendQuick = (q: string) => {
    if (isSending.value) return
    inputText.value = q
    sendMessage()
  }

  const openChat = () => {
    if (!canUseChat.value) return
    // 记录已打开过 AI 助手，新手指引不再提示
    localStorage.setItem('ai.chat.opened', '1')
    isDrawerVisible.value = true
    scrollToBottom()
  }

  const closeChat = () => {
    artifactPanelVisible.value = false
    isDrawerVisible.value = false
  }

  onMounted(() => {
    if (canUseChat.value) loadHistory()
    scrollToBottom()
    mittBus.on('openChat', openChat)
    document.addEventListener('paste', onPaste)
  })

  onUnmounted(() => {
    abortController?.abort()
    mittBus.off('openChat', openChat)
    document.removeEventListener('paste', onPaste)
  })
</script>

<style lang="scss" scoped>
  .chat-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--art-card-border);
  }

  :deep(.el-avatar.is-ai-avatar) {
    background: transparent;
  }

  .chat-body {
    display: flex;
    flex-direction: column;
    height: calc(100% - 60px);
  }

  .message-area {
    flex: 1;
    overflow-y: auto;
    padding: 16px 0;

    &::-webkit-scrollbar {
      width: 4px;
    }
  }

  .empty-hint {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 48px 24px;
    color: var(--el-text-color-secondary);
    text-align: center;

    .empty-icon {
      width: 120px;
      height: 120px;
      margin-bottom: 12px;
      object-fit: contain;
    }

    p {
      margin: 4px 0;
      font-size: 14px;
    }

    .empty-sub {
      font-size: 12px;
      opacity: 0.7;
    }

    .quick-questions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: center;
      margin-top: 16px;
    }
  }

  .message-row {
    display: flex;
    gap: 8px;
    margin-bottom: 20px;
    padding: 0 16px;

    &.is-me {
      flex-direction: row-reverse;
    }

    &.is-editing {
      border-radius: var(--art-radius-md);
      background: var(--el-color-primary-light-9);
      outline: 1px dashed var(--el-color-primary-light-5);
    }
  }

  .message-content {
    display: flex;
    flex-direction: column;
    min-width: 0;
    max-width: 75%;

    &.is-me {
      align-items: flex-end;
    }

    &.is-ai {
      align-items: flex-start;
    }
  }

  .message-sender {
    display: flex;
    gap: 8px;
    margin-bottom: 4px;
    font-size: 12px;

    .message-row.is-me & {
      flex-direction: row-reverse;
    }
  }

  .reasoning-box {
    margin-bottom: 6px;
    width: 100%;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-lighter);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-md);
    overflow: hidden;
  }

  .search-box {
    width: 100%;
    margin-bottom: 6px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-lighter);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-md);
    overflow: hidden;
  }

  .search-fallback {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 100%;
    margin-bottom: 6px;
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .search-header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    cursor: pointer;
    user-select: none;

    &:hover {
      background: var(--el-fill-color-light);
    }
  }

  .search-count {
    padding: 0 6px;
    font-size: 11px;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: var(--art-radius-md);
  }

  .search-body {
    max-height: 180px;
    padding: 0 10px 8px;
    overflow-y: auto;
  }

  .tool-box {
    width: 100%;
    margin-bottom: 6px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-lighter);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-md);
    overflow: hidden;

    .search-body {
      max-height: 220px;
    }
  }

  .tool-step {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 0;
    line-height: 1.6;
  }

  .tool-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--el-text-color-regular);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tool-status {
    flex-shrink: 0;
    padding: 0 6px;
    font-size: 11px;
    line-height: 16px;
    border-radius: var(--art-radius-md);

    &.is-completed {
      color: var(--el-color-success);
      background: var(--el-color-success-light-9);
    }

    &.is-failed {
      color: var(--el-color-danger);
      background: var(--el-color-danger-light-9);
    }

    &.is-pending,
    &.is-in_progress {
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
    }
  }

  .search-step {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 2px 0;
    line-height: 1.6;

    &.is-muted {
      color: var(--el-text-color-placeholder);
    }

    a {
      color: var(--el-color-primary);
      text-decoration: none;
      word-break: break-all;

      &:hover {
        text-decoration: underline;
      }
    }
  }

  .reasoning-header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    cursor: pointer;
    user-select: none;

    &:hover {
      background: var(--el-fill-color-light);
    }
  }

  .reasoning-body {
    max-height: 220px;
    padding: 0 10px 8px;
    overflow-y: auto;
    white-space: pre-wrap;
    line-height: 1.6;
    opacity: 0.85;
  }

  .message-attachments {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 6px;

    .message-row.is-me & {
      justify-content: flex-end;
    }
  }

  .att-image {
    width: 64px;
    height: 64px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-sm);
    cursor: zoom-in;
  }

  .att-file {
    display: flex;
    align-items: center;
    gap: 6px;
    max-width: 220px;
    padding: 6px 10px;
    font-size: 12px;
    color: var(--el-text-color-regular);
    text-decoration: none;
    cursor: pointer;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-sm);

    &:hover {
      color: var(--el-color-primary);
      border-color: var(--el-color-primary-light-7);
    }
  }

  .att-file-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .artifact-entry {
    position: relative;
  }

  .artifact-entry-count {
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    margin-left: 2px;
    font-size: 10px;
    line-height: 16px;
    color: #fff;
    text-align: center;
    background: var(--el-color-primary);
    border-radius: var(--art-radius-md);
  }

  .artifact-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    margin-bottom: 6px;
  }

  .artifact-card {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 8px 10px;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-md);

    &.is-panel {
      margin-bottom: 8px;
    }
  }

  .artifact-icon {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    font-size: 18px;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: var(--art-radius-sm);
  }

  .artifact-meta {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .artifact-name {
    overflow: hidden;
    font-size: 12px;
    color: var(--el-text-color-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .artifact-sub {
    font-size: 11px;
    color: var(--el-text-color-placeholder);
  }

  .artifact-panel-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .artifact-empty {
    padding: 40px 0;
    font-size: 12px;
    color: var(--el-text-color-placeholder);
    text-align: center;
  }

  .message-bubble {
    position: relative;
    min-width: 0;
    max-width: 100%;
    padding: 10px 14px;
    overflow: hidden;
    font-size: 13px;
    line-height: 1.6;
    border-radius: var(--art-radius-md);
    word-break: break-word;

    &.is-me {
      background: var(--el-color-primary-light-8, #ecf5ff);
      color: var(--el-text-color-primary);
    }

    &.is-ai {
      background: var(--el-bg-color, #fff);
      border: 1px solid var(--el-border-color-lighter, #ebeef5);
      color: var(--el-text-color-primary);
    }

    &.is-error {
      border-color: var(--el-color-danger-light-5);
    }
  }

  .user-text {
    white-space: pre-wrap;
  }

  .msg-status {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
    font-size: 11px;
    color: var(--el-color-primary);

    &.is-muted {
      color: var(--el-text-color-placeholder);
    }

    &.is-error {
      color: var(--el-color-danger);
    }
  }

  .status-spinner {
    width: 10px;
    height: 10px;
    border: 2px solid var(--el-color-primary-light-7);
    border-top-color: var(--el-color-primary);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .msg-actions {
    display: flex;
    margin-top: 2px;
    opacity: 0;
    transition: opacity 0.15s;

    .message-row:hover & {
      opacity: 1;
    }

    @media (max-width: 640px) {
      opacity: 0.7;
    }
  }

  .markdown-body {
    min-width: 0;
    max-width: 100%;
    word-break: break-word;

    :deep(p) {
      margin: 0.4em 0;

      &:first-child {
        margin-top: 0;
      }

      &:last-child {
        margin-bottom: 0;
      }
    }

    :deep(h1),
    :deep(h2),
    :deep(h3),
    :deep(h4) {
      margin: 0.7em 0 0.4em;
      font-weight: 600;
      line-height: 1.4;
    }

    :deep(h1) {
      font-size: 16px;
    }

    :deep(h2) {
      font-size: 15px;
    }

    :deep(h3),
    :deep(h4) {
      font-size: 14px;
    }

    :deep(ul),
    :deep(ol) {
      margin: 0.4em 0;
      padding-left: 1.4em;
      list-style: revert;
    }

    :deep(li) {
      margin: 0.15em 0;
    }

    :deep(table) {
      width: 100%;
      margin: 0.5em 0;
      border-collapse: collapse;
      font-size: 12px;
    }

    :deep(.md-table-wrap) {
      max-width: 100%;
      max-height: 320px;
      margin: 0.5em 0;
      overflow: auto;
      border: 1px solid var(--el-border-color-lighter);
      border-radius: var(--art-radius-sm);
    }

    :deep(.md-table-wrap table) {
      width: max-content;
      min-width: 100%;
      margin: 0;
    }

    :deep(.md-table-wrap thead th) {
      position: sticky;
      top: 0;
      z-index: 1;
    }

    :deep(th),
    :deep(td) {
      padding: 4px 8px;
      border: 1px solid var(--el-border-color-lighter);
      text-align: left;
    }

    :deep(th) {
      background: var(--el-fill-color-light);
      font-weight: 600;
    }

    :deep(code) {
      padding: 1px 5px;
      background: rgba(0, 0, 0, 0.06);
      border-radius: var(--art-radius-xs);
      font-size: 12px;
      font-family: 'JetBrains Mono', Consolas, Monaco, monospace;
    }

    :deep(pre) {
      margin: 0.5em 0;
      padding: 10px 12px;
      overflow-x: auto;
      background: rgba(0, 0, 0, 0.05);
      border-radius: var(--art-radius-sm);

      code {
        padding: 0;
        background: transparent;
      }
    }

    :deep(strong) {
      font-weight: 600;
    }

    :deep(blockquote) {
      margin: 0.5em 0;
      padding: 2px 12px;
      border-left: 3px solid var(--el-border-color);
      color: var(--el-text-color-secondary);
    }

    :deep(a) {
      color: var(--el-color-primary);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }

    :deep(.md-download-btn) {
      margin-left: 4px;
      padding: 0 6px;
      font-size: 11px;
      line-height: 18px;
      color: var(--el-color-primary);
      vertical-align: baseline;
      background: var(--el-color-primary-light-9);
      border: 1px solid var(--el-color-primary-light-7);
      border-radius: var(--art-radius-xs);
      cursor: pointer;

      &:hover {
        background: var(--el-color-primary-light-8);
      }
    }

    :deep(hr) {
      margin: 0.6em 0;
      border: none;
      border-top: 1px solid var(--el-border-color-lighter);
    }

    :deep(img) {
      max-width: 100%;
      border-radius: var(--art-radius-xs);
    }
  }

  .typing-cursor {
    display: inline;
    animation: blink 1s step-end infinite;
    color: var(--el-color-primary);
  }

  @keyframes blink {
    50% {
      opacity: 0;
    }
  }

  .thinking-dots {
    display: flex;
    gap: 4px;
    padding: 4px 0;

    span {
      width: 6px;
      height: 6px;
      background: var(--el-text-color-secondary);
      border-radius: 50%;
      animation: dot-bounce 1.4s ease-in-out infinite;

      &:nth-child(2) {
        animation-delay: 0.2s;
      }
      &:nth-child(3) {
        animation-delay: 0.4s;
      }
    }
  }

  @keyframes dot-bounce {
    0%,
    80%,
    100% {
      transform: scale(0.6);
      opacity: 0.4;
    }
    40% {
      transform: scale(1);
      opacity: 1;
    }
  }

  .input-area {
    padding: 12px 0 8px;
    border-top: 1px solid var(--art-card-border);
  }

  .edit-banner {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    margin-bottom: 8px;
    font-size: 12px;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: var(--art-radius-sm);
  }

  .pending-attachments {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
  }

  .pending-item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 6px;
    background: var(--el-fill-color-light);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-sm);

    &.is-uploading {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .pending-thumb {
    width: 44px;
    height: 44px;
    border-radius: var(--art-radius-xs);
  }

  .pending-file {
    display: flex;
    align-items: center;
    gap: 4px;
    max-width: 160px;
    font-size: 12px;
    color: var(--el-text-color-regular);
  }

  .pending-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pending-remove {
    cursor: pointer;
    color: var(--el-text-color-placeholder);

    &:hover {
      color: var(--el-color-danger);
    }
  }

  .input-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 8px;
    gap: 8px;
  }

  .tool-group {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .tool-chip {
    display: flex;
    align-items: center;
    gap: 4px;
    height: 28px;
    padding: 0 10px;
    font-size: 12px;
    color: var(--el-text-color-regular);
    cursor: pointer;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-2xl);
    transition: all 0.15s;

    &:hover:not(:disabled) {
      border-color: var(--el-color-primary-light-5);
      color: var(--el-color-primary);
    }

    &.active {
      color: var(--el-color-primary);
      border-color: var(--el-color-primary-light-5);
      background: var(--el-color-primary-light-9);

      :deep(svg) {
        color: var(--el-color-primary);
      }
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }
  }

  .input-tip {
    margin-top: 6px;
    font-size: 11px;
    color: var(--el-text-color-placeholder);
  }
</style>
