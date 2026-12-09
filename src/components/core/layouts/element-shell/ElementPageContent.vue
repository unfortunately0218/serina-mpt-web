<template>
  <main class="shell-content" :class="{ 'is-full-page': isFullPage }">
    <div ref="contentRef" class="shell-content__inner" :class="{ 'is-fill': isFillHeight }">
      <RouterView v-slot="{ Component, route: current }">
        <Transition name="shell-fade" mode="out-in" appear>
          <KeepAlive :max="30" :exclude="keepAliveExclude">
            <component
              :is="Component"
              :key="pageKey(current)"
              v-if="current.meta.keepAlive !== false"
              class="shell-page"
            />
          </KeepAlive>
        </Transition>
        <Transition name="shell-fade" mode="out-in" appear>
          <component
            :is="Component"
            :key="pageKey(current)"
            v-if="current.meta.keepAlive === false"
            class="shell-page"
          />
        </Transition>
      </RouterView>
    </div>
    <SiteFooter v-if="!isFullPage" />
  </main>
</template>

<script setup lang="ts">
  import { useRoute } from 'vue-router'
  import { useWorktabStore } from '@/store/modules/worktab'
  import { useSettingStore } from '@/store/modules/setting'
  import SiteFooter from '@/components/core/others/site-footer/index.vue'

  defineOptions({ name: 'ElementPageContent' })

  const route = useRoute()
  const contentRef = ref<HTMLElement>()
  const { keepAliveExclude } = storeToRefs(useWorktabStore())
  const { refresh } = storeToRefs(useSettingStore())
  const isFullPage = computed(() => route.matched.some((item) => item.meta?.isFullPage))
  /** 页面声明 fillHeight 时内容区不滚动，页面自己撑满剩余高度并在内部滚动 */
  const isFillHeight = computed(() => route.matched.some((item) => item.meta?.fillHeight))

  /** 刷新序号：顶栏刷新会切换 settingStore.refresh，这里换 key 让 KeepAlive 缓存的页面真正重建 */
  const reloadSeq = ref(0)
  const pageKey = (current: { fullPath: string }) => `${current.fullPath}#${reloadSeq.value}`

  watch(refresh, () => {
    reloadSeq.value += 1
  })

  /** 页面滚动容器独立于 window，切换路由时手动回到顶部 */
  watch(
    () => route.fullPath,
    () => {
      nextTick(() => {
        if (contentRef.value) contentRef.value.scrollTop = 0
      })
    }
  )
</script>

<style scoped lang="scss">
  .shell-content {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;

    &__inner {
      box-sizing: border-box;
      flex: 1;
      width: 100%;
      min-height: 0;
      padding: 24px 28px;
      overflow: auto;
    }

    &__inner.is-fill {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    &__inner.is-fill :deep(.shell-page) {
      flex: 1;
      min-height: 0;
    }

    &.is-full-page {
      position: fixed;
      inset: 0;
      z-index: 2500;
      background: var(--shell-content);

      .shell-content__inner {
        height: 100%;
        padding: 0;
        overflow: auto;
      }
    }
  }

  .shell-fade-enter-active,
  .shell-fade-leave-active {
    transition:
      opacity 0.16s ease,
      transform 0.16s ease;
  }

  .shell-fade-enter-from {
    opacity: 0;
    transform: translateY(4px);
  }

  .shell-fade-leave-to {
    opacity: 0;
    transform: translateY(-2px);
  }

  @media (width <= 720px) {
    .shell-content__inner {
      padding: 16px 14px;
    }
  }
</style>
