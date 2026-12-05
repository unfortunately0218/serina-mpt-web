<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.orderDialog.remarkTitle')"
    width="440px"
    :close-on-click-modal="false"
    @closed="onClosed"
  >
    <ElForm ref="formRef" :model="form" label-width="90px">
      <ElFormItem :label="$t('page.orderDialog.orderNo')">
        <span class="order-no">{{ orderNo }}</span>
      </ElFormItem>
      <ElFormItem :label="$t('page.common.remark')">
        <ElInput
          v-model="form.remark"
          type="textarea"
          :rows="4"
          :placeholder="$t('page.orderDialog.remarkPlaceholder')"
          maxlength="500"
          show-word-limit
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="submitting" @click="onSubmit">
        {{ $t('page.orderDialog.saveRemark') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElDialog,
    ElForm,
    ElFormItem,
    ElInput,
    ElButton,
    ElMessage,
    type FormInstance
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { remarkOrder } from '@/api/order'

  /**
   * 订单备注弹窗：覆盖式保存备注
   */
  const props = defineProps<{
    visible: boolean
    orderNo?: string
    initialRemark?: string
  }>()

  const emit = defineEmits<{
    (e: 'update:visible', v: boolean): void
    (e: 'success', remark: string): void
  }>()

  const { t } = useI18n()

  const visible = computed({
    get: () => props.visible,
    set: (v) => emit('update:visible', v)
  })

  const formRef = ref<FormInstance>()
  const submitting = ref(false)

  const form = ref({
    remark: props.initialRemark || ''
  })

  watch(
    () => props.visible,
    (v) => {
      if (v) form.value.remark = props.initialRemark || ''
    }
  )

  const onSubmit = async () => {
    if (!props.orderNo) return
    submitting.value = true
    try {
      await remarkOrder(props.orderNo, { remark: form.value.remark })
      ElMessage.success(t('page.orderDialog.remarkSaved'))
      visible.value = false
      emit('success', form.value.remark)
    } finally {
      submitting.value = false
    }
  }

  const onClosed = () => {
    formRef.value?.resetFields()
  }
</script>

<style lang="scss" scoped>
  .order-no {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }
</style>
