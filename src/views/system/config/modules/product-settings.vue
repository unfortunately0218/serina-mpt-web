<!-- 商品设置 -->
<template>
  <div v-loading="loading">
    <ElAlert
      class="tip"
      type="info"
      :closable="false"
      show-icon
      :title="$t('page.cfgProduct.tip')"
    />

    <ElForm
      :model="form"
      label-width="140px"
      class="cfg-form"
      :disabled="!canWrite"
      @submit.prevent
    >
      <ElFormItem :label="$t('page.cfgProduct.defaultBrand')">
        <ElSelect
          v-model="form['product.default-brand-sn']"
          filterable
          clearable
          :placeholder="$t('page.cfgProduct.selectBrandPlaceholder')"
        >
          <ElOption
            v-for="brand in brands"
            :key="brand.brandSn"
            :label="`${brand.brandSn} · ${brand.brandName}`"
            :value="brand.brandSn"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="canWrite">
        <ElButton type="primary" :loading="saving" @click="save">
          {{ $t('page.cfgProduct.saveConfig') }}
        </ElButton>
      </ElFormItem>
    </ElForm>
  </div>
</template>

<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElForm,
    ElFormItem,
    ElMessage,
    ElOption,
    ElSelect
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { batchUpdateConfig, fetchConfigList, updateConfig } from '@/api/config'
  import { fetchProductBrands, type ProductBrand } from '@/api/product'

  defineOptions({ name: 'ProductSettings' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const CONFIG_KEY = 'product.default-brand-sn'

  const loading = ref(false)
  const saving = ref(false)
  const brands = ref<ProductBrand[]>([])
  const form = ref<Record<string, string>>({})
  const original = ref<Record<string, string>>({})

  const load = async () => {
    loading.value = true
    try {
      const [list, brandList] = await Promise.all([fetchConfigList(), fetchProductBrands()])
      brands.value = brandList
      const current = list.find((item) => item.configKey === CONFIG_KEY)?.configValue ?? ''
      form.value = { [CONFIG_KEY]: current }
      original.value = { [CONFIG_KEY]: current }
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const save = async () => {
    saving.value = true
    try {
      const updates: { configKey: string; configValue: string }[] = []
      for (const [key, value] of Object.entries(form.value)) {
        if (value === (original.value[key] ?? '')) continue
        updates.push({ configKey: key, configValue: value })
      }
      if (updates.length === 0) {
        ElMessage.info(t('page.cfgProduct.noChanges'))
        return
      }
      if (updates.length === 1) await updateConfig(updates[0])
      else await batchUpdateConfig(updates)
      ElMessage.success(t('page.cfgProduct.saved'))
      await load()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .tip {
    max-width: 760px;
    margin-bottom: 16px;
  }

  .cfg-form {
    max-width: 640px;
  }
</style>
