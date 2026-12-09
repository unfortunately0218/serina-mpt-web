<template>
  <div ref="host" class="code-editor" :style="{ height }" />
</template>

<script setup lang="ts">
  import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { basicSetup } from 'codemirror'
  import { EditorView, placeholder as placeholderExt } from '@codemirror/view'
  import { Compartment, EditorState } from '@codemirror/state'
  import { javascript } from '@codemirror/lang-javascript'

  const props = withDefaults(
    defineProps<{
      modelValue: string
      height?: string
      placeholder?: string
      readonly?: boolean
      disabled?: boolean
    }>(),
    { height: '320px', placeholder: '', readonly: false, disabled: false }
  )

  const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()

  const host = ref<HTMLDivElement>()
  const readonlyComp = new Compartment()
  let view: EditorView | null = null

  const lock = () => props.readonly || props.disabled

  const theme = EditorView.theme({
    '&': { height: '100%', fontSize: '12.5px' },
    '.cm-scroller': {
      fontFamily: "Consolas, Monaco, 'Courier New', monospace",
      lineHeight: '1.65'
    },
    '.cm-gutters': {
      backgroundColor: 'var(--el-fill-color-lighter)',
      color: 'var(--el-text-color-placeholder)',
      border: 'none'
    },
    '.cm-content': { padding: '6px 0' },
    '.cm-activeLine': { backgroundColor: 'rgba(64, 158, 255, 0.06)' },
    '.cm-activeLineGutter': { backgroundColor: 'rgba(64, 158, 255, 0.1)' },
    '&.cm-focused': { outline: 'none' }
  })

  const lockExtension = () =>
    lock() ? [EditorState.readOnly.of(true), EditorView.editable.of(false)] : []

  onMounted(() => {
    view = new EditorView({
      parent: host.value!,
      state: EditorState.create({
        doc: props.modelValue || '',
        extensions: [
          basicSetup,
          javascript(),
          theme,
          EditorView.lineWrapping,
          placeholderExt(props.placeholder),
          readonlyComp.of(lockExtension()),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) emit('update:modelValue', update.state.doc.toString())
          })
        ]
      })
    })
  })

  watch(
    () => props.modelValue,
    (value) => {
      if (!view) return
      const current = view.state.doc.toString()
      if ((value || '') === current) return
      view.dispatch({ changes: { from: 0, to: current.length, insert: value || '' } })
    }
  )

  watch(
    () => [props.readonly, props.disabled],
    () => {
      view?.dispatch({ effects: readonlyComp.reconfigure(lockExtension()) })
    }
  )

  onBeforeUnmount(() => {
    view?.destroy()
    view = null
  })
</script>

<style scoped lang="scss">
  .code-editor {
    width: 100%;
    overflow: hidden;
    border: 1px solid var(--el-border-color);
    border-radius: 6px;
    background: var(--el-bg-color);
    transition: border-color 0.15s;

    &:focus-within {
      border-color: var(--el-color-primary);
    }

    :deep(.cm-editor) {
      height: 100%;
    }

    :deep(.cm-scroller) {
      overflow: auto;
    }
  }
</style>
