<template>
  <div
    ref="trackRef"
    class="login-verify"
    :class="{ 'is-verified': verified }"
    role="group"
    :aria-label="text"
  >
    <div class="login-verify__fill" :style="{ width: `${progress}%` }" />
    <span class="login-verify__text">{{ verified ? successText : text }}</span>
    <button
      ref="handleRef"
      type="button"
      class="login-verify__handle"
      :class="{ 'is-dragging': dragging }"
      :style="{ transform: `translate3d(${offset}px, 0, 0)` }"
      :aria-label="verified ? successText : text"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="Math.round(progress)"
      role="slider"
      @pointerdown="onPointerDown"
      @keydown.enter.prevent.stop="verifyByKeyboard"
      @keydown.space.prevent.stop="verifyByKeyboard"
      @keyup.enter.stop
    >
      <Icon :icon="verified ? 'ri:check-line' : 'ri:arrow-right-line'" width="17" />
    </button>
  </div>
</template>

<script setup lang="ts">
  import { Icon } from '@iconify/vue'

  defineOptions({ name: 'LoginDragVerify' })

  const props = withDefaults(
    defineProps<{
      modelValue?: boolean
      text?: string
      successText?: string
    }>(),
    {
      modelValue: false,
      text: '按住滑块拖动',
      successText: '验证成功'
    }
  )

  const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

  const trackRef = ref<HTMLDivElement>()
  const handleRef = ref<HTMLButtonElement>()
  const trackWidth = ref(0)
  const offset = ref(0)
  const progress = ref(0)
  const dragging = ref(false)
  const verified = ref(props.modelValue)

  const handleSize = 36
  const padding = 4
  const maxOffset = computed(() => Math.max(trackWidth.value - handleSize - padding * 2, 1))

  let startX = 0
  let startOffset = 0

  const syncWidth = () => {
    if (!trackRef.value) return
    trackWidth.value = trackRef.value.clientWidth
    if (verified.value) offset.value = maxOffset.value
  }

  const setOffset = (value: number) => {
    offset.value = Math.min(Math.max(value, 0), maxOffset.value)
    progress.value = (offset.value / maxOffset.value) * 100
  }

  const finish = () => {
    if (verified.value) return
    verified.value = true
    setOffset(maxOffset.value)
    emit('update:modelValue', true)
    cleanup()
  }

  const reset = () => {
    verified.value = false
    dragging.value = false
    offset.value = 0
    progress.value = 0
    emit('update:modelValue', false)
    cleanup()
  }

  const cleanup = () => {
    dragging.value = false
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerUp)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!dragging.value) return
    setOffset(startOffset + event.clientX - startX)
    if (offset.value >= maxOffset.value - 1) finish()
  }

  const onPointerUp = () => {
    if (!dragging.value) return
    if (!verified.value) reset()
    else cleanup()
  }

  const onPointerDown = (event: PointerEvent) => {
    if (verified.value) return
    event.preventDefault()
    syncWidth()
    dragging.value = true
    startX = event.clientX
    startOffset = offset.value
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
  }

  const verifyByKeyboard = () => finish()

  let resizeObserver: ResizeObserver | null = null

  onMounted(() => {
    syncWidth()
    if (trackRef.value) {
      resizeObserver = new ResizeObserver(syncWidth)
      resizeObserver.observe(trackRef.value)
    }
    if (verified.value) setOffset(maxOffset.value)
  })

  onBeforeUnmount(() => {
    cleanup()
    resizeObserver?.disconnect()
    resizeObserver = null
  })

  watch(
    () => props.modelValue,
    (value) => {
      if (!value && verified.value) reset()
    }
  )

  defineExpose({ reset })
</script>

<style scoped lang="scss">
  .login-verify {
    position: relative;
    height: 44px;
    overflow: hidden;
    background: var(--el-fill-color-light);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 12px;
    user-select: none;

    &__fill {
      position: absolute;
      inset: 0 auto 0 0;
      width: 0;
      background: linear-gradient(90deg, rgb(0 113 227 / 12%), rgb(0 113 227 / 24%));
      transition: width 0.18s ease;
    }

    &__text {
      position: relative;
      z-index: 1;
      display: grid;
      place-items: center;
      height: 100%;
      font-size: 12.5px;
      font-weight: 450;
      color: var(--el-text-color-secondary);
      letter-spacing: 0.01em;
    }

    &__handle {
      position: absolute;
      top: 3px;
      left: 4px;
      z-index: 2;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      color: var(--apple-accent);
      cursor: grab;
      background: var(--el-bg-color);
      border: 1px solid rgb(0 0 0 / 8%);
      border-radius: 9px;
      box-shadow:
        0 1px 3px rgb(0 0 0 / 8%),
        0 3px 10px rgb(0 0 0 / 6%);
      transition:
        transform 0.02s linear,
        box-shadow 0.18s ease;

      &:focus-visible {
        outline: 3px solid rgb(0 113 227 / 28%);
        outline-offset: 2px;
      }

      &.is-dragging {
        cursor: grabbing;
        box-shadow:
          0 2px 8px rgb(0 0 0 / 12%),
          0 8px 22px rgb(0 0 0 / 10%);
      }
    }

    &.is-verified {
      background: rgb(52 199 89 / 9%);
      border-color: rgb(52 199 89 / 20%);

      .login-verify__text {
        color: #248a3d;
      }

      .login-verify__handle {
        color: #34c759;
      }
    }
  }
</style>
