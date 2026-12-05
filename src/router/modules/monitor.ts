import { AppRouteRecord } from '@/types/router'

/**
 * 服务监控（顶级菜单）
 * - service：服务运行监控（健康总览、JVM、线程、HTTP、数据源、Redis 键值对、日志）
 */
export const monitorRoutes: AppRouteRecord = {
  path: '/monitor',
  name: 'Monitor',
  component: '/index/index',
  meta: {
    title: 'menus.monitor.title',
    icon: 'ri:pulse-line',
    roles: ['ROLE_ADMIN']
  },
  children: [
    {
      path: 'service',
      name: 'MonitorService',
      component: '/monitor/service',
      meta: {
        title: 'menus.monitor.service',
        icon: 'ri:heart-pulse-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    }
  ]
}
