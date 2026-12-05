<!-- Remix Icon 图标选择器（图标数据来自 Iconify，按批加载） -->
<template>
  <ElPopover
    v-model:visible="visible"
    trigger="click"
    placement="bottom-start"
    :width="440"
    popper-class="icon-picker-popover"
    :teleported="true"
    :disabled="disabled"
  >
    <template #reference>
      <button
        type="button"
        class="icon-trigger"
        :disabled="disabled"
        :title="modelValue || t('page.compIconPicker.selectIcon')"
        @click.prevent
      >
        <ArtSvgIcon
          v-if="modelValue"
          :icon="modelValue"
          class="text-xl"
          :style="{ color: color || 'var(--art-gray-700)' }"
        />
        <span v-else class="trigger-placeholder">+</span>
      </button>
    </template>

    <div class="picker">
      <div class="picker-toolbar">
        <ElInput
          v-model="keyword"
          size="small"
          clearable
          :placeholder="t('page.compIconPicker.searchPlaceholder')"
          class="keyword-input"
        />
        <ElSelect v-model="category" size="small" class="category-select">
          <ElOption
            v-for="item in categoryOptions"
            :key="item"
            :label="item === ALL_CATEGORY ? t('page.compIconPicker.all') : item"
            :value="item"
          />
        </ElSelect>
      </div>

      <div class="picker-tip">
        <span>Remix Icon</span>
        <span>{{ t('page.compIconPicker.iconCount', { count: collection.all.length }) }}</span>
      </div>

      <div class="grid-wrap">
        <div v-if="loading" class="grid-empty">{{ t('page.compIconPicker.loading') }}</div>
        <div v-else-if="!filteredNames.length" class="grid-empty">
          {{ t('page.compIconPicker.noMatch') }}
        </div>
        <div v-else class="icon-grid">
          <button
            v-for="name in visibleNames"
            :key="name"
            type="button"
            class="icon-cell"
            :class="{ active: modelValue === `ri:${name}` }"
            :title="name"
            @click="select(name)"
          >
            <ArtSvgIcon :icon="`ri:${name}`" />
          </button>
        </div>
        <div v-if="!loading && filteredNames.length > VISIBLE_LIMIT" class="grid-more">
          {{ t('page.compIconPicker.limitTip', { count: VISIBLE_LIMIT }) }}
        </div>
      </div>

      <div class="picker-footer">
        <span class="current-icon">{{ modelValue || t('page.compIconPicker.notSelected') }}</span>
        <ElButton v-if="modelValue" size="small" text @click="clear">{{
          t('page.compIconPicker.clear')
        }}</ElButton>
      </div>
    </div>
  </ElPopover>
</template>

<script setup lang="ts">
  import { ElButton, ElInput, ElOption, ElPopover, ElSelect } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { useDebounceFn } from '@vueuse/core'
  import {
    ensureRemixIcons,
    loadRemixIconCollection,
    type RemixIconCollection
  } from '@/utils/ui/remix-icons'

  interface Props {
    /** 当前图标（Iconify 名称，如 ri:home-line） */
    modelValue?: string
    /** 图标颜色，仅用于触发按钮预览 */
    color?: string
    /** 禁用后仅展示图标，不可打开选择器 */
    disabled?: boolean
  }

  const { t } = useI18n()

  withDefaults(defineProps<Props>(), {
    modelValue: '',
    color: '',
    disabled: false
  })

  const emit = defineEmits<{
    'update:modelValue': [value: string]
  }>()

  // “全部”分类的内部标识，仅用于筛选，展示文案由 i18n 提供
  const ALL_CATEGORY = '__all__'
  const VISIBLE_LIMIT = 240

  const visible = ref(false)
  const loading = ref(false)
  const keyword = ref('')
  const category = ref(ALL_CATEGORY)
  const collection = ref<RemixIconCollection>({ categories: {}, all: [] })

  const categoryOptions = computed(() => {
    const names = Object.keys(collection.value.categories)
    return names.length ? [ALL_CATEGORY, ...names] : [ALL_CATEGORY]
  })

  const filteredNames = computed(() => {
    const all =
      category.value === ALL_CATEGORY
        ? collection.value.all
        : collection.value.categories[category.value] || []
    const text = keyword.value.trim().toLowerCase()
    if (!text) return all
    return all.filter((name) => name.includes(text))
  })

  const visibleNames = computed(() => filteredNames.value.slice(0, VISIBLE_LIMIT))

  const loadIcons = useDebounceFn(async (names: string[]) => {
    if (!names.length) return
    loading.value = true
    try {
      // 先注册图标数据再渲染网格，避免已挂载的 Icon 组件拿不到数据
      await ensureRemixIcons(names)
    } finally {
      loading.value = false
    }
  }, 200)

  watch(visibleNames, (names) => loadIcons(names))

  const handleShow = async () => {
    if (!collection.value.all.length) {
      loading.value = true
      try {
        collection.value = await loadRemixIconCollection()
      } finally {
        loading.value = false
      }
    }
    loadIcons(visibleNames.value)
  }

  // 用 visible 监听代替 @show，保证通过代码/键盘切换时也能加载图标
  watch(visible, (value) => {
    if (value) handleShow()
  })

  const select = (name: string) => {
    emit('update:modelValue', `ri:${name}`)
    visible.value = false
  }

  const clear = () => {
    emit('update:modelValue', '')
    visible.value = false
  }
</script>

<style lang="scss" scoped>
  .icon-trigger {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    padding: 0;
    color: var(--art-gray-700);
    cursor: pointer;
    background: var(--default-box-color);
    border: 1px solid var(--art-card-border);
    border-radius: var(--art-radius-md);
    transition: border-color 0.2s;

    &:hover {
      border-color: var(--el-color-primary);
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.6;

      &:hover {
        border-color: var(--art-card-border);
      }
    }
  }

  .trigger-placeholder {
    color: var(--el-text-color-secondary);
    font-size: 20px;
    line-height: 1;
  }

  .picker {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .picker-toolbar {
    display: flex;
    gap: 8px;
  }

  .keyword-input {
    flex: 1;
  }

  .category-select {
    width: 130px;
  }

  .picker-tip {
    display: flex;
    justify-content: space-between;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .grid-wrap {
    min-height: 220px;
  }

  .icon-grid {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 4px;
    max-height: 280px;
    overflow-y: auto;
  }

  .icon-cell {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 42px;
    color: var(--art-gray-700);
    cursor: pointer;
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--art-radius-sm);
    transition: all 0.15s;

    &:hover {
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
    }

    &.active {
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
      border-color: var(--el-color-primary);
    }

    :deep(.art-svg-icon) {
      font-size: 20px;
    }
  }

  .grid-empty {
    padding: 60px 0;
    color: var(--el-text-color-secondary);
    font-size: 13px;
    text-align: center;
  }

  .grid-more {
    padding-top: 6px;
    color: var(--el-text-color-secondary);
    font-size: 12px;
    text-align: center;
  }

  .picker-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 6px;
    border-top: 1px solid var(--art-card-border);
  }

  .current-icon {
    overflow: hidden;
    color: var(--el-text-color-secondary);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
