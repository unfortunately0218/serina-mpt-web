<!-- 角色权限分配弹窗：左侧页面树 + 右侧功能卡片 -->
<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.systemRole.permissionTitle', { roleName })"
    width="980px"
    align-center
    class="permission-dialog"
    @close="handleClose"
  >
    <div v-loading="loading" class="permission-body">
      <div class="perm-toolbar">
        <ElInput
          v-model="keyword"
          :placeholder="$t('page.systemRole.searchPagePlaceholder')"
          clearable
          class="perm-search"
        />
        <ElButton link type="primary" @click="handleCheckAll">
          {{ $t('page.systemRole.selectAll') }}
        </ElButton>
        <ElButton link @click="handleUncheckAll">{{ $t('page.systemRole.clearAll') }}</ElButton>
        <div class="perm-stats">
          <ElTag size="small" effect="plain" type="info">
            {{ $t('page.systemRole.selectedFunctions', { count: selectedFunctionCount }) }}
          </ElTag>
          <ElTag size="small" effect="plain">
            {{ $t('page.systemRole.selectedPages', { count: selectedPageCount }) }}
          </ElTag>
        </div>
      </div>
      <div class="perm-hint">
        <span>{{ $t('page.systemRole.pageAccessHint') }}</span>
        <span>{{ $t('page.systemRole.ownedOnlyHint') }}</span>
      </div>

      <div v-if="pageTree.length > 0" class="perm-layout">
        <div class="perm-tree-panel">
          <div class="panel-title">{{ $t('page.systemRole.pageTreeLabel') }}</div>
          <ElTree
            ref="treeRef"
            :data="pageTree"
            :props="treeProps"
            node-key="id"
            :expand-on-click-node="false"
            default-expand-all
            :filter-node-method="filterNode"
            class="page-tree"
            @node-click="onNodeClick"
          >
            <template #default="{ data }">
              <div class="page-node" :class="{ 'is-active': data.id === currentPageId }">
                <span class="page-checkbox" @click.stop>
                  <ElCheckbox
                    :model-value="pageChecked(data)"
                    :indeterminate="pageIndeterminate(data)"
                    @change="() => togglePage(data)"
                  />
                </span>
                <span class="page-node__name">{{ data.name }}</span>
                <ElTag
                  v-if="functionTotal(data.id) > 0"
                  size="small"
                  effect="plain"
                  :type="functionGranted(data.id) > 0 ? 'success' : 'info'"
                >
                  {{ functionGranted(data.id) }}/{{ functionTotal(data.id) }}
                </ElTag>
              </div>
            </template>
          </ElTree>
        </div>

        <div class="perm-card-panel">
          <template v-if="currentPage">
            <div class="card-panel__head">
              <div class="card-panel__title">
                <span>{{ currentPage.name }}</span>
                <span class="card-panel__code">{{ currentPage.code }}</span>
              </div>
              <div v-if="pageFunctions.length" class="card-panel__actions">
                <ElButton link type="primary" @click="selectPageFunctions">
                  {{ $t('page.systemRole.selectPageFunctions') }}
                </ElButton>
                <ElButton link @click="clearPageFunctions">
                  {{ $t('page.systemRole.clearPageFunctions') }}
                </ElButton>
              </div>
            </div>

            <div v-if="pageFunctions.length" class="func-grid">
              <div
                v-for="fn in pageFunctions"
                :key="fn.id"
                class="func-card"
                :class="{ 'is-active': selected.has(fn.id) }"
                @click="toggleFunction(fn)"
              >
                <ElCheckbox :model-value="selected.has(fn.id)" @click.stop />
                <div class="func-card__text">
                  <div class="func-card__name">{{ fn.name }}</div>
                  <div class="func-card__code">{{ fn.code }}</div>
                </div>
              </div>
            </div>
            <ElEmpty
              v-else
              :description="$t('page.systemRole.noFunctionHint')"
              :image-size="72"
            />

            <div v-if="currentChildPages.length" class="child-pages">
              <div class="child-pages__title">{{ $t('page.systemRole.childPagesHint') }}</div>
              <ElSpace wrap>
                <ElTag
                  v-for="child in currentChildPages"
                  :key="child.id"
                  class="child-pages__tag"
                  effect="plain"
                  @click="onNodeClick(child)"
                >
                  {{ child.name }}
                </ElTag>
              </ElSpace>
            </div>
          </template>
          <ElEmpty
            v-else
            :description="$t('page.systemRole.selectPageHint')"
            :image-size="96"
          />
        </div>
      </div>
      <ElEmpty v-else-if="!loading" :description="$t('page.systemRole.noPermissions')" />
    </div>

    <template #footer>
      <ElButton @click="handleClose">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="saving" @click="handleSave">
        {{ $t('page.common.save') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCheckbox,
    ElDialog,
    ElEmpty,
    ElInput,
    ElSpace,
    ElTag,
    ElTree
  } from 'element-plus'
  import { fetchPermissionTree, fetchRolePermissionIds, updateRolePermissions } from '@/api/role'
  import { useUserStore } from '@/store/modules/user'

  type PermissionTreeNode = Api.SystemManage.PermissionTreeNode

  interface PageNode extends PermissionTreeNode {
    children: PageNode[]
  }

  interface Props {
    modelValue: boolean
    roleId?: number
    roleName?: string
  }

  interface Emits {
    (e: 'update:modelValue', value: boolean): void
    (e: 'success'): void
  }

  const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    roleId: undefined,
    roleName: ''
  })

  const emit = defineEmits<Emits>()

  const loading = ref(false)
  const saving = ref(false)
  const keyword = ref('')
  const treeRef = ref<InstanceType<typeof ElTree>>()
  const pageTree = ref<PageNode[]>([])
  /** 页面 id → 功能权限 */
  const funcsByPage = ref<Record<number, PermissionTreeNode[]>>({})
  const nodesById = new Map<number, PermissionTreeNode>()
  const parentOf = new Map<number, number>()
  /** 已勾选的权限 id（页面 + 功能） */
  const selected = ref<Set<number>>(new Set())
  const currentPageId = ref<number>()
  const allPageIds = ref<number[]>([])
  const allFunctionIds = ref<number[]>([])

  const userStore = useUserStore()

  const visible = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value)
  })

  const treeProps = {
    children: 'children',
    label: 'name'
  }

  const currentPage = computed<PageNode | undefined>(() =>
    findPage(pageTree.value, currentPageId.value)
  )
  const pageFunctions = computed<PermissionTreeNode[]>(() =>
    currentPage.value ? (funcsByPage.value[currentPage.value.id] ?? []) : []
  )
  const currentChildPages = computed<PageNode[]>(() => currentPage.value?.children ?? [])

  const selectedFunctionCount = computed(
    () => allFunctionIds.value.filter((id) => selected.value.has(id)).length
  )
  const selectedPageCount = computed(
    () => allPageIds.value.filter((id) => selected.value.has(id)).length
  )

  const findPage = (nodes: PageNode[], id?: number): PageNode | undefined => {
    if (!id) return undefined
    for (const node of nodes) {
      if (node.id === id) return node
      const hit = findPage(node.children, id)
      if (hit) return hit
    }
    return undefined
  }

  /**
   * 只展示当前账号已拥有的权限及其上级菜单，无权分配的权限直接隐藏；
   * 后端同样会校验并拒绝越权分配。
   */
  const filterOwned = (nodes: PermissionTreeNode[]): PermissionTreeNode[] => {
    const ownedCodes = new Set(userStore.info?.permissions ?? [])
    const walk = (list: PermissionTreeNode[]): PermissionTreeNode[] =>
      list
        .map((node) => ({ ...node, children: walk(node.children ?? []) }))
        .filter((node) => ownedCodes.has(node.code) || node.children.length > 0)
    return walk(nodes)
  }

  /** 页面树只保留菜单/页面节点，功能节点单独按页面归集 */
  const buildPageTree = (nodes: PermissionTreeNode[]): PageNode[] => {
    const pages: PageNode[] = []
    for (const node of nodes) {
      if (node.type === 1) {
        pages.push({ ...node, children: buildPageTree(node.children ?? []) })
      }
    }
    return pages
  }

  const indexNodes = (nodes: PermissionTreeNode[]) => {
    for (const node of nodes) {
      nodesById.set(node.id, node)
      if (node.parentId) parentOf.set(node.id, node.parentId)
      if (node.type === 2) {
        const list = funcsByPage.value[node.parentId] ?? []
        list.push(node)
        funcsByPage.value[node.parentId] = list
      }
      indexNodes(node.children ?? [])
    }
  }

  const collectPageIds = (nodes: PageNode[]): number[] => {
    const ids: number[] = []
    const walk = (list: PageNode[]) => {
      for (const node of list) {
        ids.push(node.id)
        walk(node.children)
      }
    }
    walk(nodes)
    return ids
  }

  /**
   * 仅统计子孙节点是否仍被选中，不包含 node 自身，
   * 否则父级会因自身仍在集合中而永远无法被清理。
   */
  const descendantsHaveSelection = (node: PageNode, set: Set<number>): boolean =>
    node.children.some(
      (child) => set.has(child.id) || descendantsHaveSelection(child, set)
    ) || (funcsByPage.value[node.id] ?? []).some((fn) => set.has(fn.id))

  const hasSelectedDescendant = (node: PageNode): boolean =>
    node.children.some(
      (child) => selected.value.has(child.id) || hasSelectedDescendant(child)
    ) || (funcsByPage.value[node.id] ?? []).some((fn) => selected.value.has(fn.id))

  /** 勾选页面默认全选：页面自身 + 全部功能 + 全部下级页面 */
  const collectPageSelectionIds = (node: PageNode): number[] => {
    const ids: number[] = [node.id, ...(funcsByPage.value[node.id] ?? []).map((fn) => fn.id)]
    for (const child of node.children) {
      ids.push(...collectPageSelectionIds(child))
    }
    return ids
  }

  /** 取消页面：页面自身 + 全部下级页面 + 全部功能 */
  const collectSubtreeIds = (node: PageNode): number[] => {
    const ids: number[] = [node.id, ...(funcsByPage.value[node.id] ?? []).map((fn) => fn.id)]
    for (const child of node.children) {
      ids.push(...collectSubtreeIds(child))
    }
    return ids
  }

  const addAncestors = (id: number, set: Set<number>) => {
    let pid = parentOf.get(id)
    while (pid) {
      set.add(pid)
      pid = parentOf.get(pid)
    }
  }

  const pruneAncestors = (id: number, set: Set<number>) => {
    let pid = parentOf.get(id)
    while (pid) {
      const node = findPage(pageTree.value, pid)
      if (!node || !descendantsHaveSelection(node, set)) {
        set.delete(pid)
      }
      pid = parentOf.get(pid)
    }
  }

  const applySelection = (mutate: (set: Set<number>) => void) => {
    const next = new Set(selected.value)
    mutate(next)
    selected.value = next
  }

  const pageChecked = (node: PageNode): boolean => {
    if (!selected.value.has(node.id)) return false
    if ((funcsByPage.value[node.id] ?? []).some((fn) => !selected.value.has(fn.id))) {
      return false
    }
    return node.children.every((child) => pageChecked(child))
  }

  const pageIndeterminate = (node: PageNode): boolean =>
    !pageChecked(node) && hasSelectedDescendant(node)

  const togglePage = (node: PageNode) => {
    applySelection((set) => {
      if (pageChecked(node)) {
        for (const id of collectSubtreeIds(node)) set.delete(id)
        pruneAncestors(node.id, set)
      } else {
        for (const id of collectPageSelectionIds(node)) set.add(id)
        for (const id of collectPageSelectionIds(node)) addAncestors(id, set)
        addAncestors(node.id, set)
      }
    })
    focusPage(node.id)
  }

  /** 把页面设为当前页，并滚动树使其可见 */
  const focusPage = async (id: number) => {
    currentPageId.value = id
    await nextTick()
    const nodeEl = treeRef.value?.$el?.querySelector(
      `.el-tree-node[data-key="${id}"]`
    ) as HTMLElement | null
    nodeEl?.scrollIntoView({ block: 'nearest' })
  }

  const toggleFunction = (fn: PermissionTreeNode) => {
    applySelection((set) => {
      if (set.has(fn.id)) {
        set.delete(fn.id)
        const siblings = funcsByPage.value[fn.parentId] ?? []
        if (!siblings.some((item) => set.has(item.id))) {
          set.delete(fn.parentId)
          pruneAncestors(fn.parentId, set)
        }
      } else {
        set.add(fn.id)
        set.add(fn.parentId)
        addAncestors(fn.parentId, set)
      }
    })
  }

  const selectPageFunctions = () => {
    const page = currentPage.value
    if (!page) return
    applySelection((set) => {
      set.add(page.id)
      for (const fn of pageFunctions.value) set.add(fn.id)
      addAncestors(page.id, set)
    })
  }

  const clearPageFunctions = () => {
    const page = currentPage.value
    if (!page) return
    applySelection((set) => {
      for (const fn of pageFunctions.value) set.delete(fn.id)
      set.delete(page.id)
      pruneAncestors(page.id, set)
    })
  }

  const onNodeClick = (data: PageNode) => {
    void focusPage(data.id)
  }

  const filterNode = (value: string, data: unknown) => {
    if (!value) return true
    const node = data as PageNode
    const text = value.toLowerCase()
    return (
      node.name.toLowerCase().includes(text) ||
      node.code.toLowerCase().includes(text) ||
      (node.path ?? '').toLowerCase().includes(text)
    )
  }

  watch(keyword, (value) => {
    treeRef.value?.filter(value.trim())
  })

  const functionTotal = (pageId: number) => (funcsByPage.value[pageId] ?? []).length
  const functionGranted = (pageId: number) =>
    (funcsByPage.value[pageId] ?? []).filter((fn) => selected.value.has(fn.id)).length

  const load = async () => {
    if (!props.roleId) return
    loading.value = true
    try {
      const [tree, ids] = await Promise.all([
        fetchPermissionTree(),
        fetchRolePermissionIds(props.roleId)
      ])
      const visibleTree = filterOwned(tree)
      funcsByPage.value = {}
      nodesById.clear()
      parentOf.clear()
      indexNodes(visibleTree)
      pageTree.value = buildPageTree(visibleTree)
      allPageIds.value = collectPageIds(pageTree.value)
      allFunctionIds.value = Object.values(funcsByPage.value).flatMap((list) =>
        list.map((fn) => fn.id)
      )

      const granted = new Set(ids)
      const next = new Set<number>()
      for (const id of granted) {
        if (!nodesById.has(id)) continue
        const node = nodesById.get(id)!
        if (node.type === 2) {
          next.add(id)
          next.add(node.parentId)
          addAncestors(node.parentId, next)
        } else {
          next.add(id)
          addAncestors(id, next)
        }
      }
      selected.value = next
      keyword.value = ''
      await nextTick()
      treeRef.value?.filter('')
      currentPageId.value = allPageIds.value[0]
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  watch(
    () => props.modelValue,
    (open) => {
      if (open) load()
    }
  )

  const handleClose = () => {
    visible.value = false
  }

  const handleCheckAll = () => {
    applySelection((set) => {
      for (const id of allPageIds.value) set.add(id)
      for (const id of allFunctionIds.value) set.add(id)
    })
  }

  const handleUncheckAll = () => {
    selected.value = new Set()
  }

  const handleSave = async () => {
    if (!props.roleId) return
    saving.value = true
    try {
      await updateRolePermissions(props.roleId, [...selected.value])
      emit('success')
      handleClose()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }
</script>

<style lang="scss" scoped src="./role-permission-dialog.scss"></style>
