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
      username?: string
      phone?: string
      enabled?: number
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

  /**
   * 表单数据双向绑定
   */
  const formData = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
  })

  const rules = {}

  // 启用状态选项
  const enabledOptions = computed(() => [
    { label: t('page.common.enabled'), value: 1 },
    { label: t('page.common.disabled'), value: 0 }
  ])

  // 表单配置
  const formItems = computed(() => [
    {
      label: t('page.systemUser.searchUsername'),
      key: 'username',
      type: 'input',
      placeholder: t('page.systemUser.searchUsernamePlaceholder'),
      clearable: true
    },
    {
      label: t('page.systemUser.searchPhone'),
      key: 'phone',
      type: 'input',
      props: {
        placeholder: t('page.systemUser.searchPhonePlaceholder'),
        maxlength: '11',
        clearable: true
      }
    },
    {
      label: t('page.systemUser.searchStatus'),
      key: 'enabled',
      type: 'select',
      props: {
        placeholder: t('page.systemUser.searchStatusPlaceholder'),
        options: enabledOptions.value,
        clearable: true
      }
    }
  ])

  function handleReset() {
    emit('reset')
  }

  async function handleSearch(params: Props['modelValue']) {
    await searchBarRef.value.validate()
    emit('search', params)
  }
</script>
