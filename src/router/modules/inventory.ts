import { AppRouteRecord } from '@/types/router'

/**
 * 库存管理（顶级菜单）
 * - query：库存查询（条码维度，筛选口径与断货预估一致）
 * - box-stock：箱及仓位库存（Excel 导入，整表覆盖快照）
 * - cloud-stock：云仓库存（zip/xlsx 导入，整表覆盖快照）
 * - stockout-forecast：断货预估（结合罗盘销量与两类库存计算可售天数）
 */
export const inventoryRoutes: AppRouteRecord = {
  path: '/inventory',
  name: 'Inventory',
  component: '/index/index',
  meta: {
    title: 'menus.inventory.title',
    icon: 'ri:stack-line',
    roles: ['ROLE_ADMIN']
  },
  children: [
    {
      path: 'query',
      name: 'InventoryQuery',
      component: '/inventory/query',
      meta: {
        title: 'menus.inventory.query',
        icon: 'ri:search-eye-line',
        keepAlive: true,
        fillHeight: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'box-stock',
      name: 'InventoryBoxStock',
      component: '/inventory/box-stock',
      meta: {
        title: 'menus.inventory.boxStock',
        icon: 'ri:archive-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'cloud-stock',
      name: 'InventoryCloudStock',
      component: '/inventory/cloud-stock',
      meta: {
        title: 'menus.inventory.cloudStock',
        icon: 'ri:cloud-line',
        keepAlive: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'stockout-forecast',
      name: 'InventoryStockoutForecast',
      component: '/inventory/stockout-forecast',
      meta: {
        title: 'menus.inventory.stockoutForecast',
        icon: 'ri:alert-line',
        keepAlive: true,
        fillHeight: true,
        roles: ['ROLE_ADMIN']
      }
    },
    {
      path: 'replenish-order',
      name: 'InventoryReplenishOrder',
      component: '/inventory/replenish-order/index',
      meta: {
        title: 'menus.inventory.replenishOrder',
        icon: 'ri:shopping-cart-2-line',
        keepAlive: true
      }
    },
    {
      path: 'replenish-order/:id',
      name: 'InventoryReplenishOrderDetail',
      component: '/inventory/replenish-order/detail',
      meta: {
        title: 'menus.inventory.replenishOrderDetail',
        isHide: true,
        multiTab: true,
        keepAlive: true
      }
    },
    {
      path: 'replenish-item',
      name: 'InventoryReplenishItem',
      component: '/inventory/replenish-item/index',
      meta: {
        title: 'menus.inventory.replenishItem',
        icon: 'ri:file-list-3-line',
        keepAlive: true
      }
    }
  ]
}
