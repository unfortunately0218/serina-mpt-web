<template>
  <ElDialog
    v-model="dialogVisible"
    :title="$t('page.compassStylePicker.title')"
    width="920px"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
  >
    <div class="picker-toolbar">
      <ElInput
        v-model="keyword"
        :placeholder="$t('page.compassStylePicker.keywordPlaceholder')"
        clearable
        style="width: 220px"
        @keyup.enter="onSearch"
      />
      <ElSelect
        v-model="category"
        :placeholder="$t('page.compassStylePicker.categoryPlaceholder')"
        clearable
        filterable
        style="width: 180px"
        @change="onSearch"
      >
        <ElOption v-for="c in categories" :key="c" :label="c" :value="c" />
      </ElSelect>
      <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
      <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
      <ElButton type="primary" plain @click="openBulk">
        {{ $t('page.compassStylePicker.bulkAdd') }}
      </ElButton>
      <span class="spacer"></span>
      <span class="selected-count">
        {{
          $t('page.compassStylePicker.selectedCount', {
            styleCount: selectedMap.size,
            msnCount: selectedMsnCount
          })
        }}
      </span>
    </div>

    <div v-if="bulkVisible" class="bulk-panel">
      <ElInput
        v-model="bulkText"
        type="textarea"
        :rows="3"
        :placeholder="$t('page.compassStylePicker.bulkPlaceholder')"
      />
      <div class="bulk-actions">
        <span class="bulk-tip">{{ $t('page.compassStylePicker.bulkTip') }}</span>
        <ElButton size="small" @click="cancelBulk">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton size="small" type="primary" :loading="bulkLoading" @click="submitBulk">
          {{ $t('page.compassStylePicker.resolveAndAdd') }}
        </ElButton>
      </div>
      <ElAlert
        v-if="bulkUnmatched.length"
        type="warning"
        :closable="false"
        show-icon
        class="bulk-alert"
      >
        <template #title>
          {{ $t('page.compassStylePicker.bulkUnmatched', { count: bulkUnmatched.length }) }}
        </template>
        <div class="unmatched-list">{{ bulkUnmatched.join('、') }}</div>
      </ElAlert>
    </div>

    <div v-if="selectedList.length" class="selected-panel">
      <ElTag
        v-for="s in visibleSelected"
        :key="s.osn"
        closable
        size="small"
        class="selected-tag"
        :title="tagTitle(s)"
        @close="remove(s.osn)"
      >
        {{ tagLabel(s) }}
      </ElTag>
      <ElTag v-if="selectedList.length > MAX_VISIBLE_SELECTED" type="info" size="small">
        +{{ selectedList.length - MAX_VISIBLE_SELECTED }}
      </ElTag>
      <ElButton link type="danger" class="clear-btn" @click="clearAll">
        {{ $t('page.compassStylePicker.clear') }}
      </ElButton>
    </div>

    <ElTable v-loading="loading" :data="rows" border stripe :height="bulkVisible ? 320 : 420">
      <ElTableColumn width="56" align="center">
        <template #header>
          <ElCheckbox
            :model-value="pageAllSelected"
            :indeterminate="pageIndeterminate"
            @change="togglePage"
          />
        </template>
        <template #default="{ row }">
          <ElCheckbox :model-value="selectedMap.has(row.osn)" @change="toggleRow(row)" />
        </template>
      </ElTableColumn>
      <ElTableColumn :label="$t('page.compassStylePicker.styleColumn')" min-width="260">
        <template #default="{ row }">
          <div class="style-cell">
            <CompressedImage v-if="row.imageUrl" :src="row.imageUrl" fit="cover" class="style-thumb" />
            <div v-else class="style-thumb no-img">
              {{ $t('page.compassStylePicker.noImage') }}
            </div>
            <div class="style-meta">
              <div class="style-name" :title="row.styleName">{{ row.styleName || '-' }}</div>
              <div class="style-osn">{{ row.osn }}</div>
            </div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn
        prop="categoryName"
        :label="$t('page.compassStylePicker.categoryColumn')"
        width="150"
        show-overflow-tooltip
      />
      <ElTableColumn
        prop="msnCount"
        :label="$t('page.compassStylePicker.msnCountColumn')"
        width="90"
        align="right"
      />
      <ElTableColumn :label="$t('page.compassStylePicker.lastStatColumn')" width="110">
        <template #default="{ row }">{{ row.lastStatDate || '-' }}</template>
      </ElTableColumn>
    </ElTable>

    <ElPagination
      class="pager"
      background
      layout="total, sizes, prev, pager, next"
      :total="total"
      :current-page="pageNum"
      :page-size="pageSize"
      :page-sizes="[20, 50, 100]"
      @current-change="onPageChange"
      @size-change="onSizeChange"
    />

    <template #footer>
      <div class="footer">
        <span class="footer-tip">
          {{
            $t('page.compassStylePicker.footerTip', {
              styleCount: selectedMap.size,
              msnCount: selectedMsnCount
            })
          }}
        </span>
        <div>
          <ElButton @click="dialogVisible = false">{{ $t('page.common.cancel') }}</ElButton>
          <ElButton type="primary" @click="confirm">{{ $t('page.common.confirm') }}</ElButton>
        </div>
      </div>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElDialog,
    ElButton,
    ElInput,
    ElSelect,
    ElOption,
    ElTable,
    ElTableColumn,
    ElCheckbox,
    ElTag,
    ElPagination,
    ElAlert,
    ElMessage
  } from 'element-plus'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import {
    pageMonitorStyleOptions,
    getMonitorStyleOptionCategories,
    resolveMonitorStyleCodes,
    type MonitorStyleOption
  } from '@/api/compass-monitor'
  import { useI18n } from 'vue-i18n'

  const { t } = useI18n()

  const MAX_VISIBLE_SELECTED = 12

  const props = defineProps<{
    selected?: MonitorStyleOption[]
  }>()

  const emit = defineEmits<{
    (e: 'confirm', styles: MonitorStyleOption[]): void
  }>()

  const dialogVisible = defineModel<boolean>('visible', { default: false })

  const loading = ref(false)
  const rows = ref<MonitorStyleOption[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const keyword = ref('')
  const category = ref<string>()
  const categories = ref<string[]>([])
  const selectedMap = ref<Map<string, MonitorStyleOption>>(new Map())
  const bulkVisible = ref(false)
  const bulkText = ref('')
  const bulkLoading = ref(false)
  const bulkUnmatched = ref<string[]>([])

  const selectedList = computed(() => Array.from(selectedMap.value.values()))
  const selectedMsnCount = computed(() =>
    selectedList.value.reduce((sum, s) => sum + (s.msnCount || 0), 0)
  )
  const visibleSelected = computed(() => selectedList.value.slice(0, MAX_VISIBLE_SELECTED))

  const tagLabel = (s: MonitorStyleOption) => s.displayCodes?.[0] || s.msn || s.osn
  const tagTitle = (s: MonitorStyleOption) => {
    const parts = [s.styleName || s.osn, t('page.compassStylePicker.tagStyleNo', { osn: s.osn })]
    if (s.displayCodes?.length) {
      parts.push(t('page.compassStylePicker.tagMsn', { msn: s.displayCodes.join('、') }))
    } else if (s.msn) {
      parts.push(
        s.msnCount > 1
          ? t('page.compassStylePicker.tagMsnMultiple', { msn: s.msn, count: s.msnCount })
          : t('page.compassStylePicker.tagMsn', { msn: s.msn })
      )
    }
    return parts.join('｜')
  }
  const pageAllSelected = computed(
    () => rows.value.length > 0 && rows.value.every((r) => selectedMap.value.has(r.osn))
  )
  const pageIndeterminate = computed(
    () => !pageAllSelected.value && rows.value.some((r) => selectedMap.value.has(r.osn))
  )

  const setSelected = (map: Map<string, MonitorStyleOption>) => {
    selectedMap.value = map
  }

  const toggleRow = (row: MonitorStyleOption) => {
    const map = new Map(selectedMap.value)
    if (map.has(row.osn)) {
      map.delete(row.osn)
    } else {
      map.set(row.osn, row)
    }
    setSelected(map)
  }

  const togglePage = (val: string | number | boolean) => {
    const checked = Boolean(val)
    const map = new Map(selectedMap.value)
    rows.value.forEach((row) => {
      if (checked) {
        map.set(row.osn, row)
      } else {
        map.delete(row.osn)
      }
    })
    setSelected(map)
  }

  const remove = (osn: string) => {
    const map = new Map(selectedMap.value)
    map.delete(osn)
    setSelected(map)
  }

  const clearAll = () => setSelected(new Map())

  const loadOptions = async () => {
    loading.value = true
    try {
      const res = await pageMonitorStyleOptions({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        keyword: keyword.value.trim() || undefined,
        category: category.value || undefined
      })
      rows.value = res.records || []
      total.value = res.total || 0
    } finally {
      loading.value = false
    }
  }

  const loadCategories = async () => {
    if (categories.value.length) return
    categories.value = await getMonitorStyleOptionCategories()
  }

  const onSearch = () => {
    pageNum.value = 1
    loadOptions()
  }

  const onReset = () => {
    keyword.value = ''
    category.value = undefined
    pageNum.value = 1
    loadOptions()
  }

  const openBulk = () => {
    bulkVisible.value = true
    bulkUnmatched.value = []
  }

  const cancelBulk = () => {
    bulkVisible.value = false
    bulkText.value = ''
    bulkUnmatched.value = []
  }

  const submitBulk = async () => {
    const text = bulkText.value.trim()
    if (!text) {
      ElMessage.warning(t('page.compassStylePicker.pasteRequired'))
      return
    }
    bulkLoading.value = true
    try {
      const res = await resolveMonitorStyleCodes(text)
      const hintsByOsn = new Map<string, string[]>()
      for (const item of res.resolvedCodes || []) {
        if (item.code === item.osn) continue
        const list = hintsByOsn.get(item.osn) ?? []
        if (!list.includes(item.code)) list.push(item.code)
        hintsByOsn.set(item.osn, list)
      }
      const map = new Map(selectedMap.value)
      let added = 0
      let duplicated = 0
      for (const style of res.styles || []) {
        const hints = hintsByOsn.get(style.osn) ?? []
        const existing = map.get(style.osn)
        if (existing) {
          duplicated++
          if (hints.length) {
            const merged = Array.from(new Set([...(existing.displayCodes ?? []), ...hints]))
            map.set(style.osn, { ...existing, displayCodes: merged })
          }
        } else {
          map.set(style.osn, hints.length ? { ...style, displayCodes: hints } : style)
          added++
        }
      }
      setSelected(map)
      bulkUnmatched.value = res.unmatched || []
      if (bulkUnmatched.value.length) {
        bulkText.value = bulkUnmatched.value.join('\n')
      } else {
        bulkText.value = ''
        bulkVisible.value = false
      }
      if (res.styles?.length) {
        const missCount = bulkUnmatched.value.length
        let messageKey = 'bulkAdded'
        if (duplicated && missCount) {
          messageKey = 'bulkAddedDuplicateAndUnmatched'
        } else if (duplicated) {
          messageKey = 'bulkAddedDuplicate'
        } else if (missCount) {
          messageKey = 'bulkAddedUnmatched'
        }
        ElMessage.success(
          t(`page.compassStylePicker.${messageKey}`, { added, duplicated, miss: missCount })
        )
      } else {
        ElMessage.warning(t('page.compassStylePicker.bulkNoMatch'))
      }
    } finally {
      bulkLoading.value = false
    }
  }

  const onPageChange = (p: number) => {
    pageNum.value = p
    loadOptions()
  }

  const onSizeChange = (s: number) => {
    pageSize.value = s
    pageNum.value = 1
    loadOptions()
  }

  const confirm = () => {
    emit('confirm', selectedList.value)
    dialogVisible.value = false
  }

  watch(
    dialogVisible,
    (visible) => {
      if (!visible) return
      pageNum.value = 1
      keyword.value = ''
      category.value = undefined
      bulkVisible.value = false
      bulkText.value = ''
      bulkUnmatched.value = []
      setSelected(new Map((props.selected ?? []).map((s) => [s.osn, s])))
      loadCategories().catch(() => undefined)
      loadOptions()
    },
    { immediate: true }
  )
</script>

<style lang="scss" scoped>
  .picker-toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;

    .spacer {
      flex: 1;
    }

    .selected-count {
      font-size: 13px;
      color: var(--el-color-primary);
      font-weight: 600;
    }
  }

  .selected-panel {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    max-height: 74px;
    overflow-y: auto;
    padding: 6px 8px;
    margin-bottom: 12px;
    background: var(--el-fill-color-lighter);
    border-radius: var(--art-radius-sm);

    .selected-tag {
      max-width: 260px;
      padding: 0 6px;
    }

    :deep(.el-tag__close) {
      margin-left: 2px;
    }

    .clear-btn {
      margin-left: auto;
    }
  }

  .bulk-panel {
    padding: 10px 12px;
    margin-bottom: 12px;
    border: 1px solid var(--el-border-color-light);
    border-radius: var(--art-radius-sm);
    background: var(--el-fill-color-blank);

    .bulk-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 8px;
    }

    .bulk-tip {
      flex: 1;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .bulk-alert {
      margin-top: 8px;
    }

    .unmatched-list {
      margin-top: 4px;
      max-height: 64px;
      overflow-y: auto;
      word-break: break-all;
      font-size: 12px;
    }
  }

  .style-cell {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .style-thumb {
    width: 36px;
    height: 46px;
    flex: none;
    border-radius: var(--art-radius-xs);
  }

  .no-img {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--el-fill-color-light);
    color: var(--el-text-color-secondary);
    font-size: 11px;
  }

  .style-meta {
    min-width: 0;
  }

  .style-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 500;
  }

  .style-osn {
    margin-top: 2px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .pager {
    margin-top: 12px;
    justify-content: flex-end;
  }

  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .footer-tip {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }
</style>
