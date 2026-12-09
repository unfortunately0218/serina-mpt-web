<!-- 表格头部，包含表格大小、刷新、全屏、列设置、其他设置 -->
<template>
  <div ref="headerRef" class="flex-cb max-md:!block" id="art-table-header">
    <div class="flex-wrap">
      <slot name="left"></slot>
    </div>

    <div class="flex-c md:justify-end max-md:mt-3 max-sm:!hidden">
      <div
        v-if="showSearchBar != null"
        class="button"
        @click="search"
        :class="showSearchBar ? 'active !bg-theme hover:!bg-theme/80' : ''"
      >
        <ArtSvgIcon icon="ri:search-line" :class="showSearchBar ? 'text-white' : 'text-g-700'" />
      </div>
      <div
        v-if="shouldShow('refresh')"
        class="button"
        @click="refresh"
        :class="{ loading: loading && isManualRefresh }"
      >
        <ArtSvgIcon
          icon="ri:refresh-line"
          :class="loading && isManualRefresh ? 'animate-spin text-g-600' : ''"
        />
      </div>

      <ElDropdown v-if="shouldShow('size')" @command="handleTableSizeChange">
        <div class="button">
          <ArtSvgIcon icon="ri:arrow-up-down-fill" />
        </div>
        <template #dropdown>
          <ElDropdownMenu>
            <div
              v-for="item in tableSizeOptions"
              :key="item.value"
              class="table-size-btn-item [&_.el-dropdown-menu__item]:!mb-[3px] last:[&_.el-dropdown-menu__item]:!mb-0"
            >
              <ElDropdownItem
                :key="item.value"
                :command="item.value"
                :class="tableSize === item.value ? '!bg-g-300/55' : ''"
              >
                {{ item.label }}
              </ElDropdownItem>
            </div>
          </ElDropdownMenu>
        </template>
      </ElDropdown>

      <div v-if="shouldShow('fullscreen')" class="button" @click="toggleFullScreen">
        <ArtSvgIcon :icon="isFullScreen ? 'ri:fullscreen-exit-line' : 'ri:fullscreen-line'" />
      </div>

      <!-- 列设置 -->
      <ElPopover v-if="shouldShow('columns')" placement="bottom" trigger="click">
        <template #reference>
          <div class="button">
            <ArtSvgIcon icon="ri:align-right" />
          </div>
        </template>
        <div>
          <ElScrollbar max-height="380px">
            <VueDraggable
              v-model="displayColumns"
              :disabled="!columnReorderEnabled"
              filter=".fixed-column"
              :prevent-on-filter="false"
              @move="checkColumnMove"
              @end="handleColumnDragEnd"
            >
              <div
                v-for="item in displayColumns"
                :key="item.prop || item.type"
                class="column-option flex-c"
                :class="{ 'fixed-column': item.fixed }"
              >
                <div
                  class="drag-icon mr-2 h-4.5 flex-cc text-g-500"
                  :class="item.fixed ? 'cursor-default text-g-300' : 'cursor-move'"
                >
                  <ArtSvgIcon
                    :icon="item.fixed ? 'ri:unpin-line' : 'ri:drag-move-2-fill'"
                    class="text-base"
                  />
                </div>
                <ElCheckbox
                  :model-value="getColumnVisibility(item)"
                  @update:model-value="(val) => updateColumnVisibility(item, val)"
                  :disabled="item.disabled"
                  class="flex-1 min-w-0 [&_.el-checkbox__label]:overflow-hidden [&_.el-checkbox__label]:text-ellipsis [&_.el-checkbox__label]:whitespace-nowrap"
                  >{{
                    item.label ||
                    (item.type === 'selection' ? t('page.compTableHeader.selection') : '')
                  }}</ElCheckbox
                >
              </div>
            </VueDraggable>
          </ElScrollbar>
        </div>
      </ElPopover>
      <!-- 其他设置 -->
      <ElPopover v-if="shouldShow('settings')" placement="bottom" trigger="click">
        <template #reference>
          <div class="button">
            <ArtSvgIcon icon="ri:settings-line" />
          </div>
        </template>
        <div>
          <ElCheckbox v-if="showZebra" v-model="isZebra" :value="true">{{
            t('page.compTableHeader.zebra')
          }}</ElCheckbox>
          <ElCheckbox v-if="showBorder" v-model="isBorder" :value="true">{{
            t('page.compTableHeader.border')
          }}</ElCheckbox>
          <ElCheckbox v-if="showHeaderBackground" v-model="isHeaderBackground" :value="true">{{
            t('page.compTableHeader.headerBackground')
          }}</ElCheckbox>
        </div>
      </ElPopover>
      <slot name="right"></slot>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
  import { storeToRefs } from 'pinia'
  import { TableSizeEnum } from '@/enums/formEnum'
  import { useTableStore } from '@/store/modules/table'
  import { VueDraggable } from 'vue-draggable-plus'
  import { useI18n } from 'vue-i18n'
  import type { ColumnOption } from '@/types/component'
  import { ElScrollbar } from 'element-plus'

  defineOptions({ name: 'ArtTableHeader' })

  const { t } = useI18n()

  interface Props {
    /** 斑马纹 */
    showZebra?: boolean
    /** 边框 */
    showBorder?: boolean
    /** 表头背景 */
    showHeaderBackground?: boolean
    /** 全屏 class */
    fullClass?: string
    /** 组件布局，子组件名用逗号分隔 */
    layout?: string
    /** 加载中 */
    loading?: boolean
    /** 搜索栏显示状态 */
    showSearchBar?: boolean
  }

  const props = withDefaults(defineProps<Props>(), {
    showZebra: true,
    showBorder: true,
    showHeaderBackground: true,
    fullClass: 'art-page-view',
    layout: 'search,refresh,size,fullscreen,columns,settings',
    showSearchBar: undefined
  })

  const columns = defineModel<ColumnOption[]>('columns', {
    required: false,
    default: () => []
  })

  const emit = defineEmits<{
    (e: 'refresh'): void
    (e: 'search'): void
    (e: 'update:showSearchBar', value: boolean): void
  }>()

  /** 表头根节点，用于向下查找同一卡片内的表格 */
  const headerRef = ref<HTMLElement>()
  /** 原生 ElTable 的自动列配置 */
  const nativeTableEl = ref<HTMLElement | null>(null)
  const nativeColumns = ref<ColumnOption[]>([])
  const nativeMeta = ref<Array<{ key: string; index: number; label: string; fixed: boolean }>>([])
  const columnReorderEnabled = ref(true)
  let nativeObserver: MutationObserver | null = null
  let applyTimer: ReturnType<typeof setTimeout> | null = null
  let initTimer: ReturnType<typeof setTimeout> | null = null
  let initAttempts = 0
  let applyingNative = false

  /** 有外部 columns 时沿用原逻辑，否则自动读取原生表格表头 */
  const displayColumns = computed<ColumnOption[]>({
    get: () => (columns.value.length ? columns.value : nativeColumns.value),
    set: (value) => {
      if (columns.value.length) {
        columns.value = value
        return
      }
      nativeColumns.value = value
      persistNativeColumns()
      applyNativeTableConfig()
    }
  })

  /** 缓存 key：按路由隔离，避免不同页面互相影响 */
  const nativeStorageKey = () => {
    const path = window.location.pathname.replace(/\/+$/, '') || '/'
    return `mpts-table-columns:${path}`
  }

  /** 从 Element Plus 单元格 class 中提取稳定的列标识 */
  const columnKeyOf = (el: Element): string => {
    const dataKey = (el as HTMLElement).dataset?.mptsCol
    if (dataKey) return dataKey
    const classText = el.getAttribute('class') || ''
    return classText.match(/el-table_\d+_column_\d+/)?.[0] || ''
  }

  /** 查找表头所属卡片内的第一张表格 */
  const findNativeTable = (): HTMLElement | null => {
    if (!headerRef.value) return null
    const scope = headerRef.value.closest('.el-card') || headerRef.value.parentElement
    const table = scope?.querySelector('.el-table')
    if (table instanceof HTMLElement) return table
    const headerRect = headerRef.value.getBoundingClientRect()
    return (
      Array.from(document.querySelectorAll<HTMLElement>('.el-table')).find((item) => {
        const rect = item.getBoundingClientRect()
        return rect.top >= headerRect.bottom - 2
      }) || null
    )
  }

  /** 恢复该页面已保存的列顺序与显隐 */
  const restoreNativeColumns = (initial: ColumnOption[]): ColumnOption[] => {
    let saved: Array<{ index?: number; label?: string; visible?: boolean }> = []
    try {
      saved = JSON.parse(localStorage.getItem(nativeStorageKey()) || '[]')
    } catch {
      saved = []
    }
    if (!Array.isArray(saved) || !saved.length) return initial

    const used = new Set<number>()
    const result: ColumnOption[] = []
    saved.forEach((item) => {
      let index = -1
      if (
        Number.isInteger(item.index) &&
        item.index! >= 0 &&
        item.index! < initial.length &&
        !used.has(item.index!)
      ) {
        const candidate = initial[item.index!]
        if (!item.label || candidate.label === item.label) index = item.index!
      }
      if (index < 0 && item.label) {
        index = initial.findIndex(
          (column, columnIndex) => !used.has(columnIndex) && column.label === item.label
        )
      }
      if (index < 0) return
      const column = initial[index]
      const visible = item.visible !== false
      column.checked = visible
      column.visible = visible
      result.push(column)
      used.add(index)
    })
    initial.forEach((column, index) => {
      if (!used.has(index)) result.push(column)
    })
    return result
  }

  /** 保存当前列顺序与显隐 */
  const persistNativeColumns = () => {
    if (!nativeColumns.value.length) return
    const data = nativeColumns.value.map((column) => {
      const meta = nativeMeta.value.find((item) => item.key === column.prop)
      return {
        index: meta?.index ?? -1,
        label: column.label || '',
        visible: getColumnVisibility(column)
      }
    })
    try {
      localStorage.setItem(nativeStorageKey(), JSON.stringify(data))
    } catch {
      // 隐私模式下 localStorage 可能不可写，不影响当前会话使用
    }
  }

  /** 读取原生表头生成列配置 */
  const buildNativeColumns = () => {
    if (columns.value.length) return
    const table = findNativeTable()
    if (!table) return
    const headerWrapper = table.querySelector('.el-table__header-wrapper')
    if (!headerWrapper) return
    const headerRows = Array.from(headerWrapper.querySelectorAll('thead tr'))
    if (!headerRows.length) return
    const headerRow = headerRows[headerRows.length - 1]
    const headerCells = Array.from(headerRow.querySelectorAll<HTMLTableCellElement>('th'))
    if (!headerCells.length) return

    nativeTableEl.value = table
    const colElements = Array.from(headerWrapper.querySelectorAll<HTMLElement>('colgroup col'))
    const meta: Array<{ key: string; index: number; label: string; fixed: boolean }> = []
    const options: ColumnOption[] = []

    headerCells.forEach((cell, index) => {
      const rawLabel = (cell.textContent || '').replace(/\s+/g, ' ').trim()
      const isSelection = !!cell.querySelector('.el-checkbox')
      const label =
        rawLabel ||
        (isSelection ? t('table.column.selection') : `${t('table.column.index')} ${index + 1}`)
      const key = columnKeyOf(cell) || `native-column-${index}`
      if (!columnKeyOf(cell)) cell.setAttribute('data-mpts-col', key)
      const fixed = (cell.getAttribute('class') || '').includes('el-table-fixed-column')
      meta.push({ key, index, label, fixed })
      colElements[index]?.setAttribute('data-mpts-col', key)
      options.push({ prop: key, label, checked: true, visible: true, fixed })
    })

    // 表头与表体各有 colgroup，必须用同一套 key 标记，否则重排后行宽会错位
    table.querySelectorAll('colgroup').forEach((group) => {
      Array.from(group.querySelectorAll('col')).forEach((col, index) => {
        if (meta[index]) col.setAttribute('data-mpts-col', meta[index].key)
      })
    })

    nativeMeta.value = meta
    nativeColumns.value = restoreNativeColumns(options)
    columnReorderEnabled.value =
      meta.length > 1 &&
      headerRows.length === 1 &&
      headerCells.every((cell) => cell.colSpan === 1 && cell.rowSpan === 1) &&
      new Set(meta.map((item) => item.key)).size === meta.length

    applyNativeTableConfig()
    observeNativeTable(table)
  }

  /** 重试等待表格渲染完成（表头通常晚于工具栏挂载） */
  const initNativeColumns = () => {
    if (columns.value.length) return
    const table = findNativeTable()
    const header = table?.querySelector('.el-table__header-wrapper thead th')
    if (table && header) {
      buildNativeColumns()
      return
    }
    initAttempts += 1
    if (initAttempts <= 12) {
      initTimer = setTimeout(initNativeColumns, 150)
    }
  }

  /** 固定列保持原位置，只允许普通列参与排序 */
  const getNativeOrder = (): string[] => {
    const currentOrder = nativeColumns.value.map((column) => String(column.prop || ''))
    const originalKeys = nativeMeta.value.map((item) => item.key)
    const fixedKeys = new Set(nativeMeta.value.filter((item) => item.fixed).map((item) => item.key))
    const movableKeys = currentOrder.filter((key) => !fixedKeys.has(key))
    let movableIndex = 0
    return originalKeys.map((key) => {
      if (fixedKeys.has(key)) return key
      const next = movableKeys[movableIndex]
      movableIndex += 1
      return next || key
    })
  }

  /** 按 key 顺序重排同一行的单元格 */
  const reorderChildren = (parent: Element | null, desiredKeys: string[]) => {
    if (!parent) return
    const children = Array.from(parent.children)
    const keyedChildren = children.filter((child) => columnKeyOf(child))
    if (!keyedChildren.length || keyedChildren.length !== children.length) return
    const childMap = new Map(keyedChildren.map((child) => [columnKeyOf(child), child]))
    const desiredChildren = desiredKeys
      .map((key) => childMap.get(key))
      .filter((child): child is Element => !!child)
    if (desiredChildren.length !== children.length) return
    const currentKeys = children.map((child) => columnKeyOf(child)).join('|')
    const desiredOrder = desiredChildren.map((child) => columnKeyOf(child)).join('|')
    if (currentKeys === desiredOrder) return
    desiredChildren.forEach((child) => parent.appendChild(child))
  }

  /** 应用列显隐和排序；断开观察器避免自身改动触发循环 */
  function applyNativeTableConfig() {
    const table = nativeTableEl.value
    if (!table || !document.contains(table) || !nativeColumns.value.length) return

    const visibilityMap = new Map(
      nativeColumns.value.map((column) => [String(column.prop || ''), getColumnVisibility(column)])
    )
    const order = getNativeOrder()

    applyingNative = true
    nativeObserver?.disconnect()
    try {
      const setDisplay = (element: Element | null, hidden: boolean) => {
        if (!(element instanceof HTMLElement)) return
        if (hidden) {
          element.style.display = 'none'
        } else if (element.style.display === 'none') {
          element.style.removeProperty('display')
        }
      }

      table.querySelectorAll('colgroup col').forEach((col) => {
        const key = columnKeyOf(col)
        if (key) setDisplay(col, visibilityMap.get(key) === false)
      })

      table
        .querySelectorAll(
          '.el-table__header-wrapper thead th, .el-table__body-wrapper tbody td, .el-table__footer-wrapper tbody td'
        )
        .forEach((cell) => {
          const key = columnKeyOf(cell)
          if (key) setDisplay(cell, visibilityMap.get(key) === false)
        })

      if (columnReorderEnabled.value) {
        reorderChildren(
          table.querySelector('.el-table__header-wrapper thead tr:last-child'),
          order
        )
        table.querySelectorAll('colgroup').forEach((group) => reorderChildren(group, order))
        table
          .querySelectorAll('.el-table__body-wrapper tbody tr')
          .forEach((row) => reorderChildren(row, order))
        table
          .querySelectorAll('.el-table__footer-wrapper tbody tr')
          .forEach((row) => reorderChildren(row, order))
      }
    } finally {
      applyingNative = false
      if (nativeObserver && table) {
        nativeObserver.takeRecords()
        observeNativeTable(table)
      }
    }
  }

  /** 拖拽结束兜底：即使组件没有回写 model，也重新套用并保存一次 */
  const handleColumnDragEnd = () => {
    if (columns.value.length) return
    persistNativeColumns()
    applyNativeTableConfig()
  }

  /** 监听表格数据/列变化，重新套用配置 */
  const observeNativeTable = (table: HTMLElement) => {
    nativeObserver?.disconnect()
    nativeObserver = new MutationObserver(() => {
      if (applyingNative) return
      if (applyTimer) clearTimeout(applyTimer)
      applyTimer = setTimeout(() => applyNativeTableConfig(), 30)
    })
    nativeObserver.observe(table, { childList: true, subtree: true })
  }

  /**
   * 获取列的显示状态
   * 优先使用 visible 字段，如果不存在则使用 checked 字段
   */
  const getColumnVisibility = (col: ColumnOption): boolean => {
    if (col.visible !== undefined) {
      return col.visible
    }
    return col.checked ?? true
  }

  /**
   * 更新列的显示状态
   * 同时更新 checked 和 visible 字段以保持兼容性
   */
  const updateColumnVisibility = (col: ColumnOption, value: boolean | string | number): void => {
    const boolValue = !!value
    col.checked = boolValue
    col.visible = boolValue
    if (!columns.value.length) {
      persistNativeColumns()
      nextTick(() => applyNativeTableConfig())
    }
  }

  /** 表格大小选项配置 */
  const tableSizeOptions = computed(() => [
    { value: TableSizeEnum.SMALL, label: t('page.compTableHeader.sizeSmall') },
    { value: TableSizeEnum.DEFAULT, label: t('page.compTableHeader.sizeDefault') },
    { value: TableSizeEnum.LARGE, label: t('page.compTableHeader.sizeLarge') }
  ])

  const tableStore = useTableStore()
  const { tableSize, isZebra, isBorder, isHeaderBackground } = storeToRefs(tableStore)

  /** 将表格密度与显示偏好同步到根节点，供原生 ElTable 页面统一响应 */
  const applyTablePreferences = () => {
    const root = document.documentElement
    root.dataset.tableSize = tableSize.value || TableSizeEnum.DEFAULT
    root.dataset.tableZebra = String(isZebra.value)
    root.dataset.tableBorder = String(isBorder.value)
    root.dataset.tableHeaderBg = String(isHeaderBackground.value)
  }

  watch([tableSize, isZebra, isBorder, isHeaderBackground], applyTablePreferences, {
    immediate: true
  })

  /** 解析 layout 属性，转换为数组 */
  const layoutItems = computed(() => {
    return props.layout.split(',').map((item) => item.trim())
  })

  /**
   * 检查组件是否应该显示
   * @param componentName 组件名称
   * @returns 是否显示
   */
  const shouldShow = (componentName: string) => {
    return layoutItems.value.includes(componentName)
  }

  /**
   * 拖拽移动事件处理 - 防止固定列位置改变
   * @param evt move事件对象
   * @returns 是否允许移动
   */
  const checkColumnMove = (event: any) => {
    // 拖拽进入的目标 DOM 元素
    const toElement = event.related as HTMLElement
    // 如果目标位置是 fixed 列，则不允许移动
    if (toElement && toElement.classList.contains('fixed-column')) {
      return false
    }
    return true
  }

  /** 搜索事件处理 */
  const search = () => {
    // 切换搜索栏显示状态
    emit('update:showSearchBar', !props.showSearchBar)
    emit('search')
  }

  /** 刷新事件处理 */
  const refresh = () => {
    isManualRefresh.value = true
    emit('refresh')
  }

  /**
   * 表格大小变化处理
   * @param command 表格大小枚举值
   */
  const handleTableSizeChange = (command: TableSizeEnum) => {
    useTableStore().setTableSize(command)
  }

  /** 是否手动点击刷新 */
  const isManualRefresh = ref(false)

  // 加载结束后复位手动刷新态，否则图标会一直转
  watch(
    () => props.loading,
    (val) => {
      if (!val) isManualRefresh.value = false
    }
  )

  /** 加载中 */
  const isFullScreen = ref(false)

  /** 保存原始的 overflow 样式，用于退出全屏时恢复 */
  const originalOverflow = ref('')

  /**
   * 全屏目标容器：优先当前表头所在的表格卡片（只让表格全屏），
   * 兼容旧布局（art-page-view）与 element-shell 布局（shell-page）
   */
  const resolveFullScreenEl = (): HTMLElement | null =>
    (headerRef.value?.closest('.el-card') as HTMLElement | null) ??
    (document.querySelector(`.${props.fullClass}`) as HTMLElement | null) ??
    (document.querySelector('.art-page-view') as HTMLElement | null) ??
    (document.querySelector('.shell-page') as HTMLElement | null)

  /** 记录进入全屏时的目标元素，退出/卸载时即使表头已被移除也能还原 */
  let fullScreenEl: HTMLElement | null = null

  /**
   * 切换全屏状态
   * 进入全屏时会隐藏页面滚动条，退出时恢复原状态
   */
  const toggleFullScreen = () => {
    const el = fullScreenEl ?? resolveFullScreenEl()
    if (!el) return

    isFullScreen.value = !isFullScreen.value

    if (isFullScreen.value) {
      // 进入全屏：保存原始样式并隐藏滚动条
      fullScreenEl = el
      originalOverflow.value = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      el.classList.add('el-full-screen')
      tableStore.setIsFullScreen(true)
    } else {
      // 退出全屏：恢复原始样式
      document.body.style.overflow = originalOverflow.value
      el.classList.remove('el-full-screen')
      fullScreenEl = null
      tableStore.setIsFullScreen(false)
    }
    // 容器尺寸变化后重算表格最大高度（useTableAutoHeight 监听 resize）
    window.dispatchEvent(new Event('resize'))
  }

  /**
   * ESC键退出全屏的事件处理器
   * 需要保存引用以便在组件卸载时正确移除监听器
   */
  const handleEscapeKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && isFullScreen.value) {
      toggleFullScreen()
    }
  }

  /** 组件挂载时注册全局事件监听器 */
  onMounted(() => {
    document.addEventListener('keydown', handleEscapeKey)
    nextTick(() => initNativeColumns())
  })

  /** 组件卸载时清理资源 */
  onUnmounted(() => {
    // 移除事件监听器
    document.removeEventListener('keydown', handleEscapeKey)
    nativeObserver?.disconnect()
    if (applyTimer) clearTimeout(applyTimer)
    if (initTimer) clearTimeout(initTimer)

    // 如果组件在全屏状态下被卸载，恢复页面滚动状态
    if (isFullScreen.value) {
      document.body.style.overflow = originalOverflow.value
      const el = fullScreenEl ?? resolveFullScreenEl()
      if (el) {
        el.classList.remove('el-full-screen')
      }
      fullScreenEl = null
    }
  })
</script>

<style scoped>
  @reference '@styles/core/tailwind.css';

  .button {
    @apply ml-2 
    size-8 
    flex 
    items-center 
    justify-center 
    cursor-pointer 
    rounded-md 
    bg-g-300/55
    dark:bg-g-300/40
    text-g-700  
    hover:bg-g-300 
    md:ml-0 
    md:mr-3.5;
  }
</style>
