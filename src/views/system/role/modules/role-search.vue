<template>
  <ArtSearchBar
    ref="searchBarRef"
    v-model="formData"
    :items="formItems"
    :rules="rules"
    @reset="handleReset"
    @search="handleSearch"
  >
  </ArtSearchBar>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'

  interface Props {
    modelValue: {
      roleName?: string
      roleCode?: string
    }
  }

  interface Emits {
    (e: 'update:modelValue', value: Props['modelValue']): void
    (e: 'search', params: Props['modelValue']): void
    (e: 'reset'): void
  }

  const props = defineProps<Props>()
  const emit = defineEmits<Emits>()

  const searchBarRef = ref()
  const { t } = useI18n()

  const formData = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
  })

  const rules = {}

  const formItems = computed(() => [
    {
      label: t('page.systemRole.searchRoleName'),
      key: 'roleName',
      type: 'input',
      placeholder: t('page.systemRole.searchRoleNamePlaceholder'),
      clearable: true
    },
    {
      label: t('page.systemRole.searchRoleCode'),
      key: 'roleCode',
      type: 'input',
      placeholder: t('page.systemRole.searchRoleCodePlaceholder'),
      clearable: true
    }
  ])

  const handleReset = () => {
    emit('reset')
  }

  const handleSearch = async (params: Props['modelValue']) => {
    await searchBarRef.value.validate()
    emit('search', params)
  }
</script>
