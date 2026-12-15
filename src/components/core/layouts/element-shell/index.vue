<template>
  <div class="shell-layout" :class="{ 'is-collapsed': isCollapsed, 'is-narrow': isNarrow }">
    <aside class="shell-sidebar">
      <div class="shell-brand" @click="goHome">
        <!-- logo 常为透明 PNG，必须原样渲染，压缩会填白底 -->
        <img v-if="logoSrc" :src="logoSrc" alt="" class="shell-brand__logo" />
        <span v-else class="shell-brand__mark">M</span>
        <span v-show="!isCollapsed" class="shell-brand__title">{{ siteStore.title }}</span>
      </div>

      <ElScrollbar class="shell-menu-scroll">
        <ElMenu
          :default-active="activePath"
          :collapse="isCollapsed"
          :collapse-transition="false"
          unique-opened
          popper-class="shell-menu-popper"
          class="shell-menu"
        >
          <ElementMenuTree :list="menuList" />
        </ElMenu>
      </ElScrollbar>

      <div class="shell-sidebar__footer">
        <ElTooltip :content="isCollapsed ? '展开侧边栏' : '收起侧边栏'" placement="right">
          <ElButton text circle class="shell-collapse" @click="toggleMenu">
            <Icon
              :icon="isCollapsed ? 'ri:arrow-right-s-line' : 'ri:arrow-left-s-line'"
              width="18"
            />
          </ElButton>
        </ElTooltip>
      </div>
    </aside>

    <div v-if="isNarrow && !isCollapsed" class="shell-scrim" @click="toggleMenu" />

    <section class="shell-main">
      <ElementShellHeader />
      <ElementPageContent />
    </section>

    <!-- 保留全局能力：设置、聊天、锁屏、全局搜索等 -->
    <ArtGlobalComponent />
  </div>
</template>

<script setup lang="ts">
  import { Icon } from '@iconify/vue'
  import { useWindowSize } from '@vueuse/core'
  import { useRoute, useRouter } from 'vue-router'
  import { useMenuStore } from '@/store/modules/menu'
  import { useSettingStore } from '@/store/modules/setting'
  import { useSiteStore } from '@/store/modules/site'
  import { useCommon } from '@/hooks/core/useCommon'
  import { resolveAssetUrl } from '@/utils/asset'
  import ElementMenuTree from './ElementMenuTree.vue'
  import ElementShellHeader from './ElementShellHeader.vue'
  import ElementPageContent from './ElementPageContent.vue'
  import ArtGlobalComponent from '@/components/core/layouts/art-global-component/index.vue'
  import defaultLogo from '@imgs/common/logo.png'

  defineOptions({ name: 'ElementShellLayout' })

  const route = useRoute()
  const router = useRouter()
  const settingStore = useSettingStore()
  const siteStore = useSiteStore()
  const menuStore = useMenuStore()
  const { homePath } = useCommon()
  const { width } = useWindowSize()

  const { menuOpen } = storeToRefs(settingStore)
  const { menuList } = storeToRefs(menuStore)

  const isNarrow = computed(() => width.value < 900)
  const isCollapsed = computed(() => !menuOpen.value)
  const activePath = computed(() => String(route.meta.activePath || route.path))
  const logoUrl = computed(() => (siteStore.logoUrl ? resolveAssetUrl(siteStore.logoUrl) : ''))
  const logoSrc = computed(() => logoUrl.value || defaultLogo)

  watch(
    isNarrow,
    (narrow) => {
      if (narrow) settingStore.setMenuOpen(false)
    },
    { immediate: true }
  )

  const toggleMenu = () => {
    if (isNarrow.value) {
      settingStore.setMenuOpen(!menuOpen.value)
      return
    }
    settingStore.setMenuOpen(!menuOpen.value)
  }

  const goHome = () => router.push(homePath.value)
</script>

<style scoped lang="scss">
  .shell-layout {
    display: flex;
    width: 100%;
    height: 100vh;
    overflow: hidden;
    background: var(--shell-content);

    @supports (height: 100dvh) {
      height: 100dvh;
    }
  }

  .shell-sidebar {
    position: relative;
    z-index: 50;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    width: 236px;
    height: 100vh;
    padding: 10px 10px 12px;
    background: var(--shell-sidebar);
    border-right: 1px solid var(--shell-border);
    transition: width 0.22s cubic-bezier(0.4, 0, 0.2, 1);

    @supports (height: 100dvh) {
      height: 100dvh;
    }

    .is-collapsed & {
      width: 72px;
    }

    &__footer {
      display: flex;
      justify-content: flex-end;
      padding-top: 8px;

      .is-collapsed & {
        justify-content: center;
      }
    }
  }

  .shell-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 44px;
    padding: 0 8px;
    cursor: pointer;
    user-select: none;

    &__logo,
    &__mark {
      display: grid;
      flex-shrink: 0;
      place-items: center;
      width: 30px;
      height: 30px;
      font-size: 15px;
      font-weight: 700;
      object-fit: contain;
      border-radius: 9px;
    }

    &__logo {
      background: transparent;
      border-radius: 0;
      box-shadow: none;
    }

    &__mark {
      color: #fff;
      background: linear-gradient(145deg, #0a84ff, #0059d6);
      box-shadow: 0 3px 10px rgb(0 113 227 / 28%);
    }

    &__title {
      overflow: hidden;
      font-size: 14px;
      font-weight: 600;
      color: var(--shell-text);
      text-overflow: ellipsis;
      letter-spacing: -0.01em;
      white-space: nowrap;
    }

    .is-collapsed & {
      justify-content: center;
      padding: 0;
    }
  }

  .shell-menu-scroll {
    flex: 1;
    margin-top: 10px;
    overflow: hidden;
  }

  .shell-menu {
    --el-menu-bg-color: transparent;
    --el-menu-text-color: var(--shell-text-secondary);
    --el-menu-active-color: var(--apple-accent);
    --el-menu-hover-bg-color: var(--shell-hover);
    --el-menu-item-height: 38px;
    --el-menu-sub-item-height: 36px;

    background: transparent;
    border-right: 0;
    width: 100% !important;

    :deep(.el-menu-item),
    :deep(.el-sub-menu__title) {
      height: 38px;
      margin: 2px 4px;
      padding-right: 10px;
      border-radius: 9px;
    }

    /* 收起态：根节点自身同时是 .el-menu--collapse，必须用同级选择器，不能当后代 */
    &.el-menu--collapse {
      width: 100% !important;

      :deep(.el-menu-item),
      :deep(.el-sub-menu__title) {
        justify-content: center;
        width: 100%;
        padding: 0 !important;
        margin: 2px 0;
      }

      :deep(.el-menu-tooltip__trigger) {
        justify-content: center;
        width: 100%;
        padding: 0;
      }

      :deep(.el-menu-item .el-icon),
      :deep(.el-sub-menu__title .el-icon),
      :deep(.shell-menu__icon) {
        flex: 0 0 18px;
        margin: 0;
      }

      /* 收起态：分组弹出时、或组内有当前路由时，一级菜单呈选中态 */
      :deep(.el-sub-menu.is-active > .el-sub-menu__title),
      :deep(.el-sub-menu.is-opened > .el-sub-menu__title) {
        color: var(--apple-accent);
        background: var(--shell-selected);
      }

      :deep(.el-sub-menu.is-active > .el-sub-menu__title .shell-menu__icon),
      :deep(.el-sub-menu.is-opened > .el-sub-menu__title .shell-menu__icon) {
        color: var(--apple-accent);
      }
    }

    :deep(.el-menu-item:hover),
    :deep(.el-sub-menu__title:hover) {
      background: var(--shell-hover);
    }

    :deep(.el-menu-item.is-active) {
      font-weight: 600;
      background: var(--shell-selected);
    }

    :deep(.el-sub-menu .el-menu) {
      background: transparent;
    }
  }

  .shell-collapse {
    color: var(--shell-text-secondary);

    &:hover {
      color: var(--shell-text);
      background: var(--shell-hover);
    }
  }

  .shell-main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    height: 100vh;
    overflow: hidden;
    background: var(--shell-content);

    @supports (height: 100dvh) {
      height: 100dvh;
    }
  }

  .shell-scrim {
    position: fixed;
    inset: 0;
    z-index: 45;
    background: rgb(0 0 0 / 12%);
    backdrop-filter: blur(1px);
  }

  @media (width <= 900px) {
    .shell-sidebar {
      position: fixed;
      top: 0;
      bottom: 0;
      left: 0;
      height: 100dvh;

      .is-collapsed & {
        width: 0;
        padding: 0;
        overflow: hidden;
        border-right: 0;
      }
    }
  }
</style>
