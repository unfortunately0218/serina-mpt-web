import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem
} from '@/api/notification'

/**
 * 站内通知：未读角标只统计未读，已读后不再提醒；轮询间隔 30s。
 */
export const useNotificationStore = defineStore('notificationStore', () => {
  const unreadCount = ref(0)
  const list = ref<NotificationItem[]>([])
  const loading = ref(false)
  let timer: number | undefined

  const refreshUnreadCount = async () => {
    try {
      unreadCount.value = (await fetchUnreadNotificationCount()) || 0
    } catch {
      // 轮询失败保持上次角标，避免页面抖动
    }
  }

  const loadList = async () => {
    loading.value = true
    try {
      const res = await fetchNotifications({ pageNum: 1, pageSize: 20 })
      list.value = res.records || []
    } catch {
      // 拉取失败保留现有列表，避免面板空白
    } finally {
      loading.value = false
    }
  }

  const markRead = async (item: NotificationItem) => {
    if (item.readFlag === 1) return
    await markNotificationRead(item.id)
    item.readFlag = 1
    item.readTime = new Date().toISOString()
    unreadCount.value = Math.max(0, unreadCount.value - 1)
  }

  const markAllRead = async () => {
    if (!unreadCount.value) return
    await markAllNotificationsRead()
    list.value.forEach((item) => {
      item.readFlag = 1
    })
    unreadCount.value = 0
  }

  const startPolling = () => {
    refreshUnreadCount()
    if (timer) return
    timer = window.setInterval(refreshUnreadCount, 30000)
  }

  const stopPolling = () => {
    if (timer) {
      window.clearInterval(timer)
      timer = undefined
    }
  }

  return {
    unreadCount,
    list,
    loading,
    refreshUnreadCount,
    loadList,
    markRead,
    markAllRead,
    startPolling,
    stopPolling
  }
})
