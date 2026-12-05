<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.orderDialog.shipTitle')"
    width="440px"
    :close-on-click-modal="false"
    @closed="onClosed"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" label-width="90px">
      <ElFormItem :label="$t('page.orderDialog.orderNo')">
        <span class="order-no">{{ orderNo }}</span>
      </ElFormItem>
      <ElFormItem :label="$t('page.orderDialog.shipCompany')" prop="shipCompany">
        <ElInput
          v-model="form.shipCompany"
          :placeholder="$t('page.orderDialog.shipCompanyPlaceholder')"
          clearable
        />
      </ElFormItem>
      <ElFormItem :label="$t('page.orderDialog.trackingNo')" prop="shipTrackingNo">
        <ElInput
          v-model="form.shipTrackingNo"
          :placeholder="$t('page.orderDialog.trackingNoPlaceholder')"
          clearable
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="submitting" @click="onSubmit">
        {{ $t('page.orderDialog.confirmShip') }}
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
    type FormInstance,
    type FormRules
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { shipOrder } from '@/api/order'

  /**
   * 发货弹窗：物流公司 + 快递单号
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
    shipCompany: '',
    shipTrackingNo: ''
  })

  const rules: FormRules = {
    shipCompany: [
      { required: true, message: t('page.orderDialog.shipCompanyRequired'), trigger: 'blur' }
    ],
    shipTrackingNo: [
      { required: true, message: t('page.orderDialog.trackingNoRequired'), trigger: 'blur' }
    ]
  }

  const onSubmit = async () => {
    await formRef.value?.validate()
    if (!props.orderNo) return
    submitting.value = true
    try {
      await shipOrder(props.orderNo, { ...form.value })
      ElMessage.success(t('page.orderDialog.shipSuccess'))
      visible.value = false
      emit('success')
    } finally {
      submitting.value = false
    }
  }

  const onClosed = () => {
    formRef.value?.resetFields()
    form.value = { shipCompany: '', shipTrackingNo: '' }
  }
</script>

<style lang="scss" scoped>
  .order-no {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }
</style>
