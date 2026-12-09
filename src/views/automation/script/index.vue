<template>
  <div class="automation-script">
    <ElCard shadow="never" class="head-card">
      <AutomationHead
        title="脚本库"
        description="管理、运行和分享你的自动化脚本，拖拽流程与 JS 脚本共用运行记录"
      >
        <ElBadge :value="pendingShareCount" :hidden="!pendingShareCount">
          <ElButton :icon="Bell" @click="inboxVisible = true">收到的分享</ElButton>
        </ElBadge>
        <ElButton v-if="hasPermission('automation:log:view')" @click="router.push('/automation/log')">
          运行记录
        </ElButton>
        <ElButton v-if="hasPermission('automation:public:view')" @click="router.push('/automation/public')">
          公共脚本库
        </ElButton>
        <ElButton
          v-if="hasPermission('automation:script:manage')"
          type="primary"
          :icon="Plus"
          @click="openCreate"
        >
          新建脚本
        </ElButton>
      </AutomationHead>
      <div class="head-card__filters">
        <ElInput
          v-model="keyword"
          placeholder="搜索脚本名称/标签"
          clearable
          style="width: 220px"
          :prefix-icon="Search"
        />
        <ElSelect v-model="typeFilter" clearable placeholder="全部类型" style="width: 130px">
          <ElOption label="拖拽流程" value="FLOW" />
          <ElOption label="JS 脚本" value="JS" />
        </ElSelect>
        <span class="head-card__count">共 {{ filtered.length }} 个脚本</span>
      </div>
    </ElCard>

    <ElCard shadow="never" class="table-card">
      <div class="table-wrap">
        <ElTable v-loading="loading" :data="filtered" height="100%">
        <ElTableColumn prop="name" label="脚本名称" min-width="200">
          <template #default="{ row }">
            <div class="script-name">{{ row.name }}</div>
            <div v-if="row.description" class="script-desc">{{ row.description }}</div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="类型" min-width="110">
          <template #default="{ row }">
            <ElTag :type="row.scriptType === 'JS' ? 'warning' : 'primary'" effect="plain" size="small">
              {{ row.scriptType === 'JS' ? 'JS 脚本' : '拖拽流程' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="归属" min-width="150">
          <template #default="{ row }">
            <ElTag v-if="row.visibility === 'PUBLIC'" type="success" effect="light" size="small">
              公共 · {{ row.libraryName || '未命名库' }}
            </ElTag>
            <span v-else class="muted">私有</span>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="tags" label="标签" min-width="140">
          <template #default="{ row }">
            <ElTag v-for="tag in splitTags(row.tags)" :key="tag" size="small" effect="plain" class="tag-item">
              {{ tag }}
            </ElTag>
            <span v-if="!row.tags" class="muted">-</span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="更新时间" min-width="170">
          <template #default="{ row }">{{ fmtTime(row.updateTime) }}</template>
        </ElTableColumn>
        <ElTableColumn label="操作" min-width="240" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" @click="openDesigner(row)">设计</ElButton>
            <ElButton v-if="hasPermission('automation:script:run')" link type="primary" @click="openRun(row)">
              运行
            </ElButton>
            <ElButton v-if="hasPermission('automation:script:share')" link type="primary" @click="openShare(row)">
              分享
            </ElButton>
            <ElButton v-if="hasPermission('automation:script:delete')" link type="danger" @click="remove(row)">
              删除
            </ElButton>
          </template>
        </ElTableColumn>
        </ElTable>
        <div v-if="!loading && !filtered.length" class="table-wrap__empty">
          <ElEmpty
            :description="
              hasPermission('automation:script:manage')
                ? '还没有脚本，点击右上角「新建脚本」开始'
                : '还没有脚本'
            "
          >
            <ElButton
              v-if="hasPermission('automation:script:manage')"
              type="primary"
              @click="openCreate"
            >
              新建脚本
            </ElButton>
          </ElEmpty>
        </div>
      </div>
    </ElCard>

    <!-- 新建 -->
    <ElDialog v-model="createVisible" title="新建脚本" width="520px" append-to-body destroy-on-close>
      <ElForm label-width="90px" @submit.prevent>
        <ElFormItem label="名称" required>
          <ElInput v-model="createForm.name" placeholder="例如：库存低于阈值预警" maxlength="60" />
        </ElFormItem>
        <ElFormItem label="类型">
          <ElRadioGroup v-model="createForm.scriptType">
            <ElRadioButton value="FLOW">拖拽流程</ElRadioButton>
            <ElRadioButton value="JS">JS 脚本</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="说明">
          <ElInput v-model="createForm.description" type="textarea" :rows="2" placeholder="这个脚本做什么" />
        </ElFormItem>
        <ElFormItem label="标签">
          <ElInput v-model="createForm.tags" placeholder="多个标签用逗号分隔" />
        </ElFormItem>
        <ElFormItem v-if="hasPermission('automation:public:manage')" label="归属">
          <ElSelect v-model="createForm.libraryId" clearable placeholder="私有（仅自己可见）" style="width: 100%">
            <ElOption
              v-for="lib in myLibraries"
              :key="lib.id"
              :label="`公共库 · ${lib.name}`"
              :value="lib.id"
            />
          </ElSelect>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="createVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="creating" @click="create">创建并打开设计器</ElButton>
      </template>
    </ElDialog>

    <RunDialog
      v-model="runVisible"
      :script-id="activeScript?.id || 0"
      :script-name="activeScript?.name || ''"
      :inputs-json="activeScript?.inputsJson"
      @started="onRunStarted"
    />
    <ShareDialog
      v-model="shareVisible"
      share-type="SCRIPT"
      :script-id="activeScript?.id || 0"
      :target-name="activeScript?.name || ''"
    />
    <InboxDrawer v-model="inboxVisible" ref="inboxRef" @accepted="onShareAccepted" />
  </div>
</template>

<script setup lang="ts">
  import { computed, onActivated, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import {
    ElBadge,
    ElButton,
    ElCard,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElRadioButton,
    ElRadioGroup,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { Bell, Plus, Search } from '@element-plus/icons-vue'
  import {
    createScript,
    deleteScript,
    fetchLibraries,
    fetchMyScripts,
    fetchShareInbox,
    type AutomationLibraryItem,
    type AutomationScriptItem
  } from '@/api/automation'
  import { useUserStore } from '@/store/modules/user'
  import { usePermission } from '@/hooks/core/usePermission'
  import RunDialog from '../modules/run-dialog.vue'
  import ShareDialog from '../modules/share-dialog.vue'
  import InboxDrawer from '../modules/inbox-drawer.vue'
  import AutomationHead from '../modules/automation-head.vue'

  defineOptions({ name: 'AutomationScript' })

  const router = useRouter()
  const userStore = useUserStore()
  const { hasPermission } = usePermission()

  const loading = ref(false)
  const scripts = ref<AutomationScriptItem[]>([])
  const libraries = ref<AutomationLibraryItem[]>([])
  const keyword = ref('')
  const typeFilter = ref('')
  const pendingShareCount = ref(0)

  const createVisible = ref(false)
  const creating = ref(false)
  const createForm = reactive({
    name: '',
    scriptType: 'FLOW' as 'FLOW' | 'JS',
    description: '',
    tags: '',
    libraryId: undefined as number | undefined
  })

  const runVisible = ref(false)
  const shareVisible = ref(false)
  const inboxVisible = ref(false)
  const inboxRef = ref<InstanceType<typeof InboxDrawer>>()
  const activeScript = ref<AutomationScriptItem | null>(null)

  const myLibraries = computed(() => libraries.value.filter((l) => l.owner === userStore.info?.userName))
  const filtered = computed(() =>
    scripts.value.filter((s) => {
      if (typeFilter.value && s.scriptType !== typeFilter.value) return false
      if (!keyword.value) return true
      const kw = keyword.value.trim().toLowerCase()
      return (
        s.name.toLowerCase().includes(kw) ||
        (s.tags || '').toLowerCase().includes(kw) ||
        (s.description || '').toLowerCase().includes(kw)
      )
    })
  )

  const splitTags = (tags: string) =>
    (tags || '')
      .split(/[,，]/)
      .map((t) => t.trim())
      .filter(Boolean)

  const fmtTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')

  async function load() {
    loading.value = true
    try {
      scripts.value = await fetchMyScripts()
    } finally {
      loading.value = false
    }
  }

  async function loadLibraries() {
    if (!hasPermission('automation:public:manage')) return
    libraries.value = await fetchLibraries()
  }

  async function loadInboxCount() {
    try {
      const inbox = await fetchShareInbox()
      pendingShareCount.value = inbox.filter((i) => i.status === 'PENDING').length
    } catch {
      pendingShareCount.value = 0
    }
  }

  function openCreate() {
    createForm.name = ''
    createForm.scriptType = 'FLOW'
    createForm.description = ''
    createForm.tags = ''
    createForm.libraryId = undefined
    createVisible.value = true
  }

  async function create() {
    if (!createForm.name.trim()) {
      ElMessage.warning('请填写脚本名称')
      return
    }
    creating.value = true
    try {
      const id = await createScript({
        name: createForm.name.trim(),
        scriptType: createForm.scriptType,
        description: createForm.description,
        tags: createForm.tags,
        libraryId: createForm.libraryId ?? null,
        flowJson:
          createForm.scriptType === 'FLOW'
            ? JSON.stringify({ start: '', nodes: [] })
            : null,
        jsCode:
          createForm.scriptType === 'JS'
            ? "// 可用：params（运行时输入）、vars（流程变量）、rows（前序数据）\n// 用 return 返回结果，用 log(...) 记录日志\nlog('hello automation');\nreturn { ok: true, params: params };"
            : null
      })
      createVisible.value = false
      router.push({ name: 'AutomationDesigner', params: { id } })
    } finally {
      creating.value = false
    }
  }

  function openDesigner(row: AutomationScriptItem) {
    router.push({ name: 'AutomationDesigner', params: { id: row.id } })
  }

  function openRun(row: AutomationScriptItem) {
    activeScript.value = row
    runVisible.value = true
  }

  function openShare(row: AutomationScriptItem) {
    activeScript.value = row
    shareVisible.value = true
  }

  async function remove(row: AutomationScriptItem) {
    await ElMessageBox.confirm(`确定删除脚本「${row.name}」吗？关联的定时任务将无法继续运行。`, '删除确认', {
      type: 'warning'
    })
    await deleteScript(row.id)
    ElMessage.success('已删除')
    await load()
  }

  function onRunStarted() {
    ElMessage.info('已开始执行，可在「运行记录」查看结果')
  }

  function onShareAccepted() {
    loadInboxCount()
    load()
  }

  let activatedOnce = false

  onMounted(() => {
    load()
    loadLibraries()
    loadInboxCount()
  })

  // KeepAlive 页面重回前台时刷新，避免设计器保存后列表仍是旧数据
  onActivated(() => {
    if (!activatedOnce) {
      activatedOnce = true
      return
    }
    load()
    loadInboxCount()
  })
</script>

<style scoped lang="scss">
  .automation-script {
    display: flex;
    flex-direction: column;
    gap: 12px;
    height: 100%;
    min-height: 0;
  }

  .head-card {
    flex-shrink: 0;

    &__filters {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--el-border-color-lighter);
    }

    &__count {
      margin-left: auto;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .table-card {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;

    :deep(.el-card__body) {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      padding-top: 4px;
    }
  }

  .table-wrap {
    position: relative;
    flex: 1;
    min-height: 0;

    &__empty {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--el-bg-color);
    }
  }

  .script-name {
    font-weight: 600;
  }

  .script-desc {
    margin-top: 2px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .muted {
    color: var(--el-text-color-secondary);
  }

  .tag-item + .tag-item {
    margin-left: 4px;
  }
</style>
