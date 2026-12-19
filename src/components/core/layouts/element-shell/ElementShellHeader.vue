<template>
  <header class="shell-header" :class="{ 'has-tabs': showWorkTab && tabs.length }">
    <div class="shell-header__row">
      <div class="shell-header__leading">
        <ElTooltip :content="$t('topBar.menu')" placement="bottom">
          <ElButton text circle class="shell-icon-btn" @click="toggleMenu">
            <Icon icon="ri:menu-2-fill" width="19" />
          </ElButton>
        </ElTooltip>

        <ElTooltip
          v-if="shouldShowRefreshButton"
          :content="$t('topBar.refresh')"
          placement="bottom"
        >
          <ElButton text circle class="shell-icon-btn mobile-hide" @click="refresh">
            <Icon icon="ri:refresh-line" width="18" />
          </ElButton>
        </ElTooltip>

        <ElementFastEnter v-if="shouldShowFastEnter && width >= fastEnterMinWidth">
          <ElButton
            text
            circle
            class="shell-icon-btn"
            :title="$t('topBar.fastEnter')"
            :aria-label="$t('topBar.fastEnter')"
          >
            <Icon icon="ri:function-line" width="18" />
          </ElButton>
        </ElementFastEnter>

        <ElBreadcrumb separator="/" class="shell-breadcrumb">
          <ElBreadcrumbItem v-for="(item, index) in breadcrumbs" :key="index">
            {{ item }}
          </ElBreadcrumbItem>
        </ElBreadcrumb>
      </div>

      <div class="shell-header__trailing">
        <ElTooltip
          v-if="shouldShowGlobalSearch"
          :content="`${$t('topBar.search.title')}  Ctrl K`"
          placement="bottom"
        >
          <ElButton text circle class="shell-icon-btn" @click="openSearch">
            <Icon icon="ri:search-line" width="18" />
          </ElButton>
        </ElTooltip>

        <span class="notice-button-wrap">
          <ElTooltip :content="$t('notice.title')" placement="bottom">
            <ElButton
              ref="noticeButtonRef"
              text
              circle
              class="shell-icon-btn notice-button"
              :aria-label="$t('notice.title')"
              @click.stop="toggleNotice"
            >
              <Icon icon="ri:notification-2-line" width="18" />
            </ElButton>
          </ElTooltip>
          <span v-if="unreadCount" class="notice-badge">
            {{ unreadCount > 99 ? '99+' : unreadCount }}
          </span>
          <!-- 面板左上角对齐铃铛左下角：按按钮实时坐标定位，避免虚拟锚点漂移 -->
          <Teleport to="body">
            <div
              v-if="showNotice"
              class="shell-notice-panel"
              :style="noticePanelStyle"
              @click.stop
            >
              <ArtNotification v-model:value="showNotice" inline />
            </div>
          </Teleport>
        </span>

        <ElTooltip :content="isFullscreen ? '退出全屏' : '全屏'" placement="bottom">
          <ElButton text circle class="shell-icon-btn mobile-hide" @click="toggleFullscreen">
            <Icon
              :icon="isFullscreen ? 'ri:fullscreen-exit-line' : 'ri:fullscreen-line'"
              width="18"
            />
          </ElButton>
        </ElTooltip>

        <ElDropdown
          v-if="shouldShowLanguage"
          trigger="click"
          class="mobile-hide"
          @command="changeLanguage"
        >
          <ElButton text circle class="shell-icon-btn">
            <Icon icon="ri:translate-2" width="18" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem
                v-for="item in languageOptions"
                :key="item.value"
                :command="item.value"
                :class="{ 'is-current': language === item.value }"
              >
                {{ item.label }}
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>

        <ElTooltip :content="isDark ? '浅色外观' : '深色外观'" placement="bottom">
          <ElButton text circle class="shell-icon-btn mobile-hide" @click="themeAnimation">
            <Icon :icon="isDark ? 'ri:sun-fill' : 'ri:moon-line'" width="18" />
          </ElButton>
        </ElTooltip>

        <ElTooltip v-if="shouldShowChat" :content="$t('topBar.chat')" placement="bottom">
          <button
            class="shell-icon-btn shell-ai"
            type="button"
            :aria-label="$t('topBar.chat')"
            @click="openChat"
          >
            <img :src="aiAvatar" alt="" />
          </button>
        </ElTooltip>

        <ElDropdown
          trigger="click"
          class="mobile-more"
          @command="onMoreCommand"
          popper-class="shell-more-menu"
        >
          <ElButton text circle class="shell-icon-btn" aria-label="更多">
            <Icon icon="ri:more-2-fill" width="20" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem v-if="shouldShowRefreshButton" command="refresh">
                刷新页面
              </ElDropdownItem>
              <ElDropdownItem command="theme">
                {{ isDark ? '浅色外观' : '深色外观' }}
              </ElDropdownItem>
              <ElDropdownItem divided command="lang-zh">简体中文</ElDropdownItem>
              <ElDropdownItem command="lang-en">English</ElDropdownItem>
              <ElDropdownItem divided command="fullscreen">
                {{ isFullscreen ? '退出全屏' : '全屏' }}
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>

        <ElDropdown trigger="click" @command="onUserCommand">
          <button class="shell-user" type="button">
            <CompressedImg v-if="avatar" :src="avatar" alt="" class="shell-user__avatar" />
            <span v-else class="shell-user__avatar shell-user__avatar--text">
              {{ displayName.slice(0, 1).toUpperCase() }}
            </span>
            <span class="shell-user__name">{{ displayName }}</span>
            <Icon icon="ri:arrow-down-s-line" width="14" class="shell-user__caret" />
          </button>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem command="profile">个人中心</ElDropdownItem>
              <ElDropdownItem command="lock">锁定屏幕</ElDropdownItem>
              <ElDropdownItem divided command="logout">退出登录</ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
      </div>
    </div>

    <div v-if="showWorkTab && tabs.length" ref="tabsRef" class="shell-tabs" role="tablist">
      <button
        v-for="tab in tabs"
        :key="tab.path"
        type="button"
        role="tab"
        class="shell-tab"
        :class="{
          'is-active': String(tab.path) === activeTab,
          'is-fixed': tab.fixedTab
        }"
        :aria-selected="String(tab.path) === activeTab"
        @click="goTab(tab.path)"
      >
        <span class="shell-tab__label">
          <Icon v-if="tab.icon" :icon="tab.icon" width="15" class="shell-tab__icon" />
          <span>{{ tabLabel(tab) }}</span>
        </span>
        <span
          v-if="!tab.fixedTab"
          class="shell-tab__close"
          role="button"
          tabindex="0"
          :aria-label="$t('common.close')"
          @click.stop="removeTab(tab.path)"
          @keydown.enter.stop="removeTab(tab.path)"
        >
          <Icon icon="ri:close-line" width="13" />
        </span>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
  import { Icon } from '@iconify/vue'
  import { useFullscreen, useWindowSize } from '@vueuse/core'
  import { useI18n } from 'vue-i18n'
  import { useDraggable } from 'vue-draggable-plus'
  import { ElMessageBox } from 'element-plus'
  import { useRoute, useRouter } from 'vue-router'
  import { useSettingStore } from '@/store/modules/setting'
  import { useUserStore } from '@/store/modules/user'
  import { useWorktabStore } from '@/store/modules/worktab'
  import { useNotificationStore } from '@/store/modules/notification'
  import { fetchLogout } from '@/api/auth'
  import { useCommon } from '@/hooks/core/useCommon'
  import { useHeaderBar } from '@/hooks/core/useHeaderBar'
  import { mittBus } from '@/utils/sys'
  import { themeAnimation } from '@/utils/ui/animation'
  import { resolveAssetUrl } from '@/utils/asset'
  import { formatMenuTitle } from '@/utils/router'
  import aiAvatar from '@/assets/images/avatar/ai-avatar.png'
  import ElementFastEnter from './ElementFastEnter.vue'
  import type { LanguageEnum } from '@/enums/appEnum'
  import CompressedImg from '@/components/business/compressed-img.vue'

  defineOptions({ name: 'ElementShellHeader' })

  const route = useRoute()
  const router = useRouter()
  const { t, locale } = useI18n()
  const settingStore = useSettingStore()
  const userStore = useUserStore()
  const worktabStore = useWorktabStore()
  const notificationStore = useNotificationStore()
  const { unreadCount } = storeToRefs(notificationStore)

  const { menuOpen, isDark, showWorkTab } = storeToRefs(settingStore)
  const { language, getUserInfo } = storeToRefs(userStore)
  const { opened: tabs, current } = storeToRefs(worktabStore)
  const { width } = useWindowSize()
  const { refresh } = useCommon()
  const {
    shouldShowRefreshButton,
    shouldShowFastEnter,
    shouldShowGlobalSearch,
    shouldShowChat,
    shouldShowLanguage,
    fastEnterMinWidth
  } = useHeaderBar()

  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()

  const languageOptions: Array<{ value: LanguageEnum; label: string }> = [
    { value: 'zh' as LanguageEnum, label: '简体中文' },
    { value: 'en' as LanguageEnum, label: 'English' }
  ]

  const displayName = computed(
    () => getUserInfo.value?.userName || getUserInfo.value?.email || 'Account'
  )
  const avatar = computed(() =>
    getUserInfo.value?.avatar ? resolveAssetUrl(getUserInfo.value.avatar) : ''
  )

  const breadcrumbs = computed(() => {
    const items = route.matched
      .filter((item) => item.meta?.title && !item.meta?.isHide)
      .map((item) => t(formatMenuTitle(String(item.meta.title))))
    return items.length ? items : [t('route.home')]
  })

  const tabsRef = ref<HTMLElement>()
  const activeTab = computed(() => String(current.value.path || route.path))

  /** 固定标签始终排在前面，拖拽时不可拖动，也不能被插到它们前面 */
  const fixedTabCount = () => tabs.value.filter((tab) => tab.fixedTab).length

  const onTabMove = (event: { related?: HTMLElement | null }) => {
    const container = tabsRef.value
    const fixedCount = fixedTabCount()
    if (!container || !fixedCount || !event.related) return true
    const relatedIndex = Array.prototype.indexOf.call(container.children, event.related)
    return relatedIndex >= fixedCount
  }

  const onTabUpdate = (event: { oldIndex?: number; newIndex?: number }) => {
    const { oldIndex, newIndex } = event
    if (typeof oldIndex !== 'number' || typeof newIndex !== 'number') return
    const from = oldIndex
    const to = Math.max(newIndex, fixedTabCount())
    if (from !== to) worktabStore.moveTab(from, to)
  }

  const { start: startTabsDrag } = useDraggable(tabsRef, {
    immediate: false,
    animation: 150,
    draggable: '.shell-tab:not(.is-fixed)',
    filter: '.is-fixed',
    preventOnFilter: false,
    ghostClass: 'is-tab-dragging',
    chosenClass: 'is-tab-chosen',
    onUpdate: onTabUpdate,
    onMove: onTabMove
  })

  let dragAttachedEl: HTMLElement | null = null
  const syncTabsDrag = () => {
    const el = tabsRef.value
    if (!el || dragAttachedEl === el) return
    dragAttachedEl = el
    startTabsDrag(el)
  }

  /** 标签过多时保持当前标签完整可见，避免圆角胶囊被滚动容器裁掉 */
  const ensureActiveVisible = () => {
    nextTick(() => {
      const el = tabsRef.value?.querySelector<HTMLElement>('.shell-tab.is-active')
      el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
  }

  watch([activeTab, () => tabs.value.length], ensureActiveVisible, { immediate: true })

  watch([tabsRef, showWorkTab, () => tabs.value.length], () => nextTick(syncTabsDrag), {
    flush: 'post'
  })

  const tabLabel = (tab: { title?: string; customTitle?: string; path?: string }) => {
    // 页面写入的自定义标题（如“商品详情 · XA3405027”）已是成品文案，不再走 i18n
    // 标签页对象上还没有时回落到按 path 暂存的标题，避免“有时候跳不出来”
    const custom = String(tab.customTitle || worktabStore.getCustomTitle(tab.path || '')).trim()
    if (custom) return custom
    const raw = String(tab.title || '')
    return raw ? t(formatMenuTitle(raw)) : ''
  }

  const toggleMenu = () => {
    settingStore.setMenuOpen(!menuOpen.value)
  }

  const changeLanguage = (lang: LanguageEnum) => {
    locale.value = lang
    userStore.setLanguage(lang)
  }

  // 移动端「更多」：把刷新、主题、语言、全屏收进一个菜单，保持顶栏宽松
  const onMoreCommand = (command: string) => {
    if (command === 'refresh') refresh()
    else if (command === 'theme')
      themeAnimation({ clientX: innerWidth / 2, clientY: innerHeight / 2 })
    else if (command === 'fullscreen') toggleFullscreen()
    else if (command === 'lang-zh') changeLanguage('zh' as LanguageEnum)
    else if (command === 'lang-en') changeLanguage('en' as LanguageEnum)
  }

  const goTab = (path: string) => {
    if (path && path !== route.path) router.push(path)
  }

  const removeTab = (path: string) => {
    worktabStore.removeTab(String(path))
  }

  const openSearch = () => mittBus.emit('openSearchDialog')
  const openChat = () => {
    localStorage.setItem('ai.chat.opened', '1')
    mittBus.emit('openChat')
  }

  const showNotice = ref(false)
  const noticeWidth = computed(() => Math.max(260, Math.min(360, width.value - 24)))
  const noticeButtonRef = ref<{ $el?: HTMLElement }>()
  const noticePanelStyle = ref<Record<string, string>>({})

  /** 面板左上角贴住铃铛左下角；右边界不足时收窄面板而不是左移 */
  const updateNoticePosition = () => {
    const button = noticeButtonRef.value?.$el
    if (!button) return
    const rect = button.getBoundingClientRect()
    const left = Math.max(8, Math.round(rect.left))
    const available = window.innerWidth - left - 8
    const panelWidth = Math.max(240, Math.min(noticeWidth.value, available))
    noticePanelStyle.value = {
      left: `${left}px`,
      top: `${rect.bottom + 6}px`,
      width: `${panelWidth}px`
    }
  }

  const toggleNotice = () => {
    if (!showNotice.value) {
      updateNoticePosition()
      requestAnimationFrame(updateNoticePosition)
    }
    showNotice.value = !showNotice.value
  }

  const closeNotice = (event: MouseEvent) => {
    if (!showNotice.value) return
    const target = event.target as HTMLElement
    if (target.closest('.notice-button') || target.closest('.shell-notice-panel')) return
    showNotice.value = false
  }

  onMounted(() => {
    notificationStore.startPolling()
    window.addEventListener('resize', updateNoticePosition)
    document.addEventListener('click', closeNotice)
    nextTick(syncTabsDrag)
  })

  onUnmounted(() => {
    notificationStore.stopPolling()
    window.removeEventListener('resize', updateNoticePosition)
    document.removeEventListener('click', closeNotice)
  })

  const onUserCommand = async (command: string) => {
    if (command === 'profile') {
      router.push('/user-center')
      return
    }
    if (command === 'lock') {
      mittBus.emit('openLockScreen')
      return
    }
    if (command === 'logout') {
      try {
        await ElMessageBox.confirm(t('common.logOutTips'), t('common.tips'), {
          confirmButtonText: t('common.confirm'),
          cancelButtonText: t('common.cancel'),
          customClass: 'login-out-dialog'
        })
      } catch {
        return
      }
      try {
        await fetchLogout()
      } catch {
        // 后端登出失败仍清空本地登录态
      }
      userStore.logOut()
    }
  }
</script>

<style scoped lang="scss">
  .shell-header {
    position: sticky;
    top: 0;
    z-index: 40;
    background: color-mix(in srgb, var(--shell-surface) 82%, transparent);
    border-bottom: 1px solid var(--shell-border);
    backdrop-filter: saturate(180%) blur(20px);

    &__row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 52px;
      padding: 0 18px 0 12px;
    }

    &__leading,
    &__trailing {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;

      /* Element Plus 默认给相邻按钮加 12px 左外边距，会把图标间距撑得参差不齐 */
      :deep(.el-button + .el-button) {
        margin-left: 0;
      }

      :deep(.el-dropdown) {
        display: inline-flex;
        align-items: center;
      }
    }
  }

  .shell-icon-btn {
    display: inline-grid;
    flex: 0 0 32px;
    place-items: center;
    width: 32px;
    height: 32px;
    min-height: 32px;
    padding: 0;
    margin: 0;
    color: var(--shell-text-secondary);
    border: 0;
    border-radius: 9px;

    &:hover {
      color: var(--shell-text);
      background: var(--shell-hover);
    }
  }

  .notice-button-wrap {
    position: relative;
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
  }

  .shell-notice-panel {
    position: fixed;
    z-index: 3000;
    max-height: calc(100vh - 96px);
  }

  .notice-badge {
    position: absolute;
    top: -6px;
    right: -4px;
    min-width: 15px;
    height: 15px;
    padding: 0 3px;
    font-size: 10px;
    font-weight: 600;
    line-height: 15px;
    text-align: center;
    color: #fff;
    background: var(--el-color-danger);
    border-radius: 8px;
    box-shadow: 0 0 0 2px var(--shell-surface);
    pointer-events: none;
  }

  .shell-breadcrumb {
    margin-left: 14px;
    font-size: 13px;

    :deep(.el-breadcrumb__inner) {
      color: var(--shell-text-secondary);
      font-weight: 450;
    }

    :deep(.el-breadcrumb__item:last-child .el-breadcrumb__inner) {
      color: var(--shell-text);
      font-weight: 600;
    }
  }

  .shell-ai {
    cursor: pointer;

    img {
      width: 20px;
      height: 20px;
      object-fit: contain;
    }
  }

  .shell-user {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 34px;
    padding: 0 8px 0 4px;
    margin-left: 4px;
    color: var(--shell-text);
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: 999px;
    transition: background 0.18s ease;

    &:hover {
      background: var(--shell-hover);
    }

    &__avatar {
      width: 26px;
      height: 26px;
      object-fit: cover;
      border-radius: 50%;
      box-shadow: 0 0 0 1px var(--shell-border);

      &--text {
        display: grid;
        place-items: center;
        font-size: 12px;
        font-weight: 600;
        color: #fff;
        background: linear-gradient(145deg, #0a84ff, #0060df);
      }
    }

    &__name {
      max-width: 110px;
      overflow: hidden;
      font-size: 13px;
      font-weight: 500;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &__caret {
      color: var(--shell-text-secondary);
    }
  }

  .shell-tabs {
    display: flex;
    gap: 4px;
    align-items: center;
    height: 40px;
    padding: 0 12px;
    overflow-x: auto;
    overflow-y: hidden;
    background: var(--shell-surface);
    border-top: 1px solid var(--shell-border);
    scroll-padding: 0 12px;
    scrollbar-width: none;
    scroll-behavior: smooth;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  .shell-tab {
    display: inline-flex;
    flex: 0 0 auto;
    gap: 6px;
    align-items: center;
    height: 32px;
    padding: 0 12px;
    color: var(--shell-text-secondary);
    font-size: 13px;
    white-space: nowrap;
    cursor: pointer;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 8px;
    transition:
      color 0.14s ease,
      background 0.14s ease,
      border-color 0.14s ease;

    &:hover {
      color: var(--shell-text);
      background: var(--shell-hover);
    }

    &.is-active {
      color: var(--shell-text);
      font-weight: 500;
      background: var(--default-box-color);
      border-color: var(--art-card-border);
    }

    &.is-tab-dragging {
      opacity: 0.45;
    }

    &__label {
      display: inline-flex;
      gap: 5px;
      align-items: center;
      line-height: 1;
    }

    &__icon {
      flex-shrink: 0;
      color: var(--shell-text-secondary);
    }

    &.is-active &__icon {
      color: var(--apple-accent);
    }

    &__close {
      display: grid;
      place-items: center;
      width: 17px;
      height: 17px;
      color: var(--shell-text-secondary);
      border-radius: 5px;

      &:hover {
        color: var(--shell-text);
        background: var(--shell-hover);
      }
    }
  }

  @media (width <= 720px) {
    .shell-user__name,
    .shell-breadcrumb {
      display: none;
    }
  }

  /* 需要压过 .shell-header__trailing :deep(.el-dropdown) 的 display，否则 PC 端也显示「更多」 */
  .shell-header__trailing .mobile-more {
    display: none;
  }

  /* 移动端：次要操作收进「更多」，保留 40px 触控目标，而不是硬压间距 */
  @media (width <= 640px) {
    .mobile-hide {
      display: none !important;
    }

    .shell-header__trailing .mobile-more {
      display: inline-flex;
      align-items: center;
    }

    .shell-header {
      padding-top: env(safe-area-inset-top);

      &__row {
        height: 54px;
        padding: 0 12px 0 6px;
      }

      &__leading,
      &__trailing {
        gap: 2px;
      }
    }

    .shell-icon-btn {
      flex-basis: 40px;
      width: 40px;
      height: 40px;
      min-height: 40px;
      border-radius: 12px;
    }

    .shell-user {
      gap: 0;
      padding: 0 0 0 4px;
      margin-left: 0;
    }

    .shell-user__caret {
      display: none;
    }

    .shell-user__avatar {
      width: 30px;
      height: 30px;
    }

    .shell-tabs {
      height: 44px;
      padding: 0 10px;
      gap: 6px;
    }

    .shell-tab {
      height: 34px;
      padding: 0 11px;
    }
  }
</style>
