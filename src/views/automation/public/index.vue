<template>
  <div class="automation-public">
    <aside class="libraries">
      <div class="libraries__head">
        <span class="libraries__title">
          <ArtSvgIcon icon="ri:magic-line" class="libraries__icon" />
          公共脚本库
        </span>
        <ElButton
          v-if="hasPermission('automation:public:manage')"
          link
          type="primary"
          :icon="Plus"
          @click="openCreateLib"
        >
          新建库
        </ElButton>
      </div>
      <div class="libraries__list" v-loading="libLoading">
        <div
          class="lib"
          :class="{ 'lib--active': activeLibraryId === null && !keyword }"
          @click="selectLibrary(null)"
        >
          <div class="lib__name">全部公共脚本</div>
          <div class="lib__meta">所有库的公开脚本</div>
        </div>
        <div
          v-for="lib in libraries"
          :key="lib.id"
          class="lib"
          :class="{ 'lib--active': activeLibraryId === lib.id }"
          @click="selectLibrary(lib.id)"
        >
          <div class="lib__row">
            <span class="lib__name">{{ lib.name }}</span>
            <ElButton
              v-if="lib.owner === currentUsername && hasPermission('automation:public:manage')"
              link
              type="danger"
              size="small"
              @click.stop="removeLibrary(lib)"
            >
              删除
            </ElButton>
          </div>
          <div class="lib__meta">{{ lib.scriptCount }} 个脚本 · {{ lib.owner }}</div>
          <div v-if="lib.description" class="lib__desc">{{ lib.description }}</div>
        </div>
      </div>
    </aside>

    <main class="scripts">
      <ElCard shadow="never" class="toolbar-card">
        <div class="scripts__toolbar">
          <ElInput
            v-model="keyword"
            placeholder="搜索公开脚本名称"
            clearable
            :prefix-icon="Search"
            style="width: 240px"
            @keyup.enter="loadScripts"
            @clear="loadScripts"
          />
          <ElButton @click="loadScripts">查询</ElButton>
          <span class="scripts__count">共 {{ scripts.length }} 个公开脚本</span>
        </div>
      </ElCard>
      <ElCard shadow="never" class="table-card">
        <div class="table-wrap">
          <ElTable v-loading="loading" :data="scripts" height="100%">
          <ElTableColumn prop="name" label="脚本名称" min-width="140">
            <template #default="{ row }">
              <div class="script-name">{{ row.name }}</div>
              <div v-if="row.description" class="script-desc">{{ row.description }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn label="类型" min-width="100">
            <template #default="{ row }">
              <ElTag :type="row.scriptType === 'JS' ? 'warning' : 'primary'" effect="plain" size="small">
                {{ row.scriptType === 'JS' ? 'JS 脚本' : '拖拽流程' }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn prop="libraryName" label="所属库" min-width="120" />
          <ElTableColumn prop="owner" label="作者" min-width="120" />
          <ElTableColumn label="更新时间" min-width="170"><template #default="{ row }">{{ fmtTime(row.updateTime) }}</template></ElTableColumn>
          <ElTableColumn label="操作" min-width="180" fixed="right">
            <template #default="{ row }">
              <ElButton link type="primary" @click="preview(row)">查看</ElButton>
              <ElButton
                v-if="hasPermission('automation:public:copy')"
                link
                type="primary"
                :loading="copyingId === row.id"
                @click="copy(row)"
              >
                复制到我的库
              </ElButton>
            </template>
          </ElTableColumn>
          </ElTable>
          <div v-if="!loading && !scripts.length" class="table-wrap__empty">
            <ElEmpty description="暂无公开脚本" />
          </div>
        </div>
      </ElCard>
    </main>

    <ElDialog v-model="libVisible" title="新建公共脚本库" width="440px" append-to-body destroy-on-close>
      <ElForm label-width="80px" @submit.prevent>
        <ElFormItem label="名称" required>
          <ElInput v-model="libForm.name" placeholder="例如：库存运营公共库" maxlength="40" />
        </ElFormItem>
        <ElFormItem label="说明">
          <ElInput v-model="libForm.description" type="textarea" :rows="2" />
        </ElFormItem>
      </ElForm>
      <ElAlert
        type="info"
        :closable="false"
        show-icon
        title="公共库对所有用户可见；只有你能在库中发布或删除脚本。"
      />
      <template #footer>
        <ElButton @click="libVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="libSaving" @click="createLib">创建</ElButton>
      </template>
    </ElDialog>

    <ElDrawer v-model="previewVisible" :title="`脚本预览 · ${previewDetail?.name || ''}`" size="620px" append-to-body>
      <div v-loading="previewLoading">
        <ElDescriptions :column="2" border size="small">
          <ElDescriptionsItem label="类型">
            {{ previewDetail?.scriptType === 'JS' ? 'JS 脚本' : '拖拽流程' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="作者">{{ previewDetail?.owner }}</ElDescriptionsItem>
          <ElDescriptionsItem label="说明" :span="2">{{ previewDetail?.description || '-' }}</ElDescriptionsItem>
        </ElDescriptions>
        <div class="preview__label">{{ previewDetail?.scriptType === 'JS' ? '脚本代码' : '流程定义（JSON）' }}</div>
        <pre class="preview__code">{{ previewText }}</pre>
      </div>
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue'
  import {
    ElAlert,
    ElButton,
    ElCard,
    ElDescriptions,
    ElDescriptionsItem,
    ElDialog,
    ElDrawer,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { Plus, Search } from '@element-plus/icons-vue'
  import {
    copyPublicScript,
    createLibrary,
    deleteLibrary,
    fetchLibraries,
    fetchPublicScripts,
    fetchScriptDetail,
    type AutomationLibraryItem,
    type AutomationScriptDetail,
    type AutomationScriptItem
  } from '@/api/automation'
  import { useUserStore } from '@/store/modules/user'
  import { usePermission } from '@/hooks/core/usePermission'

  defineOptions({ name: 'AutomationPublic' })

  const userStore = useUserStore()
  const { hasPermission } = usePermission()
  const currentUsername = computed(() => userStore.info?.userName ?? '')
  const fmtTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')

  const libLoading = ref(false)
  const libraries = ref<AutomationLibraryItem[]>([])
  const activeLibraryId = ref<number | null>(null)
  const keyword = ref('')

  const loading = ref(false)
  const scripts = ref<AutomationScriptItem[]>([])
  const copyingId = ref<number | null>(null)

  const libVisible = ref(false)
  const libSaving = ref(false)
  const libForm = reactive({ name: '', description: '' })

  const previewVisible = ref(false)
  const previewLoading = ref(false)
  const previewDetail = ref<AutomationScriptDetail | null>(null)

  const previewText = computed(() => {
    if (!previewDetail.value) return ''
    if (previewDetail.value.scriptType === 'JS') return previewDetail.value.jsCode || '（空）'
    try {
      return JSON.stringify(JSON.parse(previewDetail.value.flowJson || '{}'), null, 2)
    } catch {
      return previewDetail.value.flowJson || '（空）'
    }
  })

  async function loadLibraries() {
    libLoading.value = true
    try {
      libraries.value = await fetchLibraries()
    } finally {
      libLoading.value = false
    }
  }

  async function loadScripts() {
    loading.value = true
    try {
      scripts.value = await fetchPublicScripts({
        keyword: keyword.value.trim() || undefined,
        libraryId: activeLibraryId.value ?? undefined
      })
    } finally {
      loading.value = false
    }
  }

  function selectLibrary(id: number | null) {
    activeLibraryId.value = id
    loadScripts()
  }

  function openCreateLib() {
    libForm.name = ''
    libForm.description = ''
    libVisible.value = true
  }

  async function createLib() {
    if (!libForm.name.trim()) {
      ElMessage.warning('请填写脚本库名称')
      return
    }
    libSaving.value = true
    try {
      await createLibrary({ name: libForm.name.trim(), description: libForm.description })
      libVisible.value = false
      await loadLibraries()
    } finally {
      libSaving.value = false
    }
  }

  async function removeLibrary(lib: AutomationLibraryItem) {
    await ElMessageBox.confirm(
      `确定删除公共库「${lib.name}」吗？库内脚本会退回各自作者的私有库。`,
      '删除确认',
      { type: 'warning' }
    )
    await deleteLibrary(lib.id)
    ElMessage.success('已删除')
    if (activeLibraryId.value === lib.id) activeLibraryId.value = null
    await Promise.all([loadLibraries(), loadScripts()])
  }

  async function preview(row: AutomationScriptItem) {
    previewVisible.value = true
    previewLoading.value = true
    previewDetail.value = null
    try {
      previewDetail.value = await fetchScriptDetail(row.id)
    } finally {
      previewLoading.value = false
    }
  }

  async function copy(row: AutomationScriptItem) {
    await ElMessageBox.confirm(
      `将「${row.name}」复制到你自己的脚本库（私有），复制后与作者后续修改互不影响。`,
      '复制确认',
      { type: 'info', confirmButtonText: '复制' }
    )
    copyingId.value = row.id
    try {
      await copyPublicScript(row.id)
      ElMessage.success('已复制到我的脚本库')
    } finally {
      copyingId.value = null
    }
  }

  onMounted(() => {
    loadLibraries()
    loadScripts()
  })
</script>

<style scoped lang="scss">
  .automation-public {
    display: flex;
    gap: 12px;
    align-items: stretch;
    height: 100%;
    min-height: 0;
  }

  .libraries {
    width: 280px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    max-height: 100%;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 12px;
    padding: 12px;

    &__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }

    &__title {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 14px;
      font-weight: 600;
    }

    &__icon {
      font-size: 16px;
      color: var(--el-color-primary);
    }

    &__list {
      flex: 1;
      min-height: 0;
      overflow: auto;
    }
  }

  .lib {
    padding: 10px;
    border: 1px solid transparent;
    border-radius: 6px;
    cursor: pointer;

    & + & {
      margin-top: 6px;
    }

    &:hover {
      background: var(--el-fill-color-light);
    }

    &--active {
      background: var(--el-color-primary-light-9);
      border-color: var(--el-color-primary-light-7);
      box-shadow: inset 3px 0 0 var(--el-color-primary);
    }

    &__row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    &__name {
      font-size: 13px;
      font-weight: 600;
    }

    &__meta {
      margin-top: 2px;
      font-size: 11px;
      color: var(--el-text-color-secondary);
    }

    &__desc {
      margin-top: 4px;
      font-size: 11px;
      color: var(--el-text-color-secondary);
      line-height: 1.4;
    }
  }

  .scripts {
    flex: 1;
    min-width: 0;
    min-height: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 12px;

    .toolbar-card {
      flex-shrink: 0;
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

    &__toolbar {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    &__count {
      margin-left: auto;
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
      background: var(--el-fill-color-light);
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

  .preview {
    &__label {
      margin: 16px 0 8px;
      font-size: 13px;
      font-weight: 600;
    }

    &__code {
      margin: 0;
      padding: 12px;
      max-height: calc(100vh - 320px);
      overflow: auto;
      background: var(--el-fill-color-light);
      border-radius: 6px;
      font-size: 12px;
      line-height: 1.6;
      white-space: pre-wrap;
      word-break: break-all;
    }
  }

  @media (max-width: 900px) {
    .automation-public {
      flex-direction: column;
    }

    .libraries {
      width: 100%;

      &__list {
        max-height: 220px;
      }
    }

    .libraries {
      flex-shrink: 0;
    }

    .scripts {
      width: 100%;
      height: auto;
      flex: 1;
    }
  }
</style>
