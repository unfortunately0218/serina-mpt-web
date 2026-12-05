<template>
  <ElDialog
    v-model="visible"
    :title="
      dialogType === 'add' ? $t('page.systemDialog.addRole') : $t('page.systemDialog.editRole')
    "
    width="420px"
    align-center
    @close="handleClose"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" label-width="90px">
      <ElFormItem :label="$t('page.systemDialog.roleName')" prop="roleName">
        <ElInput
          v-model="form.roleName"
          :placeholder="$t('page.systemDialog.roleNamePlaceholder')"
        />
      </ElFormItem>
      <ElFormItem :label="$t('page.systemDialog.roleCode')" prop="roleCode">
        <ElInput
          v-model="form.roleCode"
          :placeholder="$t('page.systemDialog.roleCodePlaceholder')"
          :disabled="dialogType === 'edit'"
          @blur="formatRoleCode"
        />
      </ElFormItem>
      <ElFormItem :label="$t('page.systemDialog.roleLevel')" prop="roleLevel">
        <ElInputNumber
          v-model="form.roleLevel"
          :min="0"
          :max="9998"
          :step="1"
          step-strictly
          controls-position="right"
          style="width: 180px"
        />
        <span class="form-hint">{{ $t('page.systemDialog.roleLevelHint') }}</span>
      </ElFormItem>
      <ElFormItem :label="$t('page.systemDialog.description')" prop="description">
        <ElInput
          v-model="form.description"
          type="textarea"
          :rows="3"
          :placeholder="$t('page.systemDialog.descriptionPlaceholder')"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="handleClose">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="submitting" @click="handleSubmit">
        {{ $t('page.common.submit') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import { createRole, updateRole } from '@/api/role'
  import { useUserStore } from '@/store/modules/user'
  import type { FormInstance, FormRules } from 'element-plus'

  type RoleItem = Api.SystemManage.RoleItem

  interface Props {
    modelValue: boolean
    dialogType: 'add' | 'edit'
    roleData?: RoleItem
  }

  interface Emits {
    (e: 'update:modelValue', value: boolean): void
    (e: 'success'): void
  }

  const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    dialogType: 'add',
    roleData: undefined
  })

  const emit = defineEmits<Emits>()
  const { t } = useI18n()

  const userStore = useUserStore()
  const currentLevel = computed(() => userStore.info.roleLevel ?? 9999)

  const formRef = ref<FormInstance>()
  const submitting = ref(false)

  const visible = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value)
  })

  const form = reactive({
    roleName: '',
    roleCode: '',
    roleLevel: 10,
    description: ''
  })

  const formatRoleCode = () => {
    const raw = form.roleCode.trim().toUpperCase()
    if (!raw) return
    form.roleCode = raw.startsWith('ROLE_') ? raw : `ROLE_${raw}`
  }

  const rules = computed<FormRules>(() => ({
    roleName: [
      { required: true, message: t('page.systemDialog.roleNameRequired'), trigger: 'blur' },
      { min: 2, max: 30, message: t('page.systemDialog.roleNameLength'), trigger: 'blur' }
    ],
    roleCode: [
      { required: true, message: t('page.systemDialog.roleCodeRequired'), trigger: 'blur' },
      {
        validator: (_rule, value: string, callback) => {
          const raw = (value || '').trim()
          if (!/^[A-Za-z_]+$/.test(raw)) {
            callback(new Error(t('page.systemDialog.roleCodeInvalid')))
            return
          }
          const normalized = raw.toUpperCase().startsWith('ROLE_')
            ? raw.toUpperCase()
            : `ROLE_${raw.toUpperCase()}`
          if (normalized.length > 50) {
            callback(new Error(t('page.systemDialog.roleCodeLength')))
            return
          }
          callback()
        },
        trigger: 'blur'
      }
    ],
    roleLevel: [
      {
        validator: (_rule, value: number | undefined, callback) => {
          if (value === undefined || value === null) {
            callback(new Error(t('page.systemDialog.roleLevelRequired')))
            return
          }
          if (value <= currentLevel.value) {
            callback(new Error(t('page.systemDialog.roleLevelTooHigh')))
            return
          }
          callback()
        },
        trigger: 'change'
      }
    ]
  }))

  const initForm = () => {
    if (props.dialogType === 'edit' && props.roleData) {
      Object.assign(form, {
        roleName: props.roleData.roleName || '',
        roleCode: props.roleData.roleCode || '',
        roleLevel: props.roleData.roleLevel ?? 10,
        description: props.roleData.description || ''
      })
    } else {
      Object.assign(form, {
        roleName: '',
        roleCode: '',
        roleLevel: Math.min(currentLevel.value + 1, 9998),
        description: ''
      })
    }
  }

  watch(
    () => props.modelValue,
    (open) => {
      if (!open) return
      initForm()
      nextTick(() => formRef.value?.clearValidate())
    }
  )

  const handleClose = () => {
    visible.value = false
  }

  const handleSubmit = async () => {
    if (!formRef.value) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return

    submitting.value = true
    try {
      formatRoleCode()
      const body = {
        roleName: form.roleName,
        roleCode: form.roleCode,
        roleLevel: form.roleLevel,
        description: form.description || undefined
      }
      if (props.dialogType === 'add') {
        await createRole(body)
      } else if (props.roleData) {
        await updateRole(props.roleData.id, body)
      }
      emit('success')
      handleClose()
    } finally {
      submitting.value = false
    }
  }
</script>

<style lang="scss" scoped>
  .form-hint {
    margin-left: 10px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
