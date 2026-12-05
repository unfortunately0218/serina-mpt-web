<template>
  <template
    v-for="(item, index) in visibleItems"
    :key="`${item.path || item.meta.title}-${level}-${index}`"
  >
    <ElSubMenu v-if="hasChildren(item)" :index="item.path || String(item.meta.title)">
      <template #title>
        <img
          v-if="isImageIcon(item.meta.icon)"
          :src="resolveAssetUrl(String(item.meta.icon))"
          alt=""
          class="shell-menu__icon shell-menu__icon--img"
        />
        <Icon v-else-if="item.meta.icon" :icon="String(item.meta.icon)" class="shell-menu__icon" />
        <span class="shell-menu__label">{{ menuTitle(item) }}</span>
      </template>
      <ElementMenuTree :list="item.children || []" :level="level + 1" />
    </ElSubMenu>

    <ElMenuItem v-else :index="item.path || String(item.meta.title)" @click="onSelect(item)">
      <img
        v-if="isImageIcon(item.meta.icon)"
        :src="resolveAssetUrl(String(item.meta.icon))"
        alt=""
        class="shell-menu__icon shell-menu__icon--img"
      />
      <Icon v-else-if="item.meta.icon" :icon="String(item.meta.icon)" class="shell-menu__icon" />
      <template #title>
        <span class="shell-menu__label">{{ menuTitle(item) }}</span>
      </template>
    </ElMenuItem>
  </template>
</template>

<script setup lang="ts">
  import { Icon } from '@iconify/vue'
  import { useI18n } from 'vue-i18n'
  import type { AppRouteRecord } from '@/types/router'
  import { formatMenuTitle } from '@/utils/router'
  import { handleMenuJump } from '@/utils/navigation'
  import { resolveAssetUrl } from '@/utils/asset'

  defineOptions({ name: 'ElementMenuTree' })

  const props = withDefaults(
    defineProps<{
      list?: AppRouteRecord[]
      level?: number
    }>(),
    {
      list: () => [],
      level: 0
    }
  )

  const { t } = useI18n()

  const visibleItems = computed(() => filterRoutes(props.list))

  const menuTitle = (item: AppRouteRecord) => {
    const raw = String(item.meta.title || '')
    return t(formatMenuTitle(raw))
  }

  /** 后台自定义图标可能是图片地址，Iconify 名称则走 remixicon */
  const isImageIcon = (icon?: unknown) => {
    const value = String(icon || '')
    return value.startsWith('http') || value.startsWith('/') || value.startsWith('data:')
  }

  const isNavigable = (item: AppRouteRecord) =>
    !!(
      !item.meta.isHide &&
      ((item.path && item.path.trim()) || item.meta.link || item.meta.isIframe === true) &&
      (item.component || item.meta.link || item.meta.isIframe === true)
    )

  function filterRoutes(items: AppRouteRecord[]): AppRouteRecord[] {
    return items
      .filter((item) => {
        if (item.meta.isHide) return false
        if (item.children?.length) {
          return filterRoutes(item.children).length > 0 || isNavigable(item)
        }
        return isNavigable(item)
      })
      .map((item) => ({
        ...item,
        children: item.children ? filterRoutes(item.children) : undefined
      }))
  }

  function hasChildren(item: AppRouteRecord): boolean {
    return !!item.children?.length && filterRoutes(item.children).length > 0
  }

  function onSelect(item: AppRouteRecord) {
    if (!item.meta.link || item.meta.isIframe) {
      handleMenuJump(item)
    }
  }
</script>

<style scoped lang="scss">
  .shell-menu__icon {
    width: 18px;
    height: 18px;
    margin-right: 10px;
    color: var(--shell-text-secondary);
  }

  .shell-menu__icon--img {
    object-fit: contain;
    border-radius: 4px;
  }

  .shell-menu__label {
    font-size: 13px;
    font-weight: 450;
    letter-spacing: 0.01em;
  }

  :deep(.el-sub-menu.is-active > .el-sub-menu__title .shell-menu__icon),
  :deep(.el-menu-item.is-active .shell-menu__icon) {
    color: var(--apple-accent);
  }

  :deep(.el-menu-item.is-active) {
    color: var(--apple-accent);
    background: var(--shell-selected);
  }
</style>
