<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.systemDialog.assignRolesTitle')"
    width="420px"
    align-center
    @close="handleClose"
  >
    <ElForm label-width="80px">
      <ElFormItem :label="$t('page.systemDialog.user')">
        <span>{{ userData?.username }}</span>
      </ElFormItem>
      <ElFormItem :label="$t('page.systemDialog.role')">
        <ElSelect
          v-model="roleIds"
          multiple
          :placeholder="$t('page.systemDialog.rolePlaceholder')"
          style="width: 100%"
          :loading="loadingDetail"
        >
          <ElOption
            v-for="role in roleOptions"
            :key="role.id"
            :value="role.id"
            :label="
              $t('page.systemDialog.roleOptionLabel', {
                name: role.roleName,
                code: role.roleCode,
                level: role.roleLevel
              })
            "
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="handleClose">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="submitting" @click="handleSubmit">
        {{ $t('page.common.save') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { assignUserRoles, fetchUserDetail } from '@/api/user'
  import { fetchRoleOptions } from '@/api/role'

  type UserPageItem = Api.SystemManage.UserPageItem
  type RoleItem = Api.SystemManage.RoleItem

  interface Props {
    modelValue: boolean
    userData?: UserPageItem
  }

  interface Emits {
    (e: 'update:modelValue', value: boolean): void
    (e: 'success'): void
  }

  const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    userData: undefined
  })

  const emit = defineEmits<Emits>()

  const visible = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value)
  })

  const roleOptions = ref<RoleItem[]>([])
  const roleIds = ref<number[]>([])
  const loadingDetail = ref(false)
  const submitting = ref(false)

  const handleClose = () => {
    visible.value = false
  }

  watch(
    () => props.modelValue,
    async (open) => {
      if (!open || !props.userData) return
      roleIds.value = []
      loadingDetail.value = true
      try {
        const [detail, options] = await Promise.all([
          fetchUserDetail(props.userData.id),
          fetchRoleOptions()
        ])
        roleOptions.value = options
        roleIds.value = detail.roleIds || []
      } finally {
        loadingDetail.value = false
      }
    }
  )

  const handleSubmit = async () => {
    if (!props.userData) return
    submitting.value = true
    try {
      await assignUserRoles(props.userData.id, roleIds.value)
      emit('success')
      handleClose()
    } finally {
      submitting.value = false
    }
  }
</script>
