import { AppRouteRecord } from '@/types/router'

/**
 * 爱库存销售（顶级菜单）
 * - overview：销售总览
 * - category：销售品类分析（品类/品牌维度）
 * - region：销售地域分析（省份/城市维度）
 * - product：销售单品分析
 */
export const aikucunSalesRoutes: AppRouteRecord = {
  path: '/aikucun-sales',
  name: 'AikucunSales',
  component: '/index/index',
  meta: {
    title: 'menus.aikucunSales.title',
    icon: 'ri:shopping-bag-3-line',
    roles: ['ROLE_ADMIN']
  },
  children: [
    {
      path: 'overview',
      name: 'AikucunSalesOverview',
      component: '/aikucun-sales/overview',
      meta: {
        title: 'menus.aikucunSales.overview',
        icon: 'ri:dashboard-3-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'category',
      name: 'AikucunSalesCategory',
      component: '/aikucun-sales/category',
      meta: {
        title: 'menus.aikucunSales.category',
        icon: 'ri:bar-chart-2-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'region',
      name: 'AikucunSalesRegion',
      component: '/aikucun-sales/region',
      meta: {
        title: 'menus.aikucunSales.region',
        icon: 'ri:map-pin-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'product',
      name: 'AikucunSalesProduct',
      component: '/aikucun-sales/product',
      meta: {
        title: 'menus.aikucunSales.product',
        icon: 'ri:shopping-bag-2-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    }
  ]
}
