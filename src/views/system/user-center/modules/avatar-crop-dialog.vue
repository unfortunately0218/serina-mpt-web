<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.systemUserCenter.avatarTitle')"
    width="560px"
    :close-on-click-modal="false"
    @closed="onClosed"
  >
    <div class="avatar-crop">
      <div class="avatar-crop__main">
        <div v-if="!imageSrc" class="avatar-crop__empty" @click="triggerPick">
          <ArtSvgIcon icon="ri:image-add-line" class="text-4xl" />
          <span>{{ $t('page.systemUserCenter.avatarPickHint') }}</span>
        </div>
        <div v-else class="avatar-crop__stage">
          <img ref="imgRef" :src="imageSrc" alt="avatar" />
        </div>
      </div>

      <div class="avatar-crop__side">
        <div class="avatar-crop__preview">
          <img v-if="previewSrc" :src="previewSrc" alt="preview" />
          <ArtSvgIcon v-else icon="ri:user-3-line" class="text-3xl" />
        </div>
        <ElButton size="small" @click="triggerPick">
          {{ $t('page.systemUserCenter.avatarSelectImage') }}
        </ElButton>
      </div>
    </div>

    <template #footer>
      <div class="avatar-crop__footer">
        <ElButton v-if="hasAvatar" size="small" type="danger" plain @click="onRemove">
          {{ $t('page.systemUserCenter.avatarRemove') }}
        </ElButton>
        <div class="flex-1"></div>
        <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="uploading" :disabled="!imageSrc" @click="onConfirm">
          {{ $t('page.common.confirm') }}
        </ElButton>
      </div>
    </template>

    <input
      ref="fileRef"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      class="hidden"
      @change="onPick"
    />
  </ElDialog>
</template>

<script setup lang="ts">
  import Cropper from 'cropperjs'
  import 'cropperjs/dist/cropper.css'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { uploadAvatar, removeAvatar } from '@/api/profile'

  const props = defineProps<{
    modelValue: boolean
    hasAvatar?: boolean
  }>()

  const emit = defineEmits<{
    (e: 'update:modelValue', v: boolean): void
    (e: 'success', url: string): void
  }>()

  const { t } = useI18n()

  const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v)
  })

  const imgRef = ref<HTMLImageElement>()
  const fileRef = ref<HTMLInputElement>()
  const imageSrc = ref('')
  const previewSrc = ref('')
  const uploading = ref(false)
  let cropper: Cropper | null = null

  const initCropper = () => {
    if (!imgRef.value) return
    cropper = new Cropper(imgRef.value, {
      aspectRatio: 1,
      viewMode: 1,
      autoCropArea: 1,
      movable: true,
      zoomable: true,
      zoomOnWheel: true,
      cropBoxMovable: true,
      cropBoxResizable: false,
      guides: false,
      center: false,
      highlight: false,
      background: false,
      toggleDragModeOnDblclick: false,
      ready() {
        updatePreview()
      },
      cropmove() {
        updatePreview()
      }
    })
  }

  const updatePreview = () => {
    if (!cropper) return
    const canvas = cropper.getCroppedCanvas({ width: 120, height: 120 })
    if (canvas) previewSrc.value = canvas.toDataURL('image/jpeg', 0.9)
  }

  const triggerPick = () => fileRef.value?.click()

  const onPick = (e: Event) => {
    const input = e.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) {
      ElMessage.warning(t('page.systemUserCenter.avatarTypeInvalid'))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      ElMessage.warning(t('page.systemUserCenter.avatarTooLarge'))
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      imageSrc.value = reader.result as string
      cropper?.destroy()
      cropper = null
      nextTick(() => initCropper())
    }
    reader.readAsDataURL(file)
  }

  const onConfirm = async () => {
    if (!cropper) return
    uploading.value = true
    try {
      const canvas = cropper.getCroppedCanvas({
        width: 256,
        height: 256,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
      })
      if (!canvas) {
        ElMessage.error(t('page.systemUserCenter.avatarCropFailed'))
        return
      }
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.92)
      )
      if (!blob) {
        ElMessage.error(t('page.systemUserCenter.avatarExportFailed'))
        return
      }
      const res = await uploadAvatar(blob)
      ElMessage.success(t('page.systemUserCenter.avatarUpdated'))
      emit('success', res.url)
      visible.value = false
    } finally {
      uploading.value = false
    }
  }

  const onRemove = async () => {
    await ElMessageBox.confirm(
      t('page.systemUserCenter.avatarRemoveConfirm'),
      t('page.systemUserCenter.avatarRemoveTitle'),
      {
        type: 'warning',
        confirmButtonText: t('page.systemUserCenter.remove'),
        cancelButtonText: t('page.common.cancel')
      }
    )
    await removeAvatar()
    ElMessage.success(t('page.systemUserCenter.avatarRemoved'))
    emit('success', '')
    visible.value = false
  }

  const onClosed = () => {
    cropper?.destroy()
    cropper = null
    imageSrc.value = ''
    previewSrc.value = ''
  }
</script>

<style lang="scss" scoped>
  .avatar-crop {
    display: flex;
    gap: 16px;

    &__main {
      flex: 1;
    }

    &__empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      height: 320px;
      color: var(--el-text-color-secondary);
      background: var(--el-fill-color-light);
      border: 1px dashed var(--el-border-color);
      border-radius: var(--art-radius-md);
      cursor: pointer;
    }

    &__stage {
      height: 320px;

      img {
        display: block;
        max-width: 100%;
      }
    }

    &__side {
      width: 120px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    &__preview {
      width: 96px;
      height: 96px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      color: var(--el-text-color-secondary);
      background: var(--el-fill-color-light);
      border-radius: 50%;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    &__footer {
      display: flex;
      align-items: center;
    }
  }
</style>
