import { AppRouteRecord } from '@/types/router'

/**
 * 线下业务对账（顶级菜单）
 * - overview：月度汇总与导入
 * - detail：订单明细对账
 * - commission：门店提成配置与分析
 */
export const offlineReconRoutes: AppRouteRecord = {
  path: '/offline-recon',
  name: 'OfflineRecon',
  component: '/index/index',
  meta: {
    title: 'menus.offlineRecon.title',
    icon: 'ri:money-cny-circle-line',
    roles: ['ROLE_ADMIN']
  },
  children: [
    {
      path: 'overview',
      name: 'OfflineReconOverview',
      component: '/offline-recon/overview',
      meta: {
        title: 'menus.offlineRecon.overview',
        icon: 'ri:dashboard-3-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'detail',
      name: 'OfflineReconDetail',
      component: '/offline-recon/detail',
      meta: {
        title: 'menus.offlineRecon.detail',
        icon: 'ri:bill-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'commission',
      name: 'OfflineReconCommission',
      component: '/offline-recon/commission',
      meta: {
        title: 'menus.offlineRecon.commission',
        icon: 'ri:wallet-3-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    }
  ]
}
