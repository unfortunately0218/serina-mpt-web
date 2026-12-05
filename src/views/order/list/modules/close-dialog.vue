<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.orderDialog.closeTitle')"
    width="440px"
    :close-on-click-modal="false"
    @closed="onClosed"
  >
    <ElAlert type="warning" :closable="false" :title="$t('page.orderDialog.closeWarning')" />
    <ElForm ref="formRef" :model="form" :rules="rules" label-width="90px" class="mt-12">
      <ElFormItem :label="$t('page.orderDialog.orderNo')">
        <span class="order-no">{{ orderNo }}</span>
      </ElFormItem>
      <ElFormItem :label="$t('page.orderDialog.closeReason')" prop="closeReason">
        <ElInput
          v-model="form.closeReason"
          type="textarea"
          :rows="3"
          :placeholder="$t('page.orderDialog.closeReasonPlaceholder')"
          maxlength="200"
          show-word-limit
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="danger" :loading="submitting" @click="onSubmit">
        {{ $t('page.orderDialog.confirmClose') }}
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
    ElAlert,
    ElMessage,
    type FormInstance,
    type FormRules
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { closeOrder } from '@/api/order'

  /**
   * 关闭订单弹窗：关闭原因必填
   */
  const props = defineProps<{
    visible: boolean
    orderNo?: string
  }>()

  const emit = defineEmits<{
    (e: 'update:visible', v: boolean): void
    (e: 'success'): void
  }>()

  const { t } = useI18n()

  const visible = computed({
    get: () => props.visible,
    set: (v) => emit('update:visible', v)
  })

  const formRef = ref<FormInstance>()
  const submitting = ref(false)

  const form = ref({
    closeReason: ''
  })

  const rules: FormRules = {
    closeReason: [
      { required: true, message: t('page.orderDialog.closeReasonPlaceholder'), trigger: 'blur' }
    ]
  }

  const onSubmit = async () => {
    await formRef.value?.validate()
    if (!props.orderNo) return
    submitting.value = true
    try {
      await closeOrder(props.orderNo, { ...form.value })
      ElMessage.success(t('page.orderDialog.closed'))
      visible.value = false
      emit('success')
    } finally {
      submitting.value = false
    }
  }

  const onClosed = () => {
    formRef.value?.resetFields()
    form.value = { closeReason: '' }
  }
</script>

<style lang="scss" scoped>
  .mt-12 {
    margin-top: 12px;
  }

  .order-no {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }
</style>
