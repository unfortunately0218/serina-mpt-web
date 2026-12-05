import { AppRouteRecord } from '@/types/router'

/**
 * 订单管理（顶级菜单）
 * - list：订单列表（菜单显示，keepAlive）
 * - cashier：收银开单（隐藏路由，页面由其他 agent 实现，此处占位）
 */
export const orderRoutes: AppRouteRecord = {
  path: '/order',
  name: 'Order',
  component: '/index/index',
  meta: {
    title: 'menus.order.title',
    icon: 'ri:file-list-3-line',
    roles: ['ROLE_ADMIN']
  },
  children: [
    {
      path: 'list',
      name: 'OrderList',
      component: '/order/list',
      meta: {
        title: 'menus.order.list',
        icon: 'ri:bill-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'aikucun',
      name: 'AikucunOrderList',
      component: '/order/aikucun',
      meta: {
        title: 'menus.order.aikucun',
        icon: 'ri:store-3-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'jst',
      name: 'JstOrderList',
      component: '/order/jst',
      meta: {
        title: 'menus.order.jst',
        icon: 'ri:drop-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'cashier',
      name: 'OrderCashier',
      component: '/order/cashier',
      meta: {
        title: 'menus.order.cashier',
        isHide: true,
        isHideTab: true,
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    }
  ]
}
