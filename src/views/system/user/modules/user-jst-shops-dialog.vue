<!-- 用户聚水潭店铺管理：可绑定多个店铺，用户仅维护一个名称 -->
<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.systemUser.jstShopManageTitle')"
    width="680px"
    align-center
    destroy-on-close
    :close-on-click-modal="false"
  >
    <ElForm label-width="96px">
      <ElFormItem :label="$t('page.systemDialog.username')">
        <span>{{ userData?.username }}</span>
      </ElFormItem>
      <ElFormItem :label="$t('page.systemUser.jstShopBind')">
        <ElSelect
          v-model="selectedKeys"
          multiple
          filterable
          clearable
          class="w-full"
          :loading="loading"
          :placeholder="$t('page.systemUser.jstShopSelectPlaceholder')"
        >
          <ElOption
            v-for="opt in optionList"
            :key="opt.shopKey"
            :label="opt.label"
            :value="opt.shopKey"
          >
            <div class="option-row">
              <span>{{ opt.label }}</span>
              <span class="option-key">{{ opt.shopCode || opt.platformSite }}</span>
            </div>
          </ElOption>
        </ElSelect>
      </ElFormItem>
      <ElFormItem :label="$t('page.systemUser.jstShopName')">
        <ElInput
          v-model="bindingName"
          maxlength="128"
          clearable
          class="w-full"
          :placeholder="$t('page.systemUser.jstShopNamePlaceholder')"
        />
      </ElFormItem>
    </ElForm>

    <div class="shop-tip">{{ $t('page.systemUser.jstShopTip') }}</div>

    <div v-if="selectedShops.length" class="shop-list">
      <div v-for="item in selectedShops" :key="item.shopKey" class="shop-row">
        <div class="shop-meta">
          <span class="shop-name" :title="item.label">{{ item.label }}</span>
          <span class="shop-sub">{{ item.shopCode || item.platformSite }}</span>
        </div>
        <ElButton link type="danger" @click="removeShop(item.shopKey)">
          {{ $t('page.common.delete') }}
        </ElButton>
      </div>
    </div>
    <div v-else class="shop-empty">{{ $t('page.systemUser.jstShopEmptySelected') }}</div>

    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="submitting" :disabled="loading" @click="handleSubmit">
        {{ $t('page.common.save') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElButton, ElDialog, ElForm, ElFormItem, ElInput, ElOption, ElSelect } from 'element-plus'
  import {
    fetchJstShopOptions,
    fetchUserJstShops,
    saveUserJstShops,
    type JstShopOption
  } from '@/api/user'

  type UserPageItem = Api.SystemManage.UserPageItem

  interface Props {
    modelValue: boolean
    userData?: UserPageItem
  }

  interface Emits {
    (e: 'update:modelValue', value: boolean): void
    (e: 'success'): void
  }

  interface SelectedShop {
    shopKey: string
    label: string
    platformSite: string
    shopCode: string
    shopName: string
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

  const loading = ref(false)
  const submitting = ref(false)
  const optionList = ref<JstShopOption[]>([])
  const selectedShops = ref<SelectedShop[]>([])
  const bindingName = ref('')

  const optionMap = computed(() => {
    const map: Record<string, JstShopOption> = {}
    optionList.value.forEach((opt) => {
      map[opt.shopKey] = opt
    })
    return map
  })

  const selectedKeys = computed({
    get: () => selectedShops.value.map((item) => item.shopKey),
    set: (keys: string[]) => {
      selectedShops.value = keys.map((key) => {
        const existing = selectedShops.value.find((item) => item.shopKey === key)
        if (existing) return existing
        const opt = optionMap.value[key]
        return {
          shopKey: key,
          label: opt?.label || key,
          platformSite: opt?.platformSite || '',
          shopCode: opt?.shopCode || '',
          shopName: opt?.shopName || ''
        }
      })
    }
  })

  const removeShop = (shopKey: string) => {
    selectedShops.value = selectedShops.value.filter((item) => item.shopKey !== shopKey)
  }

  const load = async () => {
    if (!props.userData) return
    loading.value = true
    try {
      const [options, binding] = await Promise.all([
        fetchJstShopOptions(),
        fetchUserJstShops(props.userData.id)
      ])
      const bound = binding?.shops || []
      bindingName.value = binding?.name || ''
      const merged: JstShopOption[] = [...(options || [])]
      const known = new Set(merged.map((item) => item.shopKey))
      bound.forEach((shop) => {
        if (known.has(shop.shopKey)) return
        const display = shop.shopName || shop.platformSite || shop.shopKey
        const label = shop.platformSite
          ? `${shop.shopName || display}（${shop.platformSite}）`
          : display
        merged.push({
          shopKey: shop.shopKey,
          platformSite: shop.platformSite || '',
          shopCode: shop.shopCode || '',
          shopName: shop.shopName || '',
          defaultName: display,
          label,
          kind: 'jst'
        })
        known.add(shop.shopKey)
      })
      optionList.value = merged
      selectedShops.value = bound.map((shop) => {
        const opt = merged.find((item) => item.shopKey === shop.shopKey)
        return {
          shopKey: shop.shopKey,
          label: opt?.label || shop.shopName || shop.platformSite || shop.shopKey,
          platformSite: shop.platformSite || opt?.platformSite || '',
          shopCode: shop.shopCode || opt?.shopCode || '',
          shopName: shop.shopName || opt?.shopName || ''
        }
      })
    } catch {
      optionList.value = []
      selectedShops.value = []
      bindingName.value = ''
    } finally {
      loading.value = false
    }
  }

  watch(
    () => props.modelValue,
    (open) => {
      if (!open || !props.userData) return
      selectedShops.value = []
      bindingName.value = ''
      load()
    }
  )

  const handleSubmit = async () => {
    if (!props.userData) return
    submitting.value = true
    try {
      await saveUserJstShops(props.userData.id, {
        name: bindingName.value.trim(),
        shops: selectedShops.value.map((item) => ({ shopKey: item.shopKey }))
      })
      emit('success')
      visible.value = false
    } catch {
      // 拦截器已提示
    } finally {
      submitting.value = false
    }
  }
</script>

<style lang="scss" scoped>
  .shop-tip {
    margin: -4px 0 10px 96px;
    font-size: 12px;
    line-height: 18px;
    color: var(--el-text-color-secondary);
  }

  .shop-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 320px;
    margin-left: 96px;
    padding-right: 4px;
    overflow-y: auto;
  }

  .shop-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 6px;
  }

  .shop-meta {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .shop-name,
  .shop-sub {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .shop-name {
    font-size: 13px;
    color: var(--el-text-color-primary);
  }

  .shop-sub {
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }

  .shop-empty {
    margin-left: 96px;
    padding: 12px;
    font-size: 12px;
    text-align: center;
    color: var(--el-text-color-secondary);
    border: 1px dashed var(--el-border-color);
    border-radius: 6px;
  }

  .option-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .option-key {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
