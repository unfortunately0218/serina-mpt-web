<!-- 通知组件：站内通知列表，未读不再提醒，支持一键已读 -->
<template>
  <div
    class="art-notification-panel art-card-sm !shadow-xl"
    :class="{ 'is-inline': inline }"
    :style="
      inline
        ? undefined
        : {
            transform: show ? 'scaleY(1)' : 'scaleY(0.9)',
            opacity: show ? 1 : 0
          }
    "
    v-show="inline || visible"
    @click.stop
  >
    <div class="notice-head">
      <span class="notice-title">
        {{ $t('notice.title') }}
        <span v-if="unreadCount" class="notice-count">{{
          unreadCount > 99 ? '99+' : unreadCount
        }}</span>
      </span>
      <span class="notice-read-all" :class="{ disabled: !unreadCount }" @click="handleReadAll">
        {{ $t('notice.readAll') }}
      </span>
    </div>

    <div v-loading="loading" class="notice-body">
      <ul v-if="list.length" class="notice-list">
        <li
          v-for="item in list"
          :key="item.id"
          class="notice-item"
          :class="{ unread: item.readFlag === 0 }"
          @click="openItem(item)"
        >
          <span class="notice-dot" :class="{ hidden: item.readFlag === 1 }"></span>
          <div class="notice-main">
            <div class="notice-item-title">{{ item.title }}</div>
            <div v-if="item.content" class="notice-item-content">{{ item.content }}</div>
            <div class="notice-item-time">{{ formatTime(item.createTime) }}</div>
          </div>
        </li>
      </ul>
      <div v-else-if="!loading" class="notice-empty">
        <ArtSvgIcon icon="system-uicons:inbox" class="text-5xl" />
        <p>{{ $t('notice.empty') }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { useRouter } from 'vue-router'
  import { useNotificationStore } from '@/store/modules/notification'
  import type { NotificationItem } from '@/api/notification'

  defineOptions({ name: 'ArtNotification' })

  const props = defineProps<{
    value: boolean
    /** 作为 ElPopover 内容时使用：不再自行绝对定位与动画 */
    inline?: boolean
  }>()

  const emit = defineEmits<{
    'update:value': [value: boolean]
  }>()

  const router = useRouter()
  const notificationStore = useNotificationStore()
  const { list, loading, unreadCount } = storeToRefs(notificationStore)

  const show = ref(false)
  const visible = ref(false)

  const showNotice = (open: boolean) => {
    if (open) {
      visible.value = true
      setTimeout(() => {
        show.value = true
      }, 5)
    } else {
      show.value = false
      setTimeout(() => {
        visible.value = false
      }, 350)
    }
  }

  const close = () => {
    emit('update:value', false)
  }

  const formatTime = (value?: string | null) => {
    if (!value) return ''
    return value.replace('T', ' ').slice(0, 16)
  }

  const handleReadAll = async () => {
    if (!unreadCount.value) return
    try {
      await notificationStore.markAllRead()
    } catch {
      // 网络失败时保留未读状态，下次轮询重试
    }
  }

  const openItem = async (item: NotificationItem) => {
    try {
      await notificationStore.markRead(item)
    } catch {
      // 标记已读失败不阻断跳转，轮询会重新同步
    }
    close()
    if (item.link) router.push(item.link)
  }

  // immediate：面板由父级 v-if 挂载时 value 已经是 true，不会触发普通 watch，
  // 会导致角标有未读数但列表空白，这里挂载即同步一次
  watch(
    () => props.value,
    (newValue) => {
      showNotice(newValue)
      if (newValue) {
        visible.value = true
        notificationStore.loadList()
        notificationStore.refreshUnreadCount()
      }
    },
    { immediate: true }
  )
</script>

<style scoped lang="scss">
  .art-notification-panel {
    position: absolute;
    top: 100%;
    left: var(--notice-anchor-left, 20px);
    display: flex;
    flex-direction: column;
    width: 360px;
    height: 480px;
    overflow: hidden;
    background: var(--default-box-color);
    border: 1px solid var(--art-card-border);
    border-radius: 12px;
    transition: all 0.3s;
    transform-origin: top;

    @media screen and (width <= 640px) {
      right: 0;
      left: 0;
      width: 100%;
      height: 80vh;
      border-radius: 0;
    }

    /* ElPopover 内容：位置与动画交给 popper，面板保留站点默认卡片外观 */
    &.is-inline {
      position: static;
      width: 100%;
      transition: none;
      transform: none !important;
      opacity: 1 !important;
    }
  }

  .notice-head {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    padding: 14px 16px 10px;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .notice-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 15px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .notice-count {
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    font-size: 11px;
    font-weight: 500;
    line-height: 18px;
    text-align: center;
    color: #fff;
    background: var(--el-color-danger);
    border-radius: 9px;
  }

  .notice-read-all {
    font-size: 12px;
    color: var(--el-color-primary);
    cursor: pointer;
    user-select: none;

    &:hover {
      opacity: 0.8;
    }

    &.disabled {
      color: var(--el-text-color-placeholder);
      cursor: default;
      opacity: 1;
    }
  }

  .notice-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }

  .notice-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .notice-item {
    display: flex;
    gap: 8px;
    padding: 12px 16px;
    cursor: pointer;
    transition: background 0.2s;

    &:hover {
      background: var(--el-fill-color-light);
    }

    &.unread .notice-item-title {
      color: var(--el-text-color-primary);
      font-weight: 600;
    }
  }

  .notice-dot {
    flex: none;
    width: 6px;
    height: 6px;
    margin-top: 7px;
    background: var(--el-color-danger);
    border-radius: 50%;

    &.hidden {
      visibility: hidden;
    }
  }

  .notice-main {
    min-width: 0;
  }

  .notice-item-title {
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    color: var(--el-text-color-regular);
  }

  .notice-item-content {
    margin-top: 2px;
    font-size: 12px;
    line-height: 18px;
    color: var(--el-text-color-secondary);
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .notice-item-time {
    margin-top: 4px;
    font-size: 11px;
    color: var(--el-text-color-placeholder);
  }

  .notice-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: var(--el-text-color-placeholder);

    p {
      margin-top: 10px;
      font-size: 12px;
    }
  }
</style>
