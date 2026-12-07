import request from '@/utils/http'

/**
 * 站内通知 API
 * 对接 /api/notifications/**
 */

export interface NotificationItem {
  id: number
  username: string
  /** clearance-清仓计划 */
  type: string
  title: string
  content: string
  /** 点击跳转路由 */
  link: string
  bizType: string
  bizId?: number | null
  /** 0-未读 1-已读 */
  readFlag: number
  readTime?: string | null
  createTime?: string | null
}

export interface NotificationQuery {
  pageNum: number
  pageSize: number
}

export function fetchNotifications(params: NotificationQuery) {
  return request.get<Api.Common.PaginatedResponse<NotificationItem>>({
    url: '/api/notifications',
    params
  })
}

export function fetchUnreadNotificationCount() {
  return request.get<number>({
    url: '/api/notifications/unread-count'
  })
}

export function markNotificationRead(id: number) {
  return request.post<boolean>({
    url: `/api/notifications/${id}/read`
  })
}

export function markAllNotificationsRead() {
  return request.post<number>({
    url: '/api/notifications/read-all'
  })
}
