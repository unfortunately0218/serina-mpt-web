<template>
  <ElDialog
    v-model="visible"
    :title="
      dialogType === 'add' ? $t('page.systemDialog.addUser') : $t('page.systemDialog.editUser')
    "
    width="420px"
    align-center
    @close="handleClose"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" label-width="90px">
      <ElFormItem
        v-if="dialogType === 'add'"
        :label="$t('page.systemDialog.username')"
        prop="username"
      >
        <ElInput
          v-model="form.username"
          :placeholder="$t('page.systemDialog.usernamePlaceholder')"
        />
      </ElFormItem>
      <ElFormItem
        v-if="dialogType === 'add'"
        :label="$t('page.systemDialog.password')"
        prop="password"
      >
        <ElInput
          v-model="form.password"
          type="password"
          show-password
          :placeholder="$t('page.systemDialog.passwordPlaceholder')"
        />
      </ElFormItem>
      <ElFormItem :label="$t('page.systemDialog.nickname')" prop="nickname">
        <ElInput
          v-model="form.nickname"
          :placeholder="$t('page.systemDialog.nicknamePlaceholder')"
        />
      </ElFormItem>
      <ElFormItem :label="$t('page.systemDialog.phone')" prop="phone">
        <ElInput
          v-model="form.phone"
          :placeholder="$t('page.systemDialog.phonePlaceholder')"
          maxlength="11"
        />
      </ElFormItem>
      <ElFormItem :label="$t('page.systemDialog.email')" prop="email">
        <ElInput v-model="form.email" :placeholder="$t('page.systemDialog.emailPlaceholder')" />
      </ElFormItem>
      <ElFormItem :label="$t('page.common.enabled')">
        <ElSwitch v-model="form.enabled" />
      </ElFormItem>
      <ElFormItem v-if="dialogType === 'add'" :label="$t('page.systemDialog.role')" prop="roleIds">
        <ElSelect
          v-model="form.roleIds"
          multiple
          :placeholder="$t('page.systemDialog.rolePlaceholder')"
          style="width: 100%"
        >
          <ElOption
            v-for="role in roleOptions"
            :key="role.id"
            :value="role.id"
            :label="
              $t('page.systemDialog.roleOptionLabel', { name: role.roleName, code: role.roleCode })
            "
          />
        </ElSelect>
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
  import { createUser, updateUser } from '@/api/user'
  import { fetchRoleOptions } from '@/api/role'
  import type { FormInstance, FormRules } from 'element-plus'

  type UserPageItem = Api.SystemManage.UserPageItem
  type RoleItem = Api.SystemManage.RoleItem

  interface Props {
    modelValue: boolean
    dialogType: 'add' | 'edit'
    userData?: UserPageItem
  }

  interface Emits {
    (e: 'update:modelValue', value: boolean): void
    (e: 'success'): void
  }

  const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    dialogType: 'add',
    userData: undefined
  })

  const emit = defineEmits<Emits>()
  const { t } = useI18n()

  const formRef = ref<FormInstance>()
  const submitting = ref(false)
  const roleOptions = ref<RoleItem[]>([])

  const visible = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value)
  })

  const form = reactive({
    username: '',
    password: '',
    nickname: '',
    phone: '',
    email: '',
    enabled: true,
    roleIds: [] as number[]
  })

  const rules = computed<FormRules>(() => ({
    username: [
      { required: true, message: t('page.systemDialog.usernameRequired'), trigger: 'blur' },
      { min: 2, max: 30, message: t('page.systemDialog.usernameLength'), trigger: 'blur' }
    ],
    password: [
      { required: true, message: t('page.systemDialog.passwordRequired'), trigger: 'blur' },
      { min: 6, max: 30, message: t('page.systemDialog.passwordLength'), trigger: 'blur' }
    ],
    phone: [
      { pattern: /^1[3-9]\d{9}$/, message: t('page.systemDialog.phoneInvalid'), trigger: 'blur' }
    ],
    email: [{ type: 'email', message: t('page.systemDialog.emailInvalid'), trigger: 'blur' }]
  }))

  const loadRoleOptions = async () => {
    roleOptions.value = await fetchRoleOptions()
  }

  const initForm = () => {
    if (props.dialogType === 'edit' && props.userData) {
      const row = props.userData
      Object.assign(form, {
        username: row.username || '',
        password: '',
        nickname: row.nickname || '',
        phone: row.phone || '',
        email: row.email || '',
        enabled: row.enabled === 1,
        roleIds: []
      })
    } else {
      Object.assign(form, {
        username: '',
        password: '',
        nickname: '',
        phone: '',
        email: '',
        enabled: true,
        roleIds: []
      })
    }
  }

  watch(
    () => props.modelValue,
    async (open) => {
      if (!open) return
      initForm()
      await loadRoleOptions()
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
      const enabled = form.enabled ? 1 : 0
      if (props.dialogType === 'add') {
        await createUser({
          username: form.username,
          password: form.password,
          nickname: form.nickname || undefined,
          phone: form.phone || undefined,
          email: form.email || undefined,
          enabled,
          roleIds: form.roleIds
        })
      } else if (props.userData) {
        await updateUser(props.userData.id, {
          nickname: form.nickname || undefined,
          phone: form.phone || undefined,
          email: form.email || undefined,
          enabled
        })
      }
      emit('success')
      handleClose()
    } finally {
      submitting.value = false
    }
  }
</script>
