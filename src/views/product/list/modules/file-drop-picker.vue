<template>
  <div
    class="file-drop-picker"
    :class="{ 'is-disabled': disabled, 'is-selected': !!file, 'is-dragover': dragover }"
    @click="pick"
    @dragenter.prevent="onDragEnter"
    @dragover.prevent="onDragOver"
    @dragleave.prevent="onDragLeave"
    @drop.prevent="onDrop"
  >
    <ElIcon class="file-drop-picker__icon">
      <Document v-if="file" />
      <UploadFilled v-else />
    </ElIcon>

    <template v-if="file">
      <div class="file-drop-picker__name" :title="file.name">{{ file.name }}</div>
      <div class="file-drop-picker__meta">
        <span>{{ sizeText }}</span>
        <span class="file-drop-picker__reselect">{{ reselectText }}</span>
      </div>
    </template>
    <template v-else>
      <div class="file-drop-picker__hint">{{ hint }}</div>
      <div v-if="tip" class="file-drop-picker__tip">{{ tip }}</div>
    </template>

    <input
      ref="inputRef"
      type="file"
      class="file-drop-picker__input"
      :accept="accept"
      @change="onChange"
    />
  </div>
</template>

<script setup lang="ts">
  import { ElIcon, ElMessage } from 'element-plus'
  import { Document, UploadFilled } from '@element-plus/icons-vue'

  /**
   * 文件选择器：支持点击选择与拖拽投放，选中后就地展示文件名与大小
   */
  const props = withDefaults(
    defineProps<{
      accept: string
      hint: string
      tip?: string
      disabled?: boolean
      reselectText?: string
      /** 已选文件（仅用于展示，由父组件持有） */
      file?: { name: string; size: number } | null
    }>(),
    {
      tip: '',
      disabled: false,
      reselectText: '',
      file: null
    }
  )

  const emit = defineEmits<{
    (e: 'pick', file: File): void
  }>()

  const inputRef = ref<HTMLInputElement>()
  const dragover = ref(false)

  const allowed = computed(() =>
    props.accept
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  )

  const sizeText = computed(() => {
    const size = props.file?.size || 0
    if (!size) return '-'
    if (size < 1024) return `${size} B`
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
    return `${(size / 1024 / 1024).toFixed(2)} MB`
  })

  const matched = (name: string) => {
    const lower = name.toLowerCase()
    return allowed.value.some((rule) => lower.endsWith(rule))
  }

  const accept0 = (f: File) => {
    if (!matched(f.name)) {
      ElMessage.warning(`仅支持 ${props.accept} 格式文件`)
      return
    }
    emit('pick', f)
  }

  const pick = () => {
    if (props.disabled) return
    inputRef.value?.click()
  }

  const onChange = (e: Event) => {
    const target = e.target as HTMLInputElement
    const f = target.files?.[0]
    if (f) accept0(f)
    target.value = ''
  }

  const onDragEnter = () => {
    if (!props.disabled) dragover.value = true
  }
  const onDragOver = () => {
    if (!props.disabled) dragover.value = true
  }
  const onDragLeave = () => {
    dragover.value = false
  }
  const onDrop = (e: DragEvent) => {
    dragover.value = false
    if (props.disabled) return
    const f = e.dataTransfer?.files?.[0]
    if (f) accept0(f)
  }
</script>

<style lang="scss" scoped>
  .file-drop-picker {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 22px 16px;
    border: 1px dashed var(--el-border-color);
    border-radius: var(--art-radius-sm);
    background: var(--el-fill-color-blank);
    cursor: pointer;
    transition: all 0.2s;

    &:hover,
    &.is-dragover {
      border-color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
    }

    &.is-selected {
      border-style: solid;
      border-color: var(--el-color-primary-light-5);
      background: var(--el-color-primary-light-9);
    }

    &.is-disabled {
      cursor: not-allowed;
      opacity: 0.7;
    }

    &__icon {
      font-size: 40px;
      color: var(--el-text-color-placeholder);
      margin-bottom: 4px;
    }

    &.is-selected &__icon {
      color: var(--el-color-primary);
    }

    &__hint {
      color: var(--el-text-color-regular);
      font-size: 14px;
    }

    &__tip {
      font-size: 12px;
      color: var(--el-text-color-secondary);
      text-align: center;
    }

    &__name {
      max-width: 100%;
      font-size: 14px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &__meta {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__reselect {
      color: var(--el-color-primary);
    }

    &__input {
      display: none;
    }
  }
</style>
