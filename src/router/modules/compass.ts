import { AppRouteRecord } from '@/types/router'

/**
 * 唯品会销售（顶级菜单）
 * - sales：货号粒度销售明细（菜单显示，keepAlive）
 * - analysis/*：原「数据分析」下的三级页面，已全部提升为一级菜单下的二级页面
 */
export const compassRoutes: AppRouteRecord = {
  path: '/compass',
  name: 'Compass',
  component: '/index/index',
  meta: {
    title: 'menus.compass.title',
    icon: 'ri:bar-chart-2-line',
    roles: ['ROLE_ADMIN']
  },
  children: [
    {
      path: 'sales',
      name: 'CompassSales',
      component: '/compass/sales',
      meta: {
        title: 'menus.compass.sales',
        icon: 'ri:equalizer-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'activity-plan',
      name: 'CompassActivityPlan',
      component: '/compass/activity-plan',
      meta: {
        title: 'menus.compass.activityPlan',
        icon: 'ri:calendar-schedule-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'warehouse-prefix',
      name: 'WarehousePrefixConfig',
      component: '/compass/warehouse-prefix',
      meta: {
        title: 'menus.compass.warehousePrefix',
        icon: 'ri:building-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'style-monitor',
      name: 'CompassStyleMonitor',
      component: '/compass/style-monitor',
      meta: {
        title: 'menus.compass.styleMonitor',
        icon: 'ri:eye-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'style-monitor/:id',
      name: 'CompassStyleMonitorDetail',
      component: '/compass/style-monitor/detail',
      meta: {
        title: 'menus.compass.styleMonitorDetail',
        isHide: true,
        multiTab: true,
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/overview',
      name: 'CompassAnalysisOverview',
      component: '/compass/analysis/overview',
      meta: {
        title: 'menus.compass.analysisOverview',
        icon: 'ri:pie-chart-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/category',
      name: 'CompassAnalysisCategory',
      component: '/compass/analysis/category',
      meta: {
        title: 'menus.compass.analysisCategory',
        icon: 'ri:bar-chart-2-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/channel',
      name: 'CompassAnalysisChannel',
      component: '/compass/analysis/channel',
      meta: {
        title: 'menus.compass.analysisChannel',
        icon: 'ri:donut-chart-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/new-product',
      name: 'CompassAnalysisNewProduct',
      component: '/compass/analysis/new-product',
      meta: {
        title: 'menus.compass.analysisNewProduct',
        icon: 'ri:seedling-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/product',
      name: 'CompassAnalysisProduct',
      component: '/compass/analysis/product',
      meta: {
        title: 'menus.compass.analysisProduct',
        icon: 'ri:shopping-bag-2-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/warehouse-online',
      name: 'CompassAnalysisWarehouseOnline',
      component: '/compass/analysis/warehouse-online',
      meta: {
        title: 'menus.compass.analysisWarehouseOnline',
        icon: 'ri:server-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/warehouse-timeline',
      name: 'CompassAnalysisWarehouseTimeline',
      component: '/compass/analysis/warehouse-timeline',
      meta: {
        title: 'menus.compass.analysisWarehouseTimeline',
        icon: 'ri:time-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/osn-compare',
      name: 'CompassAnalysisOsnCompare',
      component: '/compass/analysis/osn-compare',
      meta: {
        title: 'menus.compass.analysisOsnCompare',
        icon: 'ri:arrow-left-right-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/reject-return',
      name: 'CompassAnalysisRejectReturn',
      component: '/compass/analysis/reject-return',
      meta: {
        title: 'menus.compass.analysisReject',
        icon: 'ri:arrow-go-back-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/weather',
      name: 'CompassAnalysisWeather',
      component: '/compass/analysis/weather',
      meta: {
        title: 'menus.compass.analysisWeather',
        icon: 'ri:sun-cloudy-line',
        keepAlive: true
      }
    },
    {
      path: 'analysis/activity-gantt',
      name: 'CompassAnalysisActivityGantt',
      component: '/compass/analysis/activity-gantt',
      meta: {
        title: 'menus.compass.analysisActivityGantt',
        icon: 'ri:calendar-todo-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/supplier',
      name: 'CompassAnalysisSupplier',
      component: '/compass/analysis/supplier',
      meta: {
        title: 'menus.compass.analysisSupplier',
        icon: 'ri:store-2-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'analysis/price-change',
      name: 'CompassAnalysisPriceChange',
      component: '/compass/analysis/price-change',
      meta: {
        title: 'menus.compass.analysisPriceChange',
        icon: 'ri:line-chart-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    }
  ]
}
