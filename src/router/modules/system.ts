import { AppRouteRecord } from '@/types/router'

export const systemRoutes: AppRouteRecord = {
  path: '/system',
  name: 'System',
  component: '/index/index',
  meta: {
    title: 'menus.system.title',
    icon: 'ri:user-3-line',
    roles: ['ROLE_ADMIN']
  },
  children: [
    {
      path: 'user',
      name: 'User',
      component: '/system/user',
      meta: {
        title: 'menus.system.user',
        icon: 'ri:user-settings-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'role',
      name: 'Role',
      component: '/system/role',
      meta: {
        title: 'menus.system.role',
        icon: 'ri:shield-check-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'config',
      name: 'SystemConfig',
      component: '/system/config',
      meta: {
        title: 'menus.system.config',
        icon: 'ri:settings-3-line',
        keepAlive: true,
        fillHeight: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'operation-log',
      name: 'OperationLog',
      component: '/system/operation-log',
      meta: {
        title: 'menus.system.operationLog',
        icon: 'ri:history-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    }
  ]
}

/**
 * 个人中心（独立隐藏路由）
 *
 * 不挂在「系统管理」目录下，避免子账号没有系统权限时整个目录被过滤而无法访问。
 * alwaysAccessible 让任意已登录用户都能进入；isHide 使其不出现在侧边栏。
 */
export const userCenterRoutes: AppRouteRecord = {
  path: '/user-center',
  name: 'UserCenter',
  component: '/system/user-center',
  meta: {
    title: 'menus.system.userCenter',
    isHide: true,
    isHideTab: true,
    keepAlive: true,
    alwaysAccessible: true
  }
}
