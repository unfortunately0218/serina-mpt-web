<template>
  <div class="chunk-uploader">
    <ElButton
      :loading="uploading"
      :disabled="disabled"
      :type="buttonType"
      :icon="icon"
      @click="triggerPick"
    >
      {{ buttonText }}
    </ElButton>

    <div v-if="uploading || percent > 0" class="chunk-uploader__status">
      <ElProgress
        class="chunk-uploader__progress"
        :percentage="percent"
        :stroke-width="6"
        :status="percent === 100 ? 'success' : ''"
      />
      <span class="chunk-uploader__phase">{{ phaseText }}</span>
    </div>

    <input
      ref="inputRef"
      type="file"
      class="chunk-uploader__input"
      :accept="accept"
      @change="onChange"
    />
  </div>
</template>

<script setup lang="ts">
  import { ElButton, ElProgress } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    uploadByChunks,
    ChunkAbortedError,
    type ChunkUploadPhase,
    type ChunkUploadResult
  } from '@/utils/chunkUpload'

  /**
   * 通用分片上传组件
   *
   * - 切片同时增量计算整文件 MD5，走 init/chunk/complete，支持秒传 / 断点续传 / 取消 / 进度；
   * - 上传成功后 emit('success', result)，result 含 { key, url, ... }；
   * - bizType 可配置，复用于图片 / zip / excel。
   *
   * 也可通过 ref 调用 upload(file) 以 Promise 形式拿到结果。
   */
  const props = withDefaults(
    defineProps<{
      /** 业务类型：archive/excel、archive/zip、product-image 等 */
      bizType?: string
      /** 文件接受类型，如 ".xlsx,.xls" 或 ".zip" 或 "image/*" */
      accept?: string
      buttonText?: string
      buttonType?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'default'
      icon?: string
      disabled?: boolean
      /** 分片大小（字节），默认 5MB */
      chunkSize?: number
    }>(),
    {
      bizType: '',
      accept: '',
      buttonText: '选择文件上传',
      buttonType: 'primary',
      icon: undefined,
      disabled: false,
      chunkSize: undefined
    }
  )

  const emit = defineEmits<{
    (e: 'progress', percent: number): void
    (e: 'phase', phase: ChunkUploadPhase, percent: number): void
    (e: 'success', result: ChunkUploadResult): void
    (e: 'error', err: Error): void
  }>()

  const { t } = useI18n()
  const inputRef = ref<HTMLInputElement>()
  const uploading = ref(false)
  const percent = ref(0)
  const phase = ref<ChunkUploadPhase>('hashing')
  const phasePercent = ref(0)
  const signal = { aborted: false }

  /** 阶段文案：计算 MD5 → 上传中 → 合并校验 */
  const phaseText = computed(() => {
    if (phase.value === 'hashing') {
      return t('page.common.uploadHashing', { percent: phasePercent.value })
    }
    if (phase.value === 'merging') return t('page.common.uploadMerging')
    return t('page.common.uploadingPercent', { percent: percent.value })
  })

  const triggerPick = () => {
    inputRef.value?.click()
  }

  const onChange = async (e: Event) => {
    const target = e.target as HTMLInputElement
    const file = target.files?.[0]
    if (file) await upload(file)
    // 允许重复选择同一文件
    target.value = ''
  }

  /** 编程式上传：直接传入文件，返回最终结果 Promise */
  const upload = async (file: File): Promise<ChunkUploadResult> => {
    uploading.value = true
    percent.value = 0
    phase.value = 'hashing'
    phasePercent.value = 0
    signal.aborted = false
    try {
      const result = await uploadByChunks(file, {
        bizType: props.bizType || undefined,
        chunkSize: props.chunkSize,
        signal,
        onPhase: (p, hashPercent) => {
          phase.value = p
          phasePercent.value = hashPercent ?? 0
          emit('phase', p, hashPercent ?? 0)
        },
        onProgress: (p) => {
          percent.value = p
          emit('progress', p)
        }
      })
      emit('success', result)
      return result
    } catch (err) {
      const e = err as Error
      if (!(err instanceof ChunkAbortedError)) emit('error', e)
      throw err
    } finally {
      uploading.value = false
    }
  }

  /** 取消上传 */
  const abort = () => {
    signal.aborted = true
  }

  defineExpose({ upload, abort })
</script>

<style lang="scss" scoped>
  .chunk-uploader {
    display: inline-flex;
    align-items: center;
    gap: 12px;

    &__input {
      display: none;
    }

    &__status {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }

    &__progress {
      width: 180px;
    }

    &__phase {
      font-size: 12px;
      color: var(--el-text-color-secondary);
      white-space: nowrap;
    }
  }
</style>
