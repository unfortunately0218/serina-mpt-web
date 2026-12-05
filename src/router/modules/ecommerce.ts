import { AppRouteRecord } from '@/types/router'

/**
 * 电商数据（顶级菜单）
 * - tmall-daily：天猫日销数据（统计日期 + 店铺名称唯一）
 * - pdd-daily：拼多多日销数据（数据日期唯一）
 */
export const ecommerceRoutes: AppRouteRecord = {
  path: '/ecommerce',
  name: 'Ecommerce',
  component: '/index/index',
  meta: {
    title: 'menus.ecommerce.title',
    icon: 'ri:bar-chart-box-line',
    roles: ['ROLE_ADMIN']
  },
  children: [
    {
      path: 'tmall-daily',
      name: 'EcommerceTmallDaily',
      component: '/ecommerce/tmall-daily',
      meta: {
        title: 'menus.ecommerce.tmallDaily',
        icon: 'ri:shopping-bag-2-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'pdd-daily',
      name: 'EcommercePddDaily',
      component: '/ecommerce/pdd-daily',
      meta: {
        title: 'menus.ecommerce.pddDaily',
        icon: 'ri:shopping-cart-2-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'platform-timeline',
      name: 'EcommercePlatformTimeline',
      component: '/ecommerce/platform-timeline',
      meta: {
        title: 'menus.ecommerce.platformTimeline',
        icon: 'ri:line-chart-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'shop-edit',
      name: 'EcommerceShopEdit',
      component: '/ecommerce/shop-edit',
      meta: {
        title: 'menus.ecommerce.shopEdit',
        icon: 'ri:store-3-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'shop-daily',
      name: 'EcommerceShopDaily',
      component: '/ecommerce/shop-daily',
      meta: {
        title: 'menus.ecommerce.shopDaily',
        icon: 'ri:file-list-3-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'shop-year-target',
      name: 'EcommerceShopYearTarget',
      component: '/ecommerce/shop-year-target',
      meta: {
        title: 'menus.ecommerce.shopYearTarget',
        icon: 'ri:calendar-check-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'shop-target',
      name: 'EcommerceShopTarget',
      component: '/ecommerce/shop-target',
      meta: {
        title: 'menus.ecommerce.shopTarget',
        icon: 'ri:flag-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'daily-report',
      name: 'EcommerceDailyReport',
      component: '/ecommerce/daily-report',
      meta: {
        title: 'menus.ecommerce.dailyReport',
        icon: 'ri:file-chart-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    }
  ]
}
