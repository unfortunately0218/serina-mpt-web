import { AppRouteRecord } from '@/types/router'

export const dashboardRoutes: AppRouteRecord = {
  name: 'Dashboard',
  path: '/dashboard',
  component: '/index/index',
  meta: {
    title: 'menus.dashboard.title',
    icon: 'ri:home-4-line'
  },
  children: [
    {
      path: 'console',
      name: 'Console',
      component: '/dashboard/console',
      meta: {
        title: 'menus.dashboard.console',
        icon: 'ri:dashboard-3-line',
        keepAlive: true,
        fixedTab: false
      }
    },
    {
      path: 'vip-board',
      name: 'VipBoard',
      component: '/dashboard/vip-board',
      meta: {
        title: 'menus.dashboard.vipBoard',
        icon: 'ri:line-chart-line',
        keepAlive: true,
        fillHeight: true
      }
    },
    {
      path: 'inventory',
      name: 'DashboardInventory',
      component: '/dashboard/inventory',
      meta: {
        title: 'menus.dashboard.inventory',
        icon: 'ri:bar-chart-box-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    }
  ]
}
