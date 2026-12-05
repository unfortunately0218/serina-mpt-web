<template>
  <ElPopover
    :visible="batchVisible"
    trigger="click"
    placement="bottom-start"
    :width="380"
    :show-arrow="false"
    teleported
  >
    <template #reference>
      <div ref="boxRef" class="batch-search" :class="{ 'is-focused': focused }" @click="focusInput">
        <ElTag
          v-for="tag in visibleTags"
          :key="tag"
          class="batch-search__tag"
          closable
          disable-transitions
          @close="removeTag(tag)"
        >
          {{ tag }}
        </ElTag>
        <ElTag
          v-if="hiddenCount > 0"
          class="batch-search__tag is-more"
          disable-transitions
          @click.stop="openBatch"
        >
          +{{ hiddenCount }}
        </ElTag>
        <input
          ref="inputRef"
          v-model="draft"
          class="batch-search__input"
          :placeholder="modelValue.length ? '' : placeholder"
          @focus="focused = true"
          @blur="onBlur"
          @keydown.enter.prevent="onEnter"
          @keydown.backspace="onBackspace"
        />
      </div>
    </template>

    <div ref="panelRef" class="batch-search-panel">
      <div class="batch-search-panel__title">
        {{ $t('page.batchSearchInput.batchInput', { title }) }}
      </div>
      <ElInput
        ref="textareaRef"
        v-model="batchText"
        type="textarea"
        :rows="7"
        resize="none"
        :placeholder="$t('page.batchSearchInput.separatorPlaceholder')"
        @keydown.ctrl.enter.prevent="applyBatch"
        @keydown.meta.enter.prevent="applyBatch"
      />
      <div class="batch-search-panel__hint">
        {{ $t('page.batchSearchInput.batchHint', { count: parsedCount }) }}
      </div>
      <div class="batch-search-panel__actions">
        <ElButton size="small" @click="batchVisible = false">
          {{ $t('page.common.cancel') }}
        </ElButton>
        <ElButton type="primary" size="small" @click="applyBatch">
          {{ $t('page.batchSearchInput.confirmAndSearch') }}
        </ElButton>
      </div>
    </div>
  </ElPopover>
</template>

<script setup lang="ts">
  import { ElButton, ElInput, ElPopover, ElTag } from 'element-plus'
  import { onClickOutside } from '@vueuse/core'

  const { placeholder = '', title = '' } = defineProps<{
    placeholder?: string
    title?: string
  }>()

  const modelValue = defineModel<string[]>({ required: true })
  const emit = defineEmits<{ search: [] }>()

  const MAX_VISIBLE_TAGS = 1

  const inputRef = ref<HTMLInputElement>()
  const boxRef = ref<HTMLElement>()
  const panelRef = ref<HTMLElement>()
  const textareaRef = ref<InstanceType<typeof ElInput>>()
  const draft = ref('')
  const focused = ref(false)
  const batchVisible = ref(false)
  const batchText = ref('')

  const visibleTags = computed(() => modelValue.value.slice(0, MAX_VISIBLE_TAGS))
  const hiddenCount = computed(() => Math.max(0, modelValue.value.length - MAX_VISIBLE_TAGS))
  const parsedCount = computed(() => parseTokens(batchText.value).length)

  const parseTokens = (text: string) =>
    Array.from(
      new Set(
        text
          .split(/[\s,，;；、]+/)
          .map((token) => token.trim())
          .filter(Boolean)
      )
    )

  const focusInput = () => inputRef.value?.focus()

  const removeTag = (tag: string) => {
    modelValue.value = modelValue.value.filter((item) => item !== tag)
  }

  const commitDraft = () => {
    const tokens = parseTokens(draft.value)
    if (!tokens.length) return
    modelValue.value = Array.from(new Set([...modelValue.value, ...tokens]))
    draft.value = ''
  }

  /** 有内容：加入筛选并立即搜索；无内容：打开批量输入面板 */
  const onEnter = () => {
    if (!parseTokens(draft.value).length) {
      openBatch()
      return
    }
    commitDraft()
    emit('search')
  }

  const onBlur = () => {
    focused.value = false
    commitDraft()
  }

  const onBackspace = () => {
    if (draft.value || !modelValue.value.length) return
    modelValue.value = modelValue.value.slice(0, -1)
  }

  const openBatch = () => {
    batchText.value = modelValue.value.join('\n')
    batchVisible.value = true
    nextTick(() => textareaRef.value?.focus())
  }

  const applyBatch = () => {
    modelValue.value = parseTokens(batchText.value)
    batchVisible.value = false
    nextTick(focusInput)
    emit('search')
  }

  onClickOutside(boxRef, (event) => {
    if (!batchVisible.value) return
    if (panelRef.value?.contains(event.target as Node)) return
    batchVisible.value = false
  })
</script>

<style lang="scss" scoped>
  .batch-search {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    width: 190px;
    height: var(--el-component-size);
    padding: 0 11px;
    box-sizing: border-box;
    overflow: hidden;
    cursor: text;
    background: var(--el-fill-color-blank);
    border: 1px solid var(--el-border-color);
    border-radius: var(--el-border-radius-base);
    transition:
      border-color 0.2s,
      box-shadow 0.2s;

    &:hover {
      border-color: var(--el-border-color-hover);
    }

    &.is-focused {
      border-color: var(--el-color-primary);
      box-shadow: 0 0 0 1px var(--el-color-primary) inset;
    }

    &__tag {
      flex-shrink: 0;
      max-width: 130px;
      height: 22px;
      padding: 0 6px;

      :deep(.el-tag__content) {
        overflow: hidden;
        font-size: 12px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      &.is-more {
        cursor: pointer;
      }
    }

    &__input {
      flex: 1;
      min-width: 30px;
      height: 100%;
      padding: 0;
      font-size: var(--el-font-size-base);
      color: var(--el-text-color-regular);
      outline: none;
      background: transparent;
      border: none;

      &::placeholder {
        color: var(--el-text-color-placeholder);
      }
    }
  }

  .batch-search-panel {
    &__title {
      margin-bottom: 8px;
      font-size: 13px;
      font-weight: 600;
    }

    &__hint {
      margin-top: 6px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
      margin-top: 10px;
    }
  }
</style>
