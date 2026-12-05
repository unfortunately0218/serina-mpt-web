<template>
  <ElPopover
    ref="popoverRef"
    :width="568"
    :offset="8"
    :show-arrow="false"
    placement="bottom-end"
    trigger="click"
    popper-class="shell-fast-enter-popover"
  >
    <template #reference>
      <slot />
    </template>

    <div class="fast-enter">
      <div class="fast-enter__head">
        <div>
          <p class="fast-enter__eyebrow">QUICK ACCESS</p>
          <h3>快速入口</h3>
        </div>
        <span v-if="enabledApplications.length" class="fast-enter__count">
          {{ enabledApplications.length }} 个应用
        </span>
      </div>

      <div v-if="enabledApplications.length" class="fast-enter__apps">
        <button
          v-for="application in enabledApplications"
          :key="application.name"
          type="button"
          class="fast-enter__app"
          @click="openItem(application)"
        >
          <span
            class="fast-enter__app-icon"
            :style="{ color: application.iconColor || 'var(--apple-accent)' }"
          >
            <img
              v-if="isImageIcon(application.icon)"
              :src="resolveAssetUrl(application.icon)"
              alt=""
            />
            <Icon v-else :icon="application.icon || 'ri:apps-2-line'" width="20" />
          </span>
          <span class="fast-enter__app-copy">
            <strong>{{ application.name }}</strong>
            <small>{{ application.description }}</small>
          </span>
        </button>
      </div>

      <div v-else class="fast-enter__empty">暂未配置快速应用</div>

      <div v-if="enabledQuickLinks.length" class="fast-enter__links">
        <p class="fast-enter__links-title">{{ t('page.compLayout.quickLinks') }}</p>
        <button
          v-for="quickLink in enabledQuickLinks"
          :key="quickLink.name"
          type="button"
          class="fast-enter__link"
          @click="openItem(quickLink)"
        >
          <img v-if="isImageIcon(quickLink.icon)" :src="resolveAssetUrl(quickLink.icon)" alt="" />
          <Icon
            v-else
            :icon="quickLink.icon || 'ri:link-m'"
            width="15"
            :style="{ color: quickLink.iconColor || 'var(--apple-accent)' }"
          />
          <span>{{ quickLink.name }}</span>
          <Icon icon="ri:arrow-right-up-line" width="13" class="fast-enter__link-arrow" />
        </button>
      </div>
    </div>
  </ElPopover>
</template>

<script setup lang="ts">
  import { Icon } from '@iconify/vue'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import { useFastEnter } from '@/hooks/core/useFastEnter'
  import { resolveAssetUrl } from '@/utils/asset'
  import type { FastEnterApplication, FastEnterQuickLink } from '@/types/config'

  defineOptions({ name: 'ElementFastEnter' })

  const router = useRouter()
  const { t } = useI18n()
  const popoverRef = ref<{ hide: () => void }>()
  const { enabledApplications, enabledQuickLinks } = useFastEnter()

  const isImageIcon = (icon?: string) =>
    !!icon && (/^(https?:)?\/\//.test(icon) || icon.startsWith('/') || icon.startsWith('data:'))

  const openItem = (item: FastEnterApplication | FastEnterQuickLink) => {
    const target = item.routeName || item.link
    if (!target) return
    if (/^https?:\/\//.test(target)) {
      window.open(target, '_blank', 'noopener,noreferrer')
    } else {
      const resolved = router.resolve({ name: target })
      if (resolved.matched.length) router.push({ name: target })
      else if (item.link) router.push(item.link)
    }
    popoverRef.value?.hide()
  }
</script>

<style scoped lang="scss">
  .fast-enter {
    padding: 18px;

    &__head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 14px;
    }

    &__eyebrow {
      margin: 0 0 4px;
      font-size: 10px;
      font-weight: 600;
      color: var(--el-text-color-placeholder);
      letter-spacing: 0.14em;
    }

    h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 650;
      color: var(--el-text-color-primary);
      letter-spacing: -0.02em;
    }

    &__count {
      padding: 4px 9px;
      font-size: 11px;
      color: var(--el-text-color-secondary);
      background: var(--el-fill-color-light);
      border-radius: 999px;
    }

    &__apps {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }

    &__app {
      display: flex;
      gap: 11px;
      align-items: center;
      min-width: 0;
      padding: 10px;
      text-align: left;
      cursor: pointer;
      background: transparent;
      border: 0;
      border-radius: 12px;
      transition: background 0.16s ease;

      &:hover {
        background: var(--el-fill-color-light);
      }
    }

    &__app-icon {
      display: grid;
      flex-shrink: 0;
      place-items: center;
      width: 38px;
      height: 38px;
      background: var(--el-fill-color-light);
      border-radius: 11px;

      img {
        width: 23px;
        height: 23px;
        object-fit: contain;
        border-radius: 5px;
      }
    }

    &__app-copy {
      display: flex;
      flex-direction: column;
      min-width: 0;

      strong {
        overflow: hidden;
        font-size: 13px;
        font-weight: 600;
        color: var(--el-text-color-primary);
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      small {
        overflow: hidden;
        margin-top: 2px;
        font-size: 11px;
        color: var(--el-text-color-placeholder);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    &__links {
      padding-top: 12px;
      margin-top: 12px;
      border-top: 1px solid var(--el-border-color-lighter);
    }

    &__links-title {
      margin: 0 0 4px 8px;
      font-size: 10px;
      font-weight: 600;
      color: var(--el-text-color-placeholder);
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    &__link {
      display: flex;
      gap: 8px;
      align-items: center;
      width: 100%;
      padding: 7px 8px;
      font-size: 12.5px;
      color: var(--el-text-color-regular);
      cursor: pointer;
      background: transparent;
      border: 0;
      border-radius: 9px;

      &:hover {
        color: var(--apple-accent);
        background: var(--el-fill-color-light);
      }

      img {
        width: 16px;
        height: 16px;
        object-fit: contain;
        border-radius: 3px;
      }
    }

    &__link-arrow {
      margin-left: auto;
      opacity: 0.45;
    }

    &__empty {
      padding: 18px 4px;
      font-size: 12px;
      color: var(--el-text-color-placeholder);
      text-align: center;
    }
  }
</style>

<style lang="scss">
  .shell-fast-enter-popover.el-popover {
    padding: 0;
    background: var(--el-bg-color-overlay);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 16px;
    box-shadow: 0 18px 60px rgb(0 0 0 / 14%);
  }
</style>
