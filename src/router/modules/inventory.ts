import { AppRouteRecord } from '@/types/router'

/**
 * 库存管理（顶级菜单）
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
    }
  ]
}
